/**
 * Screen P9 (Services and Availability & Catalog Editor) Verification Suite
 * Verifies service catalog prefill, booking modes, weekly 7-day schedule, and date blocking.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PARTNER_CATALOG,
  INITIAL_WEEKLY_AVAILABILITY,
  isPartnerAvailableOnDate,
  updateCatalogService,
  addCatalogService,
} from '../src/lib/partner-services.ts';

describe('Partner Web: Services and Availability Suite (Screen P9)', () => {
  it('contains the 3 catalog services specified in Screen P9', () => {
    assert.equal(INITIAL_PARTNER_CATALOG.length, 3);

    const [av, desk, catering] = INITIAL_PARTNER_CATALOG;

    // Service 1
    assert.equal(av.name, 'AV setup and technician');
    assert.ok(av.pricing.includes('96,000'));
    assert.equal(av.typicalDuration, '3 to 6 hours');
    assert.equal(av.status, 'Listed');
    assert.equal(av.bookingMode, 'Quote first');
    assert.equal(av.leadTime, 'At least 3 days');

    // Service 2
    assert.equal(desk.name, 'Conference registration desk');
    assert.ok(desk.pricing.includes('48,000'));
    assert.equal(desk.status, 'Listed');
    assert.equal(desk.bookingMode, 'Instant book');

    // Service 3
    assert.equal(catering.name, 'Catering coordination');
    assert.equal(catering.pricing, 'Custom quote');
    assert.equal(catering.status, 'Draft');
    assert.equal(catering.bookingMode, 'Quote first');
  });

  it('validates the default weekly 7-day availability schedule from Screen P9', () => {
    assert.equal(INITIAL_WEEKLY_AVAILABILITY.length, 7);

    // Mon–Fri: Open 09:00–18:00
    const weekdays = INITIAL_WEEKLY_AVAILABILITY.filter((d) => d.day !== 'Sat' && d.day !== 'Sun');
    assert.equal(weekdays.length, 5);
    for (const d of weekdays) {
      assert.equal(d.enabled, true);
      assert.equal(d.openTime, '09:00');
      assert.equal(d.closeTime, '18:00');
    }

    // Sat–Sun: Closed
    const weekends = INITIAL_WEEKLY_AVAILABILITY.filter((d) => d.day === 'Sat' || d.day === 'Sun');
    assert.equal(weekends.length, 2);
    for (const d of weekends) {
      assert.equal(d.enabled, false);
      assert.equal(d.openTime, 'Closed');
    }
  });

  it('correctly evaluates date availability factoring in weekly hours and blocked dates', () => {
    // Wednesday Nov 18, 2026 is a standard open weekday
    const openWed = new Date('2026-11-18T10:00:00Z');
    const resOpen = isPartnerAvailableOnDate(openWed);
    assert.equal(resOpen.available, true);

    // Sunday Nov 22, 2026 is weekend (Closed)
    const sunday = new Date('2026-11-22T10:00:00Z');
    const resSun = isPartnerAvailableOnDate(sunday);
    assert.equal(resSun.available, false);
    assert.ok(resSun.reason?.includes('closed'));

    // Wednesday Nov 25, 2026 is blocked for offsite training
    const blockedWed = new Date('2026-11-25T10:00:00Z');
    const resBlocked = isPartnerAvailableOnDate(blockedWed);
    assert.equal(resBlocked.available, false);
    assert.ok(resBlocked.reason?.includes('Blocked: Team offsite'));
  });

  it('allows updating an existing catalog service and adding a new service', () => {
    // Update service
    const target = { ...INITIAL_PARTNER_CATALOG[0], pricing: 'Starting at ₹1,10,000 per event' };
    const updatedCatalog = updateCatalogService(INITIAL_PARTNER_CATALOG, target);
    assert.equal(updatedCatalog[0].pricing, 'Starting at ₹1,10,000 per event');

    // Add new service
    const addedCatalog = addCatalogService(updatedCatalog, {
      name: 'Drone Photography & 4K Recap',
      pricing: 'Starting at ₹55,000',
      typicalDuration: '4 hours',
      capacityOrDetails: 'Includes 1 pilot + 4K edit',
      bookingMode: 'Quote first',
      leadTime: 'At least 2 days',
      status: 'Listed',
    });
    assert.equal(addedCatalog.length, 4);
    assert.equal(addedCatalog[3].name, 'Drone Photography & 4K Recap');
  });
});
