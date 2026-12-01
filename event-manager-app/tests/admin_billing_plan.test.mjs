/**
 * Screen A3 (Billing and Plan & Marketplace Fees) Verification Suite
 * Verifies seat prorating math, 3% marketplace fee logic, invoice ledger, and payment method states.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlanMonthlyTotal,
  calculateMarketplaceFee,
  INITIAL_BILLING_PLAN,
  INITIAL_MARKETPLACE_FEES,
  INITIAL_PAYMENT_METHOD,
  INITIAL_PLATFORM_INVOICES,
  formatINR,
} from '../src/lib/admin.ts';

describe('Admin Console: Billing and Plan Suite (Screen A3)', () => {
  it('calculates monthly seat subscription costs accurately matching invoices', () => {
    // 14 seats * ₹2,320 = ₹32,480 (matches #2026-11 and #2026-10)
    assert.equal(calculatePlanMonthlyTotal(14, 2320), 32480);
    assert.equal(formatINR(calculatePlanMonthlyTotal(14, 2320)), '₹32,480');

    // 13 seats * ₹2,320 = ₹30,160 (matches #2026-09)
    assert.equal(calculatePlanMonthlyTotal(13, 2320), 30160);
    assert.equal(formatINR(calculatePlanMonthlyTotal(13, 2320)), '₹30,160');
  });

  it('calculates the 3% platform marketplace fee on completed bookings', () => {
    // ₹1,52,000 * 3% = ₹4,560
    assert.equal(calculateMarketplaceFee(152000, 3), 4560);
    assert.equal(formatINR(calculateMarketplaceFee(152000, 3)), '₹4,560');

    // ₹2,36,000 * 3% = ₹7,080
    assert.equal(calculateMarketplaceFee(236000, 3), 7080);
  });

  it('validates Current Plan card specifications from Screen A3', () => {
    assert.equal(INITIAL_BILLING_PLAN.name, 'Business');
    assert.equal(INITIAL_BILLING_PLAN.ratePerSeatMonthlyINR, 2320);
    assert.equal(INITIAL_BILLING_PLAN.seatsUsed, 14);
    assert.equal(INITIAL_BILLING_PLAN.seatsTotal, 20);
    assert.equal(INITIAL_BILLING_PLAN.renewalDate, 'Jan 12, 2027');
    assert.ok(INITIAL_BILLING_PLAN.proratedNote.includes('prorated'));
  });

  it('validates Marketplace Fees card specifications from Screen A3', () => {
    assert.equal(INITIAL_MARKETPLACE_FEES.serviceFeePercent, 3);
    assert.equal(INITIAL_MARKETPLACE_FEES.feesThisMonthINR, 16960);
    assert.equal(formatINR(INITIAL_MARKETPLACE_FEES.feesThisMonthINR), '₹16,960');
    assert.equal(INITIAL_MARKETPLACE_FEES.payoutAccountLabel, 'bank account ending 7730');
    assert.equal(INITIAL_MARKETPLACE_FEES.payoutStatus, 'Active');
  });

  it('validates Payment Method card specifications from Screen A3', () => {
    assert.equal(INITIAL_PAYMENT_METHOD.last4, '4421');
    assert.equal(INITIAL_PAYMENT_METHOD.expiry, '12/2026');
    assert.equal(INITIAL_PAYMENT_METHOD.status, 'Expiring');
  });

  it('validates Recent Invoices ledger from Screen A3', () => {
    assert.equal(INITIAL_PLATFORM_INVOICES.length, 3);

    const nov = INITIAL_PLATFORM_INVOICES[0];
    assert.equal(nov.invoiceNumber, '#2026-11');
    assert.equal(nov.amountINR, 32480);
    assert.equal(nov.status, 'Paid');

    const sep = INITIAL_PLATFORM_INVOICES[2];
    assert.equal(sep.invoiceNumber, '#2026-09');
    assert.equal(sep.amountINR, 30160);
    assert.equal(sep.status, 'Paid');
  });
});
