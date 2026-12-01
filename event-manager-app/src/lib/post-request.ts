/**
 * Screen P3: Post a Request (4-Step Wizard) - Business Logic & Data Models
 * Wireframe reference: Screen P3 (Page 5 of Brightbook wireframes)
 * "Post a request - Draft saved 2 min ago"
 * 4 Steps: 1. Details | 2. Schedule and budget | 3. Audience | 4. Review
 * Live matching provider counter: "Matching providers: 18 public, 3 saved"
 */

export type PostRequestStep = 1 | 2 | 3 | 4;

export type AudienceType = 'saved_partners' | 'public_marketplace' | 'invite_only';

export interface PostRequestFormData {
  // Step 1: Details
  title: string;          // "AV setup for a 80-guest client briefing"
  category: string;       // "Audio and visual"
  notes: string;          // "Need projector, two wireless mics, and an on-site technician."
  attachments: { name: string; size: string }[];

  // Step 2: Schedule and budget
  date: string;           // "2026-12-04"
  dateDisplay: string;    // "Dec 4, 2026"
  startTime: string;      // "13:00"
  endTime: string;        // "17:00"
  location: string;       // "Bengaluru, Indiranagar"
  budgetMin: number;      // 120000
  budgetMax: number;      // 200000
  closesDate: string;     // "Nov 30, 2026"

  // Step 3: Audience
  audience: {
    savedPartners: boolean;
    publicMarketplace: boolean;
    inviteOnly: boolean;
  };
  invitedPartnerIds: string[];

  // Metadata
  draftSavedTimeText: string;
}

export interface MatchingProviderCount {
  publicCount: number;
  savedCount: number;
  totalCount: number;
}

export const REQUEST_CATEGORIES = [
  'Audio and visual',
  'Catering coordination',
  'Event planning & logistics',
  'Venue & staging',
  'Photography & videography',
  'Registration & ticketing',
] as const;

export const SEED_POST_REQUEST: PostRequestFormData = {
  title: 'AV setup for a 80-guest client briefing',
  category: 'Audio and visual',
  notes: 'Need projector, two wireless mics, and an on-site technician.',
  attachments: [
    { name: 'Venue plan.pdf', size: '1.4 MB' },
  ],
  date: '2026-12-04',
  dateDisplay: 'Dec 4, 2026',
  startTime: '13:00',
  endTime: '17:00',
  location: 'Bengaluru, Indiranagar',
  budgetMin: 120000,
  budgetMax: 200000,
  closesDate: 'Nov 30, 2026',
  audience: {
    savedPartners: true,
    publicMarketplace: true,
    inviteOnly: false,
  },
  invitedPartnerIds: [],
  draftSavedTimeText: 'Draft saved 2 min ago',
};

/**
 * Calculates live count of matching providers based on category, location, and audience.
 * PDF Page 5: "Matching providers: 18 public, 3 saved"
 */
export function calculateMatchingProviders(
  category: string,
  location: string,
  budgetMax: number
): MatchingProviderCount {
  // Base public & saved pools based on category & city
  let basePublic = 18;
  let baseSaved = 3;

  if (category === 'Catering coordination') {
    basePublic = 14;
    baseSaved = 2;
  } else if (category === 'Venue & staging') {
    basePublic = 22;
    baseSaved = 4;
  }

  // If budget is very constrained, fewer providers match
  if (budgetMax > 0 && budgetMax < 100000) {
    basePublic = Math.max(3, Math.round(basePublic * 0.5));
    baseSaved = Math.max(1, Math.round(baseSaved * 0.5));
  }

  return {
    publicCount: basePublic,
    savedCount: baseSaved,
    totalCount: basePublic + baseSaved,
  };
}

/**
 * Validate Step 1 (Details)
 */
export function validateStep1(form: PostRequestFormData): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!form.title.trim()) errors.title = 'Request title is required';
  if (!form.category.trim()) errors.category = 'Service category is required';
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate Step 2 (Schedule and Budget)
 */
export function validateStep2(form: PostRequestFormData): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!form.date.trim()) errors.date = 'Event date is required';
  if (!form.startTime.trim() || !form.endTime.trim()) errors.time = 'Time window is required';
  if (!form.location.trim()) errors.location = 'Location is required';
  if (form.budgetMin <= 0 || form.budgetMax <= 0 || form.budgetMin > form.budgetMax) {
    errors.budget = 'Please provide a valid budget range (Min ≤ Max)';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Validate Step 3 (Audience)
 */
export function validateStep3(form: PostRequestFormData): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const { savedPartners, publicMarketplace, inviteOnly } = form.audience;
  if (!savedPartners && !publicMarketplace && !inviteOnly) {
    errors.audience = 'Select at least one audience option to receive responses';
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}
