import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_SIGNAL_AV_PROFILE,
  getProviderProfile,
  toggleSavePartnerProfile,
  formatINR,
} from '../src/lib/provider-profile.ts';

describe('Partner Public Provider Profile Suite (Screen P14)', () => {
  it('validates provider header and trust signals matching Screen P14 specifications', () => {
    assert.equal(SEED_SIGNAL_AV_PROFILE.name, 'Signal AV Co.');
    assert.equal(SEED_SIGNAL_AV_PROFILE.initial, 'S');
    assert.equal(SEED_SIGNAL_AV_PROFILE.verified, true);
    assert.equal(
      SEED_SIGNAL_AV_PROFILE.regionsText,
      'Audio and visual · Bengaluru and Mysuru'
    );

    // Trust signals
    assert.equal(SEED_SIGNAL_AV_PROFILE.trustSignals.businessRegistration, 'Checked');
    assert.equal(SEED_SIGNAL_AV_PROFILE.trustSignals.gstin, 'Checked');
    assert.equal(SEED_SIGNAL_AV_PROFILE.trustSignals.insurance, 'Not provided');
  });

  it('validates 3 metric stat cards (Rating, Reply time, Repeat clients)', () => {
    assert.equal(SEED_SIGNAL_AV_PROFILE.rating, 4.6);
    assert.equal(SEED_SIGNAL_AV_PROFILE.bookingsCount, 82);
    assert.equal(SEED_SIGNAL_AV_PROFILE.typicalReplyTime, '3 hrs');
    assert.equal(SEED_SIGNAL_AV_PROFILE.repeatClientsPercentage, 38);
  });

  it('validates availability snapshot date strip with Dec 4 highlighted open', () => {
    assert.equal(SEED_SIGNAL_AV_PROFILE.availability.length, 5);

    const dec4 = SEED_SIGNAL_AV_PROFILE.availability.find((a) => a.dateStr === 'Dec 4');
    assert.ok(dec4);
    assert.equal(dec4.isOpen, true);

    const dec2 = SEED_SIGNAL_AV_PROFILE.availability.find((a) => a.dateStr === 'Dec 2');
    assert.ok(dec2);
    assert.equal(dec2.isOpen, false);
  });

  it('validates services offered with durations and starting price points', () => {
    assert.equal(SEED_SIGNAL_AV_PROFILE.services.length, 2);

    const srv1 = SEED_SIGNAL_AV_PROFILE.services[0];
    assert.equal(srv1.name, 'AV setup and technician');
    assert.equal(srv1.durationText, '3 to 6 hours');
    assert.equal(srv1.startingPrice, 96000);
    assert.equal(formatINR(srv1.startingPrice), '₹96,000');

    const srv2 = SEED_SIGNAL_AV_PROFILE.services[1];
    assert.equal(srv2.name, 'Live streaming package');
    assert.equal(srv2.durationText, 'Up to 8 hours');
    assert.equal(srv2.startingPrice, 160000);
    assert.equal(formatINR(srv2.startingPrice), '₹1,60,000');
  });

  it('validates recent reviews from verified clients (Orion Labs, Kestrel Group)', () => {
    assert.equal(SEED_SIGNAL_AV_PROFILE.reviews.length, 2);

    const orionRev = SEED_SIGNAL_AV_PROFILE.reviews.find((r) => r.clientName === 'Orion Labs');
    assert.ok(orionRev);
    assert.equal(orionRev.rating, 5.0);

    const kestrelRev = SEED_SIGNAL_AV_PROFILE.reviews.find((r) => r.clientName === 'Kestrel Group');
    assert.ok(kestrelRev);
    assert.equal(kestrelRev.rating, 4.5);
  });

  it('toggles save partner state dynamically', () => {
    const saved = toggleSavePartnerProfile(SEED_SIGNAL_AV_PROFILE);
    assert.equal(saved.isSaved, true);

    const unsaved = toggleSavePartnerProfile(saved);
    assert.equal(unsaved.isSaved, false);
  });

  it('retrieves custom provider profiles by id with getProviderProfile', () => {
    const clearstage = getProviderProfile('prov-clearstage');
    assert.equal(clearstage.name, 'Clearstage');
    assert.equal(clearstage.rating, 4.7);
    assert.equal(clearstage.typicalReplyTime, '2 hrs');

    const defaultProfile = getProviderProfile();
    assert.equal(defaultProfile.name, 'Signal AV Co.');
  });
});
