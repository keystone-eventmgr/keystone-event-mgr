/**
 * Conflict detection & resolution engine for CalBridge Wireframes (X1, X8, S3)
 */
import type { Booking, ServiceRequest } from '../types/index.ts';
import { dbCrud } from './supabase-crud.ts';

export interface ConflictItem {
  id: string;
  title: string;
  type: 'booking' | 'request' | 'internal';
  startTime: string; // "12:00"
  endTime: string;   // "13:00"
  location?: string;
  owner?: string;
  code?: string;     // e.g. "REQ-2052" or "BK-2041"
  statusText?: string;
}

export type ConflictResolutionChoice = 'move_internal' | 'ask_proposal' | 'keep_both';

export interface ConflictRecord {
  id: string;
  date: Date;
  dateString: string; // "2026-12-15" or "2026-11-18"
  itemA: ConflictItem;
  itemB: ConflictItem;
  overlapMinutes: number;
  overlapStart: string;
  overlapEnd: string;
  resolved: boolean;
  resolutionChoice?: ConflictResolutionChoice;
  resolvedAt?: Date;
  proposedTime?: {
    startTime: string;
    endTime: string;
  };
}

export interface AgendaEventItem {
  id: string;
  date: Date;
  dateLabel: string; // "MON 14 DEC"
  startTime: string;
  endTime: string;
  title: string;
  subtitle?: string;
  location?: string;
  statusTag: 'D' | 'O' | 'R' | 'B' | 'C' | 'DECL';
  statusLabel?: string;
  isService: boolean;
  isCompleted: boolean;
  hasConflict?: boolean;
  conflictId?: string;
  code?: string; // "BK-2041", "REQ-2052"
  actionLabel?: string;
}

export const timeToMinutes = (timeStr: string): number => {
  const parts = timeStr.split(':').map(Number);
  const hours = parts[0] || 0;
  const minutes = parts[1] || 0;
  return hours * 60 + minutes;
};

export const minutesToTime = (totalMinutes: number): string => {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

export const calculateOverlap = (
  startA: string,
  endA: string,
  startB: string,
  endB: string
): { hasOverlap: boolean; overlapMinutes: number; overlapStart: string; overlapEnd: string } => {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);

  const startMax = Math.max(sA, sB);
  const endMin = Math.min(eA, eB);

  if (startMax < endMin) {
    return {
      hasOverlap: true,
      overlapMinutes: endMin - startMax,
      overlapStart: minutesToTime(startMax),
      overlapEnd: minutesToTime(endMin),
    };
  }

  return {
    hasOverlap: false,
    overlapMinutes: 0,
    overlapStart: '',
    overlapEnd: '',
  };
};

