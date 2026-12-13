import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createAgentSession, runAgentTurn } from '../src/lib/chatbot-agent.ts';

describe('Deterministic On-Device App Agent', () => {
  it('completes a multi-turn guided booking flow', async () => {
    let session = createAgentSession('en');

    const step1 = await runAgentTurn('Book an event', session);
    assert.equal(step1.intent, 'agent.slot_fill');
    assert.ok(step1.session.pendingSlotFlow);
    session = step1.session;

    const step2 = await runAgentTurn('AV setup for Harbor Legal', session);
    assert.equal(step2.intent, 'agent.slot_fill');
    assert.equal(step2.session.pendingSlotFlow.step, 2);
    session = step2.session;

    const step3 = await runAgentTurn('2026-12-20 14:00-18:00', session);
    assert.equal(step3.intent, 'agent.slot_fill');
    assert.equal(step3.session.pendingSlotFlow.step, 3);
    session = step3.session;

    const finalStep = await runAgentTurn('95000', session);
    assert.equal(finalStep.intent, 'booking.create');
    assert.equal(finalStep.status, 'success');
    assert.equal(finalStep.session.pendingSlotFlow, null);
  });

  it('requires confirmation before destructive booking cancellation', async () => {
    let session = createAgentSession('en');

    const ask = await runAgentTurn('Cancel booking bk-101', session);
    assert.equal(ask.intent, 'agent.confirmation_required');
    assert.equal(ask.status, 'warning');
    assert.ok(ask.session.pendingConfirmation);
    session = ask.session;

    const cancelled = await runAgentTurn('Cancel', session);
    assert.equal(cancelled.intent, 'agent.confirmation_cancelled');
    assert.equal(cancelled.session.pendingConfirmation, null);
  });

  it('manages profile, reminders, .ics sync, analytics, and navigation actions', async () => {
    let session = createAgentSession('hi');

    // Multilingual command in Hindi
    const hiProfile = await runAgentTurn('प्रोफ़ाइल', session);
    assert.equal(hiProfile.intent, 'profile.read');
    session = hiProfile.session;

    // Update profile availability & city
    const avail = await runAgentTurn('Set availability off', session);
    assert.equal(avail.intent, 'profile.availability');
    session = avail.session;

    const city = await runAgentTurn('Update profile city Mysuru', session);
    assert.equal(city.intent, 'profile.update');
    assert.ok(city.replyText.includes('Mysuru'));
    session = city.session;

    // Guided profile service addition
    const srv1 = await runAgentTurn('Add profile service', session);
    assert.equal(srv1.intent, 'agent.slot_fill');
    const srv2 = await runAgentTurn('Drone Coverage', srv1.session);
    const srv3 = await runAgentTurn('₹30,000 - ₹45,000', srv2.session);
    assert.equal(srv3.intent, 'profile.add_service');
    assert.equal(srv3.status, 'success');
    session = srv3.session;

    // Smart reminders & .ics export
    const onMyWay = await runAgentTurn("I'm on my way", session);
    assert.equal(onMyWay.intent, 'reminder.on_my_way');

    const late = await runAgentTurn('Running late 15', onMyWay.session);
    assert.equal(late.intent, 'reminder.running_late');

    const ics = await runAgentTurn('Export calendar .ics', late.session);
    assert.equal(ics.intent, 'calendar.ics_export');

    const analytics = await runAgentTurn('Show analytics', ics.session);
    assert.equal(analytics.intent, 'analytics.read');

    const nav = await runAgentTurn('Open profile', analytics.session);
    assert.equal(nav.intent, 'agent.navigate');
    assert.equal(nav.navigateTo, '/profile');
  });
});
