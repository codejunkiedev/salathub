import {
  Home,
  Bell,
  BookOpen,
  Clock,
  Settings,
  Images,
  Tickets,
  Monitor,
  Video,
  LifeBuoy,
  Users,
  Send,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { AppRoutes, PlatformRoutes } from '@/constants';
import { usePlan, useUnseenSupportReplies } from '@/hooks';
import { useAuthStore } from '@/store';
import SidebarNav, { type SidebarNavItem, type SidebarProps } from './sidebar-nav';

/**
 * The masjid console's sidebar, with the pages this member's role can open
 */
export default function Sidebar({ onClose, isMobile = false }: SidebarProps) {
  const role = useAuthStore(s => s.role);
  const isPlatformMember = useAuthStore(s => !!s.platformRole);
  const masjidId = useAuthStore(s => s.masjidId);

  const isAdmin = role === 'admin';
  const needsOnboarding = !masjidId;
  const { hasFeature } = usePlan();
  const unseenReplies = useUnseenSupportReplies(isAdmin && !needsOnboarding);

  const contentNavItems = needsOnboarding
    ? []
    : [
        {
          label: 'Announcements',
          path: AppRoutes.Announcements,
          icon: <Bell size={20} />,
        },
        {
          label: 'Events',
          feature: 'events',
          path: AppRoutes.Events,
          icon: <Tickets size={20} />,
        },
        {
          label: 'Posts',
          feature: 'posts',
          path: AppRoutes.Posts,
          icon: <Images size={20} />,
        },
        {
          label: 'YouTube Videos',
          feature: 'youtube',
          path: AppRoutes.YouTubeVideos,
          icon: <Video size={20} />,
        },
        {
          label: 'Ayat & Hadith',
          path: AppRoutes.AyatAndHadith,
          icon: <BookOpen size={20} />,
        },
        {
          label: 'Notify Followers',
          feature: 'follower_messages',
          path: AppRoutes.NotifyFollowers,
          icon: <Send size={20} />,
        },
      ];

  const adminNavItems = !isAdmin
    ? needsOnboarding
      ? []
      : [
          {
            label: 'App Notifications',
            path: AppRoutes.SettingsAlkhairiaApp,
            icon: <Smartphone size={20} />,
          },
        ]
    : needsOnboarding
      ? [
          {
            label: 'Settings',
            path: AppRoutes.Settings,
            icon: <Settings size={20} />,
          },
        ]
      : [
          {
            label: 'Screens',
            path: AppRoutes.Screens,
            icon: <Monitor size={20} />,
          },
          {
            label: 'Prayer Timings',
            path: AppRoutes.PrayerTimings,
            icon: <Clock size={20} />,
          },
          {
            label: 'Settings',
            path: AppRoutes.Settings,
            icon: <Settings size={20} />,
          },
          {
            label: 'Moderators',
            feature: 'moderators',
            path: AppRoutes.Moderators,
            icon: <Users size={20} />,
          },
          {
            label: 'Support',
            path: AppRoutes.Support,
            icon: <LifeBuoy size={20} />,
            count: unseenReplies,
          },
        ];

  const allNavItems: (SidebarNavItem & { feature?: string })[] = [
    {
      label: 'Home',
      path: AppRoutes.Home,
      end: true,
      icon: <Home size={20} />,
    },
    ...contentNavItems,
    ...adminNavItems,
    ...(isPlatformMember
      ? [{ label: 'Platform', path: PlatformRoutes.Overview, icon: <ShieldCheck size={20} /> }]
      : []),
  ];

  const items: SidebarNavItem[] = allNavItems.map(({ feature, ...item }) => ({
    ...item,
    needsPro: !!feature && !hasFeature(feature),
  }));

  return <SidebarNav items={items} onClose={onClose} isMobile={isMobile} />;
}
