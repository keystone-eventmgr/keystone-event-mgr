/**
 * Phase 1: RFC 5545 .ics Generator & External Calendar Links (Apple, Google, Outlook)
 * Supports IANA time zones (e.g. Asia/Kolkata), UTC conversion, stable UID, SEQUENCE,
 * VALARM reminders, deep links, and STATUS:CANCELLED updates.
 */
import type { Booking } from '../types/index.ts';

export const DEFAULT_TIME_ZONE = 'Asia/Kolkata';
export const APP_BASE_URL = 'https://keystoneeventmgr-po52.vercel.app';

export interface IcsBuildOptions {
  includeAlarms?: boolean;
  alarmMinutesBefore?: number[];
  includePrivateNotes?: boolean;
  baseUrl?: string;
}

/**
 * Converts a local calendar date + "HH:MM" in a given IANA time zone into an exact UTC Date.
 * Uses Intl.DateTimeFormat so DST & regional offsets (e.g., Asia/Kolkata +05:30, America/New_York -05:00/-04:00)
 * are resolved accurately without external timezone libraries.
 */
export function zonedTimeToUtcDate(
  dateInput: Date | string,
  timeStr: string,
  timeZone: string = DEFAULT_TIME_ZONE
): Date {
  const raw = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const year = raw.getFullYear();
  const month = raw.getMonth() + 1;
  const day = raw.getDate();
  const [hh, mm] = (timeStr || '09:00').split(':').map((n) => parseInt(n, 10) || 0);

  // Start with a UTC guess matching wall-clock digits
  const utcGuess = Date.UTC(year, month - 1, day, hh, mm, 0);

  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = dtf.formatToParts(new Date(utcGuess));
    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== 'literal') {
        map[p.type] = parseInt(p.value, 10);
      }
    }
    const tzHour = map.hour === 24 ? 0 : map.hour;
    const asIfUtc = Date.UTC(map.year, map.month - 1, map.day, tzHour, map.minute, map.second);
    const offsetMs = asIfUtc - utcGuess;
    return new Date(utcGuess - offsetMs);
  } catch {
    return new Date(utcGuess);
  }
}

export function formatIcsUtc(date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mi = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  chunks.push(line.slice(0, 75));
  let idx = 75;
  while (idx < line.length) {
    chunks.push(' ' + line.slice(idx, idx + 74));
    idx += 74;
  }
  return chunks.join('\r\n');
}

export function getBookingUid(booking: Pick<Booking, 'id' | 'icsUid'>): string {
  return booking.icsUid || `booking-${booking.id}@keystoneeventmgr.app`;
}

export function getBookingUtcBounds(booking: Booking): { startUtc: Date; endUtc: Date; timeZone: string } {
  const timeZone = booking.timeZone || DEFAULT_TIME_ZONE;
  const startUtc = booking.startAtUtc
    ? new Date(booking.startAtUtc)
    : zonedTimeToUtcDate(booking.date, booking.startTime, timeZone);
  const endUtc = booking.endAtUtc
    ? new Date(booking.endAtUtc)
    : zonedTimeToUtcDate(booking.date, booking.endTime, timeZone);
  return { startUtc, endUtc, timeZone };
}

