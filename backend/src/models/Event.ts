import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
  name: string;
  description: string;
  dateTime: Date;
  venue: string;
  totalSeats: number;
  imageUrl?: string;
}

const EventSchema = new Schema<IEvent>(
  {
    name:        { type: String, required: true },
    description: { type: String, default: '' },
    dateTime:    { type: Date, required: true },
    venue:       { type: String, required: true },
    totalSeats:  { type: Number, required: true },
    imageUrl:    { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IEvent>('Event', EventSchema);
