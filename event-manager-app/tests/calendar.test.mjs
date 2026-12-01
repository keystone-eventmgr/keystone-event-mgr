import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calendarApi } from '../src/lib/calendar.ts';

describe('Calendar Availability & Booking API', () => {
  const testUserId = 'test-provider-101';
  const testDate = new Date('2026-12-01');

  it('retrieves availability slots for existing partner', async () => {
    const slots = await calendarApi.getAvailability('user-001');
    assert.equal(Array.isArray(slots), true);
    assert.ok(slots.length >= 3);
    assert.equal(slots[0].startTime, '09:00');
  });

  it('returns empty availability array for partner without slots', async () => {
    const slots = await calendarApi.getAvailability('user-003');
    assert.deepEqual(slots, []);
  });

  it('allows setting custom availability slots', async () => {
    const newSlots = [
      { date: testDate, startTime: '13:00', endTime: '15:00' },
      { date: testDate, startTime: '16:00', endTime: '18:00' },
    ];

    await calendarApi.setAvailability(testUserId, newSlots);
    const retrieved = await calendarApi.getAvailability(testUserId);
    assert.equal(retrieved.length, 2);
    assert.equal(retrieved[0].startTime, '13:00');
  });

  it('validates slot availability when no conflicts exist', async () => {
    const available = await calendarApi.checkSlotAvailable({
      date: new Date('2026-12-05'),
      startTime: '10:00',
      endTime: '12:00',
    });
    assert.equal(available, true);
  });

  it('creates a new booking and checks conflict detection', async () => {
    const bookingDate = new Date('2026-12-10');
    const newBooking = await calendarApi.createBooking({
      providerId: testUserId,
      partnerId: 'partner-user-99',
      date: bookingDate,
      startTime: '10:00',
      endTime: '12:00',
      totalAmount: 250,
    });

    assert.equal(newBooking.status, 'pending');
    assert.equal(newBooking.providerId, testUserId);
    assert.equal(newBooking.totalAmount, 250);
    assert.ok(newBooking.id);

    // Attempting to book an overlapping slot on the same date should be rejected
    await assert.rejects(
      async () => {
        await calendarApi.createBooking({
          providerId: testUserId,
          partnerId: 'another-partner',
          date: bookingDate,
          startTime: '11:00',
          endTime: '13:00',
          totalAmount: 200,
        });
      },
      { message: 'Slot not available' }
    );
  });

  it('cancels an active booking successfully', async () => {
    const cancelled = await calendarApi.cancelBooking('b-init-1');
    assert.equal(cancelled, true);

    const bookings = await calendarApi.getBookings('user-001');
    const b1 = bookings.find(b => b.id === 'b-init-1');
    assert.equal(b1?.status, 'cancelled');
  });

  it('adds and removes individual availability slots dynamically', async () => {
    const slot = {
      date: new Date('2026-12-15'),
      startTime: '14:00',
      endTime: '15:00',
    };

    await calendarApi.addAvailabilitySlot(testUserId, slot);
    let slots = await calendarApi.getAvailability(testUserId);
    assert.ok(slots.some(s => s.startTime === '14:00'));

    await calendarApi.removeAvailabilitySlot(testUserId, slot);
    slots = await calendarApi.getAvailability(testUserId);
    assert.ok(!slots.some(s => s.startTime === '14:00'));
  });
});
