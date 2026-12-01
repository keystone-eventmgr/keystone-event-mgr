/**
 * Mobile Companion Suite: Screen M2 (Calendar Day View) - Business Logic & Data Models
 * Wireframe reference: Screen M2 (Page 26 of Brightbook wireframes)
 * 
 * Wireframe specifications:
 * - Header: "November 2026", view switcher [ Day | Week | Month ], [+ New] CTA
 * - Horizontal day selector: M 23 | T 24 | W 25 | T 26 | F 27 | S 28
 * - Timeline:
 *   - 10:00 - Launch AV · Kestrel · pending -> [Confirm] | [Propose time]
 *   - 14:00 - Team Sync / Open slot -> [Add event]
 *   - 16:00 - Site visit · Delta Freight · confirmed -> [View details]
 * - Direct one-tap actions from the list so no desktop is needed
 */

export interface MobileCalendarDay {
  dayOfWeek: string; // "M", "T", "W", "T", "F", "S"
  dateNum: number;   // 23, 24, 25, 26, 27, 28
  fullDateStr: string; // "2026-11-23"
  isToday?: boolean;
  hasEvents: boolean;
}

export type SlotStatus = 'pending' | 'confirmed' | 'open';

export interface MobileScheduleSlot {
  id: string;
  timeStr: string; // "10:00", "14:00", "16:00"
  duration: string; // "10:00 – 12:30"
  title: string;
  client?: string;
  location?: string;
  status: SlotStatus;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  targetRoute?: string;
}

export const SEED_MOBILE_DAYS: MobileCalendarDay[] = [
  { dayOfWeek: 'M', dateNum: 23, fullDateStr: '2026-11-23', isToday: true, hasEvents: true },
  { dayOfWeek: 'T', dateNum: 24, fullDateStr: '2026-11-24', hasEvents: true },
  { dayOfWeek: 'W', dateNum: 25, fullDateStr: '2026-11-25', hasEvents: true },
  { dayOfWeek: 'T', dateNum: 26, fullDateStr: '2026-11-26', hasEvents: true },
  { dayOfWeek: 'F', dateNum: 27, fullDateStr: '2026-11-27', hasEvents: true },
  { dayOfWeek: 'S', dateNum: 28, fullDateStr: '2026-11-28', hasEvents: false },
];

export const SEED_DAY_SCHEDULE_NOV_23: MobileScheduleSlot[] = [
  {
    id: 'slot-10-launch-av',
    timeStr: '10:00',
    duration: '10:00 – 12:30',
    title: 'Launch AV',
    client: 'Kestrel',
    location: 'Auditorium A, Bengaluru',
    status: 'pending',
    primaryActionLabel: 'Confirm',
    secondaryActionLabel: 'Propose time',
    targetRoute: '/(auth)/event-detail',
  },
  {
    id: 'slot-14-open',
    timeStr: '14:00',
    duration: '14:00 – 15:30',
    title: 'Open Window / Equipment Prep',
    status: 'open',
    primaryActionLabel: '+ Quick add',
  },
  {
    id: 'slot-16-site-visit',
    timeStr: '16:00',
    duration: '16:00 – 17:30',
    title: 'Site visit',
    client: 'Delta Freight',
    location: 'Indiranagar Hub',
    status: 'confirmed',
    primaryActionLabel: 'View details',
    targetRoute: '/(auth)/event-detail',
  },
];

export const SCHEDULE_BY_DATE: Record<number, MobileScheduleSlot[]> = {
  23: SEED_DAY_SCHEDULE_NOV_23,
  24: [
    {
      id: 'slot-24-1',
      timeStr: '11:00',
      duration: '11:00 – 13:00',
      title: 'Sound Check & Microphones',
      client: 'Orion Labs',
      location: 'Koramangala Hall',
      status: 'confirmed',
      primaryActionLabel: 'View details',
      targetRoute: '/(auth)/event-detail',
    },
  ],
  25: [
    {
      id: 'slot-25-1',
      timeStr: '09:30',
      duration: '09:30 – 11:30',
      title: 'Stage Lighting Walkthrough',
      client: 'Clearstage',
      location: 'Whitefield Center',
      status: 'confirmed',
      primaryActionLabel: 'View details',
      targetRoute: '/(auth)/event-detail',
    },
  ],
  26: [
    {
      id: 'slot-26-1',
      timeStr: '14:00',
      duration: '14:00 – 16:00',
      title: 'Catering Tasting',
      client: 'Orion Labs',
      location: 'Indiranagar',
      status: 'pending',
      primaryActionLabel: 'Confirm',
      secondaryActionLabel: 'Propose time',
      targetRoute: '/(auth)/event-detail',
    },
  ],
  27: [
    {
      id: 'slot-27-1',
      timeStr: '15:00',
      duration: '15:00 – 18:00',
      title: 'Tech Rehearsal',
      client: 'Signal AV Co.',
      location: 'Central Plaza',
      status: 'confirmed',
      primaryActionLabel: 'View details',
      targetRoute: '/(auth)/event-detail',
    },
  ],
  28: [],
};

export function getMobileCalendarDays(): MobileCalendarDay[] {
  return SEED_MOBILE_DAYS;
}

export function getDaySchedule(dateNum: number): MobileScheduleSlot[] {
  return SCHEDULE_BY_DATE[dateNum] || [];
}

export function confirmMobileSlot(
  slots: MobileScheduleSlot[],
  slotId: string
): MobileScheduleSlot[] {
  return slots.map((s) => {
    if (s.id === slotId) {
      return {
        ...s,
        status: 'confirmed',
        primaryActionLabel: 'View details',
        secondaryActionLabel: undefined,
      };
    }
    return s;
  });
}

export function proposeTimeMobileSlot(
  slots: MobileScheduleSlot[],
  slotId: string,
  newTime: string
): MobileScheduleSlot[] {
  return slots.map((s) => {
    if (s.id === slotId) {
      return {
        ...s,
        timeStr: newTime.split(' ')[0],
        duration: newTime,
        status: 'pending',
      };
    }
    return s;
  });
}
