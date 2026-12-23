import {
  SupabaseTables,
  type BillingGrant,
  type BillingStatus,
  type FeedItemKind,
  type MasjidBilling,
  type MasjidProfile,
  type MasjidReport,
  type MasjidVerification,
  type MemberRole,
  type PlatformMasjid,
  type ReportTarget,
  type TaxExemptionCertificate,
  type VerificationDocument,
  type VerificationEvent,
  type VerificationStatus,
} from '@/types';
import supabase from '../index';
import { captureSupabaseError } from '@/lib/sentry';
import { getVerificationDocumentUrl } from './verification';

export type ReviewAction = 'verify' | 'reject' | 'remove' | 'grace' | 'suspend' | 'restore';

export interface ReviewDetails {
  /** Shown to the masjid's admins. */
  reason?: string;
  /** Kept in the history, for our team only. */
  note?: string;
  graceUntil?: Date;
}

export interface MasjidMemberContact {
  user_id: string;
  name: string | null;
  email: string | null;
  role: MemberRole;
}

export async function checkIsPlatformAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_platform_admin');
  if (error) {
    console.error('Error checking platform admin:', error);
    return false;
  }
  return data === true;
}

const MASJID_COLUMNS = 'id, name, area, logo_url, listed, in_app, created_at';

export const PLATFORM_MASJIDS_PAGE_SIZE = 25;

export type MasjidStatusFilter = VerificationStatus | 'suspended';
export type MasjidSort = 'name' | 'newest' | 'oldest';

export interface MasjidQuery {
  search?: string;
  status?: MasjidStatusFilter;
  plan?: BillingStatus;
  sort?: MasjidSort;
}

const BILLING_COLUMNS = 'plan, status, trial_ends_at, renews_at, grace_ends_at, granted_until';

const SORTS: Record<MasjidSort, { column: string; ascending: boolean }> = {
  name: { column: 'name', ascending: true },
  newest: { column: 'created_at', ascending: false },
  oldest: { column: 'created_at', ascending: true },
};

/** A contains pattern, quoted for PostgREST's or(), where % and _ in the search are plain text. */
const containsPattern = (search: string) => {
  const like = search.replace(/[\\%_]/g, '\\$&');
  return `"%${like.replace(/[\\"]/g, '\\$&')}%"`;
};

const masjidsQuery = (
  { search, status, plan, sort = 'name' }: MasjidQuery,
  extraColumns = '',
  count?: 'exact'
) => {
  // Filtering on a joined row only drops the masjid when the join is inner.
  let query = supabase
    .from(SupabaseTables.MasjidProfiles)
    .select(
      `${MASJID_COLUMNS}${extraColumns}, verification:masjid_verifications${status ? '!inner' : ''}(*), billing:masjid_billing${plan ? '!inner' : ''}(${BILLING_COLUMNS})`,
      { count }
    );

  if (search) {
    const pattern = containsPattern(search);
    query = query.or(`name.ilike.${pattern},area.ilike.${pattern}`);
  }
  if (status === 'suspended') query = query.not('verification.suspended_at', 'is', null);
  else if (status) {
    query = query.eq('verification.status', status).is('verification.suspended_at', null);
  }
  if (plan) query = query.eq('billing.status', plan);

  const { column, ascending } = SORTS[sort];
  // The id settles ties, so no masjid shows on two pages.
  return query.order(column, { ascending }).order('id');
};

/** One page of masjids. Goes back to the first page when the asked one no longer exists. */
export async function getPlatformMasjids(
  query: MasjidQuery,
  page = 1,
  pageSize = PLATFORM_MASJIDS_PAGE_SIZE
): Promise<{ masjids: PlatformMasjid[]; total: number; page: number }> {
  const from = (page - 1) * pageSize;
  const { data, error, count } = await masjidsQuery(query, '', 'exact').range(
    from,
    from + pageSize - 1
  );

  if (error?.code === 'PGRST103' && page > 1) return getPlatformMasjids(query, 1, pageSize);
  if (error) throw error;
  return { masjids: (data ?? []) as unknown as PlatformMasjid[], total: count ?? 0, page };
}

export type PlatformMasjidExport = PlatformMasjid &
  Pick<MasjidProfile, 'contact_email' | 'contact_number'>;

const EXPORT_BATCH = 1000;

/** Every masjid that matches, in batches of what the API returns at most. */
export async function getPlatformMasjidsForExport(
  query: MasjidQuery
): Promise<PlatformMasjidExport[]> {
  const all: PlatformMasjidExport[] = [];
  for (;;) {
    const { data, error } = await masjidsQuery(query, ', contact_email, contact_number').range(
      all.length,
      all.length + EXPORT_BATCH - 1
    );
    if (error) throw error;
    all.push(...((data ?? []) as unknown as PlatformMasjidExport[]));
    if (!data || data.length < EXPORT_BATCH) return all;
  }
}

