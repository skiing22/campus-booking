import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { startSession, endSession, requireUser } from '../middleware/auth.js';
import { loginLimit, registerLimit, demoLimit, resendLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { registerBody, loginBody, demoBody, verifyEmailBody } from '../validation.js';
import { DEMO_EMAILS } from '../seed/data.js';
import { AppError } from '../utils/AppError.js';
import { readToken } from '../utils/tokens.js';
import { emailIsOn } from '../email/send.js';
import { sendVerification } from '../email/notify.js';

const router = Router();

// The demo accounts have made-up addresses, so never send anything to them.
const needsConfirming = (user) =>
  emailIsOn && !user.emailVerified && !Object.values(DEMO_EMAILS).includes(user.email);

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
  needsEmailConfirm: needsConfirming(user),
});

// Compared when the email is unknown, so both failures take the same time.
const FAKE_HASH = bcrypt.hashSync('no-such-user', 10);

router.get('/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null, demoMode: config.demoMode });
});

router.post('/register', registerLimit, validate('body', registerBody), async (req, res) => {
  // The schema has no "role" field, so a role sent by the client is dropped.
  const { password, ...details } = req.valid.body;
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ ...details, passwordHash });
    startSession(res, user);
    sendVerification(user);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw err;
  }
});

router.post('/login', loginLimit, validate('body', loginBody), async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email, isActive: true }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? FAKE_HASH);
  if (!user || !matches) {
    throw new AppError(401, 'WRONG_LOGIN', 'Email or password is wrong');
  }
  startSession(res, user);
  res.json({ user: publicUser(user) });
});

router.post('/verify-email', validate('body', verifyEmailBody), async (req, res) => {
  const payload = readToken('verify-email', req.valid.body.token);
  const user =
    payload &&
    (await User.findOneAndUpdate(
      { _id: payload.sub, email: payload.email, isActive: true },
      { emailVerified: true },
    ));
  if (!user) {
    throw new AppError(400, 'BAD_LINK', 'This link is old or not valid. Log in to get a new one.');
  }
  res.status(204).end();
});

router.post('/resend-verification', requireUser, resendLimit, (req, res) => {
  if (needsConfirming(req.user)) sendVerification(req.user);
  res.status(204).end();
});

router.post('/demo', demoLimit, validate('body', demoBody), async (req, res) => {
  if (!config.demoMode) throw new AppError(404, 'NOT_FOUND', 'Demo mode is off');
  const user = await User.findOne({ email: DEMO_EMAILS[req.valid.body.role], isActive: true });
  if (!user) throw new AppError(503, 'DEMO_NOT_READY', 'The demo is starting. Try again soon.');
  startSession(res, user);
  res.json({ user: publicUser(user) });
});

router.post('/logout', (req, res) => {
  endSession(res);
  res.status(204).end();
});

export default router;
