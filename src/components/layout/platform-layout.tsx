import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import {
  Building2,
  ClipboardCheck,
  Flag,
  Home,
  LayoutDashboard,
  LifeBuoy,
  ScrollText,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { AppRoutes, PlatformRoutes } from '@/constants';
import { useIsPlatformAdmin, useSupportRefresh, useTrigger, type PlatformRefresh } from '@/hooks';
import { getPlatformCounts, type PlatformCounts } from '@/lib/supabase';
import { useAuthStore } from '@/store';
import { PlatformSearch } from '@/components/platform';
import ConsoleShell from './console-shell';
import SidebarNav, { type SidebarNavItem } from './sidebar-nav';

/** Only support requests arrive live, so the rest is checked this often. */
const POLL_MS = 60 * 1000;

const icon = (Icon: LucideIcon) => <Icon size={20} />;

/** The SalatHub team's own area. Masjid users never reach it. */
export default function PlatformLayout() {
  const masjidId = useAuthStore(s => s.masjidId);
  const isAdmin = useIsPlatformAdmin();
  const { pathname } = useLocation();
  const supportKey = useSupportRefresh();
  const [trigger, refresh] = useTrigger();
  const [polls, setPolls] = useState(0);
  const [counts, setCounts] = useState<Partial<PlatformCounts>>({});

  const refreshKey = supportKey + polls + trigger;

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setPolls(count => count + 1);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getPlatformCounts()
      .then(loaded => {
        if (!cancelled) setCounts(loaded);
      })
      .catch(error => console.error('Error counting platform work:', error));
    return () => {
      cancelled = true;
    };
  }, [refreshKey, pathname]);

  const items: SidebarNavItem[] = [
    {
      label: 'Overview',
      path: PlatformRoutes.Overview,
      icon: icon(LayoutDashboard),
      end: true,
    },
    ...(isAdmin
      ? [
          {
            label: 'Reviews',
            path: PlatformRoutes.Queue,
            icon: icon(ClipboardCheck),
            count: counts.reviews,
            countLabel: 'waiting for review',
          },
        ]
      : []),
    { label: 'Masjids', path: PlatformRoutes.Masjids, icon: icon(Building2) },
    ...(isAdmin
      ? [
          {
            label: 'Reports',
            path: PlatformRoutes.Reports,
            icon: icon(Flag),
            count: counts.reports,
            countLabel: 'open',
          },
        ]
      : []),
    {
      label: 'Support',
      path: PlatformRoutes.Support,
      icon: icon(LifeBuoy),
      count: counts.support,
      countLabel: 'waiting for a reply',
    },
    ...(isAdmin
      ? [
          { label: 'Team', path: PlatformRoutes.Team, icon: icon(Users) },
          { label: 'Audit log', path: PlatformRoutes.AuditLog, icon: icon(ScrollText) },
        ]
      : []),
    ...(masjidId
      ? [{ label: 'Masjid console', path: AppRoutes.Home, icon: icon(Home), end: true }]
      : []),
  ];

  const context = useMemo<PlatformRefresh>(() => ({ refreshKey, refresh }), [refreshKey, refresh]);

  return (
    <ConsoleShell
      headerActions={<PlatformSearch />}
      renderSidebar={props => (
        <SidebarNav
          {...props}
          items={items}
          tag={
            <span className='rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-on-gold'>
              Platform
            </span>
          }
        />
      )}
    >
      <Outlet context={context} />
    </ConsoleShell>
  );
}
