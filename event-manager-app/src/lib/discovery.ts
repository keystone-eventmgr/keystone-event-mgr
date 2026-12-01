/**
 * Screen P8: Discovery - Business Logic & Data Models
 * Wireframe reference: Screen P8 (Page 10 of Brightbook wireframes)
 * "Discover - Providers | Open requests | Saved partners"
 * 
 * Filters:
 * - Search services, for example "AV setup"
 * - Categories: Audio and visual | Catering | Venues | Registration | Photography
 * - City / Location selector: "Bengaluru", "Mysuru", etc.
 * - Budget range: Any budget | Under ₹1,00,000 | ₹1,00,000 – ₹2,00,000 | Above ₹2,00,000
 * - Calendar Date Filter: "Available Dec 4" (uses provider calendar availability)
 * - Toggle: "Verified only"
 * 
 * Wireframe Providers:
 * 1. Signal AV Co. (Verified, 4.6 · 82 bookings, Audio and visual · Bengaluru, From ₹96,000, Request quote / Save)
 * 2. Clearstage (Verified, 4.7 · 54 bookings, Audio and visual · Bengaluru, From ₹1,44,000, Request quote / Save)
 * 3. Pixel and Pulse (4.3 · 19 bookings, Audio and visual · Mysuru, From ₹72,000, Saved, Request quote)
 * 
 * PDF Footnote:
 * "Filtering by availability on a date uses providers' calendars, which links discovery directly to the calendar.
 *  Saved partners get a shortcut when posting a request, supporting the hybrid public and trusted-partner model."
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export type DiscoveryMode = 'providers' | 'open_requests' | 'saved_partners';

export interface DiscoveryProvider {
  id: string;
  name: string;
  verified: boolean;
  rating: number;
  bookingsCount: number;
  category: string;
  location: string;
  city: string;
  startingPrice: number;
  isSaved: boolean;
  availableDates: string[]; // ISO string YYYY-MM-DD
  typicalReply: string;
  repeatClientsPercentage?: number;
  bio?: string;
}

export interface DiscoveryOpenRequest {
  id: string;
  title: string;
  category: string;
  city: string;
  budgetRange: string;
  dateStr: string;
  matchingProvidersCount: number;
  closesDate: string;
}

export interface DiscoveryFilterOptions {
  category?: string;
  city?: string;
  budgetMax?: number;
  availableDate?: string; // e.g. "2026-12-04"
  verifiedOnly?: boolean;
  searchQuery?: string;
  savedOnly?: boolean;
}

export const SEED_DISCOVERY_PROVIDERS: DiscoveryProvider[] = [
  {
    id: 'prov-signal-av',
    name: 'Signal AV Co.',
    verified: true,
    rating: 4.6,
    bookingsCount: 82,
    category: 'Audio and visual',
    location: 'Audio and visual · Bengaluru',
    city: 'Bengaluru',
    startingPrice: 96000,
    isSaved: false,
    availableDates: ['2026-12-04', '2026-12-05', '2026-12-06'],
    typicalReply: '3 hrs',
    repeatClientsPercentage: 74,
    bio: 'Premier commercial audio-visual engineering, high-lumen laser projectors, and digital wireless mics.',
  },
  {
    id: 'prov-clearstage',
    name: 'Clearstage',
    verified: true,
    rating: 4.7,
    bookingsCount: 54,
    category: 'Audio and visual',
    location: 'Audio and visual · Bengaluru',
    city: 'Bengaluru',
    startingPrice: 144000,
    isSaved: false,
    availableDates: ['2026-12-04', '2026-12-07'],
    typicalReply: '2 hrs',
    repeatClientsPercentage: 81,
    bio: 'Concert grade trussing, stage line arrays, dynamic LED backdrops, and dedicated broadcast sound masters.',
  },
  {
    id: 'prov-pixel-pulse',
    name: 'Pixel and Pulse',
    verified: false,
    rating: 4.3,
    bookingsCount: 19,
    category: 'Audio and visual',
    location: 'Audio and visual · Mysuru',
    city: 'Mysuru',
    startingPrice: 72000,
    isSaved: true,
    availableDates: ['2026-12-04', '2026-12-08'],
    typicalReply: '5 hrs',
    repeatClientsPercentage: 62,
    bio: 'Compact conference AV, hybrid zoom rooms, and cost-efficient sound reinforcement for regional events.',
  },
  {
    id: 'prov-grand-gourmet',
    name: 'Grand Gourmet Catering',
    verified: true,
    rating: 4.8,
    bookingsCount: 47,
    category: 'Catering',
    location: 'Catering · Bengaluru',
    city: 'Bengaluru',
    startingPrice: 85000,
    isSaved: false,
    availableDates: ['2026-12-04', '2026-12-09'],
    typicalReply: '1 hr',
    repeatClientsPercentage: 88,
    bio: 'Curated artisanal menus, live cocktail bars, and executive conference dining.',
  },
  {
    id: 'prov-grandspace',
    name: 'GrandSpace Staging & Venues',
    verified: true,
    rating: 4.8,
    bookingsCount: 39,
    category: 'Venues',
    location: 'Venues · Bengaluru',
    city: 'Bengaluru',
    startingPrice: 110000,
    isSaved: true,
    availableDates: ['2026-12-04', '2026-12-10'],
    typicalReply: '4 hrs',
    repeatClientsPercentage: 70,
    bio: 'Bespoke conference pavilions, acoustic room partition systems, and heavy power distribution.',
  },
  {
    id: 'prov-fastpass-reg',
    name: 'FastPass Event Registration',
    verified: true,
    rating: 4.9,
    bookingsCount: 65,
    category: 'Registration',
    location: 'Registration · Bengaluru',
    city: 'Bengaluru',
    startingPrice: 55000,
    isSaved: false,
    availableDates: ['2026-12-04', '2026-12-11'],
    typicalReply: '2 hrs',
    repeatClientsPercentage: 92,
    bio: 'QR check-in kiosks, on-demand RFID badge printing, and turnstile security flow control.',
  },
  {
    id: 'prov-photosnap',
    name: 'PhotoSnap Media Studios',
    verified: false,
    rating: 4.7,
    bookingsCount: 33,
    category: 'Photography',
    location: 'Photography · Bengaluru',
    city: 'Bengaluru',
    startingPrice: 65000,
    isSaved: false,
    availableDates: ['2026-12-04', '2026-12-12'],
    typicalReply: '3 hrs',
    repeatClientsPercentage: 68,
    bio: 'Multi-camera cinematic video capture, keynote photography, and real-time social reels.',
  },
];

export const SEED_DISCOVERY_OPEN_REQUESTS: DiscoveryOpenRequest[] = [
  {
    id: 'req-open-1',
    title: 'AV setup for an 80-guest client briefing',
    category: 'Audio and visual',
    city: 'Bengaluru',
    budgetRange: '₹1,20,000 – ₹2,00,000',
    dateStr: 'Dec 4, 2026',
    matchingProvidersCount: 18,
    closesDate: 'Nov 30, 2026',
  },
  {
    id: 'req-open-2',
    title: 'Executive offsite dinner & cocktail bar',
    category: 'Catering',
    city: 'Bengaluru',
    budgetRange: '₹1,50,000 – ₹2,50,000',
    dateStr: 'Dec 10, 2026',
    matchingProvidersCount: 14,
    closesDate: 'Dec 02, 2026',
  },
];

export const DISCOVERY_CATEGORIES = [
  'All',
  'Audio and visual',
  'Catering',
  'Venues',
  'Registration',
  'Photography',
];

export const DISCOVERY_CITIES = ['All Cities', 'Bengaluru', 'Mysuru', 'Mumbai', 'Delhi'];

export const BUDGET_FILTER_OPTIONS = [
  { label: 'Any budget', maxAmount: undefined },
  { label: 'Under ₹1,00,000', maxAmount: 100000 },
  { label: 'Under ₹1,50,000', maxAmount: 150000 },
  { label: 'Above ₹1,50,000', maxAmount: 9999999 },
];

/**
 * Filter discovery providers by search, category, city, budget, date availability, and verified toggle
 */
