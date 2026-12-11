import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IBooking extends Document {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  reservationId: Types.ObjectId;
  seatNumbers: string[];
  pricePerSeat: number;
  totalPrice: number;
  confirmedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    userId:        { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventId:       { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    reservationId: { type: Schema.Types.ObjectId, required: true },
    seatNumbers:   [{ type: String, required: true }],
    pricePerSeat:  { type: Number, required: true, default: 0 },
    totalPrice:    { type: Number, required: true, default: 0 },
    confirmedAt:   { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

BookingSchema.index({ reservationId: 1 }, { unique: true });
BookingSchema.index({ userId: 1, confirmedAt: -1 });

export default mongoose.model<IBooking>('Booking', BookingSchema);
