/**
 * Screen A5 (Integrations & External Calendar/Accounting Sync Rules) Verification Suite
 * Verifies third-party integration cards, category filtering, and sync privacy rules.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_INTEGRATIONS,
  INITIAL_SYNC_RULES,
  filterIntegrations,
} from '../src/lib/admin.ts';

describe('Admin Console: Integrations Suite (Screen A5)', () => {
  it('contains all 4 required integrations specified in Screen A5', () => {
    assert.equal(INITIAL_INTEGRATIONS.length, 4);

    const [google, outlook, accounting, chat] = INITIAL_INTEGRATIONS;

    // Google Calendar
    assert.equal(google.name, 'Google Calendar');
    assert.equal(google.icon, 'G');
    assert.equal(google.category, 'Calendar');
    assert.equal(google.status, 'Connected');
    assert.equal(google.actionLabel, 'Manage');
    assert.ok(google.subtitle.includes('9 members'));

    // Outlook Calendar
    assert.equal(outlook.name, 'Outlook Calendar');
    assert.equal(outlook.icon, 'O');
    assert.equal(outlook.category, 'Calendar');
    assert.equal(outlook.status, 'Needs attention');
    assert.equal(outlook.actionLabel, 'Reconnect');
    assert.ok(outlook.subtitle.includes('2 members'));

    // Accounting Software
    assert.equal(accounting.name, 'Accounting software');
    assert.equal(accounting.icon, 'Q');
    assert.equal(accounting.category, 'Accounting');
    assert.equal(accounting.status, 'Not connected');
    assert.equal(accounting.actionLabel, 'Connect');

    // Team Chat
    assert.equal(chat.name, 'Team chat');
    assert.equal(chat.icon, 'S');
    assert.equal(chat.category, 'Communication');
    assert.equal(chat.status, 'Not connected');
    assert.equal(chat.actionLabel, 'Connect');
  });

  it('filters integrations by category tab correctly', () => {
    const calendarOnly = filterIntegrations(INITIAL_INTEGRATIONS, 'Calendar');
    assert.equal(calendarOnly.length, 2);
    assert.ok(calendarOnly.every((i) => i.category === 'Calendar'));

    const accountingOnly = filterIntegrations(INITIAL_INTEGRATIONS, 'Accounting');
    assert.equal(accountingOnly.length, 1);
    assert.equal(accountingOnly[0].name, 'Accounting software');

    const communicationOnly = filterIntegrations(INITIAL_INTEGRATIONS, 'Communication');
    assert.equal(communicationOnly.length, 1);
    assert.equal(communicationOnly[0].name, 'Team chat');

    const all = filterIntegrations(INITIAL_INTEGRATIONS, 'All');
    assert.equal(all.length, 4);
  });

  it('validates the default sync rules specified in Screen A5', () => {
    // 1. Create calendar entries for confirmed bookings = ON
    assert.equal(INITIAL_SYNC_RULES.createCalendarEntriesForConfirmed, true);

    // 2. Include pending bookings as tentative = OFF
    assert.equal(INITIAL_SYNC_RULES.includePendingAsTentative, false);

    // 3. Block availability when members are busy elsewhere = ON
    assert.equal(INITIAL_SYNC_RULES.blockAvailabilityWhenBusyElsewhere, true);
  });
});
