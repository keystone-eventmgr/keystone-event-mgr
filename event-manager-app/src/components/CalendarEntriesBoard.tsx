/**
 * Consistent Day-Wise Calendar Entries & Service Verticals Board
 * Shared across Today, Week, Month, Full List, and Select From Date – To Date views.
 * Enforces strict view-only styling & disabled actions for past dates.
 */
import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import type { Booking, ServiceRequest } from '@/types';
import type { ConflictRecord } from '@/lib/conflicts';
import { useTranslation } from '@/lib/useTranslation';
import { formatLocalizedDate, localizeCategory, localizeStatus } from '@/lib/i18n';
import {
  type CalendarViewMode,
  type DayEntriesSummary,
  CORE_SERVICE_VERTICALS,
  formatDisplayDateDDMMYYYY,
} from '@/lib/calendar-views';

interface CalendarEntriesBoardProps {
  viewMode: CalendarViewMode;
  rangeStart: Date;
  rangeEnd: Date;
  days: DayEntriesSummary[];
  selectedDate: Date;
  includePastHistory?: boolean;
  onTogglePastHistory?: () => void;
  onSelectFromDate?: () => void;
  onSelectToDate?: () => void;
  onSelectDay: (date: Date) => void;
  onOpenBooking: (booking: Booking) => void;
  onOpenRequest: (request: ServiceRequest, isPast: boolean) => void;
  onOpenConflict: (conflict: ConflictRecord) => void;
  onCreateWorkOrder: (date: Date) => void;
}

const INITIAL_VISIBLE_DAYS = 14;
const LOAD_MORE_STEP = 14;

