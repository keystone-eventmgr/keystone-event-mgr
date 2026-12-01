/**
 * Screen P12: Notification Preferences - Business Logic & Data Models
 * Wireframe reference: Screen P12 (Page 14 of Brightbook wireframes)
 * "Notification preferences - Applies to your account only. Admins set defaults for the team."
 * Grid: 8 event rows × 3 channels (In app, Email, Mobile push)
 * Quiet hours: Pause push notifications (20:00 - 08:00)
 * Digest modes: Instant | Hourly digest | Daily digest
 */

export interface PreferenceGridRow {
  id: string;
  label: string;
  inApp: boolean;
  email: boolean;
  mobilePush: boolean;
  isUrgentLock?: boolean; // In-app delivery stays on for urgent categories
  urgentNote?: string;
}

export type DigestFrequency = 'instant' | 'hourly' | 'daily';

export interface NotificationPreferencesState {
  grid: PreferenceGridRow[];
  quietHours: {
    enabled: boolean;
    startTime: string; // "20:00"
    endTime: string;   // "08:00"
  };
  digestFrequency: DigestFrequency;
}

export const INITIAL_PREFERENCES_STATE: NotificationPreferencesState = {
  grid: [
    {
      id: 'new_request',
      label: 'New request matching your services',
      inApp: true,
      email: true,
      mobilePush: true,
    },
    {
      id: 'quote_status',
      label: 'Quote received or accepted',
      inApp: true,
      email: true,
      mobilePush: true,
    },
    {
      id: 'reschedule_proposed',
      label: 'Reschedule proposed',
      inApp: true,
      email: true,
      mobilePush: true,
      isUrgentLock: true,
      urgentNote: 'In-app delivery stays on for urgent reschedule proposals',
    },
    {
      id: 'new_message',
      label: 'New message',
      inApp: true,
      email: true,
      mobilePush: true,
    },
    {
      id: 'event_reminder',
      label: 'Event reminder (24 hours before)',
      inApp: true,
      email: true,
      mobilePush: true,
    },
    {
      id: 'invoice_overdue',
      label: 'Invoice sent or overdue',
      inApp: true,
      email: true,
      mobilePush: false,
      isUrgentLock: true,
      urgentNote: 'In-app delivery stays on for overdue invoices',
    },
    {
      id: 'payment_received',
      label: 'Payment received',
      inApp: true,
      email: true,
      mobilePush: false,
    },
    {
      id: 'weekly_summary',
      label: 'Weekly summary',
      inApp: false,
      email: true,
      mobilePush: false,
    },
  ],
  quietHours: {
    enabled: true,
    startTime: '20:00',
    endTime: '08:00',
  },
  digestFrequency: 'daily',
};

/**
 * Mutates channel toggle while enforcing urgent locks.
 * PDF Rule: "In-app delivery stays on for urgent categories such as reschedule proposals
 * and overdue invoices, so critical bookings are not missed."
 */
export function togglePreferenceChannel(
  grid: PreferenceGridRow[],
  rowId: string,
  channel: 'inApp' | 'email' | 'mobilePush'
): PreferenceGridRow[] {
  return grid.map((row) => {
    if (row.id === rowId) {
      if (channel === 'inApp' && row.isUrgentLock) {
        // Locked: cannot disable in-app for urgent categories
        return row;
      }
      return {
        ...row,
        [channel]: !row[channel],
      };
    }
    return row;
  });
}

/**
 * Evaluates whether an alert should be suppressed by quiet hours.
 * Urgent locked items bypass push quiet hours or deliver in-app.
 */
export function isPushSuppressedByQuietHours(
  currentTimeHHMM: string,
  quietHours: { enabled: boolean; startTime: string; endTime: string }
): boolean {
  if (!quietHours.enabled) return false;

  const toMins = (time: string) => {
    const [h, m] = time.split(':').map((x) => parseInt(x, 10));
    return h * 60 + (m || 0);
  };

  const current = toMins(currentTimeHHMM);
  const start = toMins(quietHours.startTime);
  const end = toMins(quietHours.endTime);

  // If start > end (e.g. 20:00 to 08:00 overnight)
  if (start > end) {
    return current >= start || current < end;
  }
  return current >= start && current < end;
}
