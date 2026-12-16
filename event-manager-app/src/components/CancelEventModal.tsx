/**
 * Screen P16: Cancel Event Confirmation Dialog Component
 * Wireframe reference: Screen P16 (Page 18 of Brightbook wireframes)
 * 
 * Header:
 * - Client briefing AV setup · Confirmed · Dec 4, 2026 · 13:00 – 17:00
 * 
 * Content:
 * - Title: Cancel this event?
 * - Subtitle: Harbor Legal will be notified straight away.
 * - Reason dropdown (Schedule conflict, etc.)
 * - Optional message to counterparty ("Apologies, we need to cancel due to a clash.")
 * - Calendars: Event removed for both sides
 * - Deposit: Deposit of ₹76,000: Handled per cancellation policy
 * - Actions: [Keep event] | [Cancel event]
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import {
  CANCELLATION_REASONS,
  CancelEventPayload,
  formatINR,
} from '@/lib/states-cancellation';
import { useTranslation } from '@/lib/useTranslation';

interface CancelEventModalProps {
  visible: boolean;
  event: CancelEventPayload;
  onClose: () => void;
  onConfirmCancel: (reason: string, message: string) => void;
}

export function CancelEventModal({
  visible,
  event,
  onClose,
  onConfirmCancel,
}: CancelEventModalProps) {
  const { tl } = useTranslation();
  const [selectedReason, setSelectedReason] = useState(
    event.reason || CANCELLATION_REASONS[0]
  );
  const [message, setMessage] = useState(
    event.messageToCounterparty || 'Apologies, we need to cancel due to a clash.'
  );
  const [reasonDropdownOpen, setReasonDropdownOpen] = useState(false);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* CONTEXT HEADER */}
          <View style={styles.contextHeaderRow}>
            <View style={styles.contextLeft}>
              <Text style={styles.contextTitle}>{event.eventTitle}</Text>
              <Text style={styles.contextMeta}>
                {event.dateStr} · {event.timeWindow}
              </Text>
            </View>
            <View style={styles.confirmedBadge}>
              <Text style={styles.confirmedBadgeText}>{tl('Confirmed')}</Text>
            </View>
          </View>

          {/* MAIN PROMPT */}
          <View style={styles.promptSection}>
            <Text style={styles.promptTitle}>{tl('Cancel this event?')}</Text>
            <Text style={styles.promptSub}>
              {event.counterpartyName} will be notified straight away.
            </Text>
          </View>

          {/* REASON DROPDOWN */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>{tl('Reason')}</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setReasonDropdownOpen(!reasonDropdownOpen)}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownValue}>{selectedReason}</Text>
              <Text style={styles.dropdownChevron}>▼</Text>
            </TouchableOpacity>

            {reasonDropdownOpen && (
              <View style={styles.dropdownMenu}>
                {CANCELLATION_REASONS.map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.dropdownMenuItem,
                      selectedReason === r && styles.dropdownMenuItemActive,
                    ]}
                    onPress={() => {
                      setSelectedReason(r);
                      setReasonDropdownOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownMenuItemText,
                        selectedReason === r && styles.dropdownMenuItemTextActive,
                      ]}
                    >
                      {r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* MESSAGE TO COUNTERPARTY */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Message to {event.counterpartyName} (optional)
            </Text>
            <TextInput
              style={styles.messageInput}
              value={message}
              onChangeText={setMessage}
              placeholder={tl('Provide context for the cancellation...')}
              placeholderTextColor="#64748B"
              multiline
              numberOfLines={3}
            />
          </View>

          {/* IMPACT TERMS SUMMARY BOX */}
          <View style={styles.termsBox}>
            <View style={styles.termRow}>
              <Text style={styles.termLabel}>{tl('Calendars')}</Text>
              <Text style={styles.termValue}>{tl('Event removed for both sides')}</Text>
            </View>
            <View style={[styles.termRow, styles.termRowLast]}>
              <Text style={styles.termLabel}>
                Deposit of {formatINR(event.depositAmount)}
              </Text>
              <Text style={styles.termValue}>
                Handled per cancellation policy (to be defined)
              </Text>
            </View>
          </View>

          {/* ACTIONS */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.keepEventBtn}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.keepEventBtnText}>{tl('Keep event')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelEventBtn}
              onPress={() => onConfirmCancel(selectedReason, message)}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelEventBtnText}>{tl('Cancel event')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 16,
  },
  contextHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  contextLeft: {
    gap: 2,
  },
  contextTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  contextMeta: {
    fontSize: 13,
    color: '#94A3B8',
  },
  confirmedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  confirmedBadgeText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
  },
  promptSection: {
    gap: 4,
  },
  promptTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  promptSub: {
    fontSize: 13,
    color: '#94A3B8',
  },
  fieldBlock: {
    gap: 6,
    position: 'relative',
    zIndex: 10,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  dropdownValue: {
    fontSize: 13,
    color: '#F8FAFC',
    fontWeight: '500',
  },
  dropdownChevron: {
    fontSize: 10,
    color: '#94A3B8',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 66,
    left: 0,
    right: 0,
    backgroundColor: '#0F172A',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    elevation: 10,
    zIndex: 100,
    overflow: 'hidden',
  },
  dropdownMenuItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  dropdownMenuItemActive: {
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
  },
  dropdownMenuItemText: {
    fontSize: 13,
    color: '#CBD5E1',
  },
  dropdownMenuItemTextActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  messageInput: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#F8FAFC',
    fontSize: 13,
    minHeight: 70,
    textAlignVertical: 'top',
  },
  termsBox: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 10,
  },
  termRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  termRowLast: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  termLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    flex: 1.2,
  },
  termValue: {
    fontSize: 12,
    color: '#CBD5E1',
    flex: 2,
    textAlign: 'right',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 6,
  },
  keepEventBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#334155',
  },
  keepEventBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  cancelEventBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#DC2626',
  },
  cancelEventBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
