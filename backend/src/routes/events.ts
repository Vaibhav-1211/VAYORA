import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import Event, { IEvent } from '../models/Event';
import Seat from '../models/Seat';
import { cleanupExpiredReservations } from '../utils/cleanupExpiredReservations';

const router = Router();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/events — list upcoming events with computed availableSeats (supports search, category, city, pagination)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    // Release any expired holds so availability counts stay accurate after restarts/idle periods
    await cleanupExpiredReservations();

    const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
    const rawCategory = typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 60) : '';
    const rawCity = typeof req.query.city === 'string' ? req.query.city.trim().slice(0, 60) : '';
    const includePast = req.query.includePast === 'true';

    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit ?? '12'), 10) || 12));

    const filter: mongoose.FilterQuery<IEvent> = {};

    if (!includePast) {
      filter.dateTime = { $gte: new Date() };
    }

    if (rawSearch) {
      const searchRegex = new RegExp(escapeRegex(rawSearch), 'i');
      filter.$or = [
        { name: searchRegex },
        { venue: searchRegex },
        { city: searchRegex },
        { category: searchRegex },
        { description: searchRegex },
      ];
    }

    if (rawCategory && rawCategory.toLowerCase() !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(rawCategory)}$`, 'i');
    }

    if (rawCity && rawCity.toLowerCase() !== 'all') {
      filter.city = new RegExp(`^${escapeRegex(rawCity)}$`, 'i');
    }

    const query = Event.find(filter).sort({ dateTime: 1 });
    if (hasPagination) {
      query.skip((page - 1) * limit).limit(limit);
    }

    const [events, total] = await Promise.all([
      query.exec(),
      hasPagination ? Event.countDocuments(filter) : Promise.resolve(0),
    ]);

    const eventIds = events.map((e) => e._id);
    const seatCounts = eventIds.length > 0
      ? await Seat.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
          { $match: { eventId: { $in: eventIds }, status: 'available' } },
          { $group: { _id: '$eventId', count: { $sum: 1 } } },
        ])
      : [];

    const availableMap = new Map(seatCounts.map((item) => [item._id.toString(), item.count]));

    const eventsWithAvailability = events.map((event) => ({
      ...event.toObject(),
      availableSeats: availableMap.get(String(event._id)) ?? 0,
    }));

    if (hasPagination) {
      res.json({
        events: eventsWithAvailability,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasMore: page * limit < total,
      });
      return;
    }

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
