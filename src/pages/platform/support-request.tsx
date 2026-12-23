import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import {
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  SkeletonMask,
} from '@/components/ui';
import { ErrorAlert, SupportConversation } from '@/components/common';
import { MasjidCell } from '@/components/platform';
import { getSupportRequest, replyToSupportRequest, setSupportRequestStatus } from '@/lib/supabase';
import { useSupportRefresh, useTrigger } from '@/hooks';
import {
  PLACEHOLDER_SUPPORT_REQUEST,
  PlatformRoutes,
  SUPPORT_MESSAGE_MAX,
  SUPPORT_STATUS_LABELS,
  SUPPORT_TOPIC_LABELS,
} from '@/constants';
import type { PlatformSupportRequest, SupportStatus } from '@/types';

const STATUSES = Object.keys(SUPPORT_STATUS_LABELS) as SupportStatus[];

export default function PlatformSupportRequestDetail() {
  const { id = '' } = useParams();
  const [trigger, reload] = useTrigger();
  const refreshKey = useSupportRefresh({ requestId: id });
  const [request, setRequest] = useState<PlatformSupportRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSupportRequest(id)
      .then(loaded => {
        if (cancelled) return;
        setRequest(loaded);
        setError(loaded ? null : 'Request not found');
      })
      .catch(err => {
        console.error(err);
        if (!cancelled) setError('Failed to load the request');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, trigger, refreshKey]);

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const { emailed } = await replyToSupportRequest(id, reply.trim());
      if (emailed) toast.success("Reply sent. The masjid's admins were emailed.");
      else toast.warning("Reply saved, but the email to the masjid's admins couldn't be sent.");
      setReply('');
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
      await setSupportRequestStatus(id, status);
      toast.success(`Marked ${SUPPORT_STATUS_LABELS[status].toLowerCase()}`);
      reload();
    } catch (err) {
      console.error(err);
      toast.error('Failed to change the status');
    } finally {
      setIsSaving(false);
    }
  };

  const shown = request ?? (isLoading ? PLACEHOLDER_SUPPORT_REQUEST : null);

  return (
    <div className='space-y-6'>
      <Link
        to={PlatformRoutes.Support}
        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
      >
        <ArrowLeft className='h-4 w-4' />
        All requests
      </Link>
      <ErrorAlert message={error} />

      {shown && (
        <SkeletonMask
          loading={isLoading}
          className='grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]'
        >
          <Card>
            <CardHeader>
              <CardTitle>
                <span data-loads>{SUPPORT_TOPIC_LABELS[shown.topic]}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-6'>
              <div data-loads='all'>
                <SupportConversation
                  request={shown}
                  viewer='team'
                  masjidName={shown.masjid?.name}
                />
              </div>
              {shown.status === 'closed' ? (
                <p className='border-t pt-6 text-sm text-muted-foreground'>
                  This request is closed. To reply, change its status to Open.
                </p>
              ) : (
                <form onSubmit={handleReply} className='space-y-3 border-t pt-6'>
                  <Label htmlFor='support-reply'>Reply</Label>
                  <Textarea
                    id='support-reply'
                    value={reply}
                    onChange={e => setReply(e.target.value)}
                    maxLength={SUPPORT_MESSAGE_MAX}
                    className='min-h-32'
                  />
                  <p className='text-xs text-muted-foreground'>
                    Shows on the masjid's Support page and is emailed to its admins.
                  </p>
                  <Button type='submit' disabled={isSaving || !reply.trim()}>
                    Send reply
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card className='h-fit'>
            <CardContent className='space-y-5'>
              {shown.masjid && (
                <Link
                  to={PlatformRoutes.Masjid.replace(':id', shown.masjid_id)}
                  className='block hover:underline underline-offset-2'
                  data-loads='all'
                >
                  <MasjidCell masjid={shown.masjid} />
                </Link>
              )}
              <div className='space-y-2'>
                <Label htmlFor='support-status'>Status</Label>
                <Select
                  value={shown.status}
                  onValueChange={value => handleStatus(value as SupportStatus)}
                  disabled={isSaving}
                >
                  <SelectTrigger data-loads id='support-status' className='w-full'>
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
            </CardContent>
          </Card>
        </SkeletonMask>
      )}
    </div>
  );
}
