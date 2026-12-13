/**
 * Core i18n Engine for English + 18 Indian Languages.
 * Pure TypeScript (safe for Node.js test runner and React Native/Web).
 */

import {
  EN_TRANSLATIONS,
  INDIAN_LANGUAGE_TRANSLATIONS,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type LanguageMeta,
  type TranslationKey,
} from './locales/indian-languages.ts';

export {
  SUPPORTED_LANGUAGES,
  EN_TRANSLATIONS,
  INDIAN_LANGUAGE_TRANSLATIONS,
  type LanguageCode,
  type LanguageMeta,
  type TranslationKey,
};

export const LANGUAGE_STORAGE_KEY = 'app_language:v1';

let currentLanguage: LanguageCode = 'en';
const listeners = new Set<(lang: LanguageCode) => void>();

export function isSupportedLanguage(code: string): code is LanguageCode {
  return SUPPORTED_LANGUAGES.some((l) => l.code === code);
}

export function getLanguage(): LanguageCode {
  return currentLanguage;
}

export function getLanguageMeta(code: LanguageCode = currentLanguage): LanguageMeta {
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0]
  );
}

export function setLanguage(code: LanguageCode): void {
  if (!isSupportedLanguage(code) || code === currentLanguage) return;
  currentLanguage = code;
  for (const listener of listeners) {
    listener(code);
  }
}

export function subscribeLanguage(
  listener: (lang: LanguageCode) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function t(
  key: TranslationKey,
  lang: LanguageCode = currentLanguage
): string {
  if (lang === 'en') {
    return EN_TRANSLATIONS[key];
  }
  const dict = INDIAN_LANGUAGE_TRANSLATIONS[lang];
  return (dict && dict[key]) || EN_TRANSLATIONS[key];
}
