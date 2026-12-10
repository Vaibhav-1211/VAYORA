import mongoose, { Schema, Document, Types } from 'mongoose';

export type SeatStatus = 'available' | 'reserved' | 'booked';

export interface ISeat extends Document {
  eventId: Types.ObjectId;
  seatNumber: string;
  status: SeatStatus;
}

const SeatSchema = new Schema<ISeat>(
  {
    eventId:    { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    seatNumber: { type: String, required: true },
    status:     { type: String, enum: ['available', 'reserved', 'booked'], default: 'available' },
  },
  { timestamps: true }
);

// Unique index prevents duplicate seat numbers per event
SeatSchema.index({ eventId: 1, seatNumber: 1 }, { unique: true });

export default mongoose.model<ISeat>('Seat', SeatSchema);
