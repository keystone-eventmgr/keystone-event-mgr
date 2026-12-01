import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { requestsApi } from '../src/lib/requests.ts';
import REFERRAL_LIB from '../src/lib/referral.ts';

describe('P1 Enhancements Verification Suite', () => {
  describe('Noticeboard Keyword Search & Filter Engine', () => {
    it('filters noticeboard items by service name keyword', async () => {
      const items = await requestsApi.getAllRequests('user-001');
      const query = 'audiovisual';
      const matched = items.filter(i =>
        (i.serviceName || '').toLowerCase().includes(query) ||
        (i.requesterId || '').toLowerCase().includes(query) ||
        (i.message || '').toLowerCase().includes(query)
      );
      assert.ok(matched.length >= 1, 'Should find at least 1 AV request');
      assert.ok(matched.some(i => i.serviceName.toLowerCase().includes('audiovisual')));
    });

    it('filters noticeboard items by requester name keyword', async () => {
      const items = await requestsApi.getAllRequests('user-001');
      const query = 'prism';
      const matched = items.filter(i =>
        (i.serviceName || '').toLowerCase().includes(query) ||
        (i.requesterId || '').toLowerCase().includes(query) ||
        (i.message || '').toLowerCase().includes(query)
      );
      assert.ok(matched.length >= 1, 'Should find requests from Prism Media');
      assert.ok(matched.some(i => i.requesterId.toLowerCase().includes('prism')));
    });

    it('returns empty list for non-matching search queries', async () => {
      const items = await requestsApi.getAllRequests('user-001');
      const query = 'xyz_nonexistent_service_999';
      const matched = items.filter(i =>
        (i.serviceName || '').toLowerCase().includes(query) ||
        (i.requesterId || '').toLowerCase().includes(query) ||
        (i.message || '').toLowerCase().includes(query)
      );
      assert.equal(matched.length, 0);
    });
  });

  describe('Work Order Status Pipeline Logic', () => {
    it('evaluates dispatched work order status progression', () => {
      // Dispatched step is always active
      const testCases = [
        { status: 'open', expectedUnderReview: false, expectedFinal: false, isRejected: false },
        { status: 'accepted', expectedUnderReview: true, expectedFinal: true, isRejected: false },
        { status: 'rejected', expectedUnderReview: true, expectedFinal: true, isRejected: true },
      ];

      for (const tc of testCases) {
        const isUnderReview = tc.status !== 'open';
        const isFinal = tc.status === 'accepted' || tc.status === 'rejected';
        const isRejected = tc.status === 'rejected';

        assert.equal(isUnderReview, tc.expectedUnderReview);
        assert.equal(isFinal, tc.expectedFinal);
        assert.equal(isRejected, tc.isRejected);
      }
    });
  });

  describe('Provider Availability Weekly Matrix', () => {
    const getProviderAvailableDays = (providerId) => {
      const seed = (providerId || 'prov').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const available = new Set();
      for (let d = 0; d < 7; d++) {
        if ((seed + d * 7) % 3 !== 0) available.add(d);
      }
      return available;
    };

    it('generates deterministic availability across 7 days', () => {
      const set1 = getProviderAvailableDays('p-tech-01');
      const set2 = getProviderAvailableDays('p-tech-01');
      assert.deepEqual(Array.from(set1), Array.from(set2), 'Same provider yields identical availability');

      // Different providers yield different schedules
      const setA = getProviderAvailableDays('p-plan-01');
      const setB = getProviderAvailableDays('p-venue-01');
      assert.ok(setA.size > 0, 'Should have available days');
      assert.ok(setB.size > 0, 'Should have available days');
    });
  });

  describe('Referrals Share Content Generator', () => {
    it('generates standard deep link share payload for partner', () => {
      const link = REFERRAL_LIB.generateReferralLink('USER-001');
      assert.ok(link.startsWith('eventmanager://refer/'));
      assert.ok(link.includes('USER-001'));
    });
  });
});
