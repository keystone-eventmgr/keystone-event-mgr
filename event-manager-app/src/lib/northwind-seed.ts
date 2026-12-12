/**
 * Deterministic Seed Data Generator for "Northwind Events" (user-001)
 * Generates 8–20 appointments per week (mix of confirmed/pending Bookings,
 * open Incoming Service Requests, Work Orders, and Availability Slots)
 * across random dates from December 2026 through December 2027.
 */
import type { AvailabilitySlot, Booking, ServiceRequest } from '../types/index.ts';

export interface StoredAvailabilitySeed extends AvailabilitySlot {
  id: string;
  userId: string;
}

export interface GeneratedNorthwindSeed {
  availability: StoredAvailabilitySeed[];
  bookings: Booking[];
  requests: ServiceRequest[];
  weeklyCounts: number[];
}

const NORTHWIND_USER_ID = 'user-001';

const CLIENT_EVENTS = [
  'Orion Labs Tech Summit',
  'Harbor Legal Annual Gala',
  'Kestrel Ventures Demo Day',
  'Indiranagar Wedding Reception',
  'Bengaluru Design Festival',
  'Apex Fintech Offsite',
  'Metro Arts & Culture Night',
  'Vanguard Product Launch',
  'Skyline Rooftop Engagement',
  'Summit Global Leadership Forum',
  'Crescent Bay Corporate Retreat',
  'Lotus Grand Sangeet Night',
  'Pulse Media Awards Ceremony',
  'Horizon Founders Dinner',
  'Emerald Garden Bridal Shower',
  'Zenith AI Conference',
];

const SERVICE_TEMPLATES = [
  { serviceName: 'Photography', category: 'Entertainment & Content', budget: 450 },
  { serviceName: 'Videography', category: 'Entertainment & Content', budget: 550 },
  { serviceName: 'Flower Decoration', category: 'Venue & Facilities', budget: 500 },
  { serviceName: 'DJ & Sound', category: 'Entertainment & Content', budget: 750 },
  { serviceName: 'Catering Services', category: 'Catering & Hospitality', budget: 800 },
  { serviceName: 'Beauty Services', category: 'Catering & Hospitality', budget: 350 },
  { serviceName: 'Audiovisual (AV) Services', category: 'Technical & Audiovisual', budget: 650 },
  { serviceName: 'Sound & Lighting', category: 'Technical & Audiovisual', budget: 550 },
  { serviceName: 'Event Planning', category: 'Planning & Strategy', budget: 500 },
  { serviceName: 'Venue Management', category: 'Venue & Facilities', budget: 600 },
  { serviceName: 'Security Services', category: 'Registration & Operations', budget: 400 },
  { serviceName: 'Live Streaming Services', category: 'Technical & Audiovisual', budget: 450 },
];

const TIME_WINDOWS = [
  { start: '08:00', end: '10:00' },
  { start: '10:00', end: '12:00' },
  { start: '12:00', end: '14:00' },
  { start: '14:00', end: '16:00' },
  { start: '16:00', end: '18:00' },
  { start: '18:00', end: '20:00' },
  { start: '20:00', end: '22:00' },
];

