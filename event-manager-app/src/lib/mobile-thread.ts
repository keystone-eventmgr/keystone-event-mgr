/**
 * Mobile Companion Suite: Screen M4 (Contextual Message Thread) - Business Logic & Data Models
 * Wireframe reference: Screen M4 (Page 26 of Brightbook wireframes)
 * 
 * Wireframe specifications:
 * - Header: ‹ Harbor Legal
 * - Sticky contextual bar: "Client briefing AV setup · Dec 4" (clickable -> event detail)
 * - Status pill: "Awaiting you"
 * - Messages stream:
 *   1. Priya S. (Harbor Legal job): "Can you confirm power requirements for the mics and projector?"
 *   2. You: "Yes. We bring our own power strips. One standard socket near the stage is enough."
 *   3. Priya S.: "Great. Sharing the venue plan now." + 📎 Venue plan.pdf
 * - Bottom message composer: [Message input] [Send]
 * - Bottom navigation: [ Home | Calendar | Requests | Messages (active) | More ]
 */

export interface MobileAttachment {
  id: string;
  fileName: string;
  fileSize: string;
  downloadUrl: string;
}

export interface MobileMessageBubble {
  id: string;
  senderName: string;
  senderSubtitle?: string; // e.g. "From Priya S. · Harbor Legal job"
  text: string;
  timestamp: string;
  isMine: boolean;
  attachment?: MobileAttachment;
}

export interface MobileThreadContext {
  threadId: string;
  counterpartyName: string;
  eventTitle: string;
  eventDate: string;
  eventRoute: string;
  statusBadge: string; // "Awaiting you", "Active", "Replied"
}

export const SEED_MOBILE_THREAD_CONTEXT: MobileThreadContext = {
  threadId: 'th-mob-harbor',
  counterpartyName: 'Harbor Legal',
  eventTitle: 'Client briefing AV setup',
  eventDate: 'Dec 4',
  eventRoute: '/(auth)/event-detail',
  statusBadge: 'Awaiting you',
};

export const SEED_MOBILE_THREAD_MESSAGES: MobileMessageBubble[] = [
  {
    id: 'msg-mob-1',
    senderName: 'Priya S.',
    senderSubtitle: 'From Priya S. · Harbor Legal job',
    text: 'Can you confirm power requirements for the mics and projector?',
    timestamp: '09:30',
    isMine: false,
  },
  {
    id: 'msg-mob-2',
    senderName: 'Northwind Events (You)',
    text: 'Yes. We bring our own power strips. One standard socket near the stage is enough.',
    timestamp: '09:35',
    isMine: true,
  },
  {
    id: 'msg-mob-3',
    senderName: 'Priya S.',
    text: 'Great. Sharing the venue plan now.',
    timestamp: '09:38',
    isMine: false,
    attachment: {
      id: 'att-venue-plan',
      fileName: 'Venue plan.pdf',
      fileSize: '2.4 MB',
      downloadUrl: '/downloads/venue-plan.pdf',
    },
  },
];

export function getMobileThreadContext(): MobileThreadContext {
  return SEED_MOBILE_THREAD_CONTEXT;
}

export function getMobileThreadMessages(): MobileMessageBubble[] {
  return SEED_MOBILE_THREAD_MESSAGES;
}

export function sendMobileThreadMessage(
  messages: MobileMessageBubble[],
  text: string
): { updatedMessages: MobileMessageBubble[]; updatedContext: MobileThreadContext } {
  const newBubble: MobileMessageBubble = {
    id: `msg-mob-${Date.now()}`,
    senderName: 'Northwind Events (You)',
    text: text.trim(),
    timestamp: new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    isMine: true,
  };

  const updatedContext: MobileThreadContext = {
    ...SEED_MOBILE_THREAD_CONTEXT,
    statusBadge: 'Replied',
  };

  return {
    updatedMessages: [...messages, newBubble],
    updatedContext,
  };
}
