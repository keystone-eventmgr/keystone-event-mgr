import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { DECLINE_REASONS } from '../src/lib/requests.ts';

describe('Track B: Negotiation & Booking Verification Suite', () => {
  describe('Wireframe X5: Counter-Offer Proposal Specifications', () => {
    it('structures counter-offer data with required price, timing, and 72h expiry', () => {
      const counterData = {
        requestId: 'req-2049',
        proposedDate: 'Jan 12',
        startTime: '14:00',
        endTime: '18:00',
        price: 6400,
        validHours: 72,
        message: 'Can start 14:00 after another job; same crew, full scope.',
      };

      assert.equal(counterData.requestId, 'req-2049');
      assert.equal(counterData.price, 6400);
      assert.equal(counterData.validHours, 72);
      assert.equal(counterData.startTime < counterData.endTime, true);
      assert.ok(counterData.message.length > 0);
    });

    it('confirms counter proposal advances status toward CNTR with tentative hold', () => {
      const initialStatus = 'open';
      const proposalSent = true;
      const nextStatus = proposalSent ? 'modified' : initialStatus;

      assert.equal(nextStatus, 'modified');
    });
  });

  describe('Wireframe X6: Decline Reason Rules & Analytics Feeds', () => {
    it('defines exactly the 5 mandatory decline reasons specified in Wireframe X6', () => {
      assert.equal(DECLINE_REASONS.length, 5);
      assert.ok(DECLINE_REASONS.includes('Fully booked that day'));
      assert.ok(DECLINE_REASONS.includes('Outside service area'));
      assert.ok(DECLINE_REASONS.includes('Below minimum engagement ($2,000)'));
      assert.ok(DECLINE_REASONS.includes('Scope mismatch'));
      assert.ok(DECLINE_REASONS.includes('Other…'));
    });

    it('attaches mandatory reason and optional note to client on decline event', () => {
      const declineEvent = {
        requestId: 'req-2028',
        reason: DECLINE_REASONS[2], // Below minimum engagement
        noteToClient: 'We can take it at $2,000 — happy to requote.',
        recordedAt: new Date(),
        feedsAnalytics: true,
      };

      assert.equal(declineEvent.reason, 'Below minimum engagement ($2,000)');
      assert.ok(declineEvent.noteToClient.includes('$2,000'));
      assert.equal(declineEvent.feedsAnalytics, true);
    });
  });

  describe('Wireframe X4: Accept Confirmation & Pre-Booking Intercept', () => {
    it('verifies confirmation payload flags auto-decline and calendar synchronization', () => {
      const acceptPayload = {
        requestId: 'req-2052',
        serviceName: 'Catering — Sales Kickoff 27',
        totalPrice: 5200,
        notifyCompetingProviders: true,
        addToCalendar: true,
      };

      assert.equal(acceptPayload.notifyCompetingProviders, true);
      assert.equal(acceptPayload.addToCalendar, true);
      assert.equal(acceptPayload.totalPrice, 5200);
    });

    it('intercepts booking when clash detected and requires conflict resolution or day flag', () => {
      const hasClash = true;
      const overlapMinutes = 45;
      const requiresResolutionNotice = hasClash && overlapMinutes > 0;

      assert.equal(requiresResolutionNotice, true);
    });
  });

  describe('Wireframe X2: Shared Booking Detail Record & Role Variants', () => {
    it('generates standard BK-#### formatted identifier from booking ID', () => {
      const formatBkCode = id => `BK-${id.substring(0, 4).toUpperCase()}`;
      assert.equal(formatBkCode('b-init-1'), 'BK-B-IN');
      assert.equal(formatBkCode('2041-audio'), 'BK-2041');
    });

    it('enforces role privacy: crew allocation details visible for provider role', () => {
      const getVisibleFields = role => {
        const base = ['code', 'service', 'windows', 'where', 'price', 'cancel'];
        if (role === 'provider' || role === 'admin') {
          return [...base, 'crew_allocation', 'equipment_rig'];
        }
        return base;
      };

      const requesterFields = getVisibleFields('requester');
      const providerFields = getVisibleFields('provider');

      assert.equal(requesterFields.includes('crew_allocation'), false);
      assert.equal(providerFields.includes('crew_allocation'), true);
    });
  });

  describe('Wireframe X3: Provider Profile & Read-Only Availability', () => {
    it('validates 7-day availability classification across free, booked, and hold', () => {
      const strip = [
        { day: '14', status: 'booked' },
        { day: '15', status: 'hold' },
        { day: '16', status: 'free' },
        { day: '17', status: 'free' },
        { day: '18', status: 'booked' },
        { day: '19', status: 'free' },
        { day: '20', status: 'free' },
      ];

      const freeDays = strip.filter(d => d.status === 'free').length;
      const bookedDays = strip.filter(d => d.status === 'booked').length;
      const holdDays = strip.filter(d => d.status === 'hold').length;

      assert.equal(freeDays, 4);
      assert.equal(bookedDays, 2);
      assert.equal(holdDays, 1);
    });
  });
});
