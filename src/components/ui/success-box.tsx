import type { ReactNode } from 'react';
import { cn } from '@/utils';

interface SuccessBoxProps {
  children: ReactNode;
  className?: string;
}

/** A styled success message, announced to screen readers. */
export function SuccessBox({ children, className }: SuccessBoxProps) {
  return (
    <div
      role='status'
      className={cn(
        'rounded-md border border-primary/30 bg-secondary px-3 py-2 text-sm text-secondary-foreground sm:px-4 sm:py-3',
        className
      )}
    >
      {children}
    </div>
  );
}
