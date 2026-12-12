/**
 * End-to-End (E2E) Verification Suite matching Keystone Event Manager E2E Test Report (TC-01 to TC-16 & I-01 to I-04)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getAuth } from '../src/lib/auth.ts';
import { dbCrud } from '../src/lib/supabase-crud.ts';
import { getLiveDashboardData, getLiveNextUpDestination } from '../src/lib/partner-dashboard.ts';
import { getSystemToday } from '../src/lib/calendar-views.ts';
import { processChatbotCommand } from '../src/lib/chatbot-engine.ts';

const SRC_DIR = path.resolve(import.meta.dirname, '../src');
const DIST_DIR = path.resolve(import.meta.dirname, '../dist');

describe('Keystone Event Manager E2E Report Verification Suite (TC-01 – TC-16)', () => {
  it('I-01 & TC-16: Admin console enforces admin-only auth and /admin/login exists in src & dist', async () => {
    const adminLayoutSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(admin)/_layout.tsx'), 'utf8');
    const adminLoginSrc = fs.readFileSync(path.join(SRC_DIR, 'app/admin/login.tsx'), 'utf8');

    assert.match(adminLayoutSrc, /getCurrentAdminUser/);
    assert.match(adminLayoutSrc, /admin\/login/);
    assert.match(adminLayoutSrc, /adminUser\.role !== 'admin'/);
    assert.match(adminLoginSrc, /loginAdmin/);

    // Partner credentials must be rejected by Admin login
    await getAuth.logoutAdmin();
    assert.equal(getAuth.getCurrentAdminUser(), null);
    const partnerDenied = await getAuth.loginAdmin('partner@event.local', 'password');
    assert.equal(partnerDenied, false);
    assert.equal(getAuth.getCurrentAdminUser(), null);

    // Valid admin credentials succeed
    const adminAllowed = await getAuth.loginAdmin('admin@event.local', 'password');
    assert.equal(adminAllowed, true);
    assert.equal(getAuth.getCurrentAdminUser()?.role, 'admin');
    await getAuth.logoutAdmin();

    // Clean-URL route HTML exists for /admin/login
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'admin/login.html')), 'dist/admin/login.html must exist');
  });

  it('I-02 & TC-02/TC-05: Calendar initializes synchronously from local snapshot (no 0-record initial flash)', () => {
    const calSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/calendar.tsx'), 'utf8');
    assert.match(calSrc, /dbCrud\.getLocalCalendarSnapshot/);

    const snapshot = dbCrud.getLocalCalendarSnapshot('user-001');
    assert.ok(snapshot.bookings.length > 0, 'Initial bookings snapshot must be non-empty');
    assert.ok(snapshot.requests.length > 0, 'Initial requests snapshot must be non-empty');
    assert.ok(snapshot.availability.length > 0, 'Initial availability snapshot must be non-empty');
    assert.ok(snapshot.conflicts.length > 0, 'Initial conflicts snapshot must be non-empty');
  });

  it('I-03 & TC-13: Partner Dashboard uses live global system date consistent with Calendar', () => {
    const today = getSystemToday();
    const expectedHeader = today.toLocaleDateString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });

    const dashData = getLiveDashboardData('provide', today);
    assert.equal(dashData.currentDateText, expectedHeader);

    const nextStop = getLiveNextUpDestination(today);
    assert.ok(!nextStop.timeWindow.includes('Nov 23'), 'Next stop must not show stale Nov 23 date');
  });

  it('I-04 & TC-10: Referral share action uses Web Share / Clipboard API with usable URL & completion feedback', () => {
    const refSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/referrals.tsx'), 'utf8');
    assert.match(refSrc, /navigator\.share/);
    assert.match(refSrc, /navigator\.clipboard\?\.writeText/);
    assert.match(refSrc, /Copied referral link/);
    assert.match(refSrc, /\/refer\/\$\{userId\}/);
  });

  it('TC-01 & TC-08: Root landing renders branded loading card and Chatbot health check has timeout fallback', async () => {
    const indexSrc = fs.readFileSync(path.join(SRC_DIR, 'app/index.tsx'), 'utf8');
    const chatbotSrc = fs.readFileSync(path.join(SRC_DIR, 'app/(auth)/chatbot.tsx'), 'utf8');

    assert.match(indexSrc, /Loading your Calendar/);
    assert.match(chatbotSrc, /Promise\.race/);

    const botRes = await processChatbotCommand('Show schedule');
    assert.ok(botRes.replyText.length > 0);
  });
});
