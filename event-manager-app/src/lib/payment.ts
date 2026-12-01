/**
 * Payment processing for referral rewards
 * Supports Stripe via Supabase Functions
 */

export interface PaymentRecipient {
  userId: string;
  email: string;
  amount: number; // in cents
  reason: string;
}

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  type: 'referral_commission';
  createdAt: Date;
  completedAt?: Date;
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

export const paymentApi = {
  createPayout: async (request: PaymentRecipient): Promise<{ 
    clientSecret: string;
    requiresAction: boolean;
    paymentId?: string;
  }> => {
    // In production, call Supabase Edge Function
    // The function would create a Stripe Transfer
    try {
      if (!SUPABASE_URL) {
        // Development mode - simulate success
        console.log('[Payment] Simulated payout:', request);
        return { 
          clientSecret: 'test_client_secret',
          requiresAction: false,
          paymentId: `pay_${Date.now()}`
        };
      }
      
      const response = await fetch(`${SUPABASE_URL}/functions/v1/create-payout`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SUPABASE_AUTH_TOKEN}`
        },
        body: JSON.stringify(request),
      });
      
      return response.json();
    } catch (e) {
      console.error('Payout failed:', e);
      return { clientSecret: '', requiresAction: false };
    }
  },

  getPayments: async (userId: string): Promise<Payment[]> => {
    // Fetch from database
    return [];
  },

  validatePayoutThreshold: (credits: number, threshold = 100): { eligible: boolean; amount: number; pending: number } => {
    // Minimum payout threshold $100
    const eligible = credits >= threshold;
    const amount = eligible ? credits - (credits % threshold) : 0;
    const pending = credits - amount;
    return { eligible, amount, pending };
  },

  cancelPayout: async (paymentId: string): Promise<boolean> => {
    // Cancel a pending payout
    return true;
  },
};