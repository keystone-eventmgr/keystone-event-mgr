/**
 * Combined Translation Dictionaries for English + 18 Indian Languages (100% key parity).
 */

import {
  EN_TRANSLATIONS,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type LanguageMeta,
  type TranslationKey,
} from './en.ts';
import { PACK_NORTH_TRANSLATIONS } from './pack-north.ts';
import { PACK_SOUTH_TRANSLATIONS } from './pack-south.ts';
import { PACK_EAST_TRANSLATIONS } from './pack-east.ts';
import { PACK_WEST_TRANSLATIONS } from './pack-west.ts';

export {
  EN_TRANSLATIONS,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type LanguageMeta,
  type TranslationKey,
};

export const INDIAN_LANGUAGE_TRANSLATIONS: Record<
  Exclude<LanguageCode, 'en'>,
  Record<TranslationKey, string>
> = {
  ...PACK_NORTH_TRANSLATIONS,
  ...PACK_SOUTH_TRANSLATIONS,
  ...PACK_EAST_TRANSLATIONS,
  ...PACK_WEST_TRANSLATIONS,
};
