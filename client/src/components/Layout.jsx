import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Building2, Calendar, CheckSquare, List, LogOut, Mail, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/AuthContext.jsx';
import { isAdmin, isSuperAdmin, ROLES } from '../lib/labels.js';
import { Badge, Button, buttonStyle, Loading } from './ui.jsx';

const LINKS = [
  { to: '/', label: 'Dashboard', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/book', label: 'Book Facility', icon: Plus },
  { to: '/my-bookings', label: 'My Bookings', icon: List },
];
const ADMIN_LINKS = [
  { to: '/approvals', label: 'Approvals', icon: CheckSquare },
  { to: '/manage', label: 'Manage Facilities', icon: Building2 },
];
const SUPER_LINKS = [{ to: '/users', label: 'Users', icon: Users }];

export function Layout() {
  const { user, demoMode, logout } = useAuth();
  const links = [
    ...LINKS,
    ...(isAdmin(user) ? ADMIN_LINKS : []),
    ...(isSuperAdmin(user) ? SUPER_LINKS : []),
  ];

  // On a phone the menu scrolls sideways, so bring the current page into view.
  const nav = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => {
    nav.current
      .querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6">
          <Calendar className="size-6 shrink-0" />
          <span className="truncate text-lg">
            Campus <span className="hidden sm:inline">Facility </span>Booking
          </span>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <span className="hidden text-sm text-muted-foreground md:inline">{user.name}</span>
            <Badge variant={isAdmin(user) ? 'default' : 'secondary'}>{ROLES[user.role]}</Badge>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Log out"
              title="Log out"
              onClick={() => logout().catch((error) => toast.error(error.message))}
            >
              <LogOut />
            </Button>
          </div>
        </div>
      </header>

      <nav aria-label="Main" className="border-b bg-background">
        <div ref={nav} className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2.5 md:px-6">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => buttonStyle(isActive ? 'default' : 'ghost', 'sm')}
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
        {demoMode && (
          <p className="mb-6 rounded-lg border bg-secondary px-4 py-2.5 text-sm">
            This is a shared demo. Other visitors can see your name and bookings, and everything is
            deleted when it resets. To try the emails, sign up with your own address.
          </p>
        )}
        {user.needsEmailConfirm && <ConfirmEmail email={user.email} />}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

function ConfirmEmail({ email }) {
  const [isSent, setIsSent] = useState(false);
  const resend = async () => {
    setIsSent(true);
    try {
      await api.post('/auth/resend-verification');
      toast.success('A new link is on its way.');
    } catch (error) {
      setIsSent(false);
      toast.error(error.message);
    }
  };
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-lg border bg-yellow-50 px-4 py-3 text-sm sm:flex-row sm:items-center">
      <Mail className="hidden size-5 shrink-0 sm:block" />
      <p className="min-w-0 flex-1 break-words">
        Open the link we sent to <span className="font-medium">{email}</span> to get booking updates by
        email. Check your spam folder too.
      </p>
      <Button variant="outline" size="sm" disabled={isSent} onClick={resend}>
        Send again
      </Button>
    </div>
  );
}
