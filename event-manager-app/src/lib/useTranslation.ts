/**
 * React hook for reactive i18n translations + AsyncStorage persistence.
 */
import { useEffect, useState } from 'react';
import {
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  getLanguage,
  getLanguageMeta,
  isSupportedLanguage,
  setLanguage,
  subscribeLanguage,
  t as translate,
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
    languages: SUPPORTED_LANGUAGES,
    changeLanguage,
    t: (key: TranslationKey) => translate(key, language),
  };
}
