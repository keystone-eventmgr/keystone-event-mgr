/**
 * Screen P2: Partner Calendar Week View Component
 * Wireframe reference: Screen P2 (Page 4 of Brightbook wireframes)
 * "Nov 23 – 27, 2026"
 * Legend: Solid = confirmed, Dashed = pending, Hatched = unavailable, Tinted = open to book
 * Interactive Right-Hand "Event preview" panel with [Confirm] & [Propose time] actions
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { formatINR } from '@/lib/admin';
import {
  CalendarWeekEvent,
  CalendarFilterState,
  SEED_WEEK_EVENTS,
  INITIAL_CALENDAR_FILTERS,
  WEEK_DAYS,
  filterWeekEvents,
  confirmCalendarEvent,
  proposeCalendarEventTime,
} from '@/lib/partner-calendar';
import { useTranslation } from '@/lib/useTranslation';

interface PartnerWeekViewProps {
  onOpenEventDetails?: (event: CalendarWeekEvent) => void;
  onViewChange?: (view: 'day' | 'week' | 'month') => void;
}

export function PartnerWeekView({ onOpenEventDetails, onViewChange }: PartnerWeekViewProps) {
  const { tl, localizeStatus, weekdays } = useTranslation();
  const { isMobile, isTablet } = useResponsive();
  const [events, setEvents] = useState<CalendarWeekEvent[]>(SEED_WEEK_EVENTS);
  const [filters, setFilters] = useState<CalendarFilterState>(INITIAL_CALENDAR_FILTERS);
  const [selectedEventId, setSelectedEventId] = useState<string>('wk-2'); // Defaults to Launch AV (pending)
  const [perspective, setPerspective] = useState<'provider' | 'requester'>('provider');

  // Propose time modal state
  const [proposeModalVisible, setProposeModalVisible] = useState(false);
  const [proposedStartTime, setProposedStartTime] = useState('15:00');
  const [proposedEndTime, setProposedEndTime] = useState('18:00');

  // Set availability modal state
  const [availabilityModalVisible, setAvailabilityModalVisible] = useState(false);

  const filteredEvents = filterWeekEvents(events, filters);
  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];

  const handleConfirm = (id: string) => {
    setEvents((prev) => confirmCalendarEvent(prev, id));
  };

  const handleProposeTime = () => {
    if (selectedEvent) {
      setEvents((prev) =>
        proposeCalendarEventTime(prev, selectedEvent.id, proposedStartTime, proposedEndTime)
      );
      setProposeModalVisible(false);
    }
  };

  const toggleFilter = (key: keyof CalendarFilterState) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getEventBoxStyle = (ev: CalendarWeekEvent) => {
    switch (ev.visualStyle) {
      case 'solid':
        return styles.eventSolid;
      case 'dashed':
        return styles.eventDashed;
      case 'hatched':
        return styles.eventHatched;
      case 'tinted':
        return styles.eventTinted;
      default:
        return styles.eventSolid;
    }
  };

  const getEventTextStyle = (ev: CalendarWeekEvent) => {
    switch (ev.visualStyle) {
      case 'solid':
        return styles.eventTextSolid;
      case 'dashed':
        return styles.eventTextDashed;
      case 'hatched':
        return styles.eventTextHatched;
      case 'tinted':
        return styles.eventTextTinted;
      default:
        return styles.eventTextSolid;
    }
  };

  return (
    <View style={styles.container}>
      {/* HEADER CONTROLS BAR */}
      <View style={styles.topControlBar}>
        <View style={styles.dateNavRow}>
          <TouchableOpacity style={styles.todayBtn}>
            <Text style={styles.todayBtnText}>{tl('Today')}</Text>
          </TouchableOpacity>

          <View style={styles.dateArrowsGroup}>
            <TouchableOpacity style={styles.arrowBtn}>
              <Text style={styles.arrowText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.dateRangeText}>{tl('Nov 23 – 27, 2026')}</Text>
            <TouchableOpacity style={styles.arrowBtn}>
              <Text style={styles.arrowText}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.viewTogglesRow}>
          {/* Day / Week / Month Switcher */}
          <View style={styles.viewTabs}>
            <TouchableOpacity
              style={styles.viewTab}
              onPress={() => onViewChange?.('day')}
            >
              <Text style={styles.viewTabText}>{tl('Day')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewTab, styles.viewTabActive]}
              onPress={() => onViewChange?.('week')}
            >
              <Text style={[styles.viewTabText, styles.viewTabTextActive]}>{tl('Week')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.viewTab}
              onPress={() => onViewChange?.('month')}
            >
              <Text style={styles.viewTabText}>{tl('Month')}</Text>
            </TouchableOpacity>
          </View>

          {/* Perspective switch */}
          <TouchableOpacity
            style={styles.perspectiveBtn}
            onPress={() => setPerspective((p) => (p === 'provider' ? 'requester' : 'provider'))}
          >
            <Text style={styles.perspectiveText}>
              {perspective === 'provider' ? tl('As provider') : tl('As requester')}
            </Text>
          </TouchableOpacity>

          {/* Availability & New Event CTA */}
          <TouchableOpacity
            style={styles.secondaryHeaderBtn}
            onPress={() => setAvailabilityModalVisible(true)}
          >
            <Text style={styles.secondaryHeaderBtnText}>{tl('Set availability')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryHeaderBtn}>
            <Text style={styles.primaryHeaderBtnText}>{tl('+ New event')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* FILTER & LEGEND STRIP */}
      <View style={styles.legendBar}>
        <Text style={styles.legendLabel}>{tl('Show:')}</Text>
        <TouchableOpacity
          style={styles.legendCheckItem}
          onPress={() => toggleFilter('showBooked')}
        >
          <View style={[styles.legendBox, styles.legendSolid]} />
          <Text style={[styles.legendText, !filters.showBooked && styles.legendTextOff]}>
            {tl('Booked (Solid)')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.legendCheckItem}
          onPress={() => toggleFilter('showPending')}
        >
          <View style={[styles.legendBox, styles.legendDashed]} />
          <Text style={[styles.legendText, !filters.showPending && styles.legendTextOff]}>
            {tl('Pending (Dashed)')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.legendCheckItem}
          onPress={() => toggleFilter('showUnavailable')}
        >
          <View style={[styles.legendBox, styles.legendHatched]} />
          <Text style={[styles.legendText, !filters.showUnavailable && styles.legendTextOff]}>
            {tl('Unavailable (Hatched)')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.legendCheckItem}
          onPress={() => toggleFilter('showOpenSlots')}
        >
          <View style={[styles.legendBox, styles.legendTinted]} />
          <Text style={[styles.legendText, !filters.showOpenSlots && styles.legendTextOff]}>
            {tl('Open to book (Tinted)')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2-COLUMN MAIN BODY: WEEK SCHEDULE GRID + PREVIEW PANEL */}
      <View style={[styles.mainBody, (isMobile || isTablet) && styles.mainBodyStacked]}>
        {/* WEEK SCHEDULE GRID */}
        <ScrollView horizontal={isMobile} showsHorizontalScrollIndicator={true} style={styles.gridScroll}>
          <View style={styles.weekGridContainer}>
            {/* Day columns header */}
            <View style={styles.gridHeaderRow}>
              <View style={styles.timeAxisHeaderCell} />
              {WEEK_DAYS.map((wd) => (
                <View key={wd.fullDate} style={styles.dayHeaderCell}>
                  <Text style={styles.dayHeaderLabel}>{`${weekdays[new Date(`${wd.fullDate}T00:00:00`).getDay()]} ${wd.dateNum}`}</Text>
                </View>
              ))}
            </View>

            {/* Time Grid Rows */}
            <View style={styles.gridRowsContainer}>
              {['09:00', '11:00', '14:00', '16:00'].map((timeStr) => (
                <View key={timeStr} style={styles.gridRow}>
                  {/* Time label */}
                  <View style={styles.timeLabelCell}>
                    <Text style={styles.timeLabelText}>{timeStr}</Text>
                  </View>

                  {/* 5 Day Cells for this time block */}
                  {WEEK_DAYS.map((wd) => {
                    const cellEvents = filteredEvents.filter((ev) => {
                      if (ev.dayLabel !== wd.label) return false;
                      const evHour = parseInt(ev.startTime.split(':')[0], 10);
                      const rowHour = parseInt(timeStr.split(':')[0], 10);
                      return evHour >= rowHour && evHour < rowHour + 2;
                    });

                    return (
                      <View key={wd.fullDate} style={styles.dayGridCell}>
                        {cellEvents.map((ev) => {
                          const isSelected = selectedEvent?.id === ev.id;
                          return (
                            <TouchableOpacity
                              key={ev.id}
                              style={[
                                styles.eventTile,
                                getEventBoxStyle(ev),
                                isSelected && styles.eventTileSelected,
                              ]}
                              onPress={() => setSelectedEventId(ev.id)}
                              activeOpacity={0.8}
                            >
                              <Text
                                style={[styles.eventTileTitle, getEventTextStyle(ev)]}
                                numberOfLines={1}
                              >
                                {ev.title}
                              </Text>
                              <Text
                                style={[styles.eventTileClient, getEventTextStyle(ev)]}
                                numberOfLines={1}
                              >
                                {ev.client}
                              </Text>
                              {ev.status === 'pending' && (
                                <Text style={styles.pendingTag}>· {tl('Pending')}</Text>
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>

        {/* RIGHT SIDE PREVIEW PANEL */}
        {selectedEvent && (
          <View style={styles.previewDrawer}>
            <View style={styles.previewHeader}>
              <Text style={styles.previewHeaderTitle}>{tl('Event preview')}</Text>
              <View
                style={[
                  styles.previewStatusPill,
                  selectedEvent.status === 'confirmed'
                    ? styles.pillConfirmed
                    : selectedEvent.status === 'pending'
                    ? styles.pillPending
                    : styles.pillUnavailable,
                ]}
              >
                <Text
                  style={[
                    styles.previewStatusText,
                    selectedEvent.status === 'confirmed'
                      ? styles.pillTextConfirmed
                      : selectedEvent.status === 'pending'
                      ? styles.pillTextPending
                      : styles.pillTextUnavailable,
                  ]}
                >
                  {localizeStatus(selectedEvent.status)}
                </Text>
              </View>
            </View>

            <View style={styles.previewBody}>
              <Text style={styles.previewTitle}>{selectedEvent.title}</Text>
              <Text style={styles.previewDateTime}>
                {selectedEvent.dayLabel} Nov, {selectedEvent.startTime} – {selectedEvent.endTime}
              </Text>
              <Text style={styles.previewClient}>
                {selectedEvent.client} {selectedEvent.status === 'pending' ? `· ${tl('Pending')}` : ''}
              </Text>

              {selectedEvent.location && (
                <Text style={styles.previewMeta}>📍 {selectedEvent.location}</Text>
              )}
              {selectedEvent.price ? (
                <Text style={styles.previewMeta}>
                  💰 {formatINR(selectedEvent.price)}
                </Text>
              ) : null}
              {selectedEvent.notes && (
                <Text style={styles.previewNotes}>{selectedEvent.notes}</Text>
              )}
            </View>

            {/* Action Buttons: [Confirm] and [Propose time] */}
            <View style={styles.previewActionsStack}>
              {selectedEvent.status === 'pending' && (
                <TouchableOpacity
                  style={styles.confirmBtn}
                  onPress={() => handleConfirm(selectedEvent.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmBtnText}>✓ {tl('Confirm')}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.proposeBtn}
                onPress={() => setProposeModalVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.proposeBtnText}>{tl('Propose time')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.detailsLinkBtn}
                onPress={() => onOpenEventDetails?.(selectedEvent)}
                activeOpacity={0.7}
              >
                <Text style={styles.detailsLinkText}>{tl('Open details →')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* PDF FOOTNOTE */}
      <View style={styles.footnoteBox}>
        <Text style={styles.footnoteText}>
          Solid = confirmed, dashed = pending, hatched = unavailable, tinted = open to book. Clicking an event opens the preview panel; &quot;Open details&quot; leads to the Event detail screen.
        </Text>
      </View>

      {/* PROPOSE TIME MODAL */}
      <Modal
        visible={proposeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProposeModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Propose Alternative Time')}</Text>
            <Text style={styles.modalSubtitle}>
              {tl('Suggest a new time window for')} {selectedEvent?.title} ({selectedEvent?.client}).
            </Text>

            <View style={styles.timeInputsRow}>
              <View style={styles.timeInputCol}>
                <Text style={styles.timeInputLabel}>{tl('Start Time')}</Text>
                <TextInput
                  style={styles.timeInput}
                  value={proposedStartTime}
                  onChangeText={setProposedStartTime}
                  placeholder="15:00"
                />
              </View>
              <Text style={styles.timeHyphen}>—</Text>
              <View style={styles.timeInputCol}>
                <Text style={styles.timeInputLabel}>{tl('End Time')}</Text>
                <TextInput
                  style={styles.timeInput}
                  value={proposedEndTime}
                  onChangeText={setProposedEndTime}
                  placeholder="18:00"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setProposeModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleProposeTime}
              >
                <Text style={styles.modalSubmitText}>{tl('Send Proposal')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SET AVAILABILITY MODAL */}
      <Modal
        visible={availabilityModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAvailabilityModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Set Weekly Availability')}</Text>
            <Text style={styles.modalSubtitle}>
              {tl('Configure open slots and block days. Requesters will only be able to instant book within open slots.')}
            </Text>

            <View style={styles.quickAvailabilityInfo}>
              <Text style={styles.quickAvailText}>
                • {tl('Operating Hours')}: {tl('Mon – Fri')}, 09:00 – 18:00{'\n'}
                • {tl('Weekends')}: {tl('Closed')}{'\n'}
                • {tl('Minimum lead time')}: 3 {tl('days')}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.modalSubmitBtn}
              onPress={() => setAvailabilityModalVisible(false)}
            >
              <Text style={styles.modalSubmitText}>{tl('Save Availability')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  topControlBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  dateNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  todayBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  dateArrowsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '700',
  },
  dateRangeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  viewTogglesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  viewTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
  },
  viewTab: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  viewTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  viewTabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  viewTabTextActive: {
    color: '#0284C7',
    fontWeight: '700',
  },
  perspectiveBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  perspectiveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  secondaryHeaderBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  secondaryHeaderBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  primaryHeaderBtn: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#0284C7',
  },
  primaryHeaderBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  legendBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  legendCheckItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendBox: {
    width: 14,
    height: 14,
    borderRadius: 3,
  },
  legendSolid: {
    backgroundColor: '#0284C7',
  },
  legendDashed: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#D97706',
    borderStyle: 'dashed',
  },
  legendHatched: {
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#94A3B8',
  },
  legendTinted: {
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  legendText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  legendTextOff: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  mainBody: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  mainBodyStacked: {
    flexDirection: 'column',
  },
  gridScroll: {
    flex: 1,
    width: '100%',
  },
  weekGridContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    minWidth: 540,
  },
  gridHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  timeAxisHeaderCell: {
    width: 60,
  },
  dayHeaderCell: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#E2E8F0',
  },
  dayHeaderLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  gridRowsContainer: {},
  gridRow: {
    flexDirection: 'row',
    minHeight: 76,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  timeLabelCell: {
    width: 60,
    paddingTop: 8,
    alignItems: 'center',
  },
  timeLabelText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  dayGridCell: {
    flex: 1,
    borderLeftWidth: 1,
    borderLeftColor: '#F1F5F9',
    padding: 4,
    gap: 4,
  },
  eventTile: {
    padding: 6,
    borderRadius: 6,
  },
  eventTileSelected: {
    borderWidth: 2,
    borderColor: '#0284C7',
  },
  eventSolid: {
    backgroundColor: '#0284C7',
  },
  eventDashed: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#D97706',
    borderStyle: 'dashed',
  },
  eventHatched: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  eventTinted: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  eventTileTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  eventTileClient: {
    fontSize: 11,
    marginTop: 1,
  },
  pendingTag: {
    fontSize: 10,
    color: '#D97706',
    fontStyle: 'italic',
  },
  eventTextSolid: {
    color: '#FFFFFF',
  },
  eventTextDashed: {
    color: '#92400E',
  },
  eventTextHatched: {
    color: '#64748B',
  },
  eventTextTinted: {
    color: '#0369A1',
  },
  previewDrawer: {
    width: 280,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 8,
  },
  previewHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  previewStatusPill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  pillConfirmed: {
    backgroundColor: '#DCFCE7',
  },
  pillPending: {
    backgroundColor: '#FEF3C7',
  },
  pillUnavailable: {
    backgroundColor: '#F1F5F9',
  },
  previewStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  pillTextConfirmed: {
    color: '#166534',
  },
  pillTextPending: {
    color: '#92400E',
  },
  pillTextUnavailable: {
    color: '#64748B',
  },
  previewBody: {
    gap: 6,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  previewDateTime: {
    fontSize: 13,
    color: '#0284C7',
    fontWeight: '600',
  },
  previewClient: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  previewMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  previewNotes: {
    fontSize: 12,
    color: '#475569',
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    padding: 8,
    marginTop: 4,
    lineHeight: 16,
  },
  previewActionsStack: {
    gap: 8,
    marginTop: 6,
  },
  confirmBtn: {
    backgroundColor: '#059669',
    paddingVertical: 9,
    borderRadius: 6,
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  proposeBtn: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 9,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  proposeBtnText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 13,
  },
  detailsLinkBtn: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  detailsLinkText: {
    color: '#0284C7',
    fontWeight: '600',
    fontSize: 13,
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 12,
  },
  footnoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    width: '100%',
    maxWidth: 420,
    gap: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  timeInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timeInputCol: {
    flex: 1,
    gap: 4,
  },
  timeInputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  timeHyphen: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modalSubmitBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#0284C7',
    alignItems: 'center',
  },
  modalSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickAvailabilityInfo: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickAvailText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
  },
});
