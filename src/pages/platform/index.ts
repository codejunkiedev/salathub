import { lazyWithReload } from '@/lib/lazy';

export const PlatformOverview = lazyWithReload(() => import('./overview'));
export const PlatformQueue = lazyWithReload(() => import('./queue'));
export const PlatformMasjids = lazyWithReload(() => import('./masjids'));
export const PlatformMasjidDetail = lazyWithReload(() => import('./masjid-detail'));
export const PlatformReports = lazyWithReload(() => import('./reports'));
export const PlatformSupport = lazyWithReload(() => import('./support'));
export const PlatformSupportRequest = lazyWithReload(() => import('./support-request'));
