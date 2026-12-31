import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { User } from '../src/models/User.js';
import { Facility } from '../src/models/Facility.js';
import { addDays, toDay } from '../src/utils/slots.js';

export const app = createApp();
export const tomorrow = () => addDays(toDay(new Date()), 1);

/** Each test file gets its own database, and each test starts empty. */
export function useTestDb() {
  beforeAll(async () => {
    const url = new URL(inject('mongoUri'));
    url.pathname = `/test-${randomUUID()}`;
    await connectDb(url.toString());
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany()));
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDb();
  });
}

let count = 0;

/** Signs up a new user and returns a client that keeps the login cookie. */
export async function newUser(role = 'requester') {
  count += 1;
  const email = `user${count}@test.dev`;
  const agent = request.agent(app);
  await agent
    .post('/api/auth/register')
    .send({ name: `User ${count}`, email, password: 'password123' })
    .expect(201);
  const user = await User.findOneAndUpdate({ email }, { role }, { returnDocument: 'after' });
  return { agent, id: user.id, email };
}

export async function newFacility(manager, changes = {}) {
  count += 1;
  const facility = await Facility.create({
    name: `Hall ${count}`,
    type: 'seminar_hall',
    building: 'Main Block',
    capacity: 100,
    equipment: ['Projector'],
    opensAt: '08:00',
    closesAt: '20:00',
    managers: [manager.id],
    ...changes,
  });
  return facility.id;
}

export const bookingFor = (facility, startTime, endTime, changes = {}) => ({
  facility,
  day: tomorrow(),
  startTime,
  endTime,
  purpose: 'Test event',
  eventType: 'seminar',
  attendees: 20,
  ...changes,
});
