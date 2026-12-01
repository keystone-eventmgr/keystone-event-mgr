/**
 * Mobile Companion Suite (Screens M1–M5) - Business Logic & Data Models
 * Wireframe reference: Screen M1 (Page 26 of Brightbook wireframes)
 * 
 * Screen M1: Mobile Home Action Stack
 * - Status bar (9:41, battery/wifi indicators)
 * - Header: "Good morning", Partner name "Northwind Events"
 * - Mode selector: [Provide ▾ | Request ▾]
 * - "Needs your action" priority stack (4 items):
 *   1. Quote request: AV setup (Harbor Legal · Dec 4 · 48h SLA) -> [Send quote]
 *   2. Reschedule proposed (Orion Labs · Nov 26, 2 pm) -> [Review]
 *   3. Quote accepted: Client briefing AV setup (Deposit of ₹76,000 received) -> [Confirmed]
 *   4. Invoice #1042 overdue (Delta Freight · ₹1,52,000) -> [Send reminder]
 * - "Next up" upcoming event card:
 *   - Nov 23 · 10:00 · Offsite setup, Orion Labs
 * - 5-tab bottom navigation bar:
 *   - Home | Calendar | Requests | Messages | More
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export type MobileMode = 'provide' | 'request';

export interface MobileActionItem {
  id: string;
  type: 'quote_request' | 'reschedule_proposed' | 'quote_accepted' | 'invoice_overdue' | 'quote_received';
  title: string;
  subtitle: string;
  urgencyBadge?: string; // e.g. "48h", "Overdue", "Action needed"
  actionLabel: string;
  targetRoute: string;
  counterparty: string;
  amount?: number;
  timestamp: string;
}

export interface MobileUpcomingEvent {
  id: string;
  title: string;
  dateStr: string;
  timeWindow: string;
  location: string;
  client: string;
  status: 'Confirmed' | 'In Progress' | 'Upcoming';
  targetRoute: string;
}

export interface MobileHomeData {
  greeting: string;
  partnerName: string;
  mode: MobileMode;
  actionItems: MobileActionItem[];
  nextUpEvent: MobileUpcomingEvent;
  unreadMessagesCount: number;
  openRequestsCount: number;
}

export const SEED_MOBILE_ACTIONS_PROVIDE: MobileActionItem[] = [
  {
    id: 'mob-act-1',
    type: 'quote_request',
    title: 'Quote request: AV setup',
    subtitle: 'Harbor Legal · Dec 4',
    urgencyBadge: '48h',
    actionLabel: 'Send quote',
    targetRoute: '/quote-form',
    counterparty: 'Harbor Legal',
    timestamp: '9:30 AM',
  },
  {
    id: 'mob-act-2',
    type: 'reschedule_proposed',
    title: 'Reschedule proposed',
    subtitle: 'Orion Labs · Nov 26, 2 pm',
    urgencyBadge: 'Pending response',
    actionLabel: 'Review',
    targetRoute: '/event-detail',
    counterparty: 'Orion Labs',
    timestamp: '9:05 AM',
  },
  {
    id: 'mob-act-3',
    type: 'quote_accepted',
    title: 'Quote accepted: Client briefing AV setup',
    subtitle: 'Deposit of ₹76,000 received',
    urgencyBadge: 'Confirmed',
    actionLabel: 'View booking',
    targetRoute: '/event-detail',
    counterparty: 'Harbor Legal',
    amount: 76000,
    timestamp: 'Yesterday',
  },
  {
    id: 'mob-act-4',
    type: 'invoice_overdue',
    title: 'Invoice #1042 is overdue',
    subtitle: 'Delta Freight · ₹1,52,000',
    urgencyBadge: 'Overdue',
    actionLabel: 'Send reminder',
    targetRoute: '/payments',
    counterparty: 'Delta Freight',
    amount: 152000,
    timestamp: 'Yesterday',
  },
];

export const SEED_MOBILE_ACTIONS_REQUEST: MobileActionItem[] = [
  {
    id: 'mob-act-req-1',
    type: 'quote_received',
    title: '3 quotes received for Catering',
    subtitle: 'Annual Summit · Dec 10',
    urgencyBadge: 'Ready to compare',
    actionLabel: 'Compare quotes',
    targetRoute: '/compare-quotes',
    counterparty: 'Signal AV & 2 others',
    timestamp: '10:15 AM',
  },
  {
    id: 'mob-act-req-2',
    type: 'reschedule_proposed',
    title: 'Reschedule proposed by Clearstage',
    subtitle: 'Keynote Setup · Dec 5, 14:00',
    urgencyBadge: 'Action needed',
    actionLabel: 'Review',
    targetRoute: '/event-detail',
    counterparty: 'Clearstage',
    timestamp: 'Yesterday',
  },
];

export const SEED_NEXT_UP_PROVIDE: MobileUpcomingEvent = {
  id: 'ev-next-up-1',
  title: 'Offsite setup, Orion Labs',
  dateStr: 'Nov 23 · 10:00',
  timeWindow: '10:00 – 14:00',
  location: 'Indiranagar, Bengaluru',
  client: 'Orion Labs',
  status: 'Confirmed',
  targetRoute: '/event-detail',
};

export const SEED_NEXT_UP_REQUEST: MobileUpcomingEvent = {
  id: 'ev-next-up-2',
  title: 'Client briefing AV setup',
  dateStr: 'Dec 4 · 13:00',
  timeWindow: '13:00 – 17:00',
  location: 'Indiranagar, Bengaluru',
  client: 'Harbor Legal',
  status: 'Confirmed',
  targetRoute: '/event-detail',
};

export const SEED_MOBILE_HOME_DATA: MobileHomeData = {
  greeting: 'Good morning',
  partnerName: 'Northwind Events',
  mode: 'provide',
  actionItems: SEED_MOBILE_ACTIONS_PROVIDE,
  nextUpEvent: SEED_NEXT_UP_PROVIDE,
  unreadMessagesCount: 3,
  openRequestsCount: 2,
};

export function getMobileHomeData(mode: MobileMode = 'provide'): MobileHomeData {
  return {
    greeting: 'Good morning',
    partnerName: 'Northwind Events',
    mode,
    actionItems: mode === 'provide' ? SEED_MOBILE_ACTIONS_PROVIDE : SEED_MOBILE_ACTIONS_REQUEST,
    nextUpEvent: mode === 'provide' ? SEED_NEXT_UP_PROVIDE : SEED_NEXT_UP_REQUEST,
    unreadMessagesCount: 3,
    openRequestsCount: 2,
  };
}

export function dismissMobileAction(
  actions: MobileActionItem[],
  actionId: string
): MobileActionItem[] {
  return actions.filter((a) => a.id !== actionId);
}
