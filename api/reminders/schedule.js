/**
 * Vercel Serverless Function: POST /api/reminders/schedule
 * Cancels existing pending reminders for a booking and recreates them on create/edit.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization || '';
  if (secret && authHeader !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { bookingId, userId, status, reminders } = req.body || {};
  if (!bookingId || !userId) {
    return res.status(400).json({ error: 'bookingId and userId are required' });
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Reminder scheduler database not configured' });
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  // Always cancel prior pending reminders for this booking (idempotent edit/cancel)
  await supabase
    .from('scheduled_reminders')
    .update({ status: 'cancelled' })
    .eq('booking_id', bookingId)
    .eq('status', 'pending');

  if (status === 'cancelled' || status === 'completed' || !Array.isArray(reminders) || reminders.length === 0) {
    return res.status(200).json({ cancelledExisting: true, scheduledCount: 0 });
  }

  const rows = reminders.map((r) => ({
    id: `rem_${crypto.randomUUID().slice(0, 10)}`,
    booking_id: bookingId,
    user_id: userId,
    step_type: r.stepType,
    channel: r.channel || 'push',
    scheduled_at_utc: r.scheduledAtUtc,
    status: 'pending',
    idempotency_key: r.idempotencyKey,
  }));

  const { error } = await supabase
    .from('scheduled_reminders')
    .upsert(rows, { onConflict: 'idempotency_key' });

  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ cancelledExisting: true, scheduledCount: rows.length });
}
