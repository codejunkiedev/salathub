import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Badge, Skeleton } from '@/components/ui';
import { SUPPORT_STATUS_LABELS } from '@/constants';
import { getSupportScreenshotUrl } from '@/lib/supabase';
import type { SupportRequest, SupportStatus } from '@/types';
import { cn } from '@/utils';

const STATUS_STYLES: Record<SupportStatus, string> = {
  open: 'bg-notice text-notice-foreground',
  answered: 'bg-secondary text-secondary-foreground',
  closed: 'bg-muted text-muted-foreground',
};

export function SupportStatusBadge({ status }: { status: SupportStatus }) {
  return (
    <Badge variant='outline' className={cn('border-transparent', STATUS_STYLES[status])}>
      {SUPPORT_STATUS_LABELS[status]}
    </Badge>
  );
}

function Screenshot({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSupportScreenshotUrl(path)
      .then(loaded => {
        if (!cancelled) setUrl(loaded);
      })
      .catch(error => {
        console.error('Error loading support screenshot:', error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (failed) return <p className='text-muted-foreground'>Couldn't load the screenshot.</p>;
  if (!url) return <Skeleton className='h-40 w-56' />;
  return (
    <a href={url} target='_blank' rel='noopener noreferrer' className='block w-fit'>
      <img src={url} alt='Attached screenshot' className='max-h-64 max-w-full rounded-md border' />
    </a>
  );
}

function Message({
  from,
  date,
  screenshotPath,
  isOwn,
  children,
}: {
  from: string;
  date: string;
  screenshotPath: string | null;
  isOwn: boolean;
  children: string;
}) {
  return (
    <div
      className={cn('flex max-w-[85%] flex-col gap-1', isOwn ? 'ml-auto items-end' : 'items-start')}
    >
      <p className={cn('text-xs text-muted-foreground wrap-anywhere', isOwn && 'text-right')}>
        <span className='font-medium text-foreground'>{from}</span> ·{' '}
        {format(new Date(date), 'd MMM yyyy, h:mm a')}
      </p>
      <p
        className={cn(
          'whitespace-pre-wrap rounded-2xl px-3.5 py-2 wrap-anywhere',
          isOwn ? 'rounded-br-sm bg-accent text-accent-foreground' : 'rounded-bl-sm bg-muted'
        )}
      >
        {children}
      </p>
      {screenshotPath && <Screenshot path={screenshotPath} />}
    </div>
  );
}

/** A request and the replies from both sides, oldest first, with the viewer's side on the right. */
export function SupportConversation({
  request,
  viewer,
}: {
  request: SupportRequest;
  viewer: 'masjid' | 'team';
}) {
  return (
    <div className='space-y-4 text-sm'>
      <Message
        from={request.created_by_email ?? 'Masjid admin'}
        date={request.created_at}
        screenshotPath={request.screenshot_path}
        isOwn={viewer === 'masjid'}
      >
        {request.message}
      </Message>
      {request.replies.map(reply => (
        <Message
          key={reply.id}
          from={reply.from_team ? 'SalatHub team' : (reply.created_by_email ?? 'Masjid admin')}
          date={reply.created_at}
          screenshotPath={reply.screenshot_path}
          isOwn={reply.from_team === (viewer === 'team')}
        >
          {reply.message}
        </Message>
      ))}
    </div>
  );
}
