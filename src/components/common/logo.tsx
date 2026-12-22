import { cn } from '@/utils/general';

/** The Alkhairia icon with the SalatHub name in the same lettering. */
export function Logo({ className, nameClassName }: { className?: string; nameClassName?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5 text-xl', className)}>
      <img src='/icons/logo.svg' alt='' className='size-9 shrink-0' />
      <span className={cn('font-bold tracking-[-0.02em]', nameClassName)}>SalatHub</span>
    </span>
  );
}
