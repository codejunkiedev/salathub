import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { useIsPlatformAdmin } from '@/hooks';
import type { MasjidBilling, MasjidVerification, TaxExemptionCertificate } from '@/types';
import { BillingStatusBadge, billingDate } from '../billing-status-badge';
import { TaxExemptionReview } from '../tax-exemption-review';
import { allowedActions, type GrantKind } from './actions';
import { Detail } from './detail';

interface BillingTabProps {
  verification: MasjidVerification;
  billing: MasjidBilling | null;
  certificates: TaxExemptionCertificate[];
  onGrant: (kind: GrantKind) => void;
  onChange: () => void;
}

export function BillingTab({
  verification,
  billing,
  certificates,
  onGrant,
  onChange,
}: BillingTabProps) {
  const isAdmin = useIsPlatformAdmin();
  const { canGrantPro, canExtendTrial, paysForPro } = allowedActions(verification, billing);
  const planDate = billingDate(billing);

  return (
    <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-2'>
      <Card>
        <CardHeader>
          <CardTitle>Plan</CardTitle>
          <CardDescription>
            Free Pro and trial extensions take effect straight away and show under Activity.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          {billing ? (
            <>
              <dl className='space-y-2'>
                <Detail label='Plan'>
                  <BillingStatusBadge billing={billing} />
                </Detail>
                {planDate && (
                  <Detail conditional label={planDate.label}>
                    {planDate.date}
                  </Detail>
                )}
                {billing.plan === 'pro' && billing.extra_screens > 0 && (
                  <Detail label='Extra screens'>{billing.extra_screens}</Detail>
                )}
                <Detail label='Currency'>{billing.currency.toUpperCase()}</Detail>
              </dl>
              {isAdmin && (canGrantPro || canExtendTrial) && (
                <div className='flex flex-wrap gap-2'>
                  {canGrantPro && (
                    <Button variant='outline' onClick={() => onGrant('pro')}>
                      Give free Pro
                    </Button>
                  )}
                  {canExtendTrial && (
                    <Button variant='outline' onClick={() => onGrant('trial_extension')}>
                      Extend trial
                    </Button>
                  )}
                </div>
              )}
              {paysForPro && (
                <p className='text-sm text-muted-foreground' data-loads>
                  The masjid pays for Pro, so change its subscription in Stripe.
                </p>
              )}
            </>
          ) : (
            <p className='text-sm text-muted-foreground'>No billing record.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tax exemption</CardTitle>
          <CardDescription>
            Nonprofit sales tax certificates. Approving one makes the masjid's Stripe customer tax
            exempt while its billing address is in that state.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isAdmin ? (
            <TaxExemptionReview certificates={certificates} onChange={onChange} />
          ) : (
            <p className='text-sm text-muted-foreground'>
              Only people with full access see the certificates.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
