import { Link } from 'react-router-dom';
import { Building2, CalendarDays, CheckCircle, Clock, XCircle } from 'lucide-react';
import { BookingInfo } from '../components/BookingInfo.jsx';
import { buttonStyle, Card, Empty, Loaded } from '../components/ui.jsx';
import { useAuth } from '../lib/AuthContext.jsx';
import { isAdmin, isSuperAdmin, statusOf } from '../lib/labels.js';
import { useAdminBookings, useFacilities, useMyBookings, useSummary } from '../lib/queries.js';

function Stats({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="rounded-xl border bg-background p-4 sm:p-6">
          <dt className="flex items-start justify-between gap-2 text-sm">
            {label}
            <Icon className="size-4 shrink-0 text-muted-foreground" />
          </dt>
          <dd className={`mt-3 text-2xl tabular-nums ${color ?? ''}`}>{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}

function AdminDashboard() {
  const { data: counts } = useSummary();
  const pending = useAdminBookings('pending');
  return (
    <>
      <Stats
        items={[
          { label: 'Facilities Managed', value: counts?.facilities, icon: Building2 },
          { label: 'Pending Approvals', value: counts?.pending, icon: Clock, color: 'text-yellow-700' },
          { label: 'Approved Bookings', value: counts?.approved, icon: CheckCircle, color: 'text-green-700' },
          { label: 'Rejected Bookings', value: counts?.rejected, icon: XCircle, color: 'text-red-700' },
        ]}
      />
      <Card
        title="Waiting for you"
        description="Requests that start soonest come first"
        action={
          <Link to="/approvals" className={buttonStyle('outline', 'sm')}>
            See all
          </Link>
        }
      >
        <Loaded query={pending}>
          {(bookings) =>
            bookings.length ? (
              <ul className="space-y-3">
                {bookings.slice(0, 3).map((booking) => (
                  <BookingInfo key={booking._id} booking={booking} />
                ))}
              </ul>
            ) : (
              <Empty icon={CheckCircle} title="All caught up">
                No requests need your attention.
              </Empty>
            )
          }
        </Loaded>
      </Card>
    </>
  );
}

function RequesterDashboard() {
  const { data: facilities } = useFacilities();
  const mine = useMyBookings();
  const count = (status) => mine.data?.filter((b) => statusOf(b) === status).length;
  const upcoming = (bookings) =>
    bookings
      .filter((b) => ['pending', 'approved'].includes(statusOf(b)) && new Date(b.end) > new Date())
      .reverse()
      .slice(0, 4);

  return (
    <>
      <Stats
        items={[
          { label: 'Total Facilities', value: facilities?.length, icon: Building2 },
          { label: 'Pending Requests', value: count('pending'), icon: Clock, color: 'text-yellow-700' },
          { label: 'Approved Bookings', value: count('approved'), icon: CheckCircle, color: 'text-green-700' },
          { label: 'All My Bookings', value: mine.data?.length, icon: CalendarDays },
        ]}
      />
      <Card
        title="Coming up"
        description="Your next bookings and open requests"
        action={
          <Link to="/book" className={buttonStyle('default', 'sm')}>
            Book Facility
          </Link>
        }
      >
        <Loaded query={mine}>
          {(bookings) =>
            upcoming(bookings).length ? (
              <ul className="space-y-3">
                {upcoming(bookings).map((booking) => (
                  <BookingInfo key={booking._id} booking={booking} />
                ))}
              </ul>
            ) : (
              <Empty icon={CalendarDays} title="Nothing coming up">
                Your next booking will show here.
              </Empty>
            )
          }
        </Loaded>
      </Card>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const title = isSuperAdmin(user) ? 'Super Admin Dashboard' : 'Admin Dashboard';
  return (
    <div className="space-y-6">
      <h1 className="text-2xl">{isAdmin(user) ? title : 'Dashboard'}</h1>
      {isAdmin(user) ? <AdminDashboard /> : <RequesterDashboard />}
    </div>
  );
}
