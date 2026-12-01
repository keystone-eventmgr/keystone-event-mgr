import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  getMobileCalendarDays,
  getDaySchedule,
  confirmMobileSlot,
  proposeTimeMobileSlot,
  SEED_DAY_SCHEDULE_NOV_23,
} from '../src/lib/mobile-calendar.ts';

describe('Mobile Companion Suite: Screen M2 (Calendar Day View)', () => {
  it('loads the horizontal day strip for November 23–28, 2026', () => {
    const days = getMobileCalendarDays();
    assert.strictEqual(days.length, 6);
    assert.strictEqual(days[0].dayOfWeek, 'M');
    assert.strictEqual(days[0].dateNum, 23);
    assert.strictEqual(days[0].isToday, true);
    assert.strictEqual(days[5].dayOfWeek, 'S');
    assert.strictEqual(days[5].dateNum, 28);
  });

  it('validates the November 23 timeline slots matching wireframe Screen M2', () => {
    const schedule = getDaySchedule(23);
    assert.strictEqual(schedule.length, 3);

    // 10:00 Slot: Launch AV (Kestrel · pending)
    const slot10 = schedule.find((s) => s.timeStr === '10:00');
    assert.ok(slot10);
    assert.strictEqual(slot10.title, 'Launch AV');
    assert.strictEqual(slot10.client, 'Kestrel');
    assert.strictEqual(slot10.status, 'pending');
    assert.strictEqual(slot10.primaryActionLabel, 'Confirm');
    assert.strictEqual(slot10.secondaryActionLabel, 'Propose time');

    // 14:00 Slot: Open window
    const slot14 = schedule.find((s) => s.timeStr === '14:00');
    assert.ok(slot14);
    assert.strictEqual(slot14.status, 'open');

    // 16:00 Slot: Site visit (Delta Freight · confirmed)
    const slot16 = schedule.find((s) => s.timeStr === '16:00');
    assert.ok(slot16);
    assert.strictEqual(slot16.title, 'Site visit');
    assert.strictEqual(slot16.client, 'Delta Freight');
    assert.strictEqual(slot16.status, 'confirmed');
    assert.strictEqual(slot16.primaryActionLabel, 'View details');
  });

  it('executes one-tap confirmation for pending slots', () => {
    const initialSchedule = SEED_DAY_SCHEDULE_NOV_23;
    const updated = confirmMobileSlot(initialSchedule, 'slot-10-launch-av');
    const slot10 = updated.find((s) => s.id === 'slot-10-launch-av');
    assert.ok(slot10);
    assert.strictEqual(slot10.status, 'confirmed');
    assert.strictEqual(slot10.primaryActionLabel, 'View details');
    assert.strictEqual(slot10.secondaryActionLabel, undefined);
  });

  it('updates time slot when proposing alternate time', () => {
    const initialSchedule = SEED_DAY_SCHEDULE_NOV_23;
    const updated = proposeTimeMobileSlot(initialSchedule, 'slot-10-launch-av', '11:30 – 14:00');
    const slot10 = updated.find((s) => s.id === 'slot-10-launch-av');
    assert.ok(slot10);
    assert.strictEqual(slot10.timeStr, '11:30');
    assert.strictEqual(slot10.duration, '11:30 – 14:00');
    assert.strictEqual(slot10.status, 'pending');
  });

  it('switches between dates dynamically', () => {
    const nov24 = getDaySchedule(24);
    assert.strictEqual(nov24.length, 1);
    assert.strictEqual(nov24[0].client, 'Orion Labs');

    const nov28 = getDaySchedule(28);
    assert.strictEqual(nov28.length, 0); // No events scheduled
  });
});