export function filterDiscoveryProviders(
  providers: DiscoveryProvider[],
  options: DiscoveryFilterOptions
): DiscoveryProvider[] {
  const q = (options.searchQuery || '').trim().toLowerCase();
  const cat = options.category && options.category !== 'All' ? options.category : null;
  const city = options.city && options.city !== 'All Cities' ? options.city : null;

  return providers.filter((prov) => {
    // Saved filter
    if (options.savedOnly && !prov.isSaved) return false;

    // Category filter
    if (cat && prov.category !== cat) return false;

    // City / Location filter
    if (city && prov.city !== city) return false;

    // Verified only filter
    if (options.verifiedOnly && !prov.verified) return false;

    // Budget filter
    if (options.budgetMax !== undefined) {
      if (options.budgetMax === 9999999) {
        if (prov.startingPrice < 150000) return false;
      } else {
        if (prov.startingPrice > options.budgetMax) return false;
      }
    }

    // Availability on date filter (calendar check)
    if (options.availableDate) {
      if (!prov.availableDates.includes(options.availableDate)) {
        return false;
      }
    }

    // Keyword search
    if (q) {
      const matchName = prov.name.toLowerCase().includes(q);
      const matchCat = prov.category.toLowerCase().includes(q);
      const matchLoc = prov.location.toLowerCase().includes(q);
      const matchBio = (prov.bio || '').toLowerCase().includes(q);
      if (!matchName && !matchCat && !matchLoc && !matchBio) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Toggle Save / Bookmark partner status
 * PDF: "Saved partners get a shortcut when posting a request, supporting the hybrid public and trusted-partner model."
 */
export function toggleSaveProvider(
  providerId: string,
  providers: DiscoveryProvider[]
): {
  updatedProviders: DiscoveryProvider[];
  targetProvider: DiscoveryProvider;
  isNowSaved: boolean;
} {
  const target = providers.find((p) => p.id === providerId);
  if (!target) {
    throw new Error(`Provider not found: ${providerId}`);
  }

  const isNowSaved = !target.isSaved;
  const updatedProviders = providers.map((p) =>
    p.id === providerId ? { ...p, isSaved: isNowSaved } : p
  );

  return {
    updatedProviders,
    targetProvider: { ...target, isSaved: isNowSaved },
    isNowSaved,
  };
}
