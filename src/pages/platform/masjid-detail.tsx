import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  type LucideIcon,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
  SkeletonMask,
} from '@/components/ui';
import {
  ErrorAlert,
  MasjidAppStatusCard,
  PageHeader,
  SupportStatusBadge,
} from '@/components/common';
import {
  BillingGrantDialog,
  BillingStatusBadge,
  billingDate,
  DOCUMENT_KIND_LABELS,
  REPORT_REASON_LABELS,
  REPORT_RESOLUTION_LABELS,
  REPORT_TARGET_LABELS,
  TaxExemptionReview,
  VerificationActionDialog,
  VerificationHistory,
  VerificationStatusBadge,
} from '@/components/platform';
import {
  extendMasjidTrial,
  getMasjidAppStatus,
  getMasjidMembers,
  getMasjidTaxExemptions,
  getPlatformMasjidBilling,
  grantMasjidPro,
  getMasjidDocuments,
  getMasjidReports,
  getMasjidSupportRequests,
  getPlatformMasjid,
  getVerificationDocumentUrl,
  getVerificationEvents,
  resolveReport,
  reviewMasjid,
  type MasjidMemberContact,
  type ReviewAction,
  type ReviewDetails,
} from '@/lib/supabase';
import type { AppStatusFix } from '@/lib/app-status';
import { usePlatformRefresh, useTrigger } from '@/hooks';
import {
  PLACEHOLDER_APP_STATUS,
  PLACEHOLDER_BILLING,
  PLACEHOLDER_PROFILE,
  PLACEHOLDER_VERIFICATION,
  PlatformRoutes,
  SUPPORT_TOPIC_LABELS,
} from '@/constants';
import type {
  BillingGrant,
  MasjidAppStatus,
  MasjidBilling,
  TaxExemptionCertificate,
  MasjidProfile,
  MasjidReport,
  MasjidVerification,
  SupportRequest,
  VerificationDocument,
  VerificationDocumentKind,
  VerificationEvent,
} from '@/types';

const PREVIEW_SECONDS = 10 * 60;

type DocumentWithUrl = VerificationDocument & { url: string | null };

const formatDate = (value: string | null) =>
  value ? format(new Date(value), 'd MMM yyyy, h:mm a') : '—';

