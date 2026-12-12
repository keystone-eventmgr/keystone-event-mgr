/**
 * Unified Supabase PostgreSQL CRUD Repository
 * Project: https://hcuohuhvrmrhhhaarkir.supabase.co
 *
 * Implements Create, Read, Update, Delete (CRUD) operations across all
 * Event Manager entities with automatic local workspace fallback so the app
 * remains responsive both online (live Postgres) and offline / pre-migration.
 */
import { supabase, isSupabaseEnabled, checkSupabaseConnection, type SupabaseHealthStatus } from './supabase.ts';
import type { AvailabilitySlot, Booking, ServiceRequest, User } from '../types/index.ts';
import {
  SEED_MAP_LOCATIONS,
  type MapEventLocation,
} from './calendar-map.ts';
import {
  SEED_RECEIVABLE_INVOICES,
  SEED_PAYABLE_INVOICES,
  type B2BInvoice,
  type PaymentLedgerMode,
} from './payments-ledger.ts';
import {
  SEED_MESSAGE_THREADS,
  type MessageThread,
  type ThreadMessage,
  type MessageAttachment,
} from './messages.ts';
import {
  SEED_NOTIFICATIONS,
  type NotificationItem,
} from './notifications.ts';
import {
  SEED_DISCOVERY_PROVIDERS,
  type DiscoveryProvider,
} from './discovery.ts';
import {
  SEED_COMPARE_REQUEST,
  calculateQuoteDepositBreakdown,
  type QuoteComparisonItem,
} from './quote-comparison.ts';
import {
  INITIAL_TEAM_MEMBERS,
  INITIAL_RECENT_ACTIVITY,
  type TeamMember,
  type AdminActivityItem,
  type AdminRole,
} from './admin.ts';
import {
  MASTER_SEED_CATEGORIES,
  MASTER_SEED_SUBCATEGORIES,
  PARTNER_SEED_CATEGORIES,
  PARTNER_SEED_SUBCATEGORIES,
  slugifyCategoryKey,
  type CategoryScope,
  type AdminCategoryRecord,
  type AdminSubcategoryRecord,
} from './admin-categories.ts';
import type { ConflictRecord, ConflictResolutionChoice } from './conflicts.ts';
import { generateNorthwindTestSeed } from './northwind-seed.ts';
import { DEFAULT_TIME_ZONE, zonedTimeToUtcDate } from './ics.ts';
import { syncBookingReminders } from './reminder-ladder.ts';

const NORTHWIND_EXTENDED_SEED = generateNorthwindTestSeed();

export interface StoredAvailabilitySlot extends AvailabilitySlot {
  id: string;
  userId: string;
}

export interface StoredReferralRecord {
  id: string;
  userId: string;
  referredEmail: string;
  referralCode: string;
  status: 'pending' | 'converted' | 'expired';
  rewardRate: number;
  creditsAwarded: number;
  createdAt: Date;
}

export interface ChatbotHistoryEntry {
  id: string;
  userId: string;
  sender: 'user' | 'assistant';
  message: string;
  intent?: string;
  actionSummary?: string;
  createdAt: Date;
}

export interface DatabaseSyncState {
  source: 'supabase' | 'local';
  lastSyncedAt?: string;
  lastError?: string;
}

const syncState: DatabaseSyncState = {
  source: isSupabaseEnabled() ? 'supabase' : 'local',
};

let supabaseBackoffUntil = 0;

const canUseRemote = (): boolean => isSupabaseEnabled() && Date.now() >= supabaseBackoffUntil;

const toISODate = (d: Date | string): string => {
  if (typeof d === 'string') return d.split('T')[0];
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const makeId = (prefix: string): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
};

function recordSupabaseResult(error: { message?: string } | null): boolean {
  if (!error) {
    supabaseBackoffUntil = 0;
    syncState.source = 'supabase';
    syncState.lastSyncedAt = new Date().toISOString();
    syncState.lastError = undefined;
    return true;
  }
  supabaseBackoffUntil = Date.now() + 30000;
  syncState.source = 'local';
  syncState.lastError = error.message || 'Supabase unavailable';
  return false;
}

// =============================================================================
// IN-MEMORY WORKSPACE CACHE (Initialized from seed data, kept synced with DB)
// =============================================================================

const localProfiles: User[] = [
  { id: 'user-001', email: 'partner@event.local', name: 'Alex Partner', phone: '+91 98450 11220', role: 'partner', referralCount: 0, tier: 'bronze', createdAt: new Date('2026-11-01') },
  { id: 'user-002', email: 'soundmaster@event.local', name: 'SoundMaster', phone: '+91 98450 33440', role: 'partner', referralCount: 12, tier: 'silver', createdAt: new Date('2026-10-15') },
  { id: 'user-003', email: 'admin@event.local', name: 'Admin User', phone: '+91 98450 99000', role: 'admin', referralCount: 45, tier: 'gold', createdAt: new Date('2026-09-01') },
];

let localAvailability: StoredAvailabilitySlot[] = [
  { id: 'slot-1', userId: 'user-001', date: new Date('2026-11-18T00:00:00'), startTime: '09:00', endTime: '12:00' },
  { id: 'slot-2', userId: 'user-001', date: new Date('2026-11-18T00:00:00'), startTime: '14:00', endTime: '17:00' },
  { id: 'slot-3', userId: 'user-001', date: new Date('2026-11-02T00:00:00'), startTime: '09:00', endTime: '14:00' },
  { id: 'slot-4', userId: 'user-001', date: new Date('2026-11-04T00:00:00'), startTime: '13:00', endTime: '18:00' },
  { id: 'slot-5', userId: 'user-001', date: new Date('2026-11-06T00:00:00'), startTime: '10:00', endTime: '16:00' },
  { id: 'slot-6', userId: 'user-001', date: new Date('2026-11-09T00:00:00'), startTime: '09:00', endTime: '17:00' },
  { id: 'slot-7', userId: 'user-001', date: new Date('2026-11-11T00:00:00'), startTime: '14:00', endTime: '18:00' },
  { id: 'slot-8', userId: 'user-001', date: new Date('2026-11-13T00:00:00'), startTime: '10:00', endTime: '15:00' },
  { id: 'slot-9', userId: 'user-001', date: new Date('2026-11-16T00:00:00'), startTime: '09:00', endTime: '13:00' },
  { id: 'slot-10', userId: 'user-001', date: new Date('2026-11-19T00:00:00'), startTime: '10:00', endTime: '16:00' },
  { id: 'slot-11', userId: 'user-001', date: new Date('2026-11-20T00:00:00'), startTime: '09:00', endTime: '12:00' },
  { id: 'slot-12', userId: 'user-001', date: new Date('2026-11-20T00:00:00'), startTime: '13:00', endTime: '18:00' },
  { id: 'slot-13', userId: 'user-001', date: new Date('2026-11-21T00:00:00'), startTime: '10:00', endTime: '15:00' },
  { id: 'slot-14', userId: 'user-001', date: new Date('2026-11-22T00:00:00'), startTime: '08:00', endTime: '17:00' },
  { id: 'slot-15', userId: 'user-001', date: new Date('2026-11-24T00:00:00'), startTime: '11:00', endTime: '18:00' },
  { id: 'slot-16', userId: 'user-001', date: new Date('2026-11-25T00:00:00'), startTime: '11:00', endTime: '16:00' },
  { id: 'slot-17', userId: 'user-001', date: new Date('2026-11-27T00:00:00'), startTime: '09:00', endTime: '14:00' },
  { id: 'slot-18', userId: 'user-001', date: new Date('2026-11-30T00:00:00'), startTime: '10:00', endTime: '16:00' },
  { id: 'slot-19', userId: 'user-002', date: new Date('2026-11-18T00:00:00'), startTime: '13:00', endTime: '18:00' },
  { id: 'slot-20', userId: 'user-002', date: new Date('2026-11-20T00:00:00'), startTime: '14:00', endTime: '18:00' },
  ...NORTHWIND_EXTENDED_SEED.availability,
];

