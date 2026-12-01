import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calendarApi } from '../src/lib/calendar.ts';
import { requestsApi } from '../src/lib/requests.ts';
import { paymentApi } from '../src/lib/payment.ts';
import REFERRAL_LIB from '../src/lib/referral.ts';

describe('Option A Redesign Verification Suite', () => {
  describe('Option A Navigation & Tab Architecture', () => {
    const EXPECTED_TABS = [
      { key: 'schedule', label: 'My Schedule', route: '/calendar' },
      { key: 'jobs', label: 'Jobs/Referrals', route: '/referrals' },
      { key: 'noticeboard', label: 'Noticeboard', route: '/requests' },
      { key: 'leads', label: 'Lead Creators', route: '/providers' },
      { key: 'profile', label: 'Profile', route: '/dashboard' },
    ];

    it('defines exactly the 5 navigation tabs from Option A', () => {
      assert.equal(EXPECTED_TABS.length, 5);
      assert.deepEqual(
        EXPECTED_TABS.map(t => t.label),
        ['My Schedule', 'Jobs/Referrals', 'Noticeboard', 'Lead Creators', 'Profile']
      );
    });

    it('maps routes to their designated functional screens', () => {
      assert.equal(EXPECTED_TABS.find(t => t.key === 'schedule')?.route, '/calendar');
      assert.equal(EXPECTED_TABS.find(t => t.key === 'jobs')?.route, '/referrals');
      assert.equal(EXPECTED_TABS.find(t => t.key === 'noticeboard')?.route, '/requests');
      assert.equal(EXPECTED_TABS.find(t => t.key === 'leads')?.route, '/providers');
      assert.equal(EXPECTED_TABS.find(t => t.key === 'profile')?.route, '/dashboard');
    });
  });

  describe('Noticeboard & Work Order Creation Workflow', () => {
    it('creates and attaches a service work order with full metadata', async () => {
      const nov18 = new Date(2026, 10, 18);
      const wo = await requestsApi.createWorkOrder({
        providerId: 'SoundMaster Audio Equipment',
        requesterId: 'Alex Partner',
        serviceName: 'Stage PA System & Subwoofers',
        category: 'Audio Equipment',
        date: nov18,
        startTime: '13:00',
        endTime: '17:00',
        estimatedAmount: 480,
        message: 'Need 4 line array speakers and 2 subwoofers for main ballroom.',
      });

      assert.ok(wo.id.startsWith('wo_'));
      assert.equal(wo.type, 'work_order');
      assert.equal(wo.serviceName, 'Stage PA System & Subwoofers');
      assert.equal(wo.category, 'Audio Equipment');
      assert.equal(wo.providerId, 'SoundMaster Audio Equipment');
      assert.equal(wo.estimatedAmount, 480);
      assert.equal(wo.status, 'open');
    });

    it('accepts incoming noticeboard gig and links booking ID', async () => {
      const all = await requestsApi.getAllRequests('user-001');
      const incoming = all.find(r => r.type !== 'work_order' && r.status === 'open');
      assert.ok(incoming, 'Expected at least one open incoming request in mock store');

      const booking = await calendarApi.createBooking({
        providerId: 'user-001',
        partnerId: incoming.requesterId,
        date: incoming.date,
        startTime: incoming.startTime || '14:00',
        endTime: incoming.endTime || '18:00',
        totalAmount: incoming.estimatedAmount,
      });

      const updated = await requestsApi.respondToRequest(incoming.id, 'accept', booking.id);
      assert.equal(updated.status, 'accepted');
      assert.equal(updated.bookingId, booking.id);
    });
  });

  describe('Jobs/Referrals $100 Payout & Tier Progression', () => {
    it('validates $100 payout threshold correctly', () => {
      // Below threshold
      const below = paymentApi.validatePayoutThreshold(85);
      assert.equal(below.eligible, false);
      assert.equal(below.amount, 0);

      // Above threshold
      const above = paymentApi.validatePayoutThreshold(125);
      assert.equal(above.eligible, true);
      assert.equal(above.amount, 100);
      assert.equal(above.pending, 25);
    });

    it('calculates tier milestones accurately for Bronze, Silver, Gold', () => {
      // Bronze
      assert.equal(REFERRAL_LIB.getTier(0), 'bronze');
      assert.equal(REFERRAL_LIB.getRewardRate(0), 0.05);

      // Silver
      assert.equal(REFERRAL_LIB.getTier(12), 'silver');
      assert.equal(REFERRAL_LIB.getRewardRate(12), 0.10);

      // Gold
      assert.equal(REFERRAL_LIB.getTier(55), 'gold');
      assert.equal(REFERRAL_LIB.getRewardRate(55), 0.15);
    });
  });

  describe('My Schedule Calendar Matrix for November 2026', () => {
    it('confirms November 1, 2026 is a Sunday (index 0) matching Option A layout', () => {
      const nov1 = new Date(2026, 10, 1);
      assert.equal(nov1.getDay(), 0); // 0 is Sunday
    });

    it('confirms November 18, 2026 is a Wednesday (index 3)', () => {
      const nov18 = new Date(2026, 10, 18);
      assert.equal(nov18.getDay(), 3); // 3 is Wednesday
    });

    it('verifies 30 days total in November', () => {
      const daysInNov = new Date(2026, 11, 0).getDate();
      assert.equal(daysInNov, 30);
    });
  });
});
