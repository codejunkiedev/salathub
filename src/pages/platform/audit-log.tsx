import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button, Card, CardContent, Skeleton } from '@/components/ui';
import { ErrorAlert, PageHeader } from '@/components/common';
import {
  AUDIT_CATEGORY_LABELS,
  auditLines,
  auditTitle,
  masjidPath,
  type MasjidTab,
} from '@/components/platform';
import { formatDateTime } from '@/components/platform/masjid';
import { AUDIT_PAGE_SIZE, getAuditLog } from '@/lib/supabase';
import { useLoaded } from '@/hooks';
import { PlatformRoutes } from '@/constants';
import type { AuditCategory, AuditEntry } from '@/types';
import { cn } from '@/utils';

const CATEGORIES = Object.keys(AUDIT_CATEGORY_LABELS) as AuditCategory[];
const FILTERS = [
  { value: null, label: 'All' },
  ...CATEGORIES.map(value => ({ value, label: AUDIT_CATEGORY_LABELS[value] })),
];

/** The masjid's tab that shows what changed. */
const TABS: Partial<Record<AuditCategory, MasjidTab>> = {
  verification: 'verification',
  billing: 'billing',
  reports: 'support',
};

const entryPath = ({ category, masjid_id, details }: AuditEntry) => {
  if (details.request_id) return PlatformRoutes.SupportRequest.replace(':id', details.request_id);
  return masjid_id && masjidPath(masjid_id, TABS[category]);
};

export default function PlatformAuditLog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = CATEGORIES.find(value => value === searchParams.get('type')) ?? null;

  return (
    <div className='space-y-6'>
      <PageHeader
        title='Audit log'
        description='What our team changed, newest first. Entries can’t be edited or deleted here.'
        showAddButton={false}
      />
      <div className='flex flex-wrap gap-1'>
        {FILTERS.map(({ value, label }) => (
          <Button
            key={label}
            size='sm'
            variant='ghost'
            aria-pressed={category === value}
            className={cn(category === value && 'bg-accent text-accent-foreground')}
            onClick={() => setSearchParams(value ? { type: value } : {}, { replace: true })}
          >
            {label}
          </Button>
        ))}
      </div>
      <AuditEntries key={category} category={category} />
    </div>
  );
}

function AuditEntries({ category }: { category: AuditCategory | null }) {
  const { data, failed } = useLoaded(
    useCallback(() => getAuditLog(category), [category]),
    0
  );
  const [older, setOlder] = useState<AuditEntry[]>([]);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  if (!data) {
    return failed ? (
      <ErrorAlert message="Couldn't load the audit log." />
    ) : (
      <Skeleton className='h-96' />
    );
  }

  const entries = [...data, ...older];

  const handleMore = async () => {
    try {
      setIsLoadingMore(true);
      const more = await getAuditLog(category, entries[entries.length - 1]);
      setOlder(current => [...current, ...more]);
      setReachedEnd(more.length < AUDIT_PAGE_SIZE);
    } catch (err) {
      console.error(err);
      toast.error("Couldn't load more");
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <Card>
      <CardContent>
        {entries.length === 0 ? (
          <p className='py-8 text-center text-sm text-muted-foreground'>Nothing recorded yet.</p>
        ) : (
          <ul className='divide-y text-sm'>
            {entries.map(entry => {
              const path = entryPath(entry);
              return (
                <li
                  key={entry.id}
                  className='flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:gap-6'
                >
                  <div className='min-w-0 flex-1 space-y-0.5 wrap-anywhere'>
                    <p>
                      <span className='font-medium'>{auditTitle(entry)}</span>
                      {entry.masjid_name && (
                        <>
                          {' · '}
                          {path ? (
                            <Link to={path} className='underline underline-offset-2'>
                              {entry.masjid_name}
                            </Link>
                          ) : (
                            entry.masjid_name
                          )}
                        </>
                      )}
                    </p>
                    {auditLines(entry).map(line => (
                      <p key={line} className='text-muted-foreground'>
                        {line}
                      </p>
                    ))}
                  </div>
                  <div className='text-xs text-muted-foreground sm:w-56 sm:text-right'>
                    <p className='wrap-anywhere'>{entry.actor_email ?? 'Not recorded'}</p>
                    <p>{formatDateTime(entry.created_at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {data.length === AUDIT_PAGE_SIZE && !reachedEnd && (
          <Button
            variant='outline'
            className='mt-4'
            loading={isLoadingMore}
            disabled={isLoadingMore}
            onClick={handleMore}
          >
            Load more
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
