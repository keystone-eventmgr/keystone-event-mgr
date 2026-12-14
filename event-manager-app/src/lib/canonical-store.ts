/**
 * Canonical Event Model, Shared Date Context & Unified Calendar Cache
 *
 * Establishes one source of truth for dates, event records, loading/error states,
 * and per-date invalidation across Calendar, Dashboard, Map, Notifications,
 * Chatbot, and Work-Order Modal.
 */

import { getSystemToday } from './calendar-views.ts';
import { dbCrud } from './supabase-crud.ts';

function formatDateISO(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  const next = new Date(y, (m || 1) - 1, (d || 1) + days);
  return formatDateISO(next);
}

export type CanonicalEventStatus =
  | 'confirmed'
  | 'pending'
  | 'unassigned'
  | 'cancelled'
  | 'completed';

export type PaymentState = 'unpaid' | 'deposit_paid' | 'paid' | 'overdue';

export type ResourceCategory = 'people' | 'equipment' | 'vehicles' | 'vendors';

export interface CanonicalEventRecord {
  eventId: string;
  title: string;
  clientOrRequester: string;
  venue: string;
  localTimezone: string; // IANA timezone, e.g. 'Asia/Kolkata'
  startTimestamp: string; // ISO 8601
  endTimestamp: string; // ISO 8601
  date: string; // YYYY-MM-DD in localTimezone
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  serviceCategory: string;
  status: CanonicalEventStatus;
  assignedProviderOrTeam: string;
  resourceType: ResourceCategory;
  paymentState: PaymentState;
  sourceRecord: 'booking' | 'request' | 'work_order' | 'seed';
  lastUpdatedAt: string;
  travelMinutes: number;
  bufferMinutes: number;
  price?: number;
  notes?: string;
}

export interface CalendarWorkOrder {
  id: string;
  eventId: string;
  title: string;
  assignee: string;
  resourceType: ResourceCategory;
  status: 'assigned' | 'unassigned' | 'dispatched' | 'completed';
  date: string;
}

export interface CalendarAvailabilitySlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'open' | 'blocked';
  label: string;
}

export interface CalendarClash {
  id: string;
  date: string;
  reason: string;
  severity: 'high' | 'medium';
  affectedEventIds: string[];
  recommendedResolution: string;
}

export interface CalendarRequestItem {
  id: string;
  title: string;
  requester: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  serviceCategory: string;
  budget: number;
  status: 'open' | 'quoted' | 'accepted' | 'declined';
  deadline: string;
}

export interface CalendarSnapshot {
  selectedDate: string;
  events: CanonicalEventRecord[];
  requests: CalendarRequestItem[];
  workOrders: CalendarWorkOrder[];
  availability: CalendarAvailabilitySlot[];
  clashes: CalendarClash[];
  lastUpdatedAt: string;
}

export type HydrationStatus = 'idle' | 'loading' | 'success' | 'error';

export interface CalendarQueryState {
  status: HydrationStatus;
  error: string | null;
  snapshot: CalendarSnapshot | null;
  lastUpdatedAt: string | null;
}

let sharedSelectedDate: string = formatDateISO(getSystemToday());
const dateListeners = new Set<(date: string) => void>();

const dateCache = new Map<string, CalendarSnapshot>();
let cachedAllEvents: CanonicalEventRecord[] | null = null;
let cachedClashes: CalendarClash[] | null = null;
let cachedRawTimestamp: string | null = null;
const cacheListeners = new Set<() => void>();
let currentQueryState: CalendarQueryState = {
  status: 'idle',
  error: null,
  snapshot: null,
  lastUpdatedAt: null,
};

let simulateNextFailure = false;

export function setSimulateCalendarFailure(fail: boolean): void {
  simulateNextFailure = fail;
}

export function getSelectedDate(): string {
  return sharedSelectedDate;
}

export function setSelectedDate(date: string): void {
  if (!date || date === sharedSelectedDate) return;
  sharedSelectedDate = date;
  for (const fn of dateListeners) {
    fn(date);
  }
}

export function subscribeSelectedDate(fn: (date: string) => void): () => void {
  dateListeners.add(fn);
  return () => {
    dateListeners.delete(fn);
  };
}

