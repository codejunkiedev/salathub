export enum AuthRoutes {
  Login = '/login',
  LoginWithCode = '/login-with-code',
  Register = '/register',
  ForgotPassword = '/forgot-password',
}

export enum PublicRoutes {
  Landing = '/',
  PrivacyPolicy = '/privacy',
  TermsConditions = '/terms',
  RefundPolicy = '/refund-policy',
  AppSupport = '/support',
  DeleteData = '/delete-data',
  Masjid = '/masjid/:id',
}

export enum PlatformRoutes {
  Overview = '/platform',
  Queue = '/platform/reviews',
  Masjids = '/platform/masjids',
  Masjid = '/platform/masjids/:id',
  Reports = '/platform/reports',
  Support = '/platform/support',
  SupportRequest = '/platform/support/:id',
  Team = '/platform/team',
  AuditLog = '/platform/audit-log',
  Join = '/platform/join',
}

export enum AppRoutes {
  Display = '/display',
  DisplayLogout = '/logout',
  Home = '/admin',
  ResetPassword = '/admin/reset-password',
  Announcements = '/admin/announcements',
  Events = '/admin/events',
  Posts = '/admin/posts',
  YouTubeVideos = '/admin/youtube-videos',
  PrayerTimings = '/admin/prayer-timings',
  Screens = '/admin/screens',
  ScreenDetail = '/admin/screens/:id',
  ScreenCustomTheme = '/admin/screens/:id/customize-theme',
  Settings = '/admin/settings',
  SettingsProfile = '/admin/settings/profile',
  SettingsAlkhairiaApp = '/admin/settings/alkhairia-app',
  SettingsVerification = '/admin/settings/verification',
  SettingsBilling = '/admin/settings/billing',

  SettingsAccount = '/admin/settings/account',
  Moderators = '/admin/moderators',
  NotifyFollowers = '/admin/notify-followers',
  Support = '/admin/support',
  AyatAndHadith = '/admin/ayat-and-hadith',
  AyatAndHadithNew = '/admin/ayat-and-hadith/new',
  AyatAndHadithEdit = '/admin/ayat-and-hadith/:id/edit',
}
