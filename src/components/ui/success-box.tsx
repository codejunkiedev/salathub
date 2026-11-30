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
        'rounded border border-emerald-600/30 bg-emerald-600/10 px-3 py-2 text-sm text-emerald-800 sm:px-4 sm:py-3 dark:text-emerald-300',
        className
      )}
    >
      {children}
    </div>
  );
}
