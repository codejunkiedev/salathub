import type { BillingPlan, MasjidBilling } from '@/types';

export type PlanCurrency = MasjidBilling['currency'];

/**
 * List prices per year, before tax. Checkout charges the Stripe price under
 * `salathub_pro_yearly`, so change both together.
 */
export const PLAN_PRICES: Record<PlanCurrency, { pro: number; extraScreen: number }> = {
  usd: { pro: 199, extraScreen: 29 },
  cad: { pro: 269, extraScreen: 39 },
  pkr: { pro: 15000, extraScreen: 2000 },
};

const CURRENCY_PREFIX: Record<PlanCurrency, string> = { usd: '$', cad: 'C$', pkr: 'PKR ' };

export const formatPrice = (amount: number, currency: PlanCurrency) =>
  CURRENCY_PREFIX[currency] +
  amount.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });

/** Must say what `plan_rules` in the database allows. On Pro, these come on top of Free. */
export const PLAN_FEATURES: Record<BillingPlan, string[]> = {
  free: [
    '1 screen with prayer times',
    'Up to 3 active announcements',
    'Built-in Ayat & Hadith slides',
    '1 standard theme',
    'Listing in the Alkhairia app, once verified',
    'Notifications for prayer time changes and announcements',
    '"Powered by SalatHub" shown on the screen',
  ],
  pro: [
    '5 screens, with more available',
    'Unlimited announcements',
    'Events, posts and YouTube videos',
    'All themes, including your own',
    'Weather on screens',
    'Ayat & Hadith designer',
    'Moderators',
    'Notifications for events and posts, and messages to followers',
    'No "Powered by SalatHub" on screens',
  ],
};

const CANADIAN_TIMEZONES = new Set([
  'America/St_Johns',
  'America/Halifax',
  'America/Glace_Bay',
  'America/Moncton',
  'America/Goose_Bay',
  'America/Blanc-Sablon',
  'America/Toronto',
  'America/Montreal',
  'America/Nipigon',
  'America/Thunder_Bay',
  'America/Iqaluit',
  'America/Pangnirtung',
  'America/Atikokan',
  'America/Winnipeg',
  'America/Rainy_River',
  'America/Resolute',
  'America/Rankin_Inlet',
  'America/Regina',
  'America/Swift_Current',
  'America/Edmonton',
  'America/Cambridge_Bay',
  'America/Yellowknife',
  'America/Inuvik',
  'America/Creston',
  'America/Dawson_Creek',
  'America/Fort_Nelson',
  'America/Whitehorse',
  'America/Dawson',
  'America/Vancouver',
]);

/** Same rule as billing_currency_for_timezone() in the database, which sets what a masjid pays in. */
export const currencyForTimezone = (timezone: string): PlanCurrency => {
  if (timezone === 'Asia/Karachi') return 'pkr';
  if (timezone.startsWith('Canada/') || CANADIAN_TIMEZONES.has(timezone)) return 'cad';
  return 'usd';
};
