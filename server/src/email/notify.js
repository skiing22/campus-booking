import { config } from '../config.js';
import { Booking } from '../models/Booking.js';
import { DEMO_EMAILS } from '../seed/data.js';
import { createDailyLimit } from '../utils/dailyLimit.js';
import { formatRange } from '../utils/slots.js';
import { signToken } from '../utils/tokens.js';
import { sendEmail } from './send.js';
import { buildEmail } from './template.js';

/** Runs in the background. A failed email is logged and never breaks a booking. */
const inBackground =
  (job) =>
  (...args) => {
    job(...args).catch((err) => console.error('Email not sent:', err.message));
  };

async function send(user, subject, content, email = user.email) {
  await sendEmail({ to: { name: user.name, email }, subject, ...buildEmail({ name: user.name, ...content }) });
}

export const sendVerification = inBackground(async (user) => {
  const token = signToken('verify-email', user.id, { email: user.email });
  await send(user, 'Confirm your email', {
    message:
      'Please confirm your email to get updates about your bookings. The link works for 24 hours. If you did not sign up, ignore this email.',
    button: { label: 'Confirm my email', url: `${config.appUrl}/verify-email?token=${token}` },
  });
});

/** Loads the people and place behind a booking, and the rows every email shows. */
async function load(booking) {
  const full = await Booking.findById(booking.id)
    .populate('user')
    .populate({ path: 'facility', populate: 'managers' });
  if (!full?.user || !full.facility) return null;
  return {
    booking: full,
    requester: full.user,
    managers: full.facility.managers,
    rows: [
      ['Event', full.purpose],
      ['Place', [full.facility.name, full.facility.building, full.facility.room].filter(Boolean).join(', ')],
      ['Time', formatRange(full.start, full.end)],
    ],
  };
}

// Anyone can book in the public demo, so limit how many emails reach one inbox.
const underDemoLimit = createDailyLimit(30);

/** The address to use for booking emails, or null if this person gets none. */
function inboxOf(user) {
  if (!user?.isActive) return null;
  const isDemoAdmin = config.demoMode && user.email === DEMO_EMAILS.admin;
  const inbox = isDemoAdmin ? config.demoAdminEmail : user.emailVerified && user.email;
  if (!inbox || (config.demoMode && !underDemoLimit(inbox))) return null;
  return inbox;
}

/** Sends the same news to each admin of a facility. One failure does not stop the rest. */
async function sendToManagers(managers, subject, content) {
  const results = await Promise.allSettled(
    managers.map(async (manager) => {
      const inbox = inboxOf(manager);
      if (inbox) await send(manager, subject, content, inbox);
    }),
  );
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
}

const myBookings = { label: 'See my bookings', url: `${config.appUrl}/my-bookings` };

/** New request: tell the facility's admins. Confirmed at once: tell the requester. */
export const notifyBooked = inBackground(async (saved) => {
  const data = await load(saved);
  if (!data) return;
  const { requester, managers, rows } = data;

  if (saved.status === 'approved') {
    const inbox = inboxOf(requester);
    if (!inbox) return;
    const content = {
      message: 'Your booking is confirmed. No approval was needed.',
      rows,
      button: myBookings,
    };
    await send(requester, 'Your booking is confirmed', content, inbox);
    return;
  }
  const content = {
    message: 'A new request is waiting for your decision.',
    rows: [...rows, ['Requested by', requester.name], ['People', saved.attendees], ['Note', saved.notes]],
    button: { label: 'Open approvals', url: `${config.appUrl}/approvals` },
  };
  await sendToManagers(managers, 'New booking request', content);
});

export const notifyDecision = inBackground(async (saved) => {
  const data = await load(saved);
  const inbox = inboxOf(data?.requester);
  if (!inbox) return;
  const approved = saved.status === 'approved';
  const subject = approved ? 'Your booking is approved' : 'Your booking was not approved';
  const content = {
    message: approved
      ? 'Good news! Your booking request is approved.'
      : 'Sorry, your booking request was not approved.',
    rows: [...data.rows, [approved ? 'Note' : 'Reason', saved.decisionNote]],
    button: myBookings,
  };
  await send(data.requester, subject, content, inbox);
});

export const notifyCancelled = inBackground(async (saved) => {
  const data = await load(saved);
  if (!data) return;
  const content = {
    message: 'The requester cancelled this booking, so the time is free again.',
    rows: [...data.rows, ['Cancelled by', data.requester.name]],
    button: { label: 'Open the calendar', url: `${config.appUrl}/calendar` },
  };
  await sendToManagers(data.managers, 'A booking was cancelled', content);
});
