/**
 * Vercel Serverless Function: GET /api/calendar/<secret-token>.ics
 * Serves a private, read-only iCalendar feed for the token owner's appointments.
 * Omits sensitive notes and includes STATUS:CANCELLED for cancelled bookings.
 */
import { createClient } from '@supabase/supabase-js';

function formatIcsUtc(date) {
  const d = date instanceof Date ? date : new Date(date);
  return (
    d.getUTCFullYear() +
    String(d.getUTCMonth() + 1).padStart(2, '0') +
    String(d.getUTCDate()).padStart(2, '0') +
    'T' +
    String(d.getUTCHours()).padStart(2, '0') +
    String(d.getUTCMinutes()).padStart(2, '0') +
    String(d.getUTCSeconds()).padStart(2, '0') +
    'Z'
  );
}

function escapeIcs(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawToken = String(req.query?.token || '').replace(/\.ics$/i, '').trim();
  if (!rawToken || rawToken.length < 16) {
    return res.status(404).send('Invalid calendar feed token');
  }

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).send('Calendar feed service not configured');
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  const { data: tokenRow, error: tokenErr } = await supabase
    .from('calendar_feed_tokens')
    .select('user_id, revoked_at')
    .eq('token', rawToken)
    .is('revoked_at', null)
    .maybeSingle();

  if (tokenErr || !tokenRow) {
    return res.status(404).send('Calendar feed not found or revoked');
  }

  const { data: bookings, error: bkErr } = await supabase
    .from('bookings')
    .select('id, title, partner_id, location, date, start_time, end_time, time_zone, start_at_utc, end_at_utc, ics_uid, sequence, status, updated_at')
    .eq('provider_id', tokenRow.user_id)
    .order('date', { ascending: true });

  if (bkErr) {
    return res.status(500).send('Failed to load calendar feed');
  }

  const baseUrl = process.env.APP_BASE_URL || 'https://keystoneeventmgr-po52.vercel.app';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Keystone Event Manager//Private Feed//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Keystone Schedule',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
  ];

  for (const b of bookings || []) {
    const uid = b.ics_uid || `booking-${b.id}@keystoneeventmgr.app`;
    const summary = b.title || `${b.partner_id} (${b.start_time}–${b.end_time})`;
    const status =
      b.status === 'cancelled' ? 'CANCELLED' : b.status === 'pending' ? 'TENTATIVE' : 'CONFIRMED';
    const startUtc = b.start_at_utc ? new Date(b.start_at_utc) : new Date(`${b.date}T${b.start_time}:00Z`);
    const endUtc = b.end_at_utc ? new Date(b.end_at_utc) : new Date(`${b.date}T${b.end_time}:00Z`);
    const deepLink = `${baseUrl}/calendar?bookingId=${encodeURIComponent(b.id)}`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${formatIcsUtc(b.updated_at || new Date())}`,
      `DTSTART:${formatIcsUtc(startUtc)}`,
      `DTEND:${formatIcsUtc(endUtc)}`,
      `SEQUENCE:${b.sequence ?? 0}`,
      `STATUS:${status}`,
      `SUMMARY:${escapeIcs(summary)}`,
      `LOCATION:${escapeIcs(b.location || 'Event Venue (see Keystone)')}`,
      `DESCRIPTION:${escapeIcs(`Open in Keystone: ${deepLink}`)}`,
      `URL:${deepLink}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, max-age=300');
  return res.status(200).send(lines.join('\r\n') + '\r\n');
}
