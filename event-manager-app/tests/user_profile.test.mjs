import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultUserProfile,
  validateUserProfile,
  addPhoneNumber,
  updatePhoneNumber,
  removePhoneNumber,
  toggleVendorCategory,
  addPortfolioItem,
  removePortfolioItem,
  addCertification,
  removeCertification,
  addProfileService,
  removeProfileService,
  getPublicProfileUrl,
  toPublicProviderProfile,
} from '../src/lib/user-profile.ts';

describe('User Profile Store & Validation', () => {
  it('creates a default profile with read-only account metadata', () => {
    const profile = createDefaultUserProfile(
      'nagaraj.v@live.com',
      '',
      'Nagaraj'
    );
    assert.equal(profile.accountEmail, 'nagaraj.v@live.com');
    assert.equal(profile.accountMobile, '');
    assert.equal(profile.username, 'Nagaraj');
    assert.equal(profile.isAvailable, true);
    assert.deepEqual(profile.phoneNumbers, ['']);
    assert.deepEqual(profile.portfolioItems, []);
    assert.deepEqual(profile.certifications, []);
    assert.deepEqual(profile.services, []);
  });

  it('validates required username and optional email/URL/pincode fields', () => {
    const base = createDefaultUserProfile();
    assert.equal(validateUserProfile(base).valid, true);

    const invalid = {
      ...base,
      username: '',
      contactEmail: 'bad-email',
      website: 'not-a-url',
      pincode: '123',
      socialLinks: { ...base.socialLinks, instagram: 'instagram.com/bad' },
    };
    const res = validateUserProfile(invalid);
    assert.equal(res.valid, false);
    assert.ok(res.errors.username);
    assert.ok(res.errors.contactEmail);
    assert.ok(res.errors.website);
    assert.ok(res.errors.pincode);
    assert.ok(res.errors.social_instagram);
  });

  it('adds, updates, and removes multiple phone numbers safely', () => {
    let profile = createDefaultUserProfile();
    profile = updatePhoneNumber(profile, 0, '+91 98765 43210');
    profile = addPhoneNumber(profile);
    profile = updatePhoneNumber(profile, 1, '+91 91234 56789');
    assert.deepEqual(profile.phoneNumbers, [
      '+91 98765 43210',
      '+91 91234 56789',
    ]);

    profile = removePhoneNumber(profile, 0);
    assert.deepEqual(profile.phoneNumbers, ['+91 91234 56789']);

    // Removing the last remaining slot resets it to an empty primary input
    profile = removePhoneNumber(profile, 0);
    assert.deepEqual(profile.phoneNumbers, ['']);
  });

  it('toggles vendor categories', () => {
    let profile = createDefaultUserProfile();
    profile = toggleVendorCategory(profile, 'Photography & Video');
    assert.equal(
      profile.vendorCategories.includes('Photography & Video'),
      true
    );
    profile = toggleVendorCategory(profile, 'Photography & Video');
    assert.equal(
      profile.vendorCategories.includes('Photography & Video'),
      false
    );
  });

  it('manages portfolio items, certifications, and services', () => {
    let profile = createDefaultUserProfile();

    profile = addPortfolioItem(profile, {
      title: 'Tech Summit Stage',
      imageUrl: 'https://example.com/stage.jpg',
      description: 'Main keynote AV setup',
    });
    assert.equal(profile.portfolioItems.length, 1);
    profile = removePortfolioItem(profile, profile.portfolioItems[0].id);
    assert.equal(profile.portfolioItems.length, 0);

    profile = addCertification(profile, {
      name: 'CTS-D Certified',
      issuer: 'AVIXA',
      year: '2025',
    });
    assert.equal(profile.certifications.length, 1);
    profile = removeCertification(profile, profile.certifications[0].id);
    assert.equal(profile.certifications.length, 0);

    profile = addProfileService(profile, {
      title: 'Wedding Photography',
      priceRange: '₹25,000 - ₹50,000',
      description: 'Full-day coverage',
    });
    assert.equal(profile.services.length, 1);
    assert.equal(profile.services[0].title, 'Wedding Photography');

    const publicUrl = getPublicProfileUrl(profile.username);
    assert.ok(publicUrl.includes('/provider-profile?id=me&handle='));

    const publicView = toPublicProviderProfile(profile);
    assert.equal(publicView.services[0].name, 'Wedding Photography');
    assert.equal(publicView.services[0].startingPrice, 25000);

    profile = removeProfileService(profile, profile.services[0].id);
    assert.equal(profile.services.length, 0);
  });
});
