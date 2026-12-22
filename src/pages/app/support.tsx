import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ChevronDown, ImagePlus, X } from 'lucide-react';
import {
  Button,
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
} from '@/components/ui';
import { PageHeader, SupportConversation, SupportStatusBadge } from '@/components/common';
import {
  checkSupportScreenshot,
  getMasjidSupportRequests,
  sendSupportRequest,
  SUPPORT_SCREENSHOT_TYPES,
} from '@/lib/supabase';
import { useTrigger } from '@/hooks';
import { SUPPORT_MESSAGE_MAX, SUPPORT_TOPIC_LABELS } from '@/constants';
import type { SupportRequest, SupportTopic } from '@/types';

const TOPICS = Object.keys(SUPPORT_TOPIC_LABELS) as SupportTopic[];

function RequestForm({ onSent }: { onSent: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [topic, setTopic] = useState<SupportTopic>('question');
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      checkSupportScreenshot(file);
      setScreenshot(file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't attach the file");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSending(true);
      await sendSupportRequest(topic, message.trim(), screenshot);
      toast.success("Request sent. We'll email you when we reply.");
      setTopic('question');
      setMessage('');
      setScreenshot(null);
      onSent();
    } catch (error) {
      console.error('Error sending support request:', error);
      toast.error(error instanceof Error ? error.message : "Couldn't send your request");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>New request</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className='max-w-2xl space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='support-topic'>Topic</Label>
            <Select value={topic} onValueChange={value => setTopic(value as SupportTopic)}>
              <SelectTrigger id='support-topic' className='w-full sm:w-60'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOPICS.map(value => (
                  <SelectItem key={value} value={value}>
                    {SUPPORT_TOPIC_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='support-message'>Message</Label>
            <Textarea
              id='support-message'
              value={message}
              onChange={e => setMessage(e.target.value)}
              maxLength={SUPPORT_MESSAGE_MAX}
              className='min-h-32'
            />
          </div>
          <div className='space-y-2'>
            <input
              ref={fileRef}
              type='file'
              accept={SUPPORT_SCREENSHOT_TYPES.join(',')}
              className='hidden'
              onChange={handleFile}
            />
            {screenshot ? (
              <div className='flex w-fit max-w-full items-center gap-1 rounded-md border py-1 pl-3 pr-1 text-sm'>
                <span className='truncate'>{screenshot.name}</span>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='h-7 w-7 shrink-0'
                  aria-label='Remove screenshot'
                  onClick={() => setScreenshot(null)}
                >
                  <X className='h-4 w-4' />
                </Button>
              </div>
            ) : (
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus className='h-4 w-4' />
                Add a screenshot
              </Button>
            )}
            <p className='text-xs text-muted-foreground'>Optional. JPG, PNG or WebP, up to 5 MB.</p>
          </div>
          <Button type='submit' disabled={isSending || !message.trim()}>
            {isSending ? 'Sending…' : 'Send request'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function Support() {
  const [trigger, reload] = useTrigger();
  const [requests, setRequests] = useState<SupportRequest[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMasjidSupportRequests()
      .then(loaded => {
        if (cancelled) return;
        setRequests(loaded);
        setFailed(false);
      })
      .catch(error => {
        console.error('Error loading support requests:', error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [trigger]);

  return (
    <div className='container mx-auto space-y-6 pb-6'>
      <PageHeader
        title='Support'
        description='Ask a question, report a problem or suggest something. We reply here and by email.'
        showAddButton={false}
      />
      <RequestForm onSent={reload} />

      <Card>
        <CardHeader>
          <CardTitle>Your requests</CardTitle>
        </CardHeader>
        <CardContent>
          {failed ? (
            <p className='text-sm text-destructive'>
              Couldn't load your requests. Refresh the page to try again.
            </p>
          ) : requests === null ? (
            <div className='h-20 animate-pulse rounded-lg bg-skeleton' />
          ) : requests.length === 0 ? (
            <p className='text-sm text-muted-foreground'>
              Requests your masjid sends will show here with our replies.
            </p>
          ) : (
            <div className='divide-y'>
              {requests.map(request => (
                <details key={request.id} className='group'>
                  <summary className='flex cursor-pointer list-none items-center gap-3 py-3 text-sm [&::-webkit-details-marker]:hidden'>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate font-medium'>{request.message}</p>
                      <p className='text-xs text-muted-foreground'>
                        {SUPPORT_TOPIC_LABELS[request.topic]} ·{' '}
                        {format(new Date(request.created_at), 'd MMM yyyy')}
                      </p>
                    </div>
                    <SupportStatusBadge status={request.status} />
                    <ChevronDown className='h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180' />
                  </summary>
                  <div className='pb-4'>
                    <SupportConversation request={request} />
                  </div>
                </details>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
