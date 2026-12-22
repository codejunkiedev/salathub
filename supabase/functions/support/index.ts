/**
 * Support requests between masjids and our team.
 *
 *   POST /support  { action: 'create', topic, message, screenshot_path? }  masjid admins
 *   POST /support  { action: 'follow_up', request_id, message, screenshot_path? }  masjid admins
 *   POST /support  { action: 'reply', request_id, message }                platform admins
 *   header: Authorization: Bearer <the caller's access token>
 *   → { request, emailed }
 *
 * The database functions run as the caller and check who may do what. A new
 * request or follow-up emails the platform admins; a reply emails the masjid's
 * admins. The message stands even if its email fails.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendEmail } from '../_shared/email.ts';
import { adminEmails, getMasjidMembers } from '../_shared/masjid-admins.ts';
import { followUpEmail, newRequestEmail, replyEmail } from '../_shared/support-emails.ts';

const STATUS_BY_CODE: Record<string, number> = { P0002: 404, '42501': 403 };

const ACTIONS = ['create', 'follow_up', 'reply'];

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

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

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

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Invalid request body' }, 400);
  }

  const action = text(payload.action);
  if (!ACTIONS.includes(action)) return json({ error: 'Unknown action' }, 400);
  const message = text(payload.message);
  if (!message) return json({ error: 'Write a message first' }, 400);

  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const screenshotPath = text(payload.screenshot_path) || null;
  const requestId = text(payload.request_id);
  const { data: request, error } =
    action === 'create'
      ? await asCaller.rpc('create_support_request', {
          p_topic: text(payload.topic),
          p_message: message,
          p_screenshot_path: screenshotPath,
        })
      : action === 'follow_up'
        ? await asCaller.rpc('follow_up_support_request', {
            p_request_id: requestId,
            p_message: message,
            p_screenshot_path: screenshotPath,
          })
        : await asCaller.rpc('reply_to_support_request', {
            p_request_id: requestId,
            p_message: message,
          });
  if (error) return json({ error: error.message }, STATUS_BY_CODE[error.code] ?? 400);

  let emailed = false;
  try {
    const { data: profile } = await admin
      .from('masjid_profiles')
      .select('name')
      .eq('id', request.masjid_id)
      .single();
    const name = profile?.name ?? 'Your masjid';

    let to: string[];
    if (action === 'reply') {
      to = adminEmails(await getMasjidMembers(admin, request.masjid_id));
    } else {
      const { data: team, error: teamError } = await admin
        .from('platform_admins')
        .select('user_id');
      if (teamError) throw teamError;
      const users = await Promise.all(
        (team ?? []).map(member => admin.auth.admin.getUserById(member.user_id))
      );
      to = users.map(({ data }) => data.user?.email).filter((email): email is string => !!email);
    }

    await sendEmail(
      action === 'create'
        ? newRequestEmail(to, name, request)
        : action === 'follow_up'
          ? followUpEmail(to, name, request.id, message, caller.email)
          : replyEmail(to, name, request.id, message)
    );
    emailed = to.length > 0;
  } catch (e) {
    console.error(`support ${action} email failed for ${request.id}`, e);
  }

  return json({ request, emailed });
});
