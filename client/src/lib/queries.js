import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from './api.js';

export const useFacilities = () =>
  useQuery({
    queryKey: ['facilities'],
    queryFn: () => api.get('/facilities'),
    select: (data) => data.facilities,
  });

export const useBusy = (from, to, facility) =>
  useQuery({
    queryKey: ['busy', from, to, facility ?? 'all'],
    queryFn: () =>
      api.get(`/availability?from=${from}&to=${to}${facility ? `&facility=${facility}` : ''}`),
    select: (data) => data.busy,
  });

export const useMyBookings = () =>
  useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: () => api.get('/bookings/mine'),
    select: (data) => data.bookings,
  });

export const useAdminBookings = (status) =>
  useQuery({
    queryKey: ['bookings', 'admin', status],
    queryFn: () => api.get(`/admin/bookings?status=${status}`),
    select: (data) => data.bookings,
  });

export const useSummary = () =>
  useQuery({ queryKey: ['bookings', 'summary'], queryFn: () => api.get('/admin/summary') });

export const useManagedFacilities = () =>
  useQuery({
    queryKey: ['facilities', 'managed'],
    queryFn: () => api.get('/admin/facilities'),
    select: (data) => data.facilities,
  });

export const useUsers = (search = '') =>
  useQuery({
    queryKey: ['users', search],
    queryFn: () => api.get(`/super/users?search=${encodeURIComponent(search)}`),
    select: (data) => data.users,
    placeholderData: keepPreviousData,
  });

/** Runs a change, then reloads whatever it may have changed on screen. */
export function useChange(run, successMessage) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (result) => {
      toast.success(typeof successMessage === 'function' ? successMessage(result) : successMessage);
    },
    onError: (error) => toast.error(error.message),
    // Also after an error: "just taken" means our copy of the calendar is old.
    onSettled: () =>
      client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'me' }),
  });
}
