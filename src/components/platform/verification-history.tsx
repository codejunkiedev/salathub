import { format } from 'date-fns';
import type { VerificationEvent } from '@/types';
import { VERIFICATION_EVENT_LABELS } from './labels';

export function VerificationHistory({ events }: { events: VerificationEvent[] }) {
  if (events.length === 0) {
    return (
      <p className='text-sm text-muted-foreground' data-loads>
        No changes yet.
      </p>
    );
  }

  return (
    <ul className='space-y-3 text-sm'>
      {events.map(event => (
        <li key={event.id} className='space-y-0.5 break-words'>
          <p className='font-medium'>
            {VERIFICATION_EVENT_LABELS[event.action]}
            {event.grace_until && ` until ${format(new Date(event.grace_until), 'd MMM yyyy')}`}
          </p>
          {event.reason && <p className='text-muted-foreground'>Reason: {event.reason}</p>}
          {event.note && <p className='text-muted-foreground'>Note: {event.note}</p>}
          <p className='text-xs text-muted-foreground'>
            {event.actor_email ?? 'Automatic'} ·{' '}
            {format(new Date(event.created_at), 'd MMM yyyy, h:mm a')}
          </p>
        </li>
      ))}
    </ul>
  );
}
