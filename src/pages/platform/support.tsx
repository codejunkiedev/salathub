import { useCallback, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { format, isToday } from 'date-fns';
import { LifeBuoy } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { EmptyState, ErrorAlert, SupportStatusBadge } from '@/components/common';
import { MasjidCell, MasjidCellSkeleton, SplitView, SupportPane } from '@/components/platform';
import { getSupportInbox } from '@/lib/supabase';
import { useLoaded, useSupportRefresh } from '@/hooks';
import { PlatformRoutes, SUPPORT_STATUS_LABELS, SUPPORT_TOPIC_LABELS } from '@/constants';
import type { PlatformSupportRequest, SupportStatus } from '@/types';
import { cn } from '@/utils';

const STATUSES = Object.keys(SUPPORT_STATUS_LABELS) as SupportStatus[];
const FILTERS: { value: SupportStatus | null; label: string }[] = [
  { value: null, label: 'All' },
  ...STATUSES.map(value => ({ value, label: SUPPORT_STATUS_LABELS[value] })),
];

const latestMessage = (request: PlatformSupportRequest) => {
  const latest = [...request.replies].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)
  )[0];
  if (!latest) return request.message;
  return latest.from_team ? `Team: ${latest.message}` : latest.message;
};

const shortDate = (iso: string) => {
  const date = new Date(iso);
  return format(date, isToday(date) ? 'h:mm a' : 'd MMM');
};

export default function PlatformSupport() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const status = STATUSES.find(value => value === searchParams.get('status')) ?? null;
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const { data, failed } = useLoaded(
    useCallback(async () => ({ status, requests: await getSupportInbox(status) }), [status]),
    useSupportRefresh()
  );
  const requests = data && data.status === status ? data.requests : null;

  /** Keeps the open request when only the filter changes, and the other way round. */
  const open = (requestId: string | undefined, filter = status) =>
    navigate(
      (requestId
        ? PlatformRoutes.SupportRequest.replace(':id', requestId)
        : PlatformRoutes.Support) + (filter ? `?status=${filter}` : '')
    );

  const list = (
    <Card className='gap-4 lg:h-full'>
      <CardHeader>
        <CardTitle>Support</CardTitle>
        <div className='-mx-2 flex flex-wrap pt-1'>
          {FILTERS.map(option => (
            <Button
              key={option.label}
              size='sm'
              variant='ghost'
              aria-pressed={status === option.value}
              className={cn('px-3', status === option.value && 'bg-accent text-accent-foreground')}
              onClick={() => open(id, option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className='min-h-0 flex-1 space-y-3 px-3 lg:overflow-y-auto'>
        <ErrorAlert message={failed ? "Couldn't load the latest requests." : null} />
        {requests === null ? (
          !failed &&
          [0, 1, 2, 3].map(i => (
            <div key={i} className='px-3 py-2 text-sm'>
              <MasjidCellSkeleton />
            </div>
          ))
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<LifeBuoy className='h-6 w-6' />}
            title='No requests'
            description={
              status
                ? `No ${SUPPORT_STATUS_LABELS[status].toLowerCase()} requests.`
                : 'Requests from masjids will show here.'
            }
          />
        ) : (
          <ul className='space-y-1'>
            {requests.map(request => (
              <li key={request.id}>
                <button
                  type='button'
                  aria-current={request.id === id || undefined}
                  onClick={() => open(request.id)}
                  className={cn(
                    'w-full space-y-1.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                    request.id === id ? 'bg-accent' : 'hover:bg-muted/50'
                  )}
                >
                  {request.masjid ? <MasjidCell masjid={request.masjid} /> : 'Unknown masjid'}
                  <span className='line-clamp-2 wrap-anywhere'>{latestMessage(request)}</span>
                  <span className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
                    <span title={format(new Date(request.last_message_at), 'PPpp')}>
                      {SUPPORT_TOPIC_LABELS[request.topic]} · {shortDate(request.last_message_at)}
                    </span>
                    <SupportStatusBadge status={request.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );

  return (
    <SplitView
      list={list}
      detail={
        id ? (
          <SupportPane
            key={id}
            requestId={id}
            draft={drafts[id] ?? ''}
            onDraftChange={draft => setDrafts(current => ({ ...current, [id]: draft }))}
          />
        ) : (
          <Card className='justify-center lg:h-full'>
            <CardContent className='text-center text-muted-foreground'>
              Pick a request to read and reply.
            </CardContent>
          </Card>
        )
      }
      isOpen={!!id}
      backLabel='All requests'
      onBack={() => open(undefined)}
    />
  );
}
