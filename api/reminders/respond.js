/**
 * Vercel Serverless Function: POST /api/reminders/respond
 * Handles user responses from notifications or the booking page:
 * - "on_my_way": cancels all remaining pending reminders for the booking
 * - "running_late": notifies the organizer with chosen delay (5, 10, or 15 min)
 */
import { createClient } from '@supabase/supabase-js';
import { sendResendEmail } from '../push/send.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { bookingId, action, delayMinutes } = req.body || {};
  if (!bookingId || !action) {
    return res.status(400).json({ error: 'bookingId and action are required' });
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Reminder response service not configured' });
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  if (action === 'on_my_way') {
    await supabase
      .from('scheduled_reminders')
      .update({ status: 'acknowledged' })
      .eq('booking_id', bookingId)
      .eq('status', 'pending');
    return res.status(200).json({ acknowledged: true, cancelledRemaining: true });
  }

  if (action === 'running_late') {
    const mins = [5, 10, 15].includes(Number(delayMinutes)) ? Number(delayMinutes) : 10;
    const { data: booking } = await supabase
      .from('bookings')
      .select('title, partner_id, start_time, organizer_email')
      .eq('id', bookingId)
      .maybeSingle();

    const msg = `Running ~${mins} minutes late for ${booking?.title || booking?.partner_id || 'appointment'} (${booking?.start_time || ''}).`;
    if (booking?.organizer_email) {
      await sendResendEmail({
        to: booking.organizer_email,
        subject: `Delay update: ${booking.title || booking.partner_id}`,
        text: msg,
        html: `<p>${msg}</p>`,
      });
    }
    return res.status(200).json({ notifiedOrganizer: true, delayMinutes: mins, message: msg });
  }

  return res.status(400).json({ error: 'Unsupported action' });
}
