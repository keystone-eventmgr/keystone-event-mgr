import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  getMobileApprovalItem,
  approveHighValueQuote,
  declineHighValueQuote,
  formatINR,
  ADMIN_APPROVAL_THRESHOLD,
} from '../src/lib/mobile-approval.ts';

describe('Mobile Companion Suite: Screen M5 (High-Value Quote Admin Approval Intercept)', () => {
  it('validates the quote amount exceeds the ₹4,00,000 approval limit', () => {
    const item = getMobileApprovalItem();
    assert.strictEqual(item.quoteTotal, 432000);
    assert.strictEqual(item.adminLimit, ADMIN_APPROVAL_THRESHOLD);
    assert.ok(item.quoteTotal > item.adminLimit);
    assert.strictEqual(item.eventDate, 'Dec 4');
    assert.strictEqual(item.eventTime, '13:00');
    assert.strictEqual(item.client, 'Harbor Legal');
    assert.strictEqual(item.status, 'pending_approval');
  });

  it('approves the high-value quote with an optional approval note', () => {
    const initial = getMobileApprovalItem();
    const approved = approveHighValueQuote(initial, 'Approved, please proceed');
    assert.strictEqual(approved.status, 'approved');
    assert.strictEqual(approved.approvalNote, 'Approved, please proceed');
    assert.ok(approved.processedAt);
  });

  it('declines the high-value quote with a revision reason', () => {
    const initial = getMobileApprovalItem();
    const declined = declineHighValueQuote(
      initial,
      'Price exceeds budget allowance, please renegotiate crew rate.'
    );
    assert.strictEqual(declined.status, 'declined');
    assert.strictEqual(
      declined.declineReason,
      'Price exceeds budget allowance, please renegotiate crew rate.'
    );
    assert.ok(declined.processedAt);
  });

  it('formats INR values properly for mobile display', () => {
    assert.ok(formatINR(432000).includes('4,32,000'));
    assert.ok(formatINR(400000).includes('4,00,000'));
  });
});
