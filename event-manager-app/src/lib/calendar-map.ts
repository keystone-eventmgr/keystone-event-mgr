/**
 * Calendar Map & Accessibility Guide Module
 * Designed for intuitive access by low-literacy and non-technical users.
 * Provides simplified location pins, direct navigation links, and venue contact actions.
 */

export interface MapEventLocation {
  id: string;
  title: string;
  client: string;
  category: string;
  date: string;
  dayLabel: string;
  startTime: string;
  endTime: string;
  venueName: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  // Percentage coordinates (0-100%) for canvas visual placement
  mapX: number;
  mapY: number;
  status: 'confirmed' | 'pending' | 'in_progress';
  icon: string;
  phone: string;
  notes: string;
  estimatedDriveTime: string;
  distanceKm: number;
}

export const SEED_MAP_LOCATIONS: MapEventLocation[] = [
  {
    id: 'loc-1',
    title: 'Offsite Stage & AV Setup',
    client: 'Orion Labs',
    category: 'Audiovisual (AV)',
    date: '2026-11-23',
    dayLabel: 'Mon 23',
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'Indiranagar Club Hall',
    address: '100 Feet Road, HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    lat: 12.9719,
    lng: 77.6412,
    mapX: 42,
    mapY: 38,
    status: 'confirmed',
    icon: '🎪',
    phone: '+91 98450 12345',
    notes: 'Enter via Gate 2 for equipment loading ramp. Stage backdrop setup.',
    estimatedDriveTime: '15 mins',
    distanceKm: 4.2,
  },
  {
    id: 'loc-2',
    title: 'Product Launch Audio Rigging',
    client: 'Kestrel Group',
    category: 'Sound & Lighting',
    date: '2026-11-24',
    dayLabel: 'Tue 24',
    startTime: '14:00',
    endTime: '17:00',
    venueName: 'The Leela Palace Convention',
    address: 'Old Airport Road, Kodihalli',
    city: 'Bengaluru',
    lat: 12.9606,
    lng: 77.6484,
    mapX: 58,
    mapY: 48,
    status: 'pending',
    icon: '🎤',
    phone: '+91 98765 43210',
    notes: 'Wireless microphone testing and main stage line-array sound check.',
    estimatedDriveTime: '22 mins',
    distanceKm: 6.8,
  },
  {
    id: 'loc-3',
    title: 'Site Inspection & Acoustic Check',
    client: 'Delta Freight',
    category: 'Planning & Strategy',
    date: '2026-11-25',
    dayLabel: 'Wed 25',
    startTime: '11:00',
    endTime: '13:00',
    venueName: 'Logistics Park Auditorium',
    address: 'Koramangala 4th Block, 80 Feet Road',
    city: 'Bengaluru',
    lat: 12.9352,
    lng: 77.6245,
    mapX: 35,
    mapY: 65,
    status: 'confirmed',
    icon: '🏢',
    phone: '+91 91234 56789',
    notes: 'Meet site supervisor Mr. Rao at the main reception desk.',
    estimatedDriveTime: '18 mins',
    distanceKm: 5.1,
  },
  {
    id: 'loc-4',
    title: 'Corporate Catering Tasting',
    client: 'Orion Labs',
    category: 'Catering Services',
    date: '2026-11-26',
    dayLabel: 'Thu 26',
    startTime: '14:00',
    endTime: '16:00',
    venueName: 'Grand Gourmet Dining Suite',
    address: 'MG Road, Central Business District (CBD)',
    city: 'Bengaluru',
    lat: 12.9754,
    lng: 77.6066,
    mapX: 25,
    mapY: 32,
    status: 'confirmed',
    icon: '🍽️',
    phone: '+91 98800 11223',
    notes: 'Menu walkthrough with corporate team for 200 pax banquet.',
    estimatedDriveTime: '12 mins',
    distanceKm: 3.0,
  },
  {
    id: 'loc-5',
    title: 'Summit Registration Kiosks',
    client: 'Conf. Co.',
    category: 'Registration & Ops',
    date: '2026-11-27',
    dayLabel: 'Fri 27',
    startTime: '09:00',
    endTime: '13:00',
    venueName: 'BIEC Exhibition Centre - Hall 3',
    address: 'Tumkur Road, Madavara Post',
    city: 'Bengaluru',
    lat: 13.0631,
    lng: 77.4764,
    mapX: 78,
    mapY: 20,
    status: 'confirmed',
    icon: '📋',
    phone: '+91 97410 99887',
    notes: 'Badge printing desks and queue stanchion barrier setup.',
    estimatedDriveTime: '45 mins',
    distanceKm: 18.5,
  },
];

/**
 * Generate a direct Google Maps navigation URL for a given venue and address.
 */
export function generateMapsNavigationUrl(venue: MapEventLocation): string {
  const query = encodeURIComponent(`${venue.venueName}, ${venue.address}, ${venue.city}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/**
 * Generate a phone call URL.
 */
export function generatePhoneCallUrl(phone: string): string {
  const sanitized = phone.replace(/[^0-9+]/g, '');
  return `tel:${sanitized}`;
}

/**
 * Filter map locations by query or status.
 */
export function filterMapLocations(
  locations: MapEventLocation[],
  filter: { search?: string; status?: 'all' | 'confirmed' | 'pending' } = {}
): MapEventLocation[] {
  return locations.filter((loc) => {
    if (filter.status && filter.status !== 'all' && loc.status !== filter.status) {
      return false;
    }
    if (filter.search && filter.search.trim().length > 0) {
      const q = filter.search.toLowerCase().trim();
      const match =
        loc.title.toLowerCase().includes(q) ||
        loc.venueName.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        loc.client.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}
