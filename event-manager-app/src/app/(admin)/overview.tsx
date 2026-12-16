/**
 * Screen A1: Admin Overview (PDF Page 20)
 * Northwind Events account overview, seat progress, INR finances, admin attention items, and recent team audit activity.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  TextInput,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_ADMIN_STATS,
  INITIAL_ATTENTION_ITEMS,
  INITIAL_RECENT_ACTIVITY,
  formatINR,
  calculateSeatPercentage,
  type AdminAttentionItem,
} from '@/lib/admin';

export default function AdminOverviewScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t } = useTranslation();
  const [stats] = useState(INITIAL_ADMIN_STATS);
  const [attentionItems] = useState<AdminAttentionItem[]>(INITIAL_ATTENTION_ITEMS);
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Scheduler' | 'Manager' | 'Finance'>('Scheduler');
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const seatPct = calculateSeatPercentage(stats.activeSeats, stats.totalSeats);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 3000);
  };

  const handleActionClick = (item: AdminAttentionItem) => {
    if (item.actionType === 'resend') {
      showToast('Invitation reminders re-sent to 3 pending members.');
    } else if (item.actionType === 'review') {
      showToast('Opening high-value quote approval workflow (M5 / A1).');
    } else if (item.actionType === 'update') {
      showToast('Redirecting to payment method billing screen (A3).');
    } else if (item.actionType === 'error') {
      showToast('Opening Outlook Calendar sync diagnostic (A5).');
    }
  };

  const handleSendInvite = () => {
    if (!inviteEmail.trim()) return;
    showToast(`Invitation sent to ${inviteEmail} as ${inviteRole}.`);
    setInviteEmail('');
    setInviteModalVisible(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Toast notification */}
      {feedbackToast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{feedbackToast}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
        <View style={styles.headerLeft}>
          <Text style={styles.businessTitle}>{stats.businessName}: {t('screen.adminOverview')}</Text>
          <Text style={styles.planSubtitle}>
            {stats.planName} · renews {stats.planRenewalDate}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.inviteButton}
          onPress={() => setInviteModalVisible(true)}
          activeOpacity={0.8}
          testID="admin-invite-team-btn"
        >
          <Text style={styles.inviteButtonText}>{t('adm.inviteMember')}</Text>
        </TouchableOpacity>
      </View>

      {/* Top 3 KPI Metric Cards */}
      <View style={[styles.metricsRow, isMobile && styles.metricsRowMobile]}>
        {/* Metric 1: Active team members */}
        <View style={[styles.metricCard, isMobile && styles.metricCardMobile]}>
          <Text style={styles.metricLabel}>Active team members</Text>
          <View style={styles.seatsRow}>
            <Text style={styles.metricValue}>
              {stats.activeSeats} <Text style={styles.metricValueTotal}>/ {stats.totalSeats}</Text>
            </Text>
          </View>
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${seatPct}%` }]} />
          </View>
        </View>

        {/* Metric 2: Events this month */}
        <View style={[styles.metricCard, isMobile && styles.metricCardMobile]}>
          <Text style={styles.metricLabel}>Events this month</Text>
          <Text style={styles.metricValue}>{stats.eventsThisMonth}</Text>
          <Text style={styles.metricSubtitle}>
            {stats.eventsAwaitingConfirmation} awaiting confirmation
          </Text>
        </View>

        {/* Metric 3: Outstanding balance */}
        <View style={[styles.metricCard, isMobile && styles.metricCardMobile]}>
          <Text style={styles.metricLabel}>Outstanding balance</Text>
          <Text style={styles.metricValue}>{formatINR(stats.outstandingBalanceINR)}</Text>
          <Text style={styles.metricSubtitle}>
            {stats.overdueInvoicesCount} overdue invoice
          </Text>
        </View>
      </View>

      {/* Main 2-Column Section: Needs Admin Attention & Recent Activity */}
      <View style={[styles.columnsRow, (isMobile || isTablet) && styles.columnsRowStacked]}>
        {/* Left Column: Needs admin attention */}
        <View style={styles.columnCard}>
          <Text style={styles.columnHeader}>Needs admin attention</Text>
          <View style={styles.attentionList}>
            {attentionItems.map((item) => {
              const isError = item.actionType === 'error';
              return (
                <View key={item.id} style={styles.attentionRow}>
                  <View style={styles.attentionInfo}>
                    <Text style={styles.attentionTitle}>{item.title}</Text>
                    <Text style={styles.attentionSubtitle}>{item.subtitle}</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.actionButton, isError && styles.errorActionButton]}
                    onPress={() => handleActionClick(item)}
                    activeOpacity={0.8}
                    testID={`admin-action-${item.id}`}
                  >
                    <Text style={[styles.actionButtonText, isError && styles.errorActionButtonText]}>
                      {item.actionLabel}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>

        {/* Right Column: Recent activity */}
        <View style={styles.columnCard}>
          <Text style={styles.columnHeader}>Recent activity</Text>
          <View style={styles.activityList}>
            {INITIAL_RECENT_ACTIVITY.map((act) => {
              return (
                <View key={act.id} style={styles.activityRow}>
                  <View style={styles.activityInfo}>
                    <Text style={styles.activityText}>
                      <Text style={styles.activityMember}>{act.member} </Text>
                      {act.action}
                    </Text>
                    <Text style={styles.activityTime}>{act.time}</Text>
                  </View>
                  <View style={[styles.categoryBadge, getCategoryBadgeStyle(act.category)]}>
                    <Text style={[styles.categoryBadgeText, getCategoryTextStyle(act.category)]}>
                      {act.category}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* Wireframe A1 Context Explanatory Footer Note */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          The overview collects only what an admin must decide or fix. Day-to-day work stays in the partner screens, reachable through the account switcher at the top of the sidebar.
        </Text>
      </View>

      {/* Invite Team Member Modal */}
      <Modal visible={inviteModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Invite team member</Text>
            <Text style={styles.modalSubtitle}>
              Active seats: {stats.activeSeats} of {stats.totalSeats} used.
            </Text>

            <Text style={styles.inputLabel}>Email address</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. teammate@northwind.com"
              placeholderTextColor="#94A3B8"
              value={inviteEmail}
              onChangeText={setInviteEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.inputLabel}>Role assignment</Text>
            <View style={styles.rolesRow}>
              {(['Scheduler', 'Manager', 'Finance'] as const).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleChip, inviteRole === r && styles.roleChipActive]}
                  onPress={() => setInviteRole(r)}
                >
                  <Text style={[styles.roleChipText, inviteRole === r && styles.roleChipTextActive]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setInviteModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmInviteButton}
                onPress={handleSendInvite}
              >
                <Text style={styles.confirmInviteButtonText}>Send invitation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function getCategoryBadgeStyle(cat: string) {
  switch (cat) {
    case 'Booking':
      return { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' };
    case 'Permissions':
      return { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' };
    case 'Payment':
      return { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' };
    case 'Partners':
      return { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' };
    default:
      return { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' };
  }
}

function getCategoryTextStyle(cat: string) {
  switch (cat) {
    case 'Booking':
      return { color: '#1D4ED8' };
    case 'Permissions':
      return { color: '#B45309' };
    case 'Payment':
      return { color: '#15803D' };
    case 'Partners':
      return { color: '#475569' };
    default:
      return { color: '#64748B' };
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
  headerLeft: {
    gap: 4,
  },
  businessTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  planSubtitle: {
    fontSize: 13,
    color: '#64748B',
  },
  inviteButton: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  inviteButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  metricsRowMobile: {
    flexDirection: 'column',
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  metricCardMobile: {
    width: '100%',
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  seatsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  metricValueTotal: {
    fontSize: 18,
    fontWeight: '600',
    color: '#94A3B8',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#1E40AF',
    borderRadius: 3,
  },
  metricSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  columnsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  columnsRowStacked: {
    flexDirection: 'column',
  },
  columnCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  columnHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  attentionList: {
    gap: 14,
  },
  attentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  attentionInfo: {
    flex: 1,
  },
  attentionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  attentionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  actionButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E40AF',
  },
  errorActionButton: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  errorActionButtonText: {
    color: '#DC2626',
  },
  activityList: {
    gap: 14,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  activityInfo: {
    flex: 1,
  },
  activityText: {
    fontSize: 13,
    color: '#334155',
  },
  activityMember: {
    fontWeight: '700',
    color: '#0F172A',
  },
  activityTime: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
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
    maxWidth: 440,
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
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 16,
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  roleChipActive: {
    borderColor: '#1E40AF',
    backgroundColor: '#EFF6FF',
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  roleChipTextActive: {
    color: '#1E40AF',
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
  },
  cancelButtonText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  confirmInviteButton: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  confirmInviteButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
