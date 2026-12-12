/**
 * Shared Calendar Views, Date Range, Past-Date Read-Only & Service Vertical Helpers
 * Ensures consistent behavior across Today, Week, Month, Full List, and Date Range views.
 */
import type { AvailabilitySlot, Booking, ServiceRequest } from '../types/index.ts';
import type { ConflictRecord } from './conflicts.ts';
import { EVENT_SERVICE_CATEGORIES } from './services.ts';

export type CalendarViewMode = 'today' | 'week' | 'month' | 'full_list' | 'date_range';

/**
 * Returns the current global system date (normalized to local midnight) as per the user's region/timezone.
 */
export function getSystemToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** @deprecated Use getSystemToday() for live regional system date */
export const REFERENCE_TODAY = getSystemToday();

export interface CalendarViewOption {
  key: CalendarViewMode;
  label: string;
}

export const CALENDAR_VIEW_OPTIONS: CalendarViewOption[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'full_list', label: 'Full List' },
  { key: 'date_range', label: 'Select From Date – To Date' },
];

export interface VerticalBreakdownItem {
  vertical: string;
  icon: string;
  bookedCount: number;
  availableCount: number;
  pendingCount: number;
}

export interface DayEntriesSummary {
  date: Date;
  dateKey: string;
  isPast: boolean;
  isToday: boolean;
  bookings: Booking[];
  slots: AvailabilitySlot[];
  incomingRequests: ServiceRequest[];
  workOrders: ServiceRequest[];
  pendingRequests: ServiceRequest[];
  conflicts: ConflictRecord[];
  verticals: VerticalBreakdownItem[];
}

export function normalizeDateStart(d: Date | string | number): Date {
  const raw = d instanceof Date ? d : new Date(d);
  return new Date(raw.getFullYear(), raw.getMonth(), raw.getDate());
}

