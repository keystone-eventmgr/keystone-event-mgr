import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SEED_PROVIDE_DASHBOARD,
  getDashboardData,
  formatKPIValue,
  SEED_NEXT_UP_DESTINATION,
  getDashboardVoiceSummary,
} from '../src/lib/partner-dashboard.ts';

test('Screen P1 - Provide dashboard metrics match PDF wireframe exactly', () => {
  const data = SEED_PROVIDE_DASHBOARD;

  assert.equal(data.greeting, 'Good morning');
  assert.equal(data.businessName, 'Northwind Events');
  assert.equal(data.currentDateText, 'Sunday, 22 November');
  assert.equal(data.mode, 'provide');

  // 3 KPI cards
  assert.equal(data.kpis.length, 3);

  // Events this week: 7, 2 need confirmation
  assert.equal(data.kpis[0].label, 'Events this week');
  assert.equal(data.kpis[0].value, 7);
  assert.equal(data.kpis[0].subtext, '2 need confirmation');

  // New requests matching you: 12, 3 close within 48 hours
  assert.equal(data.kpis[1].label, 'New requests matching you');
  assert.equal(data.kpis[1].value, 12);
  assert.equal(data.kpis[1].subtext, '3 close within 48 hours');

  // Awaiting payment: ₹3,88,000, 2 invoices, 1 overdue
  assert.equal(data.kpis[2].label, 'Awaiting payment');
  assert.equal(data.kpis[2].value, 388000);
  assert.equal(data.kpis[2].subtext, '2 invoices, 1 overdue');
  assert.equal(formatKPIValue(data.kpis[2]), '₹3,88,000');
});

test('Screen P1 - Needs your action prioritized inbox contains all 4 seed items with target routes', () => {
  const items = SEED_PROVIDE_DASHBOARD.needsActionItems;
  assert.equal(items.length, 4);

  // 1. Quote request: AV setup, 80 guests -> Send quote -> /quote-form
  assert.equal(items[0].title, 'Quote request: AV setup, 80 guests');
  assert.equal(items[0].subtitle, 'Harbor Legal · Dec 4 · reply by Nov 23');
  assert.equal(items[0].actionLabel, 'Send quote');
  assert.equal(items[0].targetRoute, '/quote-form');

  // 2. Reschedule proposed -> Review -> /calendar
  assert.equal(items[1].title, 'Reschedule proposed');
  assert.equal(items[1].actionLabel, 'Review');
  assert.equal(items[1].targetRoute, '/calendar');

  // 3. Invoice #1042 overdue -> Overdue -> /payments or /billing
  assert.equal(items[2].title, 'Invoice #1042 overdue');
  assert.equal(items[2].actionLabel, 'Overdue');
  assert.ok(items[2].targetRoute === '/payments' || items[2].targetRoute === '/billing');

  // 4. Booking confirmed -> Confirmed -> /bookings
  assert.equal(items[3].title, 'Booking confirmed');
  assert.equal(items[3].actionLabel, 'Confirmed');
  assert.equal(items[3].targetRoute, '/bookings');
});

test('Screen P1 - Upcoming events and message thread preview are correctly populated', () => {
  const events = SEED_PROVIDE_DASHBOARD.upcomingEvents;
  assert.equal(events.length, 3);
  assert.equal(events[0].title, 'Team offsite setup, Orion Labs');
  assert.equal(events[0].status, 'Pending');
  assert.equal(events[1].title, 'Product launch AV, Kestrel');
  assert.equal(events[1].status, 'Booked');

  const msg = SEED_PROVIDE_DASHBOARD.recentMessage;
  assert.equal(msg.sender, 'Harbor Legal');
  assert.equal(msg.preview, 'Can you confirm power requirements?');
  assert.equal(msg.unreadCount, 2);
});

test('Screen P1 Rule - Mode toggle switches dashboard between Provide and Request', () => {
  const provideData = getDashboardData('provide');
  assert.equal(provideData.mode, 'provide');
  assert.equal(provideData.kpis[0].label, 'Events this week');

  const requestData = getDashboardData('request');
  assert.equal(requestData.mode, 'request');
  assert.equal(requestData.kpis[0].label, 'Active requests posted');
  assert.equal(requestData.needsActionItems[0].actionLabel, 'Compare quotes');
});

test('Screen P1 Accessibility - Next up event destination and voice summary for low-literacy users', () => {
  const nextDest = SEED_NEXT_UP_DESTINATION;
  assert.equal(nextDest.client, 'Orion Labs');
  assert.equal(nextDest.venueName, 'Indiranagar Club Hall');
  assert.equal(nextDest.distanceKm, 4.2);
  assert.ok(nextDest.phone.startsWith('+91'));

  const voiceSummary = getDashboardVoiceSummary(nextDest);
  assert.ok(voiceSummary.includes('Orion Labs'));
  assert.ok(voiceSummary.includes('Indiranagar Club Hall'));
  assert.ok(voiceSummary.includes('4.2'));
});
