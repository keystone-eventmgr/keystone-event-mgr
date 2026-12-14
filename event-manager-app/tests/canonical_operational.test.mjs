import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearCalendarCache,
  detectClashesForEvents,
  getCalendarQueryState,
  getSelectedDate,
  invalidateAndRefetchDate,
  loadCalendarSnapshot,
  setSelectedDate,
  setSimulateCalendarFailure,
} from '../src/lib/canonical-store.ts';
import { buildOperationalDashboard } from '../src/lib/partner-dashboard.ts';
import {
  analyzeRescheduleImpact,
  findBestFitSlots,
  getOperationalStatusBadge,
  groupEventsByResource,
} from '../src/lib/operational-calendar.ts';

describe('Canonical Store, Hydration, Action Inbox & Operational Calendar', () => {
  it('hydrates one canonical snapshot with all required event fields and supports retry on failure', async () => {
    clearCalendarCache();
    assert.equal(getCalendarQueryState().status, 'idle');

    // Simulate query failure -> error state (never 0-booking false empty)
    setSimulateCalendarFailure(true);
    await assert.rejects(() => loadCalendarSnapshot(getSelectedDate(), true));
    assert.equal(getCalendarQueryState().status, 'error');
    assert.equal(getCalendarQueryState().snapshot, null);

    // Retry succeeds with canonical fields & Last updated timestamp
    const snap = await loadCalendarSnapshot(getSelectedDate(), true);
    assert.equal(getCalendarQueryState().status, 'success');
    assert.ok(snap.lastUpdatedAt);
    assert.ok(snap.events.length > 0);

    const ev = snap.events[0];
    for (const field of [
      'eventId',
      'clientOrRequester',
      'venue',
      'localTimezone',
      'startTimestamp',
      'endTimestamp',
      'serviceCategory',
      'status',
      'assignedProviderOrTeam',
      'paymentState',
      'sourceRecord',
      'lastUpdatedAt',
    ]) {
      assert.ok(ev[field] !== undefined, `Missing canonical field ${field}`);
    }
  });

  it('invalidates and refetches only the affected date and shares selectedDate', async () => {
    setSelectedDate('2026-12-20');
    assert.equal(getSelectedDate(), '2026-12-20');
    const refetched = await invalidateAndRefetchDate('2026-12-20');
    assert.equal(refetched.selectedDate, '2026-12-20');
  });

  it('builds Action Inbox Dashboard with owner, deadline, impact, and explicit actions', async () => {
    const snap = await loadCalendarSnapshot(getSelectedDate(), true);
    const ops = buildOperationalDashboard({
      selectedDate: snap.selectedDate,
      events: snap.events,
      clashesCount: snap.clashes.length,
      openSlotsCount: snap.availability.length,
      openRequestsCount: snap.requests.length,
      lastUpdatedAt: snap.lastUpdatedAt,
    });

    assert.ok(ops.actionInbox.length >= 6);
    for (const card of ops.actionInbox) {
      assert.ok(card.owner.length > 0);
      assert.ok(card.deadline.length > 0);
      assert.ok(card.impact.length > 0);
      assert.notEqual(card.actionLabel.trim().toLowerCase(), 'review');
    }
    assert.ok(ops.revenueSnapshot.forecast >= ops.revenueSnapshot.confirmedRevenue);
  });

  it('detects clashes, analyzes reschedule impact, groups resources, and finds best-fit slots', async () => {
    const snap = await loadCalendarSnapshot(getSelectedDate(), true);

    // Status badges always include explicit text label
    assert.equal(getOperationalStatusBadge('confirmed').label, 'CONFIRMED');
    assert.equal(getOperationalStatusBadge('unassigned').label, 'UNASSIGNED');

    // Resource grouping
    const grouped = groupEventsByResource(snap.events);
    assert.ok(Array.isArray(grouped.people));
    assert.ok(Array.isArray(grouped.equipment));
    assert.ok(Array.isArray(grouped.vehicles));
    assert.ok(Array.isArray(grouped.vendors));

    // Best fit suggestions
    const suggestions = findBestFitSlots(snap.requests, snap.availability);
    assert.ok(suggestions.length > 0);

    // Reschedule impact & clash detection
    const first = snap.events[0];
    const second = snap.events[1];
    const clashCheck = detectClashesForEvents([
      first,
      { ...second, date: first.date, startTime: first.startTime, endTime: first.endTime },
    ]);
    assert.ok(clashCheck.length > 0);

    const impact = analyzeRescheduleImpact(
      second,
      first.date,
      first.startTime,
      first.endTime,
      snap.events
    );
    assert.equal(impact.safe, false);
    assert.ok(impact.warnings.length > 0);
  });
});
