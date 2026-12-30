import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AuthCard } from '../components/AuthCard.jsx';
import { buttonStyle } from '../components/ui.jsx';
import { api } from '../lib/api.js';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const client = useQueryClient();
  const [result, setResult] = useState(null);

  useEffect(() => {
    api
      .post('/auth/verify-email', { token })
      .then(() => {
        setResult({ title: 'Email confirmed', text: 'You will now get booking updates by email.' });
        client.invalidateQueries({ queryKey: ['me'] });
      })
      .catch((error) => setResult({ title: 'Email not confirmed', text: error.message }));
  }, [token, client]);

  return (
    <AuthCard title={result?.title ?? 'Confirming your email…'} description={result?.text ?? 'One moment'}>
      {result && (
        <Link to="/" className={buttonStyle('default', 'default', 'w-full')}>
          Continue
        </Link>
      )}
    </AuthCard>
  );
}
