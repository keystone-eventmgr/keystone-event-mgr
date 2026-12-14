/**
 * Screen P1: Partner Dashboard - Business Logic & Data Models
 * Wireframe reference: Screen P1 (Page 3 of Brightbook wireframes)
 * "Good morning, Northwind Events - Sunday, 22 November"
 * Mode toggle: Provide / Request
 * KPIs: Events this week (7) | New requests (12) | Awaiting payment (₹3,88,000)
 * Prioritized inbox: "Needs your action"
 * Secondary cards: "Upcoming events" and "Messages"
 */

import { getSystemToday } from './calendar-views.ts';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export type DashboardMode = 'provide' | 'request';

export interface DashboardKPI {
  id: string;
  label: string;
  value: string | number;
  subtext: string;
  isCurrency?: boolean;
}

export interface ActionInboxItem {
  id: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  actionStyle: 'primary' | 'warning' | 'danger' | 'success';
  targetRoute: string;
  time?: string;
}

export interface UpcomingEventItem {
  id: string;
  datetime: string;
  title: string;
  status: 'Booked' | 'Pending' | 'Confirmed';
  statusStyle: 'booked' | 'pending' | 'confirmed';
}

export interface RecentMessageThread {
  id: string;
  sender: string;
  preview: string;
  unreadCount: number;
  targetRoute: string;
}

export interface DashboardData {
  greeting: string;
  businessName: string;
  currentDateText: string;
  mode: DashboardMode;
  kpis: DashboardKPI[];
  needsActionItems: ActionInboxItem[];
  upcomingEvents: UpcomingEventItem[];
  recentMessage: RecentMessageThread;
}

export const SEED_PROVIDE_DASHBOARD: DashboardData = {
  greeting: 'Good morning',
  businessName: 'Northwind Events',
  currentDateText: 'Sunday, 22 November',
  mode: 'provide',
  kpis: [
    {
      id: 'events_week',
      label: 'Events this week',
      value: 7,
      subtext: '2 need confirmation',
    },
    {
      id: 'new_requests',
      label: 'New requests matching you',
      value: 12,
      subtext: '3 close within 48 hours',
    },
    {
      id: 'awaiting_payment',
      label: 'Awaiting payment',
      value: 388000,
      subtext: '2 invoices, 1 overdue',
      isCurrency: true,
    },
  ],
  needsActionItems: [
    {
      id: 'act-1',
      title: 'Quote request: AV setup, 80 guests',
      subtitle: 'Harbor Legal · Dec 4 · reply by Nov 23',
      actionLabel: 'Send quote',
      actionStyle: 'primary',
      targetRoute: '/quote-form',
    },
    {
      id: 'act-2',
      title: 'Reschedule proposed',
      subtitle: 'Orion Labs moved Catering Tasting to Nov 26, 2 pm',
      actionLabel: 'Review',
      actionStyle: 'warning',
      targetRoute: '/calendar',
    },
    {
      id: 'act-3',
      title: 'Invoice #1042 overdue',
      subtitle: 'Delta Freight · ₹1,52,000 · 6 days',
      actionLabel: 'Overdue',
      actionStyle: 'danger',
      targetRoute: '/payments',
    },
    {
      id: 'act-4',
      title: 'Booking confirmed',
      subtitle: 'Venue walkthrough with Kestrel Group',
      actionLabel: 'Confirmed',
      actionStyle: 'success',
      targetRoute: '/bookings',
    },
  ],
  upcomingEvents: [
    {
      id: 'ev-1',
      datetime: 'Nov 23 · 10:00',
      title: 'Team offsite setup, Orion Labs',
      status: 'Pending',
      statusStyle: 'pending',
    },
    {
      id: 'ev-2',
      datetime: 'Nov 24 · 14:00',
      title: 'Product launch AV, Kestrel',
      status: 'Booked',
      statusStyle: 'booked',
    },
    {
      id: 'ev-3',
      datetime: 'Nov 26 · 09:30',
      title: 'Conference registration desk',
      status: 'Booked',
      statusStyle: 'booked',
    },
  ],
  recentMessage: {
    id: 'msg-1',
    sender: 'Harbor Legal',
    preview: 'Can you confirm power requirements?',
    unreadCount: 2,
    targetRoute: '/(auth)/messages',
  },
};

