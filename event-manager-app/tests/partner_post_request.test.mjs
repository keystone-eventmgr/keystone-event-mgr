import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  SEED_POST_REQUEST,
  calculateMatchingProviders,
  validateStep1,
  validateStep2,
  validateStep3,
} from '../src/lib/post-request.ts';

test('Screen P3 - Seed request form matches PDF wireframe specifications', () => {
  const form = SEED_POST_REQUEST;

  assert.equal(form.title, 'AV setup for a 80-guest client briefing');
  assert.equal(form.category, 'Audio and visual');
  assert.equal(form.dateDisplay, 'Dec 4, 2026');
  assert.equal(form.startTime, '13:00');
  assert.equal(form.endTime, '17:00');
  assert.equal(form.location, 'Bengaluru, Indiranagar');
  assert.equal(form.budgetMin, 120000);
  assert.equal(form.budgetMax, 200000);
  assert.equal(form.closesDate, 'Nov 30, 2026');
  assert.equal(form.draftSavedTimeText, 'Draft saved 2 min ago');

  assert.equal(form.audience.savedPartners, true);
  assert.equal(form.audience.publicMarketplace, true);
});

test('Screen P3 Rule - Live matching providers counter calculates public & saved pools', () => {
  // Wireframe Page 5: "Matching providers: 18 public, 3 saved"
  const counts = calculateMatchingProviders('Audio and visual', 'Bengaluru, Indiranagar', 200000);

  assert.equal(counts.publicCount, 18);
  assert.equal(counts.savedCount, 3);
  assert.equal(counts.totalCount, 21);
});

test('Screen P3 - Step 1, 2, and 3 validations enforce form constraints', () => {
  // Valid form
  assert.equal(validateStep1(SEED_POST_REQUEST).isValid, true);
  assert.equal(validateStep2(SEED_POST_REQUEST).isValid, true);
  assert.equal(validateStep3(SEED_POST_REQUEST).isValid, true);

  // Step 1: Missing title
  const noTitle = { ...SEED_POST_REQUEST, title: '' };
  assert.equal(validateStep1(noTitle).isValid, false);

  // Step 2: Invalid budget (min > max)
  const badBudget = { ...SEED_POST_REQUEST, budgetMin: 300000, budgetMax: 200000 };
  assert.equal(validateStep2(badBudget).isValid, false);

  // Step 3: No audience selected
  const noAudience = {
    ...SEED_POST_REQUEST,
    audience: { savedPartners: false, publicMarketplace: false, inviteOnly: false },
  };
  assert.equal(validateStep3(noAudience).isValid, false);
});
