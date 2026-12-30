import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { BookingInfo } from '../components/BookingInfo.jsx';
import { Button, buttonStyle, Card, Dialog, Empty, Loaded } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { formatDay, toDay, toTime } from '../lib/dates.js';
import { useChange, useMyBookings } from '../lib/queries.js';

const canCancel = (booking) =>
  ['pending', 'approved'].includes(booking.status) && new Date(booking.start) > new Date();

export default function MyBookings() {
  const query = useMyBookings();
  const [selected, setSelected] = useState(null);
  const cancel = useChange((id) => api.post(`/bookings/${id}/cancel`), 'Booking cancelled.');
  const close = () => setSelected(null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">My Bookings</h1>
      <Card>
        <Loaded query={query}>
          {(bookings) =>
            bookings.length ? (
              <ul className="space-y-3">
                {bookings.map((booking) => (
                  <BookingInfo key={booking._id} booking={booking}>
                    {canCancel(booking) && (
                      <Button variant="outline" size="sm" onClick={() => setSelected(booking)}>
                        Cancel booking
                      </Button>
                    )}
                  </BookingInfo>
                ))}
              </ul>
            ) : (
              <Empty icon={CalendarDays} title="No bookings yet">
                <Link to="/book" className={buttonStyle('default', 'sm', 'mt-3')}>
                  Book Facility
                </Link>
              </Empty>
            )
          }
        </Loaded>
      </Card>

      {selected && (
        <Dialog
          title="Cancel this booking?"
          description="The time becomes free for others at once. You cannot undo this."
          onClose={close}
        >
          <p className="text-sm">
            <span className="font-medium">{selected.purpose}</span>
            <br />
            {selected.facility.name}, {formatDay(toDay(selected.start))},{' '}
            {toTime(selected.start)}–{toTime(selected.end)}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={close}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(selected._id, { onSettled: close })}
            >
              Cancel booking
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
