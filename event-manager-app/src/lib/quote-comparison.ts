/**
 * Screen P4: Compare Quotes, Accept and Schedule - Business Logic & Data Models
 * Wireframe reference: Screen P4 (Page 6 of Brightbook wireframes)
 * "AV setup for client briefing - 4 quotes · closes Nov 30"
 * Multi-quote comparison: Northwind Events | Signal AV Co. | Clearstage | Pixel and Pulse
 * 50% deposit calculation, calendar check, and Accept & Schedule workflow
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface QuoteComparisonItem {
  id: string;
  providerName: string;
  isSavedPartner: boolean;
  price: number;
  gstAmount: number;
  totalPrice: number;
  depositAmount: number;
  inclusionsText: string;
  availabilityText: string;
  rating: number;
  proposedDate: string;
  proposedTime: string;
  hasTimeDifference: boolean;
  status: 'available' | 'pending' | 'accepted' | 'declined';
  badgeLabel?: string;
}

export interface CompareRequestOverview {
  id: string;
  title: string;
  closesDate: string;
  quotesCount: number;
  quotes: QuoteComparisonItem[];
  teamCalendarFree: boolean;
}

export const SEED_COMPARE_REQUEST: CompareRequestOverview = {
  id: 'req-briefing-av-80',
  title: 'AV setup for client briefing',
  closesDate: 'Nov 30',
  quotesCount: 4,
  teamCalendarFree: true,
  quotes: [
    {
      id: 'q-northwind',
      providerName: 'Northwind Events',
      isSavedPartner: true,
      price: 152000,
      gstAmount: 27360,
      totalPrice: 179360,
      depositAmount: 89680, // 50% deposit
      inclusionsText: 'Includes technician',
      availabilityText: 'available Dec 4, 13:00',
      rating: 4.8,
      proposedDate: 'Dec 4',
      proposedTime: '13:00 – 17:00',
      hasTimeDifference: false,
      status: 'available',
      badgeLabel: 'Saved partner',
    },
    {
      id: 'q-signal',
      providerName: 'Signal AV Co.',
      isSavedPartner: false,
      price: 132000,
      gstAmount: 23760,
      totalPrice: 155760,
      depositAmount: 77880,
      inclusionsText: 'Technician extra',
      availabilityText: 'available Dec 4, 14:00',
      rating: 4.6,
      proposedDate: 'Dec 4',
      proposedTime: '14:00 – 18:00',
      hasTimeDifference: false,
      status: 'available',
      badgeLabel: 'Compare',
    },
    {
      id: 'q-clearstage',
      providerName: 'Clearstage',
      isSavedPartner: false,
      price: 184000,
      gstAmount: 33120,
      totalPrice: 217120,
      depositAmount: 108560,
      inclusionsText: 'Includes technician',
      availabilityText: 'proposes Dec 5',
      rating: 4.7,
      proposedDate: 'Dec 5',
      proposedTime: '10:00 – 14:00',
      hasTimeDifference: true,
      status: 'available',
      badgeLabel: 'Time differs',
    },
    {
      id: 'q-pixel',
      providerName: 'Pixel and Pulse',
      isSavedPartner: false,
      price: 0,
      gstAmount: 0,
      totalPrice: 0,
      depositAmount: 0,
      inclusionsText: 'Quote pending',
      availabilityText: 'Awaiting vendor quote',
      rating: 4.5,
      proposedDate: 'Dec 4',
      proposedTime: 'TBD',
      hasTimeDifference: false,
      status: 'pending',
      badgeLabel: 'Waiting',
    },
  ],
};

/**
 * Calculates 18% GST and 50% deposit breakdown for any quote base price
 */
export function calculateQuoteDepositBreakdown(basePrice: number): {
  basePrice: number;
  gstAmount: number;
  totalPrice: number;
  depositAmount: number;
  balanceAmount: number;
} {
  const safeBase = Math.max(0, basePrice);
  const gstAmount = Math.round(safeBase * 0.18);
  const totalPrice = safeBase + gstAmount;
  const depositAmount = Math.round(totalPrice * 0.5);
  const balanceAmount = totalPrice - depositAmount;

  return {
    basePrice: safeBase,
    gstAmount,
    totalPrice,
    depositAmount,
    balanceAmount,
  };
}

/**
 * PDF Rule: "Accepting creates the event, requests the deposit, and moves the request to Booked."
 */
export function acceptAndScheduleQuote(
  overview: CompareRequestOverview,
  quoteId: string
): {
  updatedQuotes: QuoteComparisonItem[];
  acceptedQuote: QuoteComparisonItem;
  bookingStatus: 'Booked';
  depositRequested: number;
} {
  const acceptedQuote = overview.quotes.find((q) => q.id === quoteId);
  if (!acceptedQuote) {
    throw new Error(`Quote not found: ${quoteId}`);
  }

  const updatedQuotes: QuoteComparisonItem[] = overview.quotes.map((q) => {
    if (q.id === quoteId) {
      return { ...q, status: 'accepted' as const };
    }
    const nextStatus: 'pending' | 'declined' = q.status === 'pending' ? 'pending' : 'declined';
    return { ...q, status: nextStatus };
  });

  return {
    updatedQuotes,
    acceptedQuote: { ...acceptedQuote, status: 'accepted' as const },
    bookingStatus: 'Booked',
    depositRequested: acceptedQuote.depositAmount,
  };
}

/**
 * PDF Rule: "Declining asks for an optional reason that is shared with the provider."
 */
export function declineQuote(
  overview: CompareRequestOverview,
  quoteId: string,
  reason?: string
): QuoteComparisonItem[] {
  return overview.quotes.map((q) => {
    if (q.id === quoteId) {
      return {
        ...q,
        status: 'declined' as const,
        badgeLabel: reason ? `Declined (${reason})` : 'Declined',
      };
    }
    return q;
  });
}
