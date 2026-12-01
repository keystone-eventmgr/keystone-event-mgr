/**
 * Calendar availability & bookings management (Supabase DB + Local Fallback)
 */
import type { AvailabilitySlot, Booking } from '../types/index.ts';
import { dbCrud } from './supabase-crud.ts';

const isSameDay = (d1: Date | string | number, d2: Date | string | number) => {
  const date1 = d1 instanceof Date ? d1 : new Date(d1);
  const date2 = d2 instanceof Date ? d2 : new Date(d2);
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

export const calendarApi = {
  getAvailability: async (userId: string): Promise<AvailabilitySlot[]> => {
    const rows = await dbCrud.listAvailability(userId);
    return rows.map(({ date, startTime, endTime }) => ({ date, startTime, endTime }));
  },

  setAvailability: async (userId: string, slots: AvailabilitySlot[]): Promise<void> => {
    await dbCrud.setAvailabilityForUser(userId, slots);
  },

  addAvailabilitySlot: async (userId: string, slot: AvailabilitySlot): Promise<AvailabilitySlot[]> => {
    await dbCrud.createAvailabilitySlot(userId, slot);
    return calendarApi.getAvailability(userId);
  },

  removeAvailabilitySlot: async (userId: string, slot: AvailabilitySlot): Promise<AvailabilitySlot[]> => {
    await dbCrud.deleteAvailabilitySlot(userId, slot.date, slot.startTime);
    return calendarApi.getAvailability(userId);
  },

  checkSlotAvailable: async (slot: AvailabilitySlot): Promise<boolean> => {
    const bookings = await dbCrud.listBookings();
    const conflicting = bookings.find(b =>
      isSameDay(b.date, slot.date) &&
      b.status !== 'cancelled' &&
      b.status !== 'completed' &&
      ((b.startTime <= slot.startTime && b.endTime > slot.startTime) ||
       (b.startTime < slot.endTime && b.endTime >= slot.endTime))
    );
    return !conflicting;
  },

  getBookings: async (userId: string): Promise<Booking[]> => {
    return dbCrud.listBookings(userId);
  },

  createBooking: async (booking: Omit<Booking, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<Booking> => {
    const slot = {
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
    };
    const available = await calendarApi.checkSlotAvailable(slot);
    if (!available) throw new Error('Slot not available');
    return dbCrud.createBooking(booking);
  },

  updateBooking: async (
    bookingId: string,
    patch: Partial<Pick<Booking, 'date' | 'startTime' | 'endTime' | 'status' | 'totalAmount' | 'partnerId'>>
  ): Promise<Booking | null> => {
    return dbCrud.updateBooking(bookingId, patch);
  },

  cancelBooking: async (bookingId: string): Promise<boolean> => {
    return dbCrud.deleteBooking(bookingId, false);
  },

  deleteBooking: async (bookingId: string): Promise<boolean> => {
    return dbCrud.deleteBooking(bookingId, true);
  },
};
