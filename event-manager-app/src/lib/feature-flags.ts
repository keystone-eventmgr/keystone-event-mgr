/**
 * Feature Flags for Incremental Rollout (Phases 1–4)
 * All flags default to enabled unless explicitly set to 'false'.
 */
function readFlag(name: string, fallback = true): boolean {
  if (typeof process !== 'undefined' && process.env && process.env[name] !== undefined) {
    return process.env[name] !== 'false';
  }
  return fallback;
}

export const FEATURE_FLAGS = {
  CALENDAR_ICS: readFlag('EXPO_PUBLIC_FF_CALENDAR_ICS', true),
  CALENDAR_FEED: readFlag('EXPO_PUBLIC_FF_CALENDAR_FEED', true),
  WEB_PUSH: readFlag('EXPO_PUBLIC_FF_WEB_PUSH', true),
  SMART_REMINDERS: readFlag('EXPO_PUBLIC_FF_SMART_REMINDERS', true),
};
