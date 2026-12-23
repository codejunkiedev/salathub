import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CircleCheck,
  CreditCard,
  Gift,
  Sparkles,
} from 'lucide-react';
import { Button, Card, CardHeader, CardTitle, SkeletonMask } from '@/components/ui';
import { PageHeader } from '@/components/common';
import { InvoicesCard, PlanDetailsCard, TaxExemptionCard } from '@/components/settings';
import { countMasjidScreens, getBillingSummary, getBillingUrl, getPlanRules } from '@/lib/supabase';
import { useMasjidBilling } from '@/hooks';
import { AppRoutes, PLACEHOLDER_BILLING, PLACEHOLDER_INVOICE } from '@/constants';
import type { BillingSummary, MasjidBilling, PlanRules } from '@/types';
import { trialDaysLeft } from '@/utils';

const POLL_INTERVAL_MS = 3000;
const POLL_ATTEMPTS = 40;

const date = (value: string | null) => (value ? format(new Date(value), 'd MMM yyyy') : '—');

const isPaid = (billing: MasjidBilling) =>
  billing.status === 'active' ||
  billing.status === 'cancelled' ||
  billing.status === 'payment_failed';

function StatusCard({ billing }: { billing: MasjidBilling }) {
  switch (billing.status) {
    case 'trial': {
      const days = trialDaysLeft(billing.trial_ends_at);
      return (
        <StatusLayout
          icon={<Sparkles className='h-6 w-6 text-notice-foreground' />}
          title='Pro trial'
        >
          <p>
            {days === 1 ? '1 day' : `${days} days`} left. The trial ends on{' '}
            {date(billing.trial_ends_at)}.
          </p>
          <p>
            Upgrade to keep Pro. Otherwise the masjid moves to the Free plan when the trial ends.
            Nothing is deleted.
          </p>
        </StatusLayout>
      );
    }
    case 'granted':
      return (
        <StatusLayout
          icon={<Gift className='h-6 w-6 text-primary' />}
          title='Pro, free from SalatHub'
        >
          <p>The masjid has Pro at no cost until {date(billing.granted_until)}.</p>
          <p>
            After that the masjid moves to the Free plan unless you upgrade. Nothing is deleted.
            Upgrading starts a paid year straight away.
          </p>
        </StatusLayout>
      );
    case 'active':
      return (
        <StatusLayout icon={<CircleCheck className='h-6 w-6 text-primary' />} title='Pro'>
          <p>Renews on {date(billing.renews_at)}.</p>
        </StatusLayout>
      );
    case 'cancelled':
      return (
        <StatusLayout
          icon={<CalendarClock className='h-6 w-6 text-notice-foreground' />}
          title='Pro, not renewing'
        >
          <p>
            Pro stays active until {date(billing.renews_at)}, then the masjid moves to the Free
            plan. To keep Pro, renew from Manage billing.
          </p>
        </StatusLayout>
      );
    case 'payment_failed':
      return (
        <StatusLayout
          icon={<AlertTriangle className='h-6 w-6 text-destructive' />}
          title='Payment failed'
          tone='danger'
        >
          <p>
            We couldn't take the renewal payment. Update the card in Manage billing by{' '}
            <strong>{date(billing.grace_ends_at)}</strong> to keep Pro.
          </p>
          <p>After that date the masjid moves to the Free plan. Nothing is deleted.</p>
        </StatusLayout>
      );
    default:
      return (
        <StatusLayout icon={<CreditCard className='h-6 w-6 text-muted-foreground' />} title='Free'>
          <p>Upgrade to Pro for more screens and every Pro feature.</p>
        </StatusLayout>
      );
  }
}

function StatusLayout({
  icon,
  title,
  tone,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  tone?: 'danger';
  children: React.ReactNode;
}) {
  return (
    <Card className={tone === 'danger' ? 'border-destructive/40 bg-destructive/5' : undefined}>
      <CardHeader>
        <div className='flex items-start gap-3'>
          {icon}
          <div className='space-y-1.5'>
            <CardTitle>{title}</CardTitle>
            <div className='text-sm text-muted-foreground space-y-1'>{children}</div>
          </div>
        </div>
      </CardHeader>
    </Card>
  );
}

