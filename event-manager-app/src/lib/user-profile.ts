/**
 * Partner / User Editable Profile Store & Validation
 * Pure TypeScript module (safe for Node.js test runner and React Native/Web).
 */

import type { ProviderProfileData } from './provider-profile';

export interface SocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  linkedin: string;
  whatsappNumber: string;
  twitter: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface ProfileServiceItem {
  id: string;
  title: string;
  priceRange: string;
  description: string;
}

export interface UserProfileData {
  // Read-only account metadata
  accountEmail: string;
  accountMobile: string;

  // Header & availability
  username: string;
  fullName: string;
  isAvailable: boolean;

  // Basic Information
  phoneNumbers: string[];
  contactEmail: string;
  website: string;

  // Profession Details
  vendorCategories: string[];
  professionTitle: string;
  bio: string;

  // Location
  address: string;
  areaLocality: string;
  city: string;
  state: string;
  pincode: string;

  // Social Links
  socialLinks: SocialLinks;

  // Collections
  portfolioItems: PortfolioItem[];
  certifications: CertificationItem[];
  services: ProfileServiceItem[];

  updatedAt: string;
}

export const AVAILABLE_VENDOR_CATEGORIES: string[] = [
  'Audio & Visual',
  'Event Production',
  'Stage & Lighting',
  'Photography & Video',
  'Catering & Hospitality',
  'Decor & Floral',
  'Live Entertainment',
  'Venue & Logistics',
];

export const PROFILE_STORAGE_KEY = 'user_profile:v1';

let inMemoryProfileCache: UserProfileData | null = null;

export function createDefaultUserProfile(
  accountEmail = 'partner@event.local',
  accountMobile = '',
  fullName = 'Northwind Events'
): UserProfileData {
  const defaultUsername =
    fullName
      .trim()
      .replace(/[^a-zA-Z0-9_]/g, '')
      .slice(0, 24) || 'NorthwindEvents';

  return {
    accountEmail,
    accountMobile,
    username: defaultUsername,
    fullName,
    isAvailable: true,
    phoneNumbers: [''],
    contactEmail: '',
    website: '',
    vendorCategories: ['Audio & Visual', 'Event Production'],
    professionTitle: 'Event Production & AV Partner',
    bio: 'Full-service corporate events, AV production, and live staging across Bengaluru.',
    address: '',
    areaLocality: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    socialLinks: {
      instagram: '',
      facebook: '',
      youtube: '',
      linkedin: '',
      whatsappNumber: '',
      twitter: '',
    },
    portfolioItems: [],
    certifications: [],
    services: [],
    updatedAt: new Date().toISOString(),
  };
}

export function getCachedUserProfile(): UserProfileData | null {
  return inMemoryProfileCache;
}

export function setCachedUserProfile(profile: UserProfileData): void {
  inMemoryProfileCache = profile;
}

export interface ProfileValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

function isValidOptionalUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed);
}

