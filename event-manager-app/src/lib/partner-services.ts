/**
 * Partner Services Catalog & Weekly Availability Engine (Screen P9).
 * Pure TypeScript functions, safe for Node.js test runner and browser.
 */

export type BookingMode = 'Quote first' | 'Instant book';
export type ServiceListingStatus = 'Listed' | 'Draft';

export interface PartnerCatalogItem {
  id: string;
  name: string;
  pricing: string;
  typicalDuration: string;
  capacityOrDetails: string;
  bookingMode: BookingMode;
  leadTime: string;
  status: ServiceListingStatus;
}

export interface DayAvailability {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  enabled: boolean;
  openTime: string;
  closeTime: string;
}

export interface BlockedDateItem {
  id: string;
  date: string;
  reason: string;
}

/**
 * Initial 3 catalog services strictly matching PDF Screen P9 (Page 12)
 */
export const INITIAL_PARTNER_CATALOG: PartnerCatalogItem[] = [
  {
    id: 'cat-1',
    name: 'AV setup and technician',
    pricing: 'Starting at ₹96,000 per event',
    typicalDuration: '3 to 6 hours',
    capacityOrDetails: 'From ₹96,000 · 3 to 6 hours · up to 150 guests',
    bookingMode: 'Quote first',
    leadTime: 'At least 3 days',
    status: 'Listed',
  },
  {
    id: 'cat-2',
    name: 'Conference registration desk',
    pricing: 'Starting at ₹48,000 per day',
    typicalDuration: 'Full day (8 hours)',
    capacityOrDetails: 'From ₹48,000 per day · includes 2 staff',
    bookingMode: 'Instant book',
    leadTime: 'At least 2 days',
    status: 'Listed',
  },
  {
    id: 'cat-3',
    name: 'Catering coordination',
    pricing: 'Custom quote',
    typicalDuration: 'Variable based on menu',
    capacityOrDetails: 'Custom quote',
    bookingMode: 'Quote first',
    leadTime: 'At least 5 days',
    status: 'Draft',
  },
];

/**
 * Initial 7-day schedule strictly matching PDF Screen P9:
 * Mon–Fri: 09:00–18:00 (Open)
 * Sat–Sun: Closed (Disabled)
 */
export const INITIAL_WEEKLY_AVAILABILITY: DayAvailability[] = [
  { day: 'Mon', enabled: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Tue', enabled: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Wed', enabled: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Thu', enabled: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Fri', enabled: true, openTime: '09:00', closeTime: '18:00' },
  { day: 'Sat', enabled: false, openTime: 'Closed', closeTime: 'Closed' },
  { day: 'Sun', enabled: false, openTime: 'Closed', closeTime: 'Closed' },
];

export const INITIAL_BLOCKED_DATES: BlockedDateItem[] = [
  { id: 'blk-1', date: '2026-11-25', reason: 'Team offsite training' },
  { id: 'blk-2', date: '2026-12-25', reason: 'Public holiday / Christmas' },
];

/**
 * Checks whether a given date is available based on weekly schedule and blocked dates
 */
export function isPartnerAvailableOnDate(
  date: Date,
  schedule: DayAvailability[] = INITIAL_WEEKLY_AVAILABILITY,
  blockedDates: BlockedDateItem[] = INITIAL_BLOCKED_DATES
): { available: boolean; reason?: string } {
  const dateStr = date.toISOString().slice(0, 10);

  // Check explicit blocked dates
  const blocked = blockedDates.find((b) => b.date === dateStr);
  if (blocked) {
    return { available: false, reason: `Blocked: ${blocked.reason}` };
  }

  // Check day of week
  const dayNames: DayAvailability['day'][] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayName = dayNames[date.getDay()];
  const dayConfig = schedule.find((s) => s.day === dayName);

  if (!dayConfig || !dayConfig.enabled) {
    return { available: false, reason: `${dayName} is closed` };
  }

  return { available: true };
}

/**
 * Updates a service item in the catalog
 */
export function updateCatalogService(
  catalog: PartnerCatalogItem[],
  updated: PartnerCatalogItem
): PartnerCatalogItem[] {
  return catalog.map((item) => (item.id === updated.id ? updated : item));
}

/**
 * Adds a new service to the catalog
 */
export function addCatalogService(
  catalog: PartnerCatalogItem[],
  newItem: Omit<PartnerCatalogItem, 'id'>
): PartnerCatalogItem[] {
  const id = `cat-${Date.now()}`;
  return [...catalog, { ...newItem, id }];
}
