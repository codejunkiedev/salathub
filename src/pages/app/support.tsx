import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ChevronRight, ImagePlus, X } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  SkeletonMask,
} from '@/components/ui';
import {
  PageHeader,
  SupportConversation,
  SupportStatusBadge,
  UnseenCount,
} from '@/components/common';
import {
  checkSupportScreenshot,
  closeSupportRequest,
  followUpSupportRequest,
  getMasjidSupportRequests,
  markSupportRequestSeen,
  sendSupportRequest,
  SUPPORT_SCREENSHOT_TYPES,
} from '@/lib/supabase';
import { useSupportRefresh, useTrigger } from '@/hooks';
import {
  PLACEHOLDER_SUPPORT_REQUEST,
  SUPPORT_MESSAGE_MAX,
  SUPPORT_TOPIC_LABELS,
} from '@/constants';
import type { SupportRequest, SupportTopic } from '@/types';

const LOADING_REQUESTS: SupportRequest[] = [1, 2, 3].map(n => ({
  ...PLACEHOLDER_SUPPORT_REQUEST,
  id: String(n),
}));

const TOPICS = Object.keys(SUPPORT_TOPIC_LABELS) as SupportTopic[];

const countUnseen = (request: SupportRequest) =>
  request.replies.filter(
    reply => reply.from_team && new Date(reply.created_at) > new Date(request.masjid_seen_at)
  ).length;

function ScreenshotField({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    try {
      checkSupportScreenshot(picked);
      onChange(picked);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't attach the file");
    }
  };

  return (
    <div className='min-w-0'>
      <input
        ref={fileRef}
        type='file'
        accept={SUPPORT_SCREENSHOT_TYPES.join(',')}
        className='hidden'
        onChange={handleFile}
      />
      {file ? (
        <div className='flex w-fit max-w-full items-center gap-1 rounded-md border py-1 pl-3 pr-1 text-sm'>
          <span className='truncate'>{file.name}</span>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='h-7 w-7 shrink-0'
            aria-label='Remove screenshot'
            onClick={() => onChange(null)}
          >
            <X className='h-4 w-4' />
          </Button>
        </div>
      ) : (
        <Button type='button' variant='outline' size='sm' onClick={() => fileRef.current?.click()}>
          <ImagePlus className='h-4 w-4' />
          Add a screenshot
        </Button>
      )}
    </div>
  );
}

function RequestForm({ onSent }: { onSent: () => void }) {
  const [topic, setTopic] = useState<SupportTopic>('question');
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);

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
        <form onSubmit={handleSubmit} className='space-y-4'>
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
            <ScreenshotField file={screenshot} onChange={setScreenshot} />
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

