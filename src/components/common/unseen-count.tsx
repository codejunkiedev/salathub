import { cn } from '@/utils';

/** A small number for unseen messages. Shows nothing at zero. */
export function UnseenCount({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        'flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft px-1.5 text-[11px] font-bold leading-none text-on-gold',
        className
      )}
    >
      {count > 9 ? '9+' : count}
      <span className='sr-only'> new {count === 1 ? 'reply' : 'replies'}</span>
    </span>
  );
}
