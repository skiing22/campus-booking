import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { testOutbox } from '../src/email/send.js';
import { buildEmail } from '../src/email/template.js';
import { User } from '../src/models/User.js';
import { resetDemoData } from '../src/seed/reset.js';
import { createDailyLimit } from '../src/utils/dailyLimit.js';
import { Facility } from '../src/models/Facility.js';
import { app, bookingFor, newFacility, newUser, useTestDb } from './helpers.js';

useTestDb();

let admin;
let student;
let hall;

const verify = (user) => User.findByIdAndUpdate(user.id, { emailVerified: true });

// Emails are sent in the background, so wait until the expected one arrives.
const emailTo = (user, subject) =>
  vi.waitFor(() => {
    const email = testOutbox.find((item) => item.to === user.email && item.subject === subject);
    expect(email).toBeDefined();
    return email;
  });
const tokenIn = (email) => new URL(email.text.match(/https?:\S+/)[0]).searchParams.get('token');

beforeEach(async () => {
  testOutbox.length = 0;
  admin = await newUser('admin');
  student = await newUser();
  hall = await newFacility(admin);
});

const book = (facility = hall) =>
  student.agent.post('/api/bookings').send(bookingFor(facility, '09:00', '11:00')).expect(201);

describe('confirming an email address', () => {
  it('confirms with the link from the email', async () => {
    const token = tokenIn(await emailTo(student, 'Confirm your email'));
    await request(app).post('/api/auth/verify-email').send({ token }).expect(204);
    const res = await student.agent.get('/api/auth/me').expect(200);
    expect(res.body.user.needsEmailConfirm).toBe(false);
  });

  it('refuses a changed link', async () => {
    const token = tokenIn(await emailTo(student, 'Confirm your email'));
    await request(app).post('/api/auth/verify-email').send({ token: `${token}x` }).expect(400);
  });

  it('never accepts an email link as a login, or a login as an email link', async () => {
    const token = tokenIn(await emailTo(student, 'Confirm your email'));
    await request(app).get('/api/bookings/mine').set('Cookie', `session=${token}`).expect(401);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: student.email, password: 'password123' });
    const session = res.headers['set-cookie'][0].match(/session=([^;]+)/)[1];
    await request(app).post('/api/auth/verify-email').send({ token: session }).expect(400);
  });

  it('never sends mail to the made-up demo addresses', async () => {
    await resetDemoData();
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/demo').send({ role: 'requester' }).expect(200);
    expect(res.body.user.needsEmailConfirm).toBe(false);
    testOutbox.length = 0;
    await agent.post('/api/auth/resend-verification').expect(204);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(testOutbox).toEqual([]);
  });

  it('sends a new link when asked', async () => {
    await emailTo(student, 'Confirm your email');
    testOutbox.length = 0;
    await student.agent.post('/api/auth/resend-verification').expect(204);
    await emailTo(student, 'Confirm your email');
  });
});

describe('booking emails', () => {
  beforeEach(async () => {
    await verify(admin);
    await verify(student);
  });

  it('tells the manager about a request, then the student about the approval', async () => {
    const { body } = await book();
    const asked = await emailTo(admin, 'New booking request');
    expect(asked.text).toContain('09:00–11:00');
    await admin.agent.post(`/api/admin/bookings/${body.booking._id}/approve`).expect(200);
    await emailTo(student, 'Your booking is approved');
  });

  it('includes the reason when a request is rejected', async () => {
    const { body } = await book();
    await admin.agent
      .post(`/api/admin/bookings/${body.booking._id}/reject`)
      .send({ note: 'Hall under repair' })
      .expect(200);
    const email = await emailTo(student, 'Your booking was not approved');
    expect(email.text).toContain('Reason: Hall under repair');
  });

  it('confirms at once for a facility that needs no approval', async () => {
    await book(await newFacility(admin, { requiresApproval: false }));
    await emailTo(student, 'Your booking is confirmed');
  });

  it('tells the manager when a booking is cancelled', async () => {
    const { body } = await book();
    await student.agent.post(`/api/bookings/${body.booking._id}/cancel`).expect(200);
    await emailTo(admin, 'A booking was cancelled');
  });

  it('sends nothing to an address that is not confirmed', async () => {
    await User.findByIdAndUpdate(student.id, { emailVerified: false });
    const { body } = await book();
    await admin.agent.post(`/api/admin/bookings/${body.booking._id}/approve`).expect(200);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(testOutbox.filter((e) => e.to === student.email && /booking/.test(e.subject))).toEqual([]);
  });

  it('escapes text typed by users', () => {
    const { html } = buildEmail({
      name: '<b>Eve</b>',
      message: 'Hello',
      rows: [['Event', '<img src=x onerror=alert(1)>']],
      button: { label: 'Open', url: 'https://example.com' },
    });
    expect(html).not.toMatch(/<img|<b>/);
  });
});

describe('demo admin emails', () => {
  it('go to the site owner, and the app never shows that address', async () => {
    await resetDemoData();
    const visitor = request.agent(app);
    await visitor.post('/api/auth/demo').send({ role: 'requester' }).expect(200);
    const facility = await Facility.findOne({ name: 'Seminar Hall 2' });
    const { body } = await visitor
      .post('/api/bookings')
      .send(bookingFor(facility.id, '09:00', '11:00'))
      .expect(201);
    const owner = { email: 'owner@test.dev' };
    await emailTo(owner, 'New booking request');
    await visitor.post(`/api/bookings/${body.booking._id}/cancel`).expect(200);
    await emailTo(owner, 'A booking was cancelled');

    const res = await visitor.post('/api/auth/demo').send({ role: 'admin' }).expect(200);
    expect(JSON.stringify(res.body)).not.toContain(owner.email);
  });

  it('stop at the daily limit and start again after 24 hours', () => {
    const allowed = createDailyLimit(2);
    const day = 24 * 60 * 60 * 1000;
    const results = [allowed('a', 0), allowed('a', 1), allowed('a', 2), allowed('b', 2), allowed('a', day)];
    expect(results).toEqual([true, true, false, true, true]);
  });
});
