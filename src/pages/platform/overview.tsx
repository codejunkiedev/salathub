import { Link } from 'react-router';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { CalendarClock, ClipboardCheck, Flag, LifeBuoy } from 'lucide-react';
import { Card, CardContent, SkeletonValue } from '@/components/ui';
import { ErrorAlert, PageHeader } from '@/components/common';
import {
  AttentionCard,
  groupReports,
  masjidPath,
  reasonCounts,
  REPORT_REASON_LABELS,
  REPORT_TARGET_LABELS,
  type AttentionItem,
} from '@/components/platform';
import {
  DEADLINE_DAYS,
  getMasjidReports,
  getPlatformDeadlines,
  getPlatformReviews,
  getPlatformStats,
  getSupportInbox,
  type DeadlineKind,
  type PlatformStats,
} from '@/lib/supabase';
import { useIsPlatformAdmin, useLoaded, usePlatformRefresh } from '@/hooks';
import { PlatformRoutes, SUPPORT_TOPIC_LABELS, usStateName } from '@/constants';

const waiting = (since: string) => ({
  when: `${formatDistanceToNowStrict(new Date(since))} ago`,
  whenTitle: format(new Date(since), 'PPpp'),
});

const byOldest = <T,>(items: T[], date: (item: T) => string) =>
  [...items].sort((a, b) => Date.parse(date(a)) - Date.parse(date(b)));

/** For the cards that support staff don't get. */
const loadNothing = async (): Promise<AttentionItem[]> => [];

async function loadReviews(): Promise<AttentionItem[]> {
  return (await getPlatformReviews()).map(review => ({
    key: review.key,
    to: `${PlatformRoutes.Queue}?review=${review.key}`,
    masjid: review.masjid,
    detail:
      review.kind === 'verification'
        ? 'Verification'
        : `Tax exemption, ${usStateName(review.certificate.state)}`,
    ...waiting(review.since),
  }));
}

async function loadReports(): Promise<AttentionItem[]> {
  const groups = groupReports(await getMasjidReports({ filter: 'open' }));
  // Reports come newest first, so a group's last one is how long it has waited.
  const firstReported = (group: (typeof groups)[number]) =>
    group.reports[group.reports.length - 1].created_at;

  return byOldest(groups, firstReported).map(group => {
    const count = group.reports.length;
    const [topReason] = reasonCounts(group.reports)[0];
    return {
      key: group.key,
      to: PlatformRoutes.Reports,
      masjid: group.masjid,
      detail: `${REPORT_TARGET_LABELS[group.kind]}: ${REPORT_REASON_LABELS[topReason]}${count > 1 ? ` (${count} reports)` : ''}`,
      ...waiting(firstReported(group)),
    };
  });
}

async function loadSupport(): Promise<AttentionItem[]> {
  const requests = await getSupportInbox('open');
  return byOldest(requests, r => r.last_message_at).map(request => ({
    key: request.id,
    to: PlatformRoutes.SupportRequest.replace(':id', request.id),
    masjid: request.masjid,
    detail: SUPPORT_TOPIC_LABELS[request.topic],
    ...waiting(request.last_message_at),
  }));
}

const DEADLINE_LABELS: Record<DeadlineKind, string> = {
  payment_failed: 'Payment failed',
  trial: 'Trial ends',
  cancelled: 'Pro ends, not renewing',
  granted: 'Free Pro ends',
  grace: 'Verification grace ends',
};

async function loadDeadlines(): Promise<AttentionItem[]> {
  const deadlines = await getPlatformDeadlines();
  return deadlines.map(({ kind, masjid, date }) => {
    const failed = kind === 'payment_failed';
    const day = format(new Date(date), 'd MMM');
    return {
      key: `${kind}:${masjid.id}`,
      to: masjidPath(masjid.id, kind === 'grace' ? 'verification' : 'billing'),
      masjid,
      detail: DEADLINE_LABELS[kind],
      when: failed ? `Pro until ${day}` : day,
      whenTitle: format(new Date(date), 'PPpp'),
      urgent: failed,
    };
  });
}

