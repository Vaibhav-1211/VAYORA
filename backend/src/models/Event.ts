import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
  name: string;
  slug?: string;
  description: string;
  category?: string;
  city?: string;
  price?: number;
  dateTime: Date;
  venue: string;
  totalSeats: number;
  imageUrl?: string;
}

const EventSchema = new Schema<IEvent>(
  {
    name:        { type: String, required: true },
    slug:        { type: String },
    description: { type: String, default: '' },
    category:    { type: String, default: 'General' },
    city:        { type: String, default: '' },
    price:       { type: Number },
    dateTime:    { type: Date, required: true },
    venue:       { type: String, required: true },
    totalSeats:  { type: Number, required: true },
    imageUrl:    { type: String },
  },
  { timestamps: true }
);

// Indexes for search, filtering, sorting, and idempotent seeding
EventSchema.index({ dateTime: 1 });
EventSchema.index({ category: 1 });
EventSchema.index({ city: 1 });
EventSchema.index({ slug: 1 }, { unique: true, sparse: true });
EventSchema.index({
  name: 'text',
  description: 'text',
  venue: 'text',
  city: 'text',
  category: 'text',
});

export default mongoose.model<IEvent>('Event', EventSchema);
