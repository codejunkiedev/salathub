import { format } from 'date-fns';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { formatPrice } from '@/constants';
import type { BillingInvoice } from '@/types';

const STATUS_LABELS: Record<BillingInvoice['status'], string> = {
  paid: 'Paid',
  open: 'Not paid',
  uncollectible: 'Not paid',
};

export function InvoicesCard({ invoices }: { invoices: BillingInvoice[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Payments and invoices</CardTitle>
        <CardDescription>The latest invoices. Older ones are in Manage billing.</CardDescription>
      </CardHeader>
      <CardContent>
        {invoices.length === 0 ? (
          <p className='text-sm text-muted-foreground'>No invoices yet.</p>
        ) : (
          <ul className='divide-y text-sm' data-loads='all'>
            {invoices.map(invoice => (
              <li key={invoice.id} className='flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5'>
                <span className='min-w-28'>{format(new Date(invoice.date), 'd MMM yyyy')}</span>
                <span className='font-medium'>{formatPrice(invoice.amount, invoice.currency)}</span>
                <span className='text-muted-foreground'>{STATUS_LABELS[invoice.status]}</span>
                {invoice.url && (
                  <a
                    href={invoice.url}
                    target='_blank'
                    rel='noopener noreferrer'
                    aria-label={`Open invoice ${invoice.number ?? ''}`}
                    className='ml-auto inline-flex items-center gap-1 underline underline-offset-2'
                  >
                    Open invoice
                    <ExternalLink className='h-3 w-3' />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
