import type { LanguageCode } from '../i18n.ts';
import { PHRASES_NORTH } from './phrases-north.ts';
import { PHRASES_BN_MR } from './phrases-bn-mr.ts';
import { PHRASES_PA_GU } from './phrases-pa-gu.ts';
import { PHRASES_OR_KN } from './phrases-or-kn.ts';
import { PHRASES_TE_TA } from './phrases-te-ta.ts';
import { PHRASES_ML_UR } from './phrases-ml-ur.ts';
import { PHRASES_AS_MAI } from './phrases-as-mai.ts';
import { PHRASES_KOK_NE } from './phrases-kok-ne.ts';
import { PHRASES_MNI_SA } from './phrases-mni-sa.ts';
import { PHRASES_KS } from './phrases-ks.ts';
import { EXTRA_HI_KN_TE } from './extra-hi-kn-te.ts';
import { EXTRA_BN_MR } from './extra-bn-mr.ts';
import { EXTRA_PA_GU } from './extra-pa-gu.ts';
import { EXTRA_OR_TA } from './extra-or-ta.ts';
import { EXTRA_ML_UR } from './extra-ml-ur.ts';
import { EXTRA_AS_MAI } from './extra-as-mai.ts';
import { EXTRA_KOK_NE } from './extra-kok-ne.ts';
import { EXTRA_MNI_SA } from './extra-mni-sa.ts';
import { EXTRA_KS } from './extra-ks.ts';

function mergeLanguagePacks(
  ...packs: Partial<Record<LanguageCode, Record<string, string>>>[]
): Partial<Record<LanguageCode, Record<string, string>>> {
  const result: Partial<Record<LanguageCode, Record<string, string>>> = {};
  for (const pack of packs) {
    for (const [lang, entries] of Object.entries(pack) as [
      LanguageCode,
      Record<string, string> | undefined,
    ][]) {
      if (!entries) continue;
      result[lang] = { ...(result[lang] || {}), ...entries };
    }
  }
  return result;
}

export const UI_PHRASES: Partial<Record<LanguageCode, Record<string, string>>> =
  mergeLanguagePacks(
    PHRASES_NORTH,
    PHRASES_BN_MR,
    PHRASES_PA_GU,
    PHRASES_OR_KN,
    PHRASES_TE_TA,
    PHRASES_ML_UR,
    PHRASES_AS_MAI,
    PHRASES_KOK_NE,
    PHRASES_MNI_SA,
    PHRASES_KS,
    EXTRA_HI_KN_TE,
    EXTRA_BN_MR,
    EXTRA_PA_GU,
    EXTRA_OR_TA,
    EXTRA_ML_UR,
    EXTRA_AS_MAI,
    EXTRA_KOK_NE,
    EXTRA_MNI_SA,
    EXTRA_KS
  );
