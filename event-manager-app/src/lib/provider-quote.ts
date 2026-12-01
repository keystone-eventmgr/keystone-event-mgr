/**
 * Screen P13: Provider View of a Request with Quote Form - Business Logic & Data Models
 * Wireframe reference: Screen P13 (Page 15 of Brightbook wireframes)
 * "AV setup for client briefing - Reply within 48 hours - Posted by Harbor Legal"
 * Real-time 18% GST calculation, calendar free/busy check, and ₹4,00,000 admin approval limit
 */

export interface ProviderRequestDetail {
  id: string;
  title: string;
  replyDeadline: string; // "Reply within 48 hours"
  closesDate: string;    // "Nov 30"
  requesterName: string; // "Harbor Legal"
  isVerifiedRequester: boolean;
  dateTime: string;      // "Dec 4, 13:00 – 17:00"
  date: string;          // "2026-12-04"
  startTime: string;     // "13:00"
  endTime: string;       // "17:00"
  location: string;      // "Indiranagar, Bengaluru"
  guestsCount: number;   // 80
  budgetMin: number;     // 120000
  budgetMax: number;     // 200000
  notes: string;         // "Projector, two wireless mics, on-site technician"
  files: { name: string; size: string; url: string }[];
}

export interface QuoteFormData {
  basePrice: number;        // Before GST, e.g. 152000
  includedItems: string[];  // ['Projector', '2 wireless mics', 'Technician']
  proposedTime: string;     // "Dec 4, 13:00 – 17:00"
  validityDays: number;     // 7 days
  message: string;          // "We can bring our own power strips and arrive an hour early for setup."
}

export interface QuoteFinancials {
  basePrice: number;
  gstRate: number;      // 0.18 (18%)
  gstAmount: number;    // e.g. 27360
  totalPrice: number;   // e.g. 179360
  requiresAdminApproval: boolean;
  approvalLimit: number; // 400000
}

export const ADMIN_APPROVAL_LIMIT = 400000; // ₹4,00,000

export const SEED_PROVIDER_REQUEST: ProviderRequestDetail = {
  id: 'req-harbor-80',
  title: 'AV setup for client briefing',
  replyDeadline: 'Reply within 48 hours',
  closesDate: 'Nov 30',
  requesterName: 'Harbor Legal',
  isVerifiedRequester: true,
  dateTime: 'Dec 4, 13:00 – 17:00',
  date: '2026-12-04',
  startTime: '13:00',
  endTime: '17:00',
  location: 'Indiranagar, Bengaluru',
  guestsCount: 80,
  budgetMin: 120000,
  budgetMax: 200000,
  notes: 'Projector, two wireless mics, on-site technician',
  files: [
    { name: 'Venue plan.pdf', size: '1.4 MB', url: '/files/venue-plan.pdf' },
  ],
};

export const INITIAL_QUOTE_FORM: QuoteFormData = {
  basePrice: 152000,
  includedItems: ['Projector', '2 wireless mics', 'Technician'],
  proposedTime: 'Dec 4, 13:00 – 17:00',
  validityDays: 7,
  message: 'We can bring our own power strips and arrive an hour early for setup.',
};

/**
 * Calculates 18% GST and total payable amount with approval limit verification.
 * PDF Page 15:
 * Price (before GST): ₹1,52,000
 * GST 18%: ₹27,360
 * Requester sees: ₹1,79,360
 * "Quotes above your approval limit of ₹4,00,000 go to an admin first."
 */
export function calculateQuoteFinancials(
  basePrice: number,
  approvalLimit: number = ADMIN_APPROVAL_LIMIT
): QuoteFinancials {
  const safeBase = Math.max(0, isNaN(basePrice) ? 0 : basePrice);
  const gstRate = 0.18;
  const gstAmount = Math.round(safeBase * gstRate);
  const totalPrice = safeBase + gstAmount;
  const requiresAdminApproval = totalPrice > approvalLimit;

  return {
    basePrice: safeBase,
    gstRate,
    gstAmount,
    totalPrice,
    requiresAdminApproval,
    approvalLimit,
  };
}

/**
 * Checks team calendar to confirm slot availability.
 * If there are no confirmed bookings overlapping date and time range, team is free.
 */
export function checkCalendarAvailability(
  date: string,
  startTime: string,
  endTime: string,
  existingBookings: { date: string; startTime: string; endTime: string; status: string }[] = []
): { isFree: boolean; conflictMessage?: string } {
  const parseMins = (t: string) => {
    const [h, m] = t.split(':').map((x) => parseInt(x, 10));
    return h * 60 + (m || 0);
  };

  const reqStart = parseMins(startTime);
  const reqEnd = parseMins(endTime);

  const conflict = existingBookings.find((b) => {
    if (b.date !== date || b.status === 'cancelled') return false;
    const bStart = parseMins(b.startTime);
    const bEnd = parseMins(b.endTime);
    return Math.max(reqStart, bStart) < Math.min(reqEnd, bEnd);
  });

  if (conflict) {
    return {
      isFree: false,
      conflictMessage: `Overlaps with booking (${conflict.startTime} – ${conflict.endTime})`,
    };
  }

  return {
    isFree: true,
  };
}

/**
 * Validate quote form inputs
 */
export function validateQuoteForm(form: QuoteFormData): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (form.basePrice <= 0) {
    errors.basePrice = 'Quote price must be greater than ₹0';
  }
  if (!form.includedItems || form.includedItems.length === 0) {
    errors.includedItems = 'At least one included item or service deliverable is required';
  }
  if (form.validityDays < 1) {
    errors.validityDays = 'Validity period must be at least 1 day';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
