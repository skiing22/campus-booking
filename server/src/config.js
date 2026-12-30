import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env'), quiet: true });

const isProduction = process.env.NODE_ENV === 'production';
const DEV_SECRET = 'dev-only-secret-change-me';

export const config = {
  isProduction,
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-booking',
  jwtSecret: process.env.JWT_SECRET || DEV_SECRET,
  demoMode: process.env.DEMO_MODE === 'true',
  clientDist: path.resolve(here, '../../client/dist'),
};

if (isProduction && (config.jwtSecret === DEV_SECRET || config.jwtSecret.length < 32)) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 characters');
}
if (isProduction && !process.env.MONGODB_URI) {
  throw new Error('Set MONGODB_URI');
}
