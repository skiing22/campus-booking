// Everything is shown in India time, wherever the visitor is.
const timeZone = 'Asia/Kolkata';

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** Date -> '2027-02-01' */
export const toDay = (date) => dayFormat.format(new Date(date));
/** Date -> '09:30' */
export const toTime = (date) => timeFormat.format(new Date(date));
export const today = () => toDay(new Date());

export function addDays(day, count) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

export const formatDay = (day, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  );

const toMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
const fromMinutes = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

export const addMinutes = (time, count) => fromMinutes(toMinutes(time) + count);

/** ('09:00', '10:30') -> ['09:00', '09:30', '10:00'] */
export function halfHours(from, to) {
  const times = [];
  for (let t = toMinutes(from); t < toMinutes(to); t += 30) times.push(fromMinutes(t));
  return times;
}

/** The six weeks (42 days) shown for a month like '2027-02', starting on Monday. */
export function monthGrid(month) {
  const first = `${month}-01`;
  const weekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - weekday));
}

export function shiftMonth(month, count) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}
