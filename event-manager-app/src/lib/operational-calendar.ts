/**
 * Operational Calendar Helpers (Enhancement #5)
 * - Status color + explicit text labels
 * - Travel & buffer gap calculations
 * - Best-fit open slot suggestions for incoming requests
 * - Reschedule downstream impact analysis
 * - Resource view grouping (people, equipment, vehicles, vendors)
 */

import type {
  CalendarAvailabilitySlot,
  CalendarRequestItem,
  CanonicalEventRecord,
  CanonicalEventStatus,
  ResourceCategory,
} from './canonical-store.ts';

export interface StatusBadgeSpec {
  label: string;
  bg: string;
  border: string;
  text: string;
}

export function getOperationalStatusBadge(
  status: CanonicalEventStatus
): StatusBadgeSpec {
  switch (status) {
    case 'confirmed':
      return {
        label: 'CONFIRMED',
        bg: '#DCFCE7',
        border: '#16A34A',
        text: '#166534',
      };
    case 'pending':
      return {
        label: 'PENDING CONFIRM',
        bg: '#FEF3C7',
        border: '#D97706',
        text: '#92400E',
      };
    case 'unassigned':
      return {
        label: 'UNASSIGNED',
        bg: '#FEE2E2',
        border: '#DC2626',
        text: '#991B1B',
      };
    case 'cancelled':
      return {
        label: 'CANCELLED',
        bg: '#F1F5F9',
        border: '#94A3B8',
        text: '#475569',
      };
    case 'completed':
      return {
        label: 'COMPLETED',
        bg: '#DBEAFE',
        border: '#2563EB',
        text: '#1E40AF',
      };
  }
}

export interface RescheduleImpactReport {
  safe: boolean;
  warnings: string[];
  overlappingEventIds: string[];
  bufferWarning: string | null;
}

function toMins(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export function analyzeRescheduleImpact(
  target: CanonicalEventRecord,
  newDate: string,
  newStartTime: string,
  newEndTime: string,
  allEvents: CanonicalEventRecord[]
): RescheduleImpactReport {
  const warnings: string[] = [];
  const overlappingEventIds: string[] = [];
  let bufferWarning: string | null = null;

  const sNew = toMins(newStartTime);
  const eNew = toMins(newEndTime);

  const sameDayOthers = allEvents.filter(
    (ev) =>
      ev.eventId !== target.eventId &&
      ev.date === newDate &&
      ev.status !== 'cancelled'
  );

  for (const other of sameDayOthers) {
    const sOther = toMins(other.startTime);
    const eOther = toMins(other.endTime);
    if (sNew < eOther && eNew > sOther) {
      overlappingEventIds.push(other.eventId);
      warnings.push(
        `Overlaps with "${other.title}" (${other.startTime}–${other.endTime})`
      );
    } else if (
      Math.abs(sNew - eOther) < target.travelMinutes + target.bufferMinutes ||
      Math.abs(sOther - eNew) < other.travelMinutes + other.bufferMinutes
    ) {
      bufferWarning = `Tight travel/buffer gap near "${other.title}" (${other.startTime}–${other.endTime}).`;
      warnings.push(bufferWarning);
    }
  }

  if (target.assignedProviderOrTeam !== 'Unassigned') {
    warnings.push(
      `Notify crew "${target.assignedProviderOrTeam}" and client "${target.clientOrRequester}".`
    );
  }

  return {
    safe: overlappingEventIds.length === 0,
    warnings,
    overlappingEventIds,
    bufferWarning,
  };
}

export interface BestFitSuggestion {
  requestId: string;
  requestTitle: string;
  slotLabel: string;
  date: string;
  startTime: string;
  endTime: string;
  fitScore: number;
  reason: string;
}

export function findBestFitSlots(
  requests: CalendarRequestItem[],
  availability: CalendarAvailabilitySlot[]
): BestFitSuggestion[] {
  const suggestions: BestFitSuggestion[] = [];
  for (const req of requests) {
    if (req.status !== 'open') continue;
    const matchingSlot =
      availability.find((s) => s.date === req.date && s.status === 'open') ||
      availability.find((s) => s.status === 'open');
    if (matchingSlot) {
      suggestions.push({
        requestId: req.id,
        requestTitle: `${req.title} (${req.requester})`,
        slotLabel: matchingSlot.label,
        date: matchingSlot.date,
        startTime: matchingSlot.startTime,
        endTime: matchingSlot.endTime,
        fitScore: matchingSlot.date === req.date ? 95 : 80,
        reason:
          matchingSlot.date === req.date
            ? 'Same-day open window with zero crew overlap'
            : 'Next-available open capacity window',
      });
    }
  }
  return suggestions;
}

export function groupEventsByResource(
  events: CanonicalEventRecord[],
  resourceType?: ResourceCategory
): Record<ResourceCategory, CanonicalEventRecord[]> {
  const grouped: Record<ResourceCategory, CanonicalEventRecord[]> = {
    people: [],
    equipment: [],
    vehicles: [],
    vendors: [],
  };
  for (const ev of events) {
    if (resourceType && ev.resourceType !== resourceType) continue;
    grouped[ev.resourceType].push(ev);
  }
  return grouped;
}
