import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  timeToMinutes,
  minutesToTime,
  calculateOverlap,
  conflictsApi,
} from '../src/lib/conflicts.ts';

describe('Track A: Scheduling & Conflict Power Verification Suite', () => {
  beforeEach(() => {
    conflictsApi.resetForTests();
  });

  describe('Time & Overlap Calculations', () => {
    it('correctly converts hh:mm to total minutes and back', () => {
      assert.equal(timeToMinutes('00:00'), 0);
      assert.equal(timeToMinutes('09:30'), 570);
      assert.equal(timeToMinutes('12:00'), 720);
      assert.equal(timeToMinutes('12:45'), 765);
      assert.equal(timeToMinutes('23:59'), 1439);

      assert.equal(minutesToTime(0), '00:00');
      assert.equal(minutesToTime(570), '09:30');
      assert.equal(minutesToTime(765), '12:45');
    });

    it('identifies exact overlap between 12:00–13:00 and 11:30–12:45 (Wireframe X1 45 min)', () => {
      const result = calculateOverlap('12:00', '13:00', '11:30', '12:45');
      assert.equal(result.hasOverlap, true);
      assert.equal(result.overlapMinutes, 45);
      assert.equal(result.overlapStart, '12:00');
      assert.equal(result.overlapEnd, '12:45');
    });

    it('returns no overlap for contiguous or disjoint periods', () => {
      const contiguous = calculateOverlap('10:00', '11:00', '11:00', '12:00');
      assert.equal(contiguous.hasOverlap, false);
      assert.equal(contiguous.overlapMinutes, 0);

      const disjoint = calculateOverlap('09:00', '10:00', '14:00', '15:00');
      assert.equal(disjoint.hasOverlap, false);
      assert.equal(disjoint.overlapMinutes, 0);
    });

    it('handles nested period overlap correctly', () => {
      const nested = calculateOverlap('09:00', '17:00', '11:00', '13:00');
      assert.equal(nested.hasOverlap, true);
      assert.equal(nested.overlapMinutes, 120);
      assert.equal(nested.overlapStart, '11:00');
      assert.equal(nested.overlapEnd, '13:00');
    });
  });

  describe('Wireframe X1 Conflict Seed & Resolution Engine', () => {
    it('loads initial seed conflicts for Dec 15 and Nov 18', async () => {
      const conflicts = await conflictsApi.getConflicts();
      assert.equal(conflicts.length >= 2, true);

      const dec15 = conflicts.find(c => c.dateString === '2026-12-15');
      assert.ok(dec15);
      assert.equal(dec15.itemA.title, 'Rehearsal — Keynote');
      assert.equal(dec15.itemB.title, 'Catering delivery');
      assert.equal(dec15.overlapMinutes, 45);
      assert.equal(dec15.resolved, false);
    });

    it('resolves a conflict via move_internal choice', async () => {
      const resolved = await conflictsApi.resolveConflict('conf-dec15', 'move_internal');
      assert.equal(resolved.resolved, true);
      assert.equal(resolved.resolutionChoice, 'move_internal');
      assert.ok(resolved.resolvedAt instanceof Date);

      const unresolved = await conflictsApi.getUnresolvedConflicts();
      assert.equal(unresolved.some(c => c.id === 'conf-dec15'), false);
    });

    it('resolves a conflict via ask_proposal choice with proposed custom time', async () => {
      const resolved = await conflictsApi.resolveConflict('conf-dec15', 'ask_proposal', {
        startTime: '10:30',
        endTime: '11:30',
      });
      assert.equal(resolved.resolved, true);
      assert.equal(resolved.resolutionChoice, 'ask_proposal');
      assert.deepEqual(resolved.proposedTime, { startTime: '10:30', endTime: '11:30' });
    });

    it('resolves a conflict via keep_both choice retaining flag (!)', async () => {
      const resolved = await conflictsApi.resolveConflict('conf-nov18', 'keep_both');
      assert.equal(resolved.resolved, true);
      assert.equal(resolved.resolutionChoice, 'keep_both');
    });
  });

  describe('Dynamic Conflict Detection across Bookings and Requests', () => {
    it('detects runtime clash when confirmed booking overlaps service request time', () => {
      const bookings = [
        {
          id: 'b-test-1',
          providerId: 'user-001',
          partnerId: 'Grand Ballroom Tech Prep',
          date: new Date('2026-11-20T00:00:00'),
          startTime: '14:00',
          endTime: '16:00',
          status: 'confirmed',
          totalAmount: 400,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const requests = [
        {
          id: 'req-test-1',
          providerId: 'user-001',
          requesterId: 'Downtown Arts',
          serviceName: 'Decorations & Styling',
          date: new Date('2026-11-20T00:00:00'),
          startTime: '15:00',
          endTime: '17:00',
          estimatedAmount: 500,
          status: 'open',
          message: 'Stage decor',
          createdAt: new Date(),
        },
      ];

      const detected = conflictsApi.detectDynamicConflicts(bookings, requests);
      assert.equal(detected.length, 1);
      assert.equal(detected[0].overlapMinutes, 60);
      assert.equal(detected[0].overlapStart, '15:00');
      assert.equal(detected[0].overlapEnd, '16:00');
    });

    it('ignores cancelled bookings or rejected requests in conflict detection', () => {
      const bookings = [
        {
          id: 'b-cancelled',
          providerId: 'user-001',
          partnerId: 'Cancelled Rehearsal',
          date: new Date('2026-11-20T00:00:00'),
          startTime: '14:00',
          endTime: '16:00',
          status: 'cancelled',
          totalAmount: 400,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const requests = [
        {
          id: 'req-rejected',
          providerId: 'user-001',
          requesterId: 'Downtown Arts',
          serviceName: 'Decorations & Styling',
          date: new Date('2026-11-20T00:00:00'),
          startTime: '15:00',
          endTime: '17:00',
          estimatedAmount: 500,
          status: 'rejected',
          message: 'Stage decor',
          createdAt: new Date(),
        },
      ];

      const detected = conflictsApi.detectDynamicConflicts(bookings, requests);
      assert.equal(detected.length, 0);
    });
  });
});
