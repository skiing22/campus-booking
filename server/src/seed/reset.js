import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Facility } from '../models/Facility.js';
import { Booking } from '../models/Booking.js';
import { addDays, buildSlots, toDate, toDay } from '../utils/slots.js';
import { bookings, facilities, people } from './data.js';

/** Deletes everything and loads the sample data again. */
export async function resetDemoData() {
  await Promise.all([Booking.deleteMany(), Facility.deleteMany(), User.deleteMany()]);

  // Demo accounts get a random password that nobody knows.
  // The only way in is the demo button.
  const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
  const users = {};
  for (const { key, ...person } of people) {
    users[key] = await User.create({ ...person, passwordHash });
  }

  const places = {};
  for (const facility of facilities) {
    places[facility.name] = await Facility.create({
      ...facility,
      managers: facility.managers.map((key) => users[key].id),
    });
  }

  const today = toDay(new Date());
  await Booking.create(
    bookings.map(({ by, at, inDays, from, to, status, ...details }) => {
      const day = addDays(today, inDays);
      const start = toDate(day, from);
      const end = toDate(day, to);
      const decided = status !== 'pending' && places[at].requiresApproval;
      return {
        ...details,
        user: users[by].id,
        facility: places[at].id,
        start,
        end,
        slots: buildSlots(start, end),
        status,
        active: status === 'pending' || status === 'approved',
        ...(decided && { decidedBy: users.admin.id, decidedAt: new Date() }),
      };
    }),
  );
}
