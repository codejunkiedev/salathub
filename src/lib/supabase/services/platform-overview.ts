import { addDays, startOfMonth } from 'date-fns';
import { SupabaseTables, type PlatformMasjid } from '@/types';
import supabase from '../index';

type MasjidSummary = Pick<PlatformMasjid, 'id' | 'name' | 'area' | 'logo_url'>;

/** How far ahead the overview looks for plans and grace periods that end. */
export const DEADLINE_DAYS = 14;

const SUMMARY = 'masjid:masjid_profiles(id, name, area, logo_url)';

const countOf = async (
  query: PromiseLike<{ count: number | null; error: unknown }>
): Promise<number> => {
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
};

const countRows = (table: SupabaseTables) =>
  supabase.from(table).select('*', { count: 'exact', head: true });

/** What is waiting for our team, for the numbers in the sidebar. */
export interface PlatformCounts {
  /** Verifications and tax-exemption certificates. */
  reviews: number;
  /** Reported masjids and feed items, however many times each was reported. */
  reports: number;
  support: number;
}

export async function getPlatformCounts(): Promise<PlatformCounts> {
  const [verifications, certificates, openReports, support] = await Promise.all([
    countOf(countRows(SupabaseTables.MasjidVerifications).eq('status', 'pending')),
    countOf(countRows(SupabaseTables.TaxExemptionCertificates).eq('status', 'pending')),
    supabase
      .from(SupabaseTables.MasjidReports)
      .select('target_kind, target_id')
      .is('resolved_at', null),
    countOf(countRows(SupabaseTables.SupportRequests).eq('status', 'open')),
  ]);
  if (openReports.error) throw openReports.error;

  return {
    reviews: verifications + certificates,
    reports: new Set(openReports.data.map(r => `${r.target_kind}:${r.target_id}`)).size,
    support,
  };
}

export interface PlatformStats {
  masjids: number;
  joinedThisMonth: number;
  verified: number;
  inApp: number;
  paying: number;
  onTrial: number;
  freePro: number;
}

/** Counted in the database, so they stay right past the API's row limit. */
export async function getPlatformStats(): Promise<PlatformStats> {
  const profiles = () => countRows(SupabaseTables.MasjidProfiles);
  const billing = () => countRows(SupabaseTables.MasjidBilling);

  const [masjids, joinedThisMonth, verified, inApp, paying, onTrial, freePro] = await Promise.all([
    countOf(profiles()),
    countOf(profiles().gte('created_at', startOfMonth(new Date()).toISOString())),
    countOf(
      countRows(SupabaseTables.MasjidVerifications)
        .eq('status', 'verified')
        .is('suspended_at', null)
    ),
    countOf(profiles().eq('in_app', true)),
    countOf(billing().eq('status', 'active')),
    countOf(billing().eq('status', 'trial')),
    countOf(billing().eq('status', 'granted')),
  ]);
  return { masjids, joinedThisMonth, verified, inApp, paying, onTrial, freePro };
}

export type DeadlineKind = 'payment_failed' | 'trial' | 'cancelled' | 'granted' | 'grace';

export interface PlatformDeadline {
  kind: DeadlineKind;
  masjid: MasjidSummary;
  date: string;
}

const PLAN_DEADLINES = [
  { kind: 'trial', column: 'trial_ends_at' },
  { kind: 'cancelled', column: 'renews_at' },
  { kind: 'granted', column: 'granted_until' },
] as const;

/** Every failed payment, then the plans and grace periods ending soon, each soonest first. */
export async function getPlatformDeadlines(): Promise<PlatformDeadline[]> {
  const from = new Date().toISOString();
  const to = addDays(new Date(), DEADLINE_DAYS).toISOString();

  const load = async (
    kind: DeadlineKind,
    column: string,
    query: PromiseLike<{ data: unknown; error: unknown }>
  ): Promise<PlatformDeadline[]> => {
    const { data, error } = await query;
    if (error) throw error;
    return ((data ?? []) as (Record<string, string> & { masjid: MasjidSummary | null })[]).flatMap(
      row => (row.masjid ? [{ kind, masjid: row.masjid, date: row[column] }] : [])
    );
  };

  const [failed, ...ending] = await Promise.all([
    load(
      'payment_failed',
      'grace_ends_at',
      supabase
        .from(SupabaseTables.MasjidBilling)
        .select(`grace_ends_at, ${SUMMARY}`)
        .eq('status', 'payment_failed')
        .order('grace_ends_at')
    ),
    ...PLAN_DEADLINES.map(({ kind, column }) =>
      load(
        kind,
        column,
        supabase
          .from(SupabaseTables.MasjidBilling)
          .select(`${column}, ${SUMMARY}`)
          .eq('status', kind)
          .gte(column, from)
          .lte(column, to)
      )
    ),
    load(
      'grace',
      'grace_until',
      supabase
        .from(SupabaseTables.MasjidVerifications)
        .select(`grace_until, ${SUMMARY}`)
        .neq('status', 'verified')
        .is('suspended_at', null)
        .gte('grace_until', from)
        .lte('grace_until', to)
    ),
  ]);

  return [...failed, ...ending.flat().sort((a, b) => Date.parse(a.date) - Date.parse(b.date))];
}
