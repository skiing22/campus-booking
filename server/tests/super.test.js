import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { testOutbox } from '../src/email/send.js';
import { Facility } from '../src/models/Facility.js';
import { User } from '../src/models/User.js';
import { resetDemoData } from '../src/seed/reset.js';
import { app, bookingFor, newFacility, newUser, useTestDb } from './helpers.js';

useTestDb();

let boss;
let admin;
let student;
let hall;

beforeEach(async () => {
  testOutbox.length = 0;
  boss = await newUser('superadmin');
  admin = await newUser('admin');
  student = await newUser();
  hall = await newFacility(admin);
});

const change = (who, target, body) => who.agent.patch(`/api/super/users/${target.id}`).send(body);
const assign = (who, managers, facility = hall) =>
  who.agent.put(`/api/super/facilities/${facility}/managers`).send({ managers });
const book = (from, to) =>
  student.agent.post('/api/bookings').send(bookingFor(hall, from, to)).expect(201);

describe('who can use the super admin pages', () => {
  it('refuses students, normal admins and visitors', async () => {
    for (const who of [student, admin]) {
      await who.agent.get('/api/super/users').expect(403);
      await change(who, who, { role: 'admin' }).expect(403);
      await assign(who, [who.id]).expect(403);
    }
    await request(app).get('/api/super/users').expect(401);
  });
});

describe('changing people', () => {
  it('makes a student an admin, and it works at once', async () => {
    await student.agent.get('/api/admin/summary').expect(403);
    await change(boss, student, { role: 'admin' }).expect(204);
    await student.agent.get('/api/admin/summary').expect(200);
  });

  it('never makes a super admin and never changes one', async () => {
    const otherBoss = await newUser('superadmin');
    await change(boss, student, { role: 'superadmin' }).expect(400);
    await change(boss, otherBoss, { role: 'requester' }).expect(403);
    await change(boss, boss, { isActive: false }).expect(403);
  });

  it('keeps the only admin of a facility until somebody else is added', async () => {
    const second = await newUser('admin');
    const res = await change(boss, admin, { role: 'requester' }).expect(409);
    expect(res.body.error.code).toBe('ONLY_ADMIN');
    expect((await User.findById(admin.id)).role).toBe('admin');

    await assign(boss, [admin.id, second.id]).expect(204);
    await change(boss, admin, { role: 'requester' }).expect(204);
    const facility = await Facility.findById(hall);
    expect(facility.managers.map(String)).toEqual([second.id]);
  });

  it('logs out a disabled person at once', async () => {
    await change(boss, student, { isActive: false }).expect(204);
    await student.agent.get('/api/bookings/mine').expect(401);
  });
});

describe('several admins for one facility', () => {
  it('lets any of them decide, and nobody else', async () => {
    const second = await newUser('admin');
    const outsider = await newUser('admin');
    await assign(boss, [admin.id, second.id]).expect(204);
    const { body } = await book('09:00', '10:00');
    const url = `/api/admin/bookings/${body.booking._id}/approve`;
    await outsider.agent.post(url).expect(404);
    await second.agent.post(url).expect(200);
    await admin.agent.post(url).expect(409);
  });

  it('emails each of them about a new request', async () => {
    const second = await newUser('admin');
    await User.updateMany({ role: 'admin' }, { emailVerified: true });
    await assign(boss, [admin.id, second.id]).expect(204);
    await book('09:00', '10:00');
    await vi.waitFor(() => {
      const sent = testOutbox.filter((email) => email.subject === 'New booking request');
      expect(sent.map((email) => email.to).sort()).toEqual([admin.email, second.email].sort());
    });
  });

  it('accepts only active admins, and at least one', async () => {
    await assign(boss, [student.id]).expect(400);
    await assign(boss, []).expect(400);
  });

  it('lets a super admin see and decide everything', async () => {
    const { body } = await book('09:00', '10:00');
    const list = await boss.agent.get('/api/admin/bookings').expect(200);
    expect(list.body.bookings).toHaveLength(1);
    await boss.agent.post(`/api/admin/bookings/${body.booking._id}/approve`).expect(200);
  });
});

describe('the public demo', () => {
  it('hides email addresses, also from search', async () => {
    const res = await boss.agent.get('/api/super/users').expect(200);
    expect(res.body.users.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(res.body)).not.toContain(student.email);
    const found = await boss.agent.get(`/api/super/users?search=${student.email}`).expect(200);
    expect(found.body.users).toHaveLength(0);
  });

  it('protects the accounts behind the demo buttons', async () => {
    await resetDemoData();
    const visitor = request.agent(app);
    await visitor.post('/api/auth/demo').send({ role: 'superadmin' }).expect(200);
    const demoAdmin = await User.findOne({ email: 'admin@demo.campus' });
    await visitor.patch(`/api/super/users/${demoAdmin.id}`).send({ isActive: false }).expect(403);
  });
});
