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

export const UI_PHRASES: Partial<Record<LanguageCode, Record<string, string>>> = {
  ...PHRASES_NORTH,
  ...PHRASES_BN_MR,
  ...PHRASES_PA_GU,
  ...PHRASES_OR_KN,
  ...PHRASES_TE_TA,
  ...PHRASES_ML_UR,
  ...PHRASES_AS_MAI,
  ...PHRASES_KOK_NE,
  ...PHRASES_MNI_SA,
  ...PHRASES_KS,
};
