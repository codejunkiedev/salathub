/**
 * Sends email through Resend. Needs RESEND_API_KEY and EMAIL_FROM, for example
 * `SalatHub <noreply@example.com>` on the domain verified in Resend.
 */

export interface Email {
  to: string[];
  subject: string;
  text: string;
  html: string;
}

export const sendEmail = async (email: Email): Promise<void> => {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('EMAIL_FROM');
  if (!apiKey || !from) throw new Error('RESEND_API_KEY and EMAIL_FROM must be set');
  if (email.to.length === 0) return;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, ...email }),
  });

  if (!response.ok) {
    throw new Error(`Resend ${response.status}: ${await response.text()}`);
  }
};

const LOGO_URL = 'https://salathub.alkhairia.org/email-logo.png';

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/** Paragraphs plus an optional button, as both plain text and simple HTML. */
export const composeEmail = (
  to: string[],
  subject: string,
  paragraphs: string[],
  link?: { label: string; url: string }
): Email => {
  const text = [...paragraphs, ...(link ? [`${link.label}: ${link.url}`] : [])].join('\n\n');
  const html = [
    '<div style="background:#f6f3ea;padding:24px 12px">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2dccb;border-radius:18px;overflow:hidden">',
    `<div style="background:#2d6260;padding:18px 24px"><img src="${LOGO_URL}" width="150" height="36" alt="SalatHub" style="display:block;border:0;color:#ffffff;font:800 21px Manrope,system-ui,sans-serif"></div>`,
    '<div style="padding:12px 24px 20px;font-family:Manrope,system-ui,sans-serif;font-size:15px;line-height:1.6;color:#163d59">',
    ...paragraphs.map(p => `<p>${escapeHtml(p)}</p>`),
    link
      ? `<p><a href="${escapeHtml(link.url)}" style="display:inline-block;padding:12px 22px;background:#2d6260;color:#ffffff;border-radius:999px;font-weight:800;text-decoration:none">${escapeHtml(link.label)}</a></p>`
      : '',
    '</div></div></div>',
  ].join('');
  return { to, subject, text, html };
};
