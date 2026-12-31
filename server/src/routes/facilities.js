import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { availabilityQuery } from '../validation.js';
import { Facility } from '../models/Facility.js';
import { Booking } from '../models/Booking.js';
import { AppError } from '../utils/AppError.js';
import { addDays, toDate } from '../utils/slots.js';

const router = Router();
router.use(requireUser);

const MAX_RANGE_DAYS = 42; // six calendar weeks

router.get('/facilities', async (req, res) => {
  const facilities = await Facility.find({ isActive: true }).select('-managers').sort({ name: 1 }).lean();
  res.json({ facilities });
});

/** Busy times only. It never says who booked or why. */
router.get('/availability', validate('query', availabilityQuery), async (req, res) => {
  const { from, to, facility } = req.valid.query;
  if (to < from || to > addDays(from, MAX_RANGE_DAYS)) {
    throw new AppError(400, 'INVALID_INPUT', `Choose a range of up to ${MAX_RANGE_DAYS} days`);
  }
  const query = {
    active: true,
    start: { $lt: toDate(addDays(to, 1), '00:00') },
    end: { $gt: toDate(from, '00:00') },
  };
  if (facility) query.facility = facility;

  const busy = await Booking.find(query)
    .select('facility start end status')
    .sort({ start: 1 })
    .lean();
  res.json({ busy });
});

export default router;
