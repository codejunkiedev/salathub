import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Search } from 'lucide-react';
import { Button, Card, CardContent, Checkbox, Input } from '@/components/ui';
import { BadgeSkeleton, DataTable, ErrorAlert, PageHeader, type Column } from '@/components/common';
import {
  BillingStatusBadge,
  MasjidCell,
  MasjidCellSkeleton,
  VerificationActionDialog,
  VerificationStatusBadge,
  billingDate,
} from '@/components/platform';
import { getPlatformMasjids, reviewMasjid, type ReviewDetails } from '@/lib/supabase';
import { usePlatformRefresh, useTrigger } from '@/hooks';
import { PlatformRoutes } from '@/constants';
import type { PlatformMasjid } from '@/types';
import { cn } from '@/utils';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'not_submitted', label: 'Not submitted' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'suspended', label: 'Suspended' },
] as const;

type FilterKey = (typeof FILTERS)[number]['key'];

const matchesFilter = (masjid: PlatformMasjid, filter: FilterKey) => {
  const v = masjid.verification;
  if (filter === 'all') return true;
  if (filter === 'suspended') return !!v?.suspended_at;
  return !v?.suspended_at && v?.status === filter;
};

// A suspended masjid is verified from its own page, so it can't be restored by accident.
const canBulkVerify = ({ verification }: PlatformMasjid) =>
  !!verification && verification.status !== 'verified' && !verification.suspended_at;

export default function PlatformMasjids() {
  const navigate = useNavigate();
  const [masjids, setMasjids] = useState<PlatformMasjid[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [trigger, reload] = useTrigger();
  const { refresh } = usePlatformRefresh();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [isConfirming, setIsConfirming] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    getPlatformMasjids()
      .then(setMasjids)
      .catch(err => {
        console.error(err);
        setError('Failed to load masjids');
        setMasjids([]);
      });
  }, [trigger]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (masjids ?? []).filter(
      m =>
        matchesFilter(m, filter) &&
        (!term || m.name.toLowerCase().includes(term) || m.area?.toLowerCase().includes(term))
    );
  }, [masjids, filter, search]);

  const selectable = visible.filter(canBulkVerify);
  const selected = selectable.filter(m => selectedIds.has(m.id));
  const allSelected = selectable.length > 0 && selected.length === selectable.length;

  const toggle = (id: string, checked: boolean) =>
    setSelectedIds(current => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  const verifySelected = async (details: ReviewDetails) => {
    setIsVerifying(true);
    const failed: PlatformMasjid[] = [];
    let notEmailed = 0;
    for (const masjid of selected) {
      try {
        const { emailed } = await reviewMasjid('verify', masjid.id, details);
        if (!emailed) notEmailed += 1;
      } catch (err) {
        console.error(err);
        failed.push(masjid);
      }
    }

    const verified = selected.length - failed.length;
    if (verified > 0) {
      const done = `${verified} ${verified === 1 ? 'masjid' : 'masjids'} verified`;
      if (notEmailed > 0) toast.warning(`${done}, but ${notEmailed} couldn't be emailed.`);
      else toast.success(`${done}. Their admins were emailed.`);
    }
    if (failed.length > 0) {
      toast.error(`Couldn't verify ${failed.map(m => m.name).join(', ')}`);
    }

    setSelectedIds(new Set(failed.map(m => m.id)));
    setIsVerifying(false);
    setIsConfirming(false);
    reload();
    refresh();
  };

  const columns: Column<PlatformMasjid>[] = [
    {
      key: 'select',
      name: '',
      width: 'w-[40px]',
      skeleton: null,
      card: 'meta',
      render: (_, item) =>
        canBulkVerify(item) && (
          <div className='flex' onClick={e => e.stopPropagation()}>
            <Checkbox
              aria-label={`Select ${item.name}`}
              checked={selectedIds.has(item.id)}
              onCheckedChange={checked => toggle(item.id, checked === true)}
            />
          </div>
        ),
    },
    {
      key: 'name',
      name: 'Masjid',
      width: 'w-auto',
      card: 'title',
      skeleton: <MasjidCellSkeleton />,
      render: (_, item) => <MasjidCell masjid={item} />,
    },
    {
      key: 'status',
      name: 'Verification',
      width: 'w-[14%]',
      skeleton: <BadgeSkeleton>Verified</BadgeSkeleton>,
      render: (_, item) => <VerificationStatusBadge verification={item.verification} />,
    },
    {
      key: 'in_app',
      name: 'In the app',
      width: 'w-[13%]',
      render: (_, item) => (item.in_app ? 'Yes' : item.listed ? 'Listed, hidden' : 'No'),
    },
    {
      key: 'billing',
      name: 'Plan',
      width: 'w-[16%]',
      skeleton: <BadgeSkeleton>Pro trial</BadgeSkeleton>,
      render: (_, item) => <BillingStatusBadge billing={item.billing} />,
    },
    {
      key: 'plan_date',
      name: 'Plan date',
      width: 'w-[16%]',
      render: (_, item) => {
        const when = billingDate(item.billing);
        return when ? (
          <span>
            <span className='text-muted-foreground'>{when.label}</span> {when.date}
          </span>
        ) : (
          '—'
        );
      },
    },
    {
      key: 'created_at',
      name: 'Joined',
      width: 'w-[13%]',
      render: value => format(new Date(value as string), 'd MMM yyyy'),
    },
  ];

  return (
    <div className='space-y-6'>
      <PageHeader
        title='Masjids'
        description='Every masjid on SalatHub with its verification, app status and plan'
        showAddButton={false}
      />
      <ErrorAlert message={error} onClose={() => setError(null)} />
      <div className='flex flex-col gap-3 md:flex-row md:items-center'>
        <div className='relative md:w-72'>
          <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder='Search by name or area'
            className='pl-9'
          />
        </div>
        <div className='flex flex-wrap gap-1'>
          {FILTERS.map(f => (
            <Button
              key={f.key}
              size='sm'
              variant='ghost'
              className={cn(filter === f.key && 'bg-accent text-accent-foreground')}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>
      {selectable.length > 0 && (
        <div className='flex min-h-9 flex-wrap items-center gap-3 text-sm'>
          <label className='flex items-center gap-2'>
            <Checkbox
              checked={allSelected ? true : selected.length > 0 ? 'indeterminate' : false}
              onCheckedChange={checked =>
                setSelectedIds(new Set(checked === true ? selectable.map(m => m.id) : []))
              }
            />
            Select all unverified
          </label>
          {selected.length > 0 && (
            <Button size='sm' onClick={() => setIsConfirming(true)}>
              Verify {selected.length} selected
            </Button>
          )}
        </div>
      )}
      <Card>
        <CardContent>
          {masjids !== null && visible.length === 0 ? (
            <p className='py-8 text-center text-sm text-muted-foreground'>No masjids match.</p>
          ) : (
            <DataTable
              columns={columns}
              data={visible}
              isLoading={masjids === null}
              keyField='id'
              onRowClick={item => navigate(PlatformRoutes.Masjid.replace(':id', item.id))}
            />
          )}
        </CardContent>
      </Card>
      {isConfirming && (
        <VerificationActionDialog
          action='verify'
          title={`Verify ${selected.length} ${selected.length === 1 ? 'masjid' : 'masjids'}`}
          isSaving={isVerifying}
          onConfirm={verifySelected}
          onClose={() => setIsConfirming(false)}
        >
          <ul className='max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-sm'>
            {selected.map(m => (
              <li key={m.id}>{m.name}</li>
            ))}
          </ul>
        </VerificationActionDialog>
      )}
    </div>
  );
}
