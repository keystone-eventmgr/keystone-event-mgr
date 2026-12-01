import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  getMobileThreadContext,
  getMobileThreadMessages,
  sendMobileThreadMessage,
  SEED_MOBILE_THREAD_MESSAGES,
} from '../src/lib/mobile-thread.ts';

describe('Mobile Companion Suite: Screen M4 (Contextual Message Thread)', () => {
  it('loads thread context for Harbor Legal linked to Dec 4 event', () => {
    const ctx = getMobileThreadContext();
    assert.strictEqual(ctx.counterpartyName, 'Harbor Legal');
    assert.strictEqual(ctx.eventTitle, 'Client briefing AV setup');
    assert.strictEqual(ctx.eventDate, 'Dec 4');
    assert.strictEqual(ctx.statusBadge, 'Awaiting you');
  });

  it('validates the 3 wireframe seed messages and attachment card', () => {
    const messages = getMobileThreadMessages();
    assert.strictEqual(messages.length, 3);

    // Message 1: Incoming from Priya S.
    assert.strictEqual(messages[0].isMine, false);
    assert.strictEqual(messages[0].senderName, 'Priya S.');
    assert.strictEqual(messages[0].senderSubtitle, 'From Priya S. · Harbor Legal job');
    assert.strictEqual(
      messages[0].text,
      'Can you confirm power requirements for the mics and projector?'
    );

    // Message 2: Outgoing from You
    assert.strictEqual(messages[1].isMine, true);
    assert.ok(messages[1].text.includes('We bring our own power strips'));

    // Message 3: Incoming with attachment
    assert.strictEqual(messages[2].isMine, false);
    assert.strictEqual(messages[2].text, 'Great. Sharing the venue plan now.');
    assert.ok(messages[2].attachment);
    assert.strictEqual(messages[2].attachment.fileName, 'Venue plan.pdf');
    assert.strictEqual(messages[2].attachment.fileSize, '2.4 MB');
  });

  it('sends a new message and updates thread status to Replied', () => {
    const initial = SEED_MOBILE_THREAD_MESSAGES;
    const { updatedMessages, updatedContext } = sendMobileThreadMessage(
      initial,
      'Confirmed, venue plan received. Everything looks good!'
    );

    assert.strictEqual(updatedMessages.length, initial.length + 1);
    const lastMsg = updatedMessages[updatedMessages.length - 1];
    assert.strictEqual(lastMsg.isMine, true);
    assert.strictEqual(
      lastMsg.text,
      'Confirmed, venue plan received. Everything looks good!'
    );
    assert.strictEqual(updatedContext.statusBadge, 'Replied');
  });
});
