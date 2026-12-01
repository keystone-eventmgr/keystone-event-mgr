/**
 * API client for user, calendar, booking, request, and referral CRUD operations
 */
import { supabase } from './supabase.ts';
import { dbCrud } from './supabase-crud.ts';
import type { User, Referral, Booking, ServiceRequest, ServiceProvider, AvailabilitySlot } from '../types/index.ts';

export const apiClient = {
  // Auth
  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  signUp: async (email: string, password: string, name?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: name ? { data: { name } } : undefined,
    });
    if (error) throw error;
    return data;
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  getCurrentUser: async (): Promise<User | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile, error } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    if (error || !profile) return null;

    return {
      id: user.id,
      name: profile.name,
      email: user.email || '',
      phone: profile.phone,
      role: profile.role,
      referralCount: profile.referral_count || 0,
      tier: profile.tier || 'bronze',
      createdAt: new Date(profile.created_at),
    };
  },

  // Users
  getUserProfile: async (userId: string): Promise<User | null> => {
    const profiles = await dbCrud.listProfiles();
    return profiles.find(p => p.id === userId) ?? null;
  },

  // Referrals
  getUserReferrals: async (userId: string): Promise<Referral[]> => {
    const rows = await dbCrud.listReferrals(userId);
    return rows.map(r => ({
      id: r.id,
      referrerId: r.userId,
      referredEmail: r.referredEmail,
      status: r.status,
      rewardRate: r.rewardRate,
      creditsAwarded: r.creditsAwarded,
      createdAt: r.createdAt,
      expiresAt: new Date(r.createdAt.getTime() + 30 * 24 * 60 * 60 * 1000),
    }));
  },

  generateReferralCode: async (userId: string, referredEmail = 'invited@partner.local'): Promise<string> => {
    const created = await dbCrud.createReferral(userId, referredEmail);
    return created.referralCode;
  },

  // Calendar Availability CRUD
  getAvailability: async (userId: string): Promise<AvailabilitySlot[]> => {
    const slots = await dbCrud.listAvailability(userId);
    return slots.map(({ date, startTime, endTime }) => ({ date, startTime, endTime }));
  },

  // Bookings CRUD
  createBooking: async (booking: Omit<Booking, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<Booking> => {
    return dbCrud.createBooking(booking);
  },

  getBookings: async (userId: string, isProvider: boolean): Promise<Booking[]> => {
    const all = await dbCrud.listBookings(userId);
    return isProvider ? all.filter(b => b.providerId === userId) : all;
  },

  updateBooking: async (bookingId: string, patch: Partial<Booking>): Promise<Booking | null> => {
    return dbCrud.updateBooking(bookingId, patch);
  },

  deleteBooking: async (bookingId: string): Promise<boolean> => {
    return dbCrud.deleteBooking(bookingId, true);
  },

  // Service Requests CRUD
  createServiceRequest: async (request: Omit<ServiceRequest, 'id' | 'status' | 'createdAt'>): Promise<ServiceRequest> => {
    return dbCrud.createRequest(request);
  },

  getServiceRequests: async (providerId: string): Promise<ServiceRequest[]> => {
    return dbCrud.listRequests(providerId);
  },

  respondToRequest: async (requestId: string, accept: boolean): Promise<ServiceRequest> => {
    const updated = await dbCrud.updateRequest(requestId, {
      status: accept ? 'accepted' : 'rejected',
    });
    if (!updated) throw new Error('Request not found');
    return updated;
  },

  // Provider Search
  searchProviders: async (query: string, category?: string): Promise<ServiceProvider[]> => {
    const all = await dbCrud.listProviders();
    const q = query.trim().toLowerCase();
    return all
      .filter(p => {
        if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
        if (category && p.category !== category) return false;
        return true;
      })
      .map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        contact: p.location,
        rating: p.rating,
        availability: p.availableDates.map(d => ({
          date: new Date(`${d}T00:00:00`),
          startTime: '09:00',
          endTime: '18:00',
        })),
      }));
  },
};