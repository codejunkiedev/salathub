import { PlatformRoutes } from '@/constants';

export const MASJID_TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'verification', label: 'Verification' },
  { value: 'billing', label: 'Billing' },
  { value: 'screens', label: 'Screens' },
  { value: 'support', label: 'Support & reports' },
  { value: 'activity', label: 'Activity' },
] as const;

export type MasjidTab = (typeof MASJID_TABS)[number]['value'];

/** A masjid's platform page, opened on one of its tabs. */
export const masjidPath = (id: string, tab: MasjidTab = 'overview') =>
  PlatformRoutes.Masjid.replace(':id', id) + (tab === 'overview' ? '' : `?tab=${tab}`);