export function getCalendarQueryState(): CalendarQueryState {
  return currentQueryState;
}

export function subscribeCalendarCache(fn: () => void): () => void {
  cacheListeners.add(fn);
  return () => {
    cacheListeners.delete(fn);
  };
}

function notifyCacheListeners(): void {
  for (const fn of cacheListeners) {
    fn();
  }
}

function buildSeedEventsForDate(today: string): CanonicalEventRecord[] {
  const nowIso = new Date().toISOString();
  const d1 = addDaysISO(today, 1);
  const d2 = addDaysISO(today, 2);

  return [
    {
      eventId: 'evt-101',
      title: 'Executive Offsite AV Setup',
      clientOrRequester: 'Orion Labs',
      venue: 'Indiranagar Summit Hall, Bengaluru',
      localTimezone: 'Asia/Kolkata',
      startTimestamp: `${today}T09:00:00+05:30`,
      endTimestamp: `${today}T12:00:00+05:30`,
      date: today,
      startTime: '09:00',
      endTime: '12:00',
      serviceCategory: 'Audio & Visual',
      status: 'confirmed',
      assignedProviderOrTeam: 'Northwind Crew A (Lead: Arjun)',
      resourceType: 'people',
      paymentState: 'deposit_paid',
      sourceRecord: 'booking',
      lastUpdatedAt: nowIso,
      travelMinutes: 25,
      bufferMinutes: 30,
      price: 96000,
      notes: 'Stage backdrop + 2 wireless handheld mics.',
    },
    {
      eventId: 'evt-102',
      title: 'Product Launch Livestream',
      clientOrRequester: 'Kestrel Group',
      venue: 'Whitefield Tech Park, Bengaluru',
      localTimezone: 'Asia/Kolkata',
      startTimestamp: `${today}T14:00:00+05:30`,
      endTimestamp: `${today}T17:30:00+05:30`,
      date: today,
      startTime: '14:00',
      endTime: '17:30',
      serviceCategory: 'Live Streaming',
      status: 'pending',
      assignedProviderOrTeam: 'Unassigned',
      resourceType: 'equipment',
      paymentState: 'unpaid',
      sourceRecord: 'booking',
      lastUpdatedAt: nowIso,
      travelMinutes: 45,
      bufferMinutes: 30,
      price: 160000,
      notes: 'Awaiting client sign-off on 4K switcher rig.',
    },
    {
      eventId: 'evt-103',
      title: 'Cross-City Keynote Rigging',
      clientOrRequester: 'Harbor Legal',
      venue: 'BKC Convention Center, Mumbai',
      localTimezone: 'Asia/Kolkata',
      startTimestamp: `${d1}T10:30:00+05:30`,
      endTimestamp: `${d1}T15:00:00+05:30`,
      date: d1,
      startTime: '10:30',
      endTime: '15:00',
      serviceCategory: 'Stage & Lighting',
      status: 'unassigned',
      assignedProviderOrTeam: 'Unassigned',
      resourceType: 'vehicles',
      paymentState: 'overdue',
      sourceRecord: 'work_order',
      lastUpdatedAt: nowIso,
      travelMinutes: 60,
      bufferMinutes: 45,
      price: 144000,
    },
    {
      eventId: 'evt-104',
      title: 'Annual Gala Sound & Stage',
      clientOrRequester: 'Meridian Partners',
      venue: 'JW Marriott, Bengaluru',
      localTimezone: 'Asia/Kolkata',
      startTimestamp: `${d2}T18:00:00+05:30`,
      endTimestamp: `${d2}T22:00:00+05:30`,
      date: d2,
      startTime: '18:00',
      endTime: '22:00',
      serviceCategory: 'Audio & Visual',
      status: 'confirmed',
      assignedProviderOrTeam: 'Signal AV Vendor Team',
      resourceType: 'vendors',
      paymentState: 'paid',
      sourceRecord: 'booking',
      lastUpdatedAt: nowIso,
      travelMinutes: 30,
      bufferMinutes: 30,
      price: 210000,
    },
  ];
}

