/**
 * Screen P15 & P16 Showcase Screen
 * Wireframe reference:
 * - Screen P15 (Page 17): Empty, loading and error states
 * - Screen P16 (Page 18): Cancel event confirmation dialog
 * 
 * Demonstrates:
 * 1. Empty: new account (No events yet -> List a service | Post a request)
 * 2. Empty: waiting for quotes (No quotes yet -> Invite a saved partner | Edit request)
 * 3. Loading skeleton (Skeleton rows keeping layout steady)
 * 4. Error: calendar sync failed (We could not sync Outlook -> Try again | Reconnect)
 * 5. Screen P16 Cancel event confirmation modal (Full interactive trigger)
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  StandardStateKind,
  SEED_CANCEL_EVENT_PAYLOAD,
  CancelEventPayload,
} from '@/lib/states-cancellation';
import { StandardStateView } from '@/components/StandardStateView';
import { CancelEventModal } from '@/components/CancelEventModal';

export default function StatesShowcaseScreen() {
  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const [activeStateTab, setActiveStateTab] =
    useState<StandardStateKind>('empty_new_account');
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelPayload] = useState<CancelEventPayload>(SEED_CANCEL_EVENT_PAYLOAD);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleConfirmCancel = (reason: string, message: string) => {
    setCancelModalVisible(false);
    showToast(
      `Event cancelled (${reason}). Calendars updated and notification sent to ${cancelPayload.counterpartyName}.`
    );
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* TOAST */}
      {toastMessage && (
        <View style={styles.toastNotice}>
          <Text style={styles.toastNoticeText}>✓ {toastMessage}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollMobile,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.containerMaxWidth}>
          {/* HEADER */}
          <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
            <View>
              <Text style={styles.pageTitle}>{tl('System States & Cancellation')}</Text>
              <Text style={styles.pageSubtitle}>
                Screen P15 List States Pattern & Screen P16 Event Cancellation Dialog
              </Text>
            </View>

            {/* TRIGGER FOR SCREEN P16 CANCEL MODAL */}
            <TouchableOpacity
              style={styles.cancelTriggerBtn}
              onPress={() => setCancelModalVisible(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelTriggerBtnText}>
                ⚠️ Test Screen P16 Cancel Dialog
              </Text>
            </TouchableOpacity>
          </View>

          {/* SCREEN P15: STATE SELECTOR TABS */}
          <View style={styles.stateTabsCard}>
            <Text style={styles.cardHeaderTitle}>
              Screen P15: States to design for every list
            </Text>
            <Text style={styles.cardHeaderSub}>
              Every state names what happened and offers one clear next step.
            </Text>

            <View style={[styles.tabsRow, isMobile && styles.tabsRowMobile]}>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeStateTab === 'empty_new_account' && styles.tabBtnActive,
                ]}
                onPress={() => setActiveStateTab('empty_new_account')}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    activeStateTab === 'empty_new_account' &&
                      styles.tabBtnTextActive,
                  ]}
                >
                  1. Empty: New Account
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeStateTab === 'empty_waiting_quotes' &&
                    styles.tabBtnActive,
                ]}
                onPress={() => setActiveStateTab('empty_waiting_quotes')}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    activeStateTab === 'empty_waiting_quotes' &&
                      styles.tabBtnTextActive,
                  ]}
                >
                  2. Waiting for Quotes
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeStateTab === 'loading_skeleton' && styles.tabBtnActive,
                ]}
                onPress={() => setActiveStateTab('loading_skeleton')}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    activeStateTab === 'loading_skeleton' &&
                      styles.tabBtnTextActive,
                  ]}
                >
                  3. Loading Skeleton
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeStateTab === 'error_sync_failed' && styles.tabBtnActive,
                ]}
                onPress={() => setActiveStateTab('error_sync_failed')}
              >
                <Text
                  style={[
                    styles.tabBtnText,
                    activeStateTab === 'error_sync_failed' &&
                      styles.tabBtnTextActive,
                  ]}
                >
                  4. Error: Sync Failed
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ACTIVE STATE RENDERING */}
          <View style={styles.stateDisplayContainer}>
            <StandardStateView kind={activeStateTab} />
          </View>

          {/* P15 & P16 FOOTNOTES */}
          <View style={styles.footnoteStack}>
            <View style={styles.footnoteBoxP15}>
              <Text style={styles.footnoteLabel}>{tl('Screen P15 Design Rule:')}</Text>
              <Text style={styles.footnoteText}>
                Every state names what happened and offers one clear next step. The same four patterns apply to Requests, Messages, Payments, and Discovery.
              </Text>
            </View>

            <View style={styles.footnoteBoxP16}>
              <Text style={styles.footnoteLabel}>{tl('Screen P16 Cancellation Rule:')}</Text>
              <Text style={styles.footnoteText}>
                The deposit line is deliberately open: it depends on the cancellation policy decision still listed in the Workflow Handoff sheet. Event is removed for both sides and notification dispatched.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* SCREEN P16 CANCEL EVENT CONFIRMATION MODAL */}
      <CancelEventModal
        visible={cancelModalVisible}
        event={cancelPayload}
        onClose={() => setCancelModalVisible(false)}
        onConfirmCancel={handleConfirmCancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    padding: 24,
    alignItems: 'center',
  },
  scrollMobile: {
    padding: 12,
  },
  containerMaxWidth: {
    width: '100%',
    maxWidth: 960,
    gap: 20,
  },

  // TOAST
  toastNotice: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    zIndex: 999,
    backgroundColor: '#10B981',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    elevation: 4,
  },
  toastNoticeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  // HEADER
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  headerRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  cancelTriggerBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  cancelTriggerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // TABS CARD
  stateTabsCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 12,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#94A3B8',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  tabsRowMobile: {
    flexDirection: 'column',
  },
  tabBtn: {
    flex: 1,
    minWidth: 140,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#0F172A',
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  tabBtnActive: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // DISPLAY
  stateDisplayContainer: {
    minHeight: 280,
    justifyContent: 'center',
  },

  // FOOTNOTES
  footnoteStack: {
    gap: 12,
  },
  footnoteBoxP15: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    gap: 4,
  },
  footnoteBoxP16: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#DC2626',
    gap: 4,
  },
  footnoteLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  footnoteText: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
    lineHeight: 18,
  },
});
