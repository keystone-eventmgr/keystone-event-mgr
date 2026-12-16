/**
 * X5 — Counter-Offer Modal (CalBridge Wireframe X5)
 * Provider proposes revised terms: date/time, price, 72h validity expiry, and note.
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
import { useTranslation } from '@/lib/useTranslation';

export interface CounterProposalData {
  requestId: string;
  proposedDate: string;
  startTime: string;
  endTime: string;
  price: number;
  validHours: number;
  message: string;
}

interface CounterOfferModalProps {
  visible: boolean;
  request: ServiceRequest | null;
  onClose: () => void;
  onSubmitCounter: (counter: CounterProposalData) => void;
}

export function CounterOfferModal({
  visible,
  request,
  onClose,
  onSubmitCounter,
}: CounterOfferModalProps) {
  const { tl } = useTranslation();
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('18:00');
  const [price, setPrice] = useState(
    request ? String(Math.round(request.estimatedAmount * 1.1)) : '6400'
  );
  const [message, setMessage] = useState(
    'Can start 14:00 after previous engagement; same team and full equipment scope.'
  );
  const [validHours] = useState(72);
  const [submitting, setSubmitting] = useState(false);

  if (!request) return null;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const priceNum = parseFloat(price) || request.estimatedAmount;
      const dateStr = request.date
        ? new Date(request.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })
        : 'Jan 12';

      onSubmitCounter({
        requestId: request.id,
        proposedDate: dateStr,
        startTime,
        endTime,
        price: priceNum,
        validHours,
        message,
      });
      onClose();
    } finally {
      setSubmitting(false);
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
              <Text style={styles.headerTitle}>Counter-offer — {reqCode}</Text>
              <Text style={styles.headerSubtitle}>
                {request.serviceName} · {request.requesterId}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Their Terms Banner */}
            <View style={styles.theirTermsCard}>
              <Text style={styles.termsLabel}>{tl('THEIR REQUESTED TERMS')}</Text>
              <Text style={styles.termsValue}>
                {request.date ? new Date(request.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Scheduled date'}
                {' · '}
                {request.startTime || '10:00'}–{request.endTime || '16:00'}
                {' · '}
                ${request.estimatedAmount.toFixed(2)} target budget
              </Text>
            </View>

            {/* Your Proposal Section */}
            <Text style={styles.sectionTitle}>{tl('YOUR PROPOSAL')}</Text>

            <View style={styles.timeRow}>
              <View style={styles.timeInputBox}>
                <Text style={styles.inputLabel}>{tl('PROPOSED START')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="14:00"
                  placeholderTextColor="#64748B"
                />
              </View>

              <View style={styles.timeInputBox}>
                <Text style={styles.inputLabel}>{tl('PROPOSED END')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="18:00"
                  placeholderTextColor="#64748B"
                />
              </View>
            </View>

            {/* Crew & Availability check indicator */}
            <View style={styles.availabilityStrip}>
              <Text style={styles.availabilityCheck}>✓</Text>
              <Text style={styles.availabilityText}>
                Crew available · no calendar schedule clashes
              </Text>
            </View>

            {/* Proposed Price & Validity */}
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>{tl('PROPOSED TOTAL PRICE ($)')}</Text>
              <TextInput
                style={styles.textInput}
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                placeholder="6400"
                placeholderTextColor="#64748B"
              />
            </View>

            <View style={styles.validityBadge}>
              <Text style={styles.validityLabel}>{tl('PROPOSAL VALID UNTIL')}</Text>
              <Text style={styles.validityValue}>72 hours from dispatch</Text>
            </View>

            {/* Message to Requester */}
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>{tl('NOTE TO CLIENT (OPTIONAL)')}</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={message}
                onChangeText={setMessage}
                multiline
                placeholder={tl('Explain the time or scope adjustment...')}
                placeholderTextColor="#64748B"
              />
            </View>

            {/* Workflow status hint */}
            <View style={styles.statusNoticeBox}>
              <Text style={styles.statusNoticeText}>
                Status will advance to <Text style={styles.highlightText}>[CNTR]</Text>.
                The calendar hold remains tentative until accepted by the client.
              </Text>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>{tl('Back')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.disabledBtn]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={styles.submitBtnText}>
                {submitting ? 'Sending...' : 'Send Counter →'}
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
  theirTermsCard: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  termsLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  termsValue: {
    fontSize: 14,
    color: '#E2E8F0',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F5A623',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  timeInputBox: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 6,
    letterSpacing: 0.5,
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
  },
  textArea: {
    height: 64,
    textAlignVertical: 'top',
  },
  availabilityStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(22, 163, 74, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.4)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 14,
    gap: 8,
  },
  availabilityCheck: {
    color: '#4ADE80',
    fontWeight: '800',
    fontSize: 14,
  },
  availabilityText: {
    color: '#86EFAC',
    fontSize: 12,
    fontWeight: '600',
  },
  formGroup: {
    marginBottom: 14,
  },
  validityBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#151D2A',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  validityLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  validityValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F5A623',
  },
  statusNoticeBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  statusNoticeText: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 18,
  },
  highlightText: {
    color: '#60A5FA',
    fontWeight: '700',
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
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cancelBtnText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 14,
  },
  submitBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F5A623',
  },
  submitBtnText: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 14,
  },
  disabledBtn: {
    opacity: 0.6,
  },
});
