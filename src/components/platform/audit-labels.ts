import { format } from 'date-fns';
import { SUPPORT_STATUS_LABELS, usStateName } from '@/constants';
import type { AuditCategory, AuditEntry, PlatformRole } from '@/types';

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  admin: 'Full access',
  support: 'Support only',
};

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  verification: 'Verification',
  billing: 'Billing',
  reports: 'Reports',
  support: 'Support',
  team: 'Team',
};

const ACTION_LABELS: Record<string, string> = {
  verified: 'Verified',
  rejected: 'Verification rejected',
  verification_removed: 'Verification removed',
  grace_given: 'Grace period given',
  suspended: 'Suspended from the app',
  restored: 'Suspension lifted',
  pro_granted: 'Free Pro given',
  trial_extended: 'Trial extended',
  certificate_approved: 'Tax exemption approved',
  certificate_rejected: 'Tax exemption rejected',
  reports_dismissed: 'Reports dismissed',
  item_removed: 'Removed from the app',
  item_restored: 'Put back in the app',
  support_replied: 'Support request answered',
  support_status_changed: 'Support request marked',
  note_added: 'Note added',
  saved_reply_added: 'Saved reply added',
  saved_reply_changed: 'Saved reply changed',
  saved_reply_deleted: 'Saved reply deleted',
  member_invited: 'Invited to the team',
  invite_cancelled: 'Invite cancelled',
  member_joined: 'Joined the team',
  member_role_changed: 'Access changed',
  member_removed: 'Removed from the team',
};

const day = (iso: string) => format(new Date(iso), 'd MMM yyyy');

/** What happened, in one line. */
export function auditTitle({ action, details }: AuditEntry): string {
  const label = ACTION_LABELS[action] ?? action;
  if (action === 'support_status_changed' && details.status) {
    return `${label} ${SUPPORT_STATUS_LABELS[details.status].toLowerCase()}`;
  }
  return details.until ? `${label} until ${day(details.until)}` : label;
}

/** The rest of what was recorded. */
export function auditLines({ details }: AuditEntry): string[] {
  const { member, role, kind, title, count, state, reason, note } = details;
  const item = kind && kind !== 'masjid' ? `${kind[0].toUpperCase()}${kind.slice(1)}` : null;
  return [
    member && [member, role && PLATFORM_ROLE_LABELS[role]].filter(Boolean).join(', '),
    [item, title && `“${title}”`].filter(Boolean).join(' '),
    count && count > 1 && `${count} reports`,
    state && usStateName(state),
    reason && `Reason: ${reason}`,
    note && `Note: ${note}`,
  ].filter((line): line is string => !!line);
}
