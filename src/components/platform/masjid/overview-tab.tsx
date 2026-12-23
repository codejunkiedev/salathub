import type { ReactNode } from 'react';
import { format } from 'date-fns';
import { Link, useLocation } from 'react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { MasjidAppStatusCard } from '@/components/common';
import { useIsPlatformAdmin } from '@/hooks';
import type { AppStatusFix } from '@/lib/app-status';
import type { MasjidMemberContact } from '@/lib/supabase';
import type { MasjidAppStatus, MasjidBilling, MasjidProfile, PlatformScreen } from '@/types';
import { billingDate } from '../billing-status-badge';
import { masjidPath, type MasjidTab } from '../masjid-path';
import { Detail } from './detail';
import { MemberList } from './member-list';
import { screenStatus } from './screen-status';

interface OverviewTabProps {
  profile: MasjidProfile;
  appStatus: MasjidAppStatus | null;
  billing: MasjidBilling | null;
  /** These two load on their own: null until they have. */
  screens: PlatformScreen[] | null;
  screensFailed: boolean;
  members: MasjidMemberContact[] | null;
  membersFailed: boolean;
  openRequests: number;
  openReports: number;
  notes: ReactNode;
}

export function OverviewTab({
  profile,
  appStatus,
  billing,
  screens,
  screensFailed,
  members,
  membersFailed,
  openRequests,
  openReports,
  notes,
}: OverviewTabProps) {
  const isAdmin = useIsPlatformAdmin();
  const planDate = billingDate(billing);
  const { state } = useLocation();
  const online = screens?.filter(screen => screenStatus(screen) === 'online').length;

  const tabLink = (tab: MasjidTab, text: string) => (
    <Link
      to={masjidPath(profile.id, tab)}
      replace
      state={state}
      className='underline underline-offset-2'
    >
      {text}
    </Link>
  );

  const renderFix = (fix: AppStatusFix) => {
    if (fix === 'verification')
      return tabLink('verification', isAdmin ? 'Change verification' : 'See verification');
    if (fix === 'suspension')
      return tabLink('verification', isAdmin ? 'Lift the suspension' : 'See the suspension');
    return (
      <span className='text-muted-foreground'>
        A masjid admin sets this in{' '}
        {fix === 'listing' ? 'Settings → Alkhairia App' : 'Settings → Profile'}.
      </span>
    );
  };

  return (
    <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]'>
      <div className='space-y-6'>
        {notes}
        {appStatus && <MasjidAppStatusCard status={appStatus} renderFix={renderFix} />}
      </div>

      <div className='space-y-6'>
        <Card>
          <CardHeader>
            <CardTitle>At a glance</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className='space-y-2'>
              <Detail label='Joined'>
                {profile.created_at && format(new Date(profile.created_at), 'd MMM yyyy')}
              </Detail>
              {planDate && (
                <Detail conditional label={planDate.label}>
                  {planDate.date}
                </Detail>
              )}
              <Detail label='Screens'>
                {screens
                  ? screens.length === 0
                    ? 'None'
                    : tabLink('screens', `${online} of ${screens.length} online`)
                  : screensFailed
                    ? "Couldn't load"
                    : 'Loading…'}
              </Detail>
              <Detail label='Open support'>
                {openRequests ? tabLink('support', String(openRequests)) : 'None'}
              </Detail>
              <Detail label='Open reports'>
                {openReports ? tabLink('support', String(openReports)) : 'None'}
              </Detail>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team</CardTitle>
            <CardDescription>SalatHub's emails go to admins only.</CardDescription>
          </CardHeader>
          <CardContent>
            <MemberList members={members} failed={membersFailed} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
