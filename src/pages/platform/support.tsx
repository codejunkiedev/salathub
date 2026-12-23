import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { format } from 'date-fns';
import { LifeBuoy } from 'lucide-react';
import { Button, Card, CardContent, SkeletonText } from '@/components/ui';
import {
  BadgeSkeleton,
  DataTable,
  EmptyState,
  ErrorAlert,
  PageHeader,
  SupportStatusBadge,
  type Column,
} from '@/components/common';
import { MasjidCell, MasjidCellSkeleton } from '@/components/platform';
import { getSupportInbox } from '@/lib/supabase';
import { useSupportRefresh } from '@/hooks';
import { PlatformRoutes, SUPPORT_STATUS_LABELS, SUPPORT_TOPIC_LABELS } from '@/constants';
import type { PlatformSupportRequest, SupportStatus } from '@/types';
import { cn } from '@/utils';

const FILTERS: { value: SupportStatus | null; label: string }[] = [
  { value: null, label: 'All' },
  ...(Object.keys(SUPPORT_STATUS_LABELS) as SupportStatus[]).map(value => ({
    value,
    label: SUPPORT_STATUS_LABELS[value],
  })),
];

const COLUMNS: Column<PlatformSupportRequest>[] = [
  {
    key: 'masjid',
    name: 'Masjid',
    width: 'w-[30%]',
    skeleton: <MasjidCellSkeleton />,
    render: (_, item) => item.masjid && <MasjidCell masjid={item.masjid} />,
  },
  {
    key: 'message',
    name: 'Request',
    width: 'w-[35%]',
    card: 'body',
    render: (_, item) => (
      <div className='flex min-h-10 items-center'>
        <p className='line-clamp-2 whitespace-normal wrap-anywhere'>{item.message}</p>
      </div>
    ),
    skeleton: (
      <>
        <SkeletonText className='w-full' />
        <SkeletonText className='w-2/3' />
      </>
    ),
  },
  {
    key: 'topic',
    name: 'Topic',
    width: 'w-[12%]',
    render: (_, item) => SUPPORT_TOPIC_LABELS[item.topic],
  },
  {
    key: 'last_message_at',
    name: 'Last activity',
    width: 'w-[12%]',
    render: (_, item) => format(new Date(item.last_message_at), 'd MMM yyyy'),
  },
  {
    key: 'status',
    name: 'Status',
    width: 'w-[11%]',
    skeleton: <BadgeSkeleton>Answered</BadgeSkeleton>,
    render: (_, item) => <SupportStatusBadge status={item.status} />,
  },
];

export default function PlatformSupport() {
  const navigate = useNavigate();
  const refreshKey = useSupportRefresh();
  const [filter, setFilter] = useState<SupportStatus | null>(null);
  const [requests, setRequests] = useState<PlatformSupportRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSupportInbox(filter)
      .then(loaded => {
        if (cancelled) return;
        setRequests(loaded);
        setError(null);
      })
      .catch(err => {
        console.error(err);
        if (cancelled) return;
        setError('Failed to load the support requests');
        setRequests(prev => prev ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [filter, refreshKey]);

  return (
    <div className='space-y-6'>
      <PageHeader
        title='Support'
        description='Requests masjids sent from their console, latest activity first.'
        showAddButton={false}
      />
      <ErrorAlert message={error} onClose={() => setError(null)} />
      <div className='flex flex-wrap gap-1'>
        {FILTERS.map(option => (
          <Button
            key={option.label}
            size='sm'
            variant='ghost'
            className={cn(filter === option.value && 'bg-accent text-accent-foreground')}
            onClick={() => {
              if (filter === option.value) return;
              setRequests(null);
              setFilter(option.value);
            }}
          >
            {option.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent>
          {requests?.length === 0 ? (
            <EmptyState
              icon={<LifeBuoy className='h-6 w-6' />}
              title='No requests'
              description={
                filter
                  ? `No ${SUPPORT_STATUS_LABELS[filter].toLowerCase()} requests.`
                  : 'Requests from masjids will show here.'
              }
            />
          ) : (
            <DataTable
              columns={COLUMNS}
              data={requests ?? []}
              isLoading={requests === null}
              keyField='id'
              onRowClick={item => navigate(PlatformRoutes.SupportRequest.replace(':id', item.id))}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
