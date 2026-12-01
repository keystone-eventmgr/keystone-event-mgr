/**
 * Screen P5: Event Detail - Business Logic & Data Models
 * Wireframe reference: Screen P5 (Page 7 of Brightbook wireframes)
 * "Client briefing AV setup - Confirmed - Dec 4, 2026 · 13:00 – 17:00 · Indiranagar, Bengaluru"
 * 
 * Sections:
 * 1. Overview (Requester, Provider, Scope, Price)
 * 2. Status timeline (Request posted, Quote accepted, Deposit paid, Event day, Final invoice & review)
 * 3. Mark complete CTA
 * 4. Attendees and assignments (Rahul M., Anita D., Ravi N.)
 * 5. Payment breakdown (Deposit 50% paid, Balance due after event)
 * 6. Conversation preview ("Can you confirm power requirements?")
 * 7. Files list (Venue plan.pdf, Power requirements.docx) & Add file
 * 8. Reschedule (proposes new time) & Cancel (guardrails)
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export type EventStatus = 'Confirmed' | 'Completed' | 'Cancelled' | 'Reschedule Proposed';

export interface TimelineStep {
  id: string;
  label: string;
  dateStr: string;
  status: 'completed' | 'active' | 'pending';
}

export interface AttendeeAssignment {
  id: string;
  name: string;
  role: string;
  status: 'Accepted' | 'Awaiting';
}

export interface AttachedFile {
  id: string;
  name: string;
  size: string;
  downloadUrl: string;
}

export interface EventDetailData {
  id: string;
  title: string;
  status: EventStatus;
  dateStr: string;
  timeWindow: string;
  location: string;
  overview: {
    requester: string;
    provider: string;
    scope: string;
    price: number;
    gstRate: number;
  };
  timeline: TimelineStep[];
  attendees: AttendeeAssignment[];
  payment: {
    depositAmount: number;
    depositStatus: 'paid' | 'pending';
    depositNote: string;
    balanceAmount: number;
    balanceStatus: 'due after event' | 'invoiced' | 'paid';
    balanceNote: string;
    totalAmount: number;
  };
  conversation: {
    threadId: string;
    lastSender: string;
    lastMessage: string;
    unreadCount: number;
  };
  files: AttachedFile[];
  rescheduleProposal?: {
    proposedDate: string;
    proposedTime: string;
    proposedBy: string;
    note?: string;
  };
  cancellationNotice?: {
    cancelledBy: string;
    reason: string;
    depositPolicyNote: string;
  };
}

export const SEED_EVENT_DETAIL: EventDetailData = {
  id: 'ev-client-briefing',
  title: 'Client briefing AV setup',
  status: 'Confirmed',
  dateStr: 'Dec 4, 2026',
  timeWindow: '13:00 – 17:00',
  location: 'Indiranagar, Bengaluru',
  overview: {
    requester: 'Harbor Legal',
    provider: 'Northwind Events',
    scope: 'Projector, 2 wireless mics, on-site technician',
    price: 152000,
    gstRate: 0.18,
  },
  timeline: [
    {
      id: 'step-1',
      label: 'Request posted',
      dateStr: 'Nov 21',
      status: 'completed',
    },
    {
      id: 'step-2',
      label: 'Quote accepted',
      dateStr: 'Nov 22',
      status: 'completed',
    },
    {
      id: 'step-3',
      label: 'Deposit paid',
      dateStr: 'Nov 22',
      status: 'completed',
    },
    {
      id: 'step-4',
      label: 'Event day',
      dateStr: 'Dec 4',
      status: 'active',
    },
    {
      id: 'step-5',
      label: 'Final invoice and review',
      dateStr: 'Post-event',
      status: 'pending',
    },
  ],
  attendees: [
    {
      id: 'att-1',
      name: 'Rahul M.',
      role: 'lead technician',
      status: 'Accepted',
    },
    {
      id: 'att-2',
      name: 'Anita D.',
      role: 'coordinator',
      status: 'Awaiting',
    },
    {
      id: 'att-3',
      name: 'Ravi N.',
      role: 'Harbor Legal contact',
      status: 'Accepted',
    },
  ],
  payment: {
    depositAmount: 76000,
    depositStatus: 'paid',
    depositNote: '₹76,000 paid',
    balanceAmount: 76000,
    balanceStatus: 'due after event',
    balanceNote: '₹76,000 due after event',
    totalAmount: 152000,
  },
  conversation: {
    threadId: 'th-harbor-legal',
    lastSender: 'Harbor Legal',
    lastMessage: 'Can you confirm power requirements?',
    unreadCount: 0,
  },
  files: [
    {
      id: 'file-1',
      name: 'Venue plan.pdf',
      size: '2.4 MB',
      downloadUrl: '#download-venue-plan',
    },
    {
      id: 'file-2',
      name: 'Power requirements.docx',
      size: '140 KB',
      downloadUrl: '#download-power-requirements',
    },
  ],
};

/**
 * Action: Mark Complete
 * PDF: "Mark complete -> Final invoice and review"
 */
