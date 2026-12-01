import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SEED_COMPARE_REQUEST,
  calculateQuoteDepositBreakdown,
  acceptAndScheduleQuote,
  declineQuote,
} from '../src/lib/quote-comparison.ts';

test('Screen P4 - Seed comparison contains all 4 quotes with correct financials and badges', () => {
  const { quotes } = SEED_COMPARE_REQUEST;
  assert.equal(quotes.length, 4);

  // Quote 1: Northwind Events (Saved partner, ₹1,52,000)
  const q1 = quotes.find((q) => q.providerName === 'Northwind Events');
  assert.ok(q1);
  assert.equal(q1.isSavedPartner, true);
  assert.equal(q1.price, 152000);
  assert.equal(q1.gstAmount, 27360);
  assert.equal(q1.totalPrice, 179360);
  assert.equal(q1.depositAmount, 89680);
  assert.equal(q1.inclusionsText, 'Includes technician');
  assert.equal(q1.availabilityText, 'available Dec 4, 13:00');
  assert.equal(q1.rating, 4.8);

  // Quote 2: Signal AV Co. (₹1,32,000, Compare badge)
  const q2 = quotes.find((q) => q.providerName === 'Signal AV Co.');
  assert.ok(q2);
  assert.equal(q2.price, 132000);
  assert.equal(q2.badgeLabel, 'Compare');

  // Quote 3: Clearstage (₹1,84,000, Time differs badge)
  const q3 = quotes.find((q) => q.providerName === 'Clearstage');
  assert.ok(q3);
  assert.equal(q3.price, 184000);
  assert.equal(q3.hasTimeDifference, true);
  assert.equal(q3.badgeLabel, 'Time differs');

  // Quote 4: Pixel and Pulse (Quote pending)
  const q4 = quotes.find((q) => q.providerName === 'Pixel and Pulse');
  assert.ok(q4);
  assert.equal(q4.status, 'pending');
  assert.equal(q4.badgeLabel, 'Waiting');
});

test('Screen P4 - 50% deposit and 18% GST calculation match wireframe values exactly', () => {
  // Wireframe: Price: ₹1,52,000, GST 18%: ₹27,360, Total: ₹1,79,360, Payment: 50% deposit now (₹89,680)
  const result = calculateQuoteDepositBreakdown(152000);
  assert.equal(result.basePrice, 152000);
  assert.equal(result.gstAmount, 27360);
  assert.equal(result.totalPrice, 179360);
  assert.equal(result.depositAmount, 89680);
  assert.equal(result.balanceAmount, 89680);
});

test('Screen P4 Rule - Accepting creates the event, requests deposit, and moves request to Booked', () => {
  const result = acceptAndScheduleQuote(SEED_COMPARE_REQUEST, 'q-northwind');

  assert.equal(result.bookingStatus, 'Booked');
  assert.equal(result.acceptedQuote.providerName, 'Northwind Events');
  assert.equal(result.depositRequested, 89680);

  // Accepted quote is marked accepted
  const accepted = result.updatedQuotes.find((q) => q.id === 'q-northwind');
  assert.equal(accepted.status, 'accepted');

  // Competing available quotes are marked declined
  const declinedSignal = result.updatedQuotes.find((q) => q.id === 'q-signal');
  assert.equal(declinedSignal.status, 'declined');

  // Pending quotes remain pending
  const pendingPixel = result.updatedQuotes.find((q) => q.id === 'q-pixel');
  assert.equal(pendingPixel.status, 'pending');
});

test('Screen P4 Rule - Declining asks for optional reason shared with provider', () => {
  const updated = declineQuote(SEED_COMPARE_REQUEST, 'q-signal', 'Budget scale');
  const signal = updated.find((q) => q.id === 'q-signal');
  assert.equal(signal.status, 'declined');
  assert.ok(signal.badgeLabel.includes('Budget scale'));
});
