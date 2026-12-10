import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  REFERENCE_TODAY,
  CALENDAR_VIEW_OPTIONS,
  CORE_SERVICE_VERTICALS,
  isPastCalendarDate,
  isSameCalendarDay,
  getDateRangeForView,
  buildDayEntriesSummary,
  buildRangeEntries,
  formatDisplayDateDDMMYYYY,
} from '../src/lib/calendar-views.ts';
import { EVENT_SERVICE_CATEGORIES, ALL_EVENT_SERVICES } from '../src/lib/services.ts';

const SRC_DIR = path.resolve(import.meta.dirname, '../src');

describe('Calendar Views, Past-Date View-Only, & UI Fixes Suite', () => {
  it('Issue 1: Landing routes redirect to /(auth)/calendar and Calendar defaults to Month View on focus', () => {
    const indexSrc = fs.readFileSync(path.join(SRC_DIR, 'app/index.tsx'), 'utf8');
    const loginSrc = fs.readFileSync(path.join(SRC_DIR, 'app/login.tsx'), 'utf8');
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');

    assert.match(indexSrc, /router\.replace\('\/\(auth\)\/calendar'\)/);
    assert.doesNotMatch(indexSrc, /router\.replace\(['"]\/\(auth\)\/dashboard['"]\)/);
    assert.match(loginSrc, /router\.replace\('\/\(auth\)\/calendar'\)/);
    assert.match(calSrc, /useState<CalendarViewMode>\('month'\)/);
    assert.match(calSrc, /useFocusEffect\(/);
    assert.match(calSrc, /setViewMode\('month'\)/);
  });

  it('Issue 2: Duplicate Calendar/Map primaryMenuContainer removed from calendar.tsx horizontal black strip', () => {
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');
    assert.doesNotMatch(calSrc, /styles\.primaryMenuContainer/);
  });

  it('Issue 3 & 7: Horizontal black strip has all 5 centred options and consistent date ranges', () => {
    assert.deepEqual(
      CALENDAR_VIEW_OPTIONS.map((o) => o.label),
      ['Today', 'Week', 'Month', 'Full List', 'Select From Date – To Date']
    );

    const todayRange = getDateRangeForView('today');
    assert.equal(formatDisplayDateDDMMYYYY(todayRange.start), '18/11/2026');
    assert.equal(formatDisplayDateDDMMYYYY(todayRange.end), '18/11/2026');

    const weekRange = getDateRangeForView('week');
    assert.equal(formatDisplayDateDDMMYYYY(weekRange.start), '18/11/2026');
    assert.equal(formatDisplayDateDDMMYYYY(weekRange.end), '24/11/2026');

    const monthRange = getDateRangeForView('month');
    assert.equal(formatDisplayDateDDMMYYYY(monthRange.start), '18/11/2026');
    assert.equal(formatDisplayDateDDMMYYYY(monthRange.end), '30/11/2026');

    const customRange = getDateRangeForView(
      'date_range',
      new Date(2026, 10, 20),
      new Date(2026, 10, 25)
    );
    assert.equal(formatDisplayDateDDMMYYYY(customRange.start), '20/11/2026');
    assert.equal(formatDisplayDateDDMMYYYY(customRange.end), '25/11/2026');
  });

  it('Issue 4: Past dates are strictly identified as view-only and future/today remain active', () => {
    assert.equal(isPastCalendarDate(new Date(2026, 10, 14)), true);
    assert.equal(isPastCalendarDate(new Date(2026, 10, 17)), true);
    assert.equal(isPastCalendarDate(new Date(2026, 10, 18)), false);
    assert.equal(isPastCalendarDate(new Date(2026, 10, 23)), false);
    assert.equal(isSameCalendarDay(REFERENCE_TODAY, new Date(2026, 10, 18)), true);

    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');
    assert.match(calSrc, /disabled=\{isPastSelected\}/);
    assert.match(calSrc, /VIEW ONLY \(PAST DATE\)/);
  });

  it('Issue 5: Month card weekday headers and legend text are bright white and bold', () => {
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');
    assert.match(calSrc, /weekdayLabel:\s*\{[^}]*color:\s*'#FFFFFF'/s);
    assert.match(calSrc, /legendText:\s*\{[^}]*color:\s*'#FFFFFF'/s);
  });

  it('Issue 6 & 7: Service verticals inventory and day-wise vertical breakdown across all 5 views', () => {
    assert.equal(EVENT_SERVICE_CATEGORIES.length, 8);
    assert.equal(ALL_EVENT_SERVICES.length, 34);

    const verticalLabels = CORE_SERVICE_VERTICALS.map((v) => v.label);
    for (const required of ['Photography', 'Videography', 'Flower Decoration', 'DJ', 'Catering', 'Beauty Services']) {
      assert.ok(verticalLabels.includes(required), `Missing vertical: ${required}`);
    }

    const bookings = [
      {
        id: 'bk-1',
        providerId: 'user-001',
        partnerId: 'PhotoSnap Photography Studio',
        date: new Date(2026, 10, 18),
        startTime: '10:00',
        endTime: '12:00',
        status: 'confirmed',
        totalAmount: 500,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const slots = [
      { date: new Date(2026, 10, 18), startTime: '14:00', endTime: '16:00' },
    ];
    const requests = [
      {
        id: 'req-1',
        providerId: 'user-001',
        requesterId: 'Client A',
        serviceName: 'DJ & Sound',
        category: 'Entertainment & Content',
        date: new Date(2026, 10, 18),
        startTime: '18:00',
        endTime: '21:00',
        estimatedAmount: 750,
        status: 'open',
        message: 'Need DJ for evening gala',
        createdAt: new Date(),
      },
    ];

    const summary = buildDayEntriesSummary(new Date(2026, 10, 18), bookings, slots, requests, []);
    assert.equal(summary.isToday, true);
    assert.equal(summary.isPast, false);
    assert.equal(summary.bookings.length, 1);
    assert.equal(summary.slots.length, 1);
    assert.equal(summary.pendingRequests.length, 1);

    const photoVert = summary.verticals.find((v) => v.vertical === 'Photography');
    assert.equal(photoVert?.bookedCount, 1);
    const djVert = summary.verticals.find((v) => v.vertical === 'DJ');
    assert.equal(djVert?.pendingCount, 1);

    const range = buildRangeEntries(
      new Date(2026, 10, 18),
      new Date(2026, 10, 20),
      bookings,
      slots,
      requests,
      []
    );
    assert.equal(range.length, 3);
  });

  it('Issue 8: MobileBottomNav includes Noticeboard', () => {
    const mobileNavSrc = fs.readFileSync(path.join(SRC_DIR, 'components/MobileBottomNav.tsx'), 'utf8');
    assert.match(mobileNavSrc, /label:\s*'Noticeboard'/);
  });

  it('Issue 9: Chatbot header prevents mobile text/badge overlapping', () => {
    const chatbotSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/chatbot.tsx'), 'utf8');
    assert.match(chatbotSrc, /headerTextWrap:\s*\{[^}]*minWidth:\s*0/s);
    assert.match(chatbotSrc, /headerActions:\s*\{[^}]*flexShrink:\s*0/s);
  });
});
