/**
 * Analytics for tracking referral success and user behavior
 */

export interface AnalyticsEvent {
  name: string;
  properties?: Record<string, unknown>;
  timestamp: Date;
}

export interface ReferralMetrics {
  totalReferrals: number;
  convertedReferrals: number;
  conversionRate: number;
  totalCommissionEarned: number;
  topReferralCodes: { code: string; conversions: number }[];
}

export interface UserMetrics {
  totalBookings: number;
  completedBookings: number;
  revenue: number;
  referralCode: string;
  tier: 'bronze' | 'silver' | 'gold';
}

// Local storage fallback when no external analytics provider
const EVENT_STORE_KEY = '@eventmanager/analytics_events';

export const analytics = {
  track: (event: string, properties?: Record<string, unknown>) => {
    const eventRecord: AnalyticsEvent = {
      name: event,
      properties,
      timestamp: new Date(),
    };
    
    if (typeof window !== 'undefined' && 'dataLayer' in window) {
      // Google Analytics
      (window as unknown as { dataLayer: unknown[] }).dataLayer.push({ event, ...properties });
    }
    
    console.log('[Analytics]', eventRecord.name, eventRecord.properties);
  },

  getReferralMetrics: (userId: string): ReferralMetrics => {
    // In production, fetch from Supabase
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(`${EVENT_STORE_KEY}:${userId}`);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          // fall through
        }
      }
    }
    
    return {
      totalReferrals: 0,
      convertedReferrals: 0,
      conversionRate: 0,
      totalCommissionEarned: 0,
      topReferralCodes: [],
    };
  },

  getUserMetrics: (userId: string): UserMetrics => {
    // In production, fetch from Supabase
    return {
      totalBookings: 0,
      completedBookings: 0,
      revenue: 0,
      referralCode: '',
      tier: 'bronze',
    };
  },

  trackReferralClick: (code: string, userId: string) => {
    analytics.track('referral_link_click', { code, userId });
  },

  trackReferralConversion: (code: string, userId: string, bookingId: string, amount: number) => {
    analytics.track('referral_conversion', { code, userId, bookingId, amount });
  },
};