function createSeededRng(initialSeed: number) {
  let state = initialSeed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function generateNorthwindTestSeed(): GeneratedNorthwindSeed {
  const rand = createSeededRng(20261212);
  const availability: StoredAvailabilitySeed[] = [];
  const bookings: Booking[] = [];
  const requests: ServiceRequest[] = [];
  const weeklyCounts: number[] = [];

  const startDate = new Date(2026, 11, 1); // Dec 1, 2026
  const endDate = new Date(2027, 11, 31); // Dec 31, 2027

  let weekCursor = new Date(startDate);
  let weekIndex = 0;
  let bookingSeq = 1;
  let reqSeq = 1;
  let slotSeq = 1;

  while (weekCursor.getTime() <= endDate.getTime()) {
    const weekDays: Date[] = [];
    for (let d = 0; d < 7; d++) {
      const candidate = new Date(
        weekCursor.getFullYear(),
        weekCursor.getMonth(),
        weekCursor.getDate() + d
      );
      if (candidate.getTime() <= endDate.getTime()) {
        weekDays.push(candidate);
      }
    }

    if (weekDays.length === 0) break;

    // 8 to 20 appointments per week (scaled proportionally only if final partial week < 7 days)
    const minCount = weekDays.length === 7 ? 8 : Math.max(2, Math.round((8 * weekDays.length) / 7));
    const maxCount = weekDays.length === 7 ? 20 : Math.max(minCount, Math.round((20 * weekDays.length) / 7));
    const targetCount = minCount + Math.floor(rand() * (maxCount - minCount + 1));
    weeklyCounts.push(targetCount);

    // Track used day+window keys so appointments in the same week don't collide
    const usedSlots = new Set<string>();

    for (let i = 0; i < targetCount; i++) {
      let day = weekDays[Math.floor(rand() * weekDays.length)];
      let win = TIME_WINDOWS[Math.floor(rand() * TIME_WINDOWS.length)];
      let guard = 0;
      while (usedSlots.has(`${day.getDate()}_${win.start}`) && guard < 15) {
        day = weekDays[Math.floor(rand() * weekDays.length)];
        win = TIME_WINDOWS[Math.floor(rand() * TIME_WINDOWS.length)];
        guard++;
      }
      usedSlots.add(`${day.getDate()}_${win.start}`);

      const client = CLIENT_EVENTS[Math.floor(rand() * CLIENT_EVENTS.length)];
      const tmpl = SERVICE_TEMPLATES[Math.floor(rand() * SERVICE_TEMPLATES.length)];
      const amount = tmpl.budget + Math.floor(rand() * 5) * 50;
      const roll = rand();

      if (roll < 0.52) {
        // Confirmed or Pending Booking
        const status: Booking['status'] = rand() < 0.65 ? 'confirmed' : 'pending';
        bookings.push({
          id: `b-nw-${String(bookingSeq++).padStart(4, '0')}`,
          providerId: NORTHWIND_USER_ID,
          partnerId: `${client} · ${tmpl.serviceName}`,
          date: new Date(day.getFullYear(), day.getMonth(), day.getDate()),
          startTime: win.start,
          endTime: win.end,
          status,
          totalAmount: amount,
          createdAt: new Date(2026, 11, 1),
          updatedAt: new Date(2026, 11, 1),
        });
      } else if (roll < 0.80) {
        // Incoming Service Request (open pending)
        requests.push({
          id: `req-nw-${String(reqSeq++).padStart(4, '0')}`,
          providerId: NORTHWIND_USER_ID,
          requesterId: client,
          serviceName: tmpl.serviceName,
          category: tmpl.category,
          date: new Date(day.getFullYear(), day.getMonth(), day.getDate()),
          startTime: win.start,
          endTime: win.end,
          estimatedAmount: amount,
          status: 'open',
          message: `Requesting ${tmpl.serviceName} for ${client} (${win.start}–${win.end}).`,
          type: 'incoming',
          createdAt: new Date(2026, 11, 1),
        });
      } else {
        // Dispatched Work Order (open or accepted)
        requests.push({
          id: `wo-nw-${String(reqSeq++).padStart(4, '0')}`,
          providerId: NORTHWIND_USER_ID,
          requesterId: 'Northwind Events',
          serviceName: tmpl.serviceName,
          category: tmpl.category,
          date: new Date(day.getFullYear(), day.getMonth(), day.getDate()),
          startTime: win.start,
          endTime: win.end,
          estimatedAmount: amount,
          status: rand() < 0.5 ? 'open' : 'accepted',
          message: `Work order for ${client} — ${tmpl.serviceName} setup.`,
          type: 'work_order',
          createdAt: new Date(2026, 11, 1),
        });
      }
    }

    // Add 4–6 open availability slots per week
    const availCount = 4 + Math.floor(rand() * 3);
    for (let a = 0; a < availCount; a++) {
      const day = weekDays[Math.floor(rand() * weekDays.length)];
      const win = TIME_WINDOWS[Math.floor(rand() * TIME_WINDOWS.length)];
      if (!usedSlots.has(`${day.getDate()}_${win.start}`)) {
        usedSlots.add(`${day.getDate()}_${win.start}`);
        availability.push({
          id: `slot-nw-${String(slotSeq++).padStart(4, '0')}`,
          userId: NORTHWIND_USER_ID,
          date: new Date(day.getFullYear(), day.getMonth(), day.getDate()),
          startTime: win.start,
          endTime: win.end,
        });
      }
    }

    weekCursor = new Date(
      weekCursor.getFullYear(),
      weekCursor.getMonth(),
      weekCursor.getDate() + 7
    );
    weekIndex++;
    if (weekIndex > 65) break;
  }

  return { availability, bookings, requests, weeklyCounts };
}
