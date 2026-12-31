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
  // Where links in emails point. Render sets RENDER_EXTERNAL_URL by itself.
  appUrl: (
    process.env.APP_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    'http://localhost:3000'
  ).replace(/\/$/, ''),
  brevoApiKey: process.env.BREVO_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || '',
  // The demo admin has a made-up address, so its emails go to the site owner.
  // Set DEMO_ADMIN_EMAIL to use another inbox, or leave it empty to send none.
  demoAdminEmail: process.env.DEMO_ADMIN_EMAIL ?? process.env.EMAIL_FROM ?? '',
  clientDist: path.resolve(here, '../../client/dist'),
};

if (isProduction && (config.jwtSecret === DEV_SECRET || config.jwtSecret.length < 32)) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 characters');
}
if (config.brevoApiKey && !config.emailFrom) {
  throw new Error('Set EMAIL_FROM to the sender address you verified in Brevo');
}
if (isProduction && !process.env.MONGODB_URI) {
  throw new Error('Set MONGODB_URI');
}
