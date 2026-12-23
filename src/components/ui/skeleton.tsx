import type { ComponentProps, ReactNode } from 'react';
import { useSkeletonReveal } from '@/hooks/useSkeletonReveal';
import { cn } from '@/utils';

/**
 * Skeleton component for loading placeholders with animated pulse effect
 */
function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot='skeleton'
      className={cn('bg-skeleton animate-pulse rounded-md', className)}
      {...props}
    />
  );
}

/**
 * Stands in for one line of text. The zero-width space gives it the line height
 * of the text around it, so it is exactly as tall as the line it replaces.
 */
function SkeletonText({ className }: { className?: string }) {
  return (
    <div className='flex items-center'>
      {'\u200B'}
      <Skeleton className={cn('h-3.5 w-4/5', className)} />
    </div>
  );
}

interface SkeletonMaskProps extends ComponentProps<'div'> {
  loading: boolean;
}

/**
 * Greys out the data in its children while loading, so the placeholder is the
 * real layout and can't differ from it in size. Give the children placeholder
 * data until theirs arrives, and mark what shows it: `data-loads` on an element
 * that is one value, `data-loads='all'` around a block that is all data. Text
 * that depends on the data counts too. Unmarked headings and labels just show.
 */
function SkeletonMask({ loading, className, ...props }: SkeletonMaskProps) {
  const revealing = useSkeletonReveal(loading);

  return (
    <div
      data-slot={loading ? 'skeleton-mask' : undefined}
      inert={loading}
      aria-hidden={loading || undefined}
      className={cn(loading && 'skeleton-mask', revealing && 'skeleton-reveal', className)}
      {...props}
    />
  );
}

/** One value within a line or cell that loads on its own, apart from what is around it. */
function SkeletonValue({ loading, children }: { loading: boolean; children: ReactNode }) {
  const revealing = useSkeletonReveal(loading);

  return (
    <span
      data-slot={loading ? 'skeleton-mask' : undefined}
      aria-hidden={loading || undefined}
      className={cn(loading && 'skeleton-mask', revealing && 'skeleton-reveal')}
    >
      <span data-loads>{children}</span>
    </span>
  );
}

interface SkeletonSwapProps {
  loading: boolean;
  skeleton: ReactNode;
  /** Only rendered once loaded. */
  children: () => ReactNode;
}

/**
 * Crossfades a separately drawn skeleton into the content that replaces it. The
 * skeleton fades out on top, out of the layout, so the content alone sets the size.
 */
function SkeletonSwap({ loading, skeleton, children }: SkeletonSwapProps) {
  const revealing = useSkeletonReveal(loading);

  return (
    <div className='relative'>
      {!loading && <div className={cn(revealing && 'skeleton-swap-in')}>{children()}</div>}
      {(loading || revealing) && (
        <div
          key='skeleton'
          role={loading ? 'status' : undefined}
          aria-label={loading ? 'Loading' : undefined}
          aria-hidden={!loading || undefined}
          inert={!loading}
          className={cn(!loading && 'skeleton-swap-out')}
        >
          {skeleton}
        </div>
      )}
    </div>
  );
}

export { Skeleton, SkeletonText, SkeletonMask, SkeletonSwap, SkeletonValue };
