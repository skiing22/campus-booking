import { Suspense, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Building2, Calendar, CheckSquare, List, LogOut, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../lib/AuthContext.jsx';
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

export function Layout() {
  const { user, demoMode, logout } = useAuth();
  const isAdmin = user.role === 'admin';
  const links = isAdmin ? [...LINKS, ...ADMIN_LINKS] : LINKS;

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
            <Badge variant={isAdmin ? 'default' : 'secondary'}>{isAdmin ? 'Admin' : 'Requester'}</Badge>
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
            This is a shared demo. Everything you add is deleted when the demo resets, so please do
            not enter real details.
          </p>
        )}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
