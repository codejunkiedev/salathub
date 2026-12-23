import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Download, Search } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui';
import { BadgeSkeleton, DataTable, ErrorAlert, PageHeader, type Column } from '@/components/common';
import {
  BillingStatusBadge,
  MasjidCell,
  MasjidCellSkeleton,
  VerificationActionDialog,
  VerificationStatusBadge,
  billingDate,
  masjidPath,
} from '@/components/platform';
import {
  getPlatformMasjids,
  getPlatformMasjidsForExport,
  PLATFORM_MASJIDS_PAGE_SIZE,
  reviewMasjid,
  type MasjidQuery,
  type MasjidSort,
  type MasjidStatusFilter,
  type PlatformMasjidExport,
  type ReviewDetails,
} from '@/lib/supabase';
import {
  useDebouncedValue,
  useIsPlatformAdmin,
  useLoaded,
  usePlatformRefresh,
  useTrigger,
} from '@/hooks';
import type { BillingStatus, PlatformMasjid } from '@/types';
import { cn, downloadCsv } from '@/utils';

const FILTERS: { value: MasjidStatusFilter | null; label: string }[] = [
  { value: null, label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'not_submitted', label: 'Not submitted' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
];

const PLANS: { value: BillingStatus; label: string }[] = [
  { value: 'none', label: 'Free' },
  { value: 'trial', label: 'Pro trial' },
  { value: 'active', label: 'Pro' },
  { value: 'cancelled', label: 'Pro, not renewing' },
  { value: 'payment_failed', label: 'Payment failed' },
  { value: 'granted', label: 'Free Pro' },
];
const ALL_PLANS = 'all';

const SORTS: { value: MasjidSort; label: string }[] = [
  { value: 'name', label: 'Name' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
];

const day = (iso: string) => format(new Date(iso), 'yyyy-MM-dd');

const inAppLabel = (masjid: PlatformMasjid) =>
  masjid.in_app ? 'Yes' : masjid.listed ? 'Listed, hidden' : 'No';

const toExportRow = (masjid: PlatformMasjidExport) => {
  const planDate = billingDate(masjid.billing);
  return [
    masjid.name,
    masjid.area,
    masjid.verification?.suspended_at ? 'suspended' : masjid.verification?.status,
    inAppLabel(masjid),
    PLANS.find(plan => plan.value === masjid.billing?.status)?.label,
    planDate && `${planDate.label} ${planDate.date}`,
    masjid.contact_email,
    masjid.contact_number,
    day(masjid.created_at),
  ];
};

const EXPORT_HEADER = [
  'Name',
  'Area',
  'Verification',
  'In the app',
  'Plan',
  'Plan date',
  'Contact email',
  'Contact number',
  'Joined',
];

// A suspended masjid is verified from its own page, so it can't be restored by accident.
const canBulkVerify = ({ verification }: PlatformMasjid) =>
  !!verification && verification.status !== 'verified' && !verification.suspended_at;

export default function PlatformMasjids() {
  const navigate = useNavigate();
  const isAdmin = useIsPlatformAdmin();
  const { search: listSearch } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [trigger, reload] = useTrigger();
  const { refresh } = usePlatformRefresh();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [isConfirming, setIsConfirming] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // The filters live in the URL, so they survive opening a masjid and can be shared.
  const search = searchParams.get('q') ?? '';
  const status = FILTERS.find(f => f.value && f.value === searchParams.get('status'))?.value;
  const plan = PLANS.find(p => p.value === searchParams.get('plan'))?.value;
  const sort = SORTS.find(s => s.value === searchParams.get('sort'))?.value ?? 'name';
  const askedPage = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1);

  const query = useMemo<MasjidQuery>(
    () => ({ search, status: status ?? undefined, plan, sort }),
    [search, status, plan, sort]
  );

  const { data, failed } = useLoaded(
    useCallback(
      async () => ({ query, askedPage, ...(await getPlatformMasjids(query, askedPage)) }),
      [query, askedPage]
    ),
    trigger
  );
  // Rows from the previous filters never show under the new ones.
  const current = data && data.query === query && data.askedPage === askedPage ? data : null;
  const visible = current?.masjids ?? [];
  const total = current?.total ?? 0;
  const page = current?.page ?? askedPage;
  const pageCount = Math.max(1, Math.ceil(total / PLATFORM_MASJIDS_PAGE_SIZE));
  const firstRow = (page - 1) * PLATFORM_MASJIDS_PAGE_SIZE + 1;

  /** Changing a filter also goes back to the first page. */
  const setParams = useCallback(
    (changes: Record<string, string | null>, replace = false) => {
      setSearchParams(
        params => {
          const next = new URLSearchParams(params);
          next.delete('page');
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  const [searchText, setSearchText] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  // The search changed some other way, such as the browser's Back button.
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    if (search !== searchText.trim()) setSearchText(search);
  }
  const typed = useDebouncedValue(searchText.trim());
  const typedRef = useRef(typed);
  useEffect(() => {
    if (typed === typedRef.current) return;
    typedRef.current = typed;
    if (typed !== search) setParams({ q: typed || null }, true);
  }, [typed, search, setParams]);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const rows = await getPlatformMasjidsForExport(query);
      downloadCsv(
        `masjids-${format(new Date(), 'yyyy-MM-dd')}.csv`,
        EXPORT_HEADER,
        rows.map(toExportRow)
      );
    } catch (err) {
      console.error(err);
      toast.error("Couldn't export the masjids");
    } finally {
      setIsExporting(false);
    }
  };

  const selectable = isAdmin ? visible.filter(canBulkVerify) : [];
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

  const selectColumn: Column<PlatformMasjid> = {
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
  };

  const columns: Column<PlatformMasjid>[] = [
    ...(isAdmin ? [selectColumn] : []),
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
      render: (_, item) => inAppLabel(item),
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
        actions={
          isAdmin && (
            <Button
              variant='outline'
              loading={isExporting}
              disabled={isExporting || !total}
              onClick={handleExport}
            >
              <Download className='h-4 w-4' />
              Export CSV
            </Button>
          )
        }
      />
      <ErrorAlert message={failed ? "Couldn't load the masjids." : null} />
      <div className='space-y-3'>
        <div className='flex flex-col gap-3 md:flex-row md:items-center'>
          <div className='relative md:w-72'>
            <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              aria-label='Search by name or area'
              placeholder='Search by name or area'
              className='pl-9'
            />
          </div>
          <div className='flex gap-3'>
            <Select
              value={plan ?? ALL_PLANS}
              onValueChange={value => setParams({ plan: value === ALL_PLANS ? null : value })}
            >
              <SelectTrigger aria-label='Plan' className='w-full md:w-44'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_PLANS}>All plans</SelectItem>
                {PLANS.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sort}
              onValueChange={value => setParams({ sort: value === 'name' ? null : value })}
            >
              <SelectTrigger aria-label='Sort by' className='w-full md:w-40'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className='flex flex-wrap gap-1'>
          {FILTERS.map(f => (
            <Button
              key={f.label}
              size='sm'
              variant='ghost'
              aria-pressed={(status ?? null) === f.value}
              className={cn((status ?? null) === f.value && 'bg-accent text-accent-foreground')}
              onClick={() => setParams({ status: f.value })}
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
            Select all unverified on this page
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
          {current && visible.length === 0 ? (
            <p className='py-8 text-center text-sm text-muted-foreground'>No masjids match.</p>
          ) : (
            <DataTable
              columns={columns}
              data={visible}
              isLoading={!current && !failed}
              keyField='id'
              onRowClick={item => navigate(masjidPath(item.id), { state: { listSearch } })}
            />
          )}
        </CardContent>
      </Card>
      {total > 0 && (
        <div className='flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground'>
          <p>
            {firstRow.toLocaleString()}–{(firstRow + visible.length - 1).toLocaleString()} of{' '}
            {total.toLocaleString()}
          </p>
          {pageCount > 1 && (
            <nav aria-label='Pages' className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={page <= 1}
                onClick={() => setParams({ page: page > 2 ? String(page - 1) : null })}
              >
                Previous
              </Button>
              <span>
                Page {page} of {pageCount}
              </span>
              <Button
                variant='outline'
                size='sm'
                disabled={page >= pageCount}
                onClick={() => setParams({ page: String(page + 1) })}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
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
