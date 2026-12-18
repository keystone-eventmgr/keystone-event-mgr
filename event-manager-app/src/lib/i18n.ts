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
import { UI_PHRASES } from './locales/phrases.ts';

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

export function isRtlLanguage(code: LanguageCode = currentLanguage): boolean {
  return Boolean(getLanguageMeta(code).rtl);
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
  lang: LanguageCode = currentLanguage,
  params?: Record<string, string | number>
): string {
  const dict = lang === 'en' ? null : INDIAN_LANGUAGE_TRANSLATIONS[lang];
  let value: string = (dict && dict[key]) || EN_TRANSLATIONS[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
    }
  }
  return value;
}

const STATUS_KEY_MAP: Record<string, TranslationKey> = {
  confirmed: 'status.confirmed',
  pending: 'status.pending',
  unassigned: 'status.unassigned',
  cancelled: 'status.cancelled',
  completed: 'status.completed',
  overdue: 'status.overdue',
  paid: 'status.paid',
  unpaid: 'status.unpaid',
  deposit_paid: 'status.deposit_paid',
  open: 'status.open',
  blocked: 'status.blocked',
};

export function localizeStatus(
  status: string,
  lang: LanguageCode = currentLanguage
): string {
  const key = STATUS_KEY_MAP[status.toLowerCase()];
  return key ? t(key, lang) : status.toUpperCase();
}

const CATEGORY_KEY_MAP: Record<string, TranslationKey> = {
  'audio & visual': 'cat.av',
  'audio and visual': 'cat.av',
  'audiovisual (av)': 'cat.av',
  'technical & audiovisual': 'cat.av',
  'event production': 'cat.production',
  'planning & strategy': 'cat.production',
  'stage & lighting': 'cat.lighting',
  'sound & lighting': 'cat.lighting',
  'photography & video': 'cat.photo',
  'photography & videography': 'cat.photo',
  'catering & hospitality': 'cat.catering',
  'catering services': 'cat.catering',
  'decor & floral': 'cat.decor',
  'live entertainment': 'cat.entertainment',
  'venue & logistics': 'cat.venue',
  'registration & ops': 'cat.venue',
};

export function localizeCategory(
  category: string,
  lang: LanguageCode = currentLanguage
): string {
  const key = CATEGORY_KEY_MAP[category.trim().toLowerCase()];
  if (key) return t(key, lang);
  return translateLiteral(category, lang);
}

export function formatLocalizedDate(
  dateInput: Date | string,
  lang: LanguageCode = currentLanguage
): string {
  const d =
    dateInput instanceof Date
      ? dateInput
      : new Date(
          dateInput.includes('T') ? dateInput : `${dateInput}T00:00:00`
        );
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const locale = lang === 'en' ? 'en-IN' : `${lang}-IN`;
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return d.toDateString();
  }
}

export function formatLocalizedMonthYear(
  dateInput: Date,
  lang: LanguageCode = currentLanguage
): string {
  const locale = lang === 'en' ? 'en-IN' : `${lang}-IN`;
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
    }).format(dateInput);
  } catch {
    return dateInput.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }
}

export function getLocalizedWeekdays(
  lang: LanguageCode = currentLanguage
): string[] {
  return [
    t('day.sun', lang),
    t('day.mon', lang),
    t('day.tue', lang),
    t('day.wed', lang),
    t('day.thu', lang),
    t('day.fri', lang),
    t('day.sat', lang),
  ];
}

const EN_VALUE_TO_KEY: Map<string, TranslationKey> = (() => {
  const map = new Map<string, TranslationKey>();
  for (const [k, v] of Object.entries(EN_TRANSLATIONS)) {
    const norm = v.trim().toLowerCase();
    if (!map.has(norm)) {
      map.set(norm, k as TranslationKey);
    }
  }
  return map;
})();

/**
 * Deterministically translates a literal English UI phrase using:
 * 1. Exact match in UI_PHRASES[lang]
 * 2. Case-insensitive match in EN_TRANSLATIONS -> t(key, lang)
 * 3. Preserves leading/trailing punctuation (: or *) when matching base phrase
 */
export function translateLiteral(
  text: string,
  lang: LanguageCode = currentLanguage
): string {
  if (!text || lang === 'en') return text;
  const trimmed = text.trim();
  if (!trimmed) return text;

  const pack = UI_PHRASES[lang];
  if (pack && pack[trimmed] && pack[trimmed] !== trimmed) {
    return pack[trimmed];
  }

  const lower = trimmed.toLowerCase();
  const key = EN_VALUE_TO_KEY.get(lower);
  if (key) {
    return t(key, lang);
  }

  // Try stripping trailing ':' or ' *'
  if (trimmed.endsWith(':')) {
    const base = trimmed.slice(0, -1).trim();
    const baseTranslated = translateLiteral(base, lang);
    if (baseTranslated !== base) return `${baseTranslated}:`;
  }
  if (trimmed.endsWith(' *')) {
    const base = trimmed.slice(0, -2).trim();
    const baseTranslated = translateLiteral(base, lang);
    if (baseTranslated !== base) return `${baseTranslated} *`;
  }

  return text;
}
