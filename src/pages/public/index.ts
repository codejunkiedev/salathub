import { lazyWithReload } from '@/lib/lazy';

export const MasjidFollow = lazyWithReload(() => import('./masjid-follow'));
export const Landing = lazyWithReload(() => import('./landing'));
