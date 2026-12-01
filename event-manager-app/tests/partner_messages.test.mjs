import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_MESSAGE_THREADS,
  filterThreads,
  sendMessageToThread,
  markThreadAsRead,
  getTotalUnreadCount,
} from '../src/lib/messages.ts';

describe('Partner Messaging Center Suite (Screen P6)', () => {
  it('validates seed threads matching Screen P6 wireframe specifications', () => {
    assert.equal(SEED_MESSAGE_THREADS.length, 4);

    // Harbor Legal thread
    const harbor = SEED_MESSAGE_THREADS.find((t) => t.contactName === 'Harbor Legal');
    assert.ok(harbor);
    assert.equal(harbor.unreadCount, 2);
    assert.equal(harbor.contextTitle, 'Client briefing AV setup');
    assert.equal(
      harbor.contextLinkText,
      'Linked to: Client briefing AV setup · Dec 4'
    );
    assert.equal(harbor.category, 'Events');

    // Wireframe messages in Harbor Legal thread
    assert.equal(harbor.messages.length, 4);
    assert.equal(
      harbor.messages[0].text,
      'Hi, can you confirm power requirements for the two mics and projector?'
    );
    assert.equal(
      harbor.messages[1].text,
      'Yes. We bring our own power strips. One standard socket near the stage is enough.'
    );
    assert.equal(harbor.messages[2].text, 'Great. Sharing the venue plan now.');
    assert.equal(harbor.messages[3].text, 'Venue plan.pdf attached');
    assert.equal(harbor.messages[3].attachment?.name, 'Venue plan.pdf');

    // Other threads from wireframe
    assert.ok(SEED_MESSAGE_THREADS.some((t) => t.contactName === 'Kestrel Group'));
    assert.ok(SEED_MESSAGE_THREADS.some((t) => t.contactName === 'Orion Labs'));
    assert.ok(SEED_MESSAGE_THREADS.some((t) => t.contactName === 'Delta Freight'));
  });

  it('filters threads by category tabs (All, Events, Requests, Unread)', () => {
    const allThreads = filterThreads(SEED_MESSAGE_THREADS, 'All');
    assert.equal(allThreads.length, 4);

    const eventThreads = filterThreads(SEED_MESSAGE_THREADS, 'Events');
    assert.equal(eventThreads.length, 2);
    assert.ok(eventThreads.every((t) => t.category === 'Events'));

    const requestThreads = filterThreads(SEED_MESSAGE_THREADS, 'Requests');
    assert.equal(requestThreads.length, 2);
    assert.ok(requestThreads.every((t) => t.category === 'Requests'));

    const unreadThreads = filterThreads(SEED_MESSAGE_THREADS, 'Unread');
    assert.equal(unreadThreads.length, 1);
    assert.equal(unreadThreads[0].contactName, 'Harbor Legal');
  });

  it('searches threads by keyword across contact name, title, and message content', () => {
    const searchByName = filterThreads(SEED_MESSAGE_THREADS, 'All', 'Kestrel');
    assert.equal(searchByName.length, 1);
    assert.equal(searchByName[0].contactName, 'Kestrel Group');

    const searchByContent = filterThreads(SEED_MESSAGE_THREADS, 'All', 'power strips');
    assert.equal(searchByContent.length, 1);
    assert.equal(searchByContent[0].contactName, 'Harbor Legal');

    const searchByTitle = filterThreads(SEED_MESSAGE_THREADS, 'All', 'Invoice #1042');
    assert.equal(searchByTitle.length, 1);
    assert.equal(searchByTitle[0].contactName, 'Delta Freight');
  });

  it('sends new messages and updates the thread conversation', () => {
    const { updatedThreads, sentMessage } = sendMessageToThread(
      SEED_MESSAGE_THREADS,
      'th-harbor-legal',
      'Understood. Our crew will arrive at 11:30 for early cabling.'
    );

    const harbor = updatedThreads.find((t) => t.id === 'th-harbor-legal');
    assert.equal(harbor?.messages.length, 5);
    assert.equal(sentMessage.text, 'Understood. Our crew will arrive at 11:30 for early cabling.');
    assert.equal(sentMessage.isYou, true);
  });

  it('marks thread as read and recalculates total unread count', () => {
    assert.equal(getTotalUnreadCount(SEED_MESSAGE_THREADS), 2);

    const readThreads = markThreadAsRead(SEED_MESSAGE_THREADS, 'th-harbor-legal');
    const harbor = readThreads.find((t) => t.id === 'th-harbor-legal');
    assert.equal(harbor?.unreadCount, 0);
    assert.equal(getTotalUnreadCount(readThreads), 0);
  });
});