const isSameDay = (d1: Date | string | number, d2: Date | string | number) => {
  const date1 = d1 instanceof Date ? d1 : new Date(d1);
  const date2 = d2 instanceof Date ? d2 : new Date(d2);
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

// Seed sample conflict matching Wireframe X1 for Dec 15 & Nov 18
const seedConflicts: ConflictRecord[] = [
  {
    id: 'conf-dec15',
    date: new Date('2026-12-15T00:00:00'),
    dateString: '2026-12-15',
    itemA: {
      id: 'internal-rehearsal',
      title: 'Rehearsal — Keynote',
      type: 'internal',
      startTime: '12:00',
      endTime: '13:00',
      location: 'Hall B',
      owner: 'JD',
      statusText: 'internal booking',
    },
    itemB: {
      id: 'req-catering-dec15',
      title: 'Catering delivery',
      type: 'request',
      startTime: '11:30',
      endTime: '12:45',
      location: 'Fork & Flame',
      owner: 'Fork & Flame',
      code: 'REQ-2052',
      statusText: 'response, not yet booked',
    },
    overlapMinutes: 45,
    overlapStart: '12:00',
    overlapEnd: '12:45',
    resolved: false,
  },
  {
    id: 'conf-nov18',
    date: new Date('2026-11-18T00:00:00'),
    dateString: '2026-11-18',
    itemA: {
      id: 'b-init-1',
      title: 'Venue A - Sound Stage Booking',
      type: 'booking',
      startTime: '10:00',
      endTime: '11:00',
      location: 'Main Sound Stage',
      owner: 'Venue A',
      code: 'BK-1001',
      statusText: 'confirmed',
    },
    itemB: {
      id: 'req-sound-nov18',
      title: 'Acoustic Calibration Session',
      type: 'internal',
      startTime: '10:30',
      endTime: '11:30',
      location: 'Main Sound Stage',
      owner: 'Alex Partner',
      code: 'INT-302',
      statusText: 'scheduled',
    },
    overlapMinutes: 30,
    overlapStart: '10:30',
    overlapEnd: '11:00',
    resolved: false,
  },
];

let activeConflicts = [...seedConflicts];

export const conflictsApi = {
  getConflicts: async (): Promise<ConflictRecord[]> => {
    const remote = await dbCrud.listConflicts();
    return remote.length > 0 ? remote : [...activeConflicts];
  },

  getUnresolvedConflicts: async (): Promise<ConflictRecord[]> => {
    const all = await conflictsApi.getConflicts();
    return all.filter(c => !c.resolved);
  },

  getConflictForDate: async (date: Date): Promise<ConflictRecord | undefined> => {
    const all = await conflictsApi.getConflicts();
    return all.find(c => isSameDay(c.date, date) && !c.resolved);
  },

  resolveConflict: async (
    conflictId: string,
    choice: ConflictResolutionChoice,
    customProposalTime?: { startTime: string; endTime: string }
  ): Promise<ConflictRecord> => {
    const resolvedRemote = await dbCrud.resolveConflict(conflictId, choice);
    const conflict = activeConflicts.find(c => c.id === conflictId);
    if (!conflict && !resolvedRemote) throw new Error(`Conflict ${conflictId} not found`);

    if (conflict) {
      conflict.resolved = true;
      conflict.resolutionChoice = choice;
      conflict.resolvedAt = new Date();
      if (customProposalTime) {
        conflict.proposedTime = customProposalTime;
      }
      return conflict;
    }
    return resolvedRemote as ConflictRecord;
  },

  detectDynamicConflicts: (
    bookings: Booking[],
    requests: ServiceRequest[]
  ): ConflictRecord[] => {
    const results: ConflictRecord[] = [];

    // Check overlaps within confirmed bookings and open requests with timing
    for (const b of bookings) {
      if (b.status === 'cancelled') continue;
      for (const r of requests) {
        if (r.status === 'rejected' || !r.startTime || !r.endTime) continue;
        if (isSameDay(b.date, r.date)) {
          const overlap = calculateOverlap(b.startTime, b.endTime, r.startTime, r.endTime);
          if (overlap.hasOverlap) {
            results.push({
              id: `dyn_${b.id}_${r.id}`,
              date: new Date(b.date),
              dateString: new Date(b.date).toISOString().split('T')[0],
              itemA: {
                id: b.id,
                title: b.partnerId,
                type: 'booking',
                startTime: b.startTime,
                endTime: b.endTime,
                statusText: b.status,
                code: `BK-${b.id.substring(0, 4).toUpperCase()}`,
              },
              itemB: {
                id: r.id,
                title: `${r.serviceName} (${r.requesterId})`,
                type: 'request',
                startTime: r.startTime,
                endTime: r.endTime,
                statusText: r.status,
                code: `REQ-${r.id.substring(0, 4).toUpperCase()}`,
              },
              overlapMinutes: overlap.overlapMinutes,
              overlapStart: overlap.overlapStart,
              overlapEnd: overlap.overlapEnd,
              resolved: false,
            });
          }
        }
      }
    }

    return results;
  },

  resetForTests: () => {
    activeConflicts = seedConflicts.map(c => ({ ...c, resolved: false }));
  },
};