export function validateUserProfile(
  profile: UserProfileData
): ProfileValidationResult {
  const errors: Record<string, string> = {};

  const username = profile.username.trim();
  if (!username) {
    errors.username = 'Username is required.';
  } else if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
    errors.username =
      'Username must be 3-32 characters (letters, numbers, _, ., -).';
  }

  if (
    profile.contactEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.contactEmail.trim())
  ) {
    errors.contactEmail = 'Enter a valid contact email address.';
  }

  if (!isValidOptionalUrl(profile.website)) {
    errors.website = 'Website must start with http:// or https://';
  }

  if (
    profile.pincode.trim() &&
    !/^[0-9]{5,6}$/.test(profile.pincode.trim())
  ) {
    errors.pincode = 'Pincode must be 5 or 6 digits.';
  }

  const socialUrlFields: Array<[keyof SocialLinks, string]> = [
    ['instagram', 'Instagram'],
    ['facebook', 'Facebook'],
    ['youtube', 'YouTube'],
    ['linkedin', 'LinkedIn'],
    ['twitter', 'X (Twitter)'],
  ];
  for (const [key, label] of socialUrlFields) {
    if (!isValidOptionalUrl(profile.socialLinks[key])) {
      errors[`social_${key}`] = `${label} URL must start with http:// or https://`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function addPhoneNumber(profile: UserProfileData): UserProfileData {
  return {
    ...profile,
    phoneNumbers: [...profile.phoneNumbers, ''],
  };
}

export function updatePhoneNumber(
  profile: UserProfileData,
  index: number,
  value: string
): UserProfileData {
  const next = profile.phoneNumbers.map((p, idx) => (idx === index ? value : p));
  return { ...profile, phoneNumbers: next };
}

export function removePhoneNumber(
  profile: UserProfileData,
  index: number
): UserProfileData {
  if (profile.phoneNumbers.length <= 1) {
    return { ...profile, phoneNumbers: [''] };
  }
  return {
    ...profile,
    phoneNumbers: profile.phoneNumbers.filter((_, idx) => idx !== index),
  };
}

export function toggleVendorCategory(
  profile: UserProfileData,
  category: string
): UserProfileData {
  const exists = profile.vendorCategories.includes(category);
  return {
    ...profile,
    vendorCategories: exists
      ? profile.vendorCategories.filter((c) => c !== category)
      : [...profile.vendorCategories, category],
  };
}

export function addPortfolioItem(
  profile: UserProfileData,
  item: Omit<PortfolioItem, 'id'>
): UserProfileData {
  const title = item.title.trim();
  if (!title) return profile;
  const newItem: PortfolioItem = {
    id: `port-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    imageUrl: item.imageUrl.trim(),
    description: item.description.trim(),
  };
  return {
    ...profile,
    portfolioItems: [...profile.portfolioItems, newItem],
  };
}

export function removePortfolioItem(
  profile: UserProfileData,
  id: string
): UserProfileData {
  return {
    ...profile,
    portfolioItems: profile.portfolioItems.filter((item) => item.id !== id),
  };
}

export function addCertification(
  profile: UserProfileData,
  cert: Omit<CertificationItem, 'id'>
): UserProfileData {
  const name = cert.name.trim();
  if (!name) return profile;
  const newCert: CertificationItem = {
    id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    issuer: cert.issuer.trim(),
    year: cert.year.trim(),
  };
  return {
    ...profile,
    certifications: [...profile.certifications, newCert],
  };
}

export function removeCertification(
  profile: UserProfileData,
  id: string
): UserProfileData {
  return {
    ...profile,
    certifications: profile.certifications.filter((c) => c.id !== id),
  };
}

export function addProfileService(
  profile: UserProfileData,
  service: Omit<ProfileServiceItem, 'id'>
): UserProfileData {
  const title = service.title.trim();
  if (!title) return profile;
  const newService: ProfileServiceItem = {
    id: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    priceRange: service.priceRange.trim() || 'On request',
    description: service.description.trim(),
  };
  return {
    ...profile,
    services: [...profile.services, newService],
  };
}

export function removeProfileService(
  profile: UserProfileData,
  id: string
): UserProfileData {
  return {
    ...profile,
    services: profile.services.filter((s) => s.id !== id),
  };
}

export function getPublicProfileUrl(
  username: string,
  baseUrl = 'https://keystoneeventmgr-po52.vercel.app'
): string {
  const cleanHandle = encodeURIComponent(username.trim() || 'partner');
  return `${baseUrl.replace(/\/$/, '')}/provider-profile?id=me&handle=${cleanHandle}`;
}

export function toPublicProviderProfile(
  profile: UserProfileData
): ProviderProfileData {
  const displayName =
    profile.fullName.trim() || profile.username.trim() || 'Keystone Partner';
  const initial = displayName.charAt(0).toUpperCase() || 'K';
  const category =
    profile.vendorCategories[0] || profile.professionTitle || 'Event Partner';
  const locationParts = [profile.areaLocality, profile.city, profile.state]
    .map((s) => s.trim())
    .filter(Boolean);
  const locationSummary =
    locationParts.length > 0 ? locationParts.join(', ') : 'Bengaluru';

  const mappedServices =
    profile.services.length > 0
      ? profile.services.map((s) => {
          const numericMatch = s.priceRange.replace(/,/g, '').match(/\d+/);
          const startingPrice = numericMatch ? Number(numericMatch[0]) : 25000;
          return {
            id: s.id,
            name: s.title,
            durationText: s.description || s.priceRange,
            startingPrice,
          };
        })
      : [
          {
            id: 'srv-default',
            name: profile.professionTitle || 'Event Consultation',
            durationText: 'Custom package',
            startingPrice: 25000,
          },
        ];

  return {
    id: 'me',
    name: displayName,
    initial,
    verified: profile.isAvailable,
    category,
    regionsText: `${category} · ${locationSummary}`,
    rating: 4.8,
    bookingsCount: 24,
    typicalReplyTime: '2 hrs',
    repeatClientsPercentage: 40,
    isSaved: false,
    aboutText:
      profile.bio.trim() ||
      profile.professionTitle.trim() ||
      'Keystone verified event partner.',
    availability: [
      { dateStr: 'Today', fullDate: new Date().toISOString().slice(0, 10), isOpen: profile.isAvailable, dayLabel: 'Now' },
    ],
    services: mappedServices,
    trustSignals: {
      businessRegistration: 'Checked',
      gstin: profile.certifications.length > 0 ? 'Checked' : 'Pending',
      insurance: 'Not provided',
    },
    reviews: [],
  };
}