/** `filter` opens the masjids list on the ones counted. */
const STATS: { key: keyof PlatformStats; label: string; filter?: string }[] = [
  { key: 'masjids', label: 'Masjids', filter: '' },
  { key: 'joinedThisMonth', label: 'New this month', filter: '?sort=newest' },
  { key: 'verified', label: 'Verified', filter: '?status=verified' },
  { key: 'inApp', label: 'In the app' },
  { key: 'paying', label: 'Paying for Pro', filter: '?plan=active' },
  { key: 'onTrial', label: 'On a trial', filter: '?plan=trial' },
  { key: 'freePro', label: 'On free Pro', filter: '?plan=granted' },
];

export default function PlatformOverview() {
  const isAdmin = useIsPlatformAdmin();
  const { refreshKey } = usePlatformRefresh();
  const reviews = useLoaded(isAdmin ? loadReviews : loadNothing, refreshKey);
  const reports = useLoaded(isAdmin ? loadReports : loadNothing, refreshKey);
  const support = useLoaded(loadSupport, refreshKey);
  const deadlines = useLoaded(loadDeadlines, refreshKey);
  const stats = useLoaded(getPlatformStats, refreshKey);

  const statsMissing = stats.failed && !stats.data;
  const isStale = [reviews, reports, support, deadlines, stats].some(l => l.failed && l.data);

  return (
    <div className='space-y-6'>
      <PageHeader
        title='Overview'
        description='What needs our attention, longest waiting first, and how SalatHub is doing'
        showAddButton={false}
      />
      <ErrorAlert
        message={
          isStale ? "Couldn't refresh everything, so some of this may be out of date." : null
        }
      />

      {/* Two separate columns, so a short card leaves no gap under it. */}
      <section
        aria-label='Needs attention'
        className='grid grid-cols-1 items-start gap-6 lg:grid-cols-2'
      >
        {isAdmin && (
          <div className='min-w-0 space-y-6'>
            <AttentionCard
              title='Reviews'
              icon={ClipboardCheck}
              items={reviews.data}
              failed={reviews.failed}
              emptyText='Nothing to review.'
              viewAllTo={PlatformRoutes.Queue}
            />
            <AttentionCard
              title='Reports'
              icon={Flag}
              items={reports.data}
              failed={reports.failed}
              emptyText='No open reports.'
              viewAllTo={PlatformRoutes.Reports}
            />
          </div>
        )}
        {/* On their own, these two cards take a column each. */}
        <div className={isAdmin ? 'min-w-0 space-y-6' : 'contents'}>
          <AttentionCard
            title='Support'
            icon={LifeBuoy}
            items={support.data}
            failed={support.failed}
            emptyText='Every request has a reply.'
            viewAllTo={PlatformRoutes.Support}
          />
          <AttentionCard
            title='Payments and end dates'
            icon={CalendarClock}
            items={deadlines.data}
            failed={deadlines.failed}
            emptyText={`No failed payments, and nothing ends in the next ${DEADLINE_DAYS} days.`}
          />
        </div>
      </section>

      <Card>
        <CardContent>
          <dl className='grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 xl:grid-cols-7'>
            {STATS.map(({ key, label, filter }) => (
              <div key={key} className='flex flex-col-reverse justify-end gap-1'>
                <dt className='text-sm text-muted-foreground'>
                  {filter === undefined ? (
                    label
                  ) : (
                    <Link
                      to={PlatformRoutes.Masjids + filter}
                      className='underline-offset-2 hover:underline'
                    >
                      {label}
                    </Link>
                  )}
                </dt>
                <dd className='text-2xl font-semibold tabular-nums'>
                  {statsMissing ? (
                    '—'
                  ) : (
                    <SkeletonValue loading={!stats.data}>
                      {(stats.data?.[key] ?? 100).toLocaleString()}
                    </SkeletonValue>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