export const SEED_REQUEST_DASHBOARD: DashboardData = {
  greeting: 'Good morning',
  businessName: 'Northwind Events',
  currentDateText: 'Sunday, 22 November',
  mode: 'request',
  kpis: [
    {
      id: 'active_requests',
      label: 'Active requests posted',
      value: 3,
      subtext: '1 awaiting quotes',
    },
    {
      id: 'quotes_received',
      label: 'Quotes received',
      value: 5,
      subtext: '2 ready to compare',
    },
    {
      id: 'upcoming_bookings',
      label: 'Upcoming bookings',
      value: 4,
      subtext: 'Deposit confirmed',
    },
  ],
  needsActionItems: [
    {
      id: 'req-act-1',
      title: 'Compare quotes ready: Annual General Meeting AV',
      subtitle: '3 vendor quotes submitted · Closes Nov 28',
      actionLabel: 'Compare quotes',
      actionStyle: 'primary',
      targetRoute: '/compare-quotes',
    },
    {
      id: 'req-act-2',
      title: 'Deposit required: Catering tasting',
      subtitle: 'Orion Labs · ₹38,000 deposit pending',
      actionLabel: 'Pay deposit',
      actionStyle: 'warning',
      targetRoute: '/payments',
    },
    {
      id: 'req-act-3',
      title: 'Time change proposed by partner',
      subtitle: 'Kestrel Group proposed Nov 25 15:00',
      actionLabel: 'Confirm time',
      actionStyle: 'primary',
      targetRoute: '/calendar',
    },
  ],
  upcomingEvents: [
    {
      id: 'req-ev-1',
      datetime: 'Nov 25 · 15:00',
      title: 'Stage & Lighting walkthrough',
      status: 'Pending',
      statusStyle: 'pending',
    },
    {
      id: 'req-ev-2',
      datetime: 'Nov 28 · 11:00',
      title: 'Annual General Meeting rehearsals',
      status: 'Booked',
      statusStyle: 'booked',
    },
  ],
  recentMessage: {
    id: 'req-msg-1',
    sender: 'Aura Sound & Light',
    preview: 'Sent updated proposal with generator specs.',
    unreadCount: 1,
    targetRoute: '/referrals',
  },
};

/**
 * Returns dashboard state based on active Provide vs Request mode
 */
export function getDashboardData(mode: DashboardMode): DashboardData {
  return mode === 'provide' ? SEED_PROVIDE_DASHBOARD : SEED_REQUEST_DASHBOARD;
}

/**
 * Returns dashboard state synchronized with the live global system date as per region,
 * matching the Calendar screen's current date context.
 */
