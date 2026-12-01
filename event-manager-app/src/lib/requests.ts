/**
 * Service Requests and Work Orders Management (Supabase DB + Local Fallback)
 */
import type { ServiceRequest } from '../types/index.ts';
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

export const requestsApi = {
  getRequestsByDate: async (date: Date, userId?: string): Promise<ServiceRequest[]> => {
    const all = await dbCrud.listRequests(userId);
    return all.filter(r => isSameDay(r.date, date));
  },

  getAllRequests: async (userId?: string): Promise<ServiceRequest[]> => {
    return dbCrud.listRequests(userId);
  },

  respondToRequest: async (
    requestId: string,
    action: 'accept' | 'reject',
    bookingId?: string
  ): Promise<ServiceRequest> => {
    const updated = await dbCrud.updateRequest(requestId, {
      status: action === 'accept' ? 'accepted' : 'rejected',
      bookingId,
    });
    if (!updated) throw new Error('Service request not found');
    return updated;
  },

  createWorkOrder: async (
    order: Omit<ServiceRequest, 'id' | 'status' | 'createdAt'>
  ): Promise<ServiceRequest> => {
    return dbCrud.createRequest({
      ...order,
      type: order.type || 'work_order',
    });
  },

  updateRequest: async (
    requestId: string,
    patch: Partial<Pick<ServiceRequest, 'status' | 'message' | 'estimatedAmount' | 'startTime' | 'endTime'>>
  ): Promise<ServiceRequest | null> => {
    return dbCrud.updateRequest(requestId, patch);
  },

  deleteRequest: async (requestId: string): Promise<boolean> => {
    return dbCrud.deleteRequest(requestId);
  },
};

export const DECLINE_REASONS = [
  'Fully booked that day',
  'Outside service area',
  'Below minimum engagement ($2,000)',
  'Scope mismatch',
  'Other…',
] as const;

export type DeclineReason = (typeof DECLINE_REASONS)[number];

