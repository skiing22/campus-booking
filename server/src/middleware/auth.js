import { config } from '../config.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signToken, readToken } from '../utils/tokens.js';

const COOKIE = 'session';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true, // page scripts cannot read it
  sameSite: 'lax', // other sites cannot send it with their POST requests
  secure: config.isProduction,
  path: '/',
};

export function startSession(res, user) {
  res.cookie(COOKIE, signToken('session', user.id), { ...cookieOptions, maxAge: ONE_DAY_MS });
}

export function endSession(res) {
  res.clearCookie(COOKIE, cookieOptions);
}

/** Sets req.user when the cookie is valid. Reads the user again on every request,
 *  so a disabled account or a changed role takes effect at once. */
export async function loadUser(req, res, next) {
  req.user = null;
  const payload = readToken('session', req.cookies[COOKIE]);
  if (payload) req.user = await User.findOne({ _id: payload.sub, isActive: true });
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) throw new AppError(401, 'NOT_LOGGED_IN', 'Please log in first');
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) throw new AppError(401, 'NOT_LOGGED_IN', 'Please log in first');
  if (!['admin', 'superadmin'].includes(req.user.role)) {
    throw new AppError(403, 'ADMIN_ONLY', 'Only admins can do this');
  }
  next();
}

export function requireSuperAdmin(req, res, next) {
  if (!req.user) throw new AppError(401, 'NOT_LOGGED_IN', 'Please log in first');
  if (req.user.role !== 'superadmin') {
    throw new AppError(403, 'SUPER_ADMIN_ONLY', 'Only a super admin can do this');
  }
  next();
}
