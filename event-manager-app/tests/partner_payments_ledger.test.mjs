import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_RECEIVABLE_INVOICES,
  SEED_PAYABLE_INVOICES,
  getLedgerKPIs,
  filterInvoices,
  sendPaymentReminder,
  createInvoiceFromEvent,
  formatINR,
} from '../src/lib/payments-ledger.ts';

describe('Partner Payments B2B Invoice Ledger Suite (Screen P7)', () => {
  it('validates Receivable seed invoices against Screen P7 wireframe specifications', () => {
    assert.equal(SEED_RECEIVABLE_INVOICES.length, 4);

    // #1042 Delta Freight
    const inv1042 = SEED_RECEIVABLE_INVOICES.find((i) => i.id === '#1042');
    assert.ok(inv1042);
    assert.equal(inv1042.partyName, 'Delta Freight');
    assert.equal(inv1042.eventName, 'Site visit');
    assert.equal(inv1042.dueDate, 'Nov 15');
    assert.equal(inv1042.amount, 152000);
    assert.equal(formatINR(inv1042.amount), '₹1,52,000');
    assert.equal(inv1042.status, 'overdue');

    // #1045 Orion Labs
    const inv1045 = SEED_RECEIVABLE_INVOICES.find((i) => i.id === '#1045');
    assert.ok(inv1045);
    assert.equal(inv1045.partyName, 'Orion Labs');
    assert.equal(inv1045.eventName, 'Offsite setup');
    assert.equal(inv1045.amount, 236000);
    assert.equal(formatINR(inv1045.amount), '₹2,36,000');
    assert.equal(inv1045.status, 'sent');

    // #1046 Harbor Legal
    const inv1046 = SEED_RECEIVABLE_INVOICES.find((i) => i.id === '#1046');
    assert.ok(inv1046);
    assert.equal(inv1046.partyName, 'Harbor Legal');
    assert.equal(inv1046.eventName, 'AV setup (deposit)');
    assert.equal(inv1046.amount, 76000);
    assert.equal(formatINR(inv1046.amount), '₹76,000');
    assert.equal(inv1046.status, 'paid');

    // #1047 Kestrel Group
    const inv1047 = SEED_RECEIVABLE_INVOICES.find((i) => i.id === '#1047');
    assert.ok(inv1047);
    assert.equal(inv1047.partyName, 'Kestrel Group');
    assert.equal(inv1047.eventName, 'Launch AV');
    assert.equal(inv1047.amount, 112000);
    assert.equal(formatINR(inv1047.amount), '₹1,12,000');
    assert.equal(inv1047.status, 'draft');
  });

  it('validates 3 Receivable KPI metric cards matching Screen P7 wireframe', () => {
    const kpis = getLedgerKPIs('receivable', SEED_RECEIVABLE_INVOICES);
    assert.equal(kpis.outstandingAmount, 388000);
    assert.equal(formatINR(kpis.outstandingAmount), '₹3,88,000');
    assert.equal(kpis.outstandingSubtext, '2 invoices');

    assert.equal(kpis.paidThisMonthAmount, 984000);
    assert.equal(formatINR(kpis.paidThisMonthAmount), '₹9,84,000');
    assert.equal(kpis.paidThisMonthSubtext, '9 invoices');

    assert.equal(kpis.nextPayoutAmount, 273600);
    assert.equal(formatINR(kpis.nextPayoutAmount), '₹2,73,600');
    assert.equal(kpis.nextPayoutSubtext, 'Expected Nov 27');
  });

  it('validates Payable mode mirroring purchases and vendor invoices', () => {
    assert.ok(SEED_PAYABLE_INVOICES.length >= 3);
    const kpis = getLedgerKPIs('payable', SEED_PAYABLE_INVOICES);
    assert.equal(kpis.outstandingAmount, 48000);
    assert.equal(formatINR(kpis.outstandingAmount), '₹48,000');
    assert.equal(kpis.nextPayoutSubtext, 'Due Nov 28');
  });

  it('filters invoices by status tabs (all, draft, sent, overdue, paid) and search query', () => {
    const all = filterInvoices(SEED_RECEIVABLE_INVOICES, 'all');
    assert.equal(all.length, 4);

    const overdue = filterInvoices(SEED_RECEIVABLE_INVOICES, 'overdue');
    assert.equal(overdue.length, 1);
    assert.equal(overdue[0].id, '#1042');

    const paid = filterInvoices(SEED_RECEIVABLE_INVOICES, 'paid');
    assert.equal(paid.length, 1);
    assert.equal(paid[0].id, '#1046');

    const searchResult = filterInvoices(SEED_RECEIVABLE_INVOICES, 'all', 'Harbor');
    assert.equal(searchResult.length, 1);
    assert.equal(searchResult[0].partyName, 'Harbor Legal');
  });

  it('triggers one-click payment reminder for overdue invoices (PDF rule)', () => {
    const result = sendPaymentReminder('#1042', SEED_RECEIVABLE_INVOICES);
    assert.equal(result.targetInvoice.remindedAt, 'Just now');
    const updated = result.updatedInvoices.find((i) => i.id === '#1042');
    assert.equal(updated?.remindedAt, 'Just now');
  });

  it('pre-fills and generates new invoice directly from an event (PDF rule)', () => {
    const { updatedInvoices, createdInvoice } = createInvoiceFromEvent(
      {
        clientOrVendor: 'Apex Strategy',
        eventName: 'Corporate Gala Audio',
        dueDate: 'Dec 12',
        amount: 175000,
        eventId: 'ev-gala-audio',
      },
      SEED_RECEIVABLE_INVOICES
    );

    assert.equal(updatedInvoices.length, 5);
    assert.equal(createdInvoice.partyName, 'Apex Strategy');
    assert.equal(createdInvoice.eventName, 'Corporate Gala Audio');
    assert.equal(createdInvoice.amount, 175000);
    assert.equal(createdInvoice.status, 'draft');
  });
});
