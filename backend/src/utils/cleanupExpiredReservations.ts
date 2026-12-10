import Reservation from '../models/Reservation';
import Seat from '../models/Seat';

/**
 * Finds all Reservation documents whose expiresAt is in the past,
 * resets the corresponding Seat documents back to 'available',
 * and then deletes the expired Reservation documents.
 *
 * Call this before any route that reads or writes seat availability so that
 * TTL-deleted reservations don't leave seats permanently stuck as 'reserved'.
 */
export async function cleanupExpiredReservations(): Promise<void> {
  const now = new Date();
  const expired = await Reservation.find({ expiresAt: { $lt: now } });

  for (const reservation of expired) {
    await Seat.updateMany(
      {
        eventId: reservation.eventId,
        seatNumber: { $in: reservation.seatNumbers },
        status: 'reserved',
      },
      { $set: { status: 'available' } }
    );
    await Reservation.deleteOne({ _id: reservation._id });
  }
}
