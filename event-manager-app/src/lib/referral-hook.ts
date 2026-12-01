/**
 * Referral system hook
 */
import { useState, useEffect } from 'react';
import REFERRAL_LIB from '@/lib/referral';
import { storage } from '@/lib/storage';
import { User, Referral } from '@/types';

export function useReferralSystem(userId: string) {
  const [user, setUser] = useState<User | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadUserData = async () => {
      try {
        const userData = await storage.getItem(`user:${userId}`);
        if (userData && isMounted) {
          const parsed = JSON.parse(userData);
          setUser({
            ...parsed.user,
            createdAt: new Date(parsed.user.createdAt),
          });
          setReferrals(parsed.referrals.map((r: { createdAt: string; expiresAt: string }) => ({
            ...r,
            createdAt: new Date(r.createdAt),
            expiresAt: new Date(r.expiresAt),
          })));
        }
      } catch (e) {
        console.error('Failed to load user data', e);
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    };

    loadUserData();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const generateReferralLink = (): string => {
    if (!user) return '';
    return REFERRAL_LIB.generateReferralLink(user.id);
  };

  const getReferralCode = (): string => {
    if (!user) return '';
    return REFERRAL_LIB.generateReferralCode(user.id);
  };

  const calculateCommission = (baseAmount: number): number => {
    if (!user) return 0;
    return REFERRAL_LIB.calculateCommission(baseAmount, user.referralCount);
  };

  const tier = user ? getTier(user.referralCount) : 'bronze';
  const rewardRate = user ? REFERRAL_LIB.getRewardRate(user.referralCount) : 0;

  return {
    user,
    referrals,
    tier,
    rewardRate,
    isLoaded,
    generateReferralLink,
    getReferralCode,
    calculateCommission,
  };
}

function getTier(count: number): 'bronze' | 'silver' | 'gold' {
  if (count >= 50) return 'gold';
  if (count >= 10) return 'silver';
  return 'bronze';
}