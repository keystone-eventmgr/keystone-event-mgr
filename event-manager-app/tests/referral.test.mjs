import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import REFERRAL_LIB from '../src/lib/referral.ts';

describe('Referral System Core Logic', () => {
  describe('Tier Determination', () => {
    it('assigns bronze tier for 0 to 9 referrals', () => {
      assert.equal(REFERRAL_LIB.getTier(0), 'bronze');
      assert.equal(REFERRAL_LIB.getTier(5), 'bronze');
      assert.equal(REFERRAL_LIB.getTier(9), 'bronze');
    });

    it('assigns silver tier for 10 to 49 referrals', () => {
      assert.equal(REFERRAL_LIB.getTier(10), 'silver');
      assert.equal(REFERRAL_LIB.getTier(25), 'silver');
      assert.equal(REFERRAL_LIB.getTier(49), 'silver');
    });

    it('assigns gold tier for 50 or more referrals', () => {
      assert.equal(REFERRAL_LIB.getTier(50), 'gold');
      assert.equal(REFERRAL_LIB.getTier(100), 'gold');
    });
  });

  describe('Commission & Reward Rates', () => {
    it('applies 5% base rate for bronze tier', () => {
      assert.equal(REFERRAL_LIB.getRewardRate(0), 0.05);
      assert.equal(REFERRAL_LIB.getRewardRate(9), 0.05);
    });

    it('applies 10% rate for silver tier', () => {
      assert.equal(REFERRAL_LIB.getRewardRate(10), 0.10);
      assert.equal(REFERRAL_LIB.getRewardRate(49), 0.10);
    });

    it('applies 15% rate for gold tier', () => {
      assert.equal(REFERRAL_LIB.getRewardRate(50), 0.15);
      assert.equal(REFERRAL_LIB.getRewardRate(100), 0.15);
    });

    it('calculates correct commission amount based on referral count', () => {
      // Bronze tier (5%): $200 booking -> $10 commission
      assert.equal(REFERRAL_LIB.calculateCommission(200, 3), 10);
      // Silver tier (10%): $200 booking -> $20 commission
      assert.equal(REFERRAL_LIB.calculateCommission(200, 15), 20);
      // Gold tier (15%): $200 booking -> $30 commission
      assert.equal(REFERRAL_LIB.calculateCommission(200, 60), 30);
    });
  });

  describe('Referral Codes & Links', () => {
    it('generates referral code starting with uppercase user ID prefix', () => {
      const code = REFERRAL_LIB.generateReferralCode('user-001-xyz');
      assert.match(code, /^USER-001-[a-z0-9]+$/i);
    });

    it('generates deep link matching eventmanager scheme', () => {
      const link = REFERRAL_LIB.generateReferralLink('TEST1234');
      assert.equal(link, 'eventmanager://refer/TEST1234');
    });
  });

  describe('Anti-Fraud Rules', () => {
    it('blocks self-referral when referrerId matches referredEmail', () => {
      const result = REFERRAL_LIB.validateReferral('partner@event.local', 'partner@event.local');
      assert.equal(result.isEligible, false);
      assert.equal(result.message, 'Self-referral not allowed');
    });

    it('permits valid referral to a distinct user/client', () => {
      const result = REFERRAL_LIB.validateReferral('partner@event.local', 'client@event.local');
      assert.equal(result.isEligible, true);
      assert.equal(result.message, 'Valid');
    });
  });

  describe('Attribution Lifecycle & Expiration', () => {
    it('creates attribution record with 30-day window from current time', () => {
      const record = REFERRAL_LIB.createAttributionRecord('REF-PARTNER-100');
      assert.equal(record.code, 'REF-PARTNER-100');
      const windowMs = record.expiresAt - record.createdAt;
      const expectedMs = 30 * 24 * 60 * 60 * 1000;
      assert.equal(windowMs, expectedMs);
    });

    it('marks fresh attribution records as valid', () => {
      const record = REFERRAL_LIB.createAttributionRecord('REF-PARTNER-100');
      assert.equal(REFERRAL_LIB.isAttributionValid(record), true);
    });

    it('marks expired attribution records beyond 30 days as invalid', () => {
      const expiredRecord = {
        code: 'OLD-CODE',
        createdAt: Date.now() - 31 * 24 * 60 * 60 * 1000,
        expiresAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
      };
      assert.equal(REFERRAL_LIB.isAttributionValid(expiredRecord), false);
    });
  });

  describe('Contract Constants', () => {
    it('verifies fixed business parameters conform to BRIEF.md', () => {
      assert.equal(REFERRAL_LIB.ATTRIBUTION_WINDOW_DAYS, 30);
      assert.equal(REFERRAL_LIB.REFERRAL_BASE_RATE, 0.05);
      assert.equal(REFERRAL_LIB.REFERRAL_SILVER_THRESHOLD, 10);
      assert.equal(REFERRAL_LIB.REFERRAL_GOLD_THRESHOLD, 50);
      assert.equal(REFERRAL_LIB.REFERRAL_SILVER_RATE, 0.10);
      assert.equal(REFERRAL_LIB.REFERRAL_GOLD_RATE, 0.15);
    });
  });
});
