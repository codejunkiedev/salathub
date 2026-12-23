import {
  SupabaseBuckets,
  SupabaseTables,
  type PlatformSupportRequest,
  type SupportRequest,
  type SupportStatus,
  type SupportTopic,
} from '@/types';
import supabase from '../index';
import { getMasjidMembership } from '../helpers';
import { captureSupabaseError } from '@/lib/sentry';

export const SUPPORT_SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SCREENSHOT_MAX_SIZE = 5 * 1024 * 1024;

const WITH_REPLIES =
  '*, replies:support_replies(id, message, screenshot_path, from_team, created_by_email, created_at)';
const WITH_MASJID = `${WITH_REPLIES}, masjid:masjid_profiles(id, name, area, logo_url)`;
const WITH_MASJID_CONTEXT = `${WITH_REPLIES}, masjid:masjid_profiles(id, name, area, logo_url, verification:masjid_verifications(*), billing:masjid_billing(plan, status, trial_ends_at, renews_at, grace_ends_at, granted_until))`;

const invokeSupport = async (
  body: Record<string, unknown>
): Promise<{ request: SupportRequest; emailed: boolean }> => {
  const { data, error } = await supabase.functions.invoke('support', { body });

  if (error) {
    if ('context' in error && error.context instanceof Response) {
      const detail = await error.context.json().catch(() => null);
      if (detail?.error) throw new Error(detail.error);
    }
    captureSupabaseError(error, { source: 'supabase.functions', operation: 'support' });
    throw new Error("Couldn't send. Please try again.");
  }
  return data;
};

/** Throws when the file can't be attached. */
export function checkSupportScreenshot(file: File) {
  if (!SUPPORT_SCREENSHOT_TYPES.includes(file.type)) {
    throw new Error('Attach a JPG, PNG or WebP image');
  }
  if (file.size > SCREENSHOT_MAX_SIZE) throw new Error('Screenshots can be up to 5 MB');
}

/** Uploads the screenshot, if any, and removes it again when the message fails to send. */
async function sendWithScreenshot(
  body: Record<string, unknown>,
  screenshot: File | null
): Promise<void> {
  if (!screenshot) {
    await invokeSupport(body);
    return;
  }

  checkSupportScreenshot(screenshot);
  const { masjid_id } = await getMasjidMembership();
  const path = `${masjid_id}/${crypto.randomUUID()}.${screenshot.type.split('/')[1]}`;
  const bucket = supabase.storage.from(SupabaseBuckets.SupportScreenshots);

  const { error } = await bucket.upload(path, screenshot, { contentType: screenshot.type });
  if (error) {
    captureSupabaseError(error, {
      source: 'supabase.storage',
      operation: 'upload_support_screenshot',
      extra: { size: screenshot.size, type: screenshot.type },
    });
    throw new Error("Couldn't upload the screenshot. Please try again.");
  }

  try {
    await invokeSupport({ ...body, screenshot_path: path });
  } catch (err) {
    await bucket.remove([path]);
    throw err;
  }
}

export const sendSupportRequest = (topic: SupportTopic, message: string, screenshot: File | null) =>
  sendWithScreenshot({ action: 'create', topic, message }, screenshot);

/** The masjid's reply. Reopens the request and emails our team. */
export const followUpSupportRequest = (
  requestId: string,
  message: string,
  screenshot: File | null
) => sendWithScreenshot({ action: 'follow_up', request_id: requestId, message }, screenshot);

/** For the masjid's admins; our team uses setSupportRequestStatus. */
export async function closeSupportRequest(requestId: string): Promise<void> {
  const { error } = await supabase.rpc('close_support_request', { p_request_id: requestId });
  if (error) throw error;
}

/** Latest activity first. The signed-in admin's masjid, unless a platform admin asks for another. */
export async function getMasjidSupportRequests(masjidId?: string): Promise<SupportRequest[]> {
  const id = masjidId ?? (await getMasjidMembership()).masjid_id;

  const { data, error } = await supabase
    .from(SupabaseTables.SupportRequests)
    .select(WITH_REPLIES)
    .eq('masjid_id', id)
    .order('last_message_at', { ascending: false })
    .order('created_at', { referencedTable: 'replies' });

  if (error) throw error;
  return (data ?? []) as SupportRequest[];
}

/** Every masjid's requests, latest activity first. Platform admins only. */
export async function getSupportInbox(
  status: SupportStatus | null
): Promise<PlatformSupportRequest[]> {
  let query = supabase
    .from(SupabaseTables.SupportRequests)
    .select(WITH_MASJID)
    .order('last_message_at', { ascending: false });
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as PlatformSupportRequest[];
}

export async function getSupportRequest(id: string): Promise<PlatformSupportRequest | null> {
  const { data, error } = await supabase
    .from(SupabaseTables.SupportRequests)
    .select(WITH_MASJID_CONTEXT)
    .eq('id', id)
    .order('created_at', { referencedTable: 'replies' })
    .maybeSingle();

  if (error) throw error;
  return data as unknown as PlatformSupportRequest | null;
}

/** Marks the request answered and emails the masjid's admins. */
export async function replyToSupportRequest(
  requestId: string,
  message: string
): Promise<{ emailed: boolean }> {
  return invokeSupport({ action: 'reply', request_id: requestId, message });
}

export async function setSupportRequestStatus(
  requestId: string,
  status: SupportStatus
): Promise<void> {
  const { error } = await supabase.rpc('set_support_request_status', {
    p_request_id: requestId,
    p_status: status,
  });
  if (error) throw error;
}

export async function markSupportRequestSeen(requestId: string): Promise<void> {
  const { error } = await supabase.rpc('mark_support_request_seen', { p_request_id: requestId });
  if (error) throw error;
}

export async function countUnseenSupportReplies(): Promise<number> {
  const { data, error } = await supabase.rpc('count_unseen_support_replies');
  if (error) throw error;
  return data ?? 0;
}

/** A short-lived link, since the bucket is private. */
export async function getSupportScreenshotUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(SupabaseBuckets.SupportScreenshots)
    .createSignedUrl(path, 60 * 60);

  if (error) throw error;
  return data.signedUrl;
}
