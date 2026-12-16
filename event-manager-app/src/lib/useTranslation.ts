/**
 * React hook for reactive i18n translations + RTL support + AsyncStorage persistence.
 */
import { useEffect, useState } from 'react';
import {
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  formatLocalizedDate,
  formatLocalizedMonthYear,
  getLanguage,
  getLanguageMeta,
  getLocalizedWeekdays,
  isRtlLanguage,
  isSupportedLanguage,
  localizeCategory,
  localizeStatus,
  setLanguage,
  subscribeLanguage,
  t as translate,
  translateLiteral,
  type LanguageCode,
  type TranslationKey,
} from './i18n';
import { storage } from './storage';

let hydrated = false;

export function useTranslation() {
  const [language, setLocalLang] = useState<LanguageCode>(getLanguage());

  useEffect(() => {
    const unsub = subscribeLanguage((next) => {
      setLocalLang(next);
    });

    if (!hydrated) {
      hydrated = true;
      storage.getItem(LANGUAGE_STORAGE_KEY).then((saved) => {
        if (saved && isSupportedLanguage(saved)) {
          setLanguage(saved);
        }
      });
    }

    return unsub;
  }, []);

  const changeLanguage = async (next: LanguageCode) => {
    setLanguage(next);
    await storage.setItem(LANGUAGE_STORAGE_KEY, next);
  };

  return {
    language,
    meta: getLanguageMeta(language),
    isRtl: isRtlLanguage(language),
    languages: SUPPORTED_LANGUAGES,
    changeLanguage,
    t: (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(key, language, params),
    tl: (text: string) => translateLiteral(text, language),
    localizeStatus: (status: string) => localizeStatus(status, language),
    localizeCategory: (category: string) => localizeCategory(category, language),
    formatDate: (d: Date | string) => formatLocalizedDate(d, language),
    formatMonthYear: (d: Date) => formatLocalizedMonthYear(d, language),
    weekdays: getLocalizedWeekdays(language),
  };
}
