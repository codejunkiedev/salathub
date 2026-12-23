import type { ReactNode } from 'react';
import { format } from 'date-fns';
import { Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, SkeletonValue } from '@/components/ui';
import { formatPrice, PLAN_FEATURES, PLAN_PRICES } from '@/constants';
import type { BillingSummary, MasjidBilling } from '@/types';

const date = (value: string | null) => (value ? format(new Date(value), 'd MMM yyyy') : '—');

function Detail({
  label,
  conditional,
  children,
}: {
  label: string;
  /** Only some plans have this row, so its label is loaded too. */
  conditional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className='flex items-start justify-between gap-4 py-2 text-sm'>
      <dt className='text-muted-foreground'>
        <span data-loads={conditional}>{label}</span>
      </dt>
      <dd className='text-right font-medium'>
        <span data-loads>{children}</span>
      </dd>
    </div>
  );
}

function Features({ title, items }: { title: string; items: string[] }) {
  return (
    <div className='space-y-2' data-loads='all'>
      <h3 className='text-sm font-medium'>{title}</h3>
      <ul className='grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2'>
        {items.map(item => (
          <li key={item} className='flex items-start gap-2'>
            <Check className='mt-0.5 h-4 w-4 shrink-0 text-primary' />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface PlanDetailsCardProps {
  billing: MasjidBilling;
  /** Null while loading. */
  screens: { included: number; used: number } | null;
  /** What Stripe charges this masjid; null while loading or for one that never paid. */
  summary: BillingSummary | null;
  summaryFailed: boolean;
  /** The upgrade button, shown with what Pro adds. */
  upgrade?: ReactNode;
}

export function PlanDetailsCard({
  billing,
  screens,
  summary,
  summaryFailed,
  upgrade,
}: PlanDetailsCardProps) {
  const { currency, status } = billing;
  const isPro = billing.plan === 'pro';
  const isSubscribed = ['active', 'cancelled', 'payment_failed'].includes(status);
  const extraScreens = isPro ? billing.extra_screens : 0;

  // A subscribed masjid may be on an earlier price, so only Stripe's answer is shown.
  const summaryLoading = isSubscribed && !summary && !summaryFailed;
  const price = isSubscribed ? summary?.price : PLAN_PRICES[currency];
  const pending = summaryFailed ? "Couldn't load. See Manage billing." : 'Loading…';
  const proPrice = price ? `${formatPrice(price.pro, currency)} per year` : pending;
  const extraPrice = price && `${formatPrice(price.extraScreen, currency)} each per year`;

  const payment = summary?.payment;
  const amount = payment
    ? `${formatPrice(payment.amount, currency)}${payment.tax > 0 ? `, including ${formatPrice(payment.tax, currency)} tax` : ''}`
    : pending;

  const endsOn = date(status === 'trial' ? billing.trial_ends_at : billing.granted_until);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan details</CardTitle>
      </CardHeader>
      <CardContent className='space-y-6'>
        <dl className='divide-y'>
          <Detail label='Plan'>{isPro ? 'Pro' : 'Free'}</Detail>

          <Detail label='Price'>
            {isSubscribed && <SkeletonValue loading={summaryLoading}>{proPrice}</SkeletonValue>}
            {status === 'none' && 'Free'}
            {status === 'trial' && `Free during the trial. ${proPrice} if you upgrade.`}
            {status === 'granted' && `Free until ${endsOn}. ${proPrice} if you upgrade.`}
          </Detail>

          {status === 'active' && (
            <>
              <Detail conditional label='Next renewal'>
                {date(billing.renews_at)}
              </Detail>
              <Detail conditional label='Next payment'>
                <SkeletonValue loading={summaryLoading}>{amount}</SkeletonValue>
              </Detail>
            </>
          )}
          {status === 'payment_failed' && (
            <>
              <Detail conditional label='Payment due now'>
                <SkeletonValue loading={summaryLoading}>{amount}</SkeletonValue>
              </Detail>
              <Detail label='Pay by'>{date(billing.grace_ends_at)}</Detail>
            </>
          )}
          {status === 'cancelled' && (
            <>
              <Detail label='Pro ends'>{date(billing.renews_at)}</Detail>
              <Detail label='Next payment'>None. The plan won't renew.</Detail>
            </>
          )}
          {(status === 'trial' || status === 'granted') && (
            <>
              {status === 'trial' && <Detail label='Trial ends'>{endsOn}</Detail>}
              <Detail label='Next payment'>
                None. Moves to Free after {endsOn} unless you upgrade.
              </Detail>
            </>
          )}

          <Detail label='Screens included'>
            <SkeletonValue loading={!screens}>{screens?.included ?? 0}</SkeletonValue>
          </Detail>
          {isPro && (
            <Detail conditional label='Extra screens'>
              {isSubscribed
                ? `${extraScreens} bought${extraPrice ? `, ${extraPrice}` : ''}`
                : `Available after upgrading, ${extraPrice}`}
            </Detail>
          )}
          <Detail label='Screens in use'>
            <SkeletonValue loading={!screens}>
              {screens?.used ?? 0} of {(screens?.included ?? 0) + extraScreens}
            </SkeletonValue>
          </Detail>
        </dl>

        {isPro ? (
          <Features title='Included in Pro' items={PLAN_FEATURES.pro} />
        ) : (
          <>
            <Features title='Included in Free' items={PLAN_FEATURES.free} />
            <div className='space-y-4 rounded-lg border border-gold/50 bg-notice p-4'>
              <div className='space-y-1'>
                <p className='font-medium'>
                  Pro: {formatPrice(PLAN_PRICES[currency].pro, currency)} per year
                </p>
                <p className='text-sm text-muted-foreground'>
                  Extra screens are {formatPrice(PLAN_PRICES[currency].extraScreen, currency)} each
                  per year.
                </p>
              </div>
              <Features title='What Pro adds' items={PLAN_FEATURES.pro} />
              {upgrade}
            </div>
          </>
        )}

        <p className='text-xs text-muted-foreground'>
          Prices don't include sales tax, which is added where it applies.
        </p>
      </CardContent>
    </Card>
  );
}
