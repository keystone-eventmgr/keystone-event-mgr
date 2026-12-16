/**
 * X8 — Agenda View (CalBridge Wireframe X8)
 * Chronological scan mode with sticky day headers, range filtering & clash banners.
 */
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import type { Booking, ServiceRequest } from '@/types';
import type { ConflictRecord } from '@/lib/conflicts';
import { useTranslation } from '@/lib/useTranslation';

interface AgendaViewProps {
  bookings: Booking[];
  requests: ServiceRequest[];
  conflicts: ConflictRecord[];
  onOpenConflict: (conflict: ConflictRecord) => void;
  onOpenBooking: (booking: Booking) => void;
  onOpenRequest: (request: ServiceRequest) => void;
  onSwitchViewMode?: (mode: 'month' | 'agenda') => void;
}

export function AgendaView({
  bookings,
  requests,
  conflicts,
  onOpenConflict,
  onOpenBooking,
  onOpenRequest,
  onSwitchViewMode,
}: AgendaViewProps) {
  const { tl } = useTranslation();
  // Range: 7, 30, 90 days
  const [rangeDays, setRangeDays] = useState<number>(30);

  // Filters: Show events, services, completed
  const [showEvents, setShowEvents] = useState(true);
  const [showServices, setShowServices] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);

  // Helper date formatter
  const formatDayHeader = (date: Date): string => {
    const d = new Date(date);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
    const dayNum = d.getDate();
    const monthName = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    return `${dayName} ${dayNum} ${monthName}`;
  };

  const getLocalDateKey = (date: Date | string): string => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  };

  // Build grouped day agenda items
  const agendaDays = useMemo(() => {
    const baseDate = new Date(2026, 10, 14); // mid-November 2026 base
    const endDate = new Date(baseDate);
    endDate.setDate(endDate.getDate() + rangeDays);

    const dayMap = new Map<
      string,
      {
        date: Date;
        dateHeader: string;
        items: {
          id: string;
          type: 'booking' | 'request' | 'event';
          startTime: string;
          endTime: string;
          title: string;
          subtitle: string;
          location?: string;
          tag: 'D' | 'O' | 'R' | 'B' | 'C' | 'DECL';
          rawBooking?: Booking;
          rawRequest?: ServiceRequest;
          hasAction?: boolean;
          actionLabel?: string;
        }[];
        conflict?: ConflictRecord;
      }
    >();

    // 1. Add Bookings (if showEvents)
    if (showEvents) {
      bookings.forEach(b => {
        const bDate = new Date(b.date);
        if (bDate < baseDate || bDate > endDate) return;
        if (b.status === 'cancelled') return;
        if (b.status === 'completed' && !showCompleted) return;

        const key = getLocalDateKey(bDate);
        if (!dayMap.has(key)) {
          dayMap.set(key, {
            date: bDate,
            dateHeader: formatDayHeader(bDate),
            items: [],
          });
        }

        const dayGroup = dayMap.get(key)!;
        dayGroup.items.push({
          id: b.id,
          type: 'booking',
          startTime: b.startTime,
          endTime: b.endTime,
          title: b.partnerId || 'Confirmed Booking',
          subtitle: `BK-${b.id.substring(0, 4).toUpperCase()} · Confirmed Booking`,
          location: 'Hall B · dock 2',
          tag: b.status === 'completed' ? 'C' : 'B',
          rawBooking: b,
        });
      });
    }

    // 2. Add Requests / Services (if showServices)
    if (showServices) {
      requests.forEach(r => {
        const rDate = new Date(r.date);
        if (rDate < baseDate || rDate > endDate) return;
        if (r.status === 'rejected') return;

        const key = getLocalDateKey(rDate);
        if (!dayMap.has(key)) {
          dayMap.set(key, {
            date: rDate,
            dateHeader: formatDayHeader(rDate),
            items: [],
          });
        }

        const dayGroup = dayMap.get(key)!;
        const tag = r.status === 'open' ? 'O' : r.status === 'accepted' ? 'B' : 'R';

        dayGroup.items.push({
          id: r.id,
          type: 'request',
          startTime: r.startTime || '11:30',
          endTime: r.endTime || '12:30',
          title: `${r.serviceName} (${r.type === 'work_order' ? 'Dispatched' : 'Proposed'})`,
          subtitle: `${r.requesterId} · REQ-${r.id.substring(0, 4).toUpperCase()}`,
          location: r.category || 'Vendor Service',
          tag,
          rawRequest: r,
          hasAction: r.status === 'open',
          actionLabel: 'Review →',
        });
      });
    }

    // 3. Attach Conflicts
    conflicts.forEach(c => {
      if (c.resolved) return;
      const cDate = new Date(c.date);
      const key = getLocalDateKey(cDate);
      if (dayMap.has(key)) {
        dayMap.get(key)!.conflict = c;
      }
    });

    // Sort days chronologically
    const sortedDays = Array.from(dayMap.values()).sort(
      (a, b) => a.date.getTime() - b.date.getTime()
    );

    // Sort items within each day by startTime
    sortedDays.forEach(day => {
      day.items.sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    return sortedDays;
  }, [bookings, requests, conflicts, rangeDays, showEvents, showServices, showCompleted]);

  return (
    <View style={styles.container}>
      {/* Top Controls Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.toolbarLeft}>
          <Text style={styles.toolbarTitle}>{tl('Agenda')}</Text>
          <View style={styles.rangePillRow}>
            <TouchableOpacity
              style={[
                styles.rangePill,
                rangeDays === 7 && styles.rangePillActive,
              ]}
              onPress={() => setRangeDays(7)}
            >
              <Text
                style={[
                  styles.rangePillText,
                  rangeDays === 7 && styles.rangePillTextActive,
                ]}
              >
                7 days
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.rangePill,
                rangeDays === 30 && styles.rangePillActive,
              ]}
              onPress={() => setRangeDays(30)}
            >
              <Text
                style={[
                  styles.rangePillText,
                  rangeDays === 30 && styles.rangePillTextActive,
                ]}
              >
                Next 30 days
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.rangePill,
                rangeDays === 90 && styles.rangePillActive,
              ]}
              onPress={() => setRangeDays(90)}
            >
              <Text
                style={[
                  styles.rangePillText,
                  rangeDays === 90 && styles.rangePillTextActive,
                ]}
              >
                90 days
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.filterTogglesRow}>
          <TouchableOpacity
            style={[styles.checkboxChip, showEvents && styles.checkboxChipActive]}
            onPress={() => setShowEvents(prev => !prev)}
          >
            <Text style={styles.checkboxCheck}>{showEvents ? '■' : '□'}</Text>
            <Text style={styles.checkboxLabel}>{tl('events')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.checkboxChip,
              showServices && styles.checkboxChipActive,
            ]}
            onPress={() => setShowServices(prev => !prev)}
          >
            <Text style={styles.checkboxCheck}>{showServices ? '■' : '□'}</Text>
            <Text style={styles.checkboxLabel}>{tl('services')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.checkboxChip,
              showCompleted && styles.checkboxChipActive,
            ]}
            onPress={() => setShowCompleted(prev => !prev)}
          >
            <Text style={styles.checkboxCheck}>{showCompleted ? '■' : '□'}</Text>
            <Text style={styles.checkboxLabel}>{tl('completed')}</Text>
          </TouchableOpacity>

          {onSwitchViewMode && (
            <TouchableOpacity
              style={styles.switchModeButton}
              onPress={() => onSwitchViewMode('month')}
            >
              <Text style={styles.switchModeText}>{tl('Month View ↗')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Chronological Stream */}
      <ScrollView style={styles.streamList} showsVerticalScrollIndicator={false}>
        {agendaDays.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyTitle}>{tl('No scheduled items in this window')}</Text>
            <Text style={styles.emptySubtitle}>
              Try extending your range or enabling event and service filters above.
            </Text>
          </View>
        ) : (
          agendaDays.map(dayGroup => (
            <View key={dayGroup.dateHeader} style={styles.daySection}>
              {/* Sticky-style Day Header */}
              <View style={styles.dayHeaderRow}>
                <Text style={styles.dayHeaderText}>{dayGroup.dateHeader}</Text>
                <View style={styles.dayHeaderLine} />
              </View>

              {/* Clash / Conflict Alert Banner */}
              {dayGroup.conflict && (
                <View style={styles.clashBanner}>
                  <View style={styles.clashBannerContent}>
                    <Text style={styles.clashBadge}>(!)</Text>
                    <Text style={styles.clashText}>
                      1 clash · {dayGroup.conflict.itemA.title} overlaps{' '}
                      {dayGroup.conflict.itemB.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.resolveButton}
                    onPress={() => onOpenConflict(dayGroup.conflict!)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.resolveButtonText}>{tl('Resolve →')}</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Day Items List */}
              <View style={styles.itemsList}>
                {dayGroup.items.map(item => (
                  <View key={item.id} style={styles.itemRow}>
                    {/* Time Column */}
                    <View style={styles.timeColumn}>
                      <Text style={styles.timeText}>
                        {item.startTime}–{item.endTime}
                      </Text>
                    </View>

                    {/* Status Badge */}
                    <View
                      style={[
                        styles.statusBadge,
                        item.tag === 'B' && styles.statusBadgeBooked,
                        item.tag === 'R' && styles.statusBadgeResponse,
                        item.tag === 'O' && styles.statusBadgeOpen,
                        item.tag === 'C' && styles.statusBadgeCompleted,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          item.tag === 'B' && styles.statusBadgeTextBooked,
                          item.tag === 'R' && styles.statusBadgeTextResponse,
                          item.tag === 'O' && styles.statusBadgeTextOpen,
                          item.tag === 'C' && styles.statusBadgeTextCompleted,
                        ]}
                      >
                        [{item.tag}]
                      </Text>
                    </View>

                    {/* Item Card Details */}
                    <View style={styles.itemCardBody}>
                      <Text style={styles.itemTitle}>{item.title}</Text>
                      <Text style={styles.itemSubtitle}>
                        {item.subtitle}
                        {item.location ? ` · ${item.location}` : ''}
                      </Text>
                    </View>

                    {/* Action Button */}
                    {item.hasAction && item.rawRequest && (
                      <TouchableOpacity
                        style={styles.rowActionButton}
                        onPress={() => onOpenRequest(item.rawRequest!)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.rowActionText}>
                          {item.actionLabel || 'Review →'}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {item.type === 'booking' && item.rawBooking && (
                      <TouchableOpacity
                        style={styles.rowDetailsButton}
                        onPress={() => onOpenBooking(item.rawBooking!)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.rowDetailsText}>{tl('View')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  toolbar: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#151D2A',
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  toolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  toolbarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  rangePillRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#0F172A',
    padding: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A364F',
  },
  rangePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangePillActive: {
    backgroundColor: '#F5A623',
  },
  rangePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  rangePillTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  filterTogglesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkboxChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#1E293B',
  },
  checkboxChipActive: {
    backgroundColor: 'rgba(245, 166, 35, 0.12)',
  },
  checkboxCheck: {
    color: '#F5A623',
    fontSize: 11,
  },
  checkboxLabel: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '500',
  },
  switchModeButton: {
    marginLeft: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#2A364F',
    borderRadius: 6,
  },
  switchModeText: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '600',
  },
  streamList: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 360,
  },
  daySection: {
    marginBottom: 24,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  dayHeaderText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#94A3B8',
  },
  dayHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#2A364F',
  },
  clashBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  clashBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  clashBadge: {
    color: '#B45309',
    fontWeight: '800',
    fontSize: 13,
  },
  clashText: {
    color: '#78350F',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  resolveButton: {
    backgroundColor: '#D97706',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  resolveButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  itemsList: {
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2232',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  timeColumn: {
    width: 90,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#334155',
  },
  statusBadgeBooked: {
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
  },
  statusBadgeResponse: {
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
  },
  statusBadgeOpen: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
  },
  statusBadgeCompleted: {
    backgroundColor: 'rgba(100, 116, 139, 0.2)',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
  },
  statusBadgeTextBooked: {
    color: '#4ADE80',
  },
  statusBadgeTextResponse: {
    color: '#60A5FA',
  },
  statusBadgeTextOpen: {
    color: '#93C5FD',
  },
  statusBadgeTextCompleted: {
    color: '#94A3B8',
  },
  itemCardBody: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  itemSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  rowActionButton: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderWidth: 1,
    borderColor: '#F5A623',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  rowActionText: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '700',
  },
  rowDetailsButton: {
    backgroundColor: '#2A364F',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  rowDetailsText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
});
