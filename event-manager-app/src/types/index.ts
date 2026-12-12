export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'partner' | 'admin';
  referralCount: number;
  tier: 'bronze' | 'silver' | 'gold';
  createdAt: Date;
}

export interface Referral {
  id: string;
  referrerId: string;
  referredEmail: string;
  status: 'pending' | 'converted' | 'expired';
  rewardRate: number; // 0.05, 0.10, or 0.15
  creditsAwarded: number;
  convertedBookingId?: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface ServiceProvider {
  id: string;
  name: string;
  category: string;
  contact: string;
  rating: number;
  availability: AvailabilitySlot[];
}

export interface AvailabilitySlot {
  date: Date;
  startTime: string; // "10:00"
  endTime: string; // "18:00"
}

export interface Booking {
  id: string;
  providerId: string;
  partnerId: string;
  date: Date;
  startTime: string;
  endTime: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  totalAmount: number;
  referralId?: string;
  /** IANA time zone (e.g. 'Asia/Kolkata') */
  timeZone?: string;
  /** ISO UTC start/end timestamps */
  startAtUtc?: string;
  endAtUtc?: string;
  /** Stable RFC 5545 UID & SEQUENCE for .ics updates/cancellations */
  icsUid?: string;
  sequence?: number;
  title?: string;
  location?: string;
  organizerName?: string;
  organizerEmail?: string;
  checklist?: string[];
  mutedReminders?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceRequest {
  id: string;
  bookingId?: string;
  providerId: string;
  requesterId: string;
  serviceName: string;
  category?: string;
  date: Date;
  startTime?: string;
  endTime?: string;
  estimatedAmount: number;
  status: 'open' | 'accepted' | 'rejected' | 'modified';
  message: string;
  type?: 'incoming' | 'work_order';
  createdAt: Date;
  respondedAt?: Date;
}

export type ServiceCategoryKey =
  | 'planning'
  | 'venue'
  | 'catering'
  | 'technical'
  | 'entertainment'
  | 'registration'
  | 'marketing'
  | 'post_event';

export interface EventServiceItem {
  id: string;
  name: string;
  category: string;
  categoryKey: ServiceCategoryKey;
  description: string;
  defaultBudget: number;
}

export interface EventServiceCategory {
  key: ServiceCategoryKey;
  title: string;
  icon: string;
  services: EventServiceItem[];
}