function Detail({
  label,
  conditional,
  children,
}: {
  label: string;
  /** Not every masjid has this row, so its label is loaded too. */
  conditional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className='grid grid-cols-[96px_1fr] gap-3 text-sm'>
      <dt className='text-muted-foreground'>
        <span data-loads={conditional}>{label}</span>
      </dt>
      <dd className='min-w-0 break-words'>
        <span data-loads>{children || '—'}</span>
      </dd>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  href,
  external,
  children,
}: {
  icon: LucideIcon;
  href?: string;
  external?: boolean;
  children: React.ReactNode;
}) {
  const content = href ? (
    <a
      href={href}
      {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
      className='truncate hover:underline underline-offset-2'
      title={typeof children === 'string' ? children : undefined}
    >
      <span data-loads>{children}</span>
    </a>
  ) : (
    <span className='truncate' data-loads>
      {children}
    </span>
  );

  return (
    <li className='flex items-center gap-3 text-sm min-w-0'>
      <Icon className='h-4 w-4 shrink-0 text-muted-foreground' />
      {content}
    </li>
  );
}

const withProtocol = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);
const withoutProtocol = (url: string) => url.replace(/^https?:\/\//i, '').replace(/\/$/, '');

function DocumentTile({ document }: { document: DocumentWithUrl }) {
  const isImage = document.content_type.startsWith('image/');

  return (
    <a
      href={document.url ?? undefined}
      target='_blank'
      rel='noopener noreferrer'
      className='block rounded-md border overflow-hidden hover:border-foreground/40 transition-colors'
    >
      {isImage && document.url ? (
        <img src={document.url} alt={document.file_name} className='h-40 w-full object-cover' />
      ) : (
        <div className='h-40 flex items-center justify-center bg-muted'>
          <FileText className='h-10 w-10 text-muted-foreground' />
        </div>
      )}
      <div className='flex items-center gap-2 px-3 py-2 text-xs'>
        <span className='truncate flex-1'>{document.file_name}</span>
        <ExternalLink className='h-3 w-3 shrink-0 text-muted-foreground' />
      </div>
    </a>
  );
}

const FIX_ANCHORS: Partial<Record<AppStatusFix, { href: string; label: string }>> = {
  verification: { href: '#verification', label: 'Change verification' },
  suspension: { href: '#app-presence', label: 'Lift the suspension' },
};

const renderFix = (fix: AppStatusFix) => {
  const anchor = FIX_ANCHORS[fix];
  return anchor ? (
    <a href={anchor.href} className='underline underline-offset-2'>
      {anchor.label}
    </a>
  ) : (
    <span className='text-muted-foreground'>
      A masjid admin sets this in{' '}
      {fix === 'listing' ? 'Settings → Alkhairia App' : 'Settings → Profile'}.
    </span>
  );
};

export default function PlatformMasjidDetail() {
  const { id = '' } = useParams();
  const [trigger, reloadPage] = useTrigger();
  const { refresh } = usePlatformRefresh();
  const reload = () => {
    reloadPage();
    refresh();
  };
  const [loadedProfile, setProfile] = useState<MasjidProfile | null>(null);
  const [loadedVerification, setVerification] = useState<MasjidVerification | null>(null);
  const [documents, setDocuments] = useState<DocumentWithUrl[]>([]);
  const [members, setMembers] = useState<MasjidMemberContact[] | null>(null);
  const [reports, setReports] = useState<MasjidReport[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ReviewAction | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [loadedAppStatus, setAppStatus] = useState<MasjidAppStatus | null>(null);
  const [events, setEvents] = useState<VerificationEvent[]>([]);
  const [loadedBilling, setBilling] = useState<MasjidBilling | null>(null);
  const [grants, setGrants] = useState<BillingGrant[]>([]);
  const [certificates, setCertificates] = useState<TaxExemptionCertificate[]>([]);
  const [grantDialog, setGrantDialog] = useState<'pro' | 'trial_extension' | null>(null);
  const [isGranting, setIsGranting] = useState(false);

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
          getMasjidDocuments(id),
          getMasjidReports({ masjidId: id }),
          getPlatformMasjidBilling(id),
          getMasjidTaxExemptions(id),
          getVerificationEvents(id),
          getMasjidAppStatus(id),
          getMasjidSupportRequests(id),
        ]);
        const withUrls = await Promise.all(
          docs.map(async doc => ({
            ...doc,
            url: await getVerificationDocumentUrl(doc, PREVIEW_SECONDS).catch(() => null),
          }))
        );
        if (cancelled) return;
        setProfile(masjid?.profile ?? null);
        setVerification(masjid?.verification ?? null);
        setDocuments(withUrls);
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
    getMasjidMembers(id)
      .then(contacts => {
        if (!cancelled) setMembers(contacts);
      })
      .catch(err => {
        console.error(err);
        if (!cancelled) setMembers([]);
      });

    return () => {
      cancelled = true;
    };
  }, [id, trigger]);

  const act = async (action: ReviewAction, details: ReviewDetails) => {
    try {
      setIsSaving(true);
      const { emailed } = await reviewMasjid(action, id, details);
      const done = {
        verify: 'Masjid verified',
        reject: 'Verification rejected',
        remove: 'Verification removed',
        grace: 'Grace period set',
        suspend: 'Masjid suspended from the app',
        restore: 'Suspension lifted',
      }[action];
      if (action === 'verify' || action === 'reject') {
        if (emailed) toast.success(`${done}. The masjid's admins were emailed.`);
        else toast.warning(`${done}, but the email to the masjid's admins couldn't be sent.`);
      } else {
        toast.success(done);
      }
      setDialog(null);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setIsSaving(false);
    }
  };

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
    <div>
      <Link to={PlatformRoutes.Masjids}>
        <Button variant='ghost' size='sm'>
          <ArrowLeft className='h-4 w-4 mr-2' />
          All masjids
        </Button>
      </Link>
    </div>
  );

  if (!profile || !verification) {
    return (
      <div className='space-y-6'>
        {backLink}
        <ErrorAlert message={error ?? 'Masjid not found'} />
      </div>
    );
  }

  const isSuspended = !!verification.suspended_at;
  const canVerify = verification.status !== 'verified' || isSuspended;
  const canRemove = verification.status !== 'not_submitted' || !!verification.grace_until;
  const kinds = Object.keys(DOCUMENT_KIND_LABELS) as VerificationDocumentKind[];
  const mapUrl =
    profile.latitude && profile.longitude
      ? `https://www.google.com/maps?q=${profile.latitude},${profile.longitude}`
      : null;

  return (
    <div className='space-y-6'>
      {backLink}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      <SkeletonMask loading={isLoading} className='space-y-6'>
        <PageHeader
          title={<span data-loads>{profile.name}</span>}
          description='Check its documents, set its verification and manage its place in the app.'
          showAddButton={false}
          actions={<VerificationStatusBadge verification={verification} />}
        />

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]'>
          <div className='space-y-6'>
            {appStatus && <MasjidAppStatusCard status={appStatus} renderFix={renderFix} />}

            <Card>
              <CardHeader>
                <CardTitle>Documents</CardTitle>
                <CardDescription>
                  Check the documents name this masjid and one of the admins listed alongside.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-6'>
                {kinds.map(kind => {
                  const ofKind = documents.filter(d => d.kind === kind);
                  return (
                    <div key={kind} className='space-y-2'>
                      <h3 className='text-sm font-medium'>{DOCUMENT_KIND_LABELS[kind]}</h3>
                      {ofKind.length === 0 ? (
                        <p className='text-sm text-muted-foreground' data-loads>
                          None uploaded.
                        </p>
                      ) : (
                        <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
                          {ofKind.map(doc => (
                            <DocumentTile key={doc.id} document={doc} />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Support requests</CardTitle>
              </CardHeader>
              <CardContent>
                {supportRequests.length === 0 ? (
                  <p className='text-sm text-muted-foreground' data-loads>
                    No support requests.
                  </p>
                ) : (
                  <ul className='divide-y'>
                    {supportRequests.map(request => (
                      <li key={request.id}>
                        <Link
                          to={PlatformRoutes.SupportRequest.replace(':id', request.id)}
                          className='group flex items-center gap-3 py-3 text-sm'
                        >
                          <div className='min-w-0 flex-1 space-y-0.5'>
                            <p className='truncate font-medium group-hover:underline underline-offset-2'>
                              {request.message}
                            </p>
                            <p className='text-muted-foreground'>
                              {SUPPORT_TOPIC_LABELS[request.topic]} ·{' '}
                              {formatDate(request.last_message_at)}
                            </p>
                          </div>
                          <SupportStatusBadge status={request.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Reports</CardTitle>
              </CardHeader>
              <CardContent>
                {reports.length === 0 ? (
                  <p className='text-sm text-muted-foreground' data-loads>
                    No reports.
                  </p>
                ) : (
                  <ul className='divide-y'>
                    {reports.map(report => (
                      <li key={report.id} className='flex items-start gap-3 py-3 text-sm'>
                        <div className='flex-1 space-y-0.5'>
                          <p>
                            <span className='font-medium'>
                              {REPORT_REASON_LABELS[report.reason]}
                            </span>{' '}
                            <span className='text-muted-foreground'>
                              · {REPORT_TARGET_LABELS[report.target_kind]} ·{' '}
                              {formatDate(report.created_at)}
                            </span>
                          </p>
                          {report.details && (
                            <p className='text-muted-foreground'>{report.details}</p>
                          )}
                        </div>
                        {report.resolved_at ? (
                          <span className='text-xs text-muted-foreground'>
                            {report.resolution
                              ? REPORT_RESOLUTION_LABELS[report.resolution]
                              : 'Resolved'}
                          </span>
                        ) : (
                          <Button size='sm' variant='outline' onClick={() => handleResolve(report)}>
                            Dismiss
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className='space-y-6'>
            <Card id='verification' className='scroll-mt-20'>
              <CardHeader>
                <CardTitle>Verification</CardTitle>
                <CardDescription>
                  Can be changed at any time, with or without documents.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <dl className='space-y-2'>
                  <Detail label='Submitted'>{formatDate(verification.submitted_at)}</Detail>
                  <Detail label='Decided'>{formatDate(verification.decided_at)}</Detail>
                  {verification.rejection_reason && (
                    <Detail label='Reason'>{verification.rejection_reason}</Detail>
                  )}
                  {verification.grace_until && (
                    <Detail label='Grace ends'>{formatDate(verification.grace_until)}</Detail>
                  )}
                </dl>
                <div className='flex flex-wrap gap-2'>
                  {canVerify && <Button onClick={() => setDialog('verify')}>Verify</Button>}
                  <Button variant='outline' onClick={() => setDialog('reject')}>
                    Reject
                  </Button>
                  <Button variant='outline' data-loads onClick={() => setDialog('grace')}>
                    {verification.grace_until ? 'Change grace period' : 'Give grace period'}
                  </Button>
                  {canRemove && (
                    <Button variant='outline' data-loads onClick={() => setDialog('remove')}>
                      Remove verification
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card id='app-presence' className='scroll-mt-20'>
              <CardHeader>
                <CardTitle>App presence</CardTitle>
                <CardDescription>
                  Suspending removes the masjid from the directory, feed and notifications. Its
                  screens keep working and nothing is deleted.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <dl className='space-y-2'>
                  <Detail label='Listed'>{profile.listed ? 'Yes' : 'No'}</Detail>
                  <Detail label='In the app'>{profile.in_app ? 'Yes' : 'No'}</Detail>
                  {isSuspended && (
                    <>
                      <Detail label='Suspended'>{formatDate(verification.suspended_at)}</Detail>
                      <Detail label='Reason'>{verification.suspension_reason}</Detail>
                    </>
                  )}
                </dl>
                {isSuspended ? (
                  <Button variant='outline' onClick={() => setDialog('restore')}>
                    Restore
                  </Button>
                ) : (
                  <Button variant='destructive' data-loads onClick={() => setDialog('suspend')}>
                    Suspend
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>History</CardTitle>
                <CardDescription>Every verification and suspension change.</CardDescription>
              </CardHeader>
              <CardContent>
                <VerificationHistory events={events} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Billing</CardTitle>
                <CardDescription>
                  Free Pro and trial extensions take effect straight away and are logged below.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                {billing ? (
                  <>
                    <dl className='space-y-2'>
                      <Detail label='Plan'>
                        <BillingStatusBadge billing={billing} />
                      </Detail>
                      {billingDate(billing) && (
                        <Detail conditional label={billingDate(billing)!.label}>
                          {billingDate(billing)!.date}
                        </Detail>
                      )}
                      {billing.plan === 'pro' && billing.extra_screens > 0 && (
                        <Detail label='Extra screens'>{billing.extra_screens}</Detail>
                      )}
                      <Detail label='Currency'>{billing.currency.toUpperCase()}</Detail>
                    </dl>
                    <div className='flex flex-wrap gap-2'>
                      {!['active', 'cancelled', 'payment_failed'].includes(billing.status) && (
                        <Button variant='outline' onClick={() => setGrantDialog('pro')}>
                          Give free Pro
                        </Button>
                      )}
                      {(billing.status === 'trial' || billing.status === 'none') && (
                        <Button variant='outline' onClick={() => setGrantDialog('trial_extension')}>
                          Extend trial
                        </Button>
                      )}
                    </div>
                    {['active', 'cancelled', 'payment_failed'].includes(billing.status) && (
                      <p className='text-sm text-muted-foreground' data-loads>
                        The masjid pays for Pro, so change its subscription in Stripe.
                      </p>
                    )}
                    {grants.length > 0 && (
                      <ul className='space-y-3 border-t pt-4 text-sm'>
                        {grants.map(grant => (
                          <li key={grant.id} className='space-y-0.5'>
                            <p className='font-medium'>
                              {grant.kind === 'pro' ? 'Free Pro' : 'Trial'} until{' '}
                              {format(new Date(grant.ends_at), 'd MMM yyyy')}
                            </p>
                            <p className='text-muted-foreground'>{grant.reason}</p>
                            <p className='text-xs text-muted-foreground'>
                              {grant.granted_by_email ?? 'Automatic'} ·{' '}
                              {format(new Date(grant.created_at), 'd MMM yyyy, h:mm a')}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className='text-sm text-muted-foreground'>No billing record.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tax exemption</CardTitle>
                <CardDescription>
                  Nonprofit sales tax certificates. Approving one makes the masjid's Stripe customer
                  tax exempt while its billing address is in that state.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TaxExemptionReview certificates={certificates} onChange={reload} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Masjid</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className='space-y-3'>
                  <InfoRow icon={MapPin} href={mapUrl ?? undefined} external>
                    {profile.area || (mapUrl ? 'Open map' : 'No location')}
                  </InfoRow>
                  {profile.contact_number && (
                    <InfoRow icon={Phone} href={`tel:${profile.contact_number}`}>
                      {profile.contact_number}
                    </InfoRow>
                  )}
                  {profile.contact_email && (
                    <InfoRow icon={Mail} href={`mailto:${profile.contact_email}`}>
                      {profile.contact_email}
                    </InfoRow>
                  )}
                  {profile.website && (
                    <InfoRow icon={Globe} href={withProtocol(profile.website)} external>
                      {withoutProtocol(profile.website)}
                    </InfoRow>
                  )}
                  {profile.created_at && (
                    <InfoRow icon={CalendarDays}>
                      Joined {format(new Date(profile.created_at), 'd MMM yyyy')}
                    </InfoRow>
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Team</CardTitle>
                <CardDescription>SalatHub's emails go to admins only.</CardDescription>
              </CardHeader>
              <CardContent>
                {members === null ? (
                  <Skeleton className='rounded h-10' />
                ) : members.length === 0 ? (
                  <p className='text-sm text-muted-foreground'>No members found.</p>
                ) : (
                  <ul className='skeleton-content-in space-y-3 text-sm'>
                    {members.map(member => (
                      <li key={member.user_id} className='flex items-start gap-2 min-w-0'>
                        <div className='min-w-0 flex-1'>
                          <p className='font-medium truncate'>{member.name || 'No name'}</p>
                          <p
                            className='text-muted-foreground truncate'
                            title={member.email ?? undefined}
                          >
                            {member.email}
                          </p>
                        </div>
                        <Badge variant={member.role === 'admin' ? 'secondary' : 'outline'}>
                          {member.role === 'admin' ? 'Admin' : 'Moderator'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </SkeletonMask>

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
          onConfirm={details => act(dialog, details)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
