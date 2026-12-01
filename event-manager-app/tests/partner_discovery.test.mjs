import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_DISCOVERY_PROVIDERS,
  SEED_DISCOVERY_OPEN_REQUESTS,
  filterDiscoveryProviders,
  toggleSaveProvider,
  formatINR,
} from '../src/lib/discovery.ts';

describe('Partner Discovery Suite (Screen P8)', () => {
  it('validates seed providers matching Screen P8 wireframe specifications', () => {
    // 1. Signal AV Co. Verified · 4.6 · 82 bookings · Audio and visual · Bengaluru · From ₹96,000 per event
    const signal = SEED_DISCOVERY_PROVIDERS.find((p) => p.name === 'Signal AV Co.');
    assert.ok(signal);
    assert.equal(signal.verified, true);
    assert.equal(signal.rating, 4.6);
    assert.equal(signal.bookingsCount, 82);
    assert.equal(signal.city, 'Bengaluru');
    assert.equal(signal.startingPrice, 96000);
    assert.equal(formatINR(signal.startingPrice), '₹96,000');
    assert.equal(signal.isSaved, false);

    // 2. Clearstage Verified · 4.7 · 54 bookings · Audio and visual · Bengaluru · From ₹1,44,000 per event
    const clearstage = SEED_DISCOVERY_PROVIDERS.find((p) => p.name === 'Clearstage');
    assert.ok(clearstage);
    assert.equal(clearstage.verified, true);
    assert.equal(clearstage.rating, 4.7);
    assert.equal(clearstage.bookingsCount, 54);
    assert.equal(clearstage.city, 'Bengaluru');
    assert.equal(clearstage.startingPrice, 144000);
    assert.equal(formatINR(clearstage.startingPrice), '₹1,44,000');
    assert.equal(clearstage.isSaved, false);

    // 3. Pixel and Pulse · 4.3 · 19 bookings · Audio and visual · Mysuru · From ₹72,000 per event · Saved
    const pixel = SEED_DISCOVERY_PROVIDERS.find((p) => p.name === 'Pixel and Pulse');
    assert.ok(pixel);
    assert.equal(pixel.verified, false);
    assert.equal(pixel.rating, 4.3);
    assert.equal(pixel.bookingsCount, 19);
    assert.equal(pixel.city, 'Mysuru');
    assert.equal(pixel.startingPrice, 72000);
    assert.equal(formatINR(pixel.startingPrice), '₹72,000');
    assert.equal(pixel.isSaved, true);
  });

  it('filters providers by date availability using provider calendars (Available Dec 4)', () => {
    const dec4Providers = filterDiscoveryProviders(SEED_DISCOVERY_PROVIDERS, {
      availableDate: '2026-12-04',
    });
    // Wireframe specifies Signal, Clearstage, and Pixel are available on Dec 4
    assert.ok(dec4Providers.length >= 3);
    assert.ok(dec4Providers.some((p) => p.name === 'Signal AV Co.'));
    assert.ok(dec4Providers.some((p) => p.name === 'Clearstage'));
    assert.ok(dec4Providers.some((p) => p.name === 'Pixel and Pulse'));
  });

  it('filters providers by city location (Bengaluru vs Mysuru)', () => {
    const bengaluruOnly = filterDiscoveryProviders(SEED_DISCOVERY_PROVIDERS, {
      city: 'Bengaluru',
    });
    assert.ok(bengaluruOnly.length >= 2);
    assert.ok(bengaluruOnly.every((p) => p.city === 'Bengaluru'));

    const mysuruOnly = filterDiscoveryProviders(SEED_DISCOVERY_PROVIDERS, {
      city: 'Mysuru',
    });
    assert.equal(mysuruOnly.length, 1);
    assert.equal(mysuruOnly[0].name, 'Pixel and Pulse');
  });

  it('filters providers by verified badge toggle (Verified only)', () => {
    const verifiedOnly = filterDiscoveryProviders(SEED_DISCOVERY_PROVIDERS, {
      verifiedOnly: true,
    });
    assert.ok(verifiedOnly.every((p) => p.verified === true));
    assert.ok(!verifiedOnly.some((p) => p.name === 'Pixel and Pulse'));
    assert.ok(verifiedOnly.some((p) => p.name === 'Signal AV Co.'));
    assert.ok(verifiedOnly.some((p) => p.name === 'Clearstage'));
  });

  it('filters by saved partners mode (Saved partners tab)', () => {
    const savedOnly = filterDiscoveryProviders(SEED_DISCOVERY_PROVIDERS, {
      savedOnly: true,
    });
    assert.ok(savedOnly.every((p) => p.isSaved === true));
    assert.ok(savedOnly.some((p) => p.name === 'Pixel and Pulse'));
  });

  it('supports bookmarking and saving trusted partners with toggleSaveProvider', () => {
    const { updatedProviders, isNowSaved } = toggleSaveProvider(
      'prov-signal-av',
      SEED_DISCOVERY_PROVIDERS
    );
    assert.equal(isNowSaved, true);
    const signal = updatedProviders.find((p) => p.id === 'prov-signal-av');
    assert.equal(signal?.isSaved, true);

    // Toggle back to unsave
    const secondToggle = toggleSaveProvider('prov-signal-av', updatedProviders);
    assert.equal(secondToggle.isNowSaved, false);
  });

  it('validates open requests matching discovery requirements', () => {
    assert.equal(SEED_DISCOVERY_OPEN_REQUESTS.length, 2);
    assert.equal(
      SEED_DISCOVERY_OPEN_REQUESTS[0].title,
      'AV setup for an 80-guest client briefing'
    );
    assert.equal(
      SEED_DISCOVERY_OPEN_REQUESTS[0].budgetRange,
      '₹1,20,000 – ₹2,00,000'
    );
  });
});