/** Pending reviews, longest waiting first. */
export async function getVerificationQueue(): Promise<PlatformMasjid[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.MasjidVerifications)
    .select(`*, masjid:masjid_profiles(${MASJID_COLUMNS})`)
    .eq('status', 'pending')
    .order('submitted_at');

  if (error) throw error;
  return ((data ?? []) as unknown as (MasjidVerification & { masjid: PlatformMasjid })[]).map(
    ({ masjid, ...verification }) => ({ ...masjid, verification })
  );
}

export async function getPlatformMasjid(
  id: string
): Promise<{ profile: MasjidProfile; verification: MasjidVerification } | null> {
  const { data, error } = await supabase
    .from(SupabaseTables.MasjidProfiles)
    .select('*, verification:masjid_verifications(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  const { verification, ...profile } = data as MasjidProfile & {
    verification: MasjidVerification;
  };
  return { profile: profile as MasjidProfile, verification };
}

export type DocumentWithUrl = VerificationDocument & { url: string | null };

const DOCUMENT_PREVIEW_SECONDS = 10 * 60;

/** The masjid's documents with short-lived links, null for one that can't be opened. */
export async function getMasjidDocumentsWithUrls(masjidId: string): Promise<DocumentWithUrl[]> {
  const documents = await getMasjidDocuments(masjidId);
  return Promise.all(
    documents.map(async document => ({
      ...document,
      url: await getVerificationDocumentUrl(document, DOCUMENT_PREVIEW_SECONDS).catch(() => null),
    }))
  );
}

export async function getMasjidDocuments(masjidId: string): Promise<VerificationDocument[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.VerificationDocuments)
    .select('*')
    .eq('masjid_id', masjidId)
    .order('created_at');

  if (error) throw error;
  return data ?? [];
}

export type ReportFilter = 'open' | 'actioned' | 'dismissed';

export async function getMasjidReports(options: {
  masjidId?: string;
  filter?: ReportFilter;
}): Promise<MasjidReport[]> {
  let query = supabase
    .from(SupabaseTables.MasjidReports)
    .select(`*, masjid:masjid_profiles(${MASJID_COLUMNS}, verification:masjid_verifications(*))`)
    .order('created_at', { ascending: false });

  if (options.masjidId) query = query.eq('masjid_id', options.masjidId);
  if (options.filter === 'open') query = query.is('resolved_at', null);
  if (options.filter === 'actioned') query = query.in('resolution', ['removed', 'suspended']);
  if (options.filter === 'dismissed') query = query.eq('resolution', 'dismissed');

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as MasjidReport[];
}

const TARGET_TABLES = {
  announcement: SupabaseTables.Announcements,
  event: SupabaseTables.Events,
  post: SupabaseTables.Posts,
} as const;

/** The reported feed items, keyed by id, so the queue can show what was reported. */
export async function getReportTargets(
  reports: MasjidReport[]
): Promise<Map<string, ReportTarget>> {
  const targets = new Map<string, ReportTarget>();

  await Promise.all(
    (Object.keys(TARGET_TABLES) as (keyof typeof TARGET_TABLES)[]).map(async kind => {
      const ids = reports.filter(r => r.target_kind === kind).map(r => r.target_id);
      if (ids.length === 0) return;

      const { data, error } = await supabase
        .from(TARGET_TABLES[kind])
        .select(
          kind === 'post'
            ? 'id, title, image_url, removed_at, removal_reason'
            : 'id, title, description, removed_at, removal_reason'
        )
        .in('id', ids);
      if (error) throw error;

      for (const row of (data ?? []) as unknown as ReportTarget[]) targets.set(row.id, row);
    })
  );

  return targets;
}

export async function resolveReport(id: string): Promise<void> {
  const { error } = await supabase.rpc('resolve_masjid_report', { p_report_id: id });
  if (error) throw new Error(error.message || 'Failed to resolve the report');
}

/** Closes every open report on one target without changing anything else. */
export async function dismissReports(kind: MasjidReport['target_kind'], targetId: string) {
  const { error } = await supabase.rpc('close_masjid_reports', {
    p_target_kind: kind,
    p_target_id: targetId,
    p_resolution: 'dismissed',
  });
  if (error) throw new Error(error.message || 'Failed to dismiss the reports');
}

export async function restoreFeedItem(kind: FeedItemKind, id: string): Promise<void> {
  const { error } = await supabase.rpc('set_feed_item_removal', {
    p_kind: kind,
    p_id: id,
    p_removed: false,
  });
  if (error) throw new Error(error.message || 'Failed to restore the item');
}

