import { useEffect, useState } from 'react';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { CalendarClock, ClipboardCheck, Flag, LifeBuoy } from 'lucide-react';
import { Card, CardContent, SkeletonValue } from '@/components/ui';
import { ErrorAlert, PageHeader } from '@/components/common';
import {
  AttentionCard,
  groupReports,
  reasonCounts,
  REPORT_REASON_LABELS,
  REPORT_TARGET_LABELS,
  type AttentionItem,
} from '@/components/platform';
import {
  DEADLINE_DAYS,
  getMasjidReports,
  getPendingTaxExemptions,
  getPlatformDeadlines,
  getPlatformStats,
  getSupportInbox,
  getVerificationQueue,
  type DeadlineKind,
  type PlatformStats,
} from '@/lib/supabase';
import { usePlatformRefresh } from '@/hooks';
import { PlatformRoutes, SUPPORT_TOPIC_LABELS, usStateName } from '@/constants';

const masjidPath = (id: string) => PlatformRoutes.Masjid.replace(':id', id);
const waiting = (since: string) => ({
  when: `${formatDistanceToNowStrict(new Date(since))} ago`,
  whenTitle: format(new Date(since), 'PPpp'),
});

const byOldest = <T,>(items: T[], date: (item: T) => string) =>
  [...items].sort((a, b) => Date.parse(date(a)) - Date.parse(date(b)));

async function loadReviews(): Promise<AttentionItem[]> {
  const [queue, certificates] = await Promise.all([
    getVerificationQueue(),
    getPendingTaxExemptions(),
  ]);
  const reviews = [
    ...queue.map(masjid => ({
      key: `verification:${masjid.id}`,
      masjidId: masjid.id,
      masjid,
      detail: 'Verification',
      since: masjid.verification?.submitted_at ?? masjid.created_at,
    })),
    ...certificates.map(certificate => ({
      key: `certificate:${certificate.id}`,
      masjidId: certificate.masjid_id,
      masjid: certificate.masjid,
      detail: `Tax exemption, ${usStateName(certificate.state)}`,
      since: certificate.created_at,
    })),
  ];
  return byOldest(reviews, r => r.since).map(({ key, masjidId, masjid, detail, since }) => ({
    key,
    to: masjidPath(masjidId),
    masjid,
    detail,
    ...waiting(since),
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
      to: masjidPath(masjid.id),
      masjid,
      detail: DEADLINE_LABELS[kind],
      when: failed ? `Pro until ${day}` : day,
      whenTitle: format(new Date(date), 'PPpp'),
      urgent: failed,
    };
  });
}

/** Loads again when refreshKey changes, keeping what is on screen until the new data is in. */
function useLoaded<T>(load: () => Promise<T>, refreshKey: number) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    load()
      .then(loaded => {
        if (cancelled) return;
        setData(loaded);
        setFailed(false);
      })
      .catch(err => {
        console.error('Error loading the platform overview:', err);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [load, refreshKey]);

  return { data, failed };
}

const STATS: { key: keyof PlatformStats; label: string }[] = [
  { key: 'masjids', label: 'Masjids' },
  { key: 'joinedThisMonth', label: 'New this month' },
  { key: 'verified', label: 'Verified' },
  { key: 'inApp', label: 'In the app' },
  { key: 'paying', label: 'Paying for Pro' },
  { key: 'onTrial', label: 'On a trial' },
  { key: 'freePro', label: 'On free Pro' },
];

export default function PlatformOverview() {
  const { refreshKey } = usePlatformRefresh();
  const reviews = useLoaded(loadReviews, refreshKey);
  const reports = useLoaded(loadReports, refreshKey);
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
      <section aria-label='Needs attention' className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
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
        <div className='min-w-0 space-y-6'>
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
            {STATS.map(({ key, label }) => (
              <div key={key} className='flex flex-col-reverse justify-end gap-1'>
                <dt className='text-sm text-muted-foreground'>{label}</dt>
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