function SupportChat({
  open,
  request,
  draft,
  onDraftChange,
  onChanged,
  onClose,
}: {
  open: boolean;
  request: SupportRequest;
  draft: string;
  onDraftChange: (draft: string) => void;
  onChanged: () => void;
  onClose: () => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isClosed = request.status === 'closed';

  useEffect(() => {
    endRef.current?.scrollIntoView();
  }, [request.replies.length, isClosed]);

  // Runs again after each refresh, so replies that arrive in an open chat count as seen.
  useEffect(() => {
    if (!open || document.visibilityState !== 'visible' || countUnseen(request) === 0) return;
    markSupportRequestSeen(request.id).catch(error =>
      console.error('Error marking support request seen:', error)
    );
  }, [open, request]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await followUpSupportRequest(request.id, draft.trim(), screenshot);
      onDraftChange('');
      setScreenshot(null);
      onChanged();
    } catch (error) {
      console.error('Error replying to support request:', error);
      toast.error(error instanceof Error ? error.message : "Couldn't send your reply");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSolved = async () => {
    try {
      setIsSaving(true);
      await closeSupportRequest(request.id);
      onChanged();
    } catch (error) {
      console.error('Error closing support request:', error);
      toast.error("Couldn't mark the request as solved");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={isOpen => !isOpen && onClose()}>
      <DialogContent
        className='inset-y-0 left-auto right-0 flex max-h-none w-full max-w-xl translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 p-0 outline-none duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right motion-reduce:animate-none! sm:p-0'
        overlayClassName='duration-300 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none!'
        // Otherwise focus lands on "Mark as solved".
        onOpenAutoFocus={e => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
          endRef.current?.scrollIntoView();
        }}
      >
        <div className='flex items-center gap-3 border-b py-4 pl-4 pr-12'>
          <div className='min-w-0 flex-1'>
            <div className='flex items-center gap-2'>
              <DialogTitle className='text-base'>{SUPPORT_TOPIC_LABELS[request.topic]}</DialogTitle>
              <SupportStatusBadge status={request.status} />
            </div>
            <DialogDescription className='text-xs'>
              Sent {format(new Date(request.created_at), 'd MMM yyyy')}
            </DialogDescription>
          </div>
          {!isClosed && (
            <Button variant='outline' size='sm' disabled={isSaving} onClick={handleSolved}>
              Mark as solved
            </Button>
          )}
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto p-4'>
          <SupportConversation request={request} viewer='masjid' />
          <div ref={endRef} />
        </div>

        {isClosed ? (
          <p className='border-t p-4 text-sm text-muted-foreground'>
            This request is closed. If you need anything else, send a new request.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-3 border-t p-4'>
            <Textarea
              aria-label='Reply'
              placeholder='Write a reply'
              value={draft}
              onChange={e => onDraftChange(e.target.value)}
              maxLength={SUPPORT_MESSAGE_MAX}
              className='max-h-40'
            />
            <div className='flex items-center justify-between gap-2'>
              <ScreenshotField file={screenshot} onChange={setScreenshot} />
              <Button type='submit' size='sm' disabled={isSaving || !draft.trim()}>
                {isSaving ? 'Sending…' : 'Send'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Support() {
  const [searchParams] = useSearchParams();
  // Reply emails link to their request.
  const [selectedId, setSelectedId] = useState(searchParams.get('request'));
  // Separate from selectedId so the chat keeps its content while it slides out.
  const [isChatOpen, setIsChatOpen] = useState(selectedId !== null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [trigger, reload] = useTrigger();
  const refreshKey = useSupportRefresh();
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
  }, [trigger, refreshKey]);

  const selected = requests?.find(request => request.id === selectedId);

  const openRequest = (id: string) => {
    setSelectedId(id);
    setIsChatOpen(true);
    reload();
  };

  return (
    <div className='container mx-auto space-y-6 pb-6'>
      <PageHeader
        title='Support'
        description='Ask a question, report a problem or suggest something. We reply here and by email.'
        showAddButton={false}
      />
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'>
        <RequestForm onSent={reload} />

        <Card>
          <CardHeader>
            <CardTitle>Your requests</CardTitle>
          </CardHeader>
          <CardContent>
            {failed && !requests ? (
              <p className='text-sm text-destructive'>
                Couldn't load your requests. Refresh the page to try again.
              </p>
            ) : requests?.length === 0 ? (
              <p className='text-sm text-muted-foreground'>
                Requests your masjid sends will show here with our replies.
              </p>
            ) : (
              <SkeletonMask loading={requests === null} className='divide-y'>
                {(requests ?? LOADING_REQUESTS).map(request => (
                  <button
                    key={request.id}
                    type='button'
                    aria-haspopup='dialog'
                    onClick={() => openRequest(request.id)}
                    className='group flex w-full cursor-pointer items-center gap-3 py-3 text-left text-sm'
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='truncate font-medium group-hover:underline underline-offset-2'>
                        <span data-loads>{request.message}</span>
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        <span data-loads>
                          {SUPPORT_TOPIC_LABELS[request.topic]} ·{' '}
                          {format(new Date(request.last_message_at), 'd MMM yyyy')}
                        </span>
                      </p>
                    </div>
                    <SupportStatusBadge status={request.status} />
                    <UnseenCount count={countUnseen(request)} />
                    <ChevronRight className='h-4 w-4 shrink-0 text-muted-foreground' />
                  </button>
                ))}
              </SkeletonMask>
            )}
          </CardContent>
        </Card>
      </div>

      {selected && (
        <SupportChat
          key={selected.id}
          open={isChatOpen}
          request={selected}
          draft={drafts[selected.id] ?? ''}
          onDraftChange={draft => setDrafts(prev => ({ ...prev, [selected.id]: draft }))}
          onChanged={reload}
          onClose={() => setIsChatOpen(false)}
        />
      )}
    </div>
  );
}
