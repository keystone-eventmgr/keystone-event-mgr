/**
 * Screen P14: Public Provider Profile - Business Logic & Data Models
 * Wireframe reference: Screen P14 (Page 16 of Brightbook wireframes)
 * "Signal AV Co. Verified - Audio and visual · Bengaluru and Mysuru"
 * 
 * Header:
 * - Avatar: S
 * - Title: Signal AV Co. [Verified]
 * - Subtitle: Audio and visual · Bengaluru and Mysuru
 * - CTAs: [Request quote] | [Save partner] | [Message]
 * 
 * 3 Trust / Metric Stat Cards:
 * 1. Rating (sample): 4.6 (from 82 bookings)
 * 2. Typical reply time: 3 hrs
 * 3. Repeat clients: 38%
 * 
 * Sections:
 * - About: "Event AV and technical production for corporate briefings, launches, and conferences."
 * - Availability Snapshot: Dec 2, Dec 3, Dec 4 (highlighted/open), Dec 5, Dec 8
 * - Services:
 *   - AV setup and technician (3 to 6 hours) · From ₹96,000
 *   - Live streaming package (Up to 8 hours) · From ₹1,60,000
 * - Trust and verification:
 *   - Business registration: Checked
 *   - GSTIN: Checked
 *   - Insurance: Not provided
 * - Recent reviews:
 *   - Orion Labs: 5.0
 *   - Kestrel Group: 4.5
 * 
 * PDF Footnote:
 * "The profile is where Discovery cards lead. Trust signals (verification, reviews, response time)
 *  are surfaced because B2B buyers will check them before requesting a quote."
 */

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface ProviderProfileService {
  id: string;
  name: string;
  durationText: string;
  startingPrice: number;
}

export interface ProviderProfileReview {
  id: string;
  clientName: string;
  rating: number;
  comment: string;
  dateStr: string;
}

export interface AvailabilityPill {
  dateStr: string; // e.g. "Dec 4"
  fullDate: string; // "2026-12-04"
  isOpen: boolean;
  dayLabel: string; // "Wed"
}

export interface ProviderProfileData {
  id: string;
  name: string;
  initial: string;
  verified: boolean;
  category: string;
  regionsText: string;
  rating: number;
  bookingsCount: number;
  typicalReplyTime: string;
  repeatClientsPercentage: number;
  isSaved: boolean;
  aboutText: string;
  availability: AvailabilityPill[];
  services: ProviderProfileService[];
  trustSignals: {
    businessRegistration: 'Checked' | 'Pending' | 'Not provided';
    gstin: 'Checked' | 'Pending' | 'Not provided';
    insurance: 'Checked' | 'Pending' | 'Not provided';
  };
  reviews: ProviderProfileReview[];
}

export const SEED_SIGNAL_AV_PROFILE: ProviderProfileData = {
  id: 'prov-signal-av',
  name: 'Signal AV Co.',
  initial: 'S',
  verified: true,
  category: 'Audio and visual',
  regionsText: 'Audio and visual · Bengaluru and Mysuru',
  rating: 4.6,
  bookingsCount: 82,
  typicalReplyTime: '3 hrs',
  repeatClientsPercentage: 38,
  isSaved: false,
  aboutText:
    'Event AV and technical production for corporate briefings, launches, and conferences.',
  availability: [
    { dateStr: 'Dec 2', fullDate: '2026-12-02', isOpen: false, dayLabel: 'Wed' },
    { dateStr: 'Dec 3', fullDate: '2026-12-03', isOpen: false, dayLabel: 'Thu' },
    { dateStr: 'Dec 4', fullDate: '2026-12-04', isOpen: true, dayLabel: 'Fri' },
    { dateStr: 'Dec 5', fullDate: '2026-12-05', isOpen: false, dayLabel: 'Sat' },
    { dateStr: 'Dec 8', fullDate: '2026-12-08', isOpen: true, dayLabel: 'Tue' },
  ],
  services: [
    {
      id: 'srv-av-tech',
      name: 'AV setup and technician',
      durationText: '3 to 6 hours',
      startingPrice: 96000,
    },
    {
      id: 'srv-livestream',
      name: 'Live streaming package',
      durationText: 'Up to 8 hours',
      startingPrice: 160000,
    },
  ],
  trustSignals: {
    businessRegistration: 'Checked',
    gstin: 'Checked',
    insurance: 'Not provided',
  },
  reviews: [
    {
      id: 'rev-orion',
      clientName: 'Orion Labs',
      rating: 5.0,
      comment:
        'Flawless audio setup for our 120-person executive offsite. Clear communication and prompt arrival.',
      dateStr: 'Nov 14, 2026',
    },
    {
      id: 'rev-kestrel',
      clientName: 'Kestrel Group',
      rating: 4.5,
      comment:
        'Great equipment and knowledgeable technicians. Accommodated last-minute mic changes seamlessly.',
      dateStr: 'Oct 28, 2026',
    },
  ],
};

import {
  getCachedUserProfile,
  toPublicProviderProfile,
} from './user-profile.ts';

export function getProviderProfile(providerId?: string): ProviderProfileData {
  if (providerId === 'me') {
    const cached = getCachedUserProfile();
    if (cached) {
      return toPublicProviderProfile(cached);
    }
  }
  if (providerId === 'prov-clearstage') {
    return {
      ...SEED_SIGNAL_AV_PROFILE,
      id: 'prov-clearstage',
      name: 'Clearstage',
      initial: 'C',
      rating: 4.7,
      bookingsCount: 54,
      typicalReplyTime: '2 hrs',
      repeatClientsPercentage: 44,
      regionsText: 'Audio and visual · Bengaluru',
      aboutText:
        'High-power concert arrays, intelligent lighting, and staging production.',
      services: [
        {
          id: 'srv-cs-1',
          name: 'Stage Line Array & Lighting',
          durationText: '4 to 8 hours',
          startingPrice: 144000,
        },
      ],
    };
  }
  return SEED_SIGNAL_AV_PROFILE;
}

export function toggleSavePartnerProfile(
  profile: ProviderProfileData
): ProviderProfileData {
  return {
    ...profile,
    isSaved: !profile.isSaved,
  };
}
