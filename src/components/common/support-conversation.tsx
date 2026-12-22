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

function Message({ from, date, children }: { from: string; date: string; children: string }) {
  return (
    <div className='space-y-1'>
      <p className='text-xs text-muted-foreground'>
        <span className='font-medium text-foreground'>{from}</span> ·{' '}
        {format(new Date(date), 'd MMM yyyy, h:mm a')}
      </p>
      <p className='whitespace-pre-wrap wrap-anywhere'>{children}</p>
    </div>
  );
}

/** A request and the replies from both sides, oldest first. */
export function SupportConversation({ request }: { request: SupportRequest }) {
  return (
    <div className='space-y-4 text-sm'>
      <Message from={request.created_by_email ?? 'Masjid admin'} date={request.created_at}>
        {request.message}
      </Message>
      {request.screenshot_path && <Screenshot path={request.screenshot_path} />}
      {request.replies.map(reply => (
        <div
          key={reply.id}
          className={cn('space-y-4', reply.from_team && 'rounded-md bg-muted p-3')}
        >
          <Message
            from={reply.from_team ? 'SalatHub team' : (reply.created_by_email ?? 'Masjid admin')}
            date={reply.created_at}
          >
            {reply.message}
          </Message>
          {reply.screenshot_path && <Screenshot path={reply.screenshot_path} />}
        </div>
      ))}
    </div>
  );
}
