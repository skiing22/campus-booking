import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const limiter = (limit, options = {}) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) =>
      res.status(429).json({
        error: { code: 'TOO_MANY_REQUESTS', message: 'Too many tries. Please wait a few minutes.' },
      }),
    ...options,
  });

export const apiLimit = limiter(600);
export const loginLimit = limiter(10, { skipSuccessfulRequests: true });
export const registerLimit = limiter(10);
export const demoLimit = limiter(40);
export const resendLimit = limiter(3);
export const writeLimit = limiter(80);
