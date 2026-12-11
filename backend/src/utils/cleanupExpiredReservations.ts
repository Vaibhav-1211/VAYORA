import Reservation from '../models/Reservation';
import Seat from '../models/Seat';

/**
 * Releases expired seat holds in a restart-safe manner:
 *   1. Resets any Seat with status 'reserved' and holdExpiresAt < now back to 'available'
 *      (works even if the server restarted or MongoDB's TTL thread already removed the Reservation).
 *   2. Cleans up any expired Reservation documents and releases legacy holds.
 */
export async function cleanupExpiredReservations(): Promise<void> {
  const now = new Date();

  await Seat.updateMany(
    {
      status: 'reserved',
      holdExpiresAt: { $lt: now },
    },
    {
      $set: { status: 'available' },
      $unset: { holdExpiresAt: 1, reservationId: 1 },
    }
  );

  const expired = await Reservation.find({ expiresAt: { $lt: now } });

  for (const reservation of expired) {
    await Seat.updateMany(
      {
        eventId: reservation.eventId,
        seatNumber: { $in: reservation.seatNumbers },
        status: 'reserved',
        $or: [
          { reservationId: reservation._id },
          { reservationId: { $exists: false } },
          { holdExpiresAt: { $exists: false } },
        ],
      },
      {
        $set: { status: 'available' },
        $unset: { holdExpiresAt: 1, reservationId: 1 },
      }
    );
    await Reservation.deleteOne({ _id: reservation._id });
  }
}
