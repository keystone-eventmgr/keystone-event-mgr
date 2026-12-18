/**
 * X11 — Alert Preferences Modal (CalBridge Wireframe X11)
 * Per-role in-app vs email toggles, quiet hours, and locked safety-critical conflict alerts.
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
import { useTranslation } from '@/lib/useTranslation';

export interface AlertSettingItem {
  id: string;
  label: string;
  inApp: boolean;
  email: boolean;
  mobilePush?: boolean;
  locked?: boolean;
  note?: string;
}

interface AlertPreferencesModalProps {
  visible: boolean;
  onClose: () => void;
  onSave?: (settings: AlertSettingItem[]) => void;
}

export const DEFAULT_ALERT_SETTINGS: AlertSettingItem[] = [
  {
    id: 'new_request',
    label: 'New request matching your services',
    inApp: true,
    email: true,
    mobilePush: true,
  },
  {
    id: 'quote_status',
    label: 'Quote received or accepted',
    inApp: true,
    email: true,
    mobilePush: true,
  },
  {
    id: 'reschedule_proposed',
    label: 'Reschedule proposed',
    inApp: true,
    email: true,
    mobilePush: true,
    locked: true,
    note: 'In-app delivery stays on for urgent reschedule proposals',
  },
  {
    id: 'new_message',
    label: 'New message',
    inApp: true,
    email: true,
    mobilePush: true,
  },
  {
    id: 'event_reminder',
    label: 'Event reminder (24 hours before)',
    inApp: true,
    email: true,
    mobilePush: true,
  },
  {
    id: 'invoice_overdue',
    label: 'Invoice sent or overdue',
    inApp: true,
    email: true,
    mobilePush: false,
    locked: true,
    note: 'In-app delivery stays on for overdue invoices',
  },
  {
    id: 'payment_received',
    label: 'Payment received',
    inApp: true,
    email: true,
    mobilePush: false,
  },
  {
    id: 'weekly_summary',
    label: 'Weekly summary',
    inApp: false,
    email: true,
    mobilePush: false,
  },
  {
    id: 'conflicts',
    label: 'Conflicts detected',
    inApp: true,
    email: true,
    mobilePush: true,
    locked: true,
    note: 'Safety-critical: conflict alerts cannot be disabled',
  },
];

export function AlertPreferencesModal({
  visible,
  onClose,
  onSave,
}: AlertPreferencesModalProps) {
  const { tl } = useTranslation();
  const [settings, setSettings] = useState<AlertSettingItem[]>(
    DEFAULT_ALERT_SETTINGS
  );
  const [quietHoursEnabled, setQuietHoursEnabled] = useState(true);

  if (!visible) return null;

  const toggleSetting = (id: string, channel: 'inApp' | 'email') => {
    setSettings(prev =>
      prev.map(item => {
        if (item.id === id) {
          if (item.locked) return item; // Locked safety-critical alert
          return {
            ...item,
            [channel]: !item[channel],
          };
        }
        return item;
      })
    );
  };

  const handleSave = () => {
    if (onSave) onSave(settings);
    onClose();
  };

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
              <Text style={styles.headerTitle}>{tl('Alert Preferences')}</Text>
              <Text style={styles.headerSubtitle}>
                {tl('Configure delivery channels and quiet hours')}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={styles.tableHeaderEvent}>{tl('EVENT TYPE')}</Text>
              <View style={styles.tableHeaderChannels}>
                <Text style={styles.tableHeaderChannelText}>{tl('IN-APP')}</Text>
                <Text style={styles.tableHeaderChannelText}>{tl('EMAIL')}</Text>
              </View>
            </View>

            {/* Matrix of Alert Rows */}
            {settings.map(row => (
              <View key={row.id} style={styles.tableRow}>
                <View style={styles.rowLabelBox}>
                  <View style={styles.rowTitleRow}>
                    <Text style={styles.rowLabelText}>{tl(row.label)}</Text>
                    {row.locked && (
                      <View style={styles.lockedBadge}>
                        <Text style={styles.lockedBadgeText}>🔒 {tl('LOCKED')}</Text>
                      </View>
                    )}
                  </View>
                  {row.note && (
                    <Text style={styles.rowNoteText}>{tl(row.note)}</Text>
                  )}
                </View>

                <View style={styles.rowToggles}>
                  {/* In-App Checkbox */}
                  <TouchableOpacity
                    style={[
                      styles.channelCheckBtn,
                      row.inApp && styles.channelCheckBtnActive,
                      row.locked && styles.channelCheckBtnLocked,
                    ]}
                    onPress={() => toggleSetting(row.id, 'inApp')}
                    disabled={row.locked}
                  >
                    <Text
                      style={[
                        styles.checkMarkText,
                        row.inApp && styles.checkMarkTextActive,
                      ]}
                    >
                      ✓
                    </Text>
                  </TouchableOpacity>

                  {/* Email Checkbox */}
                  <TouchableOpacity
                    style={[
                      styles.channelCheckBtn,
                      row.email && styles.channelCheckBtnActive,
                      row.locked && styles.channelCheckBtnLocked,
                    ]}
                    onPress={() => toggleSetting(row.id, 'email')}
                    disabled={row.locked}
                  >
                    <Text
                      style={[
                        styles.checkMarkText,
                        row.email && styles.checkMarkTextActive,
                      ]}
                    >
                      ✓
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Quiet Hours Section */}
            <View style={styles.quietHoursSection}>
              <View style={styles.quietHoursHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.quietTitle}>{tl('Quiet Hours (20:00 – 08:00)')}</Text>
                  <Text style={styles.quietSubtitle}>
                    {tl('Pause non-critical alerts during night hours. Safety-critical conflicts always deliver immediately.')}
                    conflicts always deliver immediately.
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.quietToggle,
                    quietHoursEnabled && styles.quietToggleActive,
                  ]}
                  onPress={() => setQuietHoursEnabled(prev => !prev)}
                >
                  <View
                    style={[
                      styles.quietToggleKnob,
                      quietHoursEnabled && styles.quietToggleKnobActive,
                    ]}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>{tl('Cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>{tl('Save Preferences')}</Text>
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
    maxWidth: 540,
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
    paddingVertical: 16,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    marginBottom: 8,
  },
  tableHeaderEvent: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  tableHeaderChannels: {
    flexDirection: 'row',
    gap: 32,
    marginRight: 8,
  },
  tableHeaderChannelText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(42, 54, 79, 0.4)',
  },
  rowLabelBox: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowLabelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  lockedBadge: {
    backgroundColor: 'rgba(217, 119, 6, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  lockedBadgeText: {
    color: '#F5A623',
    fontSize: 9,
    fontWeight: '800',
  },
  rowNoteText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontStyle: 'italic',
  },
  rowToggles: {
    flexDirection: 'row',
    gap: 36,
    alignItems: 'center',
    marginRight: 6,
  },
  channelCheckBtn: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#475569',
    backgroundColor: '#121824',
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelCheckBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  channelCheckBtnLocked: {
    backgroundColor: 'rgba(217, 119, 6, 0.2)',
    borderColor: '#D97706',
  },
  checkMarkText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '800',
  },
  checkMarkTextActive: {
    color: '#FFFFFF',
  },
  quietHoursSection: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    marginTop: 16,
    marginBottom: 8,
  },
  quietHoursHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  quietTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  quietSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    lineHeight: 16,
  },
  quietToggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#334155',
    padding: 2,
    justifyContent: 'center',
  },
  quietToggleActive: {
    backgroundColor: '#16A34A',
  },
  quietToggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  quietToggleKnobActive: {
    alignSelf: 'flex-end',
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
  saveBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F5A623',
  },
  saveBtnText: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 14,
  },
});