export function isSameCalendarDay(d1: Date | string | number, d2: Date | string | number): boolean {
  const a = normalizeDateStart(d1);
  const b = normalizeDateStart(d2);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isPastCalendarDate(
  date: Date | string | number,
  today: Date = getSystemToday()
): boolean {
  const target = normalizeDateStart(date);
  const ref = normalizeDateStart(today);
  return target.getTime() < ref.getTime();
}

export function toDateKey(date: Date | string | number): string {
  const d = normalizeDateStart(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDisplayDateDDMMYYYY(date: Date | string | number): string {
  const d = normalizeDateStart(date);
  return d.toLocaleDateString(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Returns the Sunday–Saturday week bounds containing the given date.
 */
export function getWeekBoundsForDate(date: Date | string | number): { start: Date; end: Date } {
  const d = normalizeDateStart(date);
  const dayOfWeek = d.getDay(); // 0 (Sun) - 6 (Sat)
  const start = new Date(d);
  start.setDate(d.getDate() - dayOfWeek);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start, end };
}

/**
 * Finds the latest scheduled appointment date (confirmed or pending bookings,
 * plus open/active incoming requests and work orders) on or after `today`.
 */
export function getLastAppointmentDate(
  bookings: Booking[],
  requests: ServiceRequest[],
  today: Date = getSystemToday()
): Date | null {
  const ref = normalizeDateStart(today);
  let latest: Date | null = null;

  for (const b of bookings) {
    if (b.status === 'cancelled') continue;
    const d = normalizeDateStart(b.date);
    if (d.getTime() >= ref.getTime() && (!latest || d.getTime() > latest.getTime())) {
      latest = d;
    }
  }

  for (const r of requests) {
    if (r.status === 'rejected') continue;
    const d = normalizeDateStart(r.date);
    if (d.getTime() >= ref.getTime() && (!latest || d.getTime() > latest.getTime())) {
      latest = d;
    }
  }

  return latest;
}

/**
 * Returns [startDate, endDate] inclusive for each of the 5 calendar views.
 */
export function getDateRangeForView(
  mode: CalendarViewMode,
  customFrom?: Date,
  customTo?: Date,
  anchorDate: Date = getSystemToday(),
  fullListEndDate?: Date | null
): { start: Date; end: Date } {
  const base = normalizeDateStart(anchorDate);
  switch (mode) {
    case 'today':
      return { start: base, end: base };
    case 'week': {
      const end = new Date(base);
      end.setDate(end.getDate() + 6);
      return { start: base, end };
    }
    case 'month': {
      const start = new Date(base.getFullYear(), base.getMonth(), 1);
      const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      return { start, end };
    }
    case 'full_list': {
      const defaultEnd = new Date(base);
      defaultEnd.setDate(defaultEnd.getDate() + 90);
      if (fullListEndDate) {
        const customEnd = normalizeDateStart(fullListEndDate);
        if (customEnd.getTime() > defaultEnd.getTime()) {
          return { start: base, end: customEnd };
        }
      }
      return { start: base, end: defaultEnd };
    }
    case 'date_range': {
      const from = customFrom ? normalizeDateStart(customFrom) : base;
      const to = customTo ? normalizeDateStart(customTo) : new Date(base.getFullYear(), base.getMonth(), base.getDate() + 7);
      if (from.getTime() <= to.getTime()) {
        return { start: from, end: to };
      }
      return { start: to, end: from };
    }
  }
}

export interface CoreVerticalDefinition {
  key: string;
  label: string;
  icon: string;
  keywords: string[];
}

/**
 * All service verticals covered across the platform, including the 8 primary industry categories
 * and key event verticals (Photography, Videography, Flower Decoration, DJ, Catering, Beauty Services, etc.)
 */
export const CORE_SERVICE_VERTICALS: CoreVerticalDefinition[] = [
  { key: 'photography', label: 'Photography', icon: '📸', keywords: ['photo', 'photography', 'camera', 'headshot'] },
  { key: 'videography', label: 'Videography', icon: '🎥', keywords: ['video', 'videography', 'stream', 'broadcast', 'film'] },
  { key: 'flower_decor', label: 'Flower Decoration', icon: '💐', keywords: ['flower', 'floral', 'decor', 'styling', 'centerpiece'] },
  { key: 'dj', label: 'DJ', icon: '🎧', keywords: ['dj', 'music', 'entertainment', 'talent', 'sound', 'audio', 'av'] },
  { key: 'catering', label: 'Catering', icon: '🍽️', keywords: ['cater', 'food', 'beverage', 'bar', 'hospitality', 'culinary'] },
  { key: 'beauty', label: 'Beauty Services', icon: '💄', keywords: ['beauty', 'makeup', 'hair', 'styling', 'grooming'] },
  ...EVENT_SERVICE_CATEGORIES.map((cat) => ({
    key: `cat_${cat.key}`,
    label: cat.title,
    icon: cat.icon,
    keywords: [
      cat.title.toLowerCase(),
      ...cat.services.map((s) => s.name.toLowerCase()),
    ],
  })),
];

function matchesVertical(text: string, v: CoreVerticalDefinition): boolean {
  const lower = text.toLowerCase();
  return v.keywords.some((kw) => lower.includes(kw));
}

export function buildDayEntriesSummary(
  date: Date,
  bookings: Booking[],
  slots: AvailabilitySlot[],
  requests: ServiceRequest[],
  conflicts: ConflictRecord[],
  today: Date = getSystemToday()
): DayEntriesSummary {
  const target = normalizeDateStart(date);
  const dayBookings = bookings.filter((b) => isSameCalendarDay(b.date, target) && b.status !== 'cancelled');
  const daySlots = slots.filter((s) => isSameCalendarDay(s.date, target));
  const dayRequests = requests.filter((r) => isSameCalendarDay(r.date, target));
  const incomingRequests = dayRequests.filter((r) => r.type !== 'work_order');
  const workOrders = dayRequests.filter((r) => r.type === 'work_order');
  const pendingRequests = dayRequests.filter((r) => r.status === 'open');
  const dayConflicts = conflicts.filter((c) => isSameCalendarDay(c.date, target) && !c.resolved);

  const verticals: VerticalBreakdownItem[] = CORE_SERVICE_VERTICALS.map((v) => {
    const bookedCount = dayBookings.filter((b) =>
      matchesVertical(`${b.partnerId} ${b.providerId}`, v)
    ).length;
    const pendingCount = pendingRequests.filter((r) =>
      matchesVertical(`${r.serviceName} ${r.category || ''} ${r.message}`, v)
    ).length;
    return {
      vertical: v.label,
      icon: v.icon,
      bookedCount,
      availableCount: daySlots.length,
      pendingCount,
    };
  });

  return {
    date: target,
    dateKey: toDateKey(target),
    isPast: isPastCalendarDate(target, today),
    isToday: isSameCalendarDay(target, today),
    bookings: dayBookings,
    slots: daySlots,
    incomingRequests,
    workOrders,
    pendingRequests,
    conflicts: dayConflicts,
    verticals,
  };
}

/**
 * Generates an ordered list of DayEntriesSummary for a date range [start, end] inclusive.
 * For Full List or large ranges, if `onlyWithEntries` is true, returns only days that have bookings, slots, requests, or conflicts.
 */
export function buildRangeEntries(
  start: Date,
  end: Date,
  bookings: Booking[],
  slots: AvailabilitySlot[],
  requests: ServiceRequest[],
  conflicts: ConflictRecord[],
  options: { onlyWithEntries?: boolean; includePastInFullList?: boolean } = {}
): DayEntriesSummary[] {
  const s = normalizeDateStart(start);
  const e = normalizeDateStart(end);
  const results: DayEntriesSummary[] = [];

  if (options.includePastInFullList) {
    // Collect all unique dates from bookings/slots/requests that are before `s`
    const allDates = new Map<string, Date>();
    [...bookings, ...slots, ...requests].forEach((item) => {
      const d = normalizeDateStart(item.date);
      if (d.getTime() < s.getTime()) {
        allDates.set(toDateKey(d), d);
      }
    });
    const sortedPast = Array.from(allDates.values()).sort((a, b) => a.getTime() - b.getTime());
    sortedPast.forEach((d) => {
      const summary = buildDayEntriesSummary(d, bookings, slots, requests, conflicts);
      if (
        !options.onlyWithEntries ||
        summary.bookings.length > 0 ||
        summary.slots.length > 0 ||
        summary.incomingRequests.length > 0 ||
        summary.workOrders.length > 0
      ) {
        results.push(summary);
      }
    });
  }

  const cursor = new Date(s);
  let guard = 0;
  while (cursor.getTime() <= e.getTime() && guard < 1096) {
    const summary = buildDayEntriesSummary(cursor, bookings, slots, requests, conflicts);
    if (
      !options.onlyWithEntries ||
      summary.bookings.length > 0 ||
      summary.slots.length > 0 ||
      summary.incomingRequests.length > 0 ||
      summary.workOrders.length > 0 ||
      summary.conflicts.length > 0
    ) {
      results.push(summary);
    }
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }

  return results;
}
