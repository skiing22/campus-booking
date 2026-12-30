import { useState } from 'react';
import { CheckCircle, Inbox, X, Check } from 'lucide-react';
import { BookingInfo } from '../components/BookingInfo.jsx';
import { Button, Card, Dialog, Empty, Field, Loaded, Textarea } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useAdminBookings, useChange, useSummary } from '../lib/queries.js';

const TABS = ['pending', 'approved', 'rejected'];

export default function Approvals() {
  const [status, setStatus] = useState('pending');
  const [rejecting, setRejecting] = useState(null);
  const { data: counts } = useSummary();
  const query = useAdminBookings(status);

  const approve = useChange((id) => api.post(`/admin/bookings/${id}/approve`), 'Booking approved.');
  const reject = useChange(
    ({ id, note }) => api.post(`/admin/bookings/${id}/reject`, { note }),
    'Booking rejected.',
  );
  const close = () => setRejecting(null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Booking Approvals</h1>

      <div role="group" aria-label="Show" className="flex w-fit gap-1 rounded-xl bg-muted p-1">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={status === name}
            onClick={() => setStatus(name)}
            className="h-9 rounded-lg px-3 text-sm font-medium capitalize aria-pressed:bg-background"
          >
            {name} {counts && <span className="tabular-nums">({counts[name]})</span>}
          </button>
        ))}
      </div>

      <Card>
        <Loaded query={query}>
          {(bookings) =>
            bookings.length ? (
              <ul className="space-y-3">
                {bookings.map((booking) => (
                  <BookingInfo key={booking._id} booking={booking}>
                    {status === 'pending' && (
                      <div className="flex gap-2 border-t pt-3">
                        <Button
                          className="flex-1 sm:flex-none"
                          disabled={approve.isPending}
                          onClick={() => approve.mutate(booking._id)}
                        >
                          <Check /> Approve
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 sm:flex-none"
                          onClick={() => setRejecting(booking)}
                        >
                          <X /> Reject
                        </Button>
                      </div>
                    )}
                  </BookingInfo>
                ))}
              </ul>
            ) : status === 'pending' ? (
              <Empty icon={CheckCircle} title="All caught up">
                No requests need your attention.
              </Empty>
            ) : (
              <Empty icon={Inbox} title={`No ${status} bookings`} />
            )
          }
        </Loaded>
      </Card>

      {rejecting && (
        <Dialog
          title="Reject this request?"
          description={`${rejecting.purpose}, by ${rejecting.user?.name ?? 'a deleted user'}`}
          onClose={close}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const note = new FormData(event.currentTarget).get('note');
              reject.mutate({ id: rejecting._id, note }, { onSettled: close });
            }}
          >
            <Field label="Reason" hint="The requester will see this">
              <Textarea name="note" maxLength={200} required autoFocus />
            </Field>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={close}>
                Go back
              </Button>
              <Button type="submit" variant="destructive" disabled={reject.isPending}>
                Reject request
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
