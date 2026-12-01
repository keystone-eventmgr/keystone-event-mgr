/**
 * Admin Console & Screen A1 (Admin Overview) Verification Suite
 * Verifies INR currency formatting, seat occupancy math, approval thresholds, and attention workflows.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  calculateSeatPercentage,
  quoteRequiresAdminApproval,
  INITIAL_ADMIN_STATS,
  INITIAL_ATTENTION_ITEMS,
  INITIAL_RECENT_ACTIVITY,
} from '../src/lib/admin.ts';

describe('Admin Console: Data Integrity & Calculations (Screen A1)', () => {
  it('formats amounts into Indian Rupees (INR) correctly', () => {
    assert.equal(formatINR(388000), '₹3,88,000');
    assert.equal(formatINR(152000), '₹1,52,000');
    assert.equal(formatINR(400000), '₹4,00,000');
    assert.equal(formatINR(2320), '₹2,320');
  });

  it('calculates team seat utilization percentage accurately', () => {
    // 14 out of 20 seats = 70%
    const pct = calculateSeatPercentage(14, 20);
    assert.equal(pct, 70);

    assert.equal(calculateSeatPercentage(20, 20), 100);
    assert.equal(calculateSeatPercentage(0, 20), 0);
  });

  it('enforces the ₹4,00,000 quote approval threshold rule (Wireframes A1, A2, M5)', () => {
    // Exactly at threshold does not require approval
    assert.equal(quoteRequiresAdminApproval(400000), false);
    assert.equal(quoteRequiresAdminApproval(399999), false);

    // Amounts above ₹4,00,000 MUST require admin approval
    assert.equal(quoteRequiresAdminApproval(400001), true);
    assert.equal(quoteRequiresAdminApproval(432000), true); // Sample from Wireframe M5
  });

  it('validates Screen A1 initial metric state matches PDF specifications', () => {
    assert.equal(INITIAL_ADMIN_STATS.businessName, 'Northwind Events');
    assert.equal(INITIAL_ADMIN_STATS.planName, 'Business plan');
    assert.equal(INITIAL_ADMIN_STATS.planRenewalDate, 'Jan 12, 2027');
    assert.equal(INITIAL_ADMIN_STATS.activeSeats, 14);
    assert.equal(INITIAL_ADMIN_STATS.totalSeats, 20);
    assert.equal(INITIAL_ADMIN_STATS.eventsThisMonth, 36);
    assert.equal(INITIAL_ADMIN_STATS.eventsAwaitingConfirmation, 5);
    assert.equal(INITIAL_ADMIN_STATS.outstandingBalanceINR, 388000);
    assert.equal(INITIAL_ADMIN_STATS.overdueInvoicesCount, 1);
  });

  it('provides all 4 required attention items specified in Screen A1', () => {
    assert.equal(INITIAL_ATTENTION_ITEMS.length, 4);

    const types = INITIAL_ATTENTION_ITEMS.map((item) => item.actionType);
    assert.ok(types.includes('resend')); // 3 pending invitations
    assert.ok(types.includes('review')); // Approval request: quote above ₹4,00,000
    assert.ok(types.includes('update')); // Payment method expires Dec 31
    assert.ok(types.includes('error')); // Calendar sync error
  });

  it('provides the 4 recent team activity items specified in Screen A1', () => {
    assert.equal(INITIAL_RECENT_ACTIVITY.length, 4);
    assert.equal(INITIAL_RECENT_ACTIVITY[0].member, 'Rahul M.');
    assert.equal(INITIAL_RECENT_ACTIVITY[1].category, 'Permissions');
    assert.equal(INITIAL_RECENT_ACTIVITY[2].category, 'Payment');
    assert.equal(INITIAL_RECENT_ACTIVITY[3].category, 'Partners');
  });
});
