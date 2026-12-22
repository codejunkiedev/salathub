import { Link } from 'react-router';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui';
import { cn } from '@/utils';

export type QuickActionButtonProps = {
  title: string;
  description: string;
  icon?: ReactNode;
  path: string;
};

/**
 * Quick action button component providing navigation shortcuts on dashboard
 * @param props Component props containing title, description, optional icon, and navigation path
 */
export function QuickActionButton({ title, description, icon, path }: QuickActionButtonProps) {
  return (
    <Link
      to={path}
      className={cn(
        buttonVariants({ variant: 'outline' }),
        'h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-xl p-4 text-left'
      )}
    >
      {icon && <span className='shrink-0 pt-2'>{icon}</span>}
      <div className='min-w-0 flex-1'>
        <div className='truncate font-medium'>{title}</div>
        <div className='text-sm text-muted-foreground'>{description}</div>
      </div>
    </Link>
  );
}
