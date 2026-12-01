/**
 * Screen P2: Partner Calendar Week View - Business Logic & Data Models
 * Wireframe reference: Screen P2 (Page 4 of Brightbook wireframes)
 * "Nov 23 – 27, 2026"
 * Legend & Visual Hatching Rules:
 * - Solid = confirmed (Booked)
 * - Dashed = pending (Needs confirmation / proposal)
 * - Hatched = unavailable (Blocked slot)
 * - Tinted = open to book (Available slot)
 * Event preview panel with [Confirm] and [Propose time] actions
 */

export type CalendarHatchingStyle = 'solid' | 'dashed' | 'hatched' | 'tinted';

export type EventStatus = 'confirmed' | 'pending' | 'unavailable' | 'open';

export interface CalendarWeekEvent {
  id: string;
  dayLabel: string; // "Mon 23", "Tue 24", "Wed 25", "Thu 26", "Fri 27"
  date: string;     // "2026-11-23"
  startTime: string; // "09:00"
  endTime: string;   // "12:00"
  title: string;
  client: string;
  status: EventStatus;
  visualStyle: CalendarHatchingStyle;
  location?: string;
  price?: number;
  notes?: string;
}

export interface CalendarFilterState {
  showBooked: boolean;
  showPending: boolean;
  showUnavailable: boolean;
  showOpenSlots: boolean;
}

export const INITIAL_CALENDAR_FILTERS: CalendarFilterState = {
  showBooked: true,
  showPending: true,
  showUnavailable: true,
  showOpenSlots: true,
};

export const WEEK_DAYS = [
  { day: 'Mon', dateNum: 23, fullDate: '2026-11-23', label: 'Mon 23' },
  { day: 'Tue', dateNum: 24, fullDate: '2026-11-24', label: 'Tue 24' },
  { day: 'Wed', dateNum: 25, fullDate: '2026-11-25', label: 'Wed 25' },
  { day: 'Thu', dateNum: 26, fullDate: '2026-11-26', label: 'Thu 26' },
  { day: 'Fri', dateNum: 27, fullDate: '2026-11-27', label: 'Fri 27' },
] as const;

export const TIME_SLOTS = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
];

export const SEED_WEEK_EVENTS: CalendarWeekEvent[] = [
  {
    id: 'wk-1',
    dayLabel: 'Mon 23',
    date: '2026-11-23',
    startTime: '09:00',
    endTime: '12:00',
    title: 'Offsite setup',
    client: 'Orion Labs',
    status: 'confirmed',
    visualStyle: 'solid',
    location: 'Indiranagar, Bengaluru',
    price: 45000,
    notes: 'Stage backdrop and audio gear setup for 60 engineers.',
  },
  {
    id: 'wk-2',
    dayLabel: 'Tue 24',
    date: '2026-11-24',
    startTime: '14:00',
    endTime: '17:00',
    title: 'Launch AV',
    client: 'Kestrel Group',
    status: 'pending',
    visualStyle: 'dashed',
    location: 'Whitefield, Bengaluru',
    price: 152000,
    notes: 'Pending final confirmation of wireless microphone count.',
  },
  {
    id: 'wk-3',
    dayLabel: 'Wed 25',
    date: '2026-11-25',
    startTime: '11:00',
    endTime: '13:00',
    title: 'Site visit',
    client: 'Delta Freight',
    status: 'confirmed',
    visualStyle: 'solid',
    location: 'Koramangala, Bengaluru',
    price: 15000,
    notes: 'Acoustic testing and venue dimensions verification.',
  },
  {
    id: 'wk-4',
    dayLabel: 'Thu 26',
    date: '2026-11-26',
    startTime: '14:00',
    endTime: '16:00',
    title: 'Tasting',
    client: 'Orion Labs',
    status: 'confirmed',
    visualStyle: 'solid',
    location: 'CBD, Bengaluru',
    price: 25000,
    notes: 'Catering menu walkthrough with corporate team.',
  },
  {
    id: 'wk-5',
    dayLabel: 'Fri 27',
    date: '2026-11-27',
    startTime: '09:00',
    endTime: '13:00',
    title: 'Reg. desk',
    client: 'Conf. Co.',
    status: 'confirmed',
    visualStyle: 'solid',
    location: 'BIEC Exhibition Center, Bengaluru',
    price: 65000,
    notes: 'Badge printing kiosks and 4 registration technicians.',
  },
  // Unavailable blocked slot
  {
    id: 'wk-block-1',
    dayLabel: 'Mon 23',
    date: '2026-11-23',
    startTime: '14:00',
    endTime: '17:00',
    title: 'Internal maintenance',
    client: 'Northwind Team',
    status: 'unavailable',
    visualStyle: 'hatched',
    notes: 'Warehouse equipment testing and calibration.',
  },
  // Open slot
  {
    id: 'wk-open-1',
    dayLabel: 'Wed 25',
    date: '2026-11-25',
    startTime: '14:00',
    endTime: '18:00',
    title: 'Open slot',
    client: 'Open to book',
    status: 'open',
    visualStyle: 'tinted',
  },
];

/**
 * Maps status to visual hatching style per Screen P2
 */
export function getHatchingStyle(status: EventStatus): CalendarHatchingStyle {
  switch (status) {
    case 'confirmed':
      return 'solid';
    case 'pending':
      return 'dashed';
    case 'unavailable':
      return 'hatched';
    case 'open':
      return 'tinted';
    default:
      return 'solid';
  }
}

/**
 * Filter events based on active legend checkboxes
 */
export function filterWeekEvents(
  events: CalendarWeekEvent[],
  filters: CalendarFilterState
): CalendarWeekEvent[] {
  return events.filter((ev) => {
    if (ev.status === 'confirmed' && !filters.showBooked) return false;
    if (ev.status === 'pending' && !filters.showPending) return false;
    if (ev.status === 'unavailable' && !filters.showUnavailable) return false;
    if (ev.status === 'open' && !filters.showOpenSlots) return false;
    return true;
  });
}

/**
 * Confirms a pending booking
 */
export function confirmCalendarEvent(
  events: CalendarWeekEvent[],
  eventId: string
): CalendarWeekEvent[] {
  return events.map((ev) => {
    if (ev.id === eventId) {
      return {
        ...ev,
        status: 'confirmed',
        visualStyle: 'solid',
      };
    }
    return ev;
  });
}

/**
 * Proposes a new time for an event
 */
export function proposeCalendarEventTime(
  events: CalendarWeekEvent[],
  eventId: string,
  newStartTime: string,
  newEndTime: string
): CalendarWeekEvent[] {
  return events.map((ev) => {
    if (ev.id === eventId) {
      return {
        ...ev,
        startTime: newStartTime,
        endTime: newEndTime,
        status: 'pending',
        visualStyle: 'dashed',
      };
    }
    return ev;
  });
}
