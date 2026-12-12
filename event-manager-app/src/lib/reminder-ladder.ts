/**
 * Phase 4: Smart Reminder Ladder & Leave-By Calculation
 * Escalating reminders that stop when acknowledged ("I'm on my way") or cancelled.
 * Lock-screen text is kept free of sensitive details.
 */
import type { Booking } from '../types/index.ts';
import { DEFAULT_TIME_ZONE, getBookingUtcBounds } from './ics.ts';

export type ReminderStepType =
  | 'day_before'
  | 'morning_digest'
  | 'leave_by'
  | 'ten_min_followup';

export type ReminderChannel = 'push' | 'email';
export type ReminderSourcePreference = 'app_push' | 'calendar_alarms' | 'both';

export interface ReminderLadderSettings {
  travelMinutes: number;
  bufferMinutes: number;
  reminderSource: ReminderSourcePreference;
  enablePush: boolean;
  enableEmailFallback: boolean;
  quietHoursEnabled: boolean;
  quietStart: string; // "22:00"
  quietEnd: string;   // "07:00"
}

export const DEFAULT_REMINDER_SETTINGS: ReminderLadderSettings = {
  travelMinutes: 30,
  bufferMinutes: 15,
  reminderSource: 'app_push',
  enablePush: true,
  enableEmailFallback: true,
  quietHoursEnabled: true,
  quietStart: '22:00',
  quietEnd: '07:00',
};

export interface ScheduledReminderPlan {
  bookingId: string;
  userId: string;
  stepType: ReminderStepType;
  channel: ReminderChannel;
  scheduledAtUtc: Date;
  idempotencyKey: string;
  title: string;
  lockScreenBody: string;
  actions: ('confirm' | 'reschedule' | 'view_day' | 'directions' | 'on_my_way' | 'running_late')[];
}

export function calculateLeaveByTime(
  startUtc: Date,
  travelMinutes: number,
  bufferMinutes: number
): Date {
  const safeTravel = Math.max(0, travelMinutes);
  const safeBuffer = Math.max(0, bufferMinutes);
  return new Date(startUtc.getTime() - (safeTravel + safeBuffer) * 60_000);
}

export function buildIdempotencyKey(
  bookingId: string,
  stepType: ReminderStepType,
  channel: ReminderChannel,
  deviceId = 'default'
): string {
  return `${bookingId}:${stepType}:${channel}:${deviceId}`;
}

