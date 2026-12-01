/**
 * Global Design Tokens & Theme Constants (Option A Design System)
 */
export const COLORS = {
  // Keystone visual system
  navy: '#171B2E',
  navyDark: '#111429',
  navyLight: '#25305C',
  blue: '#2457FF',
  blueLight: '#EEF3FF',
  gold: '#F5A623',
  goldLight: '#FEF3C7',
  goldDark: '#B45309',
  goldMuted: 'rgba(245, 166, 35, 0.18)',

  // Neutral Backgrounds & Cards
  bg: '#F7F8FC',
  card: '#FFFFFF',
  cardSecondary: '#F8FAFC',
  border: '#E2E8F0',
  borderSubtle: '#CBD5E1',

  // Typography
  textPrimary: '#1A2232',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  // Status Colors (Matching Month Dots & Badges)
  booked: '#10B981',       // 🟢 Confirmed Bookings (Emerald Green)
  available: '#38BDF8',    // 🔵 Available Slots (Sky Blue)
  pending: '#F5A623',      // 🟠 Service Requests (Warm Gold)
  rejected: '#EF4444',     // 🔴 Rejected / Cancelled (Red)
  completed: '#6366F1',    // 🟣 Completed (Indigo)
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  round: 9999,
} as const;

/**
 * Deterministically generates avatar colors based on name string
 * Returns [startColor, endColor, textColor]
 */
export function getAvatarColor(name: string = 'User'): {
  background: string;
  border: string;
  text: string;
} {
  const seed = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const hue1 = (seed * 47) % 360;
  const saturation = 70;
  const lightness = 45;

  return {
    background: `hsl(${hue1}, ${saturation}%, ${lightness}%)`,
    border: `hsl(${hue1}, ${saturation + 10}%, ${lightness + 15}%)`,
    text: '#FFFFFF',
  };
}

/**
 * Computes difference in hours between two HH:MM time strings.
 * Returns positive float, or null if invalid or end <= start.
 */
export function calculateDurationHours(start: string, end: string): number | null {
  const [sh, sm] = (start || '').split(':').map(Number);
  const [eh, em] = (end || '').split(':').map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return null;
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  const diffMins = endMins - startMins;
  return diffMins > 0 ? diffMins / 60 : null;
}
