import { Router, Response } from 'express';
import mongoose from 'mongoose';
import Event from '../models/Event';
import Seat from '../models/Seat';
import Reservation from '../models/Reservation';
import { protect, AuthRequest } from '../middleware/auth';
import { cleanupExpiredReservations } from '../utils/cleanupExpiredReservations';

const router = Router();

const HOLD_DURATION_MS = 10 * 60 * 1000;

/**
 * POST /api/reserve  (protected)
 *
 * Double-booking prevention uses atomic conditional updateMany with a per-attempt reservationId:
 *   - Only seats with status 'available' OR expired hold (status 'reserved' & holdExpiresAt < now)
 *     are claimed and stamped with this request's reservationId + holdExpiresAt.
 *   - If modifiedCount !== uniqueSeatNumbers.length, only seats stamped with THIS reservationId
 *     are rolled back, so concurrent holds by other users can never be overwritten.
 */
router.post('/', protect, async (req: AuthRequest, res: Response): Promise<void> => {
  const { eventId, seatNumbers } = req.body;

  if (!eventId || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    res.status(400).json({ message: 'eventId and seatNumbers[] are required' });
    return;
  }

  if (!mongoose.Types.ObjectId.isValid(String(eventId))) {
    res.status(400).json({ message: 'Invalid eventId format' });
    return;
  }

  const uniqueSeatNumbers = [...new Set(seatNumbers.map((s) => String(s).trim()).filter(Boolean))];
  if (uniqueSeatNumbers.length === 0) {
    res.status(400).json({ message: 'seatNumbers[] must contain at least one valid seat' });
    return;
  }

  const eventObjectId = new mongoose.Types.ObjectId(String(eventId));
  const reservationId = new mongoose.Types.ObjectId();

  try {
    await cleanupExpiredReservations();

    const event = await Event.findById(eventObjectId);
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    const existingSeatCount = await Seat.countDocuments({
      eventId: eventObjectId,
      seatNumber: { $in: uniqueSeatNumbers },
    });

    if (existingSeatCount !== uniqueSeatNumbers.length) {
      res.status(400).json({ message: 'One or more seat numbers are invalid for this event' });
      return;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + HOLD_DURATION_MS);

    const updateResult = await Seat.updateMany(
      {
        eventId: eventObjectId,
        seatNumber: { $in: uniqueSeatNumbers },
        $or: [
          { status: 'available' },
          { status: 'reserved', holdExpiresAt: { $lt: now } },
        ],
      },
      {
        $set: {
          status: 'reserved',
          holdExpiresAt: expiresAt,
          reservationId,
        },
      }
    );

    if (updateResult.modifiedCount !== uniqueSeatNumbers.length) {
      // Roll back ONLY seats claimed by this failed attempt
      await Seat.updateMany(
        {
          eventId: eventObjectId,
          reservationId,
          status: 'reserved',
        },
        {
          $set: { status: 'available' },
          $unset: { holdExpiresAt: 1, reservationId: 1 },
        }
      );

      const currentSeats = await Seat.find({
        eventId: eventObjectId,
        seatNumber: { $in: uniqueSeatNumbers },
      });
      const takenSeats = currentSeats
        .filter((s) => s.status !== 'available')
        .map((s) => s.seatNumber);

      res.status(409).json({
        message: 'Some seats are no longer available',
        takenSeats,
      });
      return;
    }

    let reservation;
    try {
      reservation = await Reservation.create({
        _id: reservationId,
        userId: new mongoose.Types.ObjectId(req.userId),
        eventId: eventObjectId,
        seatNumbers: uniqueSeatNumbers,
        expiresAt,
      });
    } catch (createErr) {
      // Roll back seat hold if Reservation document creation fails
      await Seat.updateMany(
        {
          eventId: eventObjectId,
          reservationId,
          status: 'reserved',
        },
        {
          $set: { status: 'available' },
          $unset: { holdExpiresAt: 1, reservationId: 1 },
        }
      );
      throw createErr;
    }

    const pricePerSeat = event.price ?? 0;
    const totalPrice = pricePerSeat * uniqueSeatNumbers.length;

    res.status(201).json({
      reservationId: reservation._id,
      expiresAt: reservation.expiresAt,
      seatNumbers: reservation.seatNumbers,
      pricePerSeat,
      totalPrice,
    });
  } catch (err) {
    console.error('Reserve error:', err);
    res.status(500).json({ message: 'Failed to reserve seats' });
  }
});

/**
 * DELETE /api/reserve/:reservationId  (protected)
 *
 * Explicitly cancels a reservation made by the authenticated user and releases its seats.
 */
router.delete('/:reservationId', protect, async (req: AuthRequest, res: Response): Promise<void> => {
  if (!mongoose.Types.ObjectId.isValid(req.params.reservationId)) {
    res.status(400).json({ message: 'Invalid reservation ID format' });
    return;
  }

  try {
    const reservation = await Reservation.findOneAndDelete({
      _id: req.params.reservationId,
      userId: req.userId,
    });

    if (!reservation) {
      res.status(404).json({ message: 'Reservation not found' });
      return;
    }

    await Seat.updateMany(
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
        $set: { status: 'available' },
        $unset: { holdExpiresAt: 1, reservationId: 1 },
      }
    );

    res.json({ message: 'Reservation cancelled, seats released' });
  } catch (err) {
    console.error('Cancel reservation error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