export function buildBookingVEventLines(
  booking: Booking,
  options: IcsBuildOptions = {}
): string[] {
  const {
    includeAlarms = true,
    alarmMinutesBefore = [1440, 30],
    includePrivateNotes = true,
    baseUrl = APP_BASE_URL,
  } = options;

  const { startUtc, endUtc, timeZone } = getBookingUtcBounds(booking);
  const uid = getBookingUid(booking);
  const sequence = booking.sequence ?? 0;
  const summary = booking.title || `${booking.partnerId} (${booking.startTime}–${booking.endTime})`;
  const location = booking.location || 'Event Venue (see Keystone)';
  const deepLink = `${baseUrl}/calendar?bookingId=${encodeURIComponent(booking.id)}`;
  const status =
    booking.status === 'cancelled'
      ? 'CANCELLED'
      : booking.status === 'pending'
      ? 'TENTATIVE'
      : 'CONFIRMED';

  const descParts = [
    `Keystone Appointment: ${summary}`,
    `Time Zone: ${timeZone}`,
    `Open in Keystone: ${deepLink}`,
  ];
  if (includePrivateNotes && booking.checklist && booking.checklist.length > 0) {
    descParts.push(`Checklist: ${booking.checklist.join(', ')}`);
  }

  const lines: string[] = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtc(booking.updatedAt instanceof Date ? booking.updatedAt : new Date(booking.updatedAt || Date.now()))}`,
    `DTSTART:${formatIcsUtc(startUtc)}`,
    `DTEND:${formatIcsUtc(endUtc)}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${status}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    `URL:${deepLink}`,
    `X-KEYSTONE-TZ:${timeZone}`,
  ];

  if (booking.organizerEmail) {
    const cn = booking.organizerName ? `;CN=${escapeIcsText(booking.organizerName)}` : '';
    lines.push(`ORGANIZER${cn}:mailto:${booking.organizerEmail}`);
  }

  if (includeAlarms && status !== 'CANCELLED') {
    for (const mins of alarmMinutesBefore) {
      const trigger = mins >= 1440 && mins % 1440 === 0
        ? `-P${mins / 1440}D`
        : `-PT${mins}M`;
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`Upcoming: ${summary}`)}`,
        `TRIGGER:${trigger}`,
        'END:VALARM'
      );
    }
  }

  lines.push('END:VEVENT');
  return lines;
}

/**
 * Builds a complete RFC 5545 VCALENDAR string for a single appointment.
 */
export function buildBookingIcs(
  booking: Booking,
  options: IcsBuildOptions = {}
): string {
  const method = booking.status === 'cancelled' ? 'CANCEL' : 'PUBLISH';
  const timeZone = booking.timeZone || DEFAULT_TIME_ZONE;
  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Keystone Event Manager//Calendar Integration//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    `X-WR-TIMEZONE:${timeZone}`,
  ];
  const eventLines = buildBookingVEventLines(booking, options);
  const allLines = [...header, ...eventLines, 'END:VCALENDAR'];
  return allLines.map(foldIcsLine).join('\r\n') + '\r\n';
}

/**
 * Builds a complete RFC 5545 VCALENDAR feed for multiple appointments (Phase 2 subscription).
 */
export function buildCalendarFeedIcs(
  bookings: Booking[],
  feedTitle = 'Keystone Schedule',
  options: IcsBuildOptions = {}
): string {
  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Keystone Event Manager//Private Feed//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(feedTitle)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
  ];
  const events = bookings.flatMap((b) =>
    buildBookingVEventLines(b, { ...options, includePrivateNotes: false })
  );
  return [...header, ...events, 'END:VCALENDAR'].map(foldIcsLine).join('\r\n') + '\r\n';
}

export function buildGoogleCalendarUrl(booking: Booking, baseUrl = APP_BASE_URL): string {
  const { startUtc, endUtc, timeZone } = getBookingUtcBounds(booking);
  const summary = booking.title || `${booking.partnerId} (${booking.startTime}–${booking.endTime})`;
  const location = booking.location || '';
  const deepLink = `${baseUrl}/calendar?bookingId=${encodeURIComponent(booking.id)}`;
  const details = `Keystone Appointment\nOpen in Keystone: ${deepLink}`;
  const dates = `${formatIcsUtc(startUtc)}/${formatIcsUtc(endUtc)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: summary,
    dates,
    details,
    location,
    ctz: timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildOutlookCalendarUrl(booking: Booking, baseUrl = APP_BASE_URL): string {
  const { startUtc, endUtc } = getBookingUtcBounds(booking);
  const summary = booking.title || `${booking.partnerId} (${booking.startTime}–${booking.endTime})`;
  const location = booking.location || '';
  const deepLink = `${baseUrl}/calendar?bookingId=${encodeURIComponent(booking.id)}`;
  const body = `Keystone Appointment\nOpen in Keystone: ${deepLink}`;
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: summary,
    startdt: startUtc.toISOString(),
    enddt: endUtc.toISOString(),
    body,
    location,
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function downloadIcsFile(filename: string, icsContent: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
