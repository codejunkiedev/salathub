import { lazyWithReload } from '@/lib/lazy';

export * from './sign-out-modal';
export * from './delete-confirmation-modal';
export * from './orientation-picker-modal';

export const AnnouncementModal = lazyWithReload(() =>
  import('./announcement-modal').then(m => ({ default: m.AnnouncementModal }))
);
export const EventModal = lazyWithReload(() =>
  import('./event-modal').then(m => ({ default: m.EventModal }))
);
export const PostModal = lazyWithReload(() =>
  import('./post-modal').then(m => ({ default: m.PostModal }))
);
export const MapModal = lazyWithReload(() =>
  import('./map-modal').then(m => ({ default: m.MapModal }))
);
export const PrayerTimingsModal = lazyWithReload(() =>
  import('./prayer-timings-modal').then(m => ({ default: m.PrayerTimingsModal }))
);
export const CalculationSettingsModal = lazyWithReload(() =>
  import('./calculation-settings-modal').then(m => ({ default: m.CalculationSettingsModal }))
);
export const ScreenModal = lazyWithReload(() =>
  import('./screen-modal').then(m => ({ default: m.ScreenModal }))
);
export { ScreenAssignmentModal } from './screen-assignment-modal';
export const YouTubeVideoModal = lazyWithReload(() =>
  import('./youtube-video-modal').then(m => ({ default: m.YouTubeVideoModal }))
);
