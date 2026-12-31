import { beforeEach, describe, expect, it } from 'vitest';
import { Booking } from '../src/models/Booking.js';
import { bookingFor, newFacility, newUser, useTestDb } from './helpers.js';

useTestDb();

let admin;
let student;
let hall;
let bookingId;

beforeEach(async () => {
  admin = await newUser('admin');
  student = await newUser();
  hall = await newFacility(admin);
  const res = await student.agent.post('/api/bookings').send(bookingFor(hall, '09:00', '11:00'));
  bookingId = res.body.booking._id;
});

const decide = (who, action, body = {}) =>
  who.agent.post(`/api/admin/bookings/${bookingId}/${action}`).send(body);

describe('decisions', () => {
  it('approves a request and shows it to the student', async () => {
    await decide(admin, 'approve').expect(200);
    const res = await student.agent.get('/api/bookings/mine').expect(200);
    expect(res.body.bookings[0].status).toBe('approved');
  });

  it('frees the time after rejecting', async () => {
    await decide(admin, 'reject', { note: 'Hall under repair' }).expect(200);
    await student.agent
      .post('/api/bookings')
      .send(bookingFor(hall, '10:00', '12:00'))
      .expect(201);
  });

  it('needs a reason to reject', async () => {
    await decide(admin, 'reject', { note: '  ' }).expect(400);
  });

  it('allows only one decision when two arrive together', async () => {
    const results = await Promise.all([
      decide(admin, 'approve'),
      decide(admin, 'reject', { note: 'No' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const saved = await Booking.findById(bookingId);
    expect(saved.active).toBe(saved.status === 'approved');
  });

  it('blocks students and admins of other facilities', async () => {
    const otherAdmin = await newUser('admin');
    await decide(student, 'approve').expect(403);
    await decide(otherAdmin, 'approve').expect(404);
    const res = await otherAdmin.agent.get('/api/admin/bookings').expect(200);
    expect(res.body.bookings).toHaveLength(0);
  });

  it('does not reveal the email address of the requester', async () => {
    const res = await admin.agent.get('/api/admin/bookings').expect(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(JSON.stringify(res.body)).not.toContain(student.email);
  });

  it('counts requests for the dashboard', async () => {
    const res = await admin.agent.get('/api/admin/summary').expect(200);
    expect(res.body).toEqual({ facilities: 1, pending: 1, approved: 0, rejected: 0 });
  });
});

describe('managing facilities', () => {
  const facility = {
    name: 'New Lab',
    type: 'laboratory',
    building: 'IT Complex',
    capacity: 40,
    opensAt: '09:00',
    closesAt: '17:00',
  };

  it('creates a facility for the logged-in admin only', async () => {
    const other = await newUser('admin');
    const res = await admin.agent
      .post('/api/admin/facilities')
      .send({ ...facility, managers: [other.id] })
      .expect(201);
    expect(res.body.facility.managers).toEqual([admin.id]);
  });

  it('refuses a repeated name and wrong hours', async () => {
    await admin.agent.post('/api/admin/facilities').send(facility).expect(201);
    await admin.agent.post('/api/admin/facilities').send(facility).expect(409);
    await admin.agent.patch(`/api/admin/facilities/${hall}`).send({ closesAt: '07:00' }).expect(400);
  });

  it('does not let an admin edit a facility they do not manage', async () => {
    const other = await newUser('admin');
    await other.agent.patch(`/api/admin/facilities/${hall}`).send({ capacity: 5 }).expect(404);
  });

  it('hides a switched-off facility from students', async () => {
    await admin.agent.patch(`/api/admin/facilities/${hall}`).send({ isActive: false }).expect(200);
    const res = await student.agent.get('/api/facilities').expect(200);
    expect(res.body.facilities).toHaveLength(0);
  });
});
