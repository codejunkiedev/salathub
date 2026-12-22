/**
 * What a masjid pays, read live from Stripe for the Billing page: its own price,
 * the next (or overdue) payment and its latest invoices. Amounts are in whole
 * currency units; usd, cad and pkr all have two decimals in Stripe.
 */
import type { Stripe } from './stripe.ts';

const INVOICE_LIMIT = 12;

export interface BillingSummary {
  price: { pro: number; extraScreen: number } | null;
  /** The renewal, or the unpaid invoice after a failed payment. */
  payment: { amount: number; tax: number } | null;
  invoices: {
    id: string;
    number: string | null;
    date: string;
    amount: number;
    currency: string;
    status: string;
    url: string | null;
  }[];
}

const units = (minor: number) => minor / 100;

const taxOf = (invoice: { total: number; total_excluding_tax: number | null }) =>
  units(invoice.total - (invoice.total_excluding_tax ?? invoice.total));

/** Pro is one graduated price: a flat first tier, then an amount per extra screen. */
const priceOf = async (stripe: Stripe, subscription: Stripe.Subscription) => {
  const { currency } = subscription;
  const price = await stripe.prices.retrieve(subscription.items.data[0].price.id, {
    expand: ['tiers', `currency_options.${currency}.tiers`],
  });
  const tiers = price.currency_options?.[currency]?.tiers ?? price.tiers;
  const flat = tiers?.[0]?.flat_amount;
  const extra = tiers?.[tiers.length - 1]?.unit_amount;
  if (flat == null || extra == null) return null;
  return { pro: units(flat), extraScreen: units(extra) };
};

export const getBillingSummary = async (
  stripe: Stripe,
  billing: { status: string; stripe_customer_id: string; stripe_subscription_id: string | null }
): Promise<BillingSummary> => {
  const listInvoices = stripe.invoices.list({
    customer: billing.stripe_customer_id,
    limit: INVOICE_LIMIT,
  });

  const readSubscription = async () => {
    if (!billing.stripe_subscription_id) return { price: null, payment: null };
    const subscription = await stripe.subscriptions.retrieve(billing.stripe_subscription_id, {
      expand: ['latest_invoice'],
    });
    const readPayment = async () => {
      if (billing.status === 'active') {
        const next = await stripe.invoices.createPreview({ subscription: subscription.id });
        return { amount: units(next.amount_due), tax: taxOf(next) };
      }
      const latest = subscription.latest_invoice;
      if (billing.status === 'payment_failed' && latest && typeof latest === 'object') {
        return { amount: units(latest.amount_remaining), tax: taxOf(latest) };
      }
      return null;
    };
    const [price, payment] = await Promise.all([priceOf(stripe, subscription), readPayment()]);
    return { price, payment };
  };

  const [invoices, details] = await Promise.all([listInvoices, readSubscription()]);

  return {
    ...details,
    invoices: invoices.data
      .filter(invoice => ['paid', 'open', 'uncollectible'].includes(invoice.status ?? ''))
      .map(invoice => ({
        id: invoice.id!,
        number: invoice.number,
        date: new Date(invoice.created * 1000).toISOString(),
        amount: units(invoice.total),
        currency: invoice.currency,
        status: invoice.status!,
        url: invoice.hosted_invoice_url ?? null,
      })),
  };
};
