import { z } from 'zod';
import { FACILITY_TYPES } from './models/Facility.js';
import { ROLES } from './models/User.js';
import { EVENT_TYPES, STATUSES } from './models/Booking.js';
import { isRealDay } from './utils/slots.js';

const text = (max) => z.string().trim().max(max);
const requiredText = (max, label) => text(max).min(1, `${label} is required`);
const id = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2027-02-01')
  .refine(isRealDay, 'This date does not exist');
const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):(00|30)$/, 'Time must be on the hour or half hour');
const tags = z.array(requiredText(40, 'Item')).max(15);

export const idParams = z.object({ id });

export const registerBody = z.object({
  name: requiredText(60, 'Name'),
  email: z.string().trim().toLowerCase().max(120).pipe(z.email('Enter a valid email')),
  // bcrypt only reads the first 72 bytes
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
  department: text(60).default(''),
});

export const loginBody = z.object({
  email: z.string().trim().toLowerCase().max(120),
  password: z.string().max(200),
});

export const verifyEmailBody = z.object({ token: z.string().min(1).max(1000) });

export const demoBody = z.object({ role: z.enum(ROLES) });

const facilityFields = z.object({
  name: requiredText(80, 'Name'),
  type: z.enum(FACILITY_TYPES),
  building: requiredText(80, 'Building'),
  room: text(40),
  description: text(300),
  capacity: z.number().int().min(1).max(20000),
  amenities: tags,
  equipment: tags,
  opensAt: time,
  closesAt: time,
  requiresApproval: z.boolean(),
  isActive: z.boolean(),
});

export const createFacilityBody = facilityFields
  .partial({
    room: true,
    description: true,
    amenities: true,
    equipment: true,
    requiresApproval: true,
    isActive: true,
  })
  .refine((f) => f.closesAt > f.opensAt, {
    message: 'Closing time must be after opening time',
    path: ['closesAt'],
  });
export const updateFacilityBody = facilityFields.partial();

export const availabilityQuery = z.object({
  from: day,
  to: day,
  facility: id.optional(),
});

export const createBookingBody = z.object({
  facility: id,
  day,
  startTime: time,
  endTime: time,
  purpose: requiredText(100, 'Purpose'),
  eventType: z.enum(EVENT_TYPES),
  attendees: z.number().int().min(1, 'At least 1 person must attend'),
  equipment: tags.default([]),
  notes: text(300).default(''),
});

export const adminBookingsQuery = z.object({ status: z.enum(STATUSES).default('pending') });
export const approveBody = z.object({ note: text(200).default('') });
export const rejectBody = z.object({ note: requiredText(200, 'Reason') });

export const usersQuery = z.object({ search: text(60).default('') });
// "superadmin" is not in this list: it can only be given from the command line.
export const updateUserBody = z
  .object({ role: z.enum(['requester', 'admin']), isActive: z.boolean() })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Nothing to change');
export const managersBody = z.object({
  managers: z.array(id).min(1, 'Choose at least one admin').max(10),
});
