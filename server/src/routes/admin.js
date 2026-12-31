import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { writeLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { Facility } from '../models/Facility.js';
import { managedBy } from '../services/managedBy.js';
import { countForAdmin, decideBooking, listForAdmin } from '../services/bookingService.js';
import { AppError } from '../utils/AppError.js';
import {
  adminBookingsQuery,
  approveBody,
  createFacilityBody,
  idParams,
  rejectBody,
  updateFacilityBody,
} from '../validation.js';

const router = Router();
router.use(requireAdmin);

const nameTaken = (err) => {
  if (err.code === 11000) {
    throw new AppError(409, 'NAME_TAKEN', 'A facility with this name already exists');
  }
  throw err;
};

router.get('/summary', async (req, res) => {
  res.json(await countForAdmin(req.user));
});

router.get('/bookings', validate('query', adminBookingsQuery), async (req, res) => {
  res.json({ bookings: await listForAdmin(req.user, req.valid.query.status) });
});

router.post(
  '/bookings/:id/approve',
  writeLimit,
  validate('params', idParams),
  validate('body', approveBody),
  async (req, res) => {
    const { params, body } = req.valid;
    res.json({ booking: await decideBooking(req.user, params.id, 'approved', body.note) });
  },
);

router.post(
  '/bookings/:id/reject',
  writeLimit,
  validate('params', idParams),
  validate('body', rejectBody),
  async (req, res) => {
    const { params, body } = req.valid;
    res.json({ booking: await decideBooking(req.user, params.id, 'rejected', body.note) });
  },
);

router.get('/facilities', async (req, res) => {
  const facilities = await Facility.find(managedBy(req.user))
    .populate('managers', 'name')
    .sort({ name: 1 })
    .lean();
  res.json({ facilities });
});

router.post('/facilities', writeLimit, validate('body', createFacilityBody), async (req, res) => {
  const facility = await Facility.create({
    ...req.valid.body,
    managers: [req.user.id],
  }).catch(nameTaken);
  res.status(201).json({ facility });
});

router.patch(
  '/facilities/:id',
  writeLimit,
  validate('params', idParams),
  validate('body', updateFacilityBody),
  async (req, res) => {
    const facility = await Facility.findOne({ _id: req.valid.params.id, ...managedBy(req.user) });
    if (!facility) throw new AppError(404, 'NOT_FOUND', 'Facility not found');
    facility.set(req.valid.body);
    if (facility.closesAt <= facility.opensAt) {
      throw new AppError(400, 'INVALID_INPUT', 'Closing time must be after opening time');
    }
    await facility.save().catch(nameTaken);
    res.json({ facility });
  },
);

export default router;