export function detectClashesForEvents(
  events: CanonicalEventRecord[]
): CalendarClash[] {
  const clashes: CalendarClash[] = [];
  const byDate = new Map<string, CanonicalEventRecord[]>();
  for (const ev of events) {
    if (ev.status === 'cancelled') continue;
    const list = byDate.get(ev.date) || [];
    list.push(ev);
    byDate.set(ev.date, list);
  }

  for (const [date, dayEvents] of byDate.entries()) {
    const sorted = [...dayEvents].sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    for (let i = 0; i < sorted.length - 1; i++) {
      const curr = sorted[i];
      const next = sorted[i + 1];
      const currEndMin = toMinutes(curr.endTime);
      const nextStartMin = toMinutes(next.startTime);
      if (currEndMin > nextStartMin) {
        clashes.push({
          id: `clash-${curr.eventId}-${next.eventId}`,
          date,
          reason: `Time overlap between "${curr.title}" (${curr.startTime}-${curr.endTime}) and "${next.title}" (${next.startTime}-${next.endTime})`,
          severity: 'high',
          affectedEventIds: [curr.eventId, next.eventId],
          recommendedResolution: `Shift "${next.title}" start to ${fromMinutes(currEndMin + next.bufferMinutes + next.travelMinutes)}`,
        });
      } else if (currEndMin + next.travelMinutes > nextStartMin) {
        clashes.push({
          id: `travel-${curr.eventId}-${next.eventId}`,
          date,
          reason: `Tight travel/buffer gap (${nextStartMin - currEndMin}m available vs ${next.travelMinutes}m travel needed) before "${next.title}"`,
          severity: 'medium',
          affectedEventIds: [curr.eventId, next.eventId],
          recommendedResolution: `Assign separate crew or shift "${next.title}" by 30 mins`,
        });
      }
    }
  }
  return clashes;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export async function loadCalendarSnapshot(
  targetDate: string = sharedSelectedDate,
  forceRefresh = false
): Promise<CalendarSnapshot> {
  if (!forceRefresh && dateCache.has(targetDate)) {
    const cached = dateCache.get(targetDate)!;
    if (
      currentQueryState.status !== 'success' ||
      currentQueryState.snapshot?.selectedDate !== targetDate ||
      currentQueryState.lastUpdatedAt !== cached.lastUpdatedAt
    ) {
      currentQueryState = {
        status: 'success',
        error: null,
        snapshot: cached,
        lastUpdatedAt: cached.lastUpdatedAt,
      };
      notifyCacheListeners();
    }
    return cached;
  }

  const needsNetworkFetch = forceRefresh || cachedAllEvents === null;
  if (needsNetworkFetch) {
    currentQueryState = {
      status: 'loading',
      error: null,
      snapshot: currentQueryState.snapshot,
      lastUpdatedAt: currentQueryState.lastUpdatedAt,
    };
    notifyCacheListeners();
  }

  try {
    if (simulateNextFailure) {
      simulateNextFailure = false;
      throw new Error('Unable to sync calendar data. Please check your connection and retry.');
    }

    const today = formatDateISO(getSystemToday());
    let allEvents = cachedAllEvents;
    let clashes = cachedClashes;
    let nowIso = cachedRawTimestamp || new Date().toISOString();

    if (needsNetworkFetch || !allEvents || !clashes) {
      const seedEvents = buildSeedEventsForDate(today);
      const bookings = await dbCrud.listBookings();
      nowIso = new Date().toISOString();

      const mappedBookings: CanonicalEventRecord[] = bookings.map((b) => {
        const dateStr =
          b.date instanceof Date
            ? formatDateISO(b.date)
            : typeof b.date === 'string'
            ? String(b.date).slice(0, 10)
            : today;
        const startTime = b.startTime || '10:00';
        const endTime = b.endTime || '13:00';
        const status: CanonicalEventStatus =
          b.status === 'cancelled'
            ? 'cancelled'
            : b.status === 'pending'
            ? 'pending'
            : b.status === 'completed'
            ? 'completed'
            : 'confirmed';

        return {
          eventId: b.id,
          title: b.title || 'Event Service',
          clientOrRequester: b.organizerName || 'Client',
          venue: b.location || 'Bengaluru Venue',
          localTimezone: b.timeZone || 'Asia/Kolkata',
          startTimestamp: b.startAtUtc || `${dateStr}T${startTime}:00+05:30`,
          endTimestamp: b.endAtUtc || `${dateStr}T${endTime}:00+05:30`,
          date: dateStr,
          startTime,
          endTime,
          serviceCategory: b.title || 'Event Production',
          status,
          assignedProviderOrTeam: 'Northwind Crew',
          resourceType: 'people',
          paymentState: status === 'confirmed' ? 'deposit_paid' : 'unpaid',
          sourceRecord: 'booking',
          lastUpdatedAt: nowIso,
          travelMinutes: 30,
          bufferMinutes: 30,
          price: b.totalAmount,
        };
      });

      const eventMap = new Map<string, CanonicalEventRecord>();
      for (const ev of [...seedEvents, ...mappedBookings]) {
        eventMap.set(ev.eventId, ev);
      }
      allEvents = Array.from(eventMap.values());
      clashes = detectClashesForEvents(allEvents);
      cachedAllEvents = allEvents;
      cachedClashes = clashes;
      cachedRawTimestamp = nowIso;
    }

    const requests: CalendarRequestItem[] = [
      {
        id: 'req-401',
        title: 'Stage Lighting & Truss',
        requester: 'Apex Biotech',
        date: targetDate,
        startTime: '13:00',
        endTime: '16:00',
        venue: 'Manyata Tech Park, Bengaluru',
        serviceCategory: 'Stage & Lighting',
        budget: 82000,
        status: 'open',
        deadline: addDaysISO(today, 1),
      },
      {
        id: 'req-402',
        title: 'Corporate Townhall Audio',
        requester: 'Veridian FinTech',
        date: addDaysISO(today, 1),
        startTime: '09:30',
        endTime: '12:30',
        venue: 'MG Road, Bengaluru',
        serviceCategory: 'Audio & Visual',
        budget: 64000,
        status: 'open',
        deadline: addDaysISO(today, 2),
      },
    ];

    const workOrders: CalendarWorkOrder[] = allEvents.map((ev) => ({
      id: `wo-${ev.eventId}`,
      eventId: ev.eventId,
      title: ev.title,
      assignee: ev.assignedProviderOrTeam,
      resourceType: ev.resourceType,
      status: ev.status === 'unassigned' ? 'unassigned' : 'assigned',
      date: ev.date,
    }));

    const availability: CalendarAvailabilitySlot[] = [
      {
        id: `slot-${targetDate}-1`,
        date: targetDate,
        startTime: '12:30',
        endTime: '14:00',
        status: 'open',
        label: 'Open 90m window',
      },
      {
        id: `slot-${targetDate}-2`,
        date: targetDate,
        startTime: '18:00',
        endTime: '21:00',
        status: 'open',
        label: 'Open evening slot',
      },
    ];

    const snapshot: CalendarSnapshot = {
      selectedDate: targetDate,
      events: allEvents,
      requests,
      workOrders,
      availability,
      clashes,
      lastUpdatedAt: nowIso,
    };

    dateCache.set(targetDate, snapshot);
    currentQueryState = {
      status: 'success',
      error: null,
      snapshot,
      lastUpdatedAt: nowIso,
    };
    notifyCacheListeners();
    return snapshot;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to load calendar snapshot';
    currentQueryState = {
      status: 'error',
      error: message,
      snapshot: null,
      lastUpdatedAt: currentQueryState.lastUpdatedAt,
    };
    notifyCacheListeners();
    throw err;
  }
}

export async function invalidateAndRefetchDate(
  affectedDate: string = sharedSelectedDate
): Promise<CalendarSnapshot> {
  dateCache.delete(affectedDate);
  cachedAllEvents = null;
  cachedClashes = null;
  return loadCalendarSnapshot(affectedDate, true);
}

export function getCachedSnapshot(date: string = sharedSelectedDate): CalendarSnapshot | null {
  return dateCache.get(date) || currentQueryState.snapshot;
}

export function clearCalendarCache(): void {
  dateCache.clear();
  cachedAllEvents = null;
  cachedClashes = null;
  cachedRawTimestamp = null;
  currentQueryState = {
    status: 'idle',
    error: null,
    snapshot: null,
    lastUpdatedAt: null,
  };
}
