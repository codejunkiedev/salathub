import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Copy } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { createPlatformInvite } from '@/lib/supabase';
import type { PlatformRole } from '@/types';
import { PLATFORM_ROLE_LABELS } from './audit-labels';

const ROLE_HINTS: Record<PlatformRole, string> = {
  support:
    "Answers support requests, writes notes and sees every masjid. Can't verify, suspend, change plans, act on reports or see uploaded documents.",
  admin: 'Can do everything, including managing this team.',
};

interface InviteDialogProps {
  onInvited: () => void;
  onClose: () => void;
}

/** Makes an invite link. Mount it only while open, so each one starts empty. */
export function InviteDialog({ onInvited, onClose }: InviteDialogProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PlatformRole>('support');
  const [link, setLink] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      setLink(await createPlatformInvite(email.trim(), role));
      onInvited();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't make the invite");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied');
    } catch {
      toast.error("Couldn't copy the link. Select it and copy it yourself.");
    }
  };

  return (
    <Dialog open onOpenChange={open => !open && !isSaving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{link ? 'Send this link' : 'Invite to the team'}</DialogTitle>
          <DialogDescription>
            {link
              ? `Send it to ${email.trim()} yourself. It works once, for 7 days, and only for a SalatHub account with that email. You won't see it again after closing this.`
              : 'You get a link to send them. They sign in or sign up with this email to use it.'}
          </DialogDescription>
        </DialogHeader>
        {link ? (
          <>
            <Input
              readOnly
              aria-label='Invite link'
              value={link}
              onFocus={e => e.target.select()}
            />
            <DialogFooter>
              <Button variant='outline' onClick={onClose}>
                Done
              </Button>
              <Button onClick={handleCopy}>
                <Copy className='h-4 w-4' />
                Copy link
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='invite-email'>Email</Label>
              <Input
                id='invite-email'
                type='email'
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='invite-role'>Access</Label>
              <Select value={role} onValueChange={value => setRole(value as PlatformRole)}>
                <SelectTrigger id='invite-role' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='support'>{PLATFORM_ROLE_LABELS.support}</SelectItem>
                  <SelectItem value='admin'>{PLATFORM_ROLE_LABELS.admin}</SelectItem>
                </SelectContent>
              </Select>
              <p className='text-sm text-muted-foreground'>{ROLE_HINTS[role]}</p>
            </div>
            <DialogFooter>
              <Button type='button' variant='outline' onClick={onClose} disabled={isSaving}>
                Cancel
              </Button>
              <Button type='submit' loading={isSaving} disabled={isSaving || !email.trim()}>
                Make invite link
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
