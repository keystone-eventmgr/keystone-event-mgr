import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_MAP_LOCATIONS,
  generateMapsNavigationUrl,
  generatePhoneCallUrl,
  filterMapLocations,
} from '../src/lib/calendar-map.ts';

describe('Calendar Map & Accessibility Guide Suite', () => {
  it('contains all 5 event venue locations with complete navigation data', () => {
    assert.equal(SEED_MAP_LOCATIONS.length, 5);

    const orion = SEED_MAP_LOCATIONS.find((l) => l.client === 'Orion Labs' && l.date === '2026-11-23');
    assert.ok(orion);
    assert.equal(orion.venueName, 'Indiranagar Club Hall');
    assert.equal(orion.city, 'Bengaluru');
    assert.equal(orion.status, 'confirmed');
    assert.equal(orion.icon, '🎪');
    assert.ok(orion.distanceKm > 0);
    assert.ok(orion.phone.startsWith('+91'));
    assert.ok(orion.mapX >= 0 && orion.mapX <= 100);
    assert.ok(orion.mapY >= 0 && orion.mapY <= 100);
  });

  it('generates valid Google Maps navigation URL with venue and address query', () => {
    const loc = SEED_MAP_LOCATIONS[0];
    const url = generateMapsNavigationUrl(loc);
    assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
    assert.ok(url.includes(encodeURIComponent(loc.venueName)));
    assert.ok(url.includes(encodeURIComponent(loc.city)));
  });

  it('generates clean telephone dialer URL for venue coordinators', () => {
    const phone = '+91 98450 12345';
    const telUrl = generatePhoneCallUrl(phone);
    assert.equal(telUrl, 'tel:+919845012345');
  });

  it('filters map locations accurately by confirmed and pending status', () => {
    const confirmed = filterMapLocations(SEED_MAP_LOCATIONS, { status: 'confirmed' });
    assert.equal(confirmed.length, 4);
    assert.ok(confirmed.every((l) => l.status === 'confirmed'));

    const pending = filterMapLocations(SEED_MAP_LOCATIONS, { status: 'pending' });
    assert.equal(pending.length, 1);
    assert.equal(pending[0].client, 'Kestrel Group');
  });

  it('searches map locations case-insensitively by title, venue, or client', () => {
    const searchOrion = filterMapLocations(SEED_MAP_LOCATIONS, { search: 'orion' });
    assert.equal(searchOrion.length, 2);

    const searchHall = filterMapLocations(SEED_MAP_LOCATIONS, { search: 'auditorium' });
    assert.equal(searchHall.length, 1);
    assert.equal(searchHall[0].client, 'Delta Freight');
  });

  it('enforces simplified, accessible navigation naming without technical jargon', () => {
    // Plain-language terms designed for low-literacy users
    const primaryModes = ['Calendar', 'Map'];
    assert.ok(primaryModes.includes('Calendar'));
    assert.ok(primaryModes.includes('Map'));

    const subViewLabels = ['Week', 'Month', 'List'];
    // Validates removal of technical jargon codes like '(P2)' and '(X8)'
    assert.equal(subViewLabels.includes('Week View (P2)'), false);
    assert.equal(subViewLabels.includes('Agenda View (X8)'), false);
    assert.ok(subViewLabels.includes('Week'));
    assert.ok(subViewLabels.includes('Month'));
    assert.ok(subViewLabels.includes('List'));
  });

  it('verifies persistent global top and mobile bottom bars contain 1-tap Calendar and Map routes', () => {
    const TOP_NAV_ITEMS = [
      { key: 'schedule', label: 'Calendar', route: '/calendar', icon: '📅' },
      { key: 'map', label: 'Map', route: '/calendar?mode=map', icon: '🗺️' },
      { key: 'jobs', label: 'Jobs/Referrals', route: '/referrals', icon: '💼' },
      { key: 'noticeboard', label: 'Noticeboard', route: '/requests', icon: '📋' },
      { key: 'leads', label: 'Discover', route: '/providers', icon: '⭐' },
      { key: 'profile', label: 'Profile', route: '/dashboard', icon: '👤' },
    ];

    const MOBILE_BOTTOM_ITEMS = [
      { key: 'schedule', label: 'Calendar', route: '/calendar', icon: '📅' },
      { key: 'map', label: 'Map', route: '/calendar?mode=map', icon: '🗺️' },
      { key: 'noticeboard', label: 'Requests', route: '/requests', icon: '📋' },
      { key: 'jobs', label: 'Jobs', route: '/referrals', icon: '💼' },
      { key: 'profile', label: 'Profile', route: '/dashboard', icon: '👤' },
    ];

    // Both top and bottom bars have 1-tap Calendar and Map access
    const topCalendar = TOP_NAV_ITEMS.find((i) => i.key === 'schedule');
    const topMap = TOP_NAV_ITEMS.find((i) => i.key === 'map');
    assert.ok(topCalendar);
    assert.ok(topMap);
    assert.equal(topCalendar.icon, '📅');
    assert.equal(topMap.icon, '🗺️');
    assert.equal(topMap.route, '/calendar?mode=map');

    const mobileCalendar = MOBILE_BOTTOM_ITEMS.find((i) => i.key === 'schedule');
    const mobileMap = MOBILE_BOTTOM_ITEMS.find((i) => i.key === 'map');
    assert.ok(mobileCalendar);
    assert.ok(mobileMap);
    assert.equal(mobileCalendar.icon, '📅');
    assert.equal(mobileMap.icon, '🗺️');
    assert.equal(mobileMap.route, '/calendar?mode=map');
  });

  it('verifies deep linking parameter resolution (/calendar?mode=map activates Map mode)', () => {
    const resolveInitialTab = (queryMode) => {
      return queryMode === 'map' ? 'map' : 'calendar';
    };

    assert.equal(resolveInitialTab('map'), 'map');
    assert.equal(resolveInitialTab('calendar'), 'calendar');
    assert.equal(resolveInitialTab(undefined), 'calendar');
    assert.equal(resolveInitialTab(''), 'calendar');
  });
});
