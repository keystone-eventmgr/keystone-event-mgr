import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateQuoteFinancials,
  checkCalendarAvailability,
  validateQuoteForm,
  INITIAL_QUOTE_FORM,
  ADMIN_APPROVAL_LIMIT,
} from '../src/lib/provider-quote.ts';

test('Screen P13 - 18% GST and Total calculations match wireframe sample exactly', () => {
  // Wireframe Page 15:
  // Base price: ₹1,52,000
  // GST 18%: ₹27,360
  // Requester sees: ₹1,79,360
  const financials = calculateQuoteFinancials(152000);

  assert.equal(financials.basePrice, 152000);
  assert.equal(financials.gstRate, 0.18);
  assert.equal(financials.gstAmount, 27360);
  assert.equal(financials.totalPrice, 179360);
  assert.equal(financials.requiresAdminApproval, false);
});

test('Screen P13 Rule - Admin approval limit threshold of ₹4,00,000 is enforced', () => {
  assert.equal(ADMIN_APPROVAL_LIMIT, 400000);

  // Quote below limit (e.g. ₹3,00,000 + GST = ₹3,54,000 <= 400,000)
  const belowLimit = calculateQuoteFinancials(300000);
  assert.equal(belowLimit.totalPrice, 354000);
  assert.equal(belowLimit.requiresAdminApproval, false);

  // Quote exceeding limit (e.g. ₹3,50,000 + 18% GST = ₹4,13,000 > 400,000)
  const aboveLimit = calculateQuoteFinancials(350000);
  assert.equal(aboveLimit.totalPrice, 413000);
  assert.equal(aboveLimit.requiresAdminApproval, true);
});

test('Screen P13 - Team calendar availability check detects conflicts accurately', () => {
  const existingBookings = [
    { date: '2026-12-04', startTime: '09:00', endTime: '12:00', status: 'confirmed' },
    { date: '2026-12-04', startTime: '18:00', endTime: '21:00', status: 'confirmed' },
  ];

  // Request Dec 4, 13:00 - 17:00 (completely free)
  const checkFree = checkCalendarAvailability('2026-12-04', '13:00', '17:00', existingBookings);
  assert.equal(checkFree.isFree, true);

  // Overlapping booking (11:00 - 14:00)
  const bookingsWithClash = [
    ...existingBookings,
    { date: '2026-12-04', startTime: '11:00', endTime: '14:00', status: 'confirmed' },
  ];
  const checkClash = checkCalendarAvailability('2026-12-04', '13:00', '17:00', bookingsWithClash);
  assert.equal(checkClash.isFree, false);
  assert.ok(checkClash.conflictMessage?.includes('11:00'));
});

test('Screen P13 - Quote form validation enforces mandatory price and inclusions', () => {
  const valid = validateQuoteForm(INITIAL_QUOTE_FORM);
  assert.equal(valid.isValid, true);

  // Invalid base price
  const invalidPrice = validateQuoteForm({ ...INITIAL_QUOTE_FORM, basePrice: 0 });
  assert.equal(invalidPrice.isValid, false);
  assert.ok(invalidPrice.errors.basePrice);

  // Missing inclusions
  const emptyInclusions = validateQuoteForm({ ...INITIAL_QUOTE_FORM, includedItems: [] });
  assert.equal(emptyInclusions.isValid, false);
  assert.ok(emptyInclusions.errors.includedItems);
});
