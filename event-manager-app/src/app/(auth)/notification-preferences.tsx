/**
 * Screen P12: Notification Preferences Screen (Full-Page Web & Mobile)
 * Wireframe reference: Screen P12 (Page 14 of Brightbook wireframes)
 * "Notification preferences - Applies to your account only. Admins set defaults for the team."
 * Grid: 8 event rows × 3 channels (In app, Email, Mobile push)
 * Quiet hours: Pause push notifications (20:00 - 08:00)
 * Digest modes: Instant | Hourly digest | Daily digest
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_PREFERENCES_STATE,
  NotificationPreferencesState,
  DigestFrequency,
  togglePreferenceChannel,
} from '@/lib/notification-preferences';
import { CalendarSubscriptionCard } from '@/components/CalendarSubscriptionCard';
import { PushPermissionModal } from '@/components/PushPermissionModal';
import {
  DEFAULT_REMINDER_SETTINGS,
  type ReminderLadderSettings,
} from '@/lib/reminder-ladder';
import { getAuth } from '@/lib/auth';

export default function NotificationPreferencesScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const [state, setState] = useState<NotificationPreferencesState>(INITIAL_PREFERENCES_STATE);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [pushModalVisible, setPushModalVisible] = useState(false);
  const [reminderSettings, setReminderSettings] = useState<ReminderLadderSettings>(DEFAULT_REMINDER_SETTINGS);
  const userId = getAuth.getCurrentUser()?.id || 'user-001';

  const handleToggle = (rowId: string, channel: 'inApp' | 'email' | 'mobilePush') => {
    setState((prev) => ({
      ...prev,
      grid: togglePreferenceChannel(prev.grid, rowId, channel),
    }));
    setSaveSuccess(false);
  };

  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const setDigest = (freq: DigestFrequency) => {
    setState((prev) => ({ ...prev, digestFrequency: freq }));
    setSaveSuccess(false);
  };

  const toggleQuietHours = () => {
    setState((prev) => ({
      ...prev,
      quietHours: {
        ...prev.quietHours,
        enabled: !prev.quietHours.enabled,
      },
    }));
    setSaveSuccess(false);
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollMobile,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.containerMaxWidth}>
          {/* HEADER ROW */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.screenTitle}>{t('screen.notificationPrefs')}</Text>
              <Text style={styles.screenSubtitle}>
                Applies to your account only. Admins set defaults for the team.
              </Text>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.backLinkBtn}
                onPress={() => router.push('/(auth)/notifications' as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.backLinkText}>← Back to Notifications</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                activeOpacity={0.8}
              >
                <Text style={styles.saveBtnText}>{tl('Save changes')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {saveSuccess && (
            <View style={styles.saveSuccessBanner}>
              <Text style={styles.saveSuccessText}>✓ Notification preferences updated successfully.</Text>
            </View>
          )}

          {/* TWO-COLUMN LAYOUT (Web/Tablet) or STACKED (Mobile) */}
          <View style={[styles.mainLayout, (isMobile || isTablet) && styles.mainLayoutStacked]}>
            {/* LEFT / MAIN COLUMN: NOTIFY ME ABOUT GRID */}
            <View style={styles.leftCol}>
              <View style={styles.gridCard}>
                <View style={styles.tableHeaderRow}>
                  <Text style={styles.colHeaderEvent}>{tl('Notify me about')}</Text>
                  <View style={styles.channelsHeaderRow}>
                    <Text style={styles.colHeaderChannel}>{tl('In app')}</Text>
                    <Text style={styles.colHeaderChannel}>{tl('Email')}</Text>
                    <Text style={styles.colHeaderChannel}>{tl('Mobile push')}</Text>
                  </View>
                </View>

                {state.grid.map((row, index) => {
                  const isLast = index === state.grid.length - 1;
                  return (
                    <View
                      key={row.id}
                      style={[styles.tableRow, !isLast && styles.rowBorderBottom]}
                    >
                      <View style={styles.rowLabelWrap}>
                        <Text style={styles.rowLabelText}>{row.label}</Text>
                        {row.isUrgentLock && (
                          <Text style={styles.urgentLockNote}>
                            🔒 {row.urgentNote}
                          </Text>
                        )}
                      </View>

                      <View style={styles.channelsRow}>
                        {/* In app checkbox */}
                        <TouchableOpacity
                          style={[
                            styles.checkbox,
                            row.inApp && styles.checkboxActive,
                            row.isUrgentLock && styles.checkboxLocked,
                          ]}
                          onPress={() => handleToggle(row.id, 'inApp')}
                          disabled={row.isUrgentLock}
                          activeOpacity={0.7}
                        >
                          {row.inApp && <Text style={styles.checkmark}>✓</Text>}
                        </TouchableOpacity>

                        {/* Email checkbox */}
                        <TouchableOpacity
                          style={[
                            styles.checkbox,
                            row.email && styles.checkboxActive,
                          ]}
                          onPress={() => handleToggle(row.id, 'email')}
                          activeOpacity={0.7}
                        >
                          {row.email && <Text style={styles.checkmark}>✓</Text>}
                        </TouchableOpacity>

                        {/* Mobile push checkbox */}
                        <TouchableOpacity
                          style={[
                            styles.checkbox,
                            row.mobilePush && styles.checkboxActive,
                          ]}
                          onPress={() => handleToggle(row.id, 'mobilePush')}
                          activeOpacity={0.7}
                        >
                          {row.mobilePush && <Text style={styles.checkmark}>✓</Text>}
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Explanatory Footnote from PDF */}
              <View style={styles.footnoteBox}>
                <Text style={styles.footnoteText}>
                  Channel by event type is a single grid so everything is visible at once. In-app delivery stays on for urgent categories such as reschedule proposals and overdue invoices, so critical bookings are not missed.
                </Text>
              </View>
            </View>

            {/* RIGHT SIDEBAR: QUIET HOURS & DIGEST SETTINGS */}
            <View style={styles.rightCol}>
              {/* QUIET HOURS CARD */}
              <View style={styles.sideCard}>
                <View style={styles.sideCardHeader}>
                  <Text style={styles.sideCardTitle}>{tl('Quiet hours')}</Text>
                </View>

                <TouchableOpacity
                  style={styles.switchRow}
                  onPress={toggleQuietHours}
                  activeOpacity={0.8}
                >
                  <Text style={styles.switchLabel}>{tl('Pause push notifications')}</Text>
                  <View
                    style={[
                      styles.toggleTrack,
                      state.quietHours.enabled && styles.toggleTrackActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.toggleThumb,
                        state.quietHours.enabled && styles.toggleThumbActive,
                      ]}
                    />
                  </View>
                </TouchableOpacity>

                <View style={styles.timeInputsRow}>
                  <View style={styles.timeInputCol}>
                    <Text style={styles.timeInputLabel}>{tl('From')}</Text>
                    <TextInput
                      style={styles.timeInput}
                      value={state.quietHours.startTime}
                      onChangeText={(val) =>
                        setState((p) => ({
                          ...p,
                          quietHours: { ...p.quietHours, startTime: val },
                        }))
                      }
                      placeholder="20:00"
                    />
                  </View>

                  <Text style={styles.timeSeparator}>—</Text>

                  <View style={styles.timeInputCol}>
                    <Text style={styles.timeInputLabel}>{tl('Until')}</Text>
                    <TextInput
                      style={styles.timeInput}
                      value={state.quietHours.endTime}
                      onChangeText={(val) =>
                        setState((p) => ({
                          ...p,
                          quietHours: { ...p.quietHours, endTime: val },
                        }))
                      }
                      placeholder="08:00"
                    />
                  </View>
                </View>

                <Text style={styles.sideCardHint}>
                  Push alerts silenced overnight. Urgent conflict and reschedule alerts still deliver in app.
                </Text>
              </View>

              {/* DIGEST CARD */}
              <View style={styles.sideCard}>
                <View style={styles.sideCardHeader}>
                  <Text style={styles.sideCardTitle}>{tl('Digest')}</Text>
                </View>

                <View style={styles.radioList}>
                  {(
                    [
                      { key: 'instant', label: 'Instant' },
                      { key: 'hourly', label: 'Hourly digest' },
                      { key: 'daily', label: 'Daily digest' },
                    ] as { key: DigestFrequency; label: string }[]
                  ).map((opt) => {
                    const isSelected = state.digestFrequency === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={styles.radioRow}
                        onPress={() => setDigest(opt.key)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                          {isSelected && <View style={styles.radioDot} />}
                        </View>
                        <Text style={[styles.radioLabel, isSelected && styles.radioLabelActive]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.digestNoticeBox}>
                  <Text style={styles.digestNoticeText}>
                    Applies to email only. Urgent items always send immediately.
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Phase 2: Private Calendar Subscription */}
          <View style={{ marginTop: 20 }}>
            <CalendarSubscriptionCard userId={userId} />
          </View>

          {/* Phase 3 & 4: Web Push & Smart Reminder Ladder Settings */}
          <View style={styles.smartCard}>
            <View style={styles.smartHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.smartTitle}>🔔 Device Push & Smart Arrival Reminders</Text>
                <Text style={styles.smartSubtitle}>
                  Configure travel time, buffer, and whether app push or calendar alarms handle reminders (avoids double alerts).
                </Text>
              </View>
              <TouchableOpacity
                style={styles.pushSetupBtn}
                onPress={() => setPushModalVisible(true)}
              >
                <Text style={styles.pushSetupBtnText}>{tl('Enable Device Push')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.smartFieldsRow}>
              <View style={styles.smartFieldCol}>
                <Text style={styles.timeInputLabel}>{tl('Default Travel Time (mins)')}</Text>
                <TextInput
                  style={styles.timeInput}
                  keyboardType="numeric"
                  value={String(reminderSettings.travelMinutes)}
                  onChangeText={(v) =>
                    setReminderSettings((p) => ({ ...p, travelMinutes: parseInt(v, 10) || 0 }))
                  }
                />
              </View>
              <View style={styles.smartFieldCol}>
                <Text style={styles.timeInputLabel}>{tl('Arrival Buffer (mins)')}</Text>
                <TextInput
                  style={styles.timeInput}
                  keyboardType="numeric"
                  value={String(reminderSettings.bufferMinutes)}
                  onChangeText={(v) =>
                    setReminderSettings((p) => ({ ...p, bufferMinutes: parseInt(v, 10) || 0 }))
                  }
                />
              </View>
            </View>

            <Text style={styles.timeInputLabel}>{tl('Reminder Delivery Source (Avoid Double Alerts)')}</Text>
            <View style={styles.sourceRow}>
              {(
                [
                  { id: 'app_push', label: 'App Push (Recommended)' },
                  { id: 'calendar_alarms', label: 'Calendar Alarms Only' },
                  { id: 'both', label: 'Both' },
                ] as const
              ).map((opt) => {
                const active = reminderSettings.reminderSource === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.sourceChip, active && styles.sourceChipActive]}
                    onPress={() => setReminderSettings((p) => ({ ...p, reminderSource: opt.id }))}
                  >
                    <Text style={[styles.sourceChipText, active && styles.sourceChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      <PushPermissionModal
        visible={pushModalVisible}
        userId={userId}
        onClose={() => setPushModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  scrollMobile: {
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  containerMaxWidth: {
    width: '100%',
    maxWidth: 980,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  smartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  smartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  smartTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  smartSubtitle: { fontSize: 13, color: '#475569', marginTop: 2 },
  pushSetupBtn: {
    backgroundColor: '#F5A623',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pushSetupBtnText: { fontSize: 12, fontWeight: '800', color: '#0F172A' },
  smartFieldsRow: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  smartFieldCol: { flex: 1, minWidth: 140, gap: 4 },
  sourceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sourceChip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sourceChipActive: { backgroundColor: '#1E293B', borderColor: '#1E293B' },
  sourceChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  sourceChipTextActive: { color: '#F5A623', fontWeight: '700' },
  screenSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backLinkBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  saveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#0284C7',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  saveSuccessBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  saveSuccessText: {
    color: '#065F46',
    fontWeight: '600',
    fontSize: 13,
  },
  mainLayout: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'flex-start',
  },
  mainLayoutStacked: {
    flexDirection: 'column',
  },
  leftCol: {
    flex: 3,
    gap: 16,
    width: '100%',
  },
  rightCol: {
    flex: 2,
    gap: 16,
    width: '100%',
  },
  gridCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  colHeaderEvent: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    flex: 1,
  },
  channelsHeaderRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  colHeaderChannel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    width: 68,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowLabelWrap: {
    flex: 1,
    paddingRight: 12,
    gap: 2,
  },
  rowLabelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  urgentLockNote: {
    fontSize: 11,
    color: '#0284C7',
    fontWeight: '500',
  },
  channelsRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 23,
  },
  checkboxActive: {
    borderColor: '#0284C7',
    backgroundColor: '#0284C7',
  },
  checkboxLocked: {
    backgroundColor: '#E2E8F0',
    borderColor: '#94A3B8',
  },
  checkmark: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 14,
  },
  footnoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  sideCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    gap: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sideCardHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  sideCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#CBD5E1',
    padding: 2,
    justifyContent: 'center',
  },
  toggleTrackActive: {
    backgroundColor: '#0284C7',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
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
    color: '#64748B',
    fontWeight: '600',
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    textAlign: 'center',
  },
  timeSeparator: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 18,
  },
  sideCardHint: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  radioList: {
    gap: 10,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: '#0284C7',
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0284C7',
  },
  radioLabel: {
    fontSize: 14,
    color: '#334155',
  },
  radioLabelActive: {
    fontWeight: '700',
    color: '#0284C7',
  },
  digestNoticeBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    padding: 10,
  },
  digestNoticeText: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
  },
});
