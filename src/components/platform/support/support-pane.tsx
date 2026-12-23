import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SkeletonMask,
  Textarea,
} from '@/components/ui';
import { ErrorAlert, SupportConversation } from '@/components/common';
import {
  getPlatformMasjidScreens,
  getSupportRequest,
  replyToSupportRequest,
  setSupportRequestStatus,
} from '@/lib/supabase';
import { useLoaded, useSupportRefresh, useTrigger } from '@/hooks';
import {
  PLACEHOLDER_SUPPORT_REQUEST,
  SUPPORT_MESSAGE_MAX,
  SUPPORT_STATUS_LABELS,
  SUPPORT_TOPIC_LABELS,
} from '@/constants';
import type { SupportStatus } from '@/types';
import { BillingStatusBadge } from '../billing-status-badge';
import { MasjidCell } from '../masjid-cell';
import { masjidPath } from '../masjid-path';
import { screenStatus } from '../masjid';
import { VerificationStatusBadge } from '../verification-status-badge';
import { SavedRepliesMenu } from './saved-replies';

const STATUSES = Object.keys(SUPPORT_STATUS_LABELS) as SupportStatus[];

interface SupportPaneProps {
  requestId: string;
  /** Kept by the page, so opening another request doesn't lose it. */
  draft: string;
  onDraftChange: (draft: string) => void;
}

/** One request: who it is from, the conversation and the reply. Give it the request's id as key. */
export function SupportPane({ requestId, draft, onDraftChange }: SupportPaneProps) {
  const [trigger, reload] = useTrigger();
  const refreshKey = useSupportRefresh({ requestId });
  const loaded = useLoaded(
    useCallback(async () => ({ request: await getSupportRequest(requestId) }), [requestId]),
    trigger + refreshKey
  );
  const [isSaving, setIsSaving] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  const request = loaded.data?.request;
  const messageCount = request ? request.replies.length + 1 : 0;

  // Opens at the latest message, and follows new ones.
  useEffect(() => {
    const thread = threadRef.current;
    if (messageCount && thread) thread.scrollTop = thread.scrollHeight;
  }, [messageCount]);

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    try {
      setIsSaving(true);
      const { emailed } = await replyToSupportRequest(requestId, draft.trim());
      if (emailed) toast.success("Reply sent. The masjid's admins were emailed.");
      else toast.warning("Reply saved, but the email to the masjid's admins couldn't be sent.");
      onDraftChange('');
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send the reply');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatus = async (status: SupportStatus) => {
    try {
      setIsSaving(true);
      await setSupportRequestStatus(requestId, status);
      toast.success(`Marked ${SUPPORT_STATUS_LABELS[status].toLowerCase()}`);
      reload();
    } catch (err) {
      console.error(err);
      toast.error('Failed to change the status');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePick = (message: string) =>
    onDraftChange(
      (draft.trim() ? `${draft.trimEnd()}\n\n${message}` : message).slice(0, SUPPORT_MESSAGE_MAX)
    );

  if (!request && (loaded.failed || loaded.data)) {
    return <ErrorAlert message={loaded.data ? 'Request not found' : "Couldn't load the request"} />;
  }

  const shown = request ?? PLACEHOLDER_SUPPORT_REQUEST;

  return (
    <SkeletonMask loading={!request} className='lg:h-full'>
      <Card className='gap-0 lg:h-full'>
        <CardHeader className='border-b'>
          <div className='flex flex-wrap items-center gap-x-6 gap-y-3'>
            <div className='min-w-0 flex-1 basis-48' data-loads='all'>
              {shown.masjid && (
                <Link
                  to={masjidPath(shown.masjid_id)}
                  className='block underline-offset-2 hover:underline'
                >
                  <MasjidCell masjid={shown.masjid} />
                </Link>
              )}
            </div>
            <Label htmlFor='support-status' className='sr-only'>
              Status
            </Label>
            <Select
              value={shown.status}
              onValueChange={value => handleStatus(value as SupportStatus)}
              disabled={isSaving}
            >
              <SelectTrigger data-loads id='support-status' className='w-36'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map(status => (
                  <SelectItem key={status} value={status}>
                    {SUPPORT_STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-sm text-muted-foreground'>
            <span data-loads>{SUPPORT_TOPIC_LABELS[shown.topic]}</span>
            {shown.masjid?.verification && (
              <VerificationStatusBadge verification={shown.masjid.verification} />
            )}
            {shown.masjid?.billing && <BillingStatusBadge billing={shown.masjid.billing} />}
            {request && <ScreensSummary masjidId={request.masjid_id} />}
          </div>
        </CardHeader>
        <CardContent ref={threadRef} className='min-h-0 flex-1 py-6 lg:overflow-y-auto'>
          <div data-loads='all'>
            <SupportConversation request={shown} viewer='team' masjidName={shown.masjid?.name} />
          </div>
        </CardContent>
        <CardContent className='border-t pt-6'>
          {shown.status === 'closed' ? (
            <p className='text-sm text-muted-foreground'>
              This request is closed. To reply, change its status to Open.
            </p>
          ) : (
            <form onSubmit={handleReply} className='space-y-3'>
              <Label htmlFor='support-reply' className='sr-only'>
                Reply
              </Label>
              <Textarea
                id='support-reply'
                value={draft}
                placeholder='Write a reply'
                onChange={e => onDraftChange(e.target.value)}
                maxLength={SUPPORT_MESSAGE_MAX}
                className='max-h-60 min-h-24'
              />
              <div className='flex flex-wrap items-center gap-2'>
                <Button type='submit' disabled={isSaving || !draft.trim()}>
                  Send reply
                </Button>
                <SavedRepliesMenu onPick={handlePick} />
                <p className='text-xs text-muted-foreground'>
                  Also emailed to the masjid's admins.
                </p>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </SkeletonMask>
  );
}

/** How many of the masjid's screens are online, the first thing to know about most problems. */
function ScreensSummary({ masjidId }: { masjidId: string }) {
  const { data: screens } = useLoaded(
    useCallback(() => getPlatformMasjidScreens(masjidId), [masjidId]),
    0
  );
  if (!screens) return null;
  if (screens.length === 0) return <span>No screens</span>;

  const online = screens.filter(screen => screenStatus(screen) === 'online').length;
  return (
    <Link to={masjidPath(masjidId, 'screens')} className='underline underline-offset-2'>
      {online} of {screens.length} screens online
    </Link>
  );
}
