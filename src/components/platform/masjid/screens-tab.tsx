import { format, formatDistanceToNow } from 'date-fns';
import { Monitor } from 'lucide-react';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import {
  BadgeSkeleton,
  DataTable,
  EmptyState,
  OrientationBadge,
  OrientationBadgeSkeleton,
  type Column,
} from '@/components/common';
import type { PlatformScreen } from '@/types';
import { cn } from '@/utils';
import { screenStatus, type ScreenStatus } from './screen-status';

const STATUS: Record<ScreenStatus, { label: string; className: string }> = {
  online: { label: 'Online', className: 'bg-secondary text-secondary-foreground' },
  offline: { label: 'Offline', className: 'bg-destructive/10 text-destructive' },
  never: { label: 'Never connected', className: 'bg-muted text-muted-foreground' },
};

const COLUMNS: Column<PlatformScreen>[] = [
  {
    key: 'name',
    name: 'Screen',
    width: 'w-auto',
    render: (_, item) => (
      <span className='flex items-center gap-2'>
        <span className='truncate font-medium' title={item.name}>
          {item.name}
        </span>
        {item.paused_at && (
          <Badge
            variant='outline'
            className='border-gold text-notice-foreground'
            title='Over the plan limit, so it only shows a notice'
          >
            Paused
          </Badge>
        )}
      </span>
    ),
  },
  {
    key: 'status',
    name: 'Status',
    width: 'w-[20%]',
    skeleton: <BadgeSkeleton>Online</BadgeSkeleton>,
    render: (_, item) => {
      const { label, className } = STATUS[screenStatus(item)];
      return (
        <Badge variant='outline' className={cn('border-transparent', className)}>
          {label}
        </Badge>
      );
    },
  },
  {
    key: 'last_seen_at',
    name: 'Last seen',
    width: 'w-[20%]',
    render: (_, item) =>
      item.last_seen_at ? (
        <span title={format(new Date(item.last_seen_at), 'PPpp')}>
          {formatDistanceToNow(new Date(item.last_seen_at), { addSuffix: true })}
        </span>
      ) : (
        '—'
      ),
  },
  {
    key: 'orientation',
    name: 'Orientation',
    width: 'w-[16%]',
    skeleton: <OrientationBadgeSkeleton />,
    render: (_, item) => <OrientationBadge orientation={item.orientation} />,
  },
  {
    key: 'created_at',
    name: 'Added',
    width: 'w-[14%]',
    render: value => format(new Date(value as string), 'd MMM yyyy'),
  },
];

interface ScreensTabProps {
  /** Null while loading. */
  screens: PlatformScreen[] | null;
  failed: boolean;
}

export function ScreensTab({ screens, failed }: ScreensTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Screens</CardTitle>
        <CardDescription>
          A running screen reports every 15 minutes. It shows as offline after about two missed
          reports.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {failed && !screens ? (
          <p className='text-sm text-destructive'>Couldn't load the screens.</p>
        ) : screens?.length === 0 ? (
          <EmptyState
            icon={<Monitor className='h-6 w-6 text-muted-foreground' />}
            title='No screens'
            description="The masjid hasn't added a screen yet."
          />
        ) : (
          <DataTable columns={COLUMNS} data={screens ?? []} isLoading={!screens} keyField='id' />
        )}
      </CardContent>
    </Card>
  );
}
