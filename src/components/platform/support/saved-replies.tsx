import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { MessageSquareText, Pencil, Trash2 } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Label,
  Textarea,
} from '@/components/ui';
import { DeleteConfirmationModal } from '@/components/modals';
import { SUPPORT_MESSAGE_MAX } from '@/constants';
import { useLoaded, useTrigger } from '@/hooks';
import { deleteSavedReply, getSavedReplies, saveSavedReply } from '@/lib/supabase';
import type { SavedReply } from '@/types';

const TITLE_MAX = 80;

/** Picks one of the team's saved replies, and opens the dialog to manage them. */
export function SavedRepliesMenu({ onPick }: { onPick: (message: string) => void }) {
  const [trigger, reload] = useTrigger();
  const { data: replies, failed } = useLoaded(getSavedReplies, trigger);
  const [isManaging, setIsManaging] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type='button' variant='outline'>
            <MessageSquareText className='h-4 w-4' />
            Saved replies
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start' className='max-h-80 w-64 overflow-y-auto'>
          {replies?.length ? (
            replies.map(reply => (
              <DropdownMenuItem key={reply.id} onSelect={() => onPick(reply.message)}>
                <span className='truncate'>{reply.title}</span>
              </DropdownMenuItem>
            ))
          ) : (
            <DropdownMenuLabel className='font-normal text-muted-foreground'>
              {replies ? 'None yet' : failed ? "Couldn't load them" : 'Loading…'}
            </DropdownMenuLabel>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!replies} onSelect={() => setIsManaging(true)}>
            Manage saved replies
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {isManaging && replies && (
        <ManageDialog replies={replies} onChange={reload} onClose={() => setIsManaging(false)} />
      )}
    </>
  );
}

const EMPTY = { id: undefined as string | undefined, title: '', message: '' };

function ManageDialog({
  replies,
  onChange,
  onClose,
}: {
  replies: SavedReply[];
  onChange: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [deleting, setDeleting] = useState<SavedReply | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    // React bubbles events out of dialogs, so this would also send the reply form behind it.
    e.stopPropagation();
    try {
      setIsSaving(true);
      await saveSavedReply({ ...form, title: form.title.trim(), message: form.message.trim() });
      setForm(EMPTY);
      onChange();
    } catch (err) {
      console.error(err);
      toast.error("Couldn't save the reply");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      setIsDeleting(true);
      await deleteSavedReply(deleting.id);
      if (form.id === deleting.id) setForm(EMPTY);
      setDeleting(null);
      onChange();
    } catch (err) {
      console.error(err);
      toast.error("Couldn't delete the reply");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open onOpenChange={open => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Saved replies</DialogTitle>
            <DialogDescription>Shared with everyone on our team.</DialogDescription>
          </DialogHeader>
          {replies.length > 0 && (
            <ul className='max-h-48 divide-y overflow-y-auto rounded-md border text-sm'>
              {replies.map(reply => (
                <li key={reply.id} className='flex items-center gap-1 py-1 pl-3 pr-1'>
                  <div className='min-w-0 flex-1'>
                    <p className='truncate font-medium'>{reply.title}</p>
                    <p className='truncate text-xs text-muted-foreground'>{reply.message}</p>
                  </div>
                  <Button
                    variant='ghost'
                    size='icon'
                    aria-label={`Edit ${reply.title}`}
                    onClick={() => setForm(reply)}
                  >
                    <Pencil className='h-4 w-4' />
                  </Button>
                  <Button
                    variant='ghost'
                    size='icon'
                    aria-label={`Delete ${reply.title}`}
                    onClick={() => setDeleting(reply)}
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={handleSave} className='space-y-3'>
            <div className='space-y-2'>
              <Label htmlFor='saved-reply-title'>Title</Label>
              <Input
                id='saved-reply-title'
                value={form.title}
                maxLength={TITLE_MAX}
                onChange={e => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='saved-reply-message'>Message</Label>
              <Textarea
                id='saved-reply-message'
                value={form.message}
                maxLength={SUPPORT_MESSAGE_MAX}
                rows={5}
                onChange={e => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <div className='flex justify-end gap-2'>
              {form.id && (
                <Button type='button' variant='outline' onClick={() => setForm(EMPTY)}>
                  Cancel
                </Button>
              )}
              <Button
                type='submit'
                loading={isSaving}
                disabled={isSaving || !form.title.trim() || !form.message.trim()}
              >
                {form.id ? 'Save changes' : 'Add reply'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <DeleteConfirmationModal
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title='Delete saved reply'
        description='This deletes it for the whole team. Replies already sent stay.'
      />
    </>
  );
}
