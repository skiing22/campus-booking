import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { Booking } from '../src/models/Booking.js';
import { addDays, toDay } from '../src/utils/slots.js';
import { app, bookingFor, newFacility, newUser, tomorrow, useTestDb } from './helpers.js';

useTestDb();

let admin;
let student;
let hall;

beforeEach(async () => {
  admin = await newUser('admin');
  student = await newUser();
  hall = await newFacility(admin);
});

const book = (who, ...args) => who.agent.post('/api/bookings').send(bookingFor(...args));

describe('double booking', () => {
  it('refuses times that overlap', async () => {
    await book(student, hall, '09:00', '11:00').expect(201);
    for (const [from, to] of [
      ['09:00', '11:00'],
      ['10:00', '12:00'],
      ['08:00', '09:30'],
      ['09:30', '10:00'],
      ['08:00', '12:00'],
    ]) {
      const res = await book(admin, hall, from, to).expect(409);
      expect(res.body.error.code).toBe('SLOT_TAKEN');
    }
  });

  it('allows times that only touch, other days and other halls', async () => {
    const otherHall = await newFacility(admin);
    const nextDay = { day: addDays(tomorrow(), 1) };
    await book(student, hall, '09:00', '11:00').expect(201);
    await book(student, hall, '11:00', '12:00').expect(201);
    await book(student, hall, '08:00', '09:00').expect(201);
    await book(student, hall, '09:00', '11:00', nextDay).expect(201);
    await book(student, otherHall, '09:00', '11:00').expect(201);
  });

  it('frees the time after cancelling, without breaking the rule later', async () => {
    const first = await book(student, hall, '09:00', '11:00').expect(201);
    await student.agent.post(`/api/bookings/${first.body.booking._id}/cancel`).expect(200);
    await book(student, hall, '10:00', '12:00').expect(201);
    await book(student, hall, '09:00', '11:00').expect(409);
  });

  it('saves exactly one of 50 overlapping requests sent together', async () => {
    const results = await Promise.all(
      Array.from({ length: 50 }, (_, i) =>
        i % 2 ? book(student, hall, '15:00', '17:00') : book(admin, hall, '16:00', '18:00'),
      ),
    );
    const statuses = results.map((res) => res.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(49);
    expect(await Booking.countDocuments({ active: true })).toBe(1);
  });
});

describe('booking rules', () => {
  it.each([
    ['before opening', '07:00', '09:00', {}, 'OUTSIDE_HOURS'],
    ['after closing', '19:00', '21:00', {}, 'OUTSIDE_HOURS'],
    ['end before start', '12:00', '10:00', {}, 'BAD_TIME'],
    ['longer than 8 hours', '09:00', '18:00', {}, 'TOO_LONG'],
    ['not on a half hour', '09:15', '10:00', {}, 'INVALID_INPUT'],
    ['too many people', '09:00', '10:00', { attendees: 101 }, 'TOO_MANY_PEOPLE'],
    ['missing equipment', '09:00', '10:00', { equipment: ['Piano'] }, 'NO_SUCH_EQUIPMENT'],
    ['a past day', '09:00', '10:00', { day: '2020-01-01' }, 'IN_THE_PAST'],
    ['a fake day', '09:00', '10:00', { day: '2027-02-30' }, 'INVALID_INPUT'],
    ['too far ahead', '09:00', '10:00', { day: addDays(toDay(new Date()), 61) }, 'TOO_FAR'],
  ])('refuses %s', async (_, from, to, changes, code) => {
    const res = await book(student, hall, from, to, changes).expect(400);
    expect(res.body.error.code).toBe(code);
  });

  it('confirms at once when the facility needs no approval', async () => {
    const room = await newFacility(admin, { requiresApproval: false });
    const res = await book(student, room, '09:00', '10:00').expect(201);
    expect(res.body.booking.status).toBe('approved');
  });

  it('refuses a facility that is switched off', async () => {
    const closed = await newFacility(admin, { isActive: false });
    await book(student, closed, '09:00', '10:00').expect(404);
  });
});

describe('privacy', () => {
  it('needs a login', async () => {
    await request(app).get('/api/bookings/mine').expect(401);
    await request(app).get('/api/facilities').expect(401);
    await request(app).post('/api/bookings').send(bookingFor(hall, '09:00', '10:00')).expect(401);
  });

  it('does not let a user cancel or see the booking of another user', async () => {
    const other = await newUser();
    const res = await book(student, hall, '09:00', '11:00').expect(201);
    await other.agent.post(`/api/bookings/${res.body.booking._id}/cancel`).expect(404);
    const mine = await other.agent.get('/api/bookings/mine').expect(200);
    expect(mine.body.bookings).toHaveLength(0);
  });

  it('shows busy times without the name or purpose', async () => {
    await book(student, hall, '09:00', '11:00').expect(201);
    const day = tomorrow();
    const res = await student.agent.get(`/api/availability?from=${day}&to=${day}`).expect(200);
    expect(res.body.busy).toHaveLength(1);
    expect(Object.keys(res.body.busy[0]).sort()).toEqual([
      '_id', 'end', 'facility', 'start', 'status',
    ]);
  });
});
