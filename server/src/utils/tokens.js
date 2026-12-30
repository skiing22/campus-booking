import jwt from 'jsonwebtoken';
import { config } from '../config.js';

// The purpose is part of the token, so an email link can never be used as a login.
export function signToken(purpose, userId, extra = {}) {
  return jwt.sign(extra, config.jwtSecret, {
    subject: userId,
    audience: purpose,
    expiresIn: '1d',
  });
}

/** Returns the token's content, or null if it is missing, expired or changed. */
export function readToken(purpose, token) {
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret, { audience: purpose, algorithms: ['HS256'] });
  } catch {
    return null;
  }
}
