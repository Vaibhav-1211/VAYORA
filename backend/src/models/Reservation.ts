import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IReservation extends Document {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  seatNumbers: string[];
  expiresAt: Date;
}

const ReservationSchema = new Schema<IReservation>(
  {
    userId:      { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventId:     { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    seatNumbers: [{ type: String, required: true }],
    expiresAt:   { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL index — MongoDB automatically removes expired reservation documents
ReservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<IReservation>('Reservation', ReservationSchema);
