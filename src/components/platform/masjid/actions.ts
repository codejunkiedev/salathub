import type { ReviewAction } from '@/lib/supabase';
import type { MasjidBilling, MasjidVerification } from '@/types';

export type GrantKind = 'pro' | 'trial_extension';

/** What our team can do to a masjid in its current state. */
export function allowedActions(verification: MasjidVerification, billing: MasjidBilling | null) {
  const isSuspended = !!verification.suspended_at;
  const paysForPro =
    !!billing && ['active', 'cancelled', 'payment_failed'].includes(billing.status);

  return {
    isSuspended,
    paysForPro,
    canVerify: verification.status !== 'verified' || isSuspended,
    canRemove: verification.status !== 'not_submitted' || !!verification.grace_until,
    canGrantPro: !!billing && !paysForPro,
    canExtendTrial: billing?.status === 'trial' || billing?.status === 'none',
  };
}

export interface MasjidActionHandlers {
  onReview: (action: ReviewAction) => void;
  onGrant: (kind: GrantKind) => void;
}
