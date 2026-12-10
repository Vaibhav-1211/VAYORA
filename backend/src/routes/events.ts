import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import Event from '../models/Event';
import Seat from '../models/Seat';
import { cleanupExpiredReservations } from '../utils/cleanupExpiredReservations';

const router = Router();

// GET /api/events — list all events with computed availableSeats
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const events = await Event.find().sort({ dateTime: 1 });

    // For each event, count seats with status 'available'
    const eventsWithAvailability = await Promise.all(
      events.map(async (event) => {
        const availableSeats = await Seat.countDocuments({
          eventId: event._id,
          status: 'available',
        });
        return {
          ...event.toObject(),
          availableSeats,
        };
      })
    );

    res.json(eventsWithAvailability);
  } catch (err) {
    console.error('Get events error:', err);
    res.status(500).json({ message: 'Failed to fetch events' });
  }
});

// GET /api/events/:id — single event with all its seats
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ message: 'Invalid event ID format' });
      return;
    }

    // Release any seats whose reservation has expired before returning seat data
    await cleanupExpiredReservations();

    const event = await Event.findById(req.params.id);
    if (!event) {
      res.status(404).json({ message: 'Event not found' });
      return;
    }

    const seats = await Seat.find({ eventId: event._id }).sort({ seatNumber: 1 });

    res.json({
      ...event.toObject(),
      seats: seats.map((s) => ({
        _id: s._id,
        seatNumber: s.seatNumber,
        status: s.status,
      })),
    });
  } catch (err) {
    console.error('Get event error:', err);
    res.status(500).json({ message: 'Failed to fetch event details' });
  }
});

export default router;
