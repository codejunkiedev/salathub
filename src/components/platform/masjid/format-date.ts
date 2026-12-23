import { format } from 'date-fns';

export const formatDateTime = (value: string | null) =>
  value ? format(new Date(value), 'd MMM yyyy, h:mm a') : '—';
