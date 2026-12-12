/**
 * Vercel Serverless Function: POST /api/push/send
 * Protected by CRON_SECRET / Authorization header.
 * Sends Web Push via VAPID (if web-push available) and deletes expired 404/410 subscriptions.
 * Falls back to Resend Email when push is unavailable or all subscriptions fail.
 */
import { createClient } from '@supabase/supabase-js';

export async function sendResendEmail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Keystone <reminders@keystoneeventmgr.app>';
  if (!apiKey || !to) {
    return { ok: false, skipped: true, reason: 'Missing RESEND_API_KEY or recipient' };
  }
  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to, subject, html, text }),
  });
  const body = await resp.text();
  return { ok: resp.ok, status: resp.status, body };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization || '';
  if (secret && authHeader !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { userId, title, body, url, bookingId, emailTo } = req.body || {};
  if (!userId || !title || !body) {
    return res.status(400).json({ error: 'userId, title, and body are required' });
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let deliveredPush = 0;

  if (supabaseUrl && serviceKey && process.env.VAPID_PRIVATE_KEY && process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY) {
    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (subs && subs.length > 0) {
      try {
        const webpush = (await import('web-push')).default;
        webpush.setVapidDetails(
          process.env.VAPID_SUBJECT || 'mailto:support@keystoneeventmgr.app',
          process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY,
          process.env.VAPID_PRIVATE_KEY
        );
        for (const sub of subs) {
          try {
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
              JSON.stringify({ title, body, url: url || '/calendar', bookingId })
            );
            deliveredPush++;
          } catch (err) {
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
            }
          }
        }
      } catch {
        // web-push package not installed or VAPID failed; fall through to email
      }
    }
  }

  let emailResult = null;
  if (deliveredPush === 0 && emailTo) {
    emailResult = await sendResendEmail({
      to: emailTo,
      subject: title,
      text: `${body}\n\nOpen: ${url || 'https://keystoneeventmgr-po52.vercel.app/calendar'}`,
      html: `<p>${body}</p><p><a href="${url || 'https://keystoneeventmgr-po52.vercel.app/calendar'}">Open in Keystone</a></p>`,
    });
  }

  return res.status(200).json({ deliveredPush, emailFallback: emailResult });
}
