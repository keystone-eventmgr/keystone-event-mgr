import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SEED_WEEK_EVENTS,
  INITIAL_CALENDAR_FILTERS,
  getHatchingStyle,
  filterWeekEvents,
  confirmCalendarEvent,
  proposeCalendarEventTime,
} from '../src/lib/partner-calendar.ts';

test('Screen P2 - Seed week events contain all 5 scheduled events from PDF wireframe', () => {
  const events = SEED_WEEK_EVENTS;

  // Mon 23: Offsite setup, Orion Labs
  const mon = events.find((e) => e.dayLabel === 'Mon 23' && e.status === 'confirmed');
  assert.ok(mon);
  assert.equal(mon.title, 'Offsite setup');
  assert.equal(mon.client, 'Orion Labs');
  assert.equal(mon.visualStyle, 'solid');

  // Tue 24: Launch AV, Kestrel, pending
  const tue = events.find((e) => e.dayLabel === 'Tue 24');
  assert.ok(tue);
  assert.equal(tue.title, 'Launch AV');
  assert.equal(tue.client, 'Kestrel Group');
  assert.equal(tue.status, 'pending');
  assert.equal(tue.visualStyle, 'dashed');

  // Wed 25: Site visit, Delta Freight
  const wed = events.find((e) => e.dayLabel === 'Wed 25' && e.status === 'confirmed');
  assert.ok(wed);
  assert.equal(wed.title, 'Site visit');
  assert.equal(wed.client, 'Delta Freight');

  // Thu 26: Tasting, Orion Labs
  const thu = events.find((e) => e.dayLabel === 'Thu 26');
  assert.ok(thu);
  assert.equal(thu.title, 'Tasting');
  assert.equal(thu.client, 'Orion Labs');

  // Fri 27: Reg. desk, Conf. Co.
  const fri = events.find((e) => e.dayLabel === 'Fri 27');
  assert.ok(fri);
  assert.equal(fri.title, 'Reg. desk');
  assert.equal(fri.client, 'Conf. Co.');
});

test('Screen P2 Rule - Visual hatching maps correctly per PDF legend', () => {
  // Solid = confirmed, dashed = pending, hatched = unavailable, tinted = open to book
  assert.equal(getHatchingStyle('confirmed'), 'solid');
  assert.equal(getHatchingStyle('pending'), 'dashed');
  assert.equal(getHatchingStyle('unavailable'), 'hatched');
  assert.equal(getHatchingStyle('open'), 'tinted');
});

test('Screen P2 - Legend filter toggles filter grid events accurately', () => {
  const all = filterWeekEvents(SEED_WEEK_EVENTS, INITIAL_CALENDAR_FILTERS);
  assert.equal(all.length, SEED_WEEK_EVENTS.length);

  // Filter out pending
  const noPending = filterWeekEvents(SEED_WEEK_EVENTS, {
    ...INITIAL_CALENDAR_FILTERS,
    showPending: false,
  });
  assert.equal(noPending.some((e) => e.status === 'pending'), false);

  // Filter out booked (confirmed)
  const noBooked = filterWeekEvents(SEED_WEEK_EVENTS, {
    ...INITIAL_CALENDAR_FILTERS,
    showBooked: false,
  });
  assert.equal(noBooked.some((e) => e.status === 'confirmed'), false);

  // Filter out unavailable
  const noUnavailable = filterWeekEvents(SEED_WEEK_EVENTS, {
    ...INITIAL_CALENDAR_FILTERS,
    showUnavailable: false,
  });
  assert.equal(noUnavailable.some((e) => e.status === 'unavailable'), false);
});

test('Screen P2 - Event preview actions: Confirm and Propose time update booking state', () => {
  // Confirm pending Launch AV event
  const confirmedList = confirmCalendarEvent(SEED_WEEK_EVENTS, 'wk-2');
  const confirmedEv = confirmedList.find((e) => e.id === 'wk-2');
  assert.equal(confirmedEv.status, 'confirmed');
  assert.equal(confirmedEv.visualStyle, 'solid');

  // Propose time mutation
  const proposedList = proposeCalendarEventTime(SEED_WEEK_EVENTS, 'wk-2', '15:00', '18:00');
  const proposedEv = proposedList.find((e) => e.id === 'wk-2');
  assert.equal(proposedEv.startTime, '15:00');
  assert.equal(proposedEv.endTime, '18:00');
  assert.equal(proposedEv.status, 'pending');
});
