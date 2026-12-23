import { useState, type FormEvent } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Skeleton,
  Textarea,
} from '@/components/ui';
import { DeleteConfirmationModal } from '@/components/modals';
import { addMasjidNote, deleteMasjidNote } from '@/lib/supabase';
import type { MasjidNote } from '@/types';

const NOTE_MAX = 2000;

interface NotesCardProps {
  masjidId: string;
  /** Null while loading. */
  notes: MasjidNote[] | null;
  failed: boolean;
  /** The signed-in user, who can delete their own notes. */
  userId: string | null;
  onChange: () => void;
}

/** What our team wants to remember about a masjid. */
export function NotesCard({ masjidId, notes, failed, userId, onChange }: NotesCardProps) {
  const [text, setText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deleting, setDeleting] = useState<MasjidNote | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await addMasjidNote(masjidId, text.trim());
      setText('');
      onChange();
    } catch (err) {
      console.error(err);
      toast.error("Couldn't save the note");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      setIsDeleting(true);
      await deleteMasjidNote(deleting.id);
      setDeleting(null);
      onChange();
    } catch (err) {
      console.error(err);
      toast.error("Couldn't delete the note");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notes</CardTitle>
        <CardDescription>Only our team sees these. The masjid doesn't.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-5'>
        <form onSubmit={handleAdd} className='space-y-3'>
          <Label htmlFor='masjid-note' className='sr-only'>
            New note
          </Label>
          <Textarea
            id='masjid-note'
            value={text}
            maxLength={NOTE_MAX}
            rows={3}
            placeholder='Add a note'
            onChange={e => setText(e.target.value)}
          />
          <Button type='submit' size='sm' loading={isSaving} disabled={isSaving || !text.trim()}>
            Add note
          </Button>
        </form>
        {failed && !notes ? (
          <p className='text-sm text-destructive'>Couldn't load the notes.</p>
        ) : !notes ? (
          <Skeleton className='h-10' />
        ) : (
          notes.length > 0 && (
            <ul className='divide-y border-t text-sm'>
              {notes.map(note => (
                <li key={note.id} className='flex items-start gap-3 py-3'>
                  <div className='min-w-0 flex-1 space-y-0.5'>
                    <p className='whitespace-pre-wrap wrap-anywhere'>{note.note}</p>
                    <p className='text-xs text-muted-foreground'>
                      {note.author_email ?? 'Former team member'} ·{' '}
                      {format(new Date(note.created_at), 'd MMM yyyy, h:mm a')}
                    </p>
                  </div>
                  {!!userId && note.author_id === userId && (
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8 shrink-0 text-muted-foreground'
                      aria-label='Delete note'
                      onClick={() => setDeleting(note)}
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )
        )}
      </CardContent>
      <DeleteConfirmationModal
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title='Delete note'
        description='This deletes the note for the whole team.'
      />
    </Card>
  );
}
