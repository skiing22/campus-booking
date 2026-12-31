import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { loadUser } from './middleware/auth.js';
import { apiLimit } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/errors.js';
import authRoutes from './routes/auth.js';
import facilityRoutes from './routes/facilities.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import superRoutes from './routes/super.js';

export function createApp() {
  const app = express();

  // The host puts one proxy in front of us. Trust it so rate limits see the real IP.
  if (config.isProduction) app.set('trust proxy', 1);

  app.use(helmet());

  // Does not touch the database, so health checks do not keep it awake.
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.use('/api', apiLimit, express.json({ limit: '20kb' }), cookieParser(), loadUser);
  app.use('/api/auth', authRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/super', superRoutes);
  app.use('/api', facilityRoutes);
  app.use('/api', notFound);

  // In production the same server also sends the built React app.
  if (fs.existsSync(config.clientDist)) {
    const indexFile = path.join(config.clientDist, 'index.html');
    app.use('/assets', express.static(path.join(config.clientDist, 'assets'), {
      immutable: true,
      maxAge: '1y',
      fallthrough: false,
    }));
    app.use(express.static(config.clientDist, { index: false }));
    app.get('/{*path}', (req, res) => res.sendFile(indexFile));
  }

  app.use(errorHandler);
  return app;
}
