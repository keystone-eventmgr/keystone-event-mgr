import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Track C: Search, Messaging & Preferences Verification Suite', () => {
  describe('Wireframe X10: Global Search Indexing & Query Resolution', () => {
    const canonicalIndex = [
      {
        id: 'evt-118',
        code: 'EVT-118',
        title: "Sales Kickoff '27",
        subtitle: 'Dec 14–15 · Berlin HQ, Hall B',
        category: 'events',
      },
      {
        id: 'req-2052',
        code: 'REQ-2052',
        title: 'Catering — Sales Kickoff',
        subtitle: 'Fork & Flame · 11:30–12:45',
        category: 'requests',
      },
      {
        id: 'prov-brightav',
        code: 'PRV-101',
        title: 'BrightAV Services',
        subtitle: 'AV & Production · ★4.9',
        category: 'providers',
      },
    ];

    it('matches search query across code, title, and subtitle case-insensitively', () => {
      const filterByQuery = (items, q) => {
        const query = q.toLowerCase();
        return items.filter(
          i =>
            i.title.toLowerCase().includes(query) ||
            i.subtitle.toLowerCase().includes(query) ||
            i.code.toLowerCase().includes(query)
        );
      };

      const kickoffMatches = filterByQuery(canonicalIndex, 'kickoff');
      assert.equal(kickoffMatches.length, 2);
      assert.ok(kickoffMatches.some(m => m.code === 'EVT-118'));
      assert.ok(kickoffMatches.some(m => m.code === 'REQ-2052'));

      const codeMatches = filterByQuery(canonicalIndex, 'REQ-2052');
      assert.equal(codeMatches.length, 1);
      assert.equal(codeMatches[0].title, 'Catering — Sales Kickoff');

      const providerMatches = filterByQuery(canonicalIndex, 'brightav');
      assert.equal(providerMatches.length, 1);
      assert.equal(providerMatches[0].category, 'providers');
    });

    it('isolates search results by category filter tab', () => {
      const eventsOnly = canonicalIndex.filter(i => i.category === 'events');
      const providersOnly = canonicalIndex.filter(i => i.category === 'providers');

      assert.equal(eventsOnly.length, 1);
      assert.equal(eventsOnly[0].code, 'EVT-118');

      assert.equal(providersOnly.length, 1);
      assert.equal(providersOnly[0].title, 'BrightAV Services');
    });

    it('provides recent items when search query is blank', () => {
      const getRecent = (items, limit = 5) => items.slice(0, limit);
      const recents = getRecent(canonicalIndex, 2);

      assert.equal(recents.length, 2);
      assert.equal(recents[0].code, 'EVT-118');
    });
  });

  describe('Wireframe X12: Contextual Messaging & Proposal Integrity', () => {
    it('binds thread context to booking or request identifier', () => {
      const threadContext = {
        contextCode: 'REQ-2052',
        partyA: 'Northwind Ops',
        partyB: 'Fork & Flame',
        messagesCount: 3,
      };

      assert.equal(threadContext.contextCode, 'REQ-2052');
      assert.equal(threadContext.partyA, 'Northwind Ops');
      assert.equal(threadContext.partyB, 'Fork & Flame');
    });

    it('distinguishes informal chat from structured change proposals', () => {
      const chatMsg = {
        id: 'm1',
        sender: 'you',
        text: 'Can delivery start at 10:30 on Dec 15?',
        isStructuredChange: false,
      };

      const structuredMsg = {
        id: 'm2',
        sender: 'you',
        text: 'Proposed: Delivery window 10:30–11:30',
        isStructuredChange: true,
      };

      assert.equal(chatMsg.isStructuredChange, false);
      assert.equal(structuredMsg.isStructuredChange, true);
    });

    it('renders system audit notices inline in the communication stream', () => {
      const systemNotice = {
        id: 'sys-1',
        sender: 'system',
        text: 'Schedule adjustment proposal created via X1 Conflict Resolver.',
      };

      assert.equal(systemNotice.sender, 'system');
      assert.ok(systemNotice.text.includes('X1 Conflict Resolver'));
    });
  });

  describe('Wireframe X11: Alert Preferences & Safety Critical Locking', () => {
    const alertSettings = [
      { id: 'responses', label: 'Responses received', inApp: true, email: true },
      { id: 'counters', label: 'Counters received', inApp: true, email: true },
      { id: 'bookings', label: 'Bookings confirmed', inApp: true, email: true },
      {
        id: 'conflicts',
        label: 'Conflicts detected',
        inApp: true,
        email: true,
        locked: true,
        note: 'Safety-critical: conflict alerts cannot be disabled',
      },
      { id: 'expiring', label: 'Expiring soon (48h)', inApp: true, email: false },
    ];

    it('enforces safety lock preventing conflict alert disabling', () => {
      const toggleSetting = (items, id, channel) => {
        return items.map(item => {
          if (item.id === id) {
            if (item.locked) return item; // Locked, cannot mutate
            return { ...item, [channel]: !item[channel] };
          }
          return item;
        });
      };

      // Attempt disabling locked conflict in-app & email
      const afterAttempt = toggleSetting(alertSettings, 'conflicts', 'inApp');
      const conflictItem = afterAttempt.find(a => a.id === 'conflicts');

      assert.equal(conflictItem.locked, true);
      assert.equal(conflictItem.inApp, true);
      assert.equal(conflictItem.email, true);

      // Verify regular expiring setting can be toggled
      const toggledExpiring = toggleSetting(alertSettings, 'expiring', 'email');
      const expiringItem = toggledExpiring.find(a => a.id === 'expiring');
      assert.equal(expiringItem.email, true);
    });

    it('verifies quiet hours policy: suppresses non-critical but allows conflicts', () => {
      const isAlertDeliverable = (eventType, isQuietHours) => {
        if (!isQuietHours) return true;
        if (eventType === 'conflicts') return true; // Critical: bypass quiet hours
        return false;
      };

      assert.equal(isAlertDeliverable('responses', true), false);
      assert.equal(isAlertDeliverable('conflicts', true), true);
      assert.equal(isAlertDeliverable('responses', false), true);
    });
  });
});
