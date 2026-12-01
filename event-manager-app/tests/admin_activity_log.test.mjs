/**
 * Screen A4 (Activity Log & 12-Month Team Audit Trail) Verification Suite
 * Verifies audit trail entries, multi-criteria filtering, CSV export generation, and before/after value inspection.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_AUDIT_LOG_ITEMS,
  filterActivityLogs,
  exportActivityLogsToCSV,
} from '../src/lib/admin.ts';

describe('Admin Console: Activity Log & Audit Trail Suite (Screen A4)', () => {
  it('contains all 6 audit entries specified in Screen A4', () => {
    assert.equal(INITIAL_AUDIT_LOG_ITEMS.length, 6);

    const [item1, item2, item3, item4, item5, item6] = INITIAL_AUDIT_LOG_ITEMS;

    // Item 1
    assert.equal(item1.time, 'Nov 21, 09:12');
    assert.equal(item1.member, 'Rahul M.');
    assert.ok(item1.action.includes('Accepted booking: Launch AV'));
    assert.equal(item1.category, 'Booking');

    // Item 2
    assert.equal(item2.time, 'Nov 20, 17:40');
    assert.equal(item2.member, 'Meera K.');
    assert.ok(item2.action.includes('Changed Anita D. from Manager to Scheduler'));
    assert.equal(item2.category, 'Permissions');

    // Item 3
    assert.equal(item3.time, 'Nov 20, 11:05');
    assert.equal(item3.member, 'Priya S.');
    assert.ok(item3.action.includes('Sent invoice #1042'));
    assert.equal(item3.category, 'Payment');

    // Item 4
    assert.equal(item4.time, 'Nov 19, 15:22');
    assert.equal(item4.member, 'Meera K.');
    assert.ok(item4.action.includes('Added Kestrel Group to saved partners'));
    assert.equal(item4.category, 'Partners');

    // Item 5
    assert.equal(item5.time, 'Nov 19, 10:48');
    assert.equal(item5.member, 'Anita D.');
    assert.ok(item5.action.includes('Edited availability: blocked Nov 25'));
    assert.equal(item5.category, 'Calendar');

    // Item 6
    assert.equal(item6.time, 'Nov 18, 08:30');
    assert.equal(item6.member, 'System');
    assert.ok(item6.action.includes('Outlook sync failed'));
    assert.equal(item6.category, 'Error');
  });

  it('filters audit logs by member name', () => {
    const meeraLogs = filterActivityLogs(INITIAL_AUDIT_LOG_ITEMS, '', 'Meera K.', 'All categories', 'Last 30 days');
    assert.equal(meeraLogs.length, 2);
    assert.ok(meeraLogs.every((l) => l.member === 'Meera K.'));

    const systemLogs = filterActivityLogs(INITIAL_AUDIT_LOG_ITEMS, '', 'System', 'All categories', 'Last 30 days');
    assert.equal(systemLogs.length, 1);
    assert.equal(systemLogs[0].category, 'Error');
  });

  it('filters audit logs by category', () => {
    const paymentLogs = filterActivityLogs(INITIAL_AUDIT_LOG_ITEMS, '', 'All members', 'Payment', 'Last 30 days');
    assert.equal(paymentLogs.length, 1);
    assert.equal(paymentLogs[0].member, 'Priya S.');

    const calendarLogs = filterActivityLogs(INITIAL_AUDIT_LOG_ITEMS, '', 'All members', 'Calendar', 'Last 30 days');
    assert.equal(calendarLogs.length, 1);
    assert.equal(calendarLogs[0].member, 'Anita D.');
  });

  it('searches audit log entries by keyword', () => {
    const invoiceSearch = filterActivityLogs(INITIAL_AUDIT_LOG_ITEMS, '#1042', 'All members', 'All categories', 'Last 30 days');
    assert.equal(invoiceSearch.length, 1);
    assert.ok(invoiceSearch[0].action.includes('#1042'));

    const outlookSearch = filterActivityLogs(INITIAL_AUDIT_LOG_ITEMS, 'Outlook', 'All members', 'All categories', 'Last 30 days');
    assert.equal(outlookSearch.length, 1);
    assert.equal(outlookSearch[0].member, 'System');
  });

  it('exports audit logs to valid RFC 4180 CSV with headers and escaped fields', () => {
    const csv = exportActivityLogsToCSV(INITIAL_AUDIT_LOG_ITEMS);
    assert.ok(csv.startsWith('When,Member,Action,Category,Before,After,Affected Entity'));

    const lines = csv.split('\n');
    assert.equal(lines.length, 7); // Header + 6 records
    assert.ok(csv.includes('"Rahul M."'));
    assert.ok(csv.includes('"Meera K."'));
    assert.ok(csv.includes('"Invoice #1042"'));
  });

  it('verifies before and after diff values exist for side-panel inspection', () => {
    for (const item of INITIAL_AUDIT_LOG_ITEMS) {
      assert.ok(item.beforeValue && item.beforeValue.length > 0);
      assert.ok(item.afterValue && item.afterValue.length > 0);
      assert.ok(item.affectedEntity && item.affectedEntity.length > 0);
    }
  });
});
