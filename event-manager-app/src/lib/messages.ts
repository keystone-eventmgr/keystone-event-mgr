/**
 * Screen P6: Messaging Center - Business Logic & Data Models
 * Wireframe reference: Screen P6 (Page 8 of Brightbook wireframes)
 * "Messages - All | Events | Requests | Unread"
 * 
 * Left Pane Threads:
 * 1. Harbor Legal (unread: 2, Client briefing AV setup)
 * 2. Kestrel Group (Launch AV · Quote sent)
 * 3. Orion Labs (Reschedule proposed)
 * 4. Delta Freight (Invoice #1042)
 * 
 * Right Pane Active Conversation:
 * Contact: Harbor Legal
 * Context Link: "Linked to: Client briefing AV setup · Dec 4"
 * Messages matching wireframe:
 * - "Hi, can you confirm power requirements for the two mics and projector?"
 * - "Yes. We bring our own power strips. One standard socket near the stage is enough."
 * - "Great. Sharing the venue plan now."
 * - "Venue plan.pdf attached"
 * 
 * PDF Rule: "Every thread is tied to a request or event, so context travels with the conversation. Unread counts also feed the notification center."
 */

export type ThreadCategory = 'All' | 'Events' | 'Requests' | 'Unread';

export interface MessageAttachment {
  id: string;
  name: string;
  size: string;
  downloadUrl: string;
}

export interface ThreadMessage {
  id: string;
  senderName: string;
  isYou: boolean;
  timestamp: string;
  text: string;
  attachment?: MessageAttachment;
}

export interface MessageThread {
  id: string;
  contactName: string;
  contextTitle: string;
  contextLinkText: string;
  contextRoute: string;
  category: 'Events' | 'Requests';
  unreadCount: number;
  statusBadge?: string;
  statusStyle?: 'confirmed' | 'pending' | 'warning' | 'danger';
  messages: ThreadMessage[];
}

export const SEED_MESSAGE_THREADS: MessageThread[] = [
  {
    id: 'th-harbor-legal',
    contactName: 'Harbor Legal',
    contextTitle: 'Client briefing AV setup',
    contextLinkText: 'Linked to: Client briefing AV setup · Dec 4',
    contextRoute: '/(auth)/event-detail',
    category: 'Events',
    unreadCount: 2,
    statusBadge: 'Confirmed',
    statusStyle: 'confirmed',
    messages: [
      {
        id: 'msg-hl-1',
        senderName: 'Harbor Legal',
        isYou: false,
        timestamp: 'Nov 22 · 14:10',
        text: 'Hi, can you confirm power requirements for the two mics and projector?',
      },
      {
        id: 'msg-hl-2',
        senderName: 'Northwind Events',
        isYou: true,
        timestamp: 'Nov 22 · 14:20',
        text: 'Yes. We bring our own power strips. One standard socket near the stage is enough.',
      },
      {
        id: 'msg-hl-3',
        senderName: 'Harbor Legal',
        isYou: false,
        timestamp: 'Nov 22 · 14:25',
        text: 'Great. Sharing the venue plan now.',
      },
      {
        id: 'msg-hl-4',
        senderName: 'Harbor Legal',
        isYou: false,
        timestamp: 'Nov 22 · 14:26',
        text: 'Venue plan.pdf attached',
        attachment: {
          id: 'att-venue-plan',
          name: 'Venue plan.pdf',
          size: '2.4 MB',
          downloadUrl: '#download-venue-plan',
        },
      },
    ],
  },
  {
    id: 'th-kestrel-group',
    contactName: 'Kestrel Group',
    contextTitle: 'Launch AV · Quote sent',
    contextLinkText: 'Linked to: Product launch AV, Kestrel · Nov 24',
    contextRoute: '/(auth)/quote-form',
    category: 'Requests',
    unreadCount: 0,
    statusBadge: 'Quote sent',
    statusStyle: 'pending',
    messages: [
      {
        id: 'msg-kg-1',
        senderName: 'Kestrel Group',
        isYou: false,
        timestamp: 'Nov 21 · 09:30',
        text: 'Can you provide dual wireless handheld mics and a lavalier set?',
      },
      {
        id: 'msg-kg-2',
        senderName: 'Northwind Events',
        isYou: true,
        timestamp: 'Nov 21 · 11:00',
        text: 'We submitted the formal quote (₹1,52,000) including all 3 microphones and sound tech.',
      },
    ],
  },
  {
    id: 'th-orion-labs',
    contactName: 'Orion Labs',
    contextTitle: 'Reschedule proposed',
    contextLinkText: 'Linked to: Stage & Lighting walkthrough · Nov 25',
    contextRoute: '/(auth)/calendar',
    category: 'Events',
    unreadCount: 0,
    statusBadge: 'Reschedule proposed',
    statusStyle: 'warning',
    messages: [
      {
        id: 'msg-ol-1',
        senderName: 'Orion Labs',
        isYou: false,
        timestamp: 'Nov 20 · 16:45',
        text: 'We proposed moving the walkthrough to Nov 25 at 15:00. Does that time work for your team?',
      },
      {
        id: 'msg-ol-2',
        senderName: 'Northwind Events',
        isYou: true,
        timestamp: 'Nov 20 · 17:10',
        text: 'Checking technician availability now. We will confirm via the calendar.',
      },
    ],
  },
  {
    id: 'th-delta-freight',
    contactName: 'Delta Freight',
    contextTitle: 'Invoice #1042',
    contextLinkText: 'Linked to: Invoice #1042 · Overdue',
    contextRoute: '/(admin)/billing',
    category: 'Requests',
    unreadCount: 0,
    statusBadge: 'Invoice #1042',
    statusStyle: 'danger',
    messages: [
      {
        id: 'msg-df-1',
        senderName: 'Delta Freight',
        isYou: false,
        timestamp: 'Nov 18 · 10:00',
        text: 'Our finance department has queued invoice #1042 (₹1,52,000) for payment release.',
      },
      {
        id: 'msg-df-2',
        senderName: 'Northwind Events',
        isYou: true,
        timestamp: 'Nov 18 · 11:30',
        text: 'Thank you. Please share the UTR reference once initiated.',
      },
    ],
  },
];