export default function Billing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { billing, refresh } = useMasjidBilling();
  const [rules, setRules] = useState<PlanRules[] | null>(null);
  const [screensUsed, setScreensUsed] = useState<number | null>(null);
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [summaryFailed, setSummaryFailed] = useState(false);
  const [opening, setOpening] = useState<'checkout' | 'portal' | null>(null);
  const [awaitingPayment, setAwaitingPayment] = useState(
    () => searchParams.get('checkout') === 'success'
  );

  useEffect(() => {
    Promise.all([getPlanRules(), countMasjidScreens()])
      .then(([loadedRules, used]) => {
        setRules(loadedRules);
        setScreensUsed(used);
      })
      .catch(error => {
        console.error('Error loading billing details:', error);
        toast.error('Failed to load billing details');
      });
  }, []);

  const customerId = billing?.stripe_customer_id;
  const billingStatus = billing?.status;
  useEffect(() => {
    if (!customerId) return;
    let cancelled = false;
    getBillingSummary()
      .then(loaded => {
        if (cancelled) return;
        setSummary(loaded);
        setSummaryFailed(false);
      })
      .catch(error => {
        console.error('Error loading billing summary:', error);
        if (!cancelled) setSummaryFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [customerId, billingStatus]);

  // Back from Stripe checkout: the webhook updates the plan within seconds.
  useEffect(() => {
    if (!awaitingPayment) return;
    setSearchParams({}, { replace: true });

    let attempts = 0;
    let cancelled = false;
    const poll = async () => {
      const latest = await refresh();
      if (cancelled) return;
      if (latest && isPaid(latest)) {
        setAwaitingPayment(false);
        toast.success('Payment received. The masjid is on Pro.');
        return;
      }
      attempts += 1;
      if (attempts >= POLL_ATTEMPTS) {
        setAwaitingPayment(false);
        toast.info('Your payment is still being confirmed. Check back in a few minutes.');
        return;
      }
      timer = setTimeout(poll, POLL_INTERVAL_MS);
    };
    let timer = setTimeout(poll, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [awaitingPayment, refresh, setSearchParams]);

  const open = async (action: 'checkout' | 'portal') => {
    try {
      setOpening(action);
      window.location.assign(await getBillingUrl(action));
    } catch (error) {
      console.error(`Error opening ${action}:`, error);
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
      setOpening(null);
    }
  };

  const shown = billing ?? PLACEHOLDER_BILLING;
  const planRules = rules?.find(r => r.plan === shown.plan);
  const screens =
    planRules && screensUsed !== null
      ? { included: planRules.included_screens, used: screensUsed }
      : null;
  const canUpgrade =
    shown.status === 'none' || shown.status === 'trial' || shown.status === 'granted';
  const canManage = !!shown.stripe_customer_id;
  const isFree = shown.plan === 'free';

  const upgradeButton = (
    <Button onClick={() => open('checkout')} disabled={opening !== null}>
      {opening === 'checkout' ? 'Opening checkout…' : 'Upgrade to Pro'}
    </Button>
  );

  return (
    <div className='container mx-auto pb-2 md:pb-8 space-y-6'>
      <div className='flex items-center gap-4'>
        <Link to={AppRoutes.Settings}>
          <Button variant='ghost' size='sm'>
            <ArrowLeft className='h-4 w-4 mr-2' />
            Back to Settings
          </Button>
        </Link>
      </div>
      <PageHeader title='Billing' description="The masjid's SalatHub plan and payments." />

      <SkeletonMask loading={!billing} className='space-y-6'>
        {awaitingPayment ? (
          <StatusLayout
            icon={<CalendarClock className='h-6 w-6 text-muted-foreground animate-pulse' />}
            title='Confirming your payment…'
          >
            <p>This usually takes a few seconds.</p>
          </StatusLayout>
        ) : (
          <div data-loads='all'>
            <StatusCard billing={shown} />
          </div>
        )}

        <PlanDetailsCard
          billing={shown}
          screens={screens}
          summary={summary}
          summaryFailed={summaryFailed}
          upgrade={canUpgrade && upgradeButton}
        />

        {((canUpgrade && !isFree) || canManage) && (
          <div className='flex flex-col gap-3 sm:flex-row' data-loads='all'>
            {canUpgrade && !isFree && upgradeButton}
            {canManage && (
              <Button
                variant={canUpgrade ? 'outline' : 'default'}
                onClick={() => open('portal')}
                disabled={opening !== null}
              >
                {opening === 'portal' ? 'Opening…' : 'Manage billing'}
              </Button>
            )}
          </div>
        )}

        {canManage && (
          <p className='text-xs text-muted-foreground' data-loads>
            Manage billing opens Stripe, where you can update the card, download invoices, change
            the number of screens or cancel.
          </p>
        )}

        {canManage && !summaryFailed && (
          <SkeletonMask loading={!summary} data-loads='all'>
            <InvoicesCard invoices={summary?.invoices ?? [PLACEHOLDER_INVOICE]} />
          </SkeletonMask>
        )}

        {shown.currency === 'usd' && (
          <div data-loads='all'>
            <TaxExemptionCard />
          </div>
        )}
      </SkeletonMask>
    </div>
  );
}
