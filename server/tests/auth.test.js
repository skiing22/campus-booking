import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { User } from '../src/models/User.js';
import { resetDemoData } from '../src/seed/reset.js';
import { app, newUser, useTestDb } from './helpers.js';

useTestDb();

const person = { name: 'Asha', email: 'asha@test.dev', password: 'password123' };

describe('sign up', () => {
  it('ignores a role sent by the client', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...person, role: 'admin' })
      .expect(201);
    expect(res.body.user.role).toBe('requester');
  });

  it('never returns or stores the plain password', async () => {
    const res = await request(app).post('/api/auth/register').send(person).expect(201);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    const saved = await User.findOne({ email: person.email }).select('+passwordHash');
    expect(saved.passwordHash).not.toContain(person.password);
  });

  it('refuses an email that is already used, in any letter case', async () => {
    await request(app).post('/api/auth/register').send(person).expect(201);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...person, email: 'ASHA@test.dev' })
      .expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('log in', () => {
  it('sets a cookie that scripts cannot read', async () => {
    await newUser();
    const { email } = await newUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'password123' })
      .expect(200);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(res.headers['set-cookie'][0]).toMatch(/SameSite=Lax/);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { email } = await newUser();
    const login = (body) => request(app).post('/api/auth/login').send(body);
    const wrong = await login({ email, password: 'wrong-password' }).expect(401);
    const unknown = await login({ email: 'no@test.dev', password: 'password123' }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('refuses an object where text is expected', async () => {
    await newUser();
    await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: 'password123' })
      .expect(400);
  });

  it('logs out a disabled account at once', async () => {
    const { agent, id } = await newUser();
    await agent.get('/api/bookings/mine').expect(200);
    await User.findByIdAndUpdate(id, { isActive: false });
    await agent.get('/api/bookings/mine').expect(401);
  });

  it('clears the session on logout', async () => {
    const { agent } = await newUser();
    await agent.post('/api/auth/logout').expect(204);
    const res = await agent.get('/api/auth/me').expect(200);
    expect(res.body.user).toBeNull();
  });
});

describe('demo login', () => {
  it('opens as student or admin with sample data', async () => {
    await resetDemoData();
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/demo').send({ role: 'admin' }).expect(200);
    expect(res.body.user.role).toBe('admin');
    const list = await agent.get('/api/admin/bookings').expect(200);
    expect(list.body.bookings.length).toBeGreaterThan(0);
  });
});
