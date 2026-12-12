/**
 * Phase 2: Private Calendar Subscription Feed Helpers
 * Manages per-user secret tokens, webcal:// URLs, and feed revocation/regeneration.
 */
import { APP_BASE_URL } from './ics.ts';

export interface FeedTokenState {
  userId: string;
  token: string;
  revokedAt?: string | null;
  createdAt: string;
}

const localFeedTokens = new Map<string, FeedTokenState>();

export function generateRandomFeedToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

export function buildFeedUrls(token: string, baseUrl: string = APP_BASE_URL): {
  httpsUrl: string;
  webcalUrl: string;
} {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const httpsUrl = `${cleanBase}/api/calendar/${encodeURIComponent(token)}.ics`;
  const webcalUrl = httpsUrl.replace(/^https?:\/\//i, 'webcal://');
  return { httpsUrl, webcalUrl };
}

export const calendarFeedApi = {
  getOrCreateToken: async (userId: string): Promise<FeedTokenState> => {
    const existing = localFeedTokens.get(userId);
    if (existing && !existing.revokedAt) {
      return existing;
    }
    const created: FeedTokenState = {
      userId,
      token: generateRandomFeedToken(),
      revokedAt: null,
      createdAt: new Date().toISOString(),
    };
    localFeedTokens.set(userId, created);
    return created;
  },

  regenerateToken: async (userId: string): Promise<FeedTokenState> => {
    const next: FeedTokenState = {
      userId,
      token: generateRandomFeedToken(),
      revokedAt: null,
      createdAt: new Date().toISOString(),
    };
    localFeedTokens.set(userId, next);
    return next;
  },

  revokeToken: async (userId: string): Promise<void> => {
    const existing = localFeedTokens.get(userId);
    if (existing) {
      localFeedTokens.set(userId, { ...existing, revokedAt: new Date().toISOString() });
    }
  },
};
