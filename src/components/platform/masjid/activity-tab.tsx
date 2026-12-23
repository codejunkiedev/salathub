import { format } from 'date-fns';
import { CreditCard, FileText, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { usStateName } from '@/constants';
import type { BillingGrant, TaxExemptionCertificate, VerificationEvent } from '@/types';
import { VERIFICATION_EVENT_LABELS } from '../labels';
import { formatDateTime } from './format-date';

interface ActivityItem {
  key: string;
  icon: LucideIcon;
  title: string;
  lines: string[];
  /** Null when it isn't recorded. */
  by: string | null;
  at: string;
}

const day = (iso: string) => format(new Date(iso), 'd MMM yyyy');

const fromEvent = (event: VerificationEvent): ActivityItem => ({
  key: `event:${event.id}`,
  icon: ShieldCheck,
  title:
    VERIFICATION_EVENT_LABELS[event.action] +
    (event.grace_until ? ` until ${day(event.grace_until)}` : ''),
  lines: [
    ...(event.reason ? [`Reason: ${event.reason}`] : []),
    ...(event.note ? [`Note: ${event.note}`] : []),
  ],
  by: event.actor_email ?? 'Automatic',
  at: event.created_at,
});

const fromGrant = (grant: BillingGrant): ActivityItem => ({
  key: `grant:${grant.id}`,
  icon: CreditCard,
  title: `${grant.kind === 'pro' ? 'Free Pro' : 'Trial extended'} until ${day(grant.ends_at)}`,
  lines: [`Reason: ${grant.reason}`],
  by: grant.granted_by_email ?? 'Automatic',
  at: grant.created_at,
});

const fromCertificate = (certificate: TaxExemptionCertificate): ActivityItem[] => {
  const state = usStateName(certificate.state);
  const base = { icon: FileText, lines: [], by: null };
  const sent = {
    ...base,
    key: `certificate-sent:${certificate.id}`,
    title: `Tax-exemption certificate sent, ${state}`,
    at: certificate.created_at,
  };
  if (!certificate.decided_at || certificate.status === 'pending') return [sent];
  return [
    {
      ...base,
      key: `certificate-decided:${certificate.id}`,
      title: `Tax-exemption certificate ${certificate.status}, ${state}`,
      lines: certificate.rejection_reason ? [`Reason: ${certificate.rejection_reason}`] : [],
      at: certificate.decided_at,
    },
    sent,
  ];
};

interface ActivityTabProps {
  events: VerificationEvent[];
  grants: BillingGrant[];
  certificates: TaxExemptionCertificate[];
}

/** Every logged change to the masjid's verification, plan and tax exemption, newest first. */
export function ActivityTab({ events, grants, certificates }: ActivityTabProps) {
  const items = [
    ...events.map(fromEvent),
    ...grants.map(fromGrant),
    ...certificates.flatMap(fromCertificate),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
        <CardDescription>
          Verification, suspension, plan and tax-exemption changes, newest first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className='text-sm text-muted-foreground' data-loads>
            No changes yet.
          </p>
        ) : (
          <ol className='text-sm'>
            {items.map(({ key, icon: Icon, title, lines, by, at }) => (
              <li key={key} className='group relative flex gap-4 pb-6 last:pb-0'>
                <span
                  aria-hidden
                  className='absolute bottom-0 left-4 top-8 w-px bg-border group-last:hidden'
                />
                <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted'>
                  <Icon className='h-4 w-4 text-muted-foreground' />
                </span>
                <div className='min-w-0 space-y-0.5 pt-1.5 wrap-anywhere'>
                  <p className='font-medium'>{title}</p>
                  {lines.map(line => (
                    <p key={line} className='text-muted-foreground'>
                      {line}
                    </p>
                  ))}
                  <p className='text-xs text-muted-foreground'>
                    {by && `${by} · `}
                    {formatDateTime(at)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
