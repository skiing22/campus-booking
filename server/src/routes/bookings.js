import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { writeLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { createBookingBody, idParams } from '../validation.js';
import { cancelBooking, createBooking, listMyBookings } from '../services/bookingService.js';

const router = Router();
router.use(requireUser);

router.get('/mine', async (req, res) => {
  res.json({ bookings: await listMyBookings(req.user) });
});

router.post('/', writeLimit, validate('body', createBookingBody), async (req, res) => {
  const booking = await createBooking(req.user, req.valid.body);
  res.status(201).json({ booking });
});

router.post('/:id/cancel', writeLimit, validate('params', idParams), async (req, res) => {
  res.json({ booking: await cancelBooking(req.user, req.valid.params.id) });
});

export default router;
