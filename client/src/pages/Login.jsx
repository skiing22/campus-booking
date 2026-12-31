import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, ShieldCheck, User } from 'lucide-react';
import { AuthCard } from '../components/AuthCard.jsx';
import { Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../lib/AuthContext.jsx';

export default function Login() {
  const { login, enterDemo, demoMode } = useAuth();
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  // After success the router shows the dashboard, because "user" is now set.
  const attempt = async (action) => {
    setError('');
    setIsBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setIsBusy(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    attempt(() => login(Object.fromEntries(form)));
  };

  return (
    <AuthCard
      title={demoMode ? 'Try the demo' : 'Log in'}
      description={demoMode ? 'No sign-up needed. Pick a side:' : 'Enter your email and password'}
    >
      {demoMode && (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button disabled={isBusy} onClick={() => attempt(() => enterDemo({ role: 'requester' }))}>
              <User /> Try as student
            </Button>
            <Button
              variant="outline"
              disabled={isBusy}
              onClick={() => attempt(() => enterDemo({ role: 'admin' }))}
            >
              <ShieldCheck /> Try as admin
            </Button>
            <Button
              variant="outline"
              className="sm:col-span-2"
              disabled={isBusy}
              onClick={() => attempt(() => enterDemo({ role: 'superadmin' }))}
            >
              <Crown /> Try as super admin
            </Button>
          </div>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or log in
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password">
          <Input name="password" type="password" autoComplete="current-password" required />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" variant={demoMode ? 'outline' : 'default'} className="w-full" disabled={isBusy}>
          {isBusy ? 'Please wait…' : 'Log in'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        No account?{' '}
        <Link to="/register" className="font-medium text-foreground underline underline-offset-4">
          Sign up
        </Link>
      </p>
    </AuthCard>
  );
}
