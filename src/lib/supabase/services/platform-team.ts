import { PlatformRoutes } from '@/constants';
import {
  SupabaseTables,
  type AuditCategory,
  type AuditEntry,
  type PlatformInvite,
  type PlatformRole,
  type PlatformTeamMember,
} from '@/types';
import supabase from '../index';

/** The database's messages are written for the person reading them. */
const call = async (name: string, args?: Record<string, unknown>) => {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
};

/** Null when the signed-in person isn't on our team. */
export async function getPlatformRole(): Promise<PlatformRole | null> {
  const { data, error } = await supabase.rpc('get_platform_role');
  if (error) {
    console.error('Error loading the platform role:', error);
    return null;
  }
  return data ?? null;
}

export async function getPlatformTeam(): Promise<PlatformTeamMember[]> {
  return (await call('get_platform_team')) ?? [];
}

/** Invites that can still be used, newest first. */
export async function getPlatformInvites(): Promise<PlatformInvite[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.PlatformInvites)
    .select('id, email, role, created_at, expires_at')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Returns the link to send. It can't be shown again: only its hash is stored.
 * The token is in the fragment, which browsers never send to a server.
 */
export async function createPlatformInvite(email: string, role: PlatformRole): Promise<string> {
  const token = await call('create_platform_invite', { p_email: email, p_role: role });
  return `${window.location.origin}${PlatformRoutes.Join}#${token}`;
}

export async function cancelPlatformInvite(id: string): Promise<void> {
  await call('cancel_platform_invite', { p_invite_id: id });
}

/**
 * Joins the signed-in person to the team. Their other sessions end first: an
 * email isn't proven at sign-up, so someone else could still be signed in.
 */
export async function acceptPlatformInvite(token: string): Promise<PlatformRole> {
  const { error } = await supabase.auth.signOut({ scope: 'others' });
  if (error) throw new Error("Couldn't sign out your other devices. Try again.");
  return call('accept_platform_invite', { p_token: token });
}

export async function setPlatformMemberRole(userId: string, role: PlatformRole): Promise<void> {
  await call('set_platform_member_role', { p_user_id: userId, p_role: role });
}

export async function removePlatformMember(userId: string): Promise<void> {
  await call('set_platform_member_role', { p_user_id: userId, p_role: null });
}

export const AUDIT_PAGE_SIZE = 50;

/** Newest first. Pass the last entry shown to get the ones before it. */
export async function getAuditLog(
  category: AuditCategory | null,
  before?: AuditEntry
): Promise<AuditEntry[]> {
  let query = supabase.from(SupabaseTables.PlatformAuditLog).select('*');
  if (category) query = query.eq('category', category);
  if (before) {
    const at = `"${before.created_at}"`;
    query = query.or(`created_at.lt.${at},and(created_at.eq.${at},id.lt.${before.id})`);
  }
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(AUDIT_PAGE_SIZE);
  if (error) throw error;
  return data ?? [];
}
