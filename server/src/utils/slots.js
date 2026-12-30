// All facility hours are in India time, which is always UTC+05:30.
const IST = '+05:30';
export const SLOT_MINUTES = 30;
const SLOT_MS = SLOT_MINUTES * 60 * 1000;

/** ('2027-02-01', '09:00') -> Date */
export function toDate(day, time) {
  return new Date(`${day}T${time}:00${IST}`);
}

/** Splits a booking into the 30-minute slots it covers. The end is not included. */
export function buildSlots(start, end) {
  const slots = [];
  for (let t = start.getTime(); t < end.getTime(); t += SLOT_MS) {
    slots.push(new Date(t));
  }
  return slots;
}

/** True for a real calendar day: '2027-02-28' yes, '2027-02-30' no. */
export function isRealDay(day) {
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
}

/** Date -> '2027-02-01' in India time */
export function toDay(date) {
  return new Date(date.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

const dayText = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
});
const timeText = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** 'Mon, 1 Feb, 2027, 09:00-11:00' in India time */
export function formatRange(start, end) {
  return `${dayText.format(start)}, ${timeText.format(start)}\u2013${timeText.format(end)}`;
}

export function addDays(day, count) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
