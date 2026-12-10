import { Router, Response } from 'express';
import Seat from '../models/Seat';
import Reservation from '../models/Reservation';
import { protect, AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';
import { cleanupExpiredReservations } from '../utils/cleanupExpiredReservations';

const router = Router();

/**
 * POST /api/reserve  (protected)
 *
 * Double-booking prevention uses OPTIMISTIC LOCKING (Option A):
 *   - updateMany filters on status: 'available' so only truly-available seats are updated.
 *   - We then check modifiedCount === requested count.
 *   - If counts differ, some seats were already taken; we roll back the partial update.
 *
 * To switch to Option B (replica set + transactions), replace the updateMany block with:
 *   const session = await mongoose.startSession();
 *   await session.withTransaction(async () => { ... });
 *   await session.endSession();
 */
router.post('/', protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { eventId, seatNumbers } = req.body;

  if (!eventId || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    res.status(400).json({ message: 'eventId and seatNumbers[] are required' });
    return;
  }

  try {
    // Release any seats whose reservation has expired before checking availability
    await cleanupExpiredReservations();

    // Verify all seats exist and belong to this event
    const seatsInDB = await Seat.find({
      eventId: new mongoose.Types.ObjectId(eventId),
      seatNumber: { $in: seatNumbers },
    });

    if (seatsInDB.length !== seatNumbers.length) {
      res.status(400).json({ message: 'One or more seat numbers are invalid for this event' });
      return;
    }

    // Optimistic lock: only update seats that are still 'available'
    const updateResult = await Seat.updateMany(
      {
        eventId: new mongoose.Types.ObjectId(eventId),
        seatNumber: { $in: seatNumbers },
        status: 'available',
      },
      { $set: { status: 'reserved' } }
    );

    if (updateResult.modifiedCount !== seatNumbers.length) {
      // Some seats were already taken — identify which ones and roll back
      const takenSeats = seatsInDB
        .filter((s) => s.status !== 'available')
        .map((s) => s.seatNumber);

      // Roll back seats that were successfully updated
      const successfullyUpdated = seatsInDB
        .filter((s) => s.status === 'available')
        .map((s) => s.seatNumber);

      if (successfullyUpdated.length > 0) {
        await Seat.updateMany(
          {
            eventId: new mongoose.Types.ObjectId(eventId),
            seatNumber: { $in: successfullyUpdated },
            status: 'reserved',
          },
          { $set: { status: 'available' } }
        );
      }

      res.status(400).json({
        message: 'Some seats are no longer available',
        takenSeats,
      });
      return;
    }

    // Create reservation with 10-minute expiry
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const reservation = await Reservation.create({
      userId: new mongoose.Types.ObjectId(req.userId),
      eventId: new mongoose.Types.ObjectId(eventId),
      seatNumbers,
      expiresAt,
    });

    res.status(201).json({
      reservationId: reservation._id,
      expiresAt: reservation.expiresAt,
      seatNumbers: reservation.seatNumbers,
    });
  } catch (err) {
    console.error('Reserve error:', err);
    res.status(500).json({ message: 'Failed to reserve seats' });
  }
});

/**
 * DELETE /api/reserve/:reservationId  (protected)
 *
 * Explicitly cancels a reservation made by the authenticated user:
 *   - Resets the reserved seats back to 'available'.
 *   - Deletes the Reservation document.
 *
 * Called when the user clicks "Cancel & start over" or when the countdown
 * timer hits 00:00, ensuring the backend always reflects the true seat state.
 */
router.delete('/:reservationId', protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const reservation = await Reservation.findOne({
      _id: req.params.reservationId,
      userId: req.userId,
    });

    if (!reservation) {
      // Already deleted (TTL or prior cancel) — treat as success to avoid noisy 404s
      res.status(404).json({ message: 'Reservation not found' });
      return;
    }

    // Reset seats back to available
    await Seat.updateMany(
      {
        eventId: reservation.eventId,
        seatNumber: { $in: reservation.seatNumbers },
        status: 'reserved',
      },
      { $set: { status: 'available' } }
    );

    // Delete the reservation
    await Reservation.deleteOne({ _id: reservation._id });

    res.json({ message: 'Reservation cancelled, seats released' });
  } catch (err) {
    console.error('Cancel reservation error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
