import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SCREEN_P15_STATES,
  CANCELLATION_REASONS,
  SEED_CANCEL_EVENT_PAYLOAD,
  executeEventCancellation,
  formatINR,
} from '../src/lib/states-cancellation.ts';

describe('Partner States & Cancellation Dialog Suite (Screens P15 & P16)', () => {
  it('validates the 4 standardized list state patterns from Screen P15', () => {
    // 1. Empty: new account
    const newAccountState = SCREEN_P15_STATES.empty_new_account;
    assert.equal(newAccountState.title, 'No events yet');
    assert.equal(
      newAccountState.description,
      'List a service so partners can book you, or post your first request.'
    );
    assert.equal(newAccountState.primaryActionLabel, 'List a service');
    assert.equal(newAccountState.secondaryActionLabel, 'Post a request');

    // 2. Empty: waiting for quotes
    const waitingQuotesState = SCREEN_P15_STATES.empty_waiting_quotes;
    assert.equal(waitingQuotesState.title, 'No quotes yet');
    assert.equal(
      waitingQuotesState.description,
      '18 providers were notified. Quotes usually arrive within a day (placeholder).'
    );
    assert.equal(waitingQuotesState.primaryActionLabel, 'Invite a saved partner');
    assert.equal(waitingQuotesState.secondaryActionLabel, 'Edit request');

    // 3. Loading
    const loadingState = SCREEN_P15_STATES.loading_skeleton;
    assert.equal(loadingState.title, 'Loading');
    assert.match(loadingState.description, /Skeleton rows keep the layout steady/);

    // 4. Error: calendar sync failed
    const errorState = SCREEN_P15_STATES.error_sync_failed;
    assert.equal(errorState.title, 'We could not sync Outlook');
    assert.equal(
      errorState.description,
      'Your Brightbook calendar is up to date, but Outlook events may be missing.'
    );
    assert.equal(errorState.primaryActionLabel, 'Try again');
    assert.equal(errorState.secondaryActionLabel, 'Reconnect');
  });

  it('validates Screen P16 cancellation payload parameters', () => {
    assert.equal(
      SEED_CANCEL_EVENT_PAYLOAD.eventTitle,
      'Client briefing AV setup'
    );
    assert.equal(SEED_CANCEL_EVENT_PAYLOAD.counterpartyName, 'Harbor Legal');
    assert.equal(SEED_CANCEL_EVENT_PAYLOAD.dateStr, 'Dec 4, 2026');
    assert.equal(SEED_CANCEL_EVENT_PAYLOAD.timeWindow, '13:00 – 17:00');
    assert.equal(SEED_CANCEL_EVENT_PAYLOAD.depositAmount, 76000);
    assert.equal(formatINR(SEED_CANCEL_EVENT_PAYLOAD.depositAmount), '₹76,000');
    assert.equal(SEED_CANCEL_EVENT_PAYLOAD.reason, 'Schedule conflict');
    assert.equal(
      SEED_CANCEL_EVENT_PAYLOAD.messageToCounterparty,
      'Apologies, we need to cancel due to a clash.'
    );
  });

  it('executes cancellation updating calendars and applying deposit policy (Screen P16)', () => {
    // Within 14-day policy window
    const resultWithin14Days = executeEventCancellation(
      SEED_CANCEL_EVENT_PAYLOAD,
      12
    );
    assert.equal(resultWithin14Days.status, 'Cancelled');
    assert.equal(resultWithin14Days.calendarsUpdated, true);
    assert.equal(
      resultWithin14Days.notificationDispatchedTo,
      'Harbor Legal'
    );
    assert.match(resultWithin14Days.depositPolicyTerm, /Non-refundable deposit/);
    assert.match(resultWithin14Days.depositPolicyTerm, /₹76,000/);

    // Outside 14-day policy window
    const resultOutside14Days = executeEventCancellation(
      SEED_CANCEL_EVENT_PAYLOAD,
      20
    );
    assert.match(resultOutside14Days.depositPolicyTerm, /refunded/);
  });

  it('validates comprehensive cancellation reasons list', () => {
    assert.ok(CANCELLATION_REASONS.includes('Schedule conflict'));
    assert.ok(CANCELLATION_REASONS.includes('Client requested change'));
    assert.ok(CANCELLATION_REASONS.includes('Force majeure'));
  });
});
