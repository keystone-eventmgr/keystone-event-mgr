/**
 * Simple auth utilities without Context
 * Works better with Expo Router's file-based routing
 */
import { storage } from './storage.ts';
import type { User } from '../types/index.ts';

export const AUTH_BYPASS_FOR_PREVIEW = true;

// Mock users for development
export const mockUsers: User[] = [
  { id: 'user-001', email: 'partner@event.local', name: 'Alex Partner', phone: undefined, role: 'partner', referralCount: 0, tier: 'bronze', createdAt: new Date() },
  { id: 'user-002', email: 'soundmaster@event.local', name: 'SoundMaster', phone: undefined, role: 'partner', referralCount: 12, tier: 'silver', createdAt: new Date() },
  { id: 'user-003', email: 'admin@event.local', name: 'Admin User', phone: undefined, role: 'admin', referralCount: 45, tier: 'gold', createdAt: new Date() },
];

let currentUser: User | null = null;
let currentAdminUser: User | null = null;

export const getAuth = {
  getCurrentUser: (): User | null => {
    return AUTH_BYPASS_FOR_PREVIEW ? mockUsers[0] : currentUser;
  },

  getCurrentAdminUser: (): User | null => {
    return currentAdminUser && currentAdminUser.role === 'admin' ? currentAdminUser : null;
  },
  
  setUser: (user: User | null) => {
    currentUser = user;
  },
  
  login: async (email: string, password: string): Promise<boolean> => {
    const found = mockUsers.find(u => u.email === email && password.length > 0);
    if (found) {
      currentUser = found;
      await storage.setItem('auth:user', JSON.stringify({ user: found, createdAt: found.createdAt.toISOString() }));
      return true;
    }
    return false;
  },

  loginAdmin: async (email: string, password: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    const found = mockUsers.find(u => u.email.toLowerCase() === cleanEmail && u.role === 'admin' && password.length > 0);
    if (found) {
      currentAdminUser = found;
      await storage.setItem('auth:admin', JSON.stringify({ user: found, createdAt: found.createdAt.toISOString() }));
      return true;
    }
    return false;
  },
  
  logout: async () => {
    currentUser = null;
    await storage.removeItem('auth:user');
  },

  logoutAdmin: async () => {
    currentAdminUser = null;
    await storage.removeItem('auth:admin');
  },
  
  init: async () => {
    try {
      const stored = await storage.getItem('auth:user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.user) {
          currentUser = {
            ...parsed.user,
            createdAt: new Date(parsed.user.createdAt || Date.now()),
          };
        }
      }
    } catch {
      currentUser = null;
    }
  },

  initAdmin: async () => {
    try {
      const stored = await storage.getItem('auth:admin');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.user && parsed.user.role === 'admin') {
          currentAdminUser = {
            ...parsed.user,
            createdAt: new Date(parsed.user.createdAt || Date.now()),
          };
          return;
        }
      }
      currentAdminUser = null;
    } catch {
      currentAdminUser = null;
    }
  },
};