export const FACILITY_TYPES = {
  seminar_hall: 'Seminar hall',
  auditorium: 'Auditorium',
  sports_ground: 'Sports ground',
  conference_room: 'Conference room',
  laboratory: 'Laboratory',
  other: 'Other',
};

export const EVENT_TYPES = {
  seminar: 'Seminar',
  workshop: 'Workshop',
  conference: 'Conference',
  meeting: 'Meeting',
  sports: 'Sports',
  cultural: 'Cultural',
  academic: 'Academic',
  other: 'Other',
};

export const placeOf = (facility) => [facility.building, facility.room].filter(Boolean).join(', ');

/** A request nobody answered before its start time is shown as expired. */
export const statusOf = (booking) =>
  booking.status === 'pending' && new Date(booking.start) <= new Date()
    ? 'expired'
    : booking.status;

export const ROLES = { requester: 'Requester', admin: 'Admin', superadmin: 'Super Admin' };

/** True for both kinds of admin. */
export const isAdmin = (user) => user.role !== 'requester';
export const isSuperAdmin = (user) => user.role === 'superadmin';
