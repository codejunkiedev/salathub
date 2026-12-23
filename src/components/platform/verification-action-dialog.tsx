import { useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Textarea,
} from '@/components/ui';
import type { ReviewAction, ReviewDetails } from '@/lib/supabase';

const TEXT_MAX = 500;

const ACTIONS: Record<
  ReviewAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    reason?: 'required' | 'optional';
    destructive?: boolean;
  }
> = {
  verify: {
    title: 'Verify masjid',
    description:
      'Allows listing in the Alkhairia app, with or without documents. Lifts any suspension, and the masjid admins are emailed.',
    confirmLabel: 'Verify',
  },
  reject: {
    title: 'Reject verification',
    description:
      "The masjid's admins see this reason and are emailed it, so say what to fix. A grace period that is still running keeps going.",
    confirmLabel: 'Reject',
    reason: 'required',
    destructive: true,
  },
  remove: {
    title: 'Remove verification',
    description:
      'The masjid goes back to not submitted, any grace period ends, and it leaves the Alkhairia app. Its screens keep working. Its admins are not emailed.',
    confirmLabel: 'Remove verification',
    destructive: true,
  },
  grace: {
    title: 'Set grace period',
    description:
      'If the masjid is listed, it shows in the Alkhairia app until the end of the chosen day without being verified. This replaces a current verification or grace period and lifts a suspension.',
    confirmLabel: 'Set grace period',
  },
  suspend: {
    title: 'Suspend from the Alkhairia app',
    description:
      "It leaves the directory, feed and notifications. The masjid's admins are emailed, with this reason.",
    confirmLabel: 'Suspend',
    reason: 'optional',
    destructive: true,
  },
  restore: {
    title: 'Restore to the Alkhairia app',
    description:
      'Lifts the suspension. The masjid shows in the app again if it is listed and verified or in its grace period.',
    confirmLabel: 'Restore',
  },
};

interface VerificationActionDialogProps {
  action: ReviewAction;
  title?: string;
  isSaving: boolean;
  onConfirm: (details: ReviewDetails) => void;
  onClose: () => void;
  children?: ReactNode;
}

/** Confirms a verification change. Mount it only while open, so each one starts empty. */
export function VerificationActionDialog({
  action,
  title,
  isSaving,
  onConfirm,
  onClose,
  children,
}: VerificationActionDialogProps) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [until, setUntil] = useState('');

  const config = ACTIONS[action];
  const today = format(new Date(), 'yyyy-MM-dd');
  const valid =
    (config.reason !== 'required' || !!reason.trim()) &&
    (action !== 'grace' || (!!until && until >= today));

  return (
    <Dialog open onOpenChange={open => !open && !isSaving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title ?? config.title}</DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>
        <div className='space-y-4'>
          {children}
          {action === 'grace' && (
            <div className='space-y-2'>
              <Label htmlFor='grace-until'>Grace until</Label>
              <Input
                id='grace-until'
                type='date'
                min={today}
                value={until}
                onChange={e => setUntil(e.target.value)}
              />
            </div>
          )}
          {config.reason && (
            <div className='space-y-2'>
              <Label htmlFor='action-reason'>
                Reason{config.reason === 'optional' && ' (optional)'}
              </Label>
              <Textarea
                id='action-reason'
                value={reason}
                maxLength={TEXT_MAX}
                rows={3}
                onChange={e => setReason(e.target.value)}
              />
            </div>
          )}
          <div className='space-y-2'>
            <Label htmlFor='action-note'>Note (optional)</Label>
            <Textarea
              id='action-note'
              value={note}
              maxLength={TEXT_MAX}
              rows={2}
              onChange={e => setNote(e.target.value)}
            />
            <p className='text-xs text-muted-foreground'>
              Kept in the history with your email. Only our team sees it.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            variant={config.destructive ? 'destructive' : 'default'}
            loading={isSaving}
            disabled={isSaving || !valid}
            onClick={() =>
              onConfirm({
                reason: reason.trim() || undefined,
                note: note.trim() || undefined,
                graceUntil: action === 'grace' ? new Date(`${until}T23:59:59`) : undefined,
              })
            }
          >
            {config.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
