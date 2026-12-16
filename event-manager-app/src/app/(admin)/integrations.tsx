/**
 * Screen A5: Integrations & Sync Rules (PDF Page 24)
 * Connected calendars (Google, Outlook), accounting software, team chat, and privacy-first calendar sync rules.
 */
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Modal,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_INTEGRATIONS,
  INITIAL_SYNC_RULES,
  filterIntegrations,
  type AdminIntegrationItem,
  type AdminSyncRules,
  type IntegrationCategory,
} from '@/lib/admin';

export default function IntegrationsScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<string>('All');
  const [integrations, setIntegrations] = useState<AdminIntegrationItem[]>(INITIAL_INTEGRATIONS);
  const [syncRules, setSyncRules] = useState<AdminSyncRules>(INITIAL_SYNC_RULES);

  // Modals & Feedback
  const [activeModalTool, setActiveModalTool] = useState<AdminIntegrationItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredIntegrations = useMemo(() => {
    return filterIntegrations(integrations, activeTab);
  }, [integrations, activeTab]);

  const handleActionClick = (item: AdminIntegrationItem) => {
    if (item.id === 'int-outlook') {
      // Reconnect flow
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === 'int-outlook'
            ? { ...i, status: 'Connected', subtitle: 'Two-way sync for 8 members', actionLabel: 'Manage' }
            : i
        )
      );
      showToast('Outlook Calendar successfully reconnected for all users.');
    } else {
      setActiveModalTool(item);
    }
  };

  const handleToggleRule = (key: keyof AdminSyncRules) => {
    setSyncRules((prev) => {
      const nextVal = !prev[key];
      return { ...prev, [key]: nextVal };
    });
    showToast('Sync rule settings updated.');
  };

  const TABS: ('All' | IntegrationCategory)[] = ['All', 'Calendar', 'Accounting', 'Communication'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={styles.headerBox}>
        <Text style={styles.screenTitle}>{t('screen.adminIntegrations')}</Text>
        <Text style={styles.screenSubtitle}>
          Connect calendars and accounting tools so events and invoices stay in sync
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, isActive && styles.tabPillActive]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}
                testID={`admin-integration-tab-${tab.toLowerCase()}`}
              >
                <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2x2 Grid of Integration Cards */}
      <View style={[styles.integrationsGrid, (isMobile || isTablet) && styles.integrationsGridStacked]}>
        {filteredIntegrations.map((item) => {
          const isConnected = item.status === 'Connected';
          const isAttention = item.status === 'Needs attention';
          return (
            <View key={item.id} style={styles.integrationCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.toolIdentityRow}>
                  <View style={[styles.toolIconSquare, getToolIconBg(item.icon)]}>
                    <Text style={styles.toolIconText}>{item.icon}</Text>
                  </View>
                  <View style={styles.toolMeta}>
                    <Text style={styles.toolName}>{item.name}</Text>
                    <Text style={styles.toolSubtitle}>{item.subtitle}</Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    isConnected && styles.statusBadgeConnected,
                    isAttention && styles.statusBadgeAttention,
                    !isConnected && !isAttention && styles.statusBadgeDisconnected,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      isConnected && styles.statusBadgeTextConnected,
                      isAttention && styles.statusBadgeTextAttention,
                      !isConnected && !isAttention && styles.statusBadgeTextDisconnected,
                    ]}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBottomRow}>
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    isAttention && styles.actionBtnAttention,
                    isConnected && styles.actionBtnManage,
                  ]}
                  onPress={() => handleActionClick(item)}
                  activeOpacity={0.8}
                  testID={`admin-integration-btn-${item.id}`}
                >
                  <Text
                    style={[
                      styles.actionBtnText,
                      isAttention && styles.actionBtnTextAttention,
                      isConnected && styles.actionBtnTextManage,
                    ]}
                  >
                    {item.actionLabel}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>

      {/* Sync Rules Card Section */}
      <View style={styles.syncRulesCard}>
        <Text style={styles.syncRulesTitle}>Sync rules</Text>

        <View style={styles.syncRuleRow}>
          <Text style={styles.syncRuleLabel}>
            Create calendar entries for confirmed bookings
          </Text>
          <Switch
            value={syncRules.createCalendarEntriesForConfirmed}
            onValueChange={() => handleToggleRule('createCalendarEntriesForConfirmed')}
            trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
            thumbColor="#FFFFFF"
            testID="admin-sync-rule-confirmed"
          />
        </View>

        <View style={styles.syncRuleRow}>
          <Text style={styles.syncRuleLabel}>
            Include pending bookings as tentative
          </Text>
          <Switch
            value={syncRules.includePendingAsTentative}
            onValueChange={() => handleToggleRule('includePendingAsTentative')}
            trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
            thumbColor="#FFFFFF"
            testID="admin-sync-rule-tentative"
          />
        </View>

        <View style={[styles.syncRuleRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.syncRuleLabel}>
            Block availability when members are busy elsewhere
          </Text>
          <Switch
            value={syncRules.blockAvailabilityWhenBusyElsewhere}
            onValueChange={() => handleToggleRule('blockAvailabilityWhenBusyElsewhere')}
            trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
            thumbColor="#FFFFFF"
            testID="admin-sync-rule-busy"
          />
        </View>
      </View>

      {/* Screen A5 Explanatory Callout Note */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          Blocking availability from external calendars prevents double-booking. Only free or busy status is read, never event titles, and the screen states that plainly.
        </Text>
      </View>

      {/* Integration Connect / Details Modal */}
      <Modal visible={!!activeModalTool} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTopRow}>
              <View style={[styles.toolIconSquare, getToolIconBg(activeModalTool?.icon || 'T')]}>
                <Text style={styles.toolIconText}>{activeModalTool?.icon}</Text>
              </View>
              <View>
                <Text style={styles.modalTitle}>{activeModalTool?.name}</Text>
                <Text style={styles.modalSubtitle}>{activeModalTool?.category} Integration</Text>
              </View>
            </View>

            <Text style={styles.modalDescription}>
              {activeModalTool?.status === 'Connected'
                ? `Active two-way synchronization is established with ${activeModalTool?.name}. You can modify scopes, sync frequency, or disconnect below.`
                : `Connect ${activeModalTool?.name} to automatically synchronize bookings, payments, and availability status across both platforms.`}
            </Text>

            <View style={styles.privacyNoteBox}>
              <Text style={styles.privacyNoteText}>
                🔒 Privacy Guarantee: Only busy/free time slots are synchronized. Event titles and attendee personal notes remain confidential to your organization.
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalDismissBtn}
                onPress={() => setActiveModalTool(null)}
              >
                <Text style={styles.modalDismissBtnText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => {
                  if (activeModalTool) {
                    setIntegrations((prev) =>
                      prev.map((i) =>
                        i.id === activeModalTool.id
                          ? { ...i, status: 'Connected', actionLabel: 'Manage' }
                          : i
                      )
                    );
                    showToast(`${activeModalTool.name} configuration saved.`);
                  }
                  setActiveModalTool(null);
                }}
              >
                <Text style={styles.modalPrimaryBtnText}>
                  {activeModalTool?.status === 'Connected' ? 'Save Changes' : 'Authorize & Connect'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function getToolIconBg(icon: string) {
  switch (icon) {
    case 'G':
      return { backgroundColor: '#EFF6FF' };
    case 'O':
      return { backgroundColor: '#F0F9FF' };
    case 'Q':
      return { backgroundColor: '#F0FDF4' };
    case 'S':
      return { backgroundColor: '#FDF2F8' };
    default:
      return { backgroundColor: '#F1F5F9' };
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 60,
  },
  toast: {
    position: 'absolute',
    top: 24,
    right: 24,
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F5A623',
    zIndex: 9999,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  toastText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  headerBox: {
    marginBottom: 20,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  tabsRow: {
    marginBottom: 20,
  },
  tabsScroll: {
    flexDirection: 'row',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabPillActive: {
    backgroundColor: '#1E40AF',
    borderColor: '#1E40AF',
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tabPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  integrationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 24,
  },
  integrationsGridStacked: {
    flexDirection: 'column',
  },
  integrationCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    justifyContent: 'space-between',
    minHeight: 140,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  toolIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  toolIconSquare: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  toolIconText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E40AF',
  },
  toolMeta: {
    flex: 1,
  },
  toolName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  toolSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeConnected: {
    backgroundColor: '#F0FDF4',
  },
  statusBadgeAttention: {
    backgroundColor: '#FEF2F2',
  },
  statusBadgeDisconnected: {
    backgroundColor: '#F1F5F9',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadgeTextConnected: {
    color: '#15803D',
  },
  statusBadgeTextAttention: {
    color: '#DC2626',
  },
  statusBadgeTextDisconnected: {
    color: '#64748B',
  },
  cardBottomRow: {
    alignItems: 'flex-start',
  },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  actionBtnManage: {
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  actionBtnAttention: {
    backgroundColor: '#1E40AF',
    borderColor: '#1E40AF',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E40AF',
  },
  actionBtnTextManage: {
    color: '#334155',
  },
  actionBtnTextAttention: {
    color: '#FFFFFF',
  },
  syncRulesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  syncRulesTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  syncRuleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  syncRuleLabel: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
    paddingRight: 16,
  },
  footerCallout: {
    backgroundColor: '#F1F5F9',
    borderLeftWidth: 3,
    borderLeftColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
  },
  footerCalloutText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    maxWidth: 460,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  modalDescription: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
    marginBottom: 16,
  },
  privacyNoteBox: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 3,
    borderLeftColor: '#22C55E',
    padding: 10,
    borderRadius: 4,
    marginBottom: 20,
  },
  privacyNoteText: {
    fontSize: 11,
    color: '#166534',
    lineHeight: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalDismissBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
  },
  modalDismissBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  modalPrimaryBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
