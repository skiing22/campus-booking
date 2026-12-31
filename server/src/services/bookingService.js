import { Booking } from '../models/Booking.js';
import { Facility } from '../models/Facility.js';
import { notifyBooked, notifyCancelled, notifyDecision } from '../email/notify.js';
import { AppError } from '../utils/AppError.js';
import { managedBy } from './managedBy.js';
import { addDays, buildSlots, toDate, toDay } from '../utils/slots.js';

const MAX_HOURS = 8;
const MAX_DAYS_AHEAD = 60;
const HOUR_MS = 60 * 60 * 1000;

function checkRules(facility, input, start, end) {
  if (end <= start) {
    throw new AppError(400, 'BAD_TIME', 'End time must be after start time');
  }
  if (start <= new Date()) {
    throw new AppError(400, 'IN_THE_PAST', 'Choose a time in the future');
  }
  if (input.day > addDays(toDay(new Date()), MAX_DAYS_AHEAD)) {
    throw new AppError(400, 'TOO_FAR', `You can book up to ${MAX_DAYS_AHEAD} days ahead`);
  }
  if (end - start > MAX_HOURS * HOUR_MS) {
    throw new AppError(400, 'TOO_LONG', `A booking can be at most ${MAX_HOURS} hours long`);
  }
  // "09:00" < "17:30" works as text because the format is always HH:MM
  if (input.startTime < facility.opensAt || input.endTime > facility.closesAt) {
    throw new AppError(
      400,
      'OUTSIDE_HOURS',
      `${facility.name} is open from ${facility.opensAt} to ${facility.closesAt}`,
    );
  }
  if (input.attendees > facility.capacity) {
    throw new AppError(400, 'TOO_MANY_PEOPLE', `${facility.name} holds ${facility.capacity} people`);
  }
  if (input.equipment.some((item) => !facility.equipment.includes(item))) {
    throw new AppError(400, 'NO_SUCH_EQUIPMENT', 'This facility does not have that equipment');
  }
}

export async function createBooking(user, input) {
  const facility = await Facility.findOne({ _id: input.facility, isActive: true });
  if (!facility) throw new AppError(404, 'NOT_FOUND', 'Facility not found');

  const start = toDate(input.day, input.startTime);
  const end = toDate(input.day, input.endTime);
  checkRules(facility, input, start, end);

  try {
    // There is no "is it free?" check first. Two requests could both pass such a
    // check before either one saves. We just save, and the unique index decides.
    const booking = await Booking.create({
      facility: facility.id,
      user: user.id,
      start,
      end,
      slots: buildSlots(start, end),
      status: facility.requiresApproval ? 'pending' : 'approved',
      purpose: input.purpose,
      eventType: input.eventType,
      attendees: input.attendees,
      equipment: input.equipment,
      notes: input.notes,
    });
    // Not awaited: a slow email service must not slow down booking.
    notifyBooked(booking);
    return booking;
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, 'SLOT_TAKEN', 'This time was just taken. Please pick another.');
    }
    throw err;
  }
}

export function listMyBookings(user) {
  return Booking.find({ user: user.id })
    .populate('facility', 'name building room type')
    .sort({ start: -1 })
    .limit(100)
    .lean();
}

export async function cancelBooking(user, bookingId) {
  // One query finds and updates, so the status cannot change in between.
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: user.id, active: true, start: { $gt: new Date() } },
    { status: 'cancelled', active: false },
    { returnDocument: 'after' },
  );
  if (booking) {
    notifyCancelled(booking);
    return booking;
  }

  const exists = await Booking.exists({ _id: bookingId, user: user.id });
  if (!exists) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  throw new AppError(409, 'CANNOT_CANCEL', 'This booking can no longer be cancelled');
}

const managedIds = (admin) => Facility.find(managedBy(admin)).distinct('_id');

// A request nobody answered before it started is no longer waiting.
const stillWaiting = () => ({ status: 'pending', start: { $gt: new Date() } });

export async function listForAdmin(admin, status) {
  return Booking.find({
    facility: { $in: await managedIds(admin) },
    ...(status === 'pending' ? stillWaiting() : { status }),
  })
    .populate('facility', 'name building room type')
    // No email address here: in the public demo, anyone can open the admin pages.
    .populate('user', 'name department')
    .populate('decidedBy', 'name')
    .sort(status === 'pending' ? { start: 1 } : { start: -1 })
    .limit(100)
    .lean();
}

export async function countForAdmin(admin) {
  const ids = await managedIds(admin);
  const facility = { $in: ids };
  const [pending, approved, rejected] = await Promise.all([
    Booking.countDocuments({ facility, ...stillWaiting() }),
    Booking.countDocuments({ facility, status: 'approved' }),
    Booking.countDocuments({ facility, status: 'rejected' }),
  ]);
  return { facilities: ids.length, pending, approved, rejected };
}

export async function decideBooking(admin, bookingId, decision, note) {
  const facility = { $in: await managedIds(admin) };
  // "status: pending" is part of the search, so two admins cannot both decide.
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, facility, ...stillWaiting() },
    {
      status: decision,
      active: decision === 'approved',
      decidedBy: admin.id,
      decidedAt: new Date(),
      decisionNote: note,
    },
    { returnDocument: 'after' },
  );
  if (booking) {
    notifyDecision(booking);
    return booking;
  }

  const exists = await Booking.exists({ _id: bookingId, facility });
  if (!exists) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  throw new AppError(409, 'ALREADY_DECIDED', 'This request is no longer waiting for a decision');
}
