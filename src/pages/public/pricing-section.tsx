import { useState } from 'react';
import { Link } from 'react-router';
import { Check, ChevronDown } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  currencyForTimezone,
  formatPrice,
  PLAN_FEATURES,
  PLAN_PRICES,
  type PlanCurrency,
} from '@/constants/plans';
import { AppRoutes, AuthRoutes, PublicRoutes } from '@/constants/routes';
import { cn } from '@/utils/general';

const CURRENCIES: PlanCurrency[] = ['usd', 'cad', 'pkr'];

const QUESTIONS = [
  {
    question: 'How do we pay?',
    answer:
      'By card, once a year, from the Billing page of your console. Stripe handles the payment, and we never see your card details. You pay in the currency of the country your masjid is in, and sales tax is added where it applies.',
  },
  {
    question: 'Can we add more screens later?',
    answer:
      'Yes. Pro includes 5 screens, and you can add more from Billing at any time. You only pay for the rest of your current year.',
  },
  {
    question: 'Can we cancel?',
    answer:
      'Yes, at any time from Billing. Pro stays on until the end of the year you paid for. You can also ask for a full refund within 14 days of any charge.',
  },
  {
    question: 'What happens when Pro ends?',
    answer:
      'Your masjid moves to the Free plan and nothing is deleted. Extra screens are paused and Pro content is hidden until you upgrade again.',
  },
];

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className='space-y-2.5 text-sm'>
      {items.map(item => (
        <li key={item} className='flex items-start gap-2'>
          <Check size={16} className='mt-0.5 shrink-0 text-primary' />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function PricingSection({ signedIn }: { signedIn: boolean }) {
  const [currency, setCurrency] = useState<PlanCurrency>(() =>
    currencyForTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  );
  const price = PLAN_PRICES[currency];

  return (
    <section id='pricing' className='mx-auto max-w-6xl scroll-mt-16 px-4 py-16 sm:px-6 lg:py-20'>
      <div className='mx-auto max-w-2xl space-y-3 text-center'>
        <h2 className='text-3xl font-bold tracking-tight'>Simple yearly pricing</h2>
        <p className='text-muted-foreground'>
          One price for the whole masjid. New masjids get Pro free for 30 days, with no card needed.
        </p>
        <div
          role='group'
          aria-label='Currency'
          className='inline-flex rounded-full border bg-muted p-1'
        >
          {CURRENCIES.map(option => (
            <button
              key={option}
              type='button'
              aria-pressed={option === currency}
              onClick={() => setCurrency(option)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
                option === currency && 'bg-card text-foreground shadow-sm'
              )}
            >
              {option.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className='mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2'>
        <div className='flex flex-col gap-6 rounded-xl border bg-card p-6 sm:p-8'>
          <div>
            <h3 className='text-lg font-semibold'>Free</h3>
            <p className='mt-2 text-4xl font-bold tracking-tight'>{formatPrice(0, currency)}</p>
            <p className='mt-1 text-sm text-muted-foreground'>For a masjid with one screen</p>
          </div>
          <FeatureList items={PLAN_FEATURES.free} />
          <Link
            to={signedIn ? AppRoutes.Home : `${AuthRoutes.Register}?plan=free`}
            className={buttonVariants({ size: 'lg', variant: 'outline', className: 'mt-auto' })}
          >
            {signedIn ? 'Open console' : 'Get started'}
          </Link>
        </div>

        <div className='flex flex-col gap-6 rounded-xl border-2 border-primary bg-card p-6 sm:p-8'>
          <div>
            <h3 className='text-lg font-semibold'>Pro</h3>
            <p className='mt-2 text-4xl font-bold tracking-tight'>
              {formatPrice(price.pro, currency)}
              <span className='text-base font-normal tracking-normal text-muted-foreground'>
                {' '}
                per year
              </span>
            </p>
            <p className='mt-1 text-sm text-muted-foreground'>
              5 screens included. Extra screens are {formatPrice(price.extraScreen, currency)} each
              per year.
            </p>
          </div>
          <div className='space-y-3'>
            <p className='text-sm font-medium'>What Pro adds to Free:</p>
            <FeatureList items={PLAN_FEATURES.pro} />
          </div>
          <Link
            to={signedIn ? AppRoutes.SettingsBilling : `${AuthRoutes.Register}?plan=pro`}
            className={buttonVariants({ size: 'lg', className: 'mt-auto' })}
          >
            Get Pro
          </Link>
        </div>
      </div>

      <p className='mx-auto mt-6 max-w-2xl text-center text-sm text-muted-foreground'>
        Prices don’t include sales tax. Masjids that joined SalatHub before Pro launched in November
        2026 have it free until 31 March 2027.
      </p>

      <div className='mx-auto mt-14 max-w-2xl'>
        <h3 className='text-center text-xl font-semibold'>Questions about pricing</h3>
        <div className='mt-4 divide-y border-y'>
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question} className='group'>
              <summary className='flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden'>
                {question}
                <ChevronDown
                  size={18}
                  className='shrink-0 text-muted-foreground transition-transform group-open:rotate-180'
                />
              </summary>
              <p className='pb-4 text-sm text-muted-foreground'>{answer}</p>
            </details>
          ))}
        </div>
        <p className='mt-4 text-center text-sm text-muted-foreground'>
          See the{' '}
          <Link to={PublicRoutes.RefundPolicy} className='underline underline-offset-4'>
            Refund Policy
          </Link>{' '}
          and{' '}
          <Link to={PublicRoutes.TermsConditions} className='underline underline-offset-4'>
            Terms &amp; Conditions
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
