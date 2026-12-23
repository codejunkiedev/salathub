import type { ReactNode } from 'react';
import { format } from 'date-fns';
import { Link } from 'react-router';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import { MasjidAppStatusCard } from '@/components/common';
import type { AppStatusFix } from '@/lib/app-status';
import type { MasjidMemberContact } from '@/lib/supabase';
import type { MasjidAppStatus, MasjidBilling, MasjidProfile, PlatformScreen } from '@/types';
import { billingDate } from '../billing-status-badge';
import { masjidPath, type MasjidTab } from '../masjid-path';
import { Detail } from './detail';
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
  const planDate = billingDate(billing);
  const online = screens?.filter(screen => screenStatus(screen) === 'online').length;

  const tabLink = (tab: MasjidTab, text: string) => (
    <Link to={masjidPath(profile.id, tab)} replace className='underline underline-offset-2'>
      {text}
    </Link>
  );

  const renderFix = (fix: AppStatusFix) => {
    if (fix === 'verification') return tabLink('verification', 'Change verification');
    if (fix === 'suspension') return tabLink('verification', 'Lift the suspension');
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
            {membersFailed && !members ? (
              <p className='text-sm text-destructive'>Couldn't load the team.</p>
            ) : !members ? (
              <Skeleton className='rounded h-10' />
            ) : members.length === 0 ? (
              <p className='text-sm text-muted-foreground'>No members found.</p>
            ) : (
              <ul className='skeleton-content-in space-y-3 text-sm'>
                {members.map(member => (
                  <li key={member.user_id} className='flex items-start gap-2 min-w-0'>
                    <div className='min-w-0 flex-1'>
                      <p className='font-medium truncate'>{member.name || 'No name'}</p>
                      {member.email && (
                        <a
                          href={`mailto:${member.email}`}
                          title={member.email}
                          className='block truncate text-muted-foreground underline-offset-2 hover:underline'
                        >
                          {member.email}
                        </a>
                      )}
                    </div>
                    <Badge variant={member.role === 'admin' ? 'secondary' : 'outline'}>
                      {member.role === 'admin' ? 'Admin' : 'Moderator'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
