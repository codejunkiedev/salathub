import type { ComponentProps } from 'react';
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
 * Greys out its children while loading, so the placeholder is the real layout
 * and can't differ from it in size. Give the children placeholder data until
 * theirs arrives.
 */
function SkeletonMask({ loading, className, ...props }: SkeletonMaskProps) {
  return (
    <div
      data-slot={loading ? 'skeleton-mask' : undefined}
      inert={loading}
      aria-hidden={loading || undefined}
      className={cn(loading && 'skeleton-mask', className)}
      {...props}
    />
  );
}

export { Skeleton, SkeletonText, SkeletonMask };
