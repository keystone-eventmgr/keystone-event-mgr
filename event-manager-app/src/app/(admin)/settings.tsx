/**
 * Screen A6: Account Settings, Defaults, 2FA/SSO Security & Danger Zone (PDF Page 25)
 * Business profile, GSTIN, hybrid marketplace visibility, security controls, admin notifications, and account closure guardrails.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Modal,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_ACCOUNT_SETTINGS,
  canCloseAccount,
  type AdminAccountSettings,
  type MarketplaceVisibility,
} from '@/lib/admin';

export default function AccountSettingsScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t } = useTranslation();

  // Settings State
  const [settings, setSettings] = useState<AdminAccountSettings>(INITIAL_ACCOUNT_SETTINGS);

  // Modals & Feedback
  const [ssoModalVisible, setSsoModalVisible] = useState(false);
  const [closeAccountModalVisible, setCloseAccountModalVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSaveSettings = () => {
    showToast('Account settings saved successfully.');
  };

  const handleAttemptCloseAccount = () => {
    const result = canCloseAccount(5); // 5 open bookings from Screen A1
    if (!result.allowed) {
      showToast(result.reason || 'Cannot close account with active bookings.');
    }
    setCloseAccountModalVisible(false);
  };

  const VISIBILITY_OPTIONS: MarketplaceVisibility[] = ['Public', 'Saved partners only', 'Hidden'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
        <Text style={styles.screenTitle}>{t('screen.adminSettings')}</Text>
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSaveSettings}
          activeOpacity={0.8}
          testID="admin-save-settings-btn"
        >
          <Text style={styles.saveBtnText}>Save changes</Text>
        </TouchableOpacity>
      </View>

      {/* 2-Column Responsive Form Layout (Screen A6 Structure) */}
      <View style={[styles.columnsRow, (isMobile || isTablet) && styles.columnsRowStacked]}>
        {/* Left Column: Business Profile & Defaults */}
        <View style={styles.columnHalf}>
          {/* CARD 1: Business profile */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Business profile</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Business name</Text>
              <TextInput
                style={styles.textInput}
                value={settings.businessName}
                onChangeText={(text) => setSettings((prev) => ({ ...prev, businessName: text }))}
                testID="admin-settings-biz-name"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>GSTIN</Text>
              <TextInput
                style={styles.textInput}
                value={settings.gstin}
                onChangeText={(text) => setSettings((prev) => ({ ...prev, gstin: text }))}
                testID="admin-settings-gstin"
              />
            </View>

            <View style={[styles.fieldsPairRow, isMobile && styles.fieldsPairRowMobile]}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Industry</Text>
                <TextInput
                  style={styles.textInput}
                  value={settings.industry}
                  onChangeText={(text) => setSettings((prev) => ({ ...prev, industry: text }))}
                  testID="admin-settings-industry"
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Service area</Text>
                <TextInput
                  style={styles.textInput}
                  value={settings.serviceArea}
                  onChangeText={(text) => setSettings((prev) => ({ ...prev, serviceArea: text }))}
                  testID="admin-settings-service-area"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Public description</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={settings.publicDescription}
                onChangeText={(text) => setSettings((prev) => ({ ...prev, publicDescription: text }))}
                multiline
                numberOfLines={3}
                testID="admin-settings-description"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Visibility in marketplace</Text>
              <View style={styles.segmentedRow}>
                {VISIBILITY_OPTIONS.map((opt) => {
                  const isActive = settings.marketplaceVisibility === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
                      onPress={() => setSettings((prev) => ({ ...prev, marketplaceVisibility: opt }))}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.segmentBtnText, isActive && styles.segmentBtnTextActive]}>
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          {/* CARD 2: Defaults */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Defaults</Text>

            <View style={[styles.fieldsPairRow, isMobile && styles.fieldsPairRowMobile]}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Time zone</Text>
                <TextInput
                  style={styles.textInput}
                  value={settings.timezone}
                  onChangeText={(text) => setSettings((prev) => ({ ...prev, timezone: text }))}
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Currency</Text>
                <TextInput
                  style={styles.textInput}
                  value={settings.currency}
                  onChangeText={(text) => setSettings((prev) => ({ ...prev, currency: text }))}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Working hours</Text>
              <TextInput
                style={styles.textInput}
                value={settings.workingHours}
                onChangeText={(text) => setSettings((prev) => ({ ...prev, workingHours: text }))}
              />
            </View>
          </View>
        </View>

        {/* Right Column: Security, Notifications & Danger Zone */}
        <View style={styles.columnHalf}>
          {/* CARD 3: Security */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Security</Text>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Require two-step sign-in</Text>
              <Switch
                value={settings.requireTwoStepSignIn}
                onValueChange={(val) => setSettings((prev) => ({ ...prev, requireTwoStepSignIn: val }))}
                trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
                thumbColor="#FFFFFF"
                testID="admin-2fa-switch"
              />
            </View>

            <View style={styles.actionRow}>
              <Text style={styles.actionRowLabel}>Single sign-on</Text>
              <TouchableOpacity
                style={styles.actionRowBtn}
                onPress={() => setSsoModalVisible(true)}
              >
                <Text style={styles.actionRowBtnText}>Set up</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.toggleLabel}>Session timeout</Text>
              <View style={styles.timeoutBadge}>
                <Text style={styles.timeoutBadgeText}>{settings.sessionTimeoutHours} hours</Text>
              </View>
            </View>
          </View>

          {/* CARD 4: Notifications for admins */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Notifications for admins</Text>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Quote approval requests</Text>
              <Switch
                value={settings.notifyQuoteApprovalRequests}
                onValueChange={(val) => setSettings((prev) => ({ ...prev, notifyQuoteApprovalRequests: val }))}
                trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Overdue invoices</Text>
              <Switch
                value={settings.notifyOverdueInvoices}
                onValueChange={(val) => setSettings((prev) => ({ ...prev, notifyOverdueInvoices: val }))}
                trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.toggleLabel}>Weekly account summary</Text>
              <Switch
                value={settings.notifyWeeklyAccountSummary}
                onValueChange={(val) => setSettings((prev) => ({ ...prev, notifyWeeklyAccountSummary: val }))}
                trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* CARD 5: Danger zone */}
          <View style={styles.dangerZoneCard}>
            <Text style={styles.dangerZoneTitle}>Danger zone</Text>
            <Text style={styles.dangerZoneText}>
              Transfer ownership or close the account. Open bookings must be resolved first.
            </Text>
            <TouchableOpacity
              style={styles.closeAccountBtn}
              onPress={() => setCloseAccountModalVisible(true)}
              activeOpacity={0.8}
              testID="admin-close-account-btn"
            >
              <Text style={styles.closeAccountBtnText}>Close account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Screen A6 Explanatory Note Callout */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          Marketplace visibility controls the hybrid model: public discovery, saved partners only, or hidden. Closing the account is the only destructive action here and sits apart from everything else.
        </Text>
      </View>

      {/* Single Sign-On Modal */}
      <Modal visible={ssoModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Set up Single Sign-On (SSO)</Text>
            <Text style={styles.modalSubtitle}>
              Connect Okta, Azure AD, or Google Workspace via SAML 2.0 / OIDC.
            </Text>
            <View style={styles.ssoInfoBox}>
              <Text style={styles.ssoInfoText}>
                Enterprise SSO allows your team members to authenticate securely using your company identity provider without separate passwords.
              </Text>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalDismissBtn}
                onPress={() => setSsoModalVisible(false)}
              >
                <Text style={styles.modalDismissBtnText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => {
                  setSettings((prev) => ({ ...prev, singleSignOnConfigured: true }));
                  showToast('SSO identity provider metadata saved.');
                  setSsoModalVisible(false);
                }}
              >
                <Text style={styles.modalPrimaryBtnText}>Configure SAML</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Danger Zone: Close Account Confirmation Modal */}
      <Modal visible={closeAccountModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, { color: '#DC2626' }]}>Close account?</Text>
            <Text style={styles.modalSubtitle}>
              Danger Zone policy verification.
            </Text>
            <View style={styles.dangerCalloutBox}>
              <Text style={styles.dangerCalloutTitle}>Active Bookings Intercept</Text>
              <Text style={styles.dangerCalloutText}>
                ⚠️ You currently have 5 active/open bookings scheduled. Open bookings must be completed, cancelled, or reassigned before the business account can be closed.
              </Text>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalDismissBtn}
                onPress={() => setCloseAccountModalVisible(false)}
              >
                <Text style={styles.modalDismissBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dangerActionBtn}
                onPress={handleAttemptCloseAccount}
              >
                <Text style={styles.dangerActionBtnText}>Acknowledge Policy</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    gap: 16,
  },
  headerRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  saveBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  columnsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  columnsRowStacked: {
    flexDirection: 'column',
  },
  columnHalf: {
    flex: 1,
    gap: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    height: 72,
    textAlignVertical: 'top',
  },
  fieldsPairRow: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldsPairRowMobile: {
    flexDirection: 'column',
    gap: 0,
  },
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 6,
  },
  segmentBtnActive: {
    backgroundColor: '#1E40AF',
  },
  segmentBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  toggleLabel: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  actionRowLabel: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  actionRowBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  actionRowBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  timeoutBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timeoutBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  dangerZoneCard: {
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 20,
    gap: 12,
  },
  dangerZoneTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991B1B',
  },
  dangerZoneText: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 18,
  },
  closeAccountBtn: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
  },
  closeAccountBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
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
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  ssoInfoBox: {
    backgroundColor: '#EFF6FF',
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
    padding: 10,
    borderRadius: 4,
    marginBottom: 20,
  },
  ssoInfoText: {
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 18,
  },
  dangerCalloutBox: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
    padding: 12,
    borderRadius: 4,
    marginBottom: 20,
  },
  dangerCalloutTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#991B1B',
    marginBottom: 4,
  },
  dangerCalloutText: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 18,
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
  dangerActionBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  dangerActionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
