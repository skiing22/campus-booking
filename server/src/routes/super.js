import { Router } from 'express';
import { requireSuperAdmin } from '../middleware/auth.js';
import { writeLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { listUsers, setManagers, updateUser } from '../services/userService.js';
import { idParams, managersBody, updateUserBody, usersQuery } from '../validation.js';

const router = Router();
router.use(requireSuperAdmin);

router.get('/users', validate('query', usersQuery), async (req, res) => {
  res.json({ users: await listUsers(req.user, req.valid.query.search) });
});

router.patch(
  '/users/:id',
  writeLimit,
  validate('params', idParams),
  validate('body', updateUserBody),
  async (req, res) => {
    await updateUser(req.user, req.valid.params.id, req.valid.body);
    res.status(204).end();
  },
);

router.put(
  '/facilities/:id/managers',
  writeLimit,
  validate('params', idParams),
  validate('body', managersBody),
  async (req, res) => {
    await setManagers(req.valid.params.id, req.valid.body.managers);
    res.status(204).end();
  },
);

export default router;
