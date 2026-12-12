/**
 * Vercel Serverless Function: POST /api/reminders/dispatch
 * Protected by CRON_SECRET. Intended to be invoked every minute by Upstash QStash / external scheduler.
 * Re-checks booking status before sending, enforces idempotency, logs delivery, and retries transient failures.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { sendResendEmail } from '../push/send.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization || '';
  if (secret && authHeader !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Reminder dispatcher not configured' });
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  const nowIso = new Date().toISOString();
  const { data: dueReminders, error } = await supabase
    .from('scheduled_reminders')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at_utc', nowIso)
    .lt('attempts', 3)
    .limit(50);

  if (error) return res.status(500).json({ error: error.message });

  let sent = 0;
  let skippedCancelled = 0;
  let retried = 0;

  for (const rem of dueReminders || []) {
    // Re-check booking status before sending
    const { data: booking } = await supabase
      .from('bookings')
      .select('id, status, title, partner_id, start_time, muted_reminders, organizer_email')
      .eq('id', rem.booking_id)
      .maybeSingle();

    if (!booking || booking.status === 'cancelled' || booking.status === 'completed' || booking.muted_reminders) {
      await supabase
        .from('scheduled_reminders')
        .update({ status: 'cancelled' })
        .eq('id', rem.id);
      skippedCancelled++;
      continue;
    }

    try {
      const title = `Keystone: ${booking.title || booking.partner_id}`;
      const body = `Appointment at ${booking.start_time}. Open Keystone for directions or arrival status.`;

      if (rem.channel === 'email' && booking.organizer_email) {
        await sendResendEmail({
          to: booking.organizer_email,
          subject: title,
          text: body,
          html: `<p>${body}</p>`,
        });
      }

      await supabase
        .from('scheduled_reminders')
        .update({ status: 'sent', sent_at: new Date().toISOString(), attempts: rem.attempts + 1 })
        .eq('id', rem.id);

      await supabase.from('reminder_delivery_logs').insert({
        id: `rdl_${crypto.randomUUID().slice(0, 10)}`,
        reminder_id: rem.id,
        channel: rem.channel,
        status: 'sent',
        provider_response: 'ok',
      });
      sent++;
    } catch (err) {
      const nextAttempts = (rem.attempts || 0) + 1;
      await supabase
        .from('scheduled_reminders')
        .update({
          attempts: nextAttempts,
          status: nextAttempts >= 3 ? 'failed' : 'pending',
          last_error: err?.message || 'Transient send failure',
        })
        .eq('id', rem.id);
      retried++;
    }
  }

  return res.status(200).json({ processed: (dueReminders || []).length, sent, skippedCancelled, retried });
}