/**
 * Filter threads by tab and optional search query
 */
export function filterThreads(
  threads: MessageThread[],
  categoryTab: ThreadCategory,
  query: string = ''
): MessageThread[] {
  const q = query.trim().toLowerCase();
  return threads.filter((thread) => {
    // Tab filter
    if (categoryTab === 'Events' && thread.category !== 'Events') return false;
    if (categoryTab === 'Requests' && thread.category !== 'Requests') return false;
    if (categoryTab === 'Unread' && thread.unreadCount === 0) return false;

    // Search query
    if (q) {
      const matchContact = thread.contactName.toLowerCase().includes(q);
      const matchTitle = thread.contextTitle.toLowerCase().includes(q);
      const matchText = thread.messages.some((m) =>
        m.text.toLowerCase().includes(q)
      );
      if (!matchContact && !matchTitle && !matchText) return false;
    }

    return true;
  });
}

/**
 * Send a message to an active thread
 */
export function sendMessageToThread(
  threads: MessageThread[],
  threadId: string,
  text: string,
  attachment?: MessageAttachment
): {
  updatedThreads: MessageThread[];
  sentMessage: ThreadMessage;
} {
  const targetThread = threads.find((t) => t.id === threadId);
  if (!targetThread) {
    throw new Error(`Thread not found: ${threadId}`);
  }

  const sentMessage: ThreadMessage = {
    id: `msg-${Date.now()}`,
    senderName: 'Northwind Events',
    isYou: true,
    timestamp: 'Just now',
    text: text.trim(),
    attachment,
  };

  const updatedThreads = threads.map((t) => {
    if (t.id === threadId) {
      return {
        ...t,
        messages: [...t.messages, sentMessage],
      };
    }
    return t;
  });

  return { updatedThreads, sentMessage };
}

/**
 * Mark a thread as read (clears unread badge)
 */
export function markThreadAsRead(
  threads: MessageThread[],
  threadId: string
): MessageThread[] {
  return threads.map((t) => {
    if (t.id === threadId) {
      return { ...t, unreadCount: 0 };
    }
    return t;
  });
}

/**
 * Calculate total unread count across all threads for notification badge
 */
export function getTotalUnreadCount(threads: MessageThread[]): number {
  return threads.reduce((acc, t) => acc + t.unreadCount, 0);
}
