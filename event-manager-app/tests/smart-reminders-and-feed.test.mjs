import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateLeaveByTime,
  buildReminderLadderForBooking,
  buildRunningLateMessage,
  formatLockScreenSafeBody,
  DEFAULT_REMINDER_SETTINGS,
} from '../src/lib/reminder-ladder.ts';
import { buildFeedUrls, calendarFeedApi } from '../src/lib/calendar-feed.ts';

const APP_DIR = path.resolve(import.meta.dirname, '..');

describe('Phases 2–4: Calendar Subscription Feed, PWA/Push & Smart Reminder Ladder', () => {
  const sampleBooking = {
    id: 'bk-rem-1',
    providerId: 'user-001',
    partnerId: 'Orion Labs Setup',
    title: 'Orion Labs Setup',
    location: 'Indiranagar Club Hall',
    date: new Date(2026, 11, 22),
    startTime: '15:00',
    endTime: '18:00',
    timeZone: 'Asia/Kolkata',
    status: 'confirmed',
    totalAmount: 95000,
    checklist: ['Stage mic kit', 'HDMI switcher'],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('Phase 2: Generates random feed tokens, webcal:// URLs, and supports regeneration & revocation', async () => {
    const t1 = await calendarFeedApi.getOrCreateToken('user-feed-test');
    assert.ok(t1.token.length >= 32);

    const urls = buildFeedUrls(t1.token);
    assert.match(urls.httpsUrl, /^https:\/\/.*\/api\/calendar\/.*\.ics$/);
    assert.match(urls.webcalUrl, /^webcal:\/\/.*\/api\/calendar\/.*\.ics$/);

    const t2 = await calendarFeedApi.regenerateToken('user-feed-test');
    assert.notEqual(t2.token, t1.token);

    await calendarFeedApi.revokeToken('user-feed-test');
  });

  it('Phase 3: PWA manifest.json (standalone) and Service Worker sw.js exist and are valid', () => {
    const manifestPath = path.join(APP_DIR, 'public/manifest.json');
    const swPath = path.join(APP_DIR, 'public/sw.js');
    assert.ok(fs.existsSync(manifestPath));
    assert.ok(fs.existsSync(swPath));

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.display, 'standalone');
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

    const swSrc = fs.readFileSync(swPath, 'utf8');
    assert.match(swSrc, /addEventListener\('push'/);
    assert.match(swSrc, /addEventListener\('notificationclick'/);
  });

  it('Phase 4: Calculates leave-by time = start - travel - buffer', () => {
    const startUtc = new Date('2026-12-22T09:30:00.000Z'); // 15:00 IST
    const leaveBy = calculateLeaveByTime(startUtc, 35, 15);
    assert.equal(leaveBy.toISOString(), '2026-12-22T08:40:00.000Z'); // 14:10 IST
  });

  it('Phase 4: Schedules 4-step ladder + email fallback with unique idempotency keys', () => {
    const plans = buildReminderLadderForBooking(sampleBooking, DEFAULT_REMINDER_SETTINGS, 'dev-1');
    assert.equal(plans.length, 5); // 4 push steps + 1 ten_min_followup email fallback

    const stepTypes = plans.map((p) => p.stepType);
    assert.ok(stepTypes.includes('day_before'));
    assert.ok(stepTypes.includes('morning_digest'));
    assert.ok(stepTypes.includes('leave_by'));
    assert.ok(stepTypes.includes('ten_min_followup'));

    const uniqueKeys = new Set(plans.map((p) => p.idempotencyKey));
    assert.equal(uniqueKeys.size, plans.length);
  });

  it('Phase 4: Cancelled, muted, or calendar-alarms-only appointments schedule zero app reminders', () => {
    assert.equal(
      buildReminderLadderForBooking({ ...sampleBooking, status: 'cancelled' }).length,
      0
    );
    assert.equal(
      buildReminderLadderForBooking({ ...sampleBooking, mutedReminders: true }).length,
      0
    );
    assert.equal(
      buildReminderLadderForBooking(sampleBooking, {
        ...DEFAULT_REMINDER_SETTINGS,
        reminderSource: 'calendar_alarms',
      }).length,
      0
    );
  });

  it('Phase 4: Lock-screen text omits sensitive amounts/notes and running-late builds 5/10/15m messages', () => {
    const lockText = formatLockScreenSafeBody('leave_by', sampleBooking, new Date('2026-12-22T08:40:00.000Z'));
    assert.doesNotMatch(lockText, /95000/);
    assert.match(lockText, /Leave by/);

    const lateMsg = buildRunningLateMessage(sampleBooking, 10);
    assert.match(lateMsg, /10 minutes late/);
  });

  it('Deep-link ?bookingId opening & mutation reminder sync are wired', () => {
    const calSrc = fs.readFileSync(path.join(APP_DIR, 'src/app/(auth)/calendar.tsx'), 'utf8');
    const crudSrc = fs.readFileSync(path.join(APP_DIR, 'src/lib/supabase-crud.ts'), 'utf8');

    assert.match(calSrc, /params\?\.bookingId/);
    assert.match(calSrc, /setDrawerBooking\(target\)/);
    assert.match(crudSrc, /syncBookingReminders/);
  });
});
