import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  getMobileRequests,
  markQuoteSent,
  addNewMobileRequest,
  SEED_MOBILE_REQUESTS_OPEN,
} from '../src/lib/mobile-requests.ts';

describe('Mobile Companion Suite: Screen M3 (Requests Segmented Inbox)', () => {
  it('loads the 3 wireframe requests in the Open tab', () => {
    const openRequests = getMobileRequests('open');
    assert.strictEqual(openRequests.length, 3);

    // Card 1: AV setup, 80 guests
    const card1 = openRequests[0];
    assert.strictEqual(card1.title, 'AV setup, 80 guests');
    assert.strictEqual(card1.client, 'Harbor Legal');
    assert.strictEqual(card1.dateStr, 'Dec 4');
    assert.strictEqual(card1.budgetRange, '₹1,20,000 – ₹2,00,000');
    assert.strictEqual(card1.urgencyBadge, '2 days');
    assert.strictEqual(card1.actionLabel, 'Send quote');

    // Card 2: Photography, product launch
    const card2 = openRequests[1];
    assert.strictEqual(card2.title, 'Photography, product launch');
    assert.strictEqual(card2.client, 'Kestrel Group');
    assert.strictEqual(card2.dateStr, 'Dec 10');
    assert.strictEqual(card2.budgetRange, '₹64,000 – ₹96,000');
    assert.strictEqual(card2.urgencyBadge, '5 days');
    assert.strictEqual(card2.actionLabel, 'Review');

    // Card 3: Registration desk, 2 staff
    const card3 = openRequests[2];
    assert.strictEqual(card3.title, 'Registration desk, 2 staff');
    assert.strictEqual(card3.client, 'Conference Co.');
    assert.strictEqual(card3.dateStr, 'Dec 12');
    assert.strictEqual(card3.urgencyBadge, 'Quote sent');
    assert.strictEqual(card3.actionLabel, 'View quote');
  });

  it('switches to the Mine tab to view requester requests', () => {
    const mineRequests = getMobileRequests('mine');
    assert.ok(mineRequests.length >= 2);
    assert.strictEqual(mineRequests[0].title, 'Client briefing AV setup');
    assert.strictEqual(mineRequests[0].urgencyBadge, '4 quotes received');
    assert.strictEqual(mineRequests[0].actionLabel, 'Compare quotes');
  });

  it('switches to the Booked tab to view confirmed booking orders', () => {
    const bookedRequests = getMobileRequests('booked');
    assert.ok(bookedRequests.length >= 2);
    assert.strictEqual(bookedRequests[0].title, 'Offsite setup, Orion Labs');
    assert.strictEqual(bookedRequests[0].urgencyBadge, 'Booked');
    assert.strictEqual(bookedRequests[0].actionLabel, 'View details');
  });

  it('transitions request status when a quote is sent', () => {
    const initial = SEED_MOBILE_REQUESTS_OPEN;
    const updated = markQuoteSent(initial, 'req-mob-1');
    const item = updated.find((r) => r.id === 'req-mob-1');
    assert.ok(item);
    assert.strictEqual(item.status, 'quote_sent');
    assert.strictEqual(item.urgencyBadge, 'Quote sent');
    assert.strictEqual(item.actionLabel, 'View quote');
  });

  it('adds a new mobile request to the Mine tab', () => {
    const initial = getMobileRequests('mine');
    const updated = addNewMobileRequest(initial, {
      title: 'Sound technician for panel discussion',
      client: 'Northwind Events (You)',
      dateStr: 'Dec 18',
      budgetRange: '₹40,000 – ₹60,000',
      targetRoute: '/(auth)/requests',
    });
    assert.strictEqual(updated.length, initial.length + 1);
    assert.strictEqual(updated[0].title, 'Sound technician for panel discussion');
    assert.strictEqual(updated[0].tab, 'mine');
  });
});
