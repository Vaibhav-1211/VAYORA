import { Router, Response } from 'express';
import Reservation from '../models/Reservation';
import Seat from '../models/Seat';
import { protect, AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

const router = Router();

/**
 * POST /api/bookings  (protected)
 *
 * Confirms a reservation and marks all seats as 'booked'.
 * Uses optimistic locking (Option A) — same approach as reserve.ts.
 *
 * To switch to Option B (replica set + transactions), wrap the seat update
 * and reservation deletion in session.withTransaction().
 */
router.post('/', protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { reservationId } = req.body;

  if (!reservationId) {
    res.status(400).json({ message: 'reservationId is required' });
    return;
  }

  try {
    const reservation = await Reservation.findOne({
      _id: new mongoose.Types.ObjectId(reservationId),
      userId: new mongoose.Types.ObjectId(req.userId),
    });

    if (!reservation) {
      res.status(404).json({ message: 'Reservation not found or does not belong to you' });
      return;
    }

    if (reservation.expiresAt < new Date()) {
      // Reset seats back to available before cleaning up the reservation
      await Seat.updateMany(
        {
          eventId: reservation.eventId,
          seatNumber: { $in: reservation.seatNumbers },
          status: 'reserved',
        },
        { $set: { status: 'available' } }
      );
      await Reservation.deleteOne({ _id: reservation._id });
      res.status(400).json({ message: 'Reservation expired — please select seats again' });
      return;
    }

    // Mark all reserved seats as booked
    await Seat.updateMany(
      {
        eventId: reservation.eventId,
        seatNumber: { $in: reservation.seatNumbers },
        status: 'reserved',
      },
      { $set: { status: 'booked' } }
    );

    // Delete the reservation document (MongoDB TTL would eventually clean it up anyway)
    await Reservation.deleteOne({ _id: reservation._id });

    res.json({
      message: 'Booking confirmed',
      seatNumbers: reservation.seatNumbers,
      eventId: reservation.eventId,
    });
  } catch (err) {
    console.error('Booking error:', err);
    res.status(500).json({ message: 'Failed to confirm booking' });
  }
});

export default router;
