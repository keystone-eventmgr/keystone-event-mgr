import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  validateGSTIN,
  validateIFSC,
  validateEmail,
  validatePhone,
  shouldShowProvideRequestToggle,
  getDefaultLandingMode,
  canSkipStep,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep5,
  INITIAL_ONBOARDING_STATE,
} from '../src/lib/onboarding.ts';

test('Screen P10 - GSTIN validation checks standard Indian format and optional empty handling', () => {
  // Valid sample from PDF
  assert.equal(validateGSTIN('29ABCDE1234F1Z5'), true);
  // Optional empty field
  assert.equal(validateGSTIN(''), true);
  assert.equal(validateGSTIN('   '), true);

  // Invalid formats
  assert.equal(validateGSTIN('INVALID123'), false);
  assert.equal(validateGSTIN('29ABCDE1234F1'), false); // too short
  assert.equal(validateGSTIN('29ABCDE1234F1Z59'), false); // too long
});

test('Screen P10 - IFSC validation checks standard 11-character Indian code format', () => {
  assert.equal(validateIFSC('HDFC0001234'), true);
  assert.equal(validateIFSC('SBIN0000456'), true);
  assert.equal(validateIFSC(''), true); // Optional if skipped

  assert.equal(validateIFSC('HDFC1234'), false); // Missing 0 or invalid length
  assert.equal(validateIFSC('HDFC000123499'), false); // too long
});

test('Screen P10 - Email and phone validation handles Indian phone formats correctly', () => {
  assert.equal(validateEmail('jane@northwindevents.in'), true);
  assert.equal(validateEmail('invalid-email'), false);

  assert.equal(validatePhone('+91 98765 43210'), true);
  assert.equal(validatePhone('9876543210'), true);
  assert.equal(validatePhone('12345'), false);
});

test('Screen P10 Rule - Provide / Request toggle appears ONLY if both options are chosen', () => {
  // Wireframe rule: "Choosing 'Offer services', 'Post requests', or both decides which sections appear first,
  // and the Provide / Request toggle appears only if both are chosen."
  assert.equal(shouldShowProvideRequestToggle(true, true), true);
  assert.equal(shouldShowProvideRequestToggle(true, false), false);
  assert.equal(shouldShowProvideRequestToggle(false, true), false);
  assert.equal(shouldShowProvideRequestToggle(false, false), false);
});

test('Screen P10 Rule - Default landing mode is accurately assigned', () => {
  assert.equal(getDefaultLandingMode(true, false), 'provide');
  assert.equal(getDefaultLandingMode(false, true), 'request');
  assert.equal(getDefaultLandingMode(true, true), 'provide'); // Defaults to provider with switcher enabled
});

test('Screen P10 Rule - Steps 3 to 5 can each be skipped, while Steps 1 and 2 are mandatory', () => {
  assert.equal(canSkipStep(1), false);
  assert.equal(canSkipStep(2), false);
  assert.equal(canSkipStep(3), true);
  assert.equal(canSkipStep(4), true);
  assert.equal(canSkipStep(5), true);
});

test('Screen P10 - Step 2 (Business Profile) validation handles required fields and intent selection', () => {
  const validProfile = { ...INITIAL_ONBOARDING_STATE.businessProfile };
  const res1 = validateStep2(validProfile);
  assert.equal(res1.isValid, true);

  // Missing business name
  const invalidName = { ...validProfile, businessName: '' };
  assert.equal(validateStep2(invalidName).isValid, false);

  // Neither offer nor request selected
  const invalidIntent = { ...validProfile, offerServices: false, postRequests: false };
  const resIntent = validateStep2(invalidIntent);
  assert.equal(resIntent.isValid, false);
  assert.ok(resIntent.errors.usageIntent);

  // Invalid GSTIN
  const invalidGSTIN = { ...validProfile, gstin: 'NOT_A_GSTIN' };
  const resGST = validateStep2(invalidGSTIN);
  assert.equal(resGST.isValid, false);
  assert.ok(resGST.errors.gstin);
});

test('Screen P10 - Step 1, Step 3, and Step 5 validations enforce form constraints', () => {
  const step1 = validateStep1(INITIAL_ONBOARDING_STATE.account);
  assert.equal(step1.isValid, true);

  const step3 = validateStep3(INITIAL_ONBOARDING_STATE.initialService);
  assert.equal(step3.isValid, true);

  const invalidService = { ...INITIAL_ONBOARDING_STATE.initialService, startingPrice: -100 };
  assert.equal(validateStep3(invalidService).isValid, false);

  const step5 = validateStep5(INITIAL_ONBOARDING_STATE.paymentSetup);
  assert.equal(step5.isValid, true);

  const invalidPayment = { ...INITIAL_ONBOARDING_STATE.paymentSetup, ifsc: 'BAD' };
  assert.equal(validateStep5(invalidPayment).isValid, false);
});