let localBookings: Booking[] = [
  { id: 'b-init-1', providerId: 'user-001', partnerId: 'Venue A - Sound Stage', date: new Date('2026-11-18T00:00:00'), startTime: '10:00', endTime: '11:00', status: 'confirmed', totalAmount: 250, createdAt: new Date('2026-11-15'), updatedAt: new Date('2026-11-15') },
  { id: 'b-init-2', providerId: 'user-001', partnerId: 'Gala Events Co', date: new Date('2026-11-19T00:00:00'), startTime: '14:00', endTime: '15:00', status: 'confirmed', totalAmount: 200, createdAt: new Date('2026-11-16'), updatedAt: new Date('2026-11-16') },
  { id: 'b-init-3', providerId: 'user-001', partnerId: 'Metropolis Expo', date: new Date('2026-11-20T00:00:00'), startTime: '11:00', endTime: '12:00', status: 'confirmed', totalAmount: 300, createdAt: new Date('2026-11-17'), updatedAt: new Date('2026-11-17') },
  { id: 'b-init-4', providerId: 'user-001', partnerId: 'Apex Tech Summit', date: new Date('2026-11-22T00:00:00'), startTime: '09:00', endTime: '10:00', status: 'pending', totalAmount: 350, createdAt: new Date('2026-11-17'), updatedAt: new Date('2026-11-17') },
  { id: 'b-init-5', providerId: 'user-001', partnerId: 'Apex Summit Planning', date: new Date('2026-11-03T00:00:00'), startTime: '10:00', endTime: '12:00', status: 'confirmed', totalAmount: 350, createdAt: new Date('2026-11-01'), updatedAt: new Date('2026-11-01') },
  { id: 'b-init-6', providerId: 'user-001', partnerId: 'Metropolitan Grand Ballroom', date: new Date('2026-11-05T00:00:00'), startTime: '13:00', endTime: '16:00', status: 'confirmed', totalAmount: 450, createdAt: new Date('2026-11-02'), updatedAt: new Date('2026-11-02') },
  { id: 'b-init-7', providerId: 'user-001', partnerId: 'Skyline Pavilion VIP Reception', date: new Date('2026-11-08T00:00:00'), startTime: '18:00', endTime: '21:00', status: 'confirmed', totalAmount: 500, createdAt: new Date('2026-11-04'), updatedAt: new Date('2026-11-04') },
  { id: 'b-init-8', providerId: 'user-001', partnerId: 'Symphony Hall Audio Tuning', date: new Date('2026-11-11T00:00:00'), startTime: '14:00', endTime: '16:00', status: 'confirmed', totalAmount: 300, createdAt: new Date('2026-11-07'), updatedAt: new Date('2026-11-07') },
  { id: 'b-init-9', providerId: 'user-001', partnerId: 'Corporate Tech Expo Staging', date: new Date('2026-11-14T00:00:00'), startTime: '09:00', endTime: '13:00', status: 'confirmed', totalAmount: 600, createdAt: new Date('2026-11-10'), updatedAt: new Date('2026-11-10') },
  { id: 'b-init-10', providerId: 'user-001', partnerId: 'Horizon Arts Live Stream', date: new Date('2026-11-24T00:00:00'), startTime: '15:00', endTime: '18:00', status: 'confirmed', totalAmount: 450, createdAt: new Date('2026-11-19'), updatedAt: new Date('2026-11-19') },
  { id: 'b-init-11', providerId: 'user-001', partnerId: 'Annual Charity Gala Lighting', date: new Date('2026-11-27T00:00:00'), startTime: '17:00', endTime: '20:00', status: 'confirmed', totalAmount: 550, createdAt: new Date('2026-11-22'), updatedAt: new Date('2026-11-22') },
  ...NORTHWIND_EXTENDED_SEED.bookings,
];

let localRequests: ServiceRequest[] = [
  { id: 'req-098', providerId: 'user-001', requesterId: 'Prism Media Productions', serviceName: 'Concept & Creative Direction', category: 'Planning & Strategy', date: new Date('2026-11-04T00:00:00'), startTime: '10:00', endTime: '13:00', estimatedAmount: 450, status: 'open', message: 'Need creative direction and stage branding strategy for product reveal show.', type: 'incoming', createdAt: new Date('2026-11-02T09:00:00') },
  { id: 'req-099', providerId: 'user-001', requesterId: 'Downtown Arts Pavilion', serviceName: 'Space Design & Layout', category: 'Venue & Facilities', date: new Date('2026-11-07T00:00:00'), startTime: '14:00', endTime: '17:00', estimatedAmount: 600, status: 'open', message: 'Floor plan modeling and VIP lounge seating arrangement layout design.', type: 'incoming', createdAt: new Date('2026-11-04T11:00:00') },
  { id: 'req-100', providerId: 'user-001', requesterId: 'TechCorp Keynote Hub', serviceName: 'Power & Electrical Services', category: 'Venue & Facilities', date: new Date('2026-11-14T00:00:00'), startTime: '08:00', endTime: '12:00', estimatedAmount: 550, status: 'open', message: 'Generator load balancing and 3-phase power distribution for outdoor pavilions.', type: 'incoming', createdAt: new Date('2026-11-10T14:00:00') },
  { id: 'req-101', providerId: 'user-001', requesterId: 'Prism Media Productions', serviceName: 'Audiovisual (AV) Services', category: 'Technical & Audiovisual', date: new Date('2026-11-18T00:00:00'), startTime: '15:00', endTime: '17:00', estimatedAmount: 650, status: 'open', message: 'Need urgent setup of 3x2m 4K LED panels and SDI video feed routing for product launch keynote.', type: 'incoming', createdAt: new Date('2026-11-17T10:00:00') },
  { id: 'req-102', providerId: 'user-001', requesterId: 'Alex Partner', serviceName: 'Security Services', category: 'Registration & Operations', date: new Date('2026-11-18T00:00:00'), startTime: '18:00', endTime: '22:00', estimatedAmount: 400, status: 'accepted', message: 'Work order dispatched for 2 certified security personnel for evening VIP reception.', type: 'work_order', createdAt: new Date('2026-11-16T14:00:00') },
  { id: 'req-103', providerId: 'user-001', requesterId: 'Grand Hyatt Conference Center', serviceName: 'Sound & Lighting', category: 'Technical & Audiovisual', date: new Date('2026-11-19T00:00:00'), startTime: '11:00', endTime: '13:00', estimatedAmount: 550, status: 'open', message: 'Require 4 Shure ULX-D wireless handheld microphones and antenna distribution unit.', type: 'incoming', createdAt: new Date('2026-11-17T16:30:00') },
  { id: 'req-104', providerId: 'user-001', requesterId: 'Downtown Arts Pavilion', serviceName: 'Decorations & Styling', category: 'Venue & Facilities', date: new Date('2026-11-20T00:00:00'), startTime: '14:00', endTime: '16:00', estimatedAmount: 500, status: 'open', message: 'Stage drapery, custom floral arrangements, and ambient lighting accents for opening gala.', type: 'incoming', createdAt: new Date('2026-11-18T09:15:00') },
  { id: 'req-105', providerId: 'user-001', requesterId: 'Alex Partner', serviceName: 'Catering Services', category: 'Catering & Hospitality', date: new Date('2026-11-20T00:00:00'), startTime: '08:00', endTime: '11:00', estimatedAmount: 800, status: 'open', message: 'Work order placed for espresso machine rental and morning pastries for 80 attendees.', type: 'work_order', createdAt: new Date('2026-11-18T11:00:00') },
  { id: 'req-106', providerId: 'user-001', requesterId: 'Techstars Summit Group', serviceName: 'Live Streaming Services', category: 'Technical & Audiovisual', date: new Date('2026-11-22T00:00:00'), startTime: '15:00', endTime: '18:00', estimatedAmount: 450, status: 'open', message: '3-camera switcher operator needed for YouTube / LinkedIn live broadcast of pitch finals.', type: 'incoming', createdAt: new Date('2026-11-18T13:00:00') },
  { id: 'req-107', providerId: 'user-001', requesterId: 'Summit Global Events', serviceName: 'Event Planning', category: 'Planning & Strategy', date: new Date('2026-11-23T00:00:00'), startTime: '10:00', endTime: '14:00', estimatedAmount: 500, status: 'open', message: 'On-site lead producer needed to supervise timeline execution, stage cues, and VIP itineraries.', type: 'incoming', createdAt: new Date('2026-11-18T14:20:00') },
  { id: 'req-108', providerId: 'user-001', requesterId: 'Alex Partner', serviceName: 'Photography & Videography', category: 'Entertainment & Content', date: new Date('2026-11-24T00:00:00'), startTime: '16:00', endTime: '20:00', estimatedAmount: 450, status: 'open', message: 'Dispatched work order for 2 dedicated shooters for red carpet arrivals and awards ceremony.', type: 'work_order', createdAt: new Date('2026-11-18T15:00:00') },
  { id: 'req-109', providerId: 'user-001', requesterId: 'Metro Convention Bureau', serviceName: 'Teardown & Demobilization', category: 'Post-Event', date: new Date('2026-11-25T00:00:00'), startTime: '22:00', endTime: '23:00', estimatedAmount: 350, status: 'open', message: 'Overnight crew required for exhibition booth teardown, cabling unspooling, and venue handover.', type: 'incoming', createdAt: new Date('2026-11-18T16:00:00') },
  ...NORTHWIND_EXTENDED_SEED.requests,
];

