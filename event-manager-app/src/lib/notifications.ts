/**
 * Screen P11: Notification Center - Business Logic & Data Models
 * Wireframe reference: Screen P11 (Page 13 of Brightbook wireframes)
 * Tabs: All | Actions needed | Events | Payments
 * Chronological groups: Today | Yesterday | Earlier
 * Action buttons: Send quote | Review | Reply | Confirmed | Overdue
 */

export type NotificationTab = 'all' | 'actions_needed' | 'events' | 'payments';

export type NotificationCategory = 'request' | 'events' | 'payments' | 'messages' | 'network';

export type NotificationActionType =
  | 'send_quote'
  | 'review'
  | 'reply'
  | 'confirmed'
  | 'overdue'
  | 'none';

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  dateGroup: 'Today' | 'Yesterday' | 'Earlier';
  category: NotificationCategory;
  actionType: NotificationActionType;
  actionLabel: string;
  isActionable: boolean;
  isUnread: boolean;
  targetRoute: string;
}

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'New request matching you: AV setup, 80 guests',
    subtitle: 'Harbor Legal · Dec 4 · budget ₹1,20,000 – ₹2,00,000',
    timestamp: '9:30',
    dateGroup: 'Today',
    category: 'request',
    actionType: 'send_quote',
    actionLabel: 'Send quote',
    isActionable: true,
    isUnread: true,
    targetRoute: '/quote-form',
  },
  {
    id: 'notif-2',
    title: 'Reschedule proposed',
    subtitle: 'Orion Labs moved Catering Tasting to Nov 26, 2 pm',
    timestamp: '9:05',
    dateGroup: 'Today',
    category: 'events',
    actionType: 'review',
    actionLabel: 'Review',
    isActionable: true,
    isUnread: true,
    targetRoute: '/calendar',
  },
  {
    id: 'notif-3',
    title: 'New message from Harbor Legal',
    subtitle: 'Can you confirm power requirements?',
    timestamp: '8:40',
    dateGroup: 'Today',
    category: 'messages',
    actionType: 'reply',
    actionLabel: 'Reply',
    isActionable: true,
    isUnread: true,
    targetRoute: '/messages',
  },
  {
    id: 'notif-4',
    title: 'Quote accepted: Client briefing AV setup',
    subtitle: 'Deposit of ₹76,000 received',
    timestamp: '17:12',
    dateGroup: 'Yesterday',
    category: 'payments',
    actionType: 'confirmed',
    actionLabel: 'Confirmed',
    isActionable: false,
    isUnread: true,
    targetRoute: '/event-detail',
  },
  {
    id: 'notif-5',
    title: 'Invoice #1042 is overdue',
    subtitle: 'Delta Freight · ₹1,52,000',
    timestamp: '09:00',
    dateGroup: 'Yesterday',
    category: 'payments',
    actionType: 'overdue',
    actionLabel: 'Overdue',
    isActionable: true,
    isUnread: true,
    targetRoute: '/payments',
  },
  {
    id: 'notif-6',
    title: 'Reminder: Team offsite setup tomorrow',
    subtitle: 'Orion Labs · Nov 23, 10:00',
    timestamp: 'Nov 20',
    dateGroup: 'Earlier',
    category: 'events',
    actionType: 'none',
    actionLabel: '',
    isActionable: false,
    isUnread: false,
    targetRoute: '/calendar',
  },
  {
    id: 'notif-7',
    title: 'Kestrel Group added you as a saved partner',
    subtitle: 'Added Northwind Events to preferred roster',
    timestamp: 'Nov 19',
    dateGroup: 'Earlier',
    category: 'network',
    actionType: 'none',
    actionLabel: '',
    isActionable: false,
    isUnread: false,
    targetRoute: '/providers',
  },
];

/**
 * Filter notifications by tab
 */
export function filterNotifications(
  notifications: NotificationItem[],
  tab: NotificationTab
): NotificationItem[] {
  switch (tab) {
    case 'actions_needed':
      return notifications.filter((n) => n.isActionable);
    case 'events':
      return notifications.filter((n) => n.category === 'events' || n.category === 'request');
    case 'payments':
      return notifications.filter((n) => n.category === 'payments');
    case 'all':
    default:
      return notifications;
  }
}

/**
 * Calculate unread notifications count
 */
export function getUnreadCount(notifications: NotificationItem[]): number {
  return notifications.filter((n) => n.isUnread).length;
}

/**
 * Mark all notifications as read
 */
export function markAllAsRead(notifications: NotificationItem[]): NotificationItem[] {
  return notifications.map((n) => ({ ...n, isUnread: false }));
}

/**
 * Mark a single notification as read
 */
export function markAsRead(notifications: NotificationItem[], id: string): NotificationItem[] {
  return notifications.map((n) => (n.id === id ? { ...n, isUnread: false } : n));
}

/**
 * Group notifications chronologically by date group preserving order
 */
export function groupNotificationsByDate(
  notifications: NotificationItem[]
): { groupName: 'Today' | 'Yesterday' | 'Earlier'; items: NotificationItem[] }[] {
  const groups: ('Today' | 'Yesterday' | 'Earlier')[] = ['Today', 'Yesterday', 'Earlier'];
  const result: { groupName: 'Today' | 'Yesterday' | 'Earlier'; items: NotificationItem[] }[] = [];

  for (const group of groups) {
    const items = notifications.filter((n) => n.dateGroup === group);
    if (items.length > 0) {
      result.push({ groupName: group, items });
    }
  }

  return result;
}
