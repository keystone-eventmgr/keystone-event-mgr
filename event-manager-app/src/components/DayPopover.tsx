/**
 * X9 — Day Popover (CalBridge Wireframe X9)
 * Compact popover opened from calendar +n more affordance or day cell.
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import type { Booking, ServiceRequest } from '@/types';
import type { ConflictRecord } from '@/lib/conflicts';
import { formatLocalizedDate } from '@/lib/i18n';
import { useTranslation } from '@/lib/useTranslation';

interface DayPopoverProps {
  visible: boolean;
  date: Date | null;
  bookings: Booking[];
  requests: ServiceRequest[];
  conflict?: ConflictRecord;
  readOnly?: boolean;
  onClose: () => void;
  onAddEvent: (date: Date) => void;
  onOpenDayAgenda: (date: Date) => void;
  onSelectConflict?: (conflict: ConflictRecord) => void;
}

export function DayPopover({
  visible,
  date,
  bookings,
  requests,
  conflict,
  readOnly = false,
  onClose,
  onAddEvent,
  onOpenDayAgenda,
  onSelectConflict,
}: DayPopoverProps) {
  const { language, tl } = useTranslation();
  if (!visible || !date) return null;

  const formattedHeader = formatLocalizedDate(date, language);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.popoverCard}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{formattedHeader}</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel={tl('Close popover')}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* List of items */}
          <ScrollView style={styles.itemList} showsVerticalScrollIndicator={false}>
            {/* Bookings */}
            {bookings.map(b => (
              <View key={b.id} style={styles.itemRow}>
                <Text style={styles.itemTime}>
                  {b.startTime}–{b.endTime}
                </Text>
                <View style={styles.badgeBooked}>
                  <Text style={styles.badgeBookedText}>[B]</Text>
                </View>
                <Text style={styles.itemTitle} numberOfLines={1}>
                  {b.partnerId}
                </Text>
              </View>
            ))}

            {/* Requests */}
            {requests.map(r => (
              <View key={r.id} style={styles.itemRow}>
                <Text style={styles.itemTime}>
                  {r.startTime || '12:00'}
                </Text>
                <View
                  style={
                    r.status === 'open'
                      ? styles.badgeOpen
                      : styles.badgeResponse
                  }
                >
                  <Text
                    style={
                      r.status === 'open'
                        ? styles.badgeOpenText
                        : styles.badgeResponseText
                    }
                  >
                    {r.status === 'open' ? '[O]' : '[R]'}
                  </Text>
                </View>
                <Text style={styles.itemTitle} numberOfLines={1}>
                  {r.serviceName} ({r.type === 'work_order' ? tl('Dispatched') : tl('Proposed')})
                </Text>
              </View>
            ))}

            {/* Conflict item banner if present */}
            {conflict && !conflict.resolved && (
              <TouchableOpacity
                style={styles.conflictRow}
                onPress={() => {
                  onClose();
                  if (onSelectConflict) onSelectConflict(conflict);
                }}
              >
                <Text style={styles.conflictIcon}>(!)</Text>
                <Text style={styles.conflictText}>
                  {conflict.overlapMinutes}{tl('m')} {tl('clash')} · {tl('Tap to resolve')}
                </Text>
              </TouchableOpacity>
            )}

            {bookings.length === 0 && requests.length === 0 && !conflict && (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>{tl('No items scheduled for this day')}</Text>
              </View>
            )}
          </ScrollView>

          {/* Actions */}
          <View style={styles.actionsFooter}>
            <TouchableOpacity
              style={[styles.addEventBtn, readOnly && { opacity: 0.45, backgroundColor: '#334155', borderColor: '#475569' }]}
              disabled={readOnly}
              onPress={() => {
                if (readOnly) return;
                onClose();
                onAddEvent(date);
              }}
            >
              <Text style={[styles.addEventBtnText, readOnly && { color: '#94A3B8' }]}>
                {readOnly ? tl('View Only (Past)') : tl('+ Add event')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.openDayBtn}
              onPress={() => {
                onClose();
                onOpenDayAgenda(date);
              }}
            >
              <Text style={styles.openDayBtnText}>{tl('Open day')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  backdropTouchable: {
    ...StyleSheet.absoluteFill,
  },
  popoverCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#1A2232',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A364F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#222C3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  itemList: {
    maxHeight: 240,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(42, 54, 79, 0.5)',
    gap: 8,
  },
  itemTime: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    width: 76,
  },
  badgeBooked: {
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeBookedText: {
    color: '#4ADE80',
    fontSize: 10,
    fontWeight: '800',
  },
  badgeOpen: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeOpenText: {
    color: '#93C5FD',
    fontSize: 10,
    fontWeight: '800',
  },
  badgeResponse: {
    backgroundColor: 'rgba(245, 166, 35, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeResponseText: {
    color: '#F5A623',
    fontSize: 10,
    fontWeight: '800',
  },
  itemTitle: {
    fontSize: 13,
    color: '#F8FAFC',
    fontWeight: '500',
    flex: 1,
  },
  conflictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 119, 6, 0.15)',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 6,
    padding: 8,
    marginTop: 8,
    gap: 8,
  },
  conflictIcon: {
    color: '#F5A623',
    fontWeight: '800',
    fontSize: 12,
  },
  conflictText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyWrap: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
  },
  actionsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
    gap: 10,
  },
  addEventBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#222C3F',
  },
  addEventBtnText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  openDayBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#F5A623',
  },
  openDayBtnText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
  },
});