let localProviders: DiscoveryProvider[] = [...SEED_DISCOVERY_PROVIDERS];
let localQuotes: QuoteComparisonItem[] = [...SEED_COMPARE_REQUEST.quotes];
let localReceivableInvoices: B2BInvoice[] = [...SEED_RECEIVABLE_INVOICES];
let localPayableInvoices: B2BInvoice[] = [...SEED_PAYABLE_INVOICES];
let localThreads: MessageThread[] = SEED_MESSAGE_THREADS.map(t => ({ ...t, messages: [...t.messages] }));
let localNotifications: NotificationItem[] = [...SEED_NOTIFICATIONS];
let localMapLocations: MapEventLocation[] = [...SEED_MAP_LOCATIONS];
let localTeamMembers: TeamMember[] = [...INITIAL_TEAM_MEMBERS];
let localActivityLogs: AdminActivityItem[] = [...INITIAL_RECENT_ACTIVITY];
let localReferrals: StoredReferralRecord[] = [
  { id: 'ref-1', userId: 'user-001', referredEmail: 'events@harborlegal.in', referralCode: 'USER-001-VIP1', status: 'converted', rewardRate: 0.05, creditsAwarded: 7600, createdAt: new Date('2026-11-10') },
  { id: 'ref-2', userId: 'user-002', referredEmail: 'audio@kestrelgroup.com', referralCode: 'USER-002-PRO2', status: 'pending', rewardRate: 0.10, creditsAwarded: 0, createdAt: new Date('2026-11-18') },
];
let localConflicts: ConflictRecord[] = [
  {
    id: 'conf-dec15',
    date: new Date('2026-12-15T00:00:00'),
    dateString: '2026-12-15',
    itemA: { id: 'internal-rehearsal', title: 'Rehearsal — Keynote', type: 'internal', startTime: '12:00', endTime: '13:00', location: 'Hall B', owner: 'JD', statusText: 'internal booking' },
    itemB: { id: 'req-catering-dec15', title: 'Catering delivery', type: 'request', startTime: '11:30', endTime: '12:45', location: 'Fork & Flame', owner: 'Fork & Flame', code: 'REQ-2052', statusText: 'response, not yet booked' },
    overlapMinutes: 45,
    overlapStart: '12:00',
    overlapEnd: '12:45',
    resolved: false,
  },
  {
    id: 'conf-nov18',
    date: new Date('2026-11-18T00:00:00'),
    dateString: '2026-11-18',
    itemA: { id: 'b-init-1', title: 'Venue A - Sound Stage Booking', type: 'booking', startTime: '10:00', endTime: '11:00', location: 'Main Sound Stage', owner: 'Venue A', code: 'BK-1001', statusText: 'confirmed' },
    itemB: { id: 'req-sound-nov18', title: 'Acoustic Calibration Session', type: 'internal', startTime: '10:30', endTime: '11:30', location: 'Main Sound Stage', owner: 'Alex Partner', code: 'INT-302', statusText: 'scheduled' },
    overlapMinutes: 30,
    overlapStart: '10:30',
    overlapEnd: '11:00',
    resolved: false,
  },
];
let localChatHistory: ChatbotHistoryEntry[] = [];
let localCategories: AdminCategoryRecord[] = [
  ...MASTER_SEED_CATEGORIES.map(c => ({ ...c })),
  ...PARTNER_SEED_CATEGORIES.map(c => ({ ...c })),
];
let localSubcategories: AdminSubcategoryRecord[] = [
  ...MASTER_SEED_SUBCATEGORIES.map(s => ({ ...s })),
  ...PARTNER_SEED_SUBCATEGORIES.map(s => ({ ...s })),
];
let activeWorkspaceUser: User = localProfiles[0];

// =============================================================================
// CRUD OPERATIONS
// =============================================================================

