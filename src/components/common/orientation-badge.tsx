import { Monitor, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui';
import type { ScreenOrientation } from '@/types';
import { cn } from '@/utils';

interface OrientationBadgeProps {
  orientation: ScreenOrientation;
  className?: string;
}

const CONFIG: Record<ScreenOrientation, { label: string; Icon: typeof Monitor }> = {
  landscape: { label: 'Landscape', Icon: Monitor },
  portrait: { label: 'Portrait', Icon: Smartphone },
};

export function OrientationBadge({ orientation, className }: OrientationBadgeProps) {
  const { label, Icon } = CONFIG[orientation];
  return (
    <Badge data-loads variant='outline' className={cn('gap-1', className)}>
      <Icon className='w-3 h-3' />
      {label}
    </Badge>
  );
}

export function OrientationBadgeSkeleton() {
  return (
    <OrientationBadge
      orientation='landscape'
      className='animate-pulse border-transparent bg-skeleton text-transparent'
    />
  );
}
