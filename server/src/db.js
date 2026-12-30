import mongoose from 'mongoose';
import { User } from './models/User.js';
import { Facility } from './models/Facility.js';
import { Booking } from './models/Booking.js';

export async function connectDb(uri) {
  await mongoose.connect(uri);
  // Wait until every index exists. The unique slot index is what stops double
  // bookings, so the server must not accept requests before it is ready.
  await Promise.all([User.init(), Facility.init(), Booking.init()]);
}

export function disconnectDb() {
  return mongoose.disconnect();
}
