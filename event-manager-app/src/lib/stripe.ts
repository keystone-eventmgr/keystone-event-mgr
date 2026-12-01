/**
 * Stripe integration for payouts
 * Requires EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY and STRIPE_SECRET_KEY in .env
 */
export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder';

export interface StripeProviderProps {
  children: React.ReactNode;
}

export interface PayoutRequest {
  userId: string;
  amount: number; // in cents
  currency: string;
  email: string;
  reason: string;
}

export const StripeProvider = ({ children }: StripeProviderProps) => {
  return children;
};

export const payoutApi = {
  createPayout: async (request: PayoutRequest): Promise<{ 
    clientSecret: string;
    requiresAction: boolean;
  }> => {
    // In production, call your backend (Supabase Edge Function or API route)
    // The backend would create a Stripe Transfer
    try {
      const response = await fetch('/api/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      return response.json();
    } catch (e) {
      console.error('Payout failed:', e);
      return { clientSecret: '', requiresAction: false };
    }
  },

  confirmPayout: async (clientSecret: string): Promise<boolean> => {
    // Confirm the payout payment intent
    return true; // Simplified for demo
  },
};