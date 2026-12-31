import { config } from '../config.js';
import { Facility } from '../models/Facility.js';
import { User } from '../models/User.js';
import { DEMO_EMAILS } from '../seed/data.js';
import { AppError } from '../utils/AppError.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 'asha@gmail.com' -> 'a•••@gmail.com' */
const hideEmail = (email) => email.replace(/^(.)[^@]*/, '$1•••');

// The buttons on the demo login page must keep working for the next visitor.
const isDemoLogin = (user) =>
  config.demoMode && Object.values(DEMO_EMAILS).includes(user.email);

/** Why this person cannot be changed from the website, or null if they can. */
function lockedReason(actor, user) {
  if (user.id === actor.id) return 'You cannot change your own account';
  if (user.role === 'superadmin') return 'A super admin can only be changed from the command line';
  if (isDemoLogin(user)) return 'This demo account cannot be changed';
  return null;
}

export async function listUsers(actor, search) {
  const match = { $regex: escapeRegex(search), $options: 'i' };
  // Anyone can open the public demo as super admin, so there we hide email
  // addresses and do not let people search by them.
  const query = config.demoMode ? { name: match } : { $or: [{ name: match }, { email: match }] };
  const [users, facilities] = await Promise.all([
    User.find(query).sort({ name: 1 }).limit(200),
    Facility.find().select('name managers').sort({ name: 1 }).lean(),
  ]);
  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: config.demoMode ? hideEmail(user.email) : user.email,
    department: user.department,
    role: user.role,
    isActive: user.isActive,
    facilities: facilities
      .filter((facility) => facility.managers.some((id) => id.equals(user.id)))
      .map((facility) => facility.name),
    lockedReason: lockedReason(actor, user),
  }));
}

export async function updateUser(actor, userId, changes) {
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  const reason = lockedReason(actor, user);
  if (reason) throw new AppError(403, 'USER_LOCKED', reason);

  user.set(changes);
  if (user.role === 'requester' || !user.isActive) {
    // They stop looking after facilities, so each one needs somebody else.
    const alone = await Facility.findOne({ managers: [user.id] });
    if (alone) {
      throw new AppError(
        409,
        'ONLY_ADMIN',
        `${user.name} is the only admin of ${alone.name}. Add another admin there first.`,
      );
    }
    await Facility.updateMany({ managers: user.id }, { $pull: { managers: user.id } });
  }
  await user.save();
}

export async function setManagers(facilityId, ids) {
  const managers = [...new Set(ids)];
  const allowed = await User.countDocuments({
    _id: { $in: managers },
    role: { $in: ['admin', 'superadmin'] },
    isActive: true,
  });
  if (allowed !== managers.length) {
    throw new AppError(400, 'NOT_AN_ADMIN', 'Choose only active admins');
  }
  const facility = await Facility.findByIdAndUpdate(facilityId, { managers });
  if (!facility) throw new AppError(404, 'NOT_FOUND', 'Facility not found');
}