const invokeReview = async <T>(body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.functions.invoke('review-masjid', { body });

  if (error) {
    if ('context' in error && error.context instanceof Response) {
      const detail = await error.context.json().catch(() => null);
      if (detail?.error) throw new Error(detail.error);
    }
    captureSupabaseError(error, { source: 'supabase.functions', operation: 'review_masjid' });
    throw new Error(error.message || 'Request failed');
  }

  return data as T;
};

export async function reviewMasjid(
  action: ReviewAction,
  masjidId: string,
  { reason, note, graceUntil }: ReviewDetails = {}
): Promise<{ verification: MasjidVerification; emailed: boolean }> {
  return invokeReview({
    action,
    masjid_id: masjidId,
    reason,
    note,
    grace_until: graceUntil?.toISOString(),
  });
}

export async function getVerificationEvents(masjidId: string): Promise<VerificationEvent[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.MasjidVerificationEvents)
    .select('*')
    .eq('masjid_id', masjidId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/** Admins first, then moderators. */
export async function getMasjidMembers(masjidId: string): Promise<MasjidMemberContact[]> {
  const { members } = await invokeReview<{ members: MasjidMemberContact[] }>({
    action: 'contacts',
    masjid_id: masjidId,
  });
  return members;
}

/** Takes a feed item out of the app, closes its reports and emails the masjid. */
export async function removeFeedItem(
  kind: FeedItemKind,
  id: string,
  reason: string
): Promise<{ emailed: boolean }> {
  return invokeReview({ action: 'remove_item', target_kind: kind, target_id: id, reason });
}

export async function getPlatformMasjidBilling(
  masjidId: string
): Promise<{ billing: MasjidBilling | null; grants: BillingGrant[] }> {
  const [billing, grants] = await Promise.all([
    supabase.from(SupabaseTables.MasjidBilling).select('*').eq('masjid_id', masjidId).maybeSingle(),
    supabase
      .from(SupabaseTables.MasjidBillingGrants)
      .select('*')
      .eq('masjid_id', masjidId)
      .order('created_at', { ascending: false }),
  ]);
  if (billing.error) throw billing.error;
  if (grants.error) throw grants.error;
  return { billing: billing.data, grants: grants.data ?? [] };
}

/** Free Pro until the end of `until`; replaces any trial or earlier grant. */
export async function grantMasjidPro(masjidId: string, until: Date, reason: string) {
  const { error } = await supabase.rpc('grant_masjid_pro', {
    p_masjid_id: masjidId,
    p_until: until.toISOString(),
    p_reason: reason,
  });
  if (error) throw new Error(error.message || 'Failed to give free Pro');
}

export async function extendMasjidTrial(masjidId: string, days: number, reason: string) {
  const { error } = await supabase.rpc('extend_masjid_trial', {
    p_masjid_id: masjidId,
    p_days: days,
    p_reason: reason,
  });
  if (error) throw new Error(error.message || 'Failed to extend the trial');
}

export type PendingTaxExemption = TaxExemptionCertificate & {
  masjid: Pick<MasjidProfile, 'id' | 'name' | 'area' | 'logo_url'> | null;
};

/** Certificates waiting for a decision, longest waiting first. */
export async function getPendingTaxExemptions(): Promise<PendingTaxExemption[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.TaxExemptionCertificates)
    .select('*, masjid:masjid_profiles(id, name, area, logo_url)')
    .eq('status', 'pending')
    .order('created_at');

  if (error) throw error;
  return (data ?? []) as unknown as PendingTaxExemption[];
}

export async function getMasjidTaxExemptions(masjidId: string): Promise<TaxExemptionCertificate[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.TaxExemptionCertificates)
    .select('*')
    .eq('masjid_id', masjidId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/** stripe: whether the masjid's Stripe customer is now exempt, or why it couldn't be updated. */
export async function decideTaxExemption(
  certificateId: string,
  decision: { approve: true; expiresAt: Date | null } | { approve: false; reason: string }
): Promise<{ stripe: 'exempt' | 'none' | 'no_customer' | 'failed' }> {
  const body = decision.approve
    ? {
        action: 'approve',
        certificate_id: certificateId,
        expires_at: decision.expiresAt?.toISOString() ?? null,
      }
    : { action: 'reject', certificate_id: certificateId, reason: decision.reason };

  const { data, error } = await supabase.functions.invoke('tax-exemptions', { body });
  if (error) {
    if ('context' in error && error.context instanceof Response) {
      const detail = await error.context.json().catch(() => null);
      if (detail?.error) throw new Error(detail.error);
    }
    captureSupabaseError(error, { source: 'supabase.functions', operation: 'tax_exemptions' });
    throw new Error(error.message || 'Request failed');
  }
  return data as { stripe: 'exempt' | 'none' | 'no_customer' | 'failed' };
}
