import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { Button, Loading } from './components/ui.jsx';
import { useAuth } from './lib/AuthContext.jsx';
import { isAdmin, isSuperAdmin } from './lib/labels.js';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

const VerifyEmail = lazy(() => import('./pages/VerifyEmail.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx'));
const Book = lazy(() => import('./pages/Book.jsx'));
const MyBookings = lazy(() => import('./pages/MyBookings.jsx'));
const Approvals = lazy(() => import('./pages/Approvals.jsx'));
const Manage = lazy(() => import('./pages/Manage.jsx'));
const Users = lazy(() => import('./pages/Users.jsx'));

export default function App() {
  const { user, isLoading, error, retry } = useAuth();

  if (isLoading) return <Loading label="Opening" />;
  if (error) {
    return (
      <main role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p>{error.message}</p>
        <Button onClick={() => retry()}>Try again</Button>
      </main>
    );
  }
  // The email link must work both before and after logging in.
  const verifyEmail = (
    <Suspense fallback={<Loading />}>
      <VerifyEmail />
    </Suspense>
  );
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={verifyEmail} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  // Hiding admin pages here is only for a clean menu. The server checks every request.
  return (
    <Routes>
      <Route path="/verify-email" element={verifyEmail} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="book" element={<Book />} />
        <Route path="my-bookings" element={<MyBookings />} />
        {isAdmin(user) && <Route path="approvals" element={<Approvals />} />}
        {isAdmin(user) && <Route path="manage" element={<Manage />} />}
        {isSuperAdmin(user) && <Route path="users" element={<Users />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
