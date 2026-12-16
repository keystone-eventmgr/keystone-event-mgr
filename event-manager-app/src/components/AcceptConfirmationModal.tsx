/**
 * X4 — Accept Confirmation Modal (CalBridge Wireframe X4)
 * Requester confirmation before booking creation with conflict intercept & auto-decline options.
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
import type { Booking, ServiceRequest } from '@/types';
import type { ConflictRecord } from '@/lib/conflicts';
import { AddToCalendarMenu } from '@/components/AddToCalendarMenu';
import { useTranslation } from '@/lib/useTranslation';
import { formatLocalizedDate } from '@/lib/i18n';

interface AcceptConfirmationModalProps {
  visible: boolean;
  request: ServiceRequest | null;
  conflict?: ConflictRecord | null;
  onClose: () => void;
  onOpenConflictResolve?: (conflict: ConflictRecord) => void;
  onConfirmAccept: (
    requestId: string,
    autoDeclineOthers: boolean,
    addToCalendar: boolean
  ) => void;
}

export function AcceptConfirmationModal({
  visible,
  request,
  conflict,
  onClose,
  onOpenConflictResolve,
  onConfirmAccept,
}: AcceptConfirmationModalProps) {
  const { tl, language } = useTranslation();
  const [notifyOtherProviders, setNotifyOtherProviders] = useState(true);
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [isConfirming, setIsConfirming] = useState(false);

  if (!request) return null;

  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      await onConfirmAccept(request.id, notifyOtherProviders, addToCalendar);
      onClose();
    } finally {
      setIsConfirming(false);
    }
  };

  const reqCode = `REQ-${request.id.substring(0, 4).toUpperCase()}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Confirm booking — {reqCode}</Text>
              <Text style={styles.headerSubtitle}>
                {request.providerId || 'Selected Provider'} · ★4.8 (120+ jobs)
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Service & Terms Grid */}
            <View style={styles.detailGrid}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{tl('SERVICE')}</Text>
                <Text style={styles.detailValue}>{request.serviceName}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{tl('WINDOWS')}</Text>
                <Text style={styles.detailValue}>
                  {request.date ? formatLocalizedDate(request.date, language) : tl('Scheduled date')}
                  {' · '}
                  {request.startTime || '11:30'}–{request.endTime || '15:30'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{tl('PRICE')}</Text>
                <Text style={[styles.detailValue, styles.priceHighlight]}>
                  ${request.estimatedAmount.toFixed(2)} total (within budget)
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>{tl('CANCELLATION')}</Text>
                <Text style={styles.detailValue}>{tl('free ≥5d before · 30% &lt;5d')}</Text>
              </View>
            </View>

            {/* Clash Check Intercept */}
            {conflict && !conflict.resolved && (
              <View style={styles.clashBox}>
                <View style={styles.clashHeader}>
                  <Text style={styles.clashBadge}>(!)</Text>
                  <Text style={styles.clashTitle}>
                    Schedule overlap detected ({conflict.overlapMinutes} min)
                  </Text>
                </View>
                <Text style={styles.clashSubtitle}>
                  {conflict.itemA.title} overlaps {conflict.itemB.title}.
                  Resolve now or flag on calendar.
                </Text>
                {onOpenConflictResolve && (
                  <TouchableOpacity
                    style={styles.clashResolveBtn}
                    onPress={() => onOpenConflictResolve(conflict)}
                  >
                    <Text style={styles.clashResolveBtnText}>{tl('Resolve → X1')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Checkbox Options */}
            <View style={styles.checkboxGroup}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setNotifyOtherProviders(prev => !prev)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    notifyOtherProviders && styles.checkboxBoxChecked,
                  ]}
                >
                  {notifyOtherProviders && <Text style={styles.checkMark}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>
                  Notify competing providers (polite auto-decline)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setAddToCalendar(prev => !prev)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkboxBox,
                    addToCalendar && styles.checkboxBoxChecked,
                  ]}
                >
                  {addToCalendar && <Text style={styles.checkMark}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>
                  Add booking record to both organizations&apos; schedules
                </Text>
              </TouchableOpacity>
            </View>

            {addToCalendar && (
              <AddToCalendarMenu
                compact
                booking={{
                  id: request.bookingId || request.id,
                  providerId: request.providerId,
                  partnerId: request.serviceName,
                  date: request.date instanceof Date ? request.date : new Date(request.date),
                  startTime: request.startTime || '10:00',
                  endTime: request.endTime || '12:00',
                  status: 'confirmed',
                  totalAmount: request.estimatedAmount,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                } as Booking}
              />
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.backBtn} onPress={onClose}>
              <Text style={styles.backBtnText}>{tl('Back')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, isConfirming && styles.disabledBtn]}
              onPress={handleConfirm}
              disabled={isConfirming}
            >
              <Text style={styles.confirmBtnText}>
                {isConfirming ? 'Booking...' : 'Confirm →'}
              </Text>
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
    backgroundColor: 'rgba(5, 10, 20, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: '#1A2232',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2A364F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 24,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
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
    maxHeight: 480,
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  detailGrid: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    gap: 12,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(42, 54, 79, 0.4)',
    paddingBottom: 8,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  detailValue: {
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: '600',
  },
  priceHighlight: {
    color: '#4ADE80',
    fontWeight: '700',
  },
  clashBox: {
    backgroundColor: 'rgba(217, 119, 6, 0.15)',
    borderWidth: 1,
    borderColor: '#D97706',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  clashHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  clashBadge: {
    color: '#F5A623',
    fontWeight: '800',
    fontSize: 12,
  },
  clashTitle: {
    color: '#FBBF24',
    fontSize: 13,
    fontWeight: '700',
  },
  clashSubtitle: {
    fontSize: 12,
    color: '#F8FAFC',
    lineHeight: 18,
    marginBottom: 8,
  },
  clashResolveBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#F5A623',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  clashResolveBtnText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
  },
  checkboxGroup: {
    gap: 12,
    marginBottom: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121824',
  },
  checkboxBoxChecked: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  checkboxLabel: {
    fontSize: 13,
    color: '#CBD5E1',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  backBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  backBtnText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 14,
  },
  confirmBtn: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#16A34A',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  disabledBtn: {
    opacity: 0.6,
  },
});
