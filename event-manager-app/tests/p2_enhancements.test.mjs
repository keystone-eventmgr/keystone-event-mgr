import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, SPACING, RADIUS, getAvatarColor, calculateDurationHours } from '../src/lib/theme.ts';
import { analytics } from '../src/lib/analytics.ts';
import { requestsApi } from '../src/lib/requests.ts';

describe('P2 Enhancements & Architecture Verification Suite', () => {
  describe('Global Design Tokens & Avatar Palette', () => {
    it('defines core Option A theme tokens', () => {
      assert.equal(COLORS.navy, '#171B2E');
      assert.equal(COLORS.gold, '#F5A623');
      assert.equal(COLORS.booked, '#10B981');
      assert.equal(COLORS.available, '#38BDF8');
      assert.equal(COLORS.pending, '#F5A623');
      assert.equal(COLORS.rejected, '#EF4444');
    });

    it('defines spacing and radius scales', () => {
      assert.equal(SPACING.xs, 4);
      assert.equal(SPACING.md, 12);
      assert.equal(SPACING.xl, 20);
      assert.equal(RADIUS.sm, 6);
      assert.equal(RADIUS.xl, 18);
    });

    it('generates deterministic avatar colors from name', () => {
      const p1 = getAvatarColor('Alex Partner');
      const p2 = getAvatarColor('Alex Partner');
      assert.deepEqual(p1, p2, 'Same name yields identical avatar palette');

      const p3 = getAvatarColor('SoundMaster');
      assert.notEqual(p1.background, p3.background, 'Different names yield distinct backgrounds');
      assert.ok(p1.background.startsWith('hsl('));
      assert.equal(p1.text, '#FFFFFF');
    });
  });

  describe('Time Duration Calculation & Form Validation', () => {
    it('accurately computes duration between start and end times', () => {
      assert.equal(calculateDurationHours('14:00', '18:00'), 4);
      assert.equal(calculateDurationHours('09:00', '10:30'), 1.5);
      assert.equal(calculateDurationHours('10:00', '10:15'), 0.25);
    });

    it('rejects inverted or identical time bounds', () => {
      // End time before or equal to start time must return null
      assert.equal(calculateDurationHours('18:00', '14:00'), null);
      assert.equal(calculateDurationHours('14:00', '14:00'), null);
      assert.equal(calculateDurationHours('invalid', '14:00'), null);
    });
  });

  describe('Analytics Engine & Event Tracking', () => {
    it('tracks referral clicks and custom events without errors', () => {
      let logged = false;
      const originalLog = console.log;
      console.log = (...args) => {
        if (args.includes('[Analytics]')) logged = true;
      };

      try {
        analytics.track('test_booking_view', { bookingId: 'b-99' });
        analytics.trackReferralClick('REF-123', 'user-001');
        assert.equal(logged, true, 'Analytics track should log event');
      } finally {
        console.log = originalLog;
      }
    });

    it('provides safe default metrics when no local storage exists', () => {
      const metrics = analytics.getReferralMetrics('user-new');
      assert.equal(metrics.totalReferrals, 0);
      assert.equal(metrics.convertedReferrals, 0);
      assert.equal(metrics.conversionRate, 0);
      assert.equal(metrics.totalCommissionEarned, 0);
    });
  });

  describe('Providers Hire Flow Integration', () => {
    it('dispatches work order from verified provider profile', async () => {
      const providerName = 'Headline Entertainment & Talent';
      const order = await requestsApi.createWorkOrder({
        providerId: providerName,
        requesterId: 'Alex Partner',
        serviceName: 'Entertainment & Talent',
        category: 'Entertainment & Content',
        date: new Date('2026-11-20'),
        startTime: '19:00',
        endTime: '23:00',
        estimatedAmount: 600,
        message: 'Live jazz quartet for evening dinner reception.',
      });

      assert.ok(order.id.startsWith('wo_'));
      assert.equal(order.providerId, providerName);
      assert.equal(order.estimatedAmount, 600);
      assert.equal(order.status, 'open');
      assert.equal(order.type, 'work_order');
    });
  });
});
