import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import {
  buttonVariants,
  SkeletonMask,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { ErrorAlert, UnseenCount } from '@/components/common';
import {
  BillingGrantDialog,
  MASJID_TABS,
  VerificationActionDialog,
  type MasjidTab,
} from '@/components/platform';
import {
  ActivityTab,
  BillingTab,
  MasjidHeader,
  NotesCard,
  OverviewTab,
  ScreensTab,
  SupportTab,
  VerificationTab,
  useMasjidReview,
  type GrantKind,
} from '@/components/platform/masjid';
import {
  extendMasjidTrial,
  getMasjidAppStatus,
  getMasjidDocumentsWithUrls,
  getMasjidMembers,
  getMasjidNotes,
  getMasjidReports,
  getMasjidSupportRequests,
  getMasjidTaxExemptions,
  getPlatformMasjid,
  getPlatformMasjidBilling,
  getPlatformMasjidScreens,
  getSessionUser,
  getVerificationEvents,
  grantMasjidPro,
  resolveReport,
  type DocumentWithUrl,
  type ReviewAction,
} from '@/lib/supabase';
import { useLoaded, usePlatformRefresh, useTrigger } from '@/hooks';
import {
  PLACEHOLDER_APP_STATUS,
  PLACEHOLDER_BILLING,
  PLACEHOLDER_PROFILE,
  PLACEHOLDER_VERIFICATION,
  PlatformRoutes,
} from '@/constants';
import type {
  BillingGrant,
  MasjidAppStatus,
  MasjidBilling,
  MasjidProfile,
  MasjidReport,
  MasjidVerification,
  SupportRequest,
  TaxExemptionCertificate,
  VerificationEvent,
} from '@/types';

const isTab = (value: string | null): value is MasjidTab =>
  MASJID_TABS.some(tab => tab.value === value);

export default function PlatformMasjidDetail() {
  const { id = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  // The list passes its filters along, so going back to it keeps them.
  const { state } = useLocation();
  const listSearch: string = state?.listSearch ?? '';
  const requestedTab = searchParams.get('tab');
  const tab = isTab(requestedTab) ? requestedTab : 'overview';

  const [trigger, reloadPage] = useTrigger();
  const { refresh } = usePlatformRefresh();
  const reload = () => {
    reloadPage();
    refresh();
  };
  const [loadedProfile, setProfile] = useState<MasjidProfile | null>(null);
  const [loadedVerification, setVerification] = useState<MasjidVerification | null>(null);
  const [documents, setDocuments] = useState<DocumentWithUrl[]>([]);
  const [reports, setReports] = useState<MasjidReport[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ReviewAction | null>(null);
  const [loadedAppStatus, setAppStatus] = useState<MasjidAppStatus | null>(null);
  const [events, setEvents] = useState<VerificationEvent[]>([]);
  const [loadedBilling, setBilling] = useState<MasjidBilling | null>(null);
  const [grants, setGrants] = useState<BillingGrant[]>([]);
  const [certificates, setCertificates] = useState<TaxExemptionCertificate[]>([]);
  const [grantDialog, setGrantDialog] = useState<GrantKind | null>(null);
  const [isGranting, setIsGranting] = useState(false);

  const { review, isSaving } = useMasjidReview(id, () => {
    setDialog(null);
    reload();
  });

  // These load on their own, so a problem with one doesn't take down the page.
  const members = useLoaded(
    useCallback(() => getMasjidMembers(id), [id]),
    trigger
  );
  const screens = useLoaded(
    useCallback(() => getPlatformMasjidScreens(id), [id]),
    trigger
  );
  const [notesTrigger, reloadNotes] = useTrigger();
  const notes = useLoaded(
    useCallback(() => getMasjidNotes(id), [id]),
    notesTrigger
  );
  const user = useLoaded(getSessionUser, 0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [
          masjid,
          docs,
          masjidReports,
          masjidBilling,
          masjidCertificates,
          masjidEvents,
          masjidAppStatus,
          masjidSupportRequests,
        ] = await Promise.all([
          getPlatformMasjid(id),
          getMasjidDocumentsWithUrls(id),
          getMasjidReports({ masjidId: id }),
          getPlatformMasjidBilling(id),
          getMasjidTaxExemptions(id),
          getVerificationEvents(id),
          getMasjidAppStatus(id),
          getMasjidSupportRequests(id),
        ]);
        if (cancelled) return;
        setProfile(masjid?.profile ?? null);
        setVerification(masjid?.verification ?? null);
        setDocuments(docs);
        setReports(masjidReports);
        setBilling(masjidBilling.billing);
        setGrants(masjidBilling.grants);
        setCertificates(masjidCertificates);
        setEvents(masjidEvents);
        setAppStatus(masjidAppStatus);
        setSupportRequests(masjidSupportRequests);
        if (!masjid) setError('Masjid not found');
      } catch (err) {
        console.error(err);
        if (!cancelled) setError('Failed to load the masjid');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [id, trigger]);

  const handleGrant = async (value: Date | number, reason: string) => {
    try {
      setIsGranting(true);
      if (value instanceof Date) {
        await grantMasjidPro(id, value, reason);
        toast.success(`Free Pro until ${format(value, 'd MMM yyyy')}`);
      } else {
        await extendMasjidTrial(id, value, reason);
        toast.success(`Trial extended by ${value} ${value === 1 ? 'day' : 'days'}`);
      }
      setGrantDialog(null);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update the plan');
    } finally {
      setIsGranting(false);
    }
  };

  const handleResolve = async (report: MasjidReport) => {
    try {
      await resolveReport(report.id);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to resolve the report');
    }
  };

  const profile = loadedProfile ?? (isLoading ? PLACEHOLDER_PROFILE : null);
  const verification = loadedVerification ?? (isLoading ? PLACEHOLDER_VERIFICATION : null);
  const appStatus = loadedAppStatus ?? (isLoading ? PLACEHOLDER_APP_STATUS : null);
  const billing = loadedBilling ?? (isLoading ? PLACEHOLDER_BILLING : null);

  const backLink = (
    <Link
      to={PlatformRoutes.Masjids + listSearch}
      className={buttonVariants({ variant: 'ghost', size: 'sm' })}
    >
      <ArrowLeft className='h-4 w-4' />
      All masjids
    </Link>
  );

  if (!profile || !verification) {
    return (
      <div className='space-y-6'>
        {backLink}
        <ErrorAlert message={error ?? 'Masjid not found'} />
      </div>
    );
  }

  const openRequests = supportRequests.filter(request => request.status === 'open').length;
  const openReports = reports.filter(report => !report.resolved_at).length;
  const waiting: Partial<Record<MasjidTab, number>> = {
    verification: loadedVerification?.status === 'pending' ? 1 : 0,
    billing: certificates.filter(certificate => certificate.status === 'pending').length,
    support: openRequests + openReports,
  };

  return (
    <div className='space-y-6'>
      {backLink}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      <SkeletonMask loading={isLoading}>
        <MasjidHeader
          profile={profile}
          verification={verification}
          billing={billing}
          onReview={setDialog}
          onGrant={setGrantDialog}
        />
      </SkeletonMask>

      <Tabs
        value={tab}
        // Replaced, so Back leaves the masjid instead of stepping through its tabs.
        onValueChange={value =>
          setSearchParams(value === 'overview' ? {} : { tab: value }, { replace: true, state })
        }
        className='space-y-6'
      >
        <div className='overflow-x-auto'>
          <TabsList className='w-full min-w-max'>
            {MASJID_TABS.map(({ value, label }) => (
              <TabsTrigger key={value} value={value} className='gap-2'>
                {label}
                <UnseenCount count={waiting[value] ?? 0} label='waiting' />
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value='overview'>
          <SkeletonMask loading={isLoading}>
            <OverviewTab
              profile={profile}
              appStatus={appStatus}
              billing={billing}
              screens={screens.data}
              screensFailed={screens.failed}
              members={members.data}
              membersFailed={members.failed}
              openRequests={openRequests}
              openReports={openReports}
              notes={
                <NotesCard
                  masjidId={id}
                  notes={notes.data}
                  failed={notes.failed}
                  userId={user.data?.id ?? null}
                  onChange={reloadNotes}
                />
              }
            />
          </SkeletonMask>
        </TabsContent>
        <TabsContent value='verification'>
          <SkeletonMask loading={isLoading}>
            <VerificationTab
              profile={profile}
              verification={verification}
              documents={documents}
              onReview={setDialog}
            />
          </SkeletonMask>
        </TabsContent>
        <TabsContent value='billing'>
          <SkeletonMask loading={isLoading}>
            <BillingTab
              verification={verification}
              billing={billing}
              certificates={certificates}
              onGrant={setGrantDialog}
              onChange={reload}
            />
          </SkeletonMask>
        </TabsContent>
        <TabsContent value='screens'>
          <ScreensTab screens={screens.data} failed={screens.failed} />
        </TabsContent>
        <TabsContent value='support'>
          <SkeletonMask loading={isLoading}>
            <SupportTab requests={supportRequests} reports={reports} onDismiss={handleResolve} />
          </SkeletonMask>
        </TabsContent>
        <TabsContent value='activity'>
          <SkeletonMask loading={isLoading}>
            <ActivityTab events={events} grants={grants} certificates={certificates} />
          </SkeletonMask>
        </TabsContent>
      </Tabs>

      <BillingGrantDialog
        kind={grantDialog}
        isSaving={isGranting}
        onConfirm={handleGrant}
        onClose={() => setGrantDialog(null)}
      />
      {dialog && (
        <VerificationActionDialog
          action={dialog}
          isSaving={isSaving}
          onConfirm={details => review(dialog, details)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
