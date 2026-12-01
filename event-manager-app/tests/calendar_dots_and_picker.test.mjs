import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calendarApi } from '../src/lib/calendar.ts';
import { requestsApi } from '../src/lib/requests.ts';

const isSameDay = (d1, d2) => {
  const date1 = d1 instanceof Date ? d1 : new Date(d1);
  const date2 = d2 instanceof Date ? d2 : new Date(d2);
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

describe('Calendar Status Dots & Date Picker Verification Suite', () => {
  describe('Calendar Status Dots Data Matrix', () => {
    it('provides multi-date availability slots across November 2026', async () => {
      const slots = await calendarApi.getAvailability('user-001');
      assert.ok(slots.length >= 10, 'Expected at least 10 availability slots across the month');

      // Verify availability slots on early, mid, and late November dates
      const hasEarly = slots.some(s => isSameDay(s.date, new Date(2026, 10, 2)));
      const hasMid = slots.some(s => isSameDay(s.date, new Date(2026, 10, 18)));
      const hasLate = slots.some(s => isSameDay(s.date, new Date(2026, 10, 27)));

      assert.equal(hasEarly, true, 'Early November has availability');
      assert.equal(hasMid, true, 'Mid November has availability');
      assert.equal(hasLate, true, 'Late November has availability');
    });

    it('provides confirmed bookings across November 2026', async () => {
      const bookings = await calendarApi.getBookings('user-001');
      assert.ok(bookings.length >= 8, 'Expected at least 8 bookings across the month');

      const confirmedBookings = bookings.filter(b => b.status === 'confirmed');
      assert.ok(confirmedBookings.length >= 7, 'Expected confirmed bookings');

      // Check specific dates have confirmed bookings
      const hasNov3 = confirmedBookings.some(b => isSameDay(b.date, new Date(2026, 10, 3)));
      const hasNov18 = confirmedBookings.some(b => isSameDay(b.date, new Date(2026, 10, 18)));
      const hasNov24 = confirmedBookings.some(b => isSameDay(b.date, new Date(2026, 10, 24)));

      assert.equal(hasNov3, true, 'Nov 3 has confirmed booking');
      assert.equal(hasNov18, true, 'Nov 18 has confirmed booking');
      assert.equal(hasNov24, true, 'Nov 24 has confirmed booking');
    });

    it('provides open service requests across November 2026', async () => {
      const requests = await requestsApi.getAllRequests('user-001');
      const openRequests = requests.filter(r => r.status === 'open');

      assert.ok(openRequests.length >= 6, 'Expected at least 6 open service requests');

      const hasNov4 = openRequests.some(r => isSameDay(r.date, new Date(2026, 10, 4)));
      const hasNov18 = openRequests.some(r => isSameDay(r.date, new Date(2026, 10, 18)));
      const hasNov20 = openRequests.some(r => isSameDay(r.date, new Date(2026, 10, 20)));

      assert.equal(hasNov4, true, 'Nov 4 has open service request');
      assert.equal(hasNov18, true, 'Nov 18 has open service request');
      assert.equal(hasNov20, true, 'Nov 20 has open service request');
    });

    it('validates color dot flags on Nov 18, 2026 (Day with all 3 indicators)', async () => {
      const targetDate = new Date(2026, 10, 18);
      const [slots, bookings, requests] = await Promise.all([
        calendarApi.getAvailability('user-001'),
        calendarApi.getBookings('user-001'),
        requestsApi.getAllRequests('user-001'),
      ]);

      const hasAvailability = slots.some(s => isSameDay(s.date, targetDate));
      const hasBookings = bookings.some(b => isSameDay(b.date, targetDate) && b.status !== 'cancelled');
      const hasPendingRequests = requests.some(r => isSameDay(r.date, targetDate) && r.status === 'open');

      // Nov 18 should trigger all 3 color dots:
      // 🟢 Emerald Green: Booked
      // 🔵 Sky Blue: Available
      // 🟠 Warm Gold: Pending Request
      assert.equal(hasBookings, true, 'Nov 18 must display Booked dot (Green)');
      assert.equal(hasAvailability, true, 'Nov 18 must display Available dot (Blue)');
      assert.equal(hasPendingRequests, true, 'Nov 18 must display Pending Request dot (Gold)');
    });
  });

  describe('Lead Creators Date Picker Formats & Presets', () => {
    it('formats ISO date strings reliably into readable US dates', () => {
      const testDateStr = '2026-11-18';
      const parsed = new Date(`${testDateStr}T00:00:00`);
      const formatted = parsed.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      assert.equal(formatted, 'Wed, Nov 18, 2026');
    });

    it('correctly calculates quick preset dates relative to launch base', () => {
      const tomorrow = new Date(2026, 10, 19);
      const thisFriday = new Date(2026, 10, 20);
      const thisSaturday = new Date(2026, 10, 21);
      const nextWednesday = new Date(2026, 10, 25);

      assert.equal(tomorrow.getDate(), 19);
      assert.equal(thisFriday.getDay(), 5); // Friday
      assert.equal(thisSaturday.getDay(), 6); // Saturday
      assert.equal(nextWednesday.getDay(), 3); // Wednesday
    });

    it('supports date selection dispatching a new work order from Lead Creators', async () => {
      const chosenDate = new Date(2026, 10, 24);
      const workOrder = await requestsApi.createWorkOrder({
        providerId: 'GrandSpace Venue & Staging',
        requesterId: 'Alex Partner',
        serviceName: 'Venue Management',
        category: 'Venue & Facilities',
        date: chosenDate,
        startTime: '10:00',
        endTime: '15:00',
        estimatedAmount: 575,
        message: 'Floor plan review and load-in staging layout.',
      });

      assert.ok(workOrder.id.startsWith('wo_'));
      assert.equal(isSameDay(workOrder.date, chosenDate), true);
      assert.equal(workOrder.estimatedAmount, 575);
      assert.equal(workOrder.type, 'work_order');
    });
  });
});