export function markEventComplete(event: EventDetailData): EventDetailData {
  return {
    ...event,
    status: 'Completed',
    timeline: event.timeline.map((step) => {
      if (step.id === 'step-4') {
        return { ...step, status: 'completed' as const };
      }
      if (step.id === 'step-5') {
        return { ...step, status: 'active' as const };
      }
      return step;
    }),
    payment: {
      ...event.payment,
      balanceStatus: 'invoiced',
      balanceNote: '₹76,000 final invoice sent',
    },
  };
}

/**
 * Action: Propose Reschedule
 * PDF Footnote: "Reschedule proposes a new time to the other party instead of changing it unilaterally."
 */
export function proposeReschedule(
  event: EventDetailData,
  proposedDate: string,
  proposedTime: string,
  note?: string
): EventDetailData {
  return {
    ...event,
    status: 'Reschedule Proposed',
    rescheduleProposal: {
      proposedDate,
      proposedTime,
      proposedBy: event.overview.provider,
      note,
    },
  };
}

/**
 * Action: Cancel Event
 * Non-refundable deposit policy guardrail
 */
export function cancelEvent(
  event: EventDetailData,
  reason: string,
  cancelledBy: string = 'Requester'
): EventDetailData {
  return {
    ...event,
    status: 'Cancelled',
    cancellationNotice: {
      cancelledBy,
      reason,
      depositPolicyNote:
        '50% deposit (₹76,000) is non-refundable per Brightbook 14-day cancellation policy.',
    },
  };
}

/**
 * Action: Add File Attachment
 */
export function addEventFile(
  event: EventDetailData,
  fileName: string,
  fileSize: string = '1.2 MB'
): EventDetailData {
  const newFile: AttachedFile = {
    id: `file-${Date.now()}`,
    name: fileName,
    size: fileSize,
    downloadUrl: `#download-${fileName.toLowerCase().replace(/\s+/g, '-')}`,
  };
  return {
    ...event,
    files: [...event.files, newFile],
  };
}

/**
 * Action: Toggle Attendee Status
 */
export function updateAttendeeStatus(
  event: EventDetailData,
  attendeeId: string,
  newStatus: 'Accepted' | 'Awaiting'
): EventDetailData {
  return {
    ...event,
    attendees: event.attendees.map((att) =>
      att.id === attendeeId ? { ...att, status: newStatus } : att
    ),
  };
}

/**
 * Action: Generate Google Maps Navigation URL for Event Location
 */
export function generateEventGoogleMapsUrl(location: string, title?: string): string {
  const query = encodeURIComponent(title ? `${title}, ${location}` : location);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/**
 * Action: Generate Telephone Dialer URL
 */
export function generateEventPhoneUrl(phone = '+919845012345'): string {
  const sanitized = phone.replace(/[^0-9+]/g, '');
  return `tel:${sanitized}`;
}

/**
 * Action: Get Plain-Language Voice Summary for Low-Literacy / Field Users
 */
export function getEventReadAloudSummary(event: EventDetailData): string {
  return `${event.title} with ${event.overview.requester}. Location is ${event.location}. Scheduled date is ${event.dateStr}, from ${event.timeWindow}. Current status is ${event.status}.`;
}
