/**
 * Screen P15 & P16: States & Cancellation Dialog Suite - Business Logic & Data Models
 * Wireframe reference:
 * - Screen P15 (Page 17): Empty, loading and error states
 * - Screen P16 (Page 18): Cancel event confirmation dialog
 * 
 * Screen P15 Patterns:
 * 1. Empty: new account ("No events yet" -> List a service | Post a request)
 * 2. Empty: waiting for quotes ("No quotes yet" -> Invite a saved partner | Edit request)
 * 3. Loading ("Skeleton rows keep the layout steady while data loads")
 * 4. Error: calendar sync failed ("We could not sync Outlook" -> Try again | Reconnect)
 * 
 * Screen P16 Workflow:
 * Event context: Client briefing AV setup · Confirmed · Dec 4, 2026 · 13:00 – 17:00
 * Form fields:
 * - Reason dropdown (Schedule conflict, Client request, etc.)
 * - Optional message to counterparty
 * - Calendars impact: "Event removed for both sides"
 * - Deposit impact: "Deposit of ₹76,000: Handled per cancellation policy"
 * - Actions: [Keep event] | [Cancel event]
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export type StandardStateKind =
  | 'empty_new_account'
  | 'empty_waiting_quotes'
  | 'loading_skeleton'
  | 'error_sync_failed';

export interface StandardStateDefinition {
  kind: StandardStateKind;
  icon: string;
  title: string;
  description: string;
  primaryActionLabel?: string;
  primaryActionRoute?: string;
  secondaryActionLabel?: string;
  secondaryActionRoute?: string;
}

export const SCREEN_P15_STATES: Record<StandardStateKind, StandardStateDefinition> = {
  empty_new_account: {
    kind: 'empty_new_account',
    icon: '+',
    title: 'No events yet',
    description: 'List a service so partners can book you, or post your first request.',
    primaryActionLabel: 'List a service',
    primaryActionRoute: '/(auth)/services',
    secondaryActionLabel: 'Post a request',
    secondaryActionRoute: '/(auth)/requests',
  },
  empty_waiting_quotes: {
    kind: 'empty_waiting_quotes',
    icon: '…',
    title: 'No quotes yet',
    description: '18 providers were notified. Quotes usually arrive within a day (placeholder).',
    primaryActionLabel: 'Invite a saved partner',
    primaryActionRoute: '/(auth)/providers',
    secondaryActionLabel: 'Edit request',
    secondaryActionRoute: '/(auth)/requests',
  },
  loading_skeleton: {
    kind: 'loading_skeleton',
    icon: '⏳',
    title: 'Loading',
    description: 'Skeleton rows keep the layout steady while data loads.',
  },
  error_sync_failed: {
    kind: 'error_sync_failed',
    icon: '!',
    title: 'We could not sync Outlook',
    description:
      'Your Brightbook calendar is up to date, but Outlook events may be missing.',
    primaryActionLabel: 'Try again',
    primaryActionRoute: '/(auth)/calendar',
    secondaryActionLabel: 'Reconnect',
    secondaryActionRoute: '/(admin)/integrations',
  },
};

export const CANCELLATION_REASONS = [
  'Schedule conflict',
  'Client requested change',
  'Equipment unavailability',
  'Venue access issue',
  'Force majeure',
  'Other',
];

export interface CancelEventPayload {
  eventId: string;
  eventTitle: string;
  counterpartyName: string;
  dateStr: string;
  timeWindow: string;
  depositAmount: number;
  reason: string;
  messageToCounterparty?: string;
}

export interface CancellationResult {
  eventId: string;
  status: 'Cancelled';
  cancelledAt: string;
  reason: string;
  messageSent: string;
  calendarsUpdated: boolean;
  depositPolicyTerm: string;
  notificationDispatchedTo: string;
}

export const SEED_CANCEL_EVENT_PAYLOAD: CancelEventPayload = {
  eventId: 'ev-client-briefing',
  eventTitle: 'Client briefing AV setup',
  counterpartyName: 'Harbor Legal',
  dateStr: 'Dec 4, 2026',
  timeWindow: '13:00 – 17:00',
  depositAmount: 76000,
  reason: 'Schedule conflict',
  messageToCounterparty: 'Apologies, we need to cancel due to a clash.',
};

/**
 * Execute event cancellation adhering to Brightbook terms
 * PDF: "Event removed for both sides. Deposit of ₹76,000 handled per cancellation policy."
 */
export function executeEventCancellation(
  payload: CancelEventPayload,
  daysBeforeEvent: number = 12
): CancellationResult {
  const isWithin14Days = daysBeforeEvent <= 14;
  const depositPolicyTerm = isWithin14Days
    ? `Non-refundable deposit of ${formatINR(payload.depositAmount)} retained under 14-day policy`
    : `50% deposit (${formatINR(payload.depositAmount * 0.5)}) refunded per standard policy`;

  return {
    eventId: payload.eventId,
    status: 'Cancelled',
    cancelledAt: 'Just now',
    reason: payload.reason,
    messageSent:
      payload.messageToCounterparty || 'Apologies, we need to cancel due to a clash.',
    calendarsUpdated: true,
    depositPolicyTerm,
    notificationDispatchedTo: payload.counterpartyName,
  };
}
