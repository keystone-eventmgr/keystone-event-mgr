/**
 * X6 — Decline Reason Modal (CalBridge Wireframe X6)
 * Mandatory reason selection + optional note to client + feeds decline stats.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import type { ServiceRequest } from '@/types';
import { DECLINE_REASONS, type DeclineReason } from '@/lib/requests';
import { useTranslation } from '@/lib/useTranslation';

export { DECLINE_REASONS, type DeclineReason };

interface DeclineReasonModalProps {
  visible: boolean;
  request: ServiceRequest | null;
  onClose: () => void;
  onConfirmDecline: (requestId: string, reason: DeclineReason, note?: string) => void;
}

export function DeclineReasonModal({
  visible,
  request,
  onClose,
  onConfirmDecline,
}: DeclineReasonModalProps) {
  const { tl } = useTranslation();
  const [selectedReason, setSelectedReason] = useState<DeclineReason>(
    DECLINE_REASONS[0]
  );
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!request) return null;

  const handleDecline = async () => {
    setIsSubmitting(true);
    try {
      await onConfirmDecline(request.id, selectedReason, note.trim() || undefined);
      onClose();
    } finally {
      setIsSubmitting(false);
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
              <Text style={styles.headerTitle}>Decline — {reqCode}</Text>
              <Text style={styles.headerSubtitle}>
                {request.serviceName} · {request.requesterId} · $
                {request.estimatedAmount.toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Required Reason Selector */}
            <Text style={styles.sectionTitle}>{tl('REASON (REQUIRED)')}</Text>

            <View style={styles.radioGroup}>
              {DECLINE_REASONS.map(reason => {
                const isSelected = selectedReason === reason;
                return (
                  <TouchableOpacity
                    key={reason}
                    style={[
                      styles.radioRow,
                      isSelected && styles.radioRowSelected,
                    ]}
                    onPress={() => setSelectedReason(reason)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.radioOuter}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <Text
                      style={[
                        styles.radioLabel,
                        isSelected && styles.radioLabelSelected,
                      ]}
                    >
                      {reason}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Note to Client */}
            <View style={styles.formGroup}>
              <Text style={styles.sectionTitle}>{tl('NOTE TO CLIENT (OPTIONAL)')}</Text>
              <TextInput
                style={styles.textInput}
                value={note}
                onChangeText={setNote}
                placeholder={tl('We can take it if scheduled morning only — happy to requote.')}
                placeholderTextColor="#64748B"
                multiline
              />
            </View>

            {/* Stats Notice */}
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>
                Declines affect your response stats. Reason is mandatory and
                feeds platform decline analytics.
              </Text>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.backBtn} onPress={onClose}>
              <Text style={styles.backBtnText}>{tl('Back')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.declineBtn, isSubmitting && styles.disabledBtn]}
              onPress={handleDecline}
              disabled={isSubmitting}
            >
              <Text style={styles.declineBtnText}>
                {isSubmitting ? 'Declining...' : 'Decline →'}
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
    maxWidth: 480,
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
    maxHeight: 460,
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  radioGroup: {
    gap: 8,
    marginBottom: 18,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141C2B',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  radioRowSelected: {
    borderColor: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  radioLabel: {
    fontSize: 14,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  radioLabelSelected: {
    color: '#F87171',
    fontWeight: '600',
  },
  formGroup: {
    marginBottom: 16,
  },
  textInput: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#FFFFFF',
    fontSize: 14,
    height: 64,
    textAlignVertical: 'top',
  },
  noticeBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 8,
  },
  noticeText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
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
  declineBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#DC2626',
  },
  declineBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  disabledBtn: {
    opacity: 0.6,
  },
});
