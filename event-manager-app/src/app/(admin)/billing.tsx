/**
 * Screen A3: Billing and plan & Marketplace Fees (PDF Page 22)
 * SaaS seat plan, 3% marketplace transaction fees, payment card management, and platform invoices ledger.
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
  INITIAL_BILLING_PLAN,
  INITIAL_MARKETPLACE_FEES,
  INITIAL_PAYMENT_METHOD,
  INITIAL_PLATFORM_INVOICES,
  formatINR,
  calculateSeatPercentage,
  calculatePlanMonthlyTotal,
  type AdminBillingPlan,
  type AdminPaymentMethod,
  type AdminPlatformInvoice,
} from '@/lib/admin';

type BillingTab = 'Plan' | 'Invoices' | 'Payment methods';

export default function BillingAndPlanScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<BillingTab>('Plan');

  // State
  const [plan, setPlan] = useState<AdminBillingPlan>(INITIAL_BILLING_PLAN);
  const [paymentMethod, setPaymentMethod] = useState<AdminPaymentMethod>(INITIAL_PAYMENT_METHOD);
  const [invoices] = useState<AdminPlatformInvoice[]>(INITIAL_PLATFORM_INVOICES);

  // Modals & Feedback
  const [changePlanModalVisible, setChangePlanModalVisible] = useState(false);
  const [newSeatCount, setNewSeatCount] = useState(String(plan.seatsTotal));
  const [updateCardModalVisible, setUpdateCardModalVisible] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const seatPct = calculateSeatPercentage(plan.seatsUsed, plan.seatsTotal);

  const handleSavePlanSeats = () => {
    const seats = parseInt(newSeatCount, 10);
    if (isNaN(seats) || seats < plan.seatsUsed) {
      showToast(`Total seats cannot be less than active seats (${plan.seatsUsed}).`);
      return;
    }
    setPlan((prev) => ({ ...prev, seatsTotal: seats }));
    showToast(`Updated capacity to ${seats} seats. Prorated difference will appear on next invoice.`);
    setChangePlanModalVisible(false);
  };

  const handleSaveCard = () => {
    const cleaned = cardNumber.replace(/\s+/g, '');
    if (cleaned.length < 4) {
      showToast('Please enter a valid card number.');
      return;
    }
    const last4 = cleaned.slice(-4);
    setPaymentMethod({
      cardType: 'Card',
      last4,
      expiry: cardExpiry.trim() || '12/2028',
      status: 'Valid',
    });
    showToast(`Payment method updated to Card ending in ${last4}.`);
    setCardNumber('');
    setCardExpiry('');
    setUpdateCardModalVisible(false);
  };

  const TABS: BillingTab[] = ['Plan', 'Invoices', 'Payment methods'];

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
        <Text style={styles.screenTitle}>{t('screen.adminBilling')}</Text>
        <View style={styles.tabsPillsRow}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, isActive && styles.tabPillActive]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}
                testID={`admin-billing-tab-${tab.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 2-Column Responsive Grid (Screen A3 Structure) */}
      <View style={[styles.gridRow, (isMobile || isTablet) && styles.gridRowStacked]}>
        {/* Left Column: Current Plan & Marketplace Fees */}
        <View style={styles.columnHalf}>
          {/* CARD 1: Current Plan */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View>
                <Text style={styles.cardLabel}>Current plan</Text>
                <Text style={styles.planNameTitle}>{plan.name}</Text>
                <Text style={styles.planRateText}>
                  {formatINR(plan.ratePerSeatMonthlyINR)} per seat per month · billed {plan.billingCycle}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.changePlanBtn}
                onPress={() => setChangePlanModalVisible(true)}
                activeOpacity={0.8}
                testID="admin-change-plan-btn"
              >
                <Text style={styles.changePlanBtnText}>Change plan</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.seatsUsageSection}>
              <Text style={styles.seatsUsageLabel}>
                Seats used: <Text style={styles.seatsUsageHighlight}>{plan.seatsUsed} of {plan.seatsTotal}</Text>
              </Text>
              <View style={styles.progressBarTrack}>
                <View style={[styles.progressBarFill, { width: `${seatPct}%` }]} />
              </View>
            </View>

            <View style={styles.proratedCallout}>
              <Text style={styles.proratedCalloutText}>
                {plan.proratedNote}
              </Text>
            </View>
          </View>

          {/* CARD 2: Marketplace Fees */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Marketplace fees</Text>

            <View style={styles.metricItemRow}>
              <Text style={styles.metricItemLabel}>Service fee on completed bookings</Text>
              <Text style={styles.metricItemValue}>{INITIAL_MARKETPLACE_FEES.serviceFeePercent}%</Text>
            </View>

            <View style={styles.metricItemRow}>
              <Text style={styles.metricItemLabel}>Fees this month</Text>
              <Text style={styles.metricItemValue}>{formatINR(INITIAL_MARKETPLACE_FEES.feesThisMonthINR)}</Text>
            </View>

            <View style={[styles.metricItemRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.metricItemLabel}>
                Payouts to {INITIAL_MARKETPLACE_FEES.payoutAccountLabel}
              </Text>
              <View style={styles.statusPillActive}>
                <Text style={styles.statusPillActiveText}>{INITIAL_MARKETPLACE_FEES.payoutStatus}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Right Column: Payment Method & Recent Invoices */}
        <View style={styles.columnHalf}>
          {/* CARD 3: Payment Method */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Payment method</Text>

            <View style={styles.paymentMethodRow}>
              <View>
                <View style={styles.cardDetailsRow}>
                  <Text style={styles.cardEndingText}>
                    {paymentMethod.cardType} ending {paymentMethod.last4}
                  </Text>
                  {paymentMethod.status === 'Expiring' ? (
                    <View style={styles.expiringPill}>
                      <Text style={styles.expiringPillText}>Expiring</Text>
                    </View>
                  ) : (
                    <View style={styles.validPill}>
                      <Text style={styles.validPillText}>Active</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.cardExpiryText}>Expires {paymentMethod.expiry}</Text>
              </View>
              <TouchableOpacity
                style={styles.updateCardBtn}
                onPress={() => setUpdateCardModalVisible(true)}
                activeOpacity={0.8}
                testID="admin-update-card-btn"
              >
                <Text style={styles.updateCardBtnText}>Update card</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* CARD 4: Recent Invoices */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Recent invoices</Text>

            <View style={styles.invoicesList}>
              {invoices.map((inv) => (
                <View key={inv.id} style={styles.invoiceRow}>
                  <View style={styles.invoiceMeta}>
                    <Text style={styles.invoiceNumberText}>{inv.invoiceNumber}</Text>
                    <Text style={styles.invoiceDateText}>{inv.date}</Text>
                  </View>
                  <View style={styles.invoiceAmountGroup}>
                    <Text style={styles.invoiceAmountText}>{formatINR(inv.amountINR)}</Text>
                    <View style={styles.paidPill}>
                      <Text style={styles.paidPillText}>{inv.status}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Wireframe A3 Explanatory Note Callout */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          Two kinds of money appear here and are kept separate: what the business pays for the product (plan), and marketplace fees and payouts from bookings.
        </Text>
      </View>

      {/* Change Plan / Seats Modal */}
      <Modal visible={changePlanModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Change plan capacity</Text>
            <Text style={styles.modalSubtitle}>
              Current plan: {plan.name} ({formatINR(plan.ratePerSeatMonthlyINR)}/seat/mo)
            </Text>

            <Text style={styles.inputLabel}>Total allocated seats</Text>
            <TextInput
              style={styles.textInput}
              value={newSeatCount}
              onChangeText={setNewSeatCount}
              keyboardType="number-pad"
              testID="admin-seat-count-input"
            />
            <Text style={styles.inputHelpText}>
              Currently {plan.seatsUsed} active seats. Monthly cost: {formatINR(calculatePlanMonthlyTotal(parseInt(newSeatCount || '0', 10), plan.ratePerSeatMonthlyINR))}.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setChangePlanModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSavePlanSeats}
              >
                <Text style={styles.modalConfirmBtnText}>Save changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Update Card Modal */}
      <Modal visible={updateCardModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update payment card</Text>
            <Text style={styles.modalSubtitle}>
              Used for SaaS monthly subscription renewals.
            </Text>

            <Text style={styles.inputLabel}>Card number</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 4242 •••• •••• 4421"
              placeholderTextColor="#94A3B8"
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="number-pad"
              testID="admin-card-number-input"
            />

            <Text style={styles.inputLabel}>Expiration date (MM/YYYY)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. 12/2028"
              placeholderTextColor="#94A3B8"
              value={cardExpiry}
              onChangeText={setCardExpiry}
              testID="admin-card-expiry-input"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setUpdateCardModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSaveCard}
              >
                <Text style={styles.modalConfirmBtnText}>Save card</Text>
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
  tabsPillsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 3,
    gap: 4,
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tabPillActive: {
    backgroundColor: '#1E40AF',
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
  gridRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  gridRowStacked: {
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
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  cardLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  planNameTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  planRateText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  changePlanBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  changePlanBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  seatsUsageSection: {
    marginBottom: 16,
  },
  seatsUsageLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
  },
  seatsUsageHighlight: {
    fontWeight: '700',
    color: '#0F172A',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#1E40AF',
    borderRadius: 3,
  },
  proratedCallout: {
    borderLeftWidth: 3,
    borderLeftColor: '#1E40AF',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 4,
  },
  proratedCalloutText: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  metricItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  metricItemLabel: {
    fontSize: 13,
    color: '#334155',
  },
  metricItemValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  statusPillActive: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  statusPillActiveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  paymentMethodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  cardDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardEndingText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  expiringPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  expiringPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  validPill: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  validPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  cardExpiryText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  updateCardBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  updateCardBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  invoicesList: {
    gap: 10,
  },
  invoiceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  invoiceMeta: {
    gap: 2,
  },
  invoiceNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  invoiceDateText: {
    fontSize: 11,
    color: '#64748B',
  },
  invoiceAmountGroup: {
    alignItems: 'flex-end',
    gap: 3,
  },
  invoiceAmountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  paidPill: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  paidPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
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
    maxWidth: 420,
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
  inputHelpText: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 16,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 8,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
  },
  modalCancelBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  modalConfirmBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  modalConfirmBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
