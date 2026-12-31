import { Clock, MapPin, User, Users } from 'lucide-react';
import { formatDay, toDay, toTime } from '../lib/dates.js';
import { EVENT_TYPES, placeOf, statusOf } from '../lib/labels.js';
import { Badge, StatusBadge } from './ui.jsx';

/** One booking in a list. Buttons go in as children. */
export function BookingInfo({ booking, children }) {
  const { facility, user } = booking;
  return (
    <li className="space-y-3 rounded-lg border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-medium break-words">{booking.purpose}</h3>
          <p className="text-sm text-muted-foreground">{EVENT_TYPES[booking.eventType]}</p>
        </div>
        <StatusBadge status={statusOf(booking)} />
      </div>

      <div className="grid gap-1.5 text-sm sm:grid-cols-2 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&>p]:flex [&>p]:gap-2">
        <p>
          <Clock />
          {formatDay(toDay(booking.start))}, {toTime(booking.start)}–{toTime(booking.end)}
        </p>
        <p>
          <MapPin />
          {facility.name}, {placeOf(facility)}
        </p>
        {user?.name && (
          <p className="min-w-0">
            <User />
            <span className="min-w-0 break-words">
              {user.name}
              {user.department && ` (${user.department})`}
            </span>
          </p>
        )}
        <p>
          <Users />
          {booking.attendees} people
        </p>
      </div>

      {booking.equipment.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {booking.equipment.map((item) => (
            <Badge key={item} variant="secondary">
              {item}
            </Badge>
          ))}
        </div>
      )}
      {booking.notes && (
        <p className="text-sm break-words text-muted-foreground">Note: {booking.notes}</p>
      )}
      {booking.decisionNote && (
        <p className="text-sm break-words">
          <span className="font-medium">Admin’s reply:</span> {booking.decisionNote}
        </p>
      )}
      {booking.decidedBy?.name && (
        <p className="text-sm text-muted-foreground">Decided by {booking.decidedBy.name}</p>
      )}
      {children}
    </li>
  );
}
