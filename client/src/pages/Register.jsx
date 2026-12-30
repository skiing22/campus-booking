import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard.jsx';
import { Button, Field, Input } from '../components/ui.jsx';
import { useAuth } from '../lib/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setIsBusy(true);
    try {
      await register(Object.fromEntries(form));
    } catch (err) {
      setError(err.message);
      setIsBusy(false);
    }
  };

  return (
    <AuthCard title="Sign up" description="Create an account to request bookings">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name">
          <Input name="name" autoComplete="name" maxLength={60} required />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" maxLength={120} required />
        </Field>
        <Field label="Department (optional)">
          <Input name="department" maxLength={60} />
        </Field>
        <Field label="Password" hint="At least 8 characters">
          <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={isBusy}>
          {isBusy ? 'Please wait…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Have an account?{' '}
        <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
