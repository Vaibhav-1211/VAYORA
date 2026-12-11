import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Express } from 'express';
import { createApp } from '../src/app';
import type { EnvConfig } from '../src/config/env';
import User from '../src/models/User';
import Event from '../src/models/Event';
import Seat from '../src/models/Seat';
import Reservation from '../src/models/Reservation';
import Booking from '../src/models/Booking';

let mongoServer: MongoMemoryServer;
let app: Express;

const TEST_ENV: EnvConfig = {
  PORT: 5001,
  MONGO_URI: 'mongodb://127.0.0.1:27017/vayora-test',
  JWT_SECRET: 'test_jwt_secret_for_vitest',
  CORS_ORIGINS: ['http://localhost:5173'],
  NODE_ENV: 'test',
  isProduction: false,
  isTest: true,
};

beforeAll(async () => {
  process.env.JWT_SECRET = TEST_ENV.JWT_SECRET;
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp(TEST_ENV);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Promise.all([
    Booking.deleteMany({}),
    Reservation.deleteMany({}),
    Seat.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);
});

async function seedEventWithSeats(price = 1500) {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const event = await Event.create({
    name: 'Test Concert Night',
    slug: 'test-concert-night',
    description: 'Integration test event',
    category: 'Music',
    city: 'Mumbai',
    price,
    venue: 'Test Arena, Mumbai',
    dateTime: future,
    totalSeats: 4,
  });

  await Seat.insertMany([
    { eventId: event._id, seatNumber: 'A1', status: 'available' },
    { eventId: event._id, seatNumber: 'A2', status: 'available' },
    { eventId: event._id, seatNumber: 'B1', status: 'available' },
    { eventId: event._id, seatNumber: 'B2', status: 'available' },
  ]);

  return event;
}

async function createAndLoginUser(email: string, name = 'Test User') {
  await User.create({ name, email, password: 'Password123!' });
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'Password123!' });
  return res.body as { token: string; user: { _id: string; name: string; email: string } };
}

describe('Core booking & auth flows', () => {
  it('logs in with valid credentials and rejects invalid password', async () => {
    await User.create({
      name: 'Demo User',
      email: 'demo@vayora.app',
      password: 'Demo@1234',
    });

    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@vayora.app', password: 'Demo@1234' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTypeOf('string');
    expect(okRes.body.user.email).toBe('demo@vayora.app');

    const badRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@vayora.app', password: 'wrong' });

    expect(badRes.status).toBe(401);
  });

  it('reserves seats with a 10-minute hold and computes totalPrice', async () => {
    const event = await seedEventWithSeats(1200);
    const { token } = await createAndLoginUser('alice@example.com', 'Alice');

    const res = await request(app)
      .post('/api/reserve')
      .set('Authorization', `Bearer ${token}`)
      .send({ eventId: event._id.toString(), seatNumbers: ['A1', 'A2'] });

    expect(res.status).toBe(201);
    expect(res.body.seatNumbers).toEqual(['A1', 'A2']);
    expect(res.body.pricePerSeat).toBe(1200);
    expect(res.body.totalPrice).toBe(2400);
    expect(new Date(res.body.expiresAt).getTime()).toBeGreaterThan(Date.now());

    const seats = await Seat.find({ eventId: event._id, seatNumber: { $in: ['A1', 'A2'] } });
    expect(seats.every((s) => s.status === 'reserved' && s.holdExpiresAt)).toBe(true);
  });

  it('releases expired seat holds across restarts/TTL deletion and rejects expired confirmation', async () => {
    const event = await seedEventWithSeats(1000);
    const { token: aliceToken } = await createAndLoginUser('alice@example.com', 'Alice');
    const { token: bobToken } = await createAndLoginUser('bob@example.com', 'Bob');

    const reserveRes = await request(app)
      .post('/api/reserve')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ eventId: event._id.toString(), seatNumbers: ['A1'] });

    expect(reserveRes.status).toBe(201);
    const reservationId = reserveRes.body.reservationId as string;

    // Backdate both Seat.holdExpiresAt and Reservation.expiresAt to simulate a 10-minute expiry
    const past = new Date(Date.now() - 60 * 1000);
    await Seat.updateOne({ eventId: event._id, seatNumber: 'A1' }, { $set: { holdExpiresAt: past } });
    await Reservation.updateOne({ _id: reservationId }, { $set: { expiresAt: past } });

    // Confirming the expired reservation must fail with 400 and release the seat
    const confirmExpired = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ reservationId });

    expect(confirmExpired.status).toBe(400);
    expect(confirmExpired.body.message).toMatch(/expired/i);

    // Even if MongoDB TTL removed the Reservation doc while Seat still had holdExpiresAt in past,
    // availability & new reservations must treat the hold as released
    await Seat.updateOne(
      { eventId: event._id, seatNumber: 'B1' },
      { $set: { status: 'reserved', holdExpiresAt: past } }
    );

    const listRes = await request(app).get('/api/events');
    expect(listRes.status).toBe(200);
    expect(listRes.body[0].availableSeats).toBe(4);

    const bobReserve = await request(app)
      .post('/api/reserve')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ eventId: event._id.toString(), seatNumbers: ['A1', 'B1'] });

    expect(bobReserve.status).toBe(201);
  });

  it('confirms booking, stores totalPrice on Booking, and decrements availability', async () => {
    const event = await seedEventWithSeats(1500);
    const { token, user } = await createAndLoginUser('buyer@example.com', 'Buyer');

    const reserveRes = await request(app)
      .post('/api/reserve')
      .set('Authorization', `Bearer ${token}`)
      .send({ eventId: event._id.toString(), seatNumbers: ['A1', 'B2'] });

    expect(reserveRes.status).toBe(201);

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ reservationId: reserveRes.body.reservationId });

    expect(bookRes.status).toBe(200);
    expect(bookRes.body.message).toBe('Booking confirmed');
    expect(bookRes.body.seatNumbers).toEqual(['A1', 'B2']);
    expect(bookRes.body.pricePerSeat).toBe(1500);
    expect(bookRes.body.totalPrice).toBe(3000);

    const storedBooking = await Booking.findById(bookRes.body.bookingId);
    expect(storedBooking).not.toBeNull();
    expect(storedBooking?.userId.toString()).toBe(user._id);
    expect(storedBooking?.totalPrice).toBe(3000);

    const eventsRes = await request(app).get('/api/events');
    expect(eventsRes.body[0].availableSeats).toBe(2);
  });

  it('allows only one of two parallel requests to reserve the same seat', async () => {
    const event = await seedEventWithSeats(999);
    const { token: userAToken } = await createAndLoginUser('usera@example.com', 'User A');
    const { token: userBToken } = await createAndLoginUser('userb@example.com', 'User B');

    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/reserve')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ eventId: event._id.toString(), seatNumbers: ['A1'] }),
      request(app)
        .post('/api/reserve')
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ eventId: event._id.toString(), seatNumbers: ['A1'] }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const reservations = await Reservation.find({ eventId: event._id });
    expect(reservations).toHaveLength(1);
  });
});
