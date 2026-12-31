import mongoose from 'mongoose';

export const FACILITY_TYPES = [
  'seminar_hall',
  'auditorium',
  'sports_ground',
  'conference_room',
  'laboratory',
  'other',
];

const facilitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: FACILITY_TYPES, required: true },
    building: { type: String, required: true, trim: true },
    room: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    capacity: { type: Number, required: true, min: 1 },
    amenities: [String],
    equipment: [String],
    // India time, on the hour or half hour, e.g. "08:00"
    opensAt: { type: String, required: true },
    closesAt: { type: String, required: true },
    requiresApproval: { type: Boolean, default: true },
    // Any one of these admins can decide on a booking
    managers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      validate: [(list) => list.length > 0, 'A facility needs at least one admin'],
      index: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Facility = mongoose.model('Facility', facilitySchema);
