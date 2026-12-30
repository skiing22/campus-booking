import mongoose from 'mongoose';

export const EVENT_TYPES = [
  'seminar',
  'workshop',
  'conference',
  'meeting',
  'sports',
  'cultural',
  'academic',
  'other',
];
export const STATUSES = ['pending', 'approved', 'rejected', 'cancelled'];

const { ObjectId } = mongoose.Schema.Types;

const bookingSchema = new mongoose.Schema(
  {
    facility: { type: ObjectId, ref: 'Facility', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    // Every 30-minute slot the booking covers: 9-11 -> [9:00, 9:30, 10:00, 10:30]
    slots: { type: [Date], required: true },
    // True while the booking holds its slots (pending or approved)
    active: { type: Boolean, default: true },
    status: { type: String, enum: STATUSES, default: 'pending' },
    purpose: { type: String, required: true, trim: true },
    eventType: { type: String, enum: EVENT_TYPES, required: true },
    attendees: { type: Number, required: true, min: 1 },
    equipment: [String],
    notes: { type: String, trim: true, default: '' },
    decidedBy: { type: ObjectId, ref: 'User' },
    decidedAt: Date,
    decisionNote: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

// The rule that stops double bookings. MongoDB refuses a second active booking
// that contains the same slot for the same facility, even when two requests
// arrive at the same moment. Rejected and cancelled bookings are ignored.
bookingSchema.index(
  { facility: 1, slots: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);
bookingSchema.index({ facility: 1, status: 1, start: 1 });
bookingSchema.index({ user: 1, start: -1 });

export const Booking = mongoose.model('Booking', bookingSchema);
