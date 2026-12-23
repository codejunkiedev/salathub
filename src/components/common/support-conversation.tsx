import { useEffect, useState } from 'react';
import { format, isSameDay, isToday, isYesterday } from 'date-fns';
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
    <Badge data-loads variant='outline' className={cn('border-transparent', STATUS_STYLES[status])}>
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

  if (failed) return <p className='italic'>Couldn't load the screenshot.</p>;
  if (!url) return <Skeleton className='h-40 w-56 rounded-xl' />;
  return (
    <a href={url} target='_blank' rel='noopener noreferrer' className='block w-fit'>
      <img
        src={url}
        alt='Attached screenshot'
        className='skeleton-content-in h-40 w-56 rounded-xl object-cover'
      />
    </a>
  );
}

interface Message {
  id: string;
  text: string;
  screenshotPath: string | null;
  fromTeam: boolean;
  sender: string;
  email: string | null;
  date: Date;
}

const toMessages = (request: SupportRequest, masjidSender: string): Message[] => [
  {
    id: request.id,
    text: request.message,
    screenshotPath: request.screenshot_path,
    fromTeam: false,
    sender: masjidSender,
    email: request.created_by_email,
    date: new Date(request.created_at),
  },
  ...request.replies.map(reply => ({
    id: reply.id,
    text: reply.message,
    screenshotPath: reply.screenshot_path,
    fromTeam: reply.from_team,
    sender: reply.from_team ? 'SalatHub team' : masjidSender,
    email: reply.created_by_email,
    date: new Date(reply.created_at),
  })),
];

const dayLabel = (date: Date) =>
  isToday(date) ? 'Today' : isYesterday(date) ? 'Yesterday' : format(date, 'd MMM yyyy');

function Avatar({ message }: { message: Message }) {
  if (message.fromTeam) {
    return <img src='/icons/logo.svg' alt='' className='size-8 shrink-0 rounded-full' />;
  }
  return (
    <span
      aria-hidden
      className='flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold uppercase text-muted-foreground'
    >
      {message.sender[0]}
    </span>
  );
}

function Bubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  return (
    <div
      data-slot='bubble'
      className={cn(
        'w-fit max-w-full space-y-2 rounded-2xl px-3.5 py-2',
        isOwn ? 'rounded-tr-md bg-brand text-white' : 'rounded-tl-md bg-secondary text-foreground'
      )}
    >
      {message.screenshotPath && <Screenshot path={message.screenshotPath} />}
      <p className='whitespace-pre-wrap wrap-anywhere'>
        {message.text}
        <time
          dateTime={message.date.toISOString()}
          className={cn(
            'float-right ml-3 mt-1 text-[11px] leading-4',
            isOwn ? 'text-white/75' : 'text-muted-foreground'
          )}
        >
          {format(message.date, 'h:mm a')}
        </time>
      </p>
    </div>
  );
}

/**
 * A request and the replies from both sides, oldest first, with the viewer's
 * side on the right. Our team also sees who wrote for the masjid.
 */
export function SupportConversation({
  request,
  viewer,
  masjidName,
}: {
  request: SupportRequest;
  viewer: 'masjid' | 'team';
  masjidName?: string;
}) {
  // A masjid has one admin, and only admins see its requests.
  const masjidSender = viewer === 'masjid' ? 'You' : (masjidName ?? 'Masjid admin');
  const messages = toMessages(request, masjidSender);

  return (
    <div className='text-sm'>
      {messages.map((message, index) => {
        const previous = messages[index - 1];
        const isNewDay = !previous || !isSameDay(previous.date, message.date);
        const startsGroup = isNewDay || previous.fromTeam !== message.fromTeam;
        const isOwn = message.fromTeam === (viewer === 'team');

        return (
          <div key={message.id} className={cn(index > 0 && (startsGroup ? 'mt-4' : 'mt-1'))}>
            {isNewDay && (
              <div className='mb-4 flex items-center gap-3 text-xs font-medium text-muted-foreground'>
                <span className='h-px flex-1 bg-border' />
                {dayLabel(message.date)}
                <span className='h-px flex-1 bg-border' />
              </div>
            )}
            <div className={cn('flex gap-2.5', isOwn && 'justify-end')}>
              {!isOwn &&
                (startsGroup ? <Avatar message={message} /> : <span className='w-8 shrink-0' />)}
              <div className={cn('flex min-w-0 max-w-[80%] flex-col', isOwn && 'items-end')}>
                {startsGroup && (
                  <p className='mb-1 text-xs font-medium text-muted-foreground wrap-anywhere'>
                    <span className='font-semibold text-foreground'>{message.sender}</span>
                    {!isOwn && message.email && ` · ${message.email}`}
                  </p>
                )}
                <Bubble message={message} isOwn={isOwn} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
