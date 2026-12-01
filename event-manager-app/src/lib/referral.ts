/**
 * Referral system logic
 * Rewards: 5% on first booking, tiered at 10% (10+ referrals), 15% (50+ referrals)
 * No self-referral, 30-day attribution window
 */


const ATTRIBUTION_WINDOW_DAYS = 30;
const REFERRAL_BASE_RATE = 0.05;
const REFERRAL_SILVER_THRESHOLD = 10;
const REFERRAL_GOLD_THRESHOLD = 50;
const REFERRAL_SILVER_RATE = 0.10;
const REFERRAL_GOLD_RATE = 0.15;

function getTier(referralCount: number): 'bronze' | 'silver' | 'gold' {
  if (referralCount >= REFERRAL_GOLD_THRESHOLD) return 'gold';
  if (referralCount >= REFERRAL_SILVER_THRESHOLD) return 'silver';
  return 'bronze';
}

function getRewardRate(referralCount: number): number {
  if (referralCount >= REFERRAL_GOLD_THRESHOLD) return REFERRAL_GOLD_RATE;
  if (referralCount >= REFERRAL_SILVER_THRESHOLD) return REFERRAL_SILVER_RATE;
  return REFERRAL_BASE_RATE;
}

function calculateCommission(baseAmount: number, userReferralCount: number): number {
  const rate = getRewardRate(userReferralCount);
  return baseAmount * rate;
}

function generateReferralCode(userId: string): string {
  const shortId = userId.substring(0, 8).toUpperCase();
  const timestamp = Date.now().toString(36).slice(-4);
  return `${shortId}-${timestamp}`;
}

function generateReferralLink(code: string): string {
  const scheme = 'eventmanager';
  return `${scheme}://refer/${code}`;
}

interface ReferralResult {
  isEligible: boolean;
  message: string;
}

function validateReferral(referrerId: string, referredEmail: string): ReferralResult {
  // Self-referral check
  if (referrerId === referredEmail) {
    return { isEligible: false, message: 'Self-referral not allowed' };
  }
  return { isEligible: true, message: 'Valid' };
}

export interface ReferralAttribution {
  code: string;
  createdAt: number;
  expiresAt: number;
}

function createAttributionRecord(code: string): ReferralAttribution {
  const now = Date.now();
  return {
    code,
    createdAt: now,
    expiresAt: now + ATTRIBUTION_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  };
}

function isAttributionValid(attribution: ReferralAttribution): boolean {
  return Date.now() < attribution.expiresAt;
}

const REFERRAL_LIB = {
  getTier,
  getRewardRate,
  calculateCommission,
  generateReferralCode,
  generateReferralLink,
  validateReferral,
  createAttributionRecord,
  isAttributionValid,
  ATTRIBUTION_WINDOW_DAYS,
  REFERRAL_BASE_RATE,
  REFERRAL_SILVER_THRESHOLD,
  REFERRAL_GOLD_THRESHOLD,
  REFERRAL_SILVER_RATE,
  REFERRAL_GOLD_RATE,
};

export default REFERRAL_LIB;