import { Badge } from '@/components/ui';
import type { MasjidVerification } from '@/types';
import { cn } from '@/utils';

const STYLES = {
  not_submitted: { label: 'Not submitted', className: 'bg-muted text-muted-foreground' },
  pending: {
    label: 'Pending',
    className: 'bg-notice text-notice-foreground',
  },
  verified: {
    label: 'Verified',
    className: 'bg-secondary text-secondary-foreground',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-destructive/10 text-destructive',
  },
  suspended: { label: 'Suspended', className: 'bg-destructive text-destructive-foreground' },
};

export function VerificationStatusBadge({
  verification,
}: {
  verification: MasjidVerification | null;
}) {
  if (!verification) return null;
  const style = STYLES[verification.suspended_at ? 'suspended' : verification.status];
  return (
    <Badge data-loads variant='outline' className={cn('border-transparent', style.className)}>
      {style.label}
    </Badge>
  );
}
