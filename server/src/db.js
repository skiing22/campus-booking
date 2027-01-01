import mongoose from 'mongoose';
import { User } from './models/User.js';
import { Facility } from './models/Facility.js';
import { Booking } from './models/Booking.js';

const MAX_TRIES = 4;

/** Tries again if the database cannot be reached, for example while it wakes up. */
async function connectWithRetry(uri, tries = 1) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  } catch (err) {
    // A wrong address or password will not fix itself, so stop at once.
    if (err.name !== 'MongooseServerSelectionError' || tries >= MAX_TRIES) throw err;
    console.error(`Database not reachable (try ${tries} of ${MAX_TRIES}). Trying again.`);
    await mongoose.disconnect();
    await connectWithRetry(uri, tries + 1);
  }
}

export async function connectDb(uri) {
  await connectWithRetry(uri);
  // Wait until every index exists. The unique slot index is what stops double
  // bookings, so the server must not accept requests before it is ready.
  await Promise.all([User.init(), Facility.init(), Booking.init()]);
}

export function disconnectDb() {
  return mongoose.disconnect();
}
