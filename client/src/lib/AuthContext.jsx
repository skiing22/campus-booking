import { createContext, use } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const client = useQueryClient();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get('/auth/me'),
    staleTime: Infinity,
  });

  // Forget everything the last user loaded, then remember the new one.
  const setUser = (user) => {
    const demoMode = client.getQueryData(['me'])?.demoMode ?? false;
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    client.setQueryData(['me'], { user, demoMode });
  };

  const enter = (path) => async (body) => setUser((await api.post(path, body)).user);

  const value = {
    user: data?.user ?? null,
    demoMode: data?.demoMode ?? false,
    isLoading: isPending,
    error,
    retry: refetch,
    login: enter('/auth/login'),
    register: enter('/auth/register'),
    enterDemo: enter('/auth/demo'),
    logout: async () => {
      await api.post('/auth/logout');
      setUser(null);
    },
  };
  return <AuthContext value={value}>{children}</AuthContext>;
}

export const useAuth = () => use(AuthContext);
