/**
 * Screen P7: Payments B2B Invoice Ledger Screen
 * Wireframe reference: Screen P7 (Page 9 of Brightbook wireframes)
 * "Payments - Receivable | Payable"
 * 
 * Top Metric / KPI Cards:
 * - Outstanding: ₹3,88,000 (2 invoices)
 * - Paid this month: ₹9,84,000 (9 invoices)
 * - Next payout: ₹2,73,600 (Expected Nov 27)
 * 
 * Status Filters: All | Draft | Sent | Overdue | Paid
 * 
 * Table Columns:
 * Invoice | Client/Vendor | Event | Due | Amount | Status & Inline Action
 * - #1042 | Delta Freight | Site visit | Nov 15 | ₹1,52,000 | Overdue (One-click reminder)
 * - #1045 | Orion Labs | Offsite setup | Nov 30 | ₹2,36,000 | Sent
 * - #1046 | Harbor Legal | AV setup (deposit) | Nov 22 | ₹76,000 | Paid
 * - #1047 | Kestrel Group | Launch AV | Dec 8 | ₹1,12,000 | Draft
 * 
 * Features:
 * - Mode toggle: Receivable / Payable
 * - One-click reminder for overdue invoices
 * - Pre-filled invoice creation modal from event
 * - Invoice detail drawer with tax & 18% GST breakdown
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  B2BInvoice,
  PaymentLedgerMode,
  InvoiceStatusFilter,
  SEED_RECEIVABLE_INVOICES,
  SEED_PAYABLE_INVOICES,
  getLedgerKPIs,
  filterInvoices,
  sendPaymentReminder,
  formatINR,
} from '@/lib/payments-ledger';
import { dbCrud } from '@/lib/supabase-crud';

export default function PaymentsScreen() {
  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const [mode, setMode] = useState<PaymentLedgerMode>('receivable');
  const [receivableInvoices, setReceivableInvoices] = useState<B2BInvoice[]>(
    SEED_RECEIVABLE_INVOICES
  );
  const [payableInvoices, setPayableInvoices] = useState<B2BInvoice[]>(
    SEED_PAYABLE_INVOICES
  );
  const [statusFilter, setStatusFilter] = useState<InvoiceStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Invoice Detail Modal
  const [selectedInvoice, setSelectedInvoice] = useState<B2BInvoice | null>(null);

  // Create Invoice Modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newParty, setNewParty] = useState('Apex Strategy');
  const [newEvent, setNewEvent] = useState('Corporate Gala Audio');
  const [newDueDate, setNewDueDate] = useState('Dec 15');
  const [newAmount, setNewAmount] = useState('175000');

  // Toast / feedback message
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  useEffect(() => {
    dbCrud.listInvoices('receivable').then(setReceivableInvoices);
    dbCrud.listInvoices('payable').then(setPayableInvoices);
  }, []);

  const showToast = (msg: string) => {
    setNoticeMessage(msg);
    setTimeout(() => setNoticeMessage(null), 3500);
  };

  const currentInvoices =
    mode === 'receivable' ? receivableInvoices : payableInvoices;
  const filteredInvoices = filterInvoices(
    currentInvoices,
    statusFilter,
    searchQuery
  );
  const kpis = getLedgerKPIs(mode, currentInvoices);

  const handleSendReminder = async (invoice: B2BInvoice) => {
    if (mode === 'receivable') {
      const { updatedInvoices } = sendPaymentReminder(
        invoice.id,
        receivableInvoices
      );
      setReceivableInvoices(updatedInvoices);
      await dbCrud.updateInvoice(invoice.id, { remindedAt: 'Just now' });
      showToast(`Payment reminder dispatched to ${invoice.partyName} for ${invoice.id}.`);
    }
  };

  const handleCreateInvoice = async () => {
    const amt = parseFloat(newAmount) || 100000;
    const created = await dbCrud.createInvoice(mode, {
      partyName: newParty,
      eventName: newEvent,
      dueDate: newDueDate,
      amount: amt,
    });
    if (mode === 'receivable') {
      setReceivableInvoices((prev) => [created, ...prev]);
      setCreateModalVisible(false);
      showToast(`Invoice ${created.id} generated for ${newParty} (${formatINR(amt)}).`);
    } else {
      setPayableInvoices((prev) => [created, ...prev]);
      setCreateModalVisible(false);
      showToast(`Vendor bill ${created.id} logged.`);
    }
  };

  const getStatusBadgeStyle = (status: B2BInvoice['status']) => {
    switch (status) {
      case 'overdue':
        return styles.statusOverdue;
      case 'sent':
        return styles.statusSent;
      case 'paid':
        return styles.statusPaid;
      case 'draft':
        return styles.statusDraft;
      default:
        return styles.statusDraft;
    }
  };

  const getStatusTextStyle = (status: B2BInvoice['status']) => {
    switch (status) {
      case 'overdue':
        return styles.statusTextOverdue;
      case 'sent':
        return styles.statusTextSent;
      case 'paid':
        return styles.statusTextPaid;
      case 'draft':
        return styles.statusTextDraft;
      default:
        return styles.statusTextDraft;
    }
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* TOAST NOTICE */}
      {noticeMessage && (
        <View style={styles.toastNotice}>
          <Text style={styles.toastNoticeText}>✓ {noticeMessage}</Text>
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
          {/* HEADER ROW WITH TITLE, MODE SWITCHER & CTA */}
          <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
            <View>
              <Text style={styles.pageTitle}>{t('screen.payments')}</Text>
              <Text style={styles.pageSubtitle}>
                B2B Invoices, Accounts Receivable & Commercial Settlement
              </Text>
            </View>

            <View style={styles.headerRightActions}>
              {/* MODE SWITCHER: RECEIVABLE / PAYABLE */}
              <View style={styles.modeToggleGroup}>
                <TouchableOpacity
                  style={[
                    styles.modeToggleBtn,
                    mode === 'receivable' && styles.modeToggleBtnActive,
                  ]}
                  onPress={() => setMode('receivable')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.modeToggleText,
                      mode === 'receivable' && styles.modeToggleTextActive,
                    ]}
                  >
                    Receivable
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modeToggleBtn,
                    mode === 'payable' && styles.modeToggleBtnActive,
                  ]}
                  onPress={() => setMode('payable')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.modeToggleText,
                      mode === 'payable' && styles.modeToggleTextActive,
                    ]}
                  >
                    Payable
                  </Text>
                </TouchableOpacity>
              </View>

              {/* CREATE INVOICE CTA */}
              <TouchableOpacity
                style={styles.createInvoiceBtn}
                onPress={() => setCreateModalVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.createInvoiceBtnText}>
                  {mode === 'receivable' ? '+ Create invoice' : '+ Log vendor bill'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 3 TOP KPI METRIC CARDS */}
          <View style={[styles.kpisRow, isMobile && styles.kpisRowMobile]}>
            {/* Card 1: Outstanding */}
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>
                {mode === 'receivable' ? 'Outstanding' : 'Pending payment'}
              </Text>
              <Text style={[styles.kpiValue, styles.kpiValueAmber]}>
                {formatINR(kpis.outstandingAmount)}
              </Text>
              <Text style={styles.kpiSubtext}>{kpis.outstandingSubtext}</Text>
            </View>

            {/* Card 2: Paid this month */}
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>{tl('Paid this month')}</Text>
              <Text style={[styles.kpiValue, styles.kpiValueGreen]}>
                {formatINR(kpis.paidThisMonthAmount)}
              </Text>
              <Text style={styles.kpiSubtext}>{kpis.paidThisMonthSubtext}</Text>
            </View>

            {/* Card 3: Next payout */}
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>
                {mode === 'receivable' ? 'Next payout' : 'Next bill due'}
              </Text>
              <Text style={styles.kpiValue}>
                {formatINR(kpis.nextPayoutAmount)}
              </Text>
              <Text style={styles.kpiSubtext}>{kpis.nextPayoutSubtext}</Text>
            </View>
          </View>

          {/* MAIN LEDGER CARD */}
          <View style={styles.ledgerCard}>
            {/* Filter Tabs & Search Bar Row */}
            <View style={[styles.filterBarRow, isMobile && styles.filterBarRowMobile]}>
              <View style={styles.filterTabs}>
                {(['all', 'draft', 'sent', 'overdue', 'paid'] as InvoiceStatusFilter[]).map((tab) => (
                  <TouchableOpacity
                    key={tab}
                    style={[
                      styles.filterTab,
                      statusFilter === tab && styles.filterTabActive,
                    ]}
                    onPress={() => setStatusFilter(tab)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.filterTabText,
                        statusFilter === tab && styles.filterTabTextActive,
                      ]}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.searchBox}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={tl('Search invoices…')}
                  placeholderTextColor="#64748B"
                />
              </View>
            </View>

            {/* INVOICE LEDGER TABLE / CARDS */}
            {isMobile ? (
              /* MOBILE STACKED CARDS VIEW */
              <View style={styles.mobileCardsList}>
                {filteredInvoices.map((inv) => (
                  <TouchableOpacity
                    key={inv.id}
                    style={styles.mobileInvoiceCard}
                    onPress={() => setSelectedInvoice(inv)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.mobileCardHeader}>
                      <View>
                        <Text style={styles.invoiceIdText}>{inv.id}</Text>
                        <Text style={styles.partyNameText}>{inv.partyName}</Text>
                      </View>
                      <View style={[styles.statusBadge, getStatusBadgeStyle(inv.status)]}>
                        <Text style={[styles.statusText, getStatusTextStyle(inv.status)]}>
                          {inv.status.toUpperCase()}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.mobileEventText}>{inv.eventName}</Text>

                    <View style={styles.mobileCardFooter}>
                      <Text style={styles.mobileDueText}>Due: {inv.dueDate}</Text>
                      <Text style={styles.mobileAmountText}>{formatINR(inv.amount)}</Text>
                    </View>

                    {inv.status === 'overdue' && mode === 'receivable' && (
                      <TouchableOpacity
                        style={styles.reminderBtn}
                        onPress={() => handleSendReminder(inv)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.reminderBtnText}>
                          {inv.remindedAt ? '✓ Reminder Sent' : '🔔 Send Reminder'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              /* DESKTOP / TABLET DATA TABLE */
              <View style={styles.tableContainer}>
                {/* Table Header */}
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableTh, { flex: 1.2 }]}>{tl('Invoice')}</Text>
                  <Text style={[styles.tableTh, { flex: 2 }]}>
                    {mode === 'receivable' ? 'Client' : 'Vendor'}
                  </Text>
                  <Text style={[styles.tableTh, { flex: 2.2 }]}>{tl('Event')}</Text>
                  <Text style={[styles.tableTh, { flex: 1.4 }]}>{tl('Due')}</Text>
                  <Text style={[styles.tableTh, { flex: 1.8, textAlign: 'right' }]}>
                    Amount
                  </Text>
                  <Text style={[styles.tableTh, { flex: 2, textAlign: 'right' }]}>
                    Status
                  </Text>
                </View>

                {/* Table Body */}
                {filteredInvoices.length === 0 ? (
                  <View style={styles.emptyTable}>
                    <Text style={styles.emptyTableText}>
                      No invoices found in this view.
                    </Text>
                  </View>
                ) : (
                  filteredInvoices.map((inv, idx) => {
                    const isLast = idx === filteredInvoices.length - 1;
                    return (
                      <TouchableOpacity
                        key={inv.id}
                        style={[
                          styles.tableRow,
                          !isLast && styles.tableRowBorder,
                        ]}
                        onPress={() => setSelectedInvoice(inv)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.tableTdId, { flex: 1.2 }]}>
                          {inv.id}
                        </Text>
                        <Text style={[styles.tableTdParty, { flex: 2 }]}>
                          {inv.partyName}
                        </Text>
                        <Text style={[styles.tableTdEvent, { flex: 2.2 }]}>
                          {inv.eventName}
                        </Text>
                        <Text style={[styles.tableTdDue, { flex: 1.4 }]}>
                          {inv.dueDate}
                        </Text>
                        <Text style={[styles.tableTdAmount, { flex: 1.8, textAlign: 'right' }]}>
                          {formatINR(inv.amount)}
                        </Text>
                        <View
                          style={[
                            styles.tableTdStatusCol,
                            { flex: 2, alignItems: 'flex-end' },
                          ]}
                        >
                          <View
                            style={[
                              styles.statusBadge,
                              getStatusBadgeStyle(inv.status),
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusText,
                                getStatusTextStyle(inv.status),
                              ]}
                            >
                              {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                            </Text>
                          </View>

                          {/* ONE-CLICK OVERDUE REMINDER (PDF RULE) */}
                          {inv.status === 'overdue' && mode === 'receivable' && (
                            <TouchableOpacity
                              style={styles.oneClickReminder}
                              onPress={() => handleSendReminder(inv)}
                              activeOpacity={0.8}
                            >
                              <Text style={styles.oneClickReminderText}>
                                {inv.remindedAt ? '✓ Reminded' : 'Send reminder'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            )}
          </View>

          {/* PDF FOOTNOTE */}
          <View style={styles.footnoteBox}>
            <Text style={styles.footnoteText}>
              Invoices are generated from events, so amounts and dates are pre-filled. The overdue row offers a one-click reminder. Payable view mirrors this for work the business has bought.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* INVOICE DETAIL MODAL */}
      <Modal
        visible={Boolean(selectedInvoice)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedInvoice(null)}
      >
        <View style={styles.modalOverlay}>
          {selectedInvoice && (
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <View>
                  <Text style={styles.modalTitle}>
                    Invoice {selectedInvoice.id}
                  </Text>
                  <Text style={styles.modalSub}>{selectedInvoice.partyName}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    getStatusBadgeStyle(selectedInvoice.status),
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      getStatusTextStyle(selectedInvoice.status),
                    ]}
                  >
                    {selectedInvoice.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.modalDetailsList}>
                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>{tl('Event Context')}</Text>
                  <Text style={styles.modalValue}>{selectedInvoice.eventName}</Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>{tl('Due Date')}</Text>
                  <Text style={styles.modalValue}>{selectedInvoice.dueDate}, 2026</Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>{tl('Subtotal')}</Text>
                  <Text style={styles.modalValue}>
                    {formatINR(Math.round(selectedInvoice.amount / 1.18))}
                  </Text>
                </View>

                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>18% GST</Text>
                  <Text style={styles.modalValue}>
                    {formatINR(
                      selectedInvoice.amount -
                        Math.round(selectedInvoice.amount / 1.18)
                    )}
                  </Text>
                </View>

                <View style={[styles.modalDetailRow, styles.modalTotalRow]}>
                  <Text style={styles.modalTotalLabel}>{tl('Total Amount')}</Text>
                  <Text style={styles.modalTotalValue}>
                    {formatINR(selectedInvoice.amount)}
                  </Text>
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setSelectedInvoice(null)}
                >
                  <Text style={styles.modalCloseBtnText}>{tl('Close')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.downloadPdfBtn}
                  onPress={() => {
                    showToast(`Downloading Tax Invoice ${selectedInvoice.id}.pdf...`);
                    setSelectedInvoice(null);
                  }}
                >
                  <Text style={styles.downloadPdfBtnText}>📄 Download PDF</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* CREATE INVOICE MODAL */}
      <Modal
        visible={createModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {mode === 'receivable' ? 'Generate B2B Invoice' : 'Log Vendor Bill'}
            </Text>
            <Text style={styles.modalSub}>
              Pre-filled from event specifications & agreements.
            </Text>

            <View style={styles.formField}>
              <Text style={styles.formLabel}>{tl('Client / Vendor')}</Text>
              <TextInput
                style={styles.formInput}
                value={newParty}
                onChangeText={setNewParty}
                placeholder={tl('e.g. Apex Strategy')}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.formLabel}>{tl('Event Reference')}</Text>
              <TextInput
                style={styles.formInput}
                value={newEvent}
                onChangeText={setNewEvent}
                placeholder={tl('e.g. Corporate Gala Audio')}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.formLabel}>{tl('Due Date')}</Text>
              <TextInput
                style={styles.formInput}
                value={newDueDate}
                onChangeText={setNewDueDate}
                placeholder={tl('e.g. Dec 15')}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.formLabel}>{tl('Amount (INR)')}</Text>
              <TextInput
                style={styles.formInput}
                value={newAmount}
                onChangeText={setNewAmount}
                placeholder="175000"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setCreateModalVisible(false)}
              >
                <Text style={styles.modalCloseBtnText}>{tl('Cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.createBtn}
                onPress={handleCreateInvoice}
              >
                <Text style={styles.createBtnText}>{tl('Generate Invoice')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    maxWidth: 1100,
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
  },
  toastNoticeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  // HEADER ROW
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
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
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },

  // MODE TOGGLE
  modeToggleGroup: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modeToggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  modeToggleBtnActive: {
    backgroundColor: '#0284C7',
  },
  modeToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  modeToggleTextActive: {
    color: '#FFFFFF',
  },

  // CREATE INVOICE BTN
  createInvoiceBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  createInvoiceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // 3 TOP KPIS
  kpisRow: {
    flexDirection: 'row',
    gap: 16,
  },
  kpisRowMobile: {
    flexDirection: 'column',
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  kpiLabel: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
    marginVertical: 4,
  },
  kpiValueAmber: {
    color: '#F5A623',
  },
  kpiValueGreen: {
    color: '#34D399',
  },
  kpiSubtext: {
    fontSize: 12,
    color: '#64748B',
  },

  // LEDGER CARD
  ledgerCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
  },
  filterBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterBarRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  filterTabs: {
    flexDirection: 'row',
    gap: 6,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  filterTabActive: {
    backgroundColor: '#334155',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  filterTabTextActive: {
    color: '#F8FAFC',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  searchIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  searchInput: {
    color: '#F8FAFC',
    fontSize: 13,
    paddingVertical: 4,
    minWidth: 160,
  },

  // TABLE STYLES
  tableContainer: {
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#162032',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  tableTh: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  tableTdId: {
    fontSize: 13,
    fontWeight: '700',
    color: '#38BDF8',
  },
  tableTdParty: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  tableTdEvent: {
    fontSize: 13,
    color: '#CBD5E1',
  },
  tableTdDue: {
    fontSize: 13,
    color: '#94A3B8',
  },
  tableTdAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  tableTdStatusCol: {
    gap: 4,
  },
  emptyTable: {
    padding: 32,
    alignItems: 'center',
  },
  emptyTableText: {
    color: '#64748B',
    fontSize: 13,
  },

  // STATUS BADGES
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  statusOverdue: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusSent: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
  },
  statusPaid: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusDraft: {
    backgroundColor: '#334155',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextOverdue: {
    color: '#F87171',
  },
  statusTextSent: {
    color: '#38BDF8',
  },
  statusTextPaid: {
    color: '#34D399',
  },
  statusTextDraft: {
    color: '#94A3B8',
  },

  // ONE-CLICK REMINDER
  oneClickReminder: {
    marginTop: 2,
  },
  oneClickReminderText: {
    fontSize: 11,
    color: '#F87171',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  // MOBILE CARDS
  mobileCardsList: {
    padding: 12,
    gap: 12,
  },
  mobileInvoiceCard: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 6,
  },
  mobileCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  invoiceIdText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#38BDF8',
  },
  partyNameText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  mobileEventText: {
    fontSize: 13,
    color: '#CBD5E1',
  },
  mobileCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  mobileDueText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  mobileAmountText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  reminderBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 6,
  },
  reminderBtnText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '600',
  },

  // FOOTNOTE
  footnoteBox: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
  },
  footnoteText: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
    lineHeight: 18,
  },

  // MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 22,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  modalSub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  modalDetailsList: {
    gap: 10,
    marginVertical: 14,
  },
  modalDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  modalTotalRow: {
    borderBottomWidth: 0,
    paddingTop: 10,
  },
  modalLabel: {
    fontSize: 13,
    color: '#94A3B8',
  },
  modalValue: {
    fontSize: 13,
    color: '#F8FAFC',
    fontWeight: '600',
  },
  modalTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  modalTotalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#34D399',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 18,
  },
  modalCloseBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  modalCloseBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  downloadPdfBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  downloadPdfBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  createBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  formField: {
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 12,
    color: '#CBD5E1',
    fontWeight: '600',
    marginBottom: 4,
  },
  formInput: {
    backgroundColor: '#0F172A',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#F8FAFC',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
});
