import { config } from '../config.js';
import { Booking } from '../models/Booking.js';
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

async function send(user, subject, content) {
  await sendEmail({ to: user, subject, ...buildEmail({ name: user.name, ...content }) });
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
    .populate({ path: 'facility', populate: 'manager' });
  if (!full?.user || !full.facility) return null;
  return {
    booking: full,
    requester: full.user,
    manager: full.facility.manager,
    rows: [
      ['Event', full.purpose],
      ['Place', [full.facility.name, full.facility.building, full.facility.room].filter(Boolean).join(', ')],
      ['Time', formatRange(full.start, full.end)],
    ],
  };
}

const canGetEmail = (user) => user?.isActive && user.emailVerified;
const myBookings = { label: 'See my bookings', url: `${config.appUrl}/my-bookings` };

/** New request: tell the manager. Confirmed at once: tell the requester. */
export const notifyBooked = inBackground(async (saved) => {
  const data = await load(saved);
  if (!data) return;
  const { requester, manager, rows } = data;

  if (saved.status === 'approved') {
    if (!canGetEmail(requester)) return;
    await send(requester, 'Your booking is confirmed', {
      message: 'Your booking is confirmed. No approval was needed.',
      rows,
      button: myBookings,
    });
    return;
  }
  if (!canGetEmail(manager)) return;
  await send(manager, 'New booking request', {
    message: 'A new request is waiting for your decision.',
    rows: [...rows, ['Requested by', requester.name], ['People', saved.attendees], ['Note', saved.notes]],
    button: { label: 'Open approvals', url: `${config.appUrl}/approvals` },
  });
});

export const notifyDecision = inBackground(async (saved) => {
  const data = await load(saved);
  if (!data || !canGetEmail(data.requester)) return;
  const approved = saved.status === 'approved';
  await send(data.requester, approved ? 'Your booking is approved' : 'Your booking was not approved', {
    message: approved
      ? 'Good news! Your booking request is approved.'
      : 'Sorry, your booking request was not approved.',
    rows: [...data.rows, [approved ? 'Note' : 'Reason', saved.decisionNote]],
    button: myBookings,
  });
});

export const notifyCancelled = inBackground(async (saved) => {
  const data = await load(saved);
  if (!data || !canGetEmail(data.manager)) return;
  await send(data.manager, 'A booking was cancelled', {
    message: 'The requester cancelled this booking, so the time is free again.',
    rows: [...data.rows, ['Cancelled by', data.requester.name]],
    button: { label: 'Open the calendar', url: `${config.appUrl}/calendar` },
  });
});
