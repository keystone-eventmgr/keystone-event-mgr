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
      const end = new Date(base);
      end.setDate(end.getDate() + 29);
      return { start: base, end };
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

function indexItemsByDateKey<T extends { date: Date | string | number }>(
  items: T[],
  predicate?: (item: T) => boolean
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (predicate && !predicate(item)) continue;
    const key = toDateKey(item.date);
    const bucket = map.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(key, [item]);
    }
  }
  return map;
}

function buildDaySummaryFromBuckets(
  date: Date,
  dateKey: string,
  dayBookings: Booking[],
  daySlots: AvailabilitySlot[],
  dayRequests: ServiceRequest[],
  dayConflicts: ConflictRecord[],
  today: Date,
  todayKey: string,
  todayTime: number
): DayEntriesSummary {
  const target = normalizeDateStart(date);
  const incomingRequests = dayRequests.filter((r) => r.type !== 'work_order');
  const workOrders = dayRequests.filter((r) => r.type === 'work_order');
  const pendingRequests = dayRequests.filter((r) => r.status === 'open');

  // Precompute lowercase searchable text once per item instead of per vertical.
  const bookingTexts = dayBookings.map((b) => `${b.partnerId} ${b.providerId}`.toLowerCase());
  const pendingTexts = pendingRequests.map((r) => `${r.serviceName} ${r.category || ''} ${r.message}`.toLowerCase());

  const verticals: VerticalBreakdownItem[] = CORE_SERVICE_VERTICALS.map((v) => {
    let bookedCount = 0;
    for (let i = 0; i < bookingTexts.length; i++) {
      if (v.keywords.some((kw) => bookingTexts[i].includes(kw))) bookedCount++;
    }
    let pendingCount = 0;
    for (let i = 0; i < pendingTexts.length; i++) {
      if (v.keywords.some((kw) => pendingTexts[i].includes(kw))) pendingCount++;
    }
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
    dateKey,
    isPast: target.getTime() < todayTime,
    isToday: dateKey === todayKey,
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
 * Indexes all records in O(N) once so multi-month / full-list views never freeze mobile JS threads.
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
  const today = getSystemToday();
  const todayKey = toDateKey(today);
  const todayTime = today.getTime();
  const results: DayEntriesSummary[] = [];

  // Single O(N) pass to bucket all records by YYYY-MM-DD key
  const bookingsMap = indexItemsByDateKey(bookings, (b) => b.status !== 'cancelled');
  const slotsMap = indexItemsByDateKey(slots);
  const requestsMap = indexItemsByDateKey(requests);
  const conflictsMap = indexItemsByDateKey(conflicts, (c) => !c.resolved);

  const pushIfIncluded = (d: Date, key: string) => {
    const dayBookings = bookingsMap.get(key) || [];
    const daySlots = slotsMap.get(key) || [];
    const dayRequests = requestsMap.get(key) || [];
    const dayConflicts = conflictsMap.get(key) || [];
    if (
      options.onlyWithEntries &&
      dayBookings.length === 0 &&
      daySlots.length === 0 &&
      dayRequests.length === 0 &&
      dayConflicts.length === 0
    ) {
      return;
    }
    results.push(
      buildDaySummaryFromBuckets(
        d,
        key,
        dayBookings,
        daySlots,
        dayRequests,
        dayConflicts,
        today,
        todayKey,
        todayTime
      )
    );
  };

  if (options.includePastInFullList) {
    const startTime = s.getTime();
    const pastKeys = new Map<string, Date>();
    const collectPast = (map: Map<string, { date: Date | string | number }[]>) => {
      map.forEach((_, key) => {
        if (pastKeys.has(key)) return;
        const [y, m, d] = key.split('-').map(Number);
        const dt = new Date(y, (m || 1) - 1, d || 1);
        if (dt.getTime() < startTime) pastKeys.set(key, dt);
      });
    };
    collectPast(bookingsMap);
    collectPast(slotsMap);
    collectPast(requestsMap);
    const sortedPast = Array.from(pastKeys.entries()).sort((a, b) => a[1].getTime() - b[1].getTime());
    for (let i = 0; i < sortedPast.length; i++) {
      pushIfIncluded(sortedPast[i][1], sortedPast[i][0]);
    }
  }

  const cursor = new Date(s);
  let guard = 0;
  while (cursor.getTime() <= e.getTime() && guard < 1096) {
    pushIfIncluded(new Date(cursor), toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }

  return results;
}