export function formatTimeInZone(date: Date, timeZone: string = DEFAULT_TIME_ZONE): string {
  try {
    return date.toLocaleTimeString('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

/**
 * Generates lock-screen-safe text (no phone numbers, budgets, or sensitive client notes).
 */
export function formatLockScreenSafeBody(
  stepType: ReminderStepType,
  booking: Booking,
  leaveByDate?: Date
): string {
  const tz = booking.timeZone || DEFAULT_TIME_ZONE;
  const label = booking.title || 'Scheduled appointment';
  switch (stepType) {
    case 'day_before': {
      const count = booking.checklist?.length || 0;
      return count > 0
        ? `Get ready for ${label} tomorrow (${count} checklist item${count === 1 ? '' : 's'}).`
        : `Get ready for ${label} tomorrow.`;
    }
    case 'morning_digest':
      return `You have an appointment today: ${label} at ${booking.startTime}.`;
    case 'leave_by': {
      const leaveStr = leaveByDate ? formatTimeInZone(leaveByDate, tz) : booking.startTime;
      return `Leave by ${leaveStr} to reach ${label} on time.`;
    }
    case 'ten_min_followup':
      return `${label} starts in 10 minutes. Tap to confirm you're on your way.`;
  }
}

/**
 * Builds the 4-step Smart Reminder Ladder for an appointment.
 * Returns empty array if appointment is cancelled, muted, or user chose calendar-only alarms.
 */
export function buildReminderLadderForBooking(
  booking: Booking,
  settings: ReminderLadderSettings = DEFAULT_REMINDER_SETTINGS,
  deviceId = 'default'
): ScheduledReminderPlan[] {
  if (booking.status === 'cancelled' || booking.status === 'completed' || booking.mutedReminders) {
    return [];
  }
  if (settings.reminderSource === 'calendar_alarms') {
    return [];
  }

  const { startUtc } = getBookingUtcBounds(booking);
  const channel: ReminderChannel = settings.enablePush ? 'push' : 'email';
  if (!settings.enablePush && !settings.enableEmailFallback) {
    return [];
  }

  const dayBeforeAt = new Date(startUtc.getTime() - 24 * 60 * 60_000);
  const morningAt = new Date(
    Date.UTC(startUtc.getUTCFullYear(), startUtc.getUTCMonth(), startUtc.getUTCDate(), 2, 0, 0)
  ); // ~07:30 IST
  const leaveByAt = calculateLeaveByTime(
    startUtc,
    settings.travelMinutes,
    settings.bufferMinutes
  );
  const tenMinAt = new Date(startUtc.getTime() - 10 * 60_000);

  const steps: {
    stepType: ReminderStepType;
    at: Date;
    title: string;
    actions: ScheduledReminderPlan['actions'];
  }[] = [
    {
      stepType: 'day_before',
      at: dayBeforeAt,
      title: 'Get ready for tomorrow',
      actions: ['confirm', 'reschedule'],
    },
    {
      stepType: 'morning_digest',
      at: morningAt,
      title: "Today's appointment digest",
      actions: ['view_day'],
    },
    {
      stepType: 'leave_by',
      at: leaveByAt,
      title: 'Time to leave',
      actions: ['directions', 'on_my_way', 'running_late'],
    },
    {
      stepType: 'ten_min_followup',
      at: tenMinAt,
      title: 'Starting in 10 minutes',
      actions: ['on_my_way'],
    },
  ];

  const plans: ScheduledReminderPlan[] = steps.map((s) => ({
    bookingId: booking.id,
    userId: booking.providerId,
    stepType: s.stepType,
    channel,
    scheduledAtUtc: s.at,
    idempotencyKey: buildIdempotencyKey(booking.id, s.stepType, channel, deviceId),
    title: s.title,
    lockScreenBody: formatLockScreenSafeBody(s.stepType, booking, leaveByAt),
    actions: s.actions,
  }));

  // If 10-min follow-up has no response and email fallback is enabled alongside push, queue email fallback too
  if (settings.enablePush && settings.enableEmailFallback) {
    plans.push({
      bookingId: booking.id,
      userId: booking.providerId,
      stepType: 'ten_min_followup',
      channel: 'email',
      scheduledAtUtc: new Date(tenMinAt.getTime() + 2 * 60_000),
      idempotencyKey: buildIdempotencyKey(booking.id, 'ten_min_followup', 'email', deviceId),
      title: 'Starting in 10 minutes (Email Follow-up)',
      lockScreenBody: formatLockScreenSafeBody('ten_min_followup', booking, leaveByAt),
      actions: ['on_my_way'],
    });
  }

  return plans;
}

export function buildRunningLateMessage(booking: Booking, delayMinutes: 5 | 10 | 15): string {
  const label = booking.title || booking.partnerId || 'our appointment';
  return `Running ~${delayMinutes} minutes late for ${label} (${booking.startTime}). On my way shortly.`;
}

export async function updateAppIconBadge(pendingCountToday: number): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as unknown as {
    setAppBadge?: (count?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  try {
    if (pendingCountToday > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(pendingCountToday);
    } else if (pendingCountToday <= 0 && typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Badge API not supported on this browser/OS
  }
}

/**
 * Syncs a booking's reminder ladder to the server endpoint on create, edit, or cancel.
 * Gracefully no-ops in offline/Node test environments.
 */
export async function syncBookingReminders(
  booking: Booking,
  settings: ReminderLadderSettings = DEFAULT_REMINDER_SETTINGS
): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  try {
    const reminders = buildReminderLadderForBooking(booking, settings);
    await fetch('/api/reminders/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: booking.id,
        userId: booking.providerId,
        status: booking.status,
        reminders: reminders.map((r) => ({
          stepType: r.stepType,
          channel: r.channel,
          scheduledAtUtc: r.scheduledAtUtc.toISOString(),
          idempotencyKey: r.idempotencyKey,
        })),
      }),
    });
  } catch {
    // Non-blocking sync; offline/demo fallback
  }
}
