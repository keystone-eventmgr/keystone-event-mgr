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
import {
  INITIAL_PREFERENCES_STATE,
  NotificationPreferencesState,
  DigestFrequency,
  togglePreferenceChannel,
} from '@/lib/notification-preferences';

export default function NotificationPreferencesScreen() {
  const { isMobile, isTablet } = useResponsive();
  const [state, setState] = useState<NotificationPreferencesState>(INITIAL_PREFERENCES_STATE);
  const [saveSuccess, setSaveSuccess] = useState(false);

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
              <Text style={styles.screenTitle}>Notification preferences</Text>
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
                <Text style={styles.saveBtnText}>Save changes</Text>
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
                  <Text style={styles.colHeaderEvent}>Notify me about</Text>
                  <View style={styles.channelsHeaderRow}>
                    <Text style={styles.colHeaderChannel}>In app</Text>
                    <Text style={styles.colHeaderChannel}>Email</Text>
                    <Text style={styles.colHeaderChannel}>Mobile push</Text>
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
                  <Text style={styles.sideCardTitle}>Quiet hours</Text>
                </View>

                <TouchableOpacity
                  style={styles.switchRow}
                  onPress={toggleQuietHours}
                  activeOpacity={0.8}
                >
                  <Text style={styles.switchLabel}>Pause push notifications</Text>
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
                    <Text style={styles.timeInputLabel}>From</Text>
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
                    <Text style={styles.timeInputLabel}>Until</Text>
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
                  <Text style={styles.sideCardTitle}>Digest</Text>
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
        </View>
      </ScrollView>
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
