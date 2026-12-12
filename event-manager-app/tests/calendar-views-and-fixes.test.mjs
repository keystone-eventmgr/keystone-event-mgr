import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getSystemToday,
  getLastAppointmentDate,
  CALENDAR_VIEW_OPTIONS,
  CORE_SERVICE_VERTICALS,
  isPastCalendarDate,
  isSameCalendarDay,
  getDateRangeForView,
  buildDayEntriesSummary,
  buildRangeEntries,
} from '../src/lib/calendar-views.ts';
import { generateNorthwindTestSeed } from '../src/lib/northwind-seed.ts';
import { EVENT_SERVICE_CATEGORIES, ALL_EVENT_SERVICES } from '../src/lib/services.ts';

const SRC_DIR = path.resolve(import.meta.dirname, '../src');

describe('Calendar Views, Past-Date View-Only, & UI Fixes Suite', () => {
  it('Issue 1: Landing routes redirect to /(auth)/calendar and Calendar defaults to Month View on focus', () => {
    const indexSrc = fs.readFileSync(path.join(SRC_DIR, 'app/index.tsx'), 'utf8');
    const loginSrc = fs.readFileSync(path.join(SRC_DIR, 'app/login.tsx'), 'utf8');
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');

    assert.match(indexSrc, /router\.replace\('\/\(auth\)\/calendar'\)/);
    assert.doesNotMatch(indexSrc, /router\.replace\(['"]\/\(auth\)\/dashboard['"]\)/);
    assert.match(loginSrc, /'\/\(auth\)\/calendar'/);
    assert.match(calSrc, /useState<CalendarViewMode>\('month'\)/);
    assert.match(calSrc, /useFocusEffect\(/);
    assert.match(calSrc, /setViewMode\('month'\)/);
  });

  it('Issue 2: Duplicate Calendar/Map primaryMenuContainer removed from calendar.tsx horizontal black strip', () => {
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');
    assert.doesNotMatch(calSrc, /styles\.primaryMenuContainer/);
  });

  it('Issue 3 & 7: Horizontal black strip has all 5 centred options and consistent live regional date ranges', () => {
    assert.deepEqual(
      CALENDAR_VIEW_OPTIONS.map((o) => o.label),
      ['Today', 'Week', 'Month', 'Full List', 'Select From Date – To Date']
    );

    const sysToday = getSystemToday();
    const todayRange = getDateRangeForView('today');
    assert.equal(isSameCalendarDay(todayRange.start, sysToday), true);
    assert.equal(isSameCalendarDay(todayRange.end, sysToday), true);

    const weekRange = getDateRangeForView('week');
    const expectedWeekEnd = new Date(sysToday.getFullYear(), sysToday.getMonth(), sysToday.getDate() + 6);
    assert.equal(isSameCalendarDay(weekRange.start, sysToday), true);
    assert.equal(isSameCalendarDay(weekRange.end, expectedWeekEnd), true);

    // Multi-month Full List extension (e.g. 4 months ahead)
    const fourMonthsAhead = new Date(sysToday.getFullYear(), sysToday.getMonth() + 4, 15);
    const futureBooking = {
      id: 'bk-future',
      providerId: 'user-001',
      partnerId: 'Future Gala',
      date: fourMonthsAhead,
      startTime: '10:00',
      endTime: '14:00',
      status: 'pending',
      totalAmount: 1000,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const lastDate = getLastAppointmentDate([futureBooking], [], sysToday);
    assert.ok(lastDate && isSameCalendarDay(lastDate, fourMonthsAhead));
    const fullListRange = getDateRangeForView('full_list', undefined, undefined, sysToday, lastDate);
    assert.equal(isSameCalendarDay(fullListRange.start, sysToday), true);
    assert.equal(isSameCalendarDay(fullListRange.end, fourMonthsAhead), true);

    const monthRange = getDateRangeForView('month');
    const expectedMonthEnd = new Date(sysToday.getFullYear(), sysToday.getMonth(), sysToday.getDate() + 29);
    assert.equal(isSameCalendarDay(monthRange.start, sysToday), true);
    assert.equal(isSameCalendarDay(monthRange.end, expectedMonthEnd), true);

    const customRange = getDateRangeForView(
      'date_range',
      new Date(2026, 10, 20),
      new Date(2026, 10, 25)
    );
    assert.equal(customRange.start.getDate(), 20);
    assert.equal(customRange.end.getDate(), 25);
  });

  it('Issue 4: Past dates are strictly identified as view-only and future/today remain active', () => {
    const sysToday = getSystemToday();
    const yesterday = new Date(sysToday.getFullYear(), sysToday.getMonth(), sysToday.getDate() - 1);
    const nextWeek = new Date(sysToday.getFullYear(), sysToday.getMonth(), sysToday.getDate() + 7);
    assert.equal(isPastCalendarDate(yesterday), true);
    assert.equal(isPastCalendarDate(sysToday), false);
    assert.equal(isPastCalendarDate(nextWeek), false);
    assert.equal(isSameCalendarDay(sysToday, new Date()), true);

    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');
    assert.match(calSrc, /disabled=\{isPastSelected\}/);
    assert.match(calSrc, /VIEW ONLY \(PAST DATE\)/);
  });

  it('Follow-up fixes: Map tab focus, non-blocking loading, persistent mini calendar, Week box & Full List highlights', () => {
    const topNavSrc = fs.readFileSync(path.join(SRC_DIR, 'components/TopNavBar.tsx'), 'utf8');
    const mobileNavSrc = fs.readFileSync(path.join(SRC_DIR, 'components/MobileBottomNav.tsx'), 'utf8');
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');

    assert.match(topNavSrc, /params\?\.mode === 'map'.*return 'map'/s);
    assert.match(mobileNavSrc, /params\?\.mode === 'map'.*return 'map'/s);
    assert.doesNotMatch(calSrc, /Loading calendar schedule\.\.\./);
    assert.match(calSrc, /dayCellMonthBox/);
    assert.match(calSrc, /dayCellWeekBox/);
    assert.match(calSrc, /dayCellFullListBox/);
    assert.match(calSrc, /getLastAppointmentDate/);
    assert.match(calSrc, /dayNumberAppointmentHighlight/);
    assert.match(calSrc, /getSystemToday\(\)/);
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

    const sysToday = getSystemToday();
    const bookings = [
      {
        id: 'bk-1',
        providerId: 'user-001',
        partnerId: 'PhotoSnap Photography Studio',
        date: sysToday,
        startTime: '10:00',
        endTime: '12:00',
        status: 'confirmed',
        totalAmount: 500,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    const slots = [
      { date: sysToday, startTime: '14:00', endTime: '16:00' },
    ];
    const requests = [
      {
        id: 'req-1',
        providerId: 'user-001',
        requesterId: 'Client A',
        serviceName: 'DJ & Sound',
        category: 'Entertainment & Content',
        date: sysToday,
        startTime: '18:00',
        endTime: '21:00',
        estimatedAmount: 750,
        status: 'open',
        message: 'Need DJ for evening gala',
        createdAt: new Date(),
      },
    ];

    const summary = buildDayEntriesSummary(sysToday, bookings, slots, requests, []);
    assert.equal(summary.isToday, true);
    assert.equal(summary.isPast, false);
    assert.equal(summary.bookings.length, 1);
    assert.equal(summary.slots.length, 1);
    assert.equal(summary.pendingRequests.length, 1);

    const photoVert = summary.verticals.find((v) => v.vertical === 'Photography');
    assert.equal(photoVert?.bookedCount, 1);
    const djVert = summary.verticals.find((v) => v.vertical === 'DJ');
    assert.equal(djVert?.pendingCount, 1);

    const twoDaysLater = new Date(sysToday.getFullYear(), sysToday.getMonth(), sysToday.getDate() + 2);
    const range = buildRangeEntries(
      sysToday,
      twoDaysLater,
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

  it('Reload safety: Root navigation state guarded, redirect preserved, and global search params used in nav bars', () => {
    const indexSrc = fs.readFileSync(path.join(SRC_DIR, 'app/index.tsx'), 'utf8');
    const loginSrc = fs.readFileSync(path.join(SRC_DIR, 'app/login.tsx'), 'utf8');
    const authLayoutSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/_layout.tsx'), 'utf8');
    const topNavSrc = fs.readFileSync(path.join(SRC_DIR, 'components/TopNavBar.tsx'), 'utf8');
    const mobileNavSrc = fs.readFileSync(path.join(SRC_DIR, 'components/MobileBottomNav.tsx'), 'utf8');
    const storageSrc = fs.readFileSync(path.join(SRC_DIR, 'lib/storage.ts'), 'utf8');

    assert.match(indexSrc, /useRootNavigationState/);
    assert.match(loginSrc, /useRootNavigationState/);
    assert.match(loginSrc, /params\?\.redirect/);
    assert.match(authLayoutSrc, /useRootNavigationState/);
    assert.match(authLayoutSrc, /redirect=/);
    assert.match(topNavSrc, /useGlobalSearchParams/);
    assert.match(mobileNavSrc, /useGlobalSearchParams/);
    assert.match(storageSrc, /typeof window === 'undefined'/);
  });

  it('Northwind Events seed data: 8-20 weekly appointments (mix of bookings, requests, work orders, slots) through Dec 2027', () => {
    const seed = generateNorthwindTestSeed();
    assert.ok(seed.weeklyCounts.length >= 55, 'Should cover 55+ weeks from Dec 2026 through Dec 2027');

    // Every full 7-day week must have between 8 and 20 appointments
    for (let i = 0; i < seed.weeklyCounts.length - 1; i++) {
      assert.ok(
        seed.weeklyCounts[i] >= 8 && seed.weeklyCounts[i] <= 20,
        `Week ${i} had ${seed.weeklyCounts[i]} appointments (expected 8-20)`
      );
    }

    assert.ok(seed.bookings.some((b) => b.status === 'confirmed'));
    assert.ok(seed.bookings.some((b) => b.status === 'pending'));
    assert.ok(seed.requests.some((r) => r.type === 'incoming' && r.status === 'open'));
    assert.ok(seed.requests.some((r) => r.type === 'work_order'));
    assert.ok(seed.availability.length > 100);

    const lastDate = getLastAppointmentDate(seed.bookings, seed.requests, new Date(2026, 11, 1));
    assert.ok(lastDate && lastDate.getFullYear() === 2027 && lastDate.getMonth() === 11);
  });

  it('Uniform colors, production reload auth, Web right-click context menu, Mobile auto-scroll & hour popup', () => {
    const authSrc = fs.readFileSync(path.join(SRC_DIR, 'lib/auth.ts'), 'utf8');
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');

    // Production reload bypasses login gate so reloading any route renders immediately
    assert.match(authSrc, /export const AUTH_BYPASS_FOR_PREVIEW = true;/);

    // Uniform Warm Gold (#F5A623) highlight across Month, Week, Full List, and Date Range
    assert.match(calSrc, /dayCellMonthBox:\s*\{[^}]*borderColor:\s*'#F5A623'/s);
    assert.match(calSrc, /dayCellWeekBox:\s*\{[^}]*borderColor:\s*'#F5A623'/s);
    assert.match(calSrc, /dayCellFullListBox:\s*\{[^}]*borderColor:\s*'#F5A623'/s);
    assert.match(calSrc, /dayNumberAppointmentHighlight:\s*\{[^}]*borderColor:\s*'#F5A623'/s);
    assert.match(calSrc, /dayNumberRangeHighlight:\s*\{[^}]*borderColor:\s*'#F5A623'/s);

    // Web right-click context menu, mobile auto-scroll, and hour action popup
    assert.match(calSrc, /onContextMenu:/);
    assert.match(calSrc, /contextMenuDate/);
    assert.match(calSrc, /scrollViewRef\.current\?\.scrollTo/);
    assert.match(calSrc, /hourActionTarget/);

    // Cross-platform reload safety: +not-found.tsx, (auth)/index.tsx, ErrorBoundary, and persisted device mode
    const notFoundSrc = fs.readFileSync(path.join(SRC_DIR, 'app/+not-found.tsx'), 'utf8');
    const authIndexSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/index.tsx'), 'utf8');
    const rootLayoutSrc = fs.readFileSync(path.join(SRC_DIR, 'app/_layout.tsx'), 'utf8');
    const responsiveSrc = fs.readFileSync(path.join(SRC_DIR, 'lib/responsive.ts'), 'utf8');

    assert.match(notFoundSrc, /router\.replace\('\/\(auth\)\/calendar'\)/);
    assert.match(authIndexSrc, /router\.replace\('\/\(auth\)\/calendar'\)/);
    assert.match(rootLayoutSrc, /ErrorBoundary/);
    assert.match(responsiveSrc, /sessionStorage/);

    // Verify clean-URL .html route entrypoints exist in dist/ for Vercel reload support
    const distDir = path.resolve(SRC_DIR, '../dist');
    for (const routeHtml of ['index.html', 'calendar.html', 'chatbot.html', 'requests.html', 'dashboard.html', 'overview.html']) {
      assert.ok(fs.existsSync(path.join(distDir, routeHtml)), `Missing ${routeHtml} in dist/`);
    }
  });
});