export const dbCrud = {
  getSyncState: (): DatabaseSyncState => ({ ...syncState }),
  getLocalCalendarSnapshot: (userId?: string) => ({
    availability: (userId ? localAvailability.filter(s => s.userId === userId) : [...localAvailability])
      .map(({ date, startTime, endTime }) => ({ date, startTime, endTime })),
    bookings: userId
      ? localBookings.filter(b => b.providerId === userId || b.partnerId === userId)
      : [...localBookings],
    requests: userId
      ? localRequests.filter(r => r.providerId === userId || r.requesterId === userId)
      : [...localRequests],
    conflicts: localConflicts.map(c => ({ ...c })),
  }),
  checkHealth: async (): Promise<SupabaseHealthStatus> => {
    const status = await checkSupabaseConnection();
    supabaseBackoffUntil = status.tablesReady ? 0 : Date.now() + 30000;
    syncState.source = status.tablesReady ? 'supabase' : 'local';
    return status;
  },
  getWorkspaceUsers: (): User[] => [...localProfiles],
  getActiveWorkspaceUser: (): User => activeWorkspaceUser,
  setActiveWorkspaceUser: (user: User): void => {
    activeWorkspaceUser = user;
  },

  // --- PROFILES ---
  listProfiles: async (): Promise<User[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('profiles').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((p: Record<string, unknown>) => ({
          id: String(p.id),
          email: String(p.email),
          name: String(p.name || 'Partner'),
          phone: p.phone ? String(p.phone) : undefined,
          role: (p.role as 'partner' | 'admin') || 'partner',
          referralCount: Number(p.referral_count || 0),
          tier: (p.tier as 'bronze' | 'silver' | 'gold') || 'bronze',
          createdAt: new Date(String(p.created_at || new Date().toISOString())),
        }));
      }
    }
    return [...localProfiles];
  },

  // --- AVAILABILITY SLOTS (CRUD) ---
  listAvailability: async (userId: string): Promise<StoredAvailabilitySlot[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase
        .from('availability_slots')
        .select('*')
        .eq('user_id', userId);
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((s: Record<string, unknown>) => ({
          id: String(s.id),
          userId: String(s.user_id),
          date: new Date(`${String(s.date).split('T')[0]}T00:00:00`),
          startTime: String(s.start_time),
          endTime: String(s.end_time),
        }));
      }
    }
    return localAvailability.filter(s => s.userId === userId);
  },

  setAvailabilityForUser: async (userId: string, slots: AvailabilitySlot[]): Promise<void> => {
    localAvailability = [
      ...localAvailability.filter(s => s.userId !== userId),
      ...slots.map((s, idx) => ({ id: `slot_${userId}_${idx}_${Date.now()}`, userId, ...s })),
    ];
    if (canUseRemote()) {
      await supabase.from('availability_slots').delete().eq('user_id', userId);
      if (slots.length > 0) {
        const { error } = await supabase.from('availability_slots').insert(
          slots.map((s, idx) => ({
            id: `slot_${userId}_${idx}_${Date.now()}`,
            user_id: userId,
            date: toISODate(s.date),
            start_time: s.startTime,
            end_time: s.endTime,
          }))
        );
        recordSupabaseResult(error);
      }
    }
  },

  createAvailabilitySlot: async (
    userId: string,
    slot: AvailabilitySlot
  ): Promise<StoredAvailabilitySlot> => {
    const newSlot: StoredAvailabilitySlot = {
      id: makeId('slot'),
      userId,
      date: slot.date instanceof Date ? slot.date : new Date(`${toISODate(slot.date)}T00:00:00`),
      startTime: slot.startTime,
      endTime: slot.endTime,
    };
    localAvailability.push(newSlot);

    if (canUseRemote()) {
      const { error } = await supabase.from('availability_slots').insert({
        id: newSlot.id,
        user_id: userId,
        date: toISODate(newSlot.date),
        start_time: newSlot.startTime,
        end_time: newSlot.endTime,
      });
      recordSupabaseResult(error);
    }
    return newSlot;
  },

  deleteAvailabilitySlot: async (
    userId: string,
    dateOrId: Date | string,
    startTime?: string
  ): Promise<boolean> => {
    const before = localAvailability.length;
    if (typeof dateOrId === 'string' && !startTime) {
      localAvailability = localAvailability.filter(s => s.id !== dateOrId);
      if (canUseRemote()) {
        const { error } = await supabase.from('availability_slots').delete().eq('id', dateOrId);
        recordSupabaseResult(error);
      }
      return localAvailability.length < before;
    }

    const targetIso = toISODate(dateOrId);
    localAvailability = localAvailability.filter(
      s => !(s.userId === userId && toISODate(s.date) === targetIso && (!startTime || s.startTime === startTime))
    );
    if (canUseRemote()) {
      let query = supabase.from('availability_slots').delete().eq('user_id', userId).eq('date', targetIso);
      if (startTime) query = query.eq('start_time', startTime);
      const { error } = await query;
      recordSupabaseResult(error);
    }
    return localAvailability.length < before;
  },

  // --- BOOKINGS (CRUD) ---
  listBookings: async (userId?: string): Promise<Booking[]> => {
    if (canUseRemote()) {
      const query = userId
        ? supabase.from('bookings').select('*').or(`provider_id.eq.${userId},partner_id.eq.${userId}`)
        : supabase.from('bookings').select('*');
      const { data, error } = await query.order('date', { ascending: true });
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((b: Record<string, unknown>) => ({
          id: String(b.id),
          providerId: String(b.provider_id),
          partnerId: String(b.partner_id),
          date: new Date(`${String(b.date).split('T')[0]}T00:00:00`),
          startTime: String(b.start_time),
          endTime: String(b.end_time),
          status: (b.status as Booking['status']) || 'pending',
          totalAmount: Number(b.total_amount || 0),
          referralId: b.referral_id ? String(b.referral_id) : undefined,
          createdAt: new Date(String(b.created_at || new Date().toISOString())),
          updatedAt: new Date(String(b.updated_at || new Date().toISOString())),
        }));
      }
    }
    if (!userId) return [...localBookings];
    return localBookings.filter(b => b.providerId === userId || b.partnerId === userId);
  },

  createBooking: async (
    input: Omit<Booking, 'id' | 'status' | 'createdAt' | 'updatedAt'> & { status?: Booking['status'] }
  ): Promise<Booking> => {
    const id = makeId('b');
    const dateObj = input.date instanceof Date ? input.date : new Date(`${toISODate(input.date)}T00:00:00`);
    const timeZone = input.timeZone || DEFAULT_TIME_ZONE;
    const startAtUtc = input.startAtUtc || zonedTimeToUtcDate(dateObj, input.startTime, timeZone).toISOString();
    const endAtUtc = input.endAtUtc || zonedTimeToUtcDate(dateObj, input.endTime, timeZone).toISOString();
    const icsUid = input.icsUid || `booking-${id}@keystoneeventmgr.app`;
    const newBooking: Booking = {
      id,
      providerId: input.providerId,
      partnerId: input.partnerId,
      date: dateObj,
      startTime: input.startTime,
      endTime: input.endTime,
      status: input.status || 'pending',
      totalAmount: input.totalAmount,
      referralId: input.referralId,
      timeZone,
      startAtUtc,
      endAtUtc,
      icsUid,
      sequence: input.sequence ?? 0,
      title: input.title || input.partnerId,
      location: input.location,
      organizerName: input.organizerName,
      organizerEmail: input.organizerEmail,
      checklist: input.checklist,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    localBookings.push(newBooking);

    if (canUseRemote()) {
      const { error } = await supabase.from('bookings').insert({
        id: newBooking.id,
        provider_id: newBooking.providerId,
        partner_id: newBooking.partnerId,
        title: newBooking.title,
        location: newBooking.location ?? null,
        date: toISODate(newBooking.date),
        start_time: newBooking.startTime,
        end_time: newBooking.endTime,
        time_zone: newBooking.timeZone,
        start_at_utc: newBooking.startAtUtc,
        end_at_utc: newBooking.endAtUtc,
        ics_uid: newBooking.icsUid,
        sequence: newBooking.sequence,
        status: newBooking.status,
        total_amount: newBooking.totalAmount,
        referral_id: newBooking.referralId ?? null,
      });
      recordSupabaseResult(error);
    }
    void syncBookingReminders(newBooking);
    return newBooking;
  },

  updateBooking: async (
    bookingId: string,
    patch: Partial<Pick<Booking, 'date' | 'startTime' | 'endTime' | 'status' | 'totalAmount' | 'partnerId' | 'timeZone' | 'location' | 'title' | 'mutedReminders'>>
  ): Promise<Booking | null> => {
    let updated: Booking | null = null;
    localBookings = localBookings.map(b => {
      if (b.id === bookingId) {
        const nextDate = patch.date
          ? patch.date instanceof Date
            ? patch.date
            : new Date(`${toISODate(patch.date)}T00:00:00`)
          : b.date;
        const nextStart = patch.startTime || b.startTime;
        const nextEnd = patch.endTime || b.endTime;
        const nextTz = patch.timeZone || b.timeZone || DEFAULT_TIME_ZONE;
        updated = {
          ...b,
          ...patch,
          date: nextDate,
          timeZone: nextTz,
          startAtUtc: zonedTimeToUtcDate(nextDate, nextStart, nextTz).toISOString(),
          endAtUtc: zonedTimeToUtcDate(nextDate, nextEnd, nextTz).toISOString(),
          icsUid: b.icsUid || `booking-${b.id}@keystoneeventmgr.app`,
          sequence: (b.sequence ?? 0) + 1,
          updatedAt: new Date(),
        };
        return updated;
      }
      return b;
    });

    if (canUseRemote()) {
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.date) dbPatch.date = toISODate(patch.date);
      if (patch.startTime) dbPatch.start_time = patch.startTime;
      if (patch.endTime) dbPatch.end_time = patch.endTime;
      if (patch.status) dbPatch.status = patch.status;
      if (patch.totalAmount !== undefined) dbPatch.total_amount = patch.totalAmount;
      if (patch.partnerId) dbPatch.partner_id = patch.partnerId;
      const updatedBooking = updated as Booking | null;
      if (updatedBooking) {
        dbPatch.sequence = updatedBooking.sequence;
        dbPatch.start_at_utc = updatedBooking.startAtUtc;
        dbPatch.end_at_utc = updatedBooking.endAtUtc;
        dbPatch.time_zone = updatedBooking.timeZone;
      }

      const { error } = await supabase.from('bookings').update(dbPatch).eq('id', bookingId);
      recordSupabaseResult(error);
    }
    if (updated) {
      void syncBookingReminders(updated);
    }
    return updated;
  },

  deleteBooking: async (bookingId: string, hardDelete = false): Promise<boolean> => {
    if (hardDelete) {
      const before = localBookings.length;
      localBookings = localBookings.filter(b => b.id !== bookingId);
      if (canUseRemote()) {
        const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
        recordSupabaseResult(error);
      }
      return localBookings.length < before;
    }
    const updated = await dbCrud.updateBooking(bookingId, { status: 'cancelled' });
    return updated !== null;
  },

  // --- SERVICE REQUESTS & WORK ORDERS (CRUD) ---
  listRequests: async (userId?: string): Promise<ServiceRequest[]> => {
    if (canUseRemote()) {
      const query = userId
        ? supabase.from('service_requests').select('*').or(`provider_id.eq.${userId},requester_id.eq.${userId}`)
        : supabase.from('service_requests').select('*');
      const { data, error } = await query.order('date', { ascending: true });
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          bookingId: r.booking_id ? String(r.booking_id) : undefined,
          providerId: String(r.provider_id),
          requesterId: String(r.requester_id),
          serviceName: String(r.service_name),
          category: r.category ? String(r.category) : undefined,
          date: new Date(`${String(r.date).split('T')[0]}T00:00:00`),
          startTime: r.start_time ? String(r.start_time) : undefined,
          endTime: r.end_time ? String(r.end_time) : undefined,
          estimatedAmount: Number(r.estimated_amount || 0),
          status: (r.status as ServiceRequest['status']) || 'open',
          message: String(r.message || ''),
          type: (r.type as 'incoming' | 'work_order') || 'incoming',
          createdAt: new Date(String(r.created_at || new Date().toISOString())),
          respondedAt: r.responded_at ? new Date(String(r.responded_at)) : undefined,
        }));
      }
    }
    if (!userId) return [...localRequests];
    return localRequests.filter(r => r.providerId === userId || r.requesterId === userId);
  },

  createRequest: async (
    order: Omit<ServiceRequest, 'id' | 'status' | 'createdAt'>
  ): Promise<ServiceRequest> => {
    const newReq: ServiceRequest = {
      ...order,
      id: makeId(order.type === 'work_order' ? 'wo' : 'req'),
      status: 'open',
      type: order.type || 'work_order',
      date: order.date instanceof Date ? order.date : new Date(`${toISODate(order.date)}T00:00:00`),
      createdAt: new Date(),
    };
    localRequests.push(newReq);

    if (canUseRemote()) {
      const { error } = await supabase.from('service_requests').insert({
        id: newReq.id,
        provider_id: newReq.providerId,
        requester_id: newReq.requesterId,
        service_name: newReq.serviceName,
        category: newReq.category ?? null,
        date: toISODate(newReq.date),
        start_time: newReq.startTime ?? null,
        end_time: newReq.endTime ?? null,
        estimated_amount: newReq.estimatedAmount,
        status: newReq.status,
        message: newReq.message,
        type: newReq.type,
      });
      recordSupabaseResult(error);
    }
    return newReq;
  },

  updateRequest: async (
    requestId: string,
    patch: Partial<Pick<ServiceRequest, 'status' | 'bookingId' | 'message' | 'estimatedAmount' | 'startTime' | 'endTime'>>
  ): Promise<ServiceRequest | null> => {
    let updated: ServiceRequest | null = null;
    localRequests = localRequests.map(r => {
      if (r.id === requestId) {
        updated = {
          ...r,
          ...patch,
          respondedAt: patch.status ? new Date() : r.respondedAt,
        };
        return updated;
      }
      return r;
    });

    if (canUseRemote()) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.status) {
        dbPatch.status = patch.status;
        dbPatch.responded_at = new Date().toISOString();
      }
      if (patch.bookingId) dbPatch.booking_id = patch.bookingId;
      if (patch.message !== undefined) dbPatch.message = patch.message;
      if (patch.estimatedAmount !== undefined) dbPatch.estimated_amount = patch.estimatedAmount;
      if (patch.startTime !== undefined) dbPatch.start_time = patch.startTime;
      if (patch.endTime !== undefined) dbPatch.end_time = patch.endTime;

      const { error } = await supabase.from('service_requests').update(dbPatch).eq('id', requestId);
      recordSupabaseResult(error);
    }
    return updated;
  },

  deleteRequest: async (requestId: string): Promise<boolean> => {
    const before = localRequests.length;
    localRequests = localRequests.filter(r => r.id !== requestId);
    if (canUseRemote()) {
      const { error } = await supabase.from('service_requests').delete().eq('id', requestId);
      recordSupabaseResult(error);
    }
    return localRequests.length < before;
  },

  // --- SERVICE PROVIDERS (CRUD) ---
  listProviders: async (): Promise<DiscoveryProvider[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('service_providers').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((p: Record<string, unknown>) => ({
          id: String(p.id),
          name: String(p.name),
          verified: Boolean(p.verified),
          rating: Number(p.rating || 4.5),
          bookingsCount: Number(p.bookings_count || 0),
          category: String(p.category || 'Audio and visual'),
          location: String(p.location || p.city || 'Bengaluru'),
          city: String(p.city || 'Bengaluru'),
          startingPrice: Number(p.starting_price || 0),
          isSaved: Boolean(p.is_saved),
          availableDates: Array.isArray(p.available_dates) ? (p.available_dates as string[]) : [],
          typicalReply: String(p.typical_reply || '3 hrs'),
          repeatClientsPercentage: Number(p.repeat_clients_percentage || 70),
          bio: p.bio ? String(p.bio) : undefined,
        }));
      }
    }
    return [...localProviders];
  },

  toggleSaveProvider: async (providerId: string): Promise<DiscoveryProvider | null> => {
    let target: DiscoveryProvider | null = null;
    localProviders = localProviders.map(p => {
      if (p.id === providerId || p.name.toLowerCase().includes(providerId.toLowerCase())) {
        target = { ...p, isSaved: !p.isSaved };
        return target;
      }
      return p;
    });
    if (target && canUseRemote()) {
      const matched = target as DiscoveryProvider;
      const { error } = await supabase
        .from('service_providers')
        .update({ is_saved: matched.isSaved })
        .eq('id', matched.id);
      recordSupabaseResult(error);
    }
    return target;
  },

  // --- QUOTES (CRUD) ---
  listQuotes: async (): Promise<QuoteComparisonItem[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('quotes').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((q: Record<string, unknown>) => ({
          id: String(q.id),
          providerName: String(q.provider_name),
          isSavedPartner: Boolean(q.is_saved_partner),
          price: Number(q.base_price || 0),
          gstAmount: Number(q.gst_amount || 0),
          totalPrice: Number(q.total_price || 0),
          depositAmount: Number(q.deposit_amount || 0),
          inclusionsText: String(q.inclusions_text || ''),
          availabilityText: `available ${String(q.proposed_date || 'Dec 4')}`,
          rating: 4.8,
          proposedDate: String(q.proposed_date || 'Dec 4'),
          proposedTime: String(q.proposed_time || '13:00 – 17:00'),
          hasTimeDifference: false,
          status: (q.status as QuoteComparisonItem['status']) || 'available',
          badgeLabel: q.badge_label ? String(q.badge_label) : undefined,
        }));
      }
    }
    return [...localQuotes];
  },

  createQuote: async (params: {
    requestId?: string;
    providerName: string;
    clientName: string;
    basePrice: number;
    proposedDate?: string;
    proposedTime?: string;
    inclusionsText?: string;
  }): Promise<QuoteComparisonItem & { requiresAdminApproval: boolean }> => {
    const breakdown = calculateQuoteDepositBreakdown(params.basePrice);
    const requiresAdminApproval = breakdown.totalPrice > 400000;
    const item: QuoteComparisonItem = {
      id: makeId('q'),
      providerName: params.providerName,
      isSavedPartner: true,
      price: breakdown.basePrice,
      gstAmount: breakdown.gstAmount,
      totalPrice: breakdown.totalPrice,
      depositAmount: breakdown.depositAmount,
      inclusionsText: params.inclusionsText || 'Includes technician & setup',
      availabilityText: `available ${params.proposedDate || 'Dec 4'}`,
      rating: 4.8,
      proposedDate: params.proposedDate || 'Dec 4',
      proposedTime: params.proposedTime || '13:00 – 17:00',
      hasTimeDifference: false,
      status: requiresAdminApproval ? 'pending' : 'available',
      badgeLabel: requiresAdminApproval ? 'Admin approval' : 'Quote sent',
    };
    localQuotes.unshift(item);

    if (canUseRemote()) {
      const { error } = await supabase.from('quotes').insert({
        id: item.id,
        request_id: params.requestId || 'req-briefing-av-80',
        provider_name: item.providerName,
        client_name: params.clientName,
        is_saved_partner: true,
        base_price: item.price,
        gst_amount: item.gstAmount,
        total_price: item.totalPrice,
        deposit_amount: item.depositAmount,
        inclusions_text: item.inclusionsText,
        proposed_date: item.proposedDate,
        proposed_time: item.proposedTime,
        requires_admin_approval: requiresAdminApproval,
        status: requiresAdminApproval ? 'awaiting_admin' : 'available',
        badge_label: item.badgeLabel,
      });
      recordSupabaseResult(error);
    }

    return { ...item, requiresAdminApproval };
  },

  // --- CONFLICTS (CRUD) ---
  listConflicts: async (): Promise<ConflictRecord[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('conflicts').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((c: Record<string, unknown>) => ({
          id: String(c.id),
          date: new Date(`${String(c.date_string)}T00:00:00`),
          dateString: String(c.date_string),
          itemA: c.item_a as ConflictRecord['itemA'],
          itemB: c.item_b as ConflictRecord['itemB'],
          overlapMinutes: Number(c.overlap_minutes || 0),
          overlapStart: String(c.overlap_start),
          overlapEnd: String(c.overlap_end),
          resolved: Boolean(c.resolved),
          resolutionChoice: c.resolution_choice as ConflictResolutionChoice | undefined,
          resolvedAt: c.resolved_at ? new Date(String(c.resolved_at)) : undefined,
        }));
      }
    }
    return [...localConflicts];
  },

  resolveConflict: async (
    conflictId: string,
    choice: ConflictResolutionChoice
  ): Promise<ConflictRecord | null> => {
    let target: ConflictRecord | null = null;
    localConflicts = localConflicts.map(c => {
      if (c.id === conflictId) {
        target = { ...c, resolved: true, resolutionChoice: choice, resolvedAt: new Date() };
        return target;
      }
      return c;
    });
    if (target && canUseRemote()) {
      const { error } = await supabase
        .from('conflicts')
        .update({
          resolved: true,
          resolution_choice: choice,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', conflictId);
      recordSupabaseResult(error);
    }
    return target;
  },

  // --- INVOICES (CRUD) ---
  listInvoices: async (mode: PaymentLedgerMode = 'receivable'): Promise<B2BInvoice[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('mode', mode)
        .order('created_at', { ascending: false });
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((inv: Record<string, unknown>) => ({
          id: String(inv.id),
          partyName: String(inv.party_name),
          eventName: String(inv.event_name),
          dueDate: String(inv.due_date),
          amount: Number(inv.amount || 0),
          status: (inv.status as B2BInvoice['status']) || 'draft',
          remindedAt: inv.reminded_at ? String(inv.reminded_at) : undefined,
          createdAt: String(inv.created_at_label || 'Today'),
          eventId: inv.event_id ? String(inv.event_id) : undefined,
          notes: inv.notes ? String(inv.notes) : undefined,
        }));
      }
    }
    return mode === 'receivable' ? [...localReceivableInvoices] : [...localPayableInvoices];
  },

  createInvoice: async (
    mode: PaymentLedgerMode,
    params: { partyName: string; eventName: string; dueDate: string; amount: number; notes?: string }
  ): Promise<B2BInvoice> => {
    const existing = mode === 'receivable' ? localReceivableInvoices : localPayableInvoices;
    const prefix = mode === 'receivable' ? '#' : '#PAY-';
    const nextNum = (mode === 'receivable' ? 1048 : 306) + existing.length;
    const created: B2BInvoice = {
      id: `${prefix}${nextNum}`,
      partyName: params.partyName,
      eventName: params.eventName,
      dueDate: params.dueDate,
      amount: params.amount,
      status: 'draft',
      createdAt: 'Today',
      notes: params.notes,
    };
    if (mode === 'receivable') {
      localReceivableInvoices.unshift(created);
    } else {
      localPayableInvoices.unshift(created);
    }

    if (canUseRemote()) {
      const { error } = await supabase.from('invoices').insert({
        id: created.id,
        mode,
        party_name: created.partyName,
        event_name: created.eventName,
        due_date: created.dueDate,
        amount: created.amount,
        status: created.status,
        notes: created.notes ?? null,
        created_at_label: created.createdAt,
      });
      recordSupabaseResult(error);
    }
    return created;
  },

  updateInvoice: async (
    invoiceId: string,
    patch: Partial<Pick<B2BInvoice, 'status' | 'remindedAt' | 'amount' | 'dueDate'>>
  ): Promise<B2BInvoice | null> => {
    let found: B2BInvoice | null = null;
    const updateList = (list: B2BInvoice[]) =>
      list.map(inv => {
        if (inv.id.toLowerCase() === invoiceId.toLowerCase() || inv.id.replace('#', '') === invoiceId.replace('#', '')) {
          found = { ...inv, ...patch };
          return found;
        }
        return inv;
      });
    localReceivableInvoices = updateList(localReceivableInvoices);
    localPayableInvoices = updateList(localPayableInvoices);

    if (found && canUseRemote()) {
      const matched = found as B2BInvoice;
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.status) dbPatch.status = patch.status;
      if (patch.remindedAt !== undefined) dbPatch.reminded_at = patch.remindedAt;
      if (patch.amount !== undefined) dbPatch.amount = patch.amount;
      if (patch.dueDate !== undefined) dbPatch.due_date = patch.dueDate;

      const { error } = await supabase.from('invoices').update(dbPatch).eq('id', matched.id);
      recordSupabaseResult(error);
    }
    return found;
  },

  deleteInvoice: async (invoiceId: string): Promise<boolean> => {
    const normalize = (id: string) => id.replace(/^#/, '').toLowerCase();
    const targetNorm = normalize(invoiceId);
    const beforeTotal = localReceivableInvoices.length + localPayableInvoices.length;
    const match = [...localReceivableInvoices, ...localPayableInvoices].find(
      inv => normalize(inv.id) === targetNorm
    );
    localReceivableInvoices = localReceivableInvoices.filter(inv => normalize(inv.id) !== targetNorm);
    localPayableInvoices = localPayableInvoices.filter(inv => normalize(inv.id) !== targetNorm);

    if (match && canUseRemote()) {
      const { error } = await supabase.from('invoices').delete().eq('id', match.id);
      recordSupabaseResult(error);
    }
    return localReceivableInvoices.length + localPayableInvoices.length < beforeTotal;
  },

  // --- MESSAGE THREADS & MESSAGES (CRUD) ---
  listThreads: async (): Promise<MessageThread[]> => {
    if (canUseRemote()) {
      const { data: threadsData, error: thErr } = await supabase.from('message_threads').select('*');
      if (recordSupabaseResult(thErr) && threadsData && threadsData.length > 0) {
        const { data: msgsData } = await supabase
          .from('thread_messages')
          .select('*')
          .order('created_at', { ascending: true });
        return threadsData.map((t: Record<string, unknown>) => ({
          id: String(t.id),
          contactName: String(t.contact_name),
          contextTitle: String(t.context_title),
          contextLinkText: String(t.context_link_text || ''),
          contextRoute: String(t.context_route || '/(auth)/calendar'),
          category: (t.category as 'Events' | 'Requests') || 'Events',
          unreadCount: Number(t.unread_count || 0),
          statusBadge: t.status_badge ? String(t.status_badge) : undefined,
          statusStyle: (t.status_style as MessageThread['statusStyle']) || 'confirmed',
          messages: (msgsData || [])
            .filter((m: Record<string, unknown>) => String(m.thread_id) === String(t.id))
            .map((m: Record<string, unknown>) => ({
              id: String(m.id),
              senderName: String(m.sender_name),
              isYou: Boolean(m.is_you),
              timestamp: String(m.timestamp_label),
              text: String(m.text),
              attachment: (m.attachment as MessageAttachment) || undefined,
            })),
        }));
      }
    }
    return localThreads.map(t => ({ ...t, messages: [...t.messages] }));
  },

  sendMessage: async (
    threadIdOrContact: string,
    text: string,
    attachment?: MessageAttachment
  ): Promise<{ thread: MessageThread; message: ThreadMessage }> => {
    const q = threadIdOrContact.toLowerCase();
    let target = localThreads.find(
      t => t.id.toLowerCase() === q || t.contactName.toLowerCase().includes(q)
    );
    if (!target) {
      target = {
        id: makeId('th'),
        contactName: threadIdOrContact,
        contextTitle: 'Direct Conversation',
        contextLinkText: `Linked to: ${threadIdOrContact}`,
        contextRoute: '/(auth)/messages',
        category: 'Requests',
        unreadCount: 0,
        statusBadge: 'Active',
        statusStyle: 'confirmed',
        messages: [],
      };
      localThreads.unshift(target);
      if (canUseRemote()) {
        await supabase.from('message_threads').insert({
          id: target.id,
          contact_name: target.contactName,
          context_title: target.contextTitle,
          context_link_text: target.contextLinkText,
          context_route: target.contextRoute,
          category: target.category,
          unread_count: 0,
          status_badge: target.statusBadge,
          status_style: target.statusStyle,
        });
      }
    }

    const msg: ThreadMessage = {
      id: makeId('msg'),
      senderName: 'Northwind Events',
      isYou: true,
      timestamp: 'Just now',
      text: text.trim(),
      attachment,
    };
    target.messages.push(msg);

    if (canUseRemote()) {
      const { error } = await supabase.from('thread_messages').insert({
        id: msg.id,
        thread_id: target.id,
        sender_name: msg.senderName,
        is_you: true,
        timestamp_label: msg.timestamp,
        text: msg.text,
        attachment: attachment ?? null,
      });
      recordSupabaseResult(error);
    }
    return { thread: target, message: msg };
  },

  markThreadRead: async (threadId: string): Promise<void> => {
    localThreads = localThreads.map(t => (t.id === threadId ? { ...t, unreadCount: 0 } : t));
    if (canUseRemote()) {
      const { error } = await supabase
        .from('message_threads')
        .update({ unread_count: 0 })
        .eq('id', threadId);
      recordSupabaseResult(error);
    }
  },

  // --- NOTIFICATIONS (CRUD) ---
  listNotifications: async (): Promise<NotificationItem[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('notifications').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((n: Record<string, unknown>) => ({
          id: String(n.id),
          title: String(n.title),
          subtitle: String(n.subtitle || ''),
          timestamp: String(n.timestamp_label || 'Now'),
          dateGroup: (n.date_group as NotificationItem['dateGroup']) || 'Today',
          category: (n.category as NotificationItem['category']) || 'events',
          actionType: (n.action_type as NotificationItem['actionType']) || 'none',
          actionLabel: String(n.action_label || ''),
          isActionable: Boolean(n.is_actionable),
          isUnread: Boolean(n.is_unread),
          targetRoute: String(n.target_route || '/calendar'),
        }));
      }
    }
    return [...localNotifications];
  },

  markNotificationsRead: async (id?: string): Promise<NotificationItem[]> => {
    localNotifications = localNotifications.map(n => (!id || n.id === id ? { ...n, isUnread: false } : n));
    if (canUseRemote()) {
      const query = id
        ? supabase.from('notifications').update({ is_unread: false }).eq('id', id)
        : supabase.from('notifications').update({ is_unread: false }).eq('is_unread', true);
      const { error } = await query;
      recordSupabaseResult(error);
    }
    return [...localNotifications];
  },

  // --- MAP LOCATIONS / VENUES (CRUD) ---
  listMapLocations: async (): Promise<MapEventLocation[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('map_locations').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((m: Record<string, unknown>) => ({
          id: String(m.id),
          title: String(m.title),
          client: String(m.client),
          category: String(m.category || 'Venue'),
          date: String(m.date),
          dayLabel: String(m.day_label || m.date),
          startTime: String(m.start_time || '10:00'),
          endTime: String(m.end_time || '13:00'),
          venueName: String(m.venue_name),
          address: String(m.address),
          city: String(m.city || 'Bengaluru'),
          lat: Number(m.lat || 12.9716),
          lng: Number(m.lng || 77.5946),
          mapX: Number(m.map_x || 50),
          mapY: Number(m.map_y || 50),
          status: (m.status as MapEventLocation['status']) || 'confirmed',
          icon: String(m.icon || '📍'),
          phone: String(m.phone || '+91 98450 00000'),
          notes: String(m.notes || ''),
          estimatedDriveTime: String(m.estimated_drive_time || '20 mins'),
          distanceKm: Number(m.distance_km || 5.0),
        }));
      }
    }
    return [...localMapLocations];
  },

  createMapLocation: async (
    params: Pick<MapEventLocation, 'title' | 'client' | 'venueName' | 'address' | 'city' | 'date'> &
      Partial<MapEventLocation>
  ): Promise<MapEventLocation> => {
    const loc: MapEventLocation = {
      id: makeId('loc'),
      title: params.title,
      client: params.client,
      category: params.category || 'Venue & Facilities',
      date: params.date,
      dayLabel: params.dayLabel || params.date,
      startTime: params.startTime || '10:00',
      endTime: params.endTime || '14:00',
      venueName: params.venueName,
      address: params.address,
      city: params.city || 'Bengaluru',
      lat: params.lat ?? 12.9716,
      lng: params.lng ?? 77.5946,
      mapX: params.mapX ?? 50,
      mapY: params.mapY ?? 50,
      status: params.status || 'confirmed',
      icon: params.icon || '📍',
      phone: params.phone || '+91 98450 12345',
      notes: params.notes || 'Added via assistant',
      estimatedDriveTime: params.estimatedDriveTime || '20 mins',
      distanceKm: params.distanceKm ?? 5.5,
    };
    localMapLocations.push(loc);

    if (canUseRemote()) {
      const { error } = await supabase.from('map_locations').insert({
        id: loc.id,
        title: loc.title,
        client: loc.client,
        category: loc.category,
        date: loc.date,
        day_label: loc.dayLabel,
        start_time: loc.startTime,
        end_time: loc.endTime,
        venue_name: loc.venueName,
        address: loc.address,
        city: loc.city,
        lat: loc.lat,
        lng: loc.lng,
        map_x: loc.mapX,
        map_y: loc.mapY,
        status: loc.status,
        icon: loc.icon,
        phone: loc.phone,
        notes: loc.notes,
        estimated_drive_time: loc.estimatedDriveTime,
        distance_km: loc.distanceKm,
      });
      recordSupabaseResult(error);
    }
    return loc;
  },

  deleteMapLocation: async (locationId: string): Promise<boolean> => {
    const before = localMapLocations.length;
    localMapLocations = localMapLocations.filter(l => l.id !== locationId);
    if (canUseRemote()) {
      const { error } = await supabase.from('map_locations').delete().eq('id', locationId);
      recordSupabaseResult(error);
    }
    return localMapLocations.length < before;
  },

  // --- REFERRALS (CRUD) ---
  listReferrals: async (userId?: string): Promise<StoredReferralRecord[]> => {
    if (canUseRemote()) {
      const query = userId
        ? supabase.from('referrals').select('*').eq('user_id', userId)
        : supabase.from('referrals').select('*');
      const { data, error } = await query;
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((r: Record<string, unknown>) => ({
          id: String(r.id),
          userId: String(r.user_id),
          referredEmail: String(r.referred_email),
          referralCode: String(r.referral_code || ''),
          status: (r.status as StoredReferralRecord['status']) || 'pending',
          rewardRate: Number(r.reward_rate || 0.05),
          creditsAwarded: Number(r.credits_awarded || 0),
          createdAt: new Date(String(r.created_at || new Date().toISOString())),
        }));
      }
    }
    return userId ? localReferrals.filter(r => r.userId === userId) : [...localReferrals];
  },

  createReferral: async (userId: string, referredEmail: string): Promise<StoredReferralRecord> => {
    const code = `${userId.slice(0, 8).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const record: StoredReferralRecord = {
      id: makeId('ref'),
      userId,
      referredEmail,
      referralCode: code,
      status: 'pending',
      rewardRate: 0.05,
      creditsAwarded: 0,
      createdAt: new Date(),
    };
    localReferrals.push(record);
    if (canUseRemote()) {
      const { error } = await supabase.from('referrals').insert({
        id: record.id,
        user_id: userId,
        referred_email: referredEmail,
        referral_code: code,
        status: 'pending',
        reward_rate: 0.05,
        credits_awarded: 0,
      });
      recordSupabaseResult(error);
    }
    return record;
  },

  // --- ADMIN TEAM & ACTIVITY LOGS (CRUD) ---
  listTeamMembers: async (): Promise<TeamMember[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('admin_team_members').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((m: Record<string, unknown>) => ({
          id: String(m.id),
          name: String(m.name),
          email: String(m.email),
          role: (m.role as AdminRole) || 'Scheduler',
          lastActive: String(m.last_active || 'Just now'),
          status: (m.status as 'Active' | 'Invited') || 'Invited',
        }));
      }
    }
    return [...localTeamMembers];
  },

  createTeamMember: async (
    name: string,
    email: string,
    role: AdminRole = 'Scheduler'
  ): Promise<TeamMember> => {
    const member: TeamMember = {
      id: makeId('tm'),
      name,
      email,
      role,
      lastActive: 'Invited just now',
      status: 'Invited',
    };
    localTeamMembers.push(member);
    if (canUseRemote()) {
      const { error } = await supabase.from('admin_team_members').insert({
        id: member.id,
        name: member.name,
        email: member.email,
        role: member.role,
        last_active: member.lastActive,
        status: member.status,
      });
      recordSupabaseResult(error);
    }
    return member;
  },

  updateTeamMemberRole: async (idOrName: string, role: AdminRole): Promise<TeamMember | null> => {
    const q = idOrName.toLowerCase();
    let updated: TeamMember | null = null;
    localTeamMembers = localTeamMembers.map(m => {
      if (m.id.toLowerCase() === q || m.name.toLowerCase().includes(q) || m.email.toLowerCase() === q) {
        updated = { ...m, role };
        return updated;
      }
      return m;
    });
    if (updated && canUseRemote()) {
      const matched = updated as TeamMember;
      const { error } = await supabase
        .from('admin_team_members')
        .update({ role })
        .eq('id', matched.id);
      recordSupabaseResult(error);
    }
    return updated;
  },

  deleteTeamMember: async (idOrName: string): Promise<boolean> => {
    const q = idOrName.toLowerCase();
    const target = localTeamMembers.find(
      m => m.id.toLowerCase() === q || m.name.toLowerCase().includes(q) || m.email.toLowerCase() === q
    );
    if (!target) return false;
    localTeamMembers = localTeamMembers.filter(m => m.id !== target.id);
    if (canUseRemote()) {
      const { error } = await supabase.from('admin_team_members').delete().eq('id', target.id);
      recordSupabaseResult(error);
    }
    return true;
  },

  listActivityLogs: async (): Promise<AdminActivityItem[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase.from('admin_activity_logs').select('*');
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((a: Record<string, unknown>) => ({
          id: String(a.id),
          member: String(a.member),
          action: String(a.action),
          time: String(a.time_label),
          category: (a.category as AdminActivityItem['category']) || 'Booking',
          beforeValue: a.before_value ? String(a.before_value) : undefined,
          afterValue: a.after_value ? String(a.after_value) : undefined,
          affectedEntity: a.affected_entity ? String(a.affected_entity) : undefined,
        }));
      }
    }
    return [...localActivityLogs];
  },

  logActivity: async (
    entry: Omit<AdminActivityItem, 'id' | 'time'>
  ): Promise<AdminActivityItem> => {
    const item: AdminActivityItem = {
      ...entry,
      id: makeId('act'),
      time: 'Just now',
    };
    localActivityLogs.unshift(item);
    if (canUseRemote()) {
      const { error } = await supabase.from('admin_activity_logs').insert({
        id: item.id,
        member: item.member,
        action: item.action,
        time_label: item.time,
        category: item.category,
        before_value: item.beforeValue ?? null,
        after_value: item.afterValue ?? null,
        affected_entity: item.affectedEntity ?? null,
      });
      recordSupabaseResult(error);
    }
    return item;
  },

  // --- CHATBOT HISTORY (CRUD) ---
  listChatHistory: async (userId: string): Promise<ChatbotHistoryEntry[]> => {
    if (canUseRemote()) {
      const { data, error } = await supabase
        .from('chatbot_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      if (recordSupabaseResult(error) && data) {
        return data.map((c: Record<string, unknown>) => ({
          id: String(c.id),
          userId: String(c.user_id),
          sender: (c.sender as 'user' | 'assistant') || 'assistant',
          message: String(c.message),
          intent: c.intent ? String(c.intent) : undefined,
          actionSummary: c.action_summary ? String(c.action_summary) : undefined,
          createdAt: new Date(String(c.created_at || new Date().toISOString())),
        }));
      }
    }
    return localChatHistory.filter(c => c.userId === userId);
  },

  appendChatHistory: async (
    userId: string,
    sender: 'user' | 'assistant',
    message: string,
    intent?: string,
    actionSummary?: string
  ): Promise<ChatbotHistoryEntry> => {
    const entry: ChatbotHistoryEntry = {
      id: makeId('chat'),
      userId,
      sender,
      message,
      intent,
      actionSummary,
      createdAt: new Date(),
    };
    localChatHistory.push(entry);
    if (canUseRemote()) {
      const { error } = await supabase.from('chatbot_history').insert({
        id: entry.id,
        user_id: userId,
        sender,
        message,
        intent: intent ?? null,
        action_summary: actionSummary ?? null,
      });
      recordSupabaseResult(error);
    }
    return entry;
  },

  clearChatHistory: async (userId: string): Promise<void> => {
    localChatHistory = localChatHistory.filter(c => c.userId !== userId);
    if (canUseRemote()) {
      const { error } = await supabase.from('chatbot_history').delete().eq('user_id', userId);
      recordSupabaseResult(error);
    }
  },

  // --- ADMIN CATEGORIES & SUB-CATEGORIES (CRUD, STRICT MASTER vs PARTNER ISOLATION) ---
  listCategories: async (
    scope: CategoryScope,
    ownerId?: string
  ): Promise<AdminCategoryRecord[]> => {
    if (canUseRemote()) {
      let query = supabase
        .from('service_categories')
        .select('*')
        .eq('scope', scope)
        .order('sort_order', { ascending: true });
      if (scope === 'partner' && ownerId) {
        query = query.eq('owner_id', ownerId);
      }
      const { data, error } = await query;
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((c: Record<string, unknown>) => ({
          id: String(c.id),
          scope: (c.scope as CategoryScope) || scope,
          ownerId: String(c.owner_id || 'platform'),
          key: String(c.key),
          title: String(c.title),
          icon: String(c.icon || '📁'),
          description: String(c.description || ''),
          isActive: Boolean(c.is_active),
          sortOrder: Number(c.sort_order || 1),
          createdAt: new Date(String(c.created_at || new Date().toISOString())),
          updatedAt: new Date(String(c.updated_at || new Date().toISOString())),
        }));
      }
    }
    return localCategories
      .filter(c => c.scope === scope && (!ownerId || scope === 'master' || c.ownerId === ownerId))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  createCategory: async (params: {
    scope: CategoryScope;
    ownerId?: string;
    title: string;
    icon?: string;
    description?: string;
    isActive?: boolean;
  }): Promise<AdminCategoryRecord> => {
    const scope = params.scope;
    const ownerId = scope === 'master' ? 'platform' : params.ownerId || 'user-001';
    const existingCount = localCategories.filter(c => c.scope === scope).length;
    const created: AdminCategoryRecord = {
      id: makeId(scope === 'master' ? 'mcat' : 'pcat'),
      scope,
      ownerId,
      key: slugifyCategoryKey(params.title),
      title: params.title.trim(),
      icon: params.icon?.trim() || (scope === 'master' ? '🗂️' : '🏷️'),
      description: params.description?.trim() || '',
      isActive: params.isActive ?? true,
      sortOrder: existingCount + 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    localCategories.push(created);

    if (canUseRemote()) {
      const { error } = await supabase.from('service_categories').insert({
        id: created.id,
        scope: created.scope,
        owner_id: created.ownerId,
        key: created.key,
        title: created.title,
        icon: created.icon,
        description: created.description,
        is_active: created.isActive,
        sort_order: created.sortOrder,
      });
      recordSupabaseResult(error);
    }
    return created;
  },

  updateCategory: async (
    categoryId: string,
    scope: CategoryScope,
    patch: Partial<Pick<AdminCategoryRecord, 'title' | 'icon' | 'description' | 'isActive' | 'sortOrder'>>
  ): Promise<AdminCategoryRecord | null> => {
    let updated: AdminCategoryRecord | null = null;
    localCategories = localCategories.map(c => {
      if (c.id === categoryId && c.scope === scope) {
        updated = {
          ...c,
          ...patch,
          key: patch.title ? slugifyCategoryKey(patch.title) : c.key,
          updatedAt: new Date(),
        };
        return updated;
      }
      return c;
    });

    if (!updated) return null;

    if (canUseRemote()) {
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.title !== undefined) {
        dbPatch.title = patch.title.trim();
        dbPatch.key = slugifyCategoryKey(patch.title);
      }
      if (patch.icon !== undefined) dbPatch.icon = patch.icon;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.isActive !== undefined) dbPatch.is_active = patch.isActive;
      if (patch.sortOrder !== undefined) dbPatch.sort_order = patch.sortOrder;

      const { error } = await supabase
        .from('service_categories')
        .update(dbPatch)
        .eq('id', categoryId)
        .eq('scope', scope);
      recordSupabaseResult(error);
    }
    return updated;
  },

  deleteCategory: async (categoryId: string, scope: CategoryScope): Promise<boolean> => {
    const match = localCategories.find(c => c.id === categoryId && c.scope === scope);
    if (!match) return false;
    localCategories = localCategories.filter(c => !(c.id === categoryId && c.scope === scope));
    localSubcategories = localSubcategories.filter(s => !(s.categoryId === categoryId && s.scope === scope));

    if (canUseRemote()) {
      const { error } = await supabase
        .from('service_categories')
        .delete()
        .eq('id', categoryId)
        .eq('scope', scope);
      recordSupabaseResult(error);
    }
    return true;
  },

  listSubcategories: async (
    scope: CategoryScope,
    categoryId?: string
  ): Promise<AdminSubcategoryRecord[]> => {
    if (canUseRemote()) {
      let query = supabase
        .from('service_subcategories')
        .select('*')
        .eq('scope', scope)
        .order('name', { ascending: true });
      if (categoryId) query = query.eq('category_id', categoryId);
      const { data, error } = await query;
      if (recordSupabaseResult(error) && data && data.length > 0) {
        return data.map((s: Record<string, unknown>) => ({
          id: String(s.id),
          categoryId: String(s.category_id),
          scope: (s.scope as CategoryScope) || scope,
          ownerId: String(s.owner_id || 'platform'),
          name: String(s.name),
          description: String(s.description || ''),
          defaultBudget: Number(s.default_budget || 0),
          isActive: Boolean(s.is_active),
          createdAt: new Date(String(s.created_at || new Date().toISOString())),
          updatedAt: new Date(String(s.updated_at || new Date().toISOString())),
        }));
      }
    }
    return localSubcategories.filter(
      s => s.scope === scope && (!categoryId || s.categoryId === categoryId)
    );
  },

  createSubcategory: async (params: {
    scope: CategoryScope;
    categoryId: string;
    ownerId?: string;
    name: string;
    description?: string;
    defaultBudget: number;
    isActive?: boolean;
  }): Promise<AdminSubcategoryRecord> => {
    const parentCat = localCategories.find(
      c => c.id === params.categoryId && c.scope === params.scope
    );
    if (!parentCat) {
      throw new Error(`Parent ${params.scope} category not found: ${params.categoryId}`);
    }
    const ownerId = params.scope === 'master' ? 'platform' : params.ownerId || parentCat.ownerId;
    const created: AdminSubcategoryRecord = {
      id: makeId(params.scope === 'master' ? 'msub' : 'psub'),
      categoryId: params.categoryId,
      scope: params.scope,
      ownerId,
      name: params.name.trim(),
      description: params.description?.trim() || '',
      defaultBudget: Number(params.defaultBudget) || 0,
      isActive: params.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    localSubcategories.push(created);

    if (canUseRemote()) {
      const { error } = await supabase.from('service_subcategories').insert({
        id: created.id,
        category_id: created.categoryId,
        scope: created.scope,
        owner_id: created.ownerId,
        name: created.name,
        description: created.description,
        default_budget: created.defaultBudget,
        is_active: created.isActive,
      });
      recordSupabaseResult(error);
    }
    return created;
  },

  updateSubcategory: async (
    subcategoryId: string,
    scope: CategoryScope,
    patch: Partial<Pick<AdminSubcategoryRecord, 'name' | 'description' | 'defaultBudget' | 'isActive'>>
  ): Promise<AdminSubcategoryRecord | null> => {
    let updated: AdminSubcategoryRecord | null = null;
    localSubcategories = localSubcategories.map(s => {
      if (s.id === subcategoryId && s.scope === scope) {
        updated = {
          ...s,
          ...patch,
          updatedAt: new Date(),
        };
        return updated;
      }
      return s;
    });

    if (!updated) return null;

    if (canUseRemote()) {
      const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (patch.name !== undefined) dbPatch.name = patch.name.trim();
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.defaultBudget !== undefined) dbPatch.default_budget = patch.defaultBudget;
      if (patch.isActive !== undefined) dbPatch.is_active = patch.isActive;

      const { error } = await supabase
        .from('service_subcategories')
        .update(dbPatch)
        .eq('id', subcategoryId)
        .eq('scope', scope);
      recordSupabaseResult(error);
    }
    return updated;
  },

  deleteSubcategory: async (subcategoryId: string, scope: CategoryScope): Promise<boolean> => {
    const match = localSubcategories.find(s => s.id === subcategoryId && s.scope === scope);
    if (!match) return false;
    localSubcategories = localSubcategories.filter(s => !(s.id === subcategoryId && s.scope === scope));

    if (canUseRemote()) {
      const { error } = await supabase
        .from('service_subcategories')
        .delete()
        .eq('id', subcategoryId)
        .eq('scope', scope);
      recordSupabaseResult(error);
    }
    return true;
  },

  cloneMasterCategoryToPartner: async (
    masterCategoryId: string,
    partnerOwnerId = 'user-001'
  ): Promise<{ category: AdminCategoryRecord; subcategories: AdminSubcategoryRecord[] }> => {
    const masterCat = localCategories.find(
      c => c.id === masterCategoryId && c.scope === 'master'
    );
    if (!masterCat) {
      throw new Error(`Master category not found: ${masterCategoryId}`);
    }
    const partnerCat = await dbCrud.createCategory({
      scope: 'partner',
      ownerId: partnerOwnerId,
      title: `${masterCat.title} (Custom)`,
      icon: masterCat.icon,
      description: masterCat.description,
    });
    const masterSubs = localSubcategories.filter(
      s => s.categoryId === masterCategoryId && s.scope === 'master'
    );
    const createdSubs: AdminSubcategoryRecord[] = [];
    for (const sub of masterSubs) {
      const clonedSub = await dbCrud.createSubcategory({
        scope: 'partner',
        categoryId: partnerCat.id,
        ownerId: partnerOwnerId,
        name: sub.name,
        description: sub.description,
        defaultBudget: sub.defaultBudget,
        isActive: sub.isActive,
      });
      createdSubs.push(clonedSub);
    }
    return { category: partnerCat, subcategories: createdSubs };
  },
};
