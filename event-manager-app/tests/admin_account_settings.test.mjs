/**
 * Screen A6 (Account Settings, Defaults, 2FA/SSO Security & Danger Zone) Verification Suite
 * Verifies business profile values, marketplace visibility hybrid model, security rules, and account closure guardrails.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ACCOUNT_SETTINGS,
  canCloseAccount,
} from '../src/lib/admin.ts';

describe('Admin Console: Account Settings Suite (Screen A6)', () => {
  it('validates the Business Profile parameters from Screen A6', () => {
    assert.equal(INITIAL_ACCOUNT_SETTINGS.businessName, 'Northwind Events');
    assert.equal(INITIAL_ACCOUNT_SETTINGS.gstin, '29ABCDE1234F1Z5');
    assert.equal(INITIAL_ACCOUNT_SETTINGS.industry, 'Event services');
    assert.equal(INITIAL_ACCOUNT_SETTINGS.serviceArea, 'Bengaluru and Mysuru');
    assert.ok(INITIAL_ACCOUNT_SETTINGS.publicDescription.includes('Full-service event production'));
    assert.equal(INITIAL_ACCOUNT_SETTINGS.marketplaceVisibility, 'Public');
  });

  it('validates Regional & Operating Defaults from Screen A6', () => {
    assert.equal(INITIAL_ACCOUNT_SETTINGS.timezone, 'India Standard Time');
    assert.equal(INITIAL_ACCOUNT_SETTINGS.currency, 'INR (₹)');
    assert.equal(INITIAL_ACCOUNT_SETTINGS.workingHours, 'Mon to Fri, 09:00 – 18:00');
  });

  it('validates Security Settings defaults from Screen A6', () => {
    assert.equal(INITIAL_ACCOUNT_SETTINGS.requireTwoStepSignIn, true);
    assert.equal(INITIAL_ACCOUNT_SETTINGS.sessionTimeoutHours, 8);
  });

  it('validates Admin Notifications settings defaults from Screen A6', () => {
    assert.equal(INITIAL_ACCOUNT_SETTINGS.notifyQuoteApprovalRequests, true);
    assert.equal(INITIAL_ACCOUNT_SETTINGS.notifyOverdueInvoices, true);
    assert.equal(INITIAL_ACCOUNT_SETTINGS.notifyWeeklyAccountSummary, false);
  });

  it('enforces Danger Zone safety policy preventing account closure with open bookings', () => {
    // 5 open bookings (e.g. from Screen A1)
    const checkBlocked = canCloseAccount(5);
    assert.equal(checkBlocked.allowed, false);
    assert.ok(checkBlocked.reason?.includes('unresolved bookings'));

    // 0 open bookings
    const checkAllowed = canCloseAccount(0);
    assert.equal(checkAllowed.allowed, true);
    assert.equal(checkAllowed.reason, undefined);
  });
});
