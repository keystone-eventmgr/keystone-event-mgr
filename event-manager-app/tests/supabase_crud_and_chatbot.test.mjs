import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_SUPABASE_URL,
  SUPABASE_URL,
  isSupabaseEnabled,
} from '../src/lib/supabase.ts';
import { dbCrud } from '../src/lib/supabase-crud.ts';
import {
  processChatbotCommand,
  parseDateFromText,
  parseTimeRangeFromText,
  parseAmountFromText,
} from '../src/lib/chatbot-engine.ts';

describe('Supabase Integration, CRUD & Chatbot Command Engine Suite', () => {
  it('configures target Supabase project URL and full schema migration SQL', () => {
    assert.equal(DEFAULT_SUPABASE_URL, 'https://hcuohuhvrmrhhhaarkir.supabase.co');
    assert.equal(SUPABASE_URL, 'https://hcuohuhvrmrhhhaarkir.supabase.co');
    assert.equal(isSupabaseEnabled(), true);

    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/20261201000000_full_app_schema_and_seed.sql'
    );
    assert.equal(fs.existsSync(migrationPath), true);
    const sql = fs.readFileSync(migrationPath, 'utf8');

    const expectedTables = [
      'profiles',
      'availability_slots',
      'bookings',
      'service_requests',
      'service_providers',
      'quotes',
      'conflicts',
      'invoices',
      'message_threads',
      'thread_messages',
      'notifications',
      'map_locations',
      'referrals',
      'admin_team_members',
      'admin_activity_logs',
      'chatbot_history',
    ];
    for (const tbl of expectedTables) {
      assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS public.${tbl}`), `Missing table ${tbl}`);
    }
  });

  it('parses natural dates, time ranges, and INR/USD amounts accurately', () => {
    assert.equal(parseDateFromText('Book on 2026-12-04'), '2026-12-04');
    assert.equal(parseDateFromText('Meeting on Dec 4'), '2026-12-04');
    assert.equal(parseDateFromText('Setup on 18 Nov'), '2026-11-18');
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    assert.equal(parseDateFromText('Book today'), todayIso);

    assert.deepEqual(parseTimeRangeFromText('13:00-17:00'), {
      startTime: '13:00',
      endTime: '17:00',
    });
    assert.deepEqual(parseTimeRangeFromText('2pm to 5pm'), {
      startTime: '14:00',
      endTime: '17:00',
    });

    assert.equal(parseAmountFromText('for ₹152,000'), 152000);
    assert.equal(parseAmountFromText('budget 55000'), 55000);
  });

  it('performs full Booking CRUD lifecycle via Chatbot commands', async () => {
    // CREATE
    const createRes = await processChatbotCommand(
      'Book AV setup for Chatbot Test Client on 2026-12-10 13:00-17:00 for 125000'
    );
    assert.equal(createRes.intent, 'booking.create');
    assert.equal(createRes.status, 'success');
    const createdId = createRes.cards?.[0]?.id;
    assert.ok(createdId);

    // READ
    const readRes = await processChatbotCommand('Show schedule on 2026-12-10');
    assert.equal(readRes.intent, 'booking.read');
    assert.ok(readRes.cards?.some((c) => c.id === createdId));

    // UPDATE (Reschedule & Complete)
    const rescheduleRes = await processChatbotCommand(
      `Reschedule booking ${createdId} to 2026-12-11 15:00-18:00`
    );
    assert.equal(rescheduleRes.intent, 'booking.reschedule');
    assert.equal(rescheduleRes.status, 'success');

    const completeRes = await processChatbotCommand(`Complete booking ${createdId}`);
    assert.equal(completeRes.intent, 'booking.completed');
    assert.equal(completeRes.status, 'success');

    // DELETE (Hard delete)
    const deleteRes = await processChatbotCommand(`Delete booking ${createdId}`);
    assert.equal(deleteRes.intent, 'booking.delete');
    assert.equal(deleteRes.status, 'success');
  });

  it('performs Availability, Service Catalog & Request CRUD via Chatbot', async () => {
    const addAvail = await processChatbotCommand('Add availability 2026-12-12 09:00-17:00');
    assert.equal(addAvail.intent, 'availability.create');
    const slotId = addAvail.cards?.[0]?.id;
    assert.ok(slotId);

    const listAvail = await processChatbotCommand('Show availability on 2026-12-12');
    assert.ok(listAvail.cards?.some((c) => c.id === slotId));

    const remAvail = await processChatbotCommand(`Remove availability ${slotId}`);
    assert.equal(remAvail.status, 'success');

    const catalogRes = await processChatbotCommand('List services');
    assert.equal(catalogRes.intent, 'services.list');
    assert.equal(catalogRes.cards?.length, 8);

    const createReq = await processChatbotCommand(
      'Create work order Catering Services for Orion Labs on 2026-12-14 12:00-15:00 budget 75000'
    );
    assert.equal(createReq.intent, 'request.create');
    const reqId = createReq.cards?.[0]?.id;
    assert.ok(reqId);

    const acceptReq = await processChatbotCommand(`Accept request ${reqId}`);
    assert.equal(acceptReq.intent, 'request.accept');
    assert.equal(acceptReq.status, 'success');

    const delReq = await processChatbotCommand(`Delete request ${reqId}`);
    assert.equal(delReq.intent, 'request.delete');
    assert.equal(delReq.status, 'success');
  });

  it('handles Quotes (with ₹4,00,000 Admin Intercept), Conflicts, Invoices, Messages, Map, Providers & Team CRUD', async () => {
    // High-value quote triggers Admin Approval warning
    const highQuote = await processChatbotCommand('Send quote 420000 for Harbor Legal');
    assert.equal(highQuote.intent, 'quotes.create');
    assert.equal(highQuote.status, 'warning');

    // Compare quotes
    const compare = await processChatbotCommand('Compare quotes');
    assert.equal(compare.intent, 'quotes.compare');
    assert.ok((compare.cards?.length || 0) >= 3);

    // Conflicts read + resolve
    const conflicts = await processChatbotCommand('Show conflicts');
    assert.equal(conflicts.intent, 'conflicts.read');
    const resolve = await processChatbotCommand('Resolve conflict conf-dec15 move internal');
    assert.equal(resolve.intent, 'conflicts.resolve');
    assert.equal(resolve.status, 'success');

    // Invoices CRUD
    const invCreate = await processChatbotCommand(
      'Create invoice for Zenith Corp amount 90000 event Audio Stage due Dec 22'
    );
    assert.equal(invCreate.intent, 'invoice.create');
    const invId = invCreate.cards?.[0]?.id;
    assert.ok(invId);

    const invPaid = await processChatbotCommand(`Mark invoice ${invId} paid`);
    assert.equal(invPaid.intent, 'invoice.update_paid');
    assert.equal(invPaid.status, 'success');

    const invDelete = await processChatbotCommand(`Delete invoice ${invId}`);
    assert.equal(invDelete.intent, 'invoice.delete');
    assert.equal(invDelete.status, 'success');

    // Messaging CRUD
    const msgSend = await processChatbotCommand('Message Harbor Legal: Test confirmation via chatbot');
    assert.equal(msgSend.intent, 'messages.send');
    assert.equal(msgSend.status, 'success');

    // Map Locations CRUD
    const addVenue = await processChatbotCommand(
      'Add venue Grand Convention Hall in Bengaluru for Delta Freight on 2026-12-18'
    );
    assert.equal(addVenue.intent, 'map.create');
    const locId = addVenue.cards?.[0]?.id;
    assert.ok(locId);
    const delVenue = await processChatbotCommand(`Delete venue ${locId}`);
    assert.equal(delVenue.intent, 'map.delete');

    // Admin Team CRUD & Account Switching
    const invite = await processChatbotCommand('Invite team priya.test@northwind.in as Manager');
    assert.equal(invite.intent, 'admin.team_invite');
    const roleUpdate = await processChatbotCommand('Change role of priya.test to Finance');
    assert.equal(roleUpdate.intent, 'admin.team_update');
    const removeMember = await processChatbotCommand('Remove team member priya.test');
    assert.equal(removeMember.intent, 'admin.team_delete');

    // Account Switch
    const switchRes = await processChatbotCommand('Switch to admin');
    assert.equal(switchRes.intent, 'account.switch');
    assert.equal(switchRes.activeUserEmail, 'admin@event.local');

    // Switch back to user-001
    await processChatbotCommand('Switch to partner');

    // Verify Chatbot history tracked commands
    const history = await dbCrud.listChatHistory('user-001');
    assert.ok(history.length > 0);
  });
});
