import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Event from '../models/Event';
import Seat from '../models/Seat';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/vayora';

const sampleEvents = [
  {
    name: 'Neon Nights Music Festival',
    description:
      'An electrifying night of live music featuring top electronic and indie artists. Immerse yourself in stunning light shows, curated food stalls, and an unforgettable atmosphere under the stars.',
    dateTime: new Date('2025-08-15T19:00:00.000Z'),
    venue: 'Brixton Academy, London',
    totalSeats: 50,
    imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
  },
  {
    name: 'The Phantom of the Opera',
    description:
      'Andrew Lloyd Webber\'s timeless masterpiece returns for a limited season. Experience the romance, the drama, and the spectacular staging of one of the greatest musicals ever written.',
    dateTime: new Date('2025-09-05T20:00:00.000Z'),
    venue: 'Royal Albert Hall, London',
    totalSeats: 50,
    imageUrl: 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=800',
  },
  {
    name: 'Comedy Gold Stand-Up Night',
    description:
      'A hilarious evening with five of the UK\'s hottest stand-up comedians. Expect side-splitting sets, crowd interaction, and maybe a few surprises. Guaranteed laughs from start to finish.',
    dateTime: new Date('2025-10-20T21:00:00.000Z'),
    venue: 'O2 Shepherd\'s Bush Empire, London',
    totalSeats: 50,
    imageUrl: 'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=800',
  },
];

const generateSeats = (eventId: mongoose.Types.ObjectId): Array<{ eventId: mongoose.Types.ObjectId; seatNumber: string; status: 'available' }> => {
  const rows = ['A', 'B', 'C', 'D', 'E'];
  const cols = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const seats: Array<{ eventId: mongoose.Types.ObjectId; seatNumber: string; status: 'available' }> = [];

  for (const row of rows) {
    for (const col of cols) {
      seats.push({
        eventId,
        seatNumber: `${row}${col}`,
        status: 'available',
      });
    }
  }

  return seats;
};

async function seed(): Promise<void> {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const existingCount = await Event.countDocuments();
  if (existingCount > 0) {
    console.log(`ℹ️  Database already has ${existingCount} events. Skipping seed.`);
    console.log('   To re-seed, drop the vayora database in MongoDB Compass first.');
    await mongoose.disconnect();
    return;
  }

  console.log('🌱 Seeding 3 events with 50 seats each...');

  for (const eventData of sampleEvents) {
    const event = await Event.create(eventData);
    const seats = generateSeats(event._id as mongoose.Types.ObjectId);
    await Seat.insertMany(seats);
    console.log(`  ✓ Created event: "${event.name}" with ${seats.length} seats`);
  }

  console.log('');
  console.log('✅ Seed complete! 3 events × 50 seats = 150 seats total.');
  console.log('   Open MongoDB Compass → vayora database to inspect the data.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
