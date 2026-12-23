import { cn } from '@/utils';

interface UnseenCountProps {
  count: number;
  /** Read out after the number. Defaults to new replies. */
  label?: string;
  className?: string;
}

/** A small number for things waiting to be seen. Shows nothing at zero. */
export function UnseenCount({ count, label, className }: UnseenCountProps) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        'flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft px-1.5 text-[11px] font-bold leading-none text-on-gold',
        className
      )}
    >
      {count > 99 ? '99+' : count}
      <span className='sr-only'> {label ?? (count === 1 ? 'new reply' : 'new replies')}</span>
    </span>
  );
}
