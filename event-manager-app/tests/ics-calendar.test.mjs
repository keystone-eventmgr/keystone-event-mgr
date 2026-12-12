import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingIcs,
  buildCalendarFeedIcs,
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  getBookingUid,
  zonedTimeToUtcDate,
  formatIcsUtc,
} from '../src/lib/ics.ts';
import { dbCrud } from '../src/lib/supabase-crud.ts';

describe('Phase 1: .ics Generation, Time Zones, SEQUENCE & Cancellations', () => {
  const sampleBooking = {
    id: 'bk-ics-1',
    providerId: 'user-001',
    partnerId: 'Orion Labs Keynote AV',
    title: 'Orion Labs Keynote AV',
    location: 'Indiranagar Club Hall, Bengaluru',
    date: new Date(2026, 11, 20), // Dec 20, 2026
    startTime: '14:30',
    endTime: '17:00',
    timeZone: 'Asia/Kolkata',
    status: 'confirmed',
    totalAmount: 1500,
    icsUid: 'booking-bk-ics-1@keystoneeventmgr.app',
    sequence: 0,
    organizerName: 'Northwind Events',
    organizerEmail: 'ops@northwind.local',
    checklist: ['Bring XLR cables', 'Verify 3-phase power'],
    createdAt: new Date('2026-12-12T10:00:00Z'),
    updatedAt: new Date('2026-12-12T10:00:00Z'),
  };

  it('converts Asia/Kolkata (+05:30) and America/New_York (-05:00) local times accurately to UTC', () => {
    // 14:30 IST = 09:00 UTC
    const istUtc = zonedTimeToUtcDate(new Date(2026, 11, 20), '14:30', 'Asia/Kolkata');
    assert.equal(formatIcsUtc(istUtc), '20261220T090000Z');

    // 14:30 EST (Dec 20 is standard time, -05:00) = 19:30 UTC
    const nyUtc = zonedTimeToUtcDate(new Date(2026, 11, 20), '14:30', 'America/New_York');
    assert.equal(formatIcsUtc(nyUtc), '20261220T193000Z');
  });

  it('generates valid RFC 5545 .ics with stable UID, SEQUENCE, LOCATION, deep link, and VALARM', () => {
    const ics = buildBookingIcs(sampleBooking);
    const unfolded = ics.replace(/\r\n /g, '');

    assert.match(unfolded, /BEGIN:VCALENDAR/);
    assert.match(unfolded, /METHOD:PUBLISH/);
    assert.match(unfolded, /UID:booking-bk-ics-1@keystoneeventmgr\.app/);
    assert.match(unfolded, /DTSTART:20261220T090000Z/);
    assert.match(unfolded, /DTEND:20261220T113000Z/);
    assert.match(unfolded, /SEQUENCE:0/);
    assert.match(unfolded, /STATUS:CONFIRMED/);
    assert.match(unfolded, /LOCATION:Indiranagar Club Hall\\, Bengaluru/);
    assert.match(unfolded, /URL:https:\/\/keystoneeventmgr-po52\.vercel\.app\/calendar\?bookingId=bk-ics-1/);
    assert.match(unfolded, /ORGANIZER;CN=Northwind Events:mailto:ops@northwind\.local/);
    assert.match(unfolded, /BEGIN:VALARM/);
    assert.match(unfolded, /TRIGGER:-P1D/);
    assert.match(unfolded, /TRIGGER:-PT30M/);
  });

  it('produces STATUS:CANCELLED with METHOD:CANCEL and the same UID when cancelled', () => {
    const cancelled = { ...sampleBooking, status: 'cancelled', sequence: 2 };
    const ics = buildBookingIcs(cancelled);
    const unfolded = ics.replace(/\r\n /g, '');

    assert.match(unfolded, /METHOD:CANCEL/);
    assert.match(unfolded, /STATUS:CANCELLED/);
    assert.match(unfolded, /SEQUENCE:2/);
    assert.match(unfolded, new RegExp(`UID:${getBookingUid(sampleBooking)}`));
    assert.doesNotMatch(unfolded, /BEGIN:VALARM/);
  });

  it('increments SEQUENCE on CRUD edit and cancellation while preserving UID', async () => {
    const created = await dbCrud.createBooking({
      providerId: 'user-001',
      partnerId: 'ICS Sequence Test',
      date: new Date(2026, 11, 28),
      startTime: '10:00',
      endTime: '12:00',
      totalAmount: 500,
    });
    assert.equal(created.sequence, 0);
    const uid = created.icsUid;
    assert.ok(uid && uid.includes(created.id));

    const edited = await dbCrud.updateBooking(created.id, { startTime: '11:00', endTime: '13:00' });
    assert.equal(edited?.sequence, 1);
    assert.equal(edited?.icsUid, uid);

    const cancelledOk = await dbCrud.deleteBooking(created.id, false);
    assert.equal(cancelledOk, true);
    const all = await dbCrud.listBookings('user-001');
    const afterCancel = all.find((b) => b.id === created.id);
    assert.equal(afterCancel?.status, 'cancelled');
    assert.equal(afterCancel?.sequence, 2);
    assert.equal(afterCancel?.icsUid, uid);

    // Cleanup
    await dbCrud.deleteBooking(created.id, true);
  });

  it('builds Google and Outlook calendar URLs and private feed omitting private notes', () => {
    const googleUrl = buildGoogleCalendarUrl(sampleBooking);
    assert.match(googleUrl, /calendar\.google\.com\/calendar\/render/);
    assert.match(googleUrl, /dates=20261220T090000Z%2F20261220T113000Z/);
    assert.match(googleUrl, /ctz=Asia%2FKolkata/);

    const outlookUrl = buildOutlookCalendarUrl(sampleBooking);
    assert.match(outlookUrl, /outlook\.live\.com\/calendar/);
    assert.match(outlookUrl, /startdt=2026-12-20T09%3A00%3A00\.000Z/);

    const feedIcs = buildCalendarFeedIcs([sampleBooking], 'Northwind Feed');
    const unfolded = feedIcs.replace(/\r\n /g, '');
    assert.doesNotMatch(unfolded, /Bring XLR cables/);
  });
});
