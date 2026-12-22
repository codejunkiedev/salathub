import { composeEmail, type Email } from './email.ts';

const consoleLink = (label: string, path: string) => {
  const base = (Deno.env.get('CONSOLE_URL') ?? '').replace(/\/+$/, '');
  return base ? { label, url: `${base}${path}` } : undefined;
};

const lines = (message: string) => message.split(/\n+/).filter(line => line.trim());

export const newRequestEmail = (
  to: string[],
  masjidName: string,
  request: { id: string; topic: string; message: string; created_by_email: string | null }
): Email =>
  composeEmail(
    to,
    `Support request from ${masjidName} (${request.topic})`,
    [
      `${masjidName} sent a support request${request.created_by_email ? `, from ${request.created_by_email}` : ''}.`,
      ...lines(request.message),
    ],
    consoleLink('Open request', `/platform/support/${request.id}`)
  );

export const replyEmail = (to: string[], masjidName: string, reply: string): Email =>
  composeEmail(
    to,
    `SalatHub replied to ${masjidName}'s support request`,
    [
      'Assalamu alaikum. The SalatHub team replied to your support request:',
      ...lines(reply),
      'If you need anything else, send a new request from the Support page. Replies to this email are not read.',
    ],
    consoleLink('Open Support', '/admin/support')
  );
