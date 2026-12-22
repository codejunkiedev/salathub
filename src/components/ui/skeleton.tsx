import { cn } from '@/utils';

/**
 * Skeleton component for loading placeholders with animated pulse effect
 */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='skeleton'
      className={cn('bg-skeleton animate-pulse rounded-md', className)}
      {...props}
    />
  );
}

export { Skeleton };
