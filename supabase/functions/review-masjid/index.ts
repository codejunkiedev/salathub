/**
 * Platform admin actions on a masjid.
 *
 *   POST /review-masjid  { action, masjid_id, reason?, note?, grace_until? }
 *   POST /review-masjid  { action: 'remove_item', target_kind, target_id, reason }
 *   header: Authorization: Bearer <a team member's access token>
 *
 * verify, reject, remove and grace set the verification whatever its current
 * status; verify and reject email the masjid's admins. suspend / restore change
 * its app presence; suspending also emails the admins and closes the open
 * reports about the masjid. Everything but contacts needs full access.
 * note is kept in the history for our team only. contacts lists its admins so a
 * reviewer can match them against the documents, with its moderators alongside.
 * remove_item takes a reported feed item out of the app and emails the masjid's
 * admins why.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendEmail } from '../_shared/email.ts';
import { adminEmails, getMasjidMembers } from '../_shared/masjid-admins.ts';
import {
  rejectedEmail,
  removedItemEmail,
  suspendedEmail,
  verifiedEmail,
} from '../_shared/verification-emails.ts';

const ACTIONS = [
  'verify',
  'reject',
  'remove',
  'grace',
  'suspend',
  'restore',
  'contacts',
  'remove_item',
] as const;
const ITEM_KINDS = ['announcement', 'event', 'post'] as const;
type Action = (typeof ACTIONS)[number];

const REASON_MAX = 500;
const STATUS_BY_CODE: Record<string, number> = { P0002: 404, '55000': 409, '42501': 403 };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, baggage, sentry-trace',
};

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Missing authorization header' }, 401);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const {
    data: { user: caller },
  } = await admin.auth.getUser(authHeader.replace('Bearer ', ''));
  if (!caller) return json({ error: 'Invalid token' }, 401);

  const { data: member } = await admin
    .from('platform_admins')
    .select('role')
    .eq('user_id', caller.id)
    .maybeSingle();
  if (!member) return json({ error: 'Not allowed' }, 403);

  let payload: {
    action?: unknown;
    masjid_id?: unknown;
    target_kind?: unknown;
    target_id?: unknown;
    reason?: unknown;
    note?: unknown;
    grace_until?: unknown;
  };
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Invalid request body' }, 400);
  }

  const action = payload.action as Action;
  const masjidId = typeof payload.masjid_id === 'string' ? payload.masjid_id : '';
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  const note = typeof payload.note === 'string' ? payload.note.trim() : '';
  const graceUntil = typeof payload.grace_until === 'string' ? payload.grace_until : '';
  if (!ACTIONS.includes(action)) return json({ error: 'Unknown action' }, 400);
  if (action !== 'contacts' && member.role !== 'admin') return json({ error: 'Not allowed' }, 403);
  if (reason.length > REASON_MAX) {
    return json({ error: `Reason must be at most ${REASON_MAX} characters` }, 400);
  }
  if (note.length > REASON_MAX) {
    return json({ error: `Note must be at most ${REASON_MAX} characters` }, 400);
  }

  // As the caller, so the functions record who decided.
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });

  if (action === 'remove_item') {
    const kind = payload.target_kind as (typeof ITEM_KINDS)[number];
    const targetId = typeof payload.target_id === 'string' ? payload.target_id : '';
    if (!ITEM_KINDS.includes(kind)) return json({ error: 'Unknown target_kind' }, 400);
    if (!UUID_PATTERN.test(targetId)) return json({ error: 'target_id is required' }, 400);
    if (!reason) return json({ error: 'A removal needs a reason' }, 400);

    const { data: item, error } = await asCaller.rpc('set_feed_item_removal', {
      p_kind: kind,
      p_id: targetId,
      p_removed: true,
      p_reason: reason,
    });
    if (error) {
      const status = error.code === 'P0002' ? 404 : error.code === '42501' ? 403 : 400;
      return json({ error: error.message }, status);
    }

    const { masjid_id: itemMasjidId, title } = item as { masjid_id: string; title: string | null };
    let emailed = false;
    try {
      const [{ data: profile }, contacts] = await Promise.all([
        admin.from('masjid_profiles').select('name').eq('id', itemMasjidId).single(),
        getMasjidMembers(admin, itemMasjidId),
      ]);
      const to = adminEmails(contacts);
      await sendEmail(removedItemEmail(to, profile?.name ?? 'Your masjid', kind, title, reason));
      emailed = to.length > 0;
    } catch (e) {
      console.error(`review-masjid removal email failed for ${targetId}`, e);
    }
    return json({ emailed });
  }

  if (!UUID_PATTERN.test(masjidId)) return json({ error: 'masjid_id is required' }, 400);
  if (action === 'reject' && !reason) return json({ error: 'A rejection needs a reason' }, 400);
  if (action === 'grace' && Number.isNaN(Date.parse(graceUntil))) {
    return json({ error: 'grace_until must be a date' }, 400);
  }

  if (action === 'contacts') {
    const members = await getMasjidMembers(admin, masjidId);
    return json({ members, admins: members.filter(member => member.role === 'admin') });
  }

  const { data: verification, error } =
    action === 'suspend' || action === 'restore'
      ? await asCaller.rpc('set_masjid_suspension', {
          p_masjid_id: masjidId,
          p_suspended: action === 'suspend',
          p_reason: reason || null,
          p_note: note || null,
        })
      : await asCaller.rpc('set_masjid_verification', {
          p_masjid_id: masjidId,
          p_action: action,
          p_reason: reason || null,
          p_grace_until: action === 'grace' ? graceUntil : null,
          p_note: note || null,
        });

  if (error) {
    const status = STATUS_BY_CODE[error.code] ?? 400;
    return json({ error: error.message }, status);
  }

  if (action === 'suspend') {
    const { error: closeError } = await asCaller.rpc('close_masjid_reports', {
      p_target_kind: 'masjid',
      p_target_id: masjidId,
      p_resolution: 'suspended',
    });
    if (closeError)
      console.error(`review-masjid closing reports failed for ${masjidId}`, closeError);
  }

  if (action !== 'verify' && action !== 'reject' && action !== 'suspend') {
    return json({ verification, emailed: false });
  }

  // The decision stands even if the email fails; the reviewer is told.
  let emailed = false;
  try {
    const [{ data: profile }, contacts] = await Promise.all([
      admin.from('masjid_profiles').select('name').eq('id', masjidId).single(),
      getMasjidMembers(admin, masjidId),
    ]);
    const to = adminEmails(contacts);
    const name = profile?.name ?? 'Your masjid';
    await sendEmail(
      action === 'verify'
        ? verifiedEmail(to, name)
        : action === 'reject'
          ? rejectedEmail(to, name, reason)
          : suspendedEmail(to, name, reason)
    );
    emailed = to.length > 0;
  } catch (e) {
    console.error(`review-masjid email failed for ${masjidId}`, e);
  }

  return json({ verification, emailed });
});
