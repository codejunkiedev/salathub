import { lazyWithReload } from '@/lib/lazy';

export const Home = lazyWithReload(() => import('./home'));
export const SettingsAccount = lazyWithReload(() => import('./settings/account'));
export const Announcements = lazyWithReload(() => import('./announcements'));
export const Events = lazyWithReload(() => import('./events'));
export const Posts = lazyWithReload(() => import('./posts'));
export const PrayerTimings = lazyWithReload(() => import('./prayer-timings'));
export const Settings = lazyWithReload(() => import('./settings'));

export const SettingsProfile = lazyWithReload(() => import('./settings/profile'));
export const SettingsAlkhairiaApp = lazyWithReload(() => import('./settings/alkhairia-app'));
export const SettingsVerification = lazyWithReload(() => import('./settings/verification'));
export const SettingsBilling = lazyWithReload(() => import('./settings/billing'));
export const Screens = lazyWithReload(() => import('./screens'));
export const ScreenDetail = lazyWithReload(() => import('./screen-detail'));
export const Display = lazyWithReload(() => import('./display'));
export const DisplayLogout = lazyWithReload(() => import('./display-logout'));
export const YouTubeVideos = lazyWithReload(() => import('./youtube-videos'));
export const Moderators = lazyWithReload(() => import('./moderators'));
export const NotifyFollowers = lazyWithReload(() => import('./notify-followers'));
export const Support = lazyWithReload(() => import('./support'));
export const AyatAndHadith = lazyWithReload(() => import('./ayat-and-hadith'));
export const AyatHadithDesigner = lazyWithReload(() => import('./ayat-hadith-designer'));
export const CustomThemeEditor = lazyWithReload(() => import('./custom-theme-editor'));
