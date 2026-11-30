import { lazyWithReload } from '@/lib/lazy';

export * from './error-display';
export * from './logout';
export * from './paused-display';
export * from './powered-by-badge';

export const PrayerTimingDisplay = lazyWithReload(() =>
  import('./prayer-timings').then(m => ({ default: m.PrayerTimingDisplay }))
);
export const AnnouncementsDisplay = lazyWithReload(() =>
  import('./announcements').then(m => ({ default: m.AnnouncementsDisplay }))
);
export const PostsDisplay = lazyWithReload(() =>
  import('./posts').then(m => ({ default: m.PostsDisplay }))
);
export const EventsDisplay = lazyWithReload(() =>
  import('./events').then(m => ({ default: m.EventsDisplay }))
);
export const WeatherDisplay = lazyWithReload(() =>
  import('./weather').then(m => ({ default: m.WeatherDisplay }))
);
export const FollowQrDisplay = lazyWithReload(() =>
  import('./follow-qr').then(m => ({ default: m.FollowQrDisplay }))
);
export const YouTubeVideoDisplay = lazyWithReload(() =>
  import('./youtube-videos').then(m => ({ default: m.YouTubeVideoDisplay }))
);
export const AyatHadithDisplay = lazyWithReload(() =>
  import('./ayat-hadith').then(m => ({ default: m.AyatHadithDisplay }))
);
