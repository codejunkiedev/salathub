import type { ReactNode } from 'react';

interface DetailProps {
  label: string;
  /** Not every masjid has this row, so its label is loaded too. */
  conditional?: boolean;
  children: ReactNode;
}

/** One labelled value in a card's list of details. */
export function Detail({ label, conditional, children }: DetailProps) {
  return (
    <div className='grid grid-cols-[112px_1fr] gap-3 text-sm'>
      <dt className='text-muted-foreground'>
        <span data-loads={conditional}>{label}</span>
      </dt>
      <dd className='min-w-0 break-words'>
        <span data-loads>{children || '—'}</span>
      </dd>
    </div>
  );
}
