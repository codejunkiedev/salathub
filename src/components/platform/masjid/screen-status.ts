import type { PlatformScreen } from '@/types';

/** Displays report every 15 minutes, so this allows for one missed report. */
const ONLINE_MS = 35 * 60 * 1000;

export type ScreenStatus = 'online' | 'offline' | 'never';

export const screenStatus = ({
  last_seen_at,
}: Pick<PlatformScreen, 'last_seen_at'>): ScreenStatus =>
  !last_seen_at
    ? 'never'
    : Date.now() - Date.parse(last_seen_at) <= ONLINE_MS
      ? 'online'
      : 'offline';
