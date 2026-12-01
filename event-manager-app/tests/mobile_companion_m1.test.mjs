import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  getMobileHomeData,
  dismissMobileAction,
  formatINR,
  SEED_MOBILE_ACTIONS_PROVIDE,
  SEED_MOBILE_HOME_DATA,
} from '../src/lib/mobile-companion.ts';

describe('Mobile Companion Suite: Screen M1 (Home Action Stack)', () => {
  it('loads Screen M1 default data for Northwind Events in Provide mode', () => {
    const data = getMobileHomeData('provide');
    assert.strictEqual(data.greeting, 'Good morning');
    assert.strictEqual(data.partnerName, 'Northwind Events');
    assert.strictEqual(data.mode, 'provide');
    assert.strictEqual(data.actionItems.length, 4);
    assert.ok(data.nextUpEvent);
  });

  it('validates the 4 wireframe action items in the "Needs your action" stack', () => {
    const actions = SEED_MOBILE_ACTIONS_PROVIDE;
    
    // Item 1: Quote request with 48h SLA
    assert.strictEqual(actions[0].type, 'quote_request');
    assert.strictEqual(actions[0].title, 'Quote request: AV setup');
    assert.strictEqual(actions[0].subtitle, 'Harbor Legal · Dec 4');
    assert.strictEqual(actions[0].urgencyBadge, '48h');
    assert.strictEqual(actions[0].actionLabel, 'Send quote');

    // Item 2: Reschedule proposed
    assert.strictEqual(actions[1].type, 'reschedule_proposed');
    assert.strictEqual(actions[1].title, 'Reschedule proposed');
    assert.strictEqual(actions[1].subtitle, 'Orion Labs · Nov 26, 2 pm');
    assert.strictEqual(actions[1].actionLabel, 'Review');

    // Item 3: Quote accepted deposit notification
    assert.strictEqual(actions[2].type, 'quote_accepted');
    assert.strictEqual(actions[2].title, 'Quote accepted: Client briefing AV setup');
    assert.strictEqual(actions[2].amount, 76000);

    // Item 4: Overdue invoice
    assert.strictEqual(actions[3].type, 'invoice_overdue');
    assert.strictEqual(actions[3].title, 'Invoice #1042 is overdue');
    assert.strictEqual(actions[3].amount, 152000);
    assert.strictEqual(actions[3].actionLabel, 'Send reminder');
  });

  it('validates the "Next up" upcoming event card details', () => {
    const data = SEED_MOBILE_HOME_DATA;
    assert.strictEqual(data.nextUpEvent.title, 'Offsite setup, Orion Labs');
    assert.strictEqual(data.nextUpEvent.dateStr, 'Nov 23 · 10:00');
    assert.strictEqual(data.nextUpEvent.client, 'Orion Labs');
    assert.strictEqual(data.nextUpEvent.status, 'Confirmed');
  });

  it('toggles mode between Provide and Request seamlessly', () => {
    const provideData = getMobileHomeData('provide');
    assert.strictEqual(provideData.mode, 'provide');
    assert.strictEqual(provideData.actionItems.length, 4);

    const requestData = getMobileHomeData('request');
    assert.strictEqual(requestData.mode, 'request');
    assert.ok(requestData.actionItems.length >= 1);
    assert.strictEqual(requestData.actionItems[0].type, 'quote_received');
    assert.strictEqual(requestData.actionItems[0].actionLabel, 'Compare quotes');
  });

  it('dismisses completed action items from the stack', () => {
    const initialActions = SEED_MOBILE_ACTIONS_PROVIDE;
    assert.strictEqual(initialActions.length, 4);
    
    const remaining = dismissMobileAction(initialActions, 'mob-act-1');
    assert.strictEqual(remaining.length, 3);
    assert.strictEqual(remaining.find((a) => a.id === 'mob-act-1'), undefined);
  });

  it('formats INR currency correctly for mobile invoice amounts', () => {
    const formattedDeposit = formatINR(76000);
    assert.ok(formattedDeposit.includes('76,000'));
    const formattedInvoice = formatINR(152000);
    assert.ok(formattedInvoice.includes('1,52,000'));
  });
});