export const CalendarEntriesBoard = React.memo(function CalendarEntriesBoard({
  viewMode,
  rangeStart,
  rangeEnd,
  days,
  selectedDate,
  includePastHistory = false,
  onTogglePastHistory,
  onSelectFromDate,
  onSelectToDate,
  onSelectDay,
  onOpenBooking,
  onOpenRequest,
  onOpenConflict,
  onCreateWorkOrder,
}: CalendarEntriesBoardProps) {
  const { t, tl, language } = useTranslation();
  const [selectedVerticalFilter, setSelectedVerticalFilter] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_DAYS);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_DAYS);
  }, [viewMode, rangeStart, rangeEnd, selectedVerticalFilter]);

  const { totalBooked, totalAvailable, totalPending } = useMemo(() => {
    let booked = 0;
    let available = 0;
    let pending = 0;
    for (let i = 0; i < days.length; i++) {
      booked += days[i].bookings.length;
      available += days[i].slots.length;
      pending += days[i].pendingRequests.length;
    }
    return { totalBooked: booked, totalAvailable: available, totalPending: pending };
  }, [days]);

  const activeVerticalDef = useMemo(() => {
    if (selectedVerticalFilter === 'ALL') return null;
    return CORE_SERVICE_VERTICALS.find((v) => v.label === selectedVerticalFilter) || null;
  }, [selectedVerticalFilter]);

  const visibleDays = useMemo(() => days.slice(0, visibleCount), [days, visibleCount]);
  const remainingDaysCount = Math.max(0, days.length - visibleDays.length);

  const rangeLabel =
    viewMode === 'today'
      ? `${t('calendar.today')} · ${formatDisplayDateDDMMYYYY(rangeStart)}`
      : viewMode === 'week'
      ? `${t('calendar.week')} · ${formatDisplayDateDDMMYYYY(rangeStart)} – ${formatDisplayDateDDMMYYYY(rangeEnd)}`
      : viewMode === 'full_list'
      ? `${t('calendar.fullList')} · ${formatDisplayDateDDMMYYYY(rangeStart)}`
      : `${t('calendar.dateRange')} · ${formatDisplayDateDDMMYYYY(rangeStart)} – ${formatDisplayDateDDMMYYYY(rangeEnd)}`;

  return (
    <View style={styles.boardContainer}>
      {/* Consistent Range Header & Summary */}
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rangeTitle}>{rangeLabel}</Text>
            <Text style={styles.rangeSubtitle}>
              {totalBooked} {t('status.confirmed')} • {totalAvailable} {t('calendar.openSlotsFit')} • {totalPending} {t('status.pending')} ({CORE_SERVICE_VERTICALS.length})
            </Text>
          </View>

          {(viewMode === 'full_list' || viewMode === 'date_range') && onTogglePastHistory && (
            <TouchableOpacity
              style={[styles.historyToggleBtn, includePastHistory && styles.historyToggleBtnActive]}
              onPress={onTogglePastHistory}
              activeOpacity={0.8}
            >
              <Text style={[styles.historyToggleText, includePastHistory && styles.historyToggleTextActive]}>
                {includePastHistory ? `✓ ${tl('Showing Past History (View-Only)')}` : tl('Show Past History (View-Only)')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Date Range Picker Bar for Select From Date – To Date */}
        {viewMode === 'date_range' && (
          <View style={styles.dateRangePickerRow}>
            <TouchableOpacity
              style={styles.datePickerPill}
              onPress={onSelectFromDate}
              activeOpacity={0.8}
            >
              <Text style={styles.datePickerLabel}>{tl('From Date')}</Text>
              <Text style={styles.datePickerValue}>📅 {formatDisplayDateDDMMYYYY(rangeStart)}</Text>
            </TouchableOpacity>

            <Text style={styles.dateRangeArrow}>→</Text>

            <TouchableOpacity
              style={styles.datePickerPill}
              onPress={onSelectToDate}
              activeOpacity={0.8}
            >
              <Text style={styles.datePickerLabel}>{tl('To Date')}</Text>
              <Text style={styles.datePickerValue}>📅 {formatDisplayDateDDMMYYYY(rangeEnd)}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Service Vertical Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.verticalFilterRow}
        >
          <TouchableOpacity
            style={[styles.verticalChip, selectedVerticalFilter === 'ALL' && styles.verticalChipActive]}
            onPress={() => setSelectedVerticalFilter('ALL')}
          >
            <Text style={[styles.verticalChipText, selectedVerticalFilter === 'ALL' && styles.verticalChipTextActive]}>
              {tl('All Verticals')} ({CORE_SERVICE_VERTICALS.length})
            </Text>
          </TouchableOpacity>

          {CORE_SERVICE_VERTICALS.map((v) => {
            const active = selectedVerticalFilter === v.label;
            return (
              <TouchableOpacity
                key={v.key}
                style={[styles.verticalChip, active && styles.verticalChipActive]}
                onPress={() => setSelectedVerticalFilter(v.label)}
              >
                <Text style={[styles.verticalChipText, active && styles.verticalChipTextActive]}>
                  {v.icon} {localizeCategory(v.label, language)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Day-Wise Consistent Cards */}
      {days.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>{tl('No calendar entries in this period')}</Text>
          <Text style={styles.emptySubtitle}>
            {tl('Try expanding your date range or enabling past history to view historical records.')}
          </Text>
        </View>
      ) : (
        <>
        {visibleDays.map((day) => {
          const isSelected =
            day.date.getFullYear() === selectedDate.getFullYear() &&
            day.date.getMonth() === selectedDate.getMonth() &&
            day.date.getDate() === selectedDate.getDate();

          const visibleVerticals =
            selectedVerticalFilter === 'ALL'
              ? day.verticals.filter((v) => v.bookedCount > 0 || v.pendingCount > 0 || v.availableCount > 0).slice(0, 6)
              : day.verticals.filter((v) => v.vertical === selectedVerticalFilter);

          const filteredBookings =
            !activeVerticalDef
              ? day.bookings
              : day.bookings.filter((b) => {
                  const hay = `${b.partnerId} ${b.providerId}`.toLowerCase();
                  return activeVerticalDef.keywords.some((kw) => hay.includes(kw));
                });

          const filteredRequests =
            !activeVerticalDef
              ? [...day.incomingRequests, ...day.workOrders]
              : [...day.incomingRequests, ...day.workOrders].filter((r) => {
                  const hay = `${r.serviceName} ${r.category || ''} ${r.message}`.toLowerCase();
                  return activeVerticalDef.keywords.some((kw) => hay.includes(kw));
                });

          return (
            <View
              key={day.dateKey}
              style={[
                styles.dayCard,
                isSelected && !day.isPast && styles.dayCardSelected,
                day.isPast && styles.dayCardPast,
              ]}
            >
              {/* Day Header */}
              <View style={styles.dayHeaderRow}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => onSelectDay(day.date)}
                  activeOpacity={0.75}
                >
                  <View style={styles.dayTitleRow}>
                    <Text style={[styles.dayTitle, day.isPast && styles.pastText]}>
                      {formatLocalizedDate(day.date, language)}
                    </Text>
                    {day.isToday && (
                      <View style={styles.todayBadge}>
                        <Text style={styles.todayBadgeText}>{tl('TODAY')}</Text>
                      </View>
                    )}
                    {day.isPast && (
                      <View style={styles.pastBadge}>
                        <Text style={styles.pastBadgeText}>{tl('VIEW ONLY')}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.dayCountsText, day.isPast && styles.pastSubtext]}>
                    {tl('Booked')}: {day.bookings.length} • {tl('Available')}: {day.slots.length} • {tl('Pending Requests')}: {day.pendingRequests.length}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.newOrderBtn, day.isPast && styles.disabledBtn]}
                  onPress={() => !day.isPast && onCreateWorkOrder(day.date)}
                  disabled={day.isPast}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.newOrderBtnText, day.isPast && styles.disabledBtnText]}>
                    {tl('+ New Work Order')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Conflict Alert if any */}
              {day.conflicts.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.conflictRow, day.isPast && styles.pastSubtleBox]}
                  onPress={() => !day.isPast && onOpenConflict(c)}
                  disabled={day.isPast}
                >
                  <Text style={[styles.conflictText, day.isPast && styles.pastSubtext]}>
                    ⚠️ {tl('Overlap')}: {c.itemA.title} / {c.itemB.title} ({c.overlapMinutes}{t('calendar.min')})
                  </Text>
                </TouchableOpacity>
              ))}

              {/* Verticals Day-Wise Summary Pills */}
              {visibleVerticals.length > 0 && (
                <View style={styles.verticalSummaryRow}>
                  {visibleVerticals.map((v) => (
                    <View key={v.vertical} style={[styles.verticalStatPill, day.isPast && styles.pastSubtleBox]}>
                      <Text style={[styles.verticalStatLabel, day.isPast && styles.pastSubtext]}>
                        {v.icon} {localizeCategory(v.vertical, language)}
                      </Text>
                      <Text style={[styles.verticalStatCounts, day.isPast && styles.pastSubtext]}>
                        B:{v.bookedCount} · A:{v.availableCount} · P:{v.pendingCount}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Booked Entries */}
              {filteredBookings.map((b) => (
                <TouchableOpacity
                  key={b.id}
                  style={[styles.entryRow, styles.entryBooked, day.isPast && styles.entryPast]}
                  onPress={() => onOpenBooking(b)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.statusDot, { backgroundColor: day.isPast ? '#94A3B8' : '#10B981' }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.entryTitle, day.isPast && styles.pastText]}>
                      {b.partnerId} ({b.startTime} – {b.endTime})
                    </Text>
                    <Text style={[styles.entryMeta, day.isPast && styles.pastSubtext]}>
                      {tl('Booked')} • ${b.totalAmount} • {localizeStatus(b.status)}
                    </Text>
                  </View>
                  <Text style={[styles.entryActionHint, day.isPast && styles.pastSubtext]}>
                    {day.isPast ? tl('View') : tl('Details →')}
                  </Text>
                </TouchableOpacity>
              ))}

              {/* Available Slots */}
              {day.slots.map((s, idx) => (
                <View
                  key={`${day.dateKey}-slot-${idx}`}
                  style={[styles.entryRow, styles.entryAvailable, day.isPast && styles.entryPast]}
                >
                  <View style={[styles.statusDot, { backgroundColor: day.isPast ? '#94A3B8' : '#38BDF8' }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.entryTitle, day.isPast && styles.pastText]}>
                      {tl('Available Window')} ({s.startTime} – {s.endTime})
                    </Text>
                    <Text style={[styles.entryMeta, day.isPast && styles.pastSubtext]}>
                      {tl('Open for all service verticals')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.slotBookBtn, day.isPast && styles.disabledBtn]}
                    onPress={() => !day.isPast && onSelectDay(day.date)}
                    disabled={day.isPast}
                  >
                    <Text style={[styles.slotBookBtnText, day.isPast && styles.disabledBtnText]}>
                      {day.isPast ? tl('View Only') : tl('Manage')}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}

              {/* Pending Requests & Work Orders */}
              {filteredRequests.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.entryRow, styles.entryPending, day.isPast && styles.entryPast]}
                  onPress={() => onOpenRequest(r, day.isPast)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.statusDot, { backgroundColor: day.isPast ? '#94A3B8' : '#F5A623' }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.entryTitle, day.isPast && styles.pastText]}>
                      {r.serviceName} {r.startTime ? `(${r.startTime}–${r.endTime || ''})` : ''}
                    </Text>
                    <Text style={[styles.entryMeta, day.isPast && styles.pastSubtext]}>
                      {r.type === 'work_order' ? tl('Work Order') : tl('Pending Request')} • {localizeCategory(r.category || 'Event Service', language)} • ${r.estimatedAmount} • {localizeStatus(r.status)}
                    </Text>
                  </View>
                  <Text style={[styles.entryActionHint, day.isPast && styles.pastSubtext]}>
                    {day.isPast ? tl('View Only') : tl('Inspect →')}
                  </Text>
                </TouchableOpacity>
              ))}

              {filteredBookings.length === 0 && day.slots.length === 0 && filteredRequests.length === 0 && (
                <Text style={styles.noItemsText}>
                  {tl('No entries matching current filter for this date.')}
                </Text>
              )}
            </View>
          );
        })}
        {remainingDaysCount > 0 && (
          <TouchableOpacity
            style={styles.loadMoreBtn}
            onPress={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={styles.loadMoreBtnText}>
              {tl('Load more days')} ({remainingDaysCount})
            </Text>
          </TouchableOpacity>
        )}
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  boardContainer: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    gap: 12,
  },
  loadMoreBtn: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 4,
    marginBottom: 8,
  },
  loadMoreBtnText: {
    color: '#F5A623',
    fontSize: 14,
    fontWeight: '700',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  rangeTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  rangeSubtitle: {
    fontSize: 13,
    color: '#475569',
    marginTop: 2,
    fontWeight: '500',
  },
  historyToggleBtn: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  historyToggleBtnActive: {
    backgroundColor: '#1E293B',
    borderColor: '#1E293B',
  },
  historyToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  historyToggleTextActive: {
    color: '#F8FAFC',
  },
  dateRangePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  datePickerPill: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  datePickerLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  datePickerValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  dateRangeArrow: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748B',
  },
  verticalFilterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  verticalChip: {
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  verticalChipActive: {
    backgroundColor: '#1A2232',
    borderColor: '#1A2232',
  },
  verticalChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  verticalChipTextActive: {
    color: '#F5A623',
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  dayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  dayCardSelected: {
    borderColor: '#F5A623',
    borderWidth: 2,
  },
  dayCardPast: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.72,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  dayTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  todayBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  todayBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  pastBadge: {
    backgroundColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pastBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
  },
  dayCountsText: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    fontWeight: '600',
  },
  newOrderBtn: {
    backgroundColor: '#F5A623',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  newOrderBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  disabledBtn: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
    opacity: 0.65,
  },
  disabledBtnText: {
    color: '#64748B',
  },
  pastText: {
    color: '#64748B',
  },
  pastSubtext: {
    color: '#94A3B8',
  },
  pastSubtleBox: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  conflictRow: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  conflictText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  verticalSummaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  verticalStatPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  verticalStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  verticalStatCounts: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  entryBooked: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  entryAvailable: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  entryPending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  entryPast: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  entryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  entryMeta: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  entryActionHint: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  slotBookBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  slotBookBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  noItemsText: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
});
