import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { paymentApi } from '../src/lib/payment.ts';

describe('Payment & Payout Logic', () => {
  describe('validatePayoutThreshold', () => {
    it('rejects payouts under the $100 minimum threshold', () => {
      const result = paymentApi.validatePayoutThreshold(99.99);
      assert.equal(result.eligible, false);
      assert.equal(result.amount, 0);
      assert.equal(result.pending, 99.99);
    });

    it('rejects payouts with 0 credits', () => {
      const result = paymentApi.validatePayoutThreshold(0);
      assert.equal(result.eligible, false);
      assert.equal(result.amount, 0);
      assert.equal(result.pending, 0);
    });

    it('approves payouts exactly at the $100 threshold with 0 pending balance', () => {
      const result = paymentApi.validatePayoutThreshold(100);
      assert.equal(result.eligible, true);
      assert.equal(result.amount, 100);
      assert.equal(result.pending, 0);
    });

    it('extracts payout in multiples of threshold and keeps remainder as pending', () => {
      // With $275 in credits, payout is $200 and pending balance is $75
      const result = paymentApi.validatePayoutThreshold(275);
      assert.equal(result.eligible, true);
      assert.equal(result.amount, 200);
      assert.equal(result.pending, 75);
    });

    it('supports custom threshold parameter', () => {
      const result = paymentApi.validatePayoutThreshold(75, 50);
      assert.equal(result.eligible, true);
      assert.equal(result.amount, 50);
      assert.equal(result.pending, 25);
    });
  });

  describe('createPayout', () => {
    it('simulates successful payout in development when SUPABASE_URL is unset', async () => {
      const payoutRequest = {
        userId: 'user-001',
        email: 'partner@event.local',
        amount: 10000, // $100.00
        reason: 'Referral commission payout',
      };

      const result = await paymentApi.createPayout(payoutRequest);
      assert.equal(result.clientSecret, 'test_client_secret');
      assert.equal(result.requiresAction, false);
      assert.match(result.paymentId || '', /^pay_\d+$/);
    });
  });

  describe('cancelPayout', () => {
    it('successfully cancels a pending payout request', async () => {
      const success = await paymentApi.cancelPayout('pay_123');
      assert.equal(success, true);
    });
  });
});
