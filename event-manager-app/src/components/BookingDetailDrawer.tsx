/**
 * X2 — Booking Detail Drawer (CalBridge Wireframe X2)
 * 480px shared booking record with requester & provider role variants, windows & crew details.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import type { Booking } from '@/types';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import { AddToCalendarMenu } from '@/components/AddToCalendarMenu';
import { FEATURE_FLAGS } from '@/lib/feature-flags';
import { buildRunningLateMessage } from '@/lib/reminder-ladder';

interface BookingDetailDrawerProps {
  visible: boolean;
  booking: Booking | null;
  role?: 'requester' | 'provider';
  readOnly?: boolean;
  onClose: () => void;
  onMessage?: (booking: Booking) => void;
  onRequestChange?: (booking: Booking) => void;
  onCancelBooking?: (bookingId: string) => void;
}

export function BookingDetailDrawer({
  visible,
  booking,
  role = 'requester',
  readOnly = false,
  onClose,
  onMessage,
  onRequestChange,
  onCancelBooking,
}: BookingDetailDrawerProps) {
  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const [arrivalFeedback, setArrivalFeedback] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(Boolean(booking?.mutedReminders));
  if (!booking) return null;

  const bkCode = `BK-${booking.id.substring(0, 4).toUpperCase()}`;
  const formattedDate = booking.date
    ? new Date(booking.date).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : 'Dec 14';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, isMobile && styles.backdropMobile]}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.drawerCard, isMobile && styles.drawerCardMobile]}>
          {isMobile && (
            <View style={styles.sheetHandleContainer}>
              <View style={styles.sheetHandleBar} />
            </View>
          )}
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.headerTitle}>
                  {bkCode} · {booking.partnerId}
                </Text>
              </View>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>
                  [{booking.status.toUpperCase()}] confirmed Nov 18, 14:20 CET
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Meta Information Cards */}
            <View style={styles.sectionCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('PROVIDER')}</Text>
                <View style={styles.infoValueRow}>
                  <Text style={styles.infoValueText}>
                    BrightAV Services · ★4.9
                  </Text>
                  {onMessage && (
                    <TouchableOpacity
                      onPress={() => onMessage(booking)}
                      style={styles.inlineActionBtn}
                    >
                      <Text style={styles.inlineActionText}>{tl('Message →')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('CLIENT')}</Text>
                <Text style={styles.infoValueText}>
                  {booking.partnerId || 'Northwind Ops'}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('EVENT')}</Text>
                <Text style={styles.infoValueText}>
                  EVT-118 · Sales Kickoff &apos;27
                </Text>
              </View>
            </View>

            {/* Time Windows */}
            <View style={styles.sectionCard}>
              <Text style={styles.cardHeaderTitle}>{tl('WINDOWS')}</Text>
              <View style={styles.windowItem}>
                <Text style={styles.windowBullet}>•</Text>
                <Text style={styles.windowText}>
                  {formattedDate} · {booking.startTime}–{booking.endTime} · operational window
                </Text>
              </View>
              <View style={styles.windowItem}>
                <Text style={styles.windowBullet}>•</Text>
                <Text style={styles.windowText}>
                  {formattedDate} · 17:00–19:00 · teardown & site handover
                </Text>
              </View>
            </View>

            {/* Location & Commercials */}
            <View style={styles.sectionCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('WHERE')}</Text>
                <Text style={styles.infoValueText}>{tl('Berlin HQ, Hall B · dock 2')}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('PRICE')}</Text>
                <Text style={[styles.infoValueText, styles.priceText]}>
                  ${booking.totalAmount.toFixed(2)} fixed · incl. 1 lead tech
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('CANCEL')}</Text>
                <Text style={styles.infoValueText}>{tl('free ≥7d before · 50% &lt;7d')}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{tl('PAYMENT')}</Text>
                <Text style={styles.infoValueText}>{tl('Direct net 14 escrow payout')}</Text>
              </View>
            </View>

            {/* Crew Details (Role variant: hidden for pure requester) */}
            <View style={styles.sectionCard}>
              <View style={styles.crewHeaderRow}>
                <Text style={styles.cardHeaderTitle}>
                  CREW ALLOCATION {role === 'provider' ? '(PROVIDER VIEW)' : '(INTERNAL)'}
                </Text>
              </View>
              <Text style={styles.crewDetailsText}>
                Crew 1 (Lead Audio + Video Op) · Cargo Van 2 · LED wall 6×3 m rigging
              </Text>
            </View>

            {/* Add to Device Calendar (Apple .ics, Google, Outlook) */}
            <AddToCalendarMenu booking={booking} />

            {/* Smart Arrival & Reminder Actions (available directly on the booking page) */}
            {FEATURE_FLAGS.SMART_REMINDERS && booking.status !== 'cancelled' && (
              <View style={styles.reminderCard}>
                <View style={styles.reminderHeaderRow}>
                  <Text style={styles.reminderHeading}>🚗 Smart Arrival & Reminders</Text>
                  <TouchableOpacity
                    style={[styles.muteChip, muted && styles.muteChipActive]}
                    onPress={() => {
                      const next = !muted;
                      setMuted(next);
                      setArrivalFeedback(next ? 'Reminders muted for this appointment' : 'Reminders enabled');
                    }}
                  >
                    <Text style={[styles.muteChipText, muted && styles.muteChipTextActive]}>
                      {muted ? '🔕 Muted' : '🔔 Active'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.arrivalActionsRow}>
                  <TouchableOpacity
                    style={styles.onMyWayBtn}
                    disabled={readOnly}
                    onPress={() => setArrivalFeedback("✓ Confirmed: I'm on my way (remaining reminders cancelled)")}
                  >
                    <Text style={styles.onMyWayBtnText}>{tl('I&apos;m on my way')}</Text>
                  </TouchableOpacity>

                  {([5, 10, 15] as const).map((mins) => (
                    <TouchableOpacity
                      key={mins}
                      style={styles.lateBtn}
                      disabled={readOnly}
                      onPress={() => setArrivalFeedback(`✓ Sent: "${buildRunningLateMessage(booking, mins)}"`)}
                    >
                      <Text style={styles.lateBtnText}>+{mins}m late</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {arrivalFeedback && <Text style={styles.arrivalFeedbackText}>{arrivalFeedback}</Text>}
              </View>
            )}

            {/* Activity Audit Trail */}
            <View style={styles.auditBox}>
              <Text style={styles.auditTitle}>{tl('ACTIVITY & AUDIT LOG')}</Text>
              <Text style={styles.auditLine}>• Nov 18 accepted at proposed terms</Text>
              <Text style={styles.auditLine}>• Nov 17 quote ${booking.totalAmount.toFixed(2)} sent</Text>
              <Text style={styles.auditLine}>• Nov 16 booking hold requested</Text>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            {onMessage && (
              <TouchableOpacity
                style={[styles.messageBtn, readOnly && { opacity: 0.45 }]}
                disabled={readOnly}
                onPress={() => !readOnly && onMessage(booking)}
              >
                <Text style={styles.messageBtnText}>{t('cal.messageClient')}</Text>
              </TouchableOpacity>
            )}

            {onRequestChange && (
              <TouchableOpacity
                style={[styles.changeBtn, readOnly && { opacity: 0.45 }]}
                disabled={readOnly}
                onPress={() => !readOnly && onRequestChange(booking)}
              >
                <Text style={styles.changeBtnText}>{t('cal.reschedule')}</Text>
              </TouchableOpacity>
            )}

            {onCancelBooking && booking.status !== 'cancelled' && (
              <TouchableOpacity
                style={[styles.cancelBtn, readOnly && { opacity: 0.45 }]}
                disabled={readOnly}
                onPress={() => !readOnly && onCancelBooking(booking.id)}
              >
                <Text style={styles.cancelBtnText}>{tl('Cancel…')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 20, 0.75)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdropMobile: {
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  backdropTouchable: {
    flex: 1,
  },
  drawerCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#1A2232',
    borderLeftWidth: 1,
    borderLeftColor: '#2A364F',
    flexDirection: 'column',
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
  },
  drawerCardMobile: {
    maxWidth: '100%',
    height: '88%',
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  sheetHandleContainer: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: '#151D2A',
  },
  sheetHandleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#475569',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  statusPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginTop: 6,
  },
  statusPillText: {
    color: '#4ADE80',
    fontSize: 11,
    fontWeight: '700',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#222C3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
  },
  sectionCard: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  infoValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoValueText: {
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  priceText: {
    color: '#4ADE80',
    fontWeight: '700',
  },
  inlineActionBtn: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  inlineActionText: {
    color: '#F5A623',
    fontSize: 11,
    fontWeight: '700',
  },
  windowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  windowBullet: {
    color: '#60A5FA',
    fontSize: 14,
  },
  windowText: {
    color: '#CBD5E1',
    fontSize: 13,
  },
  crewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  crewDetailsText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  auditBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    gap: 4,
  },
  auditTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  auditLine: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  messageBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#2A364F',
  },
  messageBtnText: {
    color: '#F8FAFC',
    fontWeight: '600',
    fontSize: 13,
  },
  changeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderWidth: 1,
    borderColor: '#F5A623',
  },
  changeBtnText: {
    color: '#F5A623',
    fontWeight: '700',
    fontSize: 13,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  cancelBtnText: {
    color: '#F87171',
    fontWeight: '600',
    fontSize: 13,
  },
  reminderCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
    marginTop: 10,
  },
  reminderHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderHeading: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  muteChip: {
    backgroundColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  muteChipActive: { backgroundColor: '#1E293B' },
  muteChipText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  muteChipTextActive: { color: '#F5A623' },
  arrivalActionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  onMyWayBtn: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  onMyWayBtnText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  lateBtn: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  lateBtnText: { fontSize: 11, fontWeight: '700', color: '#92400E' },
  arrivalFeedbackText: { fontSize: 11, fontWeight: '700', color: '#0F766E' },
});
