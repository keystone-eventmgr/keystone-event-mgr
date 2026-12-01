/**
 * Mobile Companion Suite: Screen M3 (Requests Segmented Inbox) - Business Logic & Data Models
 * Wireframe reference: Screen M3 (Page 26 of Brightbook wireframes)
 * 
 * Wireframe specifications:
 * - Header: "Requests", [+ Post] CTA
 * - Segmented tabs: [ Open | Mine | Booked ]
 * - Cards:
 *   - Card 1: AV setup, 80 guests · Harbor Legal · Dec 4 · ₹1,20,000 – ₹2,00,000 · 2 days -> [Send quote]
 *   - Card 2: Photography, product launch · Kestrel Group · Dec 10 · ₹64,000 – ₹96,000 · 5 days -> [Review]
 *   - Card 3: Registration desk, 2 staff · Conference Co. · Dec 12 · Quote sent
 * - 1-tap quoting without requiring desktop
 */

export type RequestTabKey = 'open' | 'mine' | 'booked';

export interface MobileRequestItem {
  id: string;
  tab: RequestTabKey;
  title: string;
  client: string;
  dateStr: string;
  budgetRange?: string;
  urgencyBadge: string; // e.g. "2 days", "5 days", "Quote sent", "Booked"
  status: 'new' | 'reviewing' | 'quote_sent' | 'booked';
  actionLabel?: string;
  secondaryActionLabel?: string;
  targetRoute: string;
  location?: string;
}

export const SEED_MOBILE_REQUESTS_OPEN: MobileRequestItem[] = [
  {
    id: 'req-mob-1',
    tab: 'open',
    title: 'AV setup, 80 guests',
    client: 'Harbor Legal',
    dateStr: 'Dec 4',
    budgetRange: '₹1,20,000 – ₹2,00,000',
    urgencyBadge: '2 days',
    status: 'new',
    actionLabel: 'Send quote',
    targetRoute: '/(auth)/quote-form',
    location: 'Indiranagar, Bengaluru',
  },
  {
    id: 'req-mob-2',
    tab: 'open',
    title: 'Photography, product launch',
    client: 'Kestrel Group',
    dateStr: 'Dec 10',
    budgetRange: '₹64,000 – ₹96,000',
    urgencyBadge: '5 days',
    status: 'reviewing',
    actionLabel: 'Review',
    targetRoute: '/(auth)/quote-form',
    location: 'Koramangala, Bengaluru',
  },
  {
    id: 'req-mob-3',
    tab: 'open',
    title: 'Registration desk, 2 staff',
    client: 'Conference Co.',
    dateStr: 'Dec 12',
    urgencyBadge: 'Quote sent',
    status: 'quote_sent',
    actionLabel: 'View quote',
    targetRoute: '/(auth)/quote-form',
    location: 'Whitefield, Bengaluru',
  },
];

export const SEED_MOBILE_REQUESTS_MINE: MobileRequestItem[] = [
  {
    id: 'req-mob-mine-1',
    tab: 'mine',
    title: 'Client briefing AV setup',
    client: 'Northwind Events (You)',
    dateStr: 'Dec 4',
    budgetRange: '₹1,50,000 – ₹2,00,000',
    urgencyBadge: '4 quotes received',
    status: 'reviewing',
    actionLabel: 'Compare quotes',
    targetRoute: '/(auth)/compare-quotes',
    location: 'Indiranagar, Bengaluru',
  },
  {
    id: 'req-mob-mine-2',
    tab: 'mine',
    title: 'Executive Catering tasting',
    client: 'Northwind Events (You)',
    dateStr: 'Dec 15',
    budgetRange: '₹80,000 – ₹1,20,000',
    urgencyBadge: 'Awaiting quotes',
    status: 'new',
    actionLabel: 'Edit request',
    targetRoute: '/(auth)/requests',
    location: 'Central Bengaluru',
  },
];

export const SEED_MOBILE_REQUESTS_BOOKED: MobileRequestItem[] = [
  {
    id: 'req-mob-booked-1',
    tab: 'booked',
    title: 'Offsite setup, Orion Labs',
    client: 'Orion Labs',
    dateStr: 'Nov 23',
    budgetRange: '₹1,52,000 (Confirmed)',
    urgencyBadge: 'Booked',
    status: 'booked',
    actionLabel: 'View details',
    targetRoute: '/(auth)/event-detail',
    location: 'Indiranagar, Bengaluru',
  },
  {
    id: 'req-mob-booked-2',
    tab: 'booked',
    title: 'Site visit & sound test',
    client: 'Delta Freight',
    dateStr: 'Nov 23',
    budgetRange: '₹85,000 (Confirmed)',
    urgencyBadge: 'Booked',
    status: 'booked',
    actionLabel: 'View details',
    targetRoute: '/(auth)/event-detail',
    location: 'Hub 2, Bengaluru',
  },
];

export const ALL_MOBILE_REQUESTS: MobileRequestItem[] = [
  ...SEED_MOBILE_REQUESTS_OPEN,
  ...SEED_MOBILE_REQUESTS_MINE,
  ...SEED_MOBILE_REQUESTS_BOOKED,
];

export function getMobileRequests(tab: RequestTabKey = 'open'): MobileRequestItem[] {
  return ALL_MOBILE_REQUESTS.filter((r) => r.tab === tab);
}

export function markQuoteSent(
  requests: MobileRequestItem[],
  requestId: string
): MobileRequestItem[] {
  return requests.map((r) => {
    if (r.id === requestId) {
      return {
        ...r,
        status: 'quote_sent',
        urgencyBadge: 'Quote sent',
        actionLabel: 'View quote',
      };
    }
    return r;
  });
}

export function addNewMobileRequest(
  requests: MobileRequestItem[],
  newReq: Omit<MobileRequestItem, 'id' | 'tab' | 'urgencyBadge' | 'status'>
): MobileRequestItem[] {
  const item: MobileRequestItem = {
    ...newReq,
    id: `req-custom-${Date.now()}`,
    tab: 'mine',
    urgencyBadge: 'Awaiting quotes',
    status: 'new',
    actionLabel: 'View request',
    targetRoute: '/(auth)/requests',
  };
  return [item, ...requests];
}
