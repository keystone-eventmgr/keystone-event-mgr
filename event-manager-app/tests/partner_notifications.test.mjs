import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SEED_NOTIFICATIONS,
  filterNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
  groupNotificationsByDate,
} from '../src/lib/notifications.ts';

test('Screen P11 - Seed notifications match PDF wireframe entries and initial count', () => {
  assert.equal(SEED_NOTIFICATIONS.length, 7);
  // Wireframe subtitle badge: "5 unread"
  assert.equal(getUnreadCount(SEED_NOTIFICATIONS), 5);

  const todayItems = SEED_NOTIFICATIONS.filter((n) => n.dateGroup === 'Today');
  assert.equal(todayItems.length, 3);
  assert.equal(todayItems[0].actionLabel, 'Send quote');
  assert.equal(todayItems[1].actionLabel, 'Review');
  assert.equal(todayItems[2].actionLabel, 'Reply');

  const yesterdayItems = SEED_NOTIFICATIONS.filter((n) => n.dateGroup === 'Yesterday');
  assert.equal(yesterdayItems.length, 2);
  assert.equal(yesterdayItems[0].actionLabel, 'Confirmed');
  assert.equal(yesterdayItems[1].actionLabel, 'Overdue');
});

test('Screen P11 - Filtering by tabs: All, Actions needed, Events, Payments', () => {
  // All tab
  const all = filterNotifications(SEED_NOTIFICATIONS, 'all');
  assert.equal(all.length, 7);

  // Actions needed tab
  const actionsNeeded = filterNotifications(SEED_NOTIFICATIONS, 'actions_needed');
  assert.equal(actionsNeeded.length, 4); // Send quote, Review, Reply, Overdue
  actionsNeeded.forEach((item) => assert.equal(item.isActionable, true));

  // Events tab
  const events = filterNotifications(SEED_NOTIFICATIONS, 'events');
  assert.equal(events.length, 3); // AV setup request, Reschedule proposed, Reminder offsite

  // Payments tab
  const payments = filterNotifications(SEED_NOTIFICATIONS, 'payments');
  assert.equal(payments.length, 2); // Quote accepted deposit ₹76,000, Invoice #1042 overdue ₹1,52,000
});

test('Screen P11 - Mark all read and individual mark read updates unread status and count', () => {
  assert.equal(getUnreadCount(SEED_NOTIFICATIONS), 5);

  // Individual mark read
  const markedOne = markAsRead(SEED_NOTIFICATIONS, 'notif-1');
  assert.equal(getUnreadCount(markedOne), 4);
  assert.equal(markedOne.find((n) => n.id === 'notif-1').isUnread, false);

  // Mark all read
  const markedAll = markAllAsRead(SEED_NOTIFICATIONS);
  assert.equal(getUnreadCount(markedAll), 0);
  markedAll.forEach((n) => assert.equal(n.isUnread, false));
});

test('Screen P11 - Grouping preserves chronological buckets: Today, Yesterday, Earlier', () => {
  const groups = groupNotificationsByDate(SEED_NOTIFICATIONS);
  assert.equal(groups.length, 3);
  assert.equal(groups[0].groupName, 'Today');
  assert.equal(groups[0].items.length, 3);
  assert.equal(groups[1].groupName, 'Yesterday');
  assert.equal(groups[1].items.length, 2);
  assert.equal(groups[2].groupName, 'Earlier');
  assert.equal(groups[2].items.length, 2);
});
