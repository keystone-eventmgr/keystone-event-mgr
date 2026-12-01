import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  INITIAL_PREFERENCES_STATE,
  togglePreferenceChannel,
  isPushSuppressedByQuietHours,
} from '../src/lib/notification-preferences.ts';

test('Screen P12 - Seed grid contains all 8 event types from PDF wireframe', () => {
  const { grid } = INITIAL_PREFERENCES_STATE;
  assert.equal(grid.length, 8);

  const ids = grid.map((r) => r.id);
  assert.deepEqual(ids, [
    'new_request',
    'quote_status',
    'reschedule_proposed',
    'new_message',
    'event_reminder',
    'invoice_overdue',
    'payment_received',
    'weekly_summary',
  ]);
});

test('Screen P12 Rule - Urgent categories have locked in-app delivery', () => {
  const { grid } = INITIAL_PREFERENCES_STATE;

  const reschedule = grid.find((r) => r.id === 'reschedule_proposed');
  assert.equal(reschedule.isUrgentLock, true);
  assert.equal(reschedule.inApp, true);

  const invoice = grid.find((r) => r.id === 'invoice_overdue');
  assert.equal(invoice.isUrgentLock, true);
  assert.equal(invoice.inApp, true);

  // Attempt to disable in-app on urgent reschedule
  const mutated1 = togglePreferenceChannel(grid, 'reschedule_proposed', 'inApp');
  assert.equal(mutated1.find((r) => r.id === 'reschedule_proposed').inApp, true);

  // Attempt to disable in-app on overdue invoice
  const mutated2 = togglePreferenceChannel(grid, 'invoice_overdue', 'inApp');
  assert.equal(mutated2.find((r) => r.id === 'invoice_overdue').inApp, true);
});

test('Screen P12 - Non-locked channels toggle successfully', () => {
  const { grid } = INITIAL_PREFERENCES_STATE;

  // Toggle email on new request
  assert.equal(grid[0].email, true);
  const toggledEmail = togglePreferenceChannel(grid, 'new_request', 'email');
  assert.equal(toggledEmail[0].email, false);

  // Toggle mobile push on weekly summary
  const weekly = grid.find((r) => r.id === 'weekly_summary');
  assert.equal(weekly.mobilePush, false);
  const toggledPush = togglePreferenceChannel(grid, 'weekly_summary', 'mobilePush');
  assert.equal(toggledPush.find((r) => r.id === 'weekly_summary').mobilePush, true);
});

test('Screen P12 - Quiet hours overnight logic (20:00 to 08:00)', () => {
  const quietHours = { enabled: true, startTime: '20:00', endTime: '08:00' };

  // Night time: 22:30 -> suppressed
  assert.equal(isPushSuppressedByQuietHours('22:30', quietHours), true);

  // Early morning: 03:00 -> suppressed
  assert.equal(isPushSuppressedByQuietHours('03:00', quietHours), true);

  // Edge: 20:00 -> suppressed
  assert.equal(isPushSuppressedByQuietHours('20:00', quietHours), true);

  // Day time: 10:15 -> allowed
  assert.equal(isPushSuppressedByQuietHours('10:15', quietHours), false);

  // Afternoon: 14:00 -> allowed
  assert.equal(isPushSuppressedByQuietHours('14:00', quietHours), false);

  // When quiet hours disabled -> always allowed
  assert.equal(isPushSuppressedByQuietHours('23:00', { ...quietHours, enabled: false }), false);
});