export function getLiveDashboardData(
  mode: DashboardMode,
  today: Date = getSystemToday()
): DashboardData {
  const base = getDashboardData(mode);
  const currentDateText = today.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const addDays = (days: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  const fmtShort = (d: Date) =>
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  const upcomingEvents: UpcomingEventItem[] = base.upcomingEvents.map((ev, idx) => {
    const targetDay = addDays(idx + 1);
    const timePart = ev.datetime.includes('·') ? ev.datetime.split('·')[1].trim() : '10:00';
    return {
      ...ev,
      datetime: `${fmtShort(targetDay)} · ${timePart}`,
    };
  });

  return {
    ...base,
    currentDateText,
    upcomingEvents,
  };
}

export function getLiveNextUpDestination(today: Date = getSystemToday()): NextUpDestination {
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const dayLabel = tomorrow.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return {
    ...SEED_NEXT_UP_DESTINATION,
    timeWindow: `${dayLabel} · 09:00 AM – 12:00 PM`,
  };
}

/**
 * Formats KPI card display text
 */
export function formatKPIValue(kpi: DashboardKPI): string {
  if (kpi.isCurrency && typeof kpi.value === 'number') {
    return formatINR(kpi.value);
  }
  return String(kpi.value);
}

export interface NextUpDestination {
  id: string;
  title: string;
  client: string;
  timeWindow: string;
  venueName: string;
  address: string;
  distanceKm: number;
  phone: string;
}

export const SEED_NEXT_UP_DESTINATION: NextUpDestination = {
  id: 'next-1',
  title: 'Team offsite setup',
  client: 'Orion Labs',
  timeWindow: 'Mon, Nov 23 · 09:00 AM – 12:00 PM',
  venueName: 'Indiranagar Club Hall',
  address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru',
  distanceKm: 4.2,
  phone: '+91 98450 12345',
};

/**
 * Plain-language speech summary for non-readers and field technicians
 */
export function getDashboardVoiceSummary(destination: NextUpDestination): string {
  return `Next event: ${destination.title} for ${destination.client}. Location: ${destination.venueName}, ${destination.address}. Scheduled for ${destination.timeWindow}. Distance is ${destination.distanceKm} kilometers.`;
}

export interface OperationalActionCard {
  id: string;
  category:
    | 'quote_due'
    | 'reschedule_review'
    | 'overdue_invoice'
    | 'pending_approval'
    | 'unread_message'
    | 'clash_resolve';
  title: string;
  owner: string;
  deadline: string;
  impact: string;
  actionLabel: string;
  actionStyle: 'primary' | 'warning' | 'danger' | 'success';
  targetRoute: string;
}

export interface ScheduleHealthSummary {
  confirmedWork: number;
  unassignedWork: number;
  gaps: number;
  conflicts: number;
  travelRisk: string;
}

export interface RevenueSnapshot {
  confirmedRevenue: number;
  pendingQuotes: number;
  overduePayments: number;
  forecast: number;
}

export interface OperationalDashboardData {
  todayDate: string;
  workingHours: string;
  location: string;
  nextEventTitle: string;
  nextEventMeta: string;
  nextEventStatus: string;
  actionInbox: OperationalActionCard[];
  scheduleHealth: ScheduleHealthSummary;
  revenueSnapshot: RevenueSnapshot;
  lastUpdatedAt: string | null;
}

export function buildOperationalDashboard(params: {
  selectedDate: string;
  events: Array<{
    eventId: string;
    title: string;
    clientOrRequester: string;
    venue: string;
    localTimezone: string;
    date: string;
    startTime: string;
    endTime: string;
    status: string;
    assignedProviderOrTeam: string;
    paymentState: string;
    travelMinutes: number;
    price?: number;
  }>;
  clashesCount: number;
  openSlotsCount: number;
  openRequestsCount: number;
  lastUpdatedAt: string | null;
}): OperationalDashboardData {
  const activeEvents = params.events.filter((e) => e.status !== 'cancelled');
  const confirmed = activeEvents.filter((e) => e.status === 'confirmed');
  const unassigned = activeEvents.filter(
    (e) =>
      e.status === 'unassigned' ||
      e.assignedProviderOrTeam.toLowerCase() === 'unassigned'
  );
  const pending = activeEvents.filter((e) => e.status === 'pending');

  const sortedToday = [...activeEvents].sort((a, b) =>
    `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
  );
  const nextEv = sortedToday[0];

  const confirmedRevenue = confirmed.reduce((s, e) => s + (e.price || 0), 0);
  const overduePayments = activeEvents
    .filter((e) => e.paymentState === 'overdue')
    .reduce((s, e) => s + (e.price || 0), 0);
  const pendingQuotes = pending.reduce((s, e) => s + (e.price || 0), 0) + 128000;
  const forecast = confirmedRevenue + Math.round(pendingQuotes * 0.65);

  const highTravel = activeEvents.some((e) => e.travelMinutes >= 45);

  const actionInbox: OperationalActionCard[] = [
    {
      id: 'act-quote-due',
      category: 'quote_due',
      title: 'Apex Biotech — Stage Lighting & Truss',
      owner: 'Northwind Sales',
      deadline: 'Due tomorrow · 5:00 PM',
      impact: '₹82,000 potential booking',
      actionLabel: 'Send quote by tomorrow',
      actionStyle: 'primary',
      targetRoute: '/quote-form',
    },
    {
      id: 'act-reschedule',
      category: 'reschedule_review',
      title: 'Kestrel Group — Product Launch Livestream',
      owner: 'Arjun (AV Lead)',
      deadline: 'Today · 6:00 PM',
      impact: 'Affects Whitefield crew shift',
      actionLabel: 'Review reschedule',
      actionStyle: 'warning',
      targetRoute: '/calendar',
    },
    {
      id: 'act-overdue',
      category: 'overdue_invoice',
      title: 'Harbor Legal — Invoice #INV-204',
      owner: 'Finance Desk',
      deadline: '4 days overdue',
      impact: `${formatINR(overduePayments || 144000)} outstanding`,
      actionLabel: `Collect ${formatINR(overduePayments || 144000)}`,
      actionStyle: 'danger',
      targetRoute: '/payments',
    },
    {
      id: 'act-approval',
      category: 'pending_approval',
      title: `${unassigned.length || 1} work order(s) need crew assignment`,
      owner: 'Dispatch Ops',
      deadline: 'Before 8:00 AM tomorrow',
      impact: 'Prevents unstaffed event risk',
      actionLabel: 'Assign crew & confirm',
      actionStyle: 'warning',
      targetRoute: '/calendar',
    },
    {
      id: 'act-msg',
      category: 'unread_message',
      title: 'Orion Labs asked about wireless mic count',
      owner: 'Client Success',
      deadline: 'Reply within 2 hrs',
      impact: 'On-site readiness for 09:00 AM',
      actionLabel: 'Reply to Orion Labs',
      actionStyle: 'primary',
      targetRoute: '/messages',
    },
    {
      id: 'act-clash',
      category: 'clash_resolve',
      title:
        params.clashesCount > 0
          ? `${params.clashesCount} schedule clash(es) detected`
          : 'Verify buffer & travel times',
      owner: 'Operations',
      deadline: 'Today',
      impact:
        params.clashesCount > 0
          ? 'Crew overlap / tight travel gap'
          : 'All slots currently clear',
      actionLabel: params.clashesCount > 0 ? 'Resolve clash' : 'Inspect schedule',
      actionStyle: params.clashesCount > 0 ? 'danger' : 'success',
      targetRoute: '/calendar',
    },
  ];

  return {
    todayDate: params.selectedDate,
    workingHours: '09:00 AM – 07:00 PM IST',
    location: 'Bengaluru, India (Asia/Kolkata)',
    nextEventTitle: nextEv
      ? `${nextEv.title} · ${nextEv.clientOrRequester}`
      : 'No upcoming events scheduled',
    nextEventMeta: nextEv
      ? `${nextEv.date} · ${nextEv.startTime}–${nextEv.endTime} (${nextEv.localTimezone}) · ${nextEv.venue}`
      : 'Open capacity available',
    nextEventStatus: nextEv ? nextEv.status.toUpperCase() : 'OPEN',
    actionInbox,
    scheduleHealth: {
      confirmedWork: confirmed.length,
      unassignedWork: unassigned.length,
      gaps: params.openSlotsCount,
      conflicts: params.clashesCount,
      travelRisk: highTravel ? 'Medium (45–60m)' : 'Low (<30m)',
    },
    revenueSnapshot: {
      confirmedRevenue,
      pendingQuotes,
      overduePayments: overduePayments || 144000,
      forecast,
    },
    lastUpdatedAt: params.lastUpdatedAt,
  };
}
