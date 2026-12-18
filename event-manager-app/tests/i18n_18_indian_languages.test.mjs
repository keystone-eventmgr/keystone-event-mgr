import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_LANGUAGES,
  EN_TRANSLATIONS,
  INDIAN_LANGUAGE_TRANSLATIONS,
  getLanguage,
  setLanguage,
  subscribeLanguage,
  isSupportedLanguage,
  isRtlLanguage,
  localizeStatus,
  localizeCategory,
  formatLocalizedDate,
  t,
  translateLiteral,
} from '../src/lib/i18n.ts';
import { UI_PHRASES } from '../src/lib/locales/phrases.ts';

describe('18 Indian Languages + English i18n Engine', () => {
  it('supports English plus 18 Indian languages (19 total)', () => {
    assert.equal(SUPPORTED_LANGUAGES.length, 19);
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    assert.equal(codes[0], 'en');
    for (const expected of [
      'hi', 'bn', 'te', 'mr', 'ta', 'ur', 'gu', 'kn', 'ml',
      'or', 'pa', 'as', 'mai', 'kok', 'mni', 'ne', 'sa', 'ks',
    ]) {
      assert.equal(codes.includes(expected), true, `Missing language: ${expected}`);
    }
  });

  it('translates core keys in all 18 Indian languages and falls back to English for missing keys', () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      const calLabel = t('nav.calendar', lang.code);
      assert.ok(calLabel.length > 0);
      if (lang.code !== 'en') {
        assert.notEqual(
          calLabel,
          EN_TRANSLATIONS['nav.calendar'],
          `Expected localized nav.calendar for ${lang.code}`
        );
      }
      // 100% key parity check: every key in EN_TRANSLATIONS must exist directly in each Indian language dictionary
      if (lang.code !== 'en') {
        const dict = INDIAN_LANGUAGE_TRANSLATIONS[lang.code];
        for (const key of Object.keys(EN_TRANSLATIONS)) {
          assert.ok(
            dict[key] && dict[key].trim().length > 0,
            `Missing translation for key "${key}" in language "${lang.code}"`
          );
        }
      }
      for (const key of Object.keys(EN_TRANSLATIONS)) {
        assert.ok(t(key, lang.code).length > 0);
      }
    }
  });

  it('updates global language state and notifies subscribers', () => {
    let notified = null;
    const unsub = subscribeLanguage((next) => {
      notified = next;
    });
    assert.equal(isSupportedLanguage('ta'), true);
    assert.equal(isSupportedLanguage('xx'), false);

    setLanguage('hi');
    assert.equal(getLanguage(), 'hi');
    assert.equal(notified, 'hi');
    assert.equal(t('nav.profile'), 'प्रोफ़ाइल');

    setLanguage('en');
    assert.equal(getLanguage(), 'en');
    unsub();
  });

  it('supports RTL detection, parameter interpolation, status/category localization, and date formatting', () => {
    assert.equal(isRtlLanguage('ur'), true);
    assert.equal(isRtlLanguage('ks'), true);
    assert.equal(isRtlLanguage('hi'), false);
    assert.equal(isRtlLanguage('en'), false);

    const lateHi = t('chatbot.runningLate', 'hi', { mins: 15 });
    assert.ok(lateHi.includes('15'));
    assert.ok(lateHi.includes('मिनट'));

    assert.equal(localizeStatus('confirmed', 'hi'), 'पुष्ट');
    assert.equal(localizeCategory('Audio & Visual', 'hi'), 'ऑडियो और विज़ुअल');
    assert.ok(formatLocalizedDate('2026-12-16', 'hi').length > 0);
  });

  it('localizes calendar/map aliases and route-owned operational literals in the target locales', () => {
    for (const lang of ['hi', 'kn', 'te']) {
      assert.notEqual(localizeCategory('Audiovisual (AV)', lang), 'Audiovisual (AV)');
      assert.notEqual(localizeCategory('Sound & Lighting', lang), 'Sound & Lighting');
      assert.notEqual(localizeCategory('Planning & Strategy', lang), 'Planning & Strategy');
      assert.notEqual(localizeCategory('Registration & Ops', lang), 'Registration & Ops');
      assert.notEqual(localizeStatus('pending', lang), 'PENDING');
      for (const phrase of [
        'Select To Date',
        'Show Past History (View-Only)',
        'PENDING CONFIRMATION',
        'Navigate to',
        'Create Work Order Now',
      ]) {
        assert.notEqual(translateLiteral(phrase, lang), phrase, `${phrase} should translate in ${lang}`);
      }
    }
  });

  it('provides 100% key parity in UI_PHRASES and translates partner-flow literals across all 18 Indian languages', () => {
    const indianCodes = SUPPORTED_LANGUAGES.filter((l) => l.code !== 'en').map((l) => l.code);
    const baseKeys = Object.keys(UI_PHRASES.hi || {});
    assert.ok(baseKeys.length >= 350, `Expected >= 350 phrase keys, got ${baseKeys.length}`);

    for (const code of indianCodes) {
      const pack = UI_PHRASES[code];
      assert.ok(pack, `Missing UI_PHRASES pack for ${code}`);
      for (const k of baseKeys) {
        assert.ok(pack[k] && pack[k].trim().length > 0, `Missing phrase "${k}" in ${code}`);
      }
      for (const sample of [
        'Request Quote',
        'Confirm booking',
        'Save changes',
        'Availability',
        'Pending Request',
        'Booking lifecycle',
        'Your catalog',
        'Partner Referral Engine',
        'Cancel this event?',
        'Today',
        'Booked',
        'Available',
      ]) {
        const translated = translateLiteral(sample, code);
        assert.notEqual(translated, sample, `Expected "${sample}" to translate in ${code}`);
      }
    }
  });
});
