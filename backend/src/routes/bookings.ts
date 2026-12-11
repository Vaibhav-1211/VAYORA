import { Router, Response } from 'express';
import mongoose from 'mongoose';
import Reservation from '../models/Reservation';
import Seat from '../models/Seat';
import Event from '../models/Event';
import Booking from '../models/Booking';
import { protect, AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * POST /api/bookings  (protected)
 *
 * Atomically claims an active reservation via findOneAndDelete, marks the held seats
 * as permanently 'booked', and records a Booking document with pricePerSeat & totalPrice.
 */
router.post('/', protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { reservationId } = req.body;

  if (!reservationId) {
    res.status(400).json({ message: 'reservationId is required' });
    return;
  }

  if (!mongoose.Types.ObjectId.isValid(String(reservationId))) {
    res.status(400).json({ message: 'Invalid reservationId format' });
    return;
  }

  const reservationObjectId = new mongoose.Types.ObjectId(String(reservationId));
  const userObjectId = new mongoose.Types.ObjectId(req.userId);
  const now = new Date();

  try {
    // Atomically claim an unexpired reservation so parallel confirm requests cannot double-confirm
    const reservation = await Reservation.findOneAndDelete({
      _id: reservationObjectId,
      userId: userObjectId,
      expiresAt: { $gte: now },
    });

    if (!reservation) {
      // Check whether the reservation existed but was already expired
      const expiredReservation = await Reservation.findOneAndDelete({
        _id: reservationObjectId,
        userId: userObjectId,
      });

      if (expiredReservation) {
        await Seat.updateMany(
          {
            eventId: expiredReservation.eventId,
            seatNumber: { $in: expiredReservation.seatNumbers },
            status: 'reserved',
            $or: [
              { reservationId: expiredReservation._id },
              { reservationId: { $exists: false } },
            ],
          },
          {
            $set: { status: 'available' },
            $unset: { holdExpiresAt: 1, reservationId: 1 },
          }
        );
        res.status(400).json({ message: 'Reservation expired — please select seats again' });
        return;
      }

      res.status(404).json({ message: 'Reservation not found or does not belong to you' });
      return;
    }

    const seatUpdate = await Seat.updateMany(
      {
        eventId: reservation.eventId,
        seatNumber: { $in: reservation.seatNumbers },
        status: 'reserved',
        $or: [
          { reservationId: reservation._id },
          { reservationId: { $exists: false } },
        ],
      },
      {
        $set: { status: 'booked' },
        $unset: { holdExpiresAt: 1, reservationId: 1 },
      }
    );

    if (seatUpdate.modifiedCount !== reservation.seatNumbers.length) {
      res.status(409).json({ message: 'Reserved seats could not be confirmed; please select seats again' });
      return;
    }

    const event = await Event.findById(reservation.eventId);
    const pricePerSeat = event?.price ?? 0;
    const totalPrice = pricePerSeat * reservation.seatNumbers.length;

    const booking = await Booking.create({
      userId: reservation.userId,
      eventId: reservation.eventId,
      reservationId: reservation._id,
      seatNumbers: reservation.seatNumbers,
      pricePerSeat,
      totalPrice,
      confirmedAt: now,
    });

    res.json({
      bookingId: booking._id,
      message: 'Booking confirmed',
      seatNumbers: reservation.seatNumbers,
      eventId: reservation.eventId,
      pricePerSeat,
      totalPrice,
    });
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ message: 'Failed to confirm booking' });
  }
});

export default router;
