/**
 * Screen P4: Compare Quotes, Accept and Schedule Screen
 * Wireframe reference: Screen P4 (Page 6 of Brightbook wireframes)
 * "AV setup for client briefing - 4 quotes · closes Nov 30"
 * Dual-column comparison: Northwind Events | Signal AV Co. | Clearstage | Pixel and Pulse
 * 50% deposit breakdown, team calendar check, and Accept & Schedule workflow
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  SEED_COMPARE_REQUEST,
  QuoteComparisonItem,
  CompareRequestOverview,
  acceptAndScheduleQuote,
  declineQuote,
  formatINR,
} from '@/lib/quote-comparison';

export default function CompareQuotesScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const [overview, setOverview] = useState<CompareRequestOverview>(SEED_COMPARE_REQUEST);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>('q-northwind');
  const [activeSubTab, setActiveSubTab] = useState<'quotes' | 'details' | 'messages'>('quotes');
  const [acceptedResult, setAcceptedResult] = useState<{
    acceptedQuote: QuoteComparisonItem;
    depositRequested: number;
  } | null>(null);

  // Decline Modal
  const [declineModalVisible, setDeclineModalVisible] = useState(false);
  const [declineReason, setDeclineReason] = useState('Budget scale');
  const [declineNote, setDeclineNote] = useState('');

  const selectedQuote =
    overview.quotes.find((q) => q.id === selectedQuoteId) || overview.quotes[0];

  const handleSelectQuote = (quote: QuoteComparisonItem) => {
    if (quote.status === 'pending') return; // Cannot select pending quote
    setSelectedQuoteId(quote.id);
  };

  const handleAcceptAndSchedule = () => {
    try {
      const result = acceptAndScheduleQuote(overview, selectedQuoteId);
      setOverview((prev) => ({ ...prev, quotes: result.updatedQuotes }));
      setAcceptedResult({
        acceptedQuote: result.acceptedQuote,
        depositRequested: result.depositRequested,
      });
    } catch {
      // ignore
    }
  };

  const handleConfirmDecline = () => {
    const updated = declineQuote(overview, selectedQuoteId, declineReason);
    setOverview((prev) => ({ ...prev, quotes: updated }));
    setDeclineModalVisible(false);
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
          {/* TOP BAR / NAVIGATION */}
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.push('/(auth)/requests' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.backBtnText}>← Requests</Text>
            </TouchableOpacity>

            <View style={styles.subTabsGroup}>
              {(['quotes', 'details', 'messages'] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.subTabBtn,
                    activeSubTab === tab && styles.subTabBtnActive,
                  ]}
                  onPress={() => setActiveSubTab(tab)}
                >
                  <Text
                    style={[
                      styles.subTabText,
                      activeSubTab === tab && styles.subTabTextActive,
                    ]}
                  >
                    {tab === 'quotes' ? `${tl('Quotes')} (${overview.quotesCount})` : tl(tab.charAt(0).toUpperCase() + tab.slice(1))}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* SCREEN HEADER */}
          <View style={styles.headerBox}>
            <Text style={styles.requestTitle}>{overview.title}</Text>
            <Text style={styles.requestMeta}>
              {overview.quotesCount} quotes · closes {overview.closesDate}
            </Text>
          </View>

          {/* ACCEPTED BOOKING BANNER */}
          {acceptedResult && (
            <View style={styles.acceptedSuccessCard}>
              <Text style={styles.acceptedTitle}>🎉 Booking Confirmed and Scheduled!</Text>
              <Text style={styles.acceptedSubtitle}>
                {acceptedResult.acceptedQuote.providerName} has been booked for Dec 4.
              </Text>
              <Text style={styles.acceptedDepositNotice}>
                Deposit of {formatINR(acceptedResult.depositRequested)} requested. Event added to both calendars.
              </Text>
              <TouchableOpacity
                style={styles.viewEventBtn}
                onPress={() => router.push('/(auth)/calendar' as any)}
              >
                <Text style={styles.viewEventBtnText}>{tl('View in Calendar →')}</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 2-COLUMN SPLIT GRID */}
          <View style={[styles.mainSplitGrid, (isMobile || isTablet) && styles.mainSplitStacked]}>
            {/* LEFT COLUMN: COMPARE QUOTES */}
            <View style={styles.leftColumn}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{tl('Compare quotes')}</Text>

                <View style={styles.quotesList}>
                  {overview.quotes.map((quote) => {
                    const isSelected = selectedQuote.id === quote.id;
                    const isPending = quote.status === 'pending';
                    const isAccepted = quote.status === 'accepted';
                    const isDeclined = quote.status === 'declined';

                    return (
                      <TouchableOpacity
                        key={quote.id}
                        style={[
                          styles.quoteCard,
                          isSelected && styles.quoteCardSelected,
                          isAccepted && styles.quoteCardAccepted,
                          isDeclined && styles.quoteCardDeclined,
                        ]}
                        onPress={() => handleSelectQuote(quote)}
                        disabled={isPending}
                        activeOpacity={0.8}
                      >
                        <View style={styles.quoteHeaderRow}>
                          <View style={styles.providerNameWrap}>
                            <Text style={styles.providerName}>{quote.providerName}</Text>
                            {quote.badgeLabel && (
                              <View
                                style={[
                                  styles.quoteBadge,
                                  quote.isSavedPartner
                                    ? styles.badgeSaved
                                    : quote.hasTimeDifference
                                    ? styles.badgeTimeDiff
                                    : styles.badgeDefault,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.quoteBadgeText,
                                    quote.isSavedPartner
                                      ? styles.badgeTextSaved
                                      : quote.hasTimeDifference
                                      ? styles.badgeTextTimeDiff
                                      : styles.badgeTextDefault,
                                  ]}
                                >
                                  {quote.badgeLabel}
                                </Text>
                              </View>
                            )}
                          </View>

                          {quote.price > 0 && (
                            <Text style={styles.quotePrice}>{formatINR(quote.price)}</Text>
                          )}
                        </View>

                        <Text style={styles.quoteSubtext}>
                          {quote.inclusionsText} · {quote.availabilityText}
                          {quote.rating > 0 ? ` · ${quote.rating} ${tl('rating')}` : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* RIGHT COLUMN: CONFIRM BOOKING */}
            <View style={styles.rightColumn}>
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Confirm booking')}</Text>
                  <View style={styles.selectedPill}>
                    <Text style={styles.selectedPillText}>{tl('Selected')}</Text>
                  </View>
                </View>

                {/* FINANCIAL BREAKDOWN TABLE */}
                <View style={styles.tableCard}>
                  <View style={styles.tableRow}>
                    <Text style={styles.tableKey}>{tl('Provider')}</Text>
                    <Text style={styles.tableValBold}>{selectedQuote.providerName}</Text>
                  </View>
                  <View style={styles.tableRow}>
                    <Text style={styles.tableKey}>{tl('When')}</Text>
                    <Text style={styles.tableVal}>
                      {selectedQuote.proposedDate}, {selectedQuote.proposedTime}
                    </Text>
                  </View>
                  <View style={styles.tableRow}>
                    <Text style={styles.tableKey}>{tl('Price')}</Text>
                    <Text style={styles.tableVal}>{formatINR(selectedQuote.price)}</Text>
                  </View>
                  <View style={styles.tableRow}>
                    <Text style={styles.tableKey}>{tl('GST 18%')}</Text>
                    <Text style={styles.tableVal}>{formatINR(selectedQuote.gstAmount)}</Text>
                  </View>
                  <View style={[styles.tableRow, styles.tableTotalRow]}>
                    <Text style={styles.tableTotalKey}>{tl('Total')}</Text>
                    <Text style={styles.tableTotalVal}>{formatINR(selectedQuote.totalPrice)}</Text>
                  </View>
                  <View style={styles.tableRow}>
                    <Text style={styles.tableKey}>{tl('Payment')}</Text>
                    <Text style={styles.tableValDeposit}>
                      50% deposit now ({formatINR(selectedQuote.depositAmount)})
                    </Text>
                  </View>
                </View>

                <Text style={styles.calendarNotifyHint}>
                  Adds to both calendars and notifies the provider.
                </Text>

                {/* CALENDAR CHECK BOX */}
                <View style={styles.calendarCheckCard}>
                  <Text style={styles.calendarCheckTitle}>{tl('Calendar check')}</Text>
                  <Text style={styles.calendarCheckBody}>
                    ✓ No conflicts on Dec 4 for your team.
                  </Text>
                  <View style={styles.slotPill}>
                    <Text style={styles.slotPillText}>{tl('Dec 4, 13:00')}</Text>
                    <Text style={styles.freeBadge}>{tl('Free')}</Text>
                  </View>
                </View>

                {/* ACTION BUTTONS */}
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.acceptBtn,
                      selectedQuote.status === 'accepted' && styles.acceptBtnDisabled,
                    ]}
                    onPress={handleAcceptAndSchedule}
                    disabled={selectedQuote.status === 'accepted'}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.acceptBtnText}>
                      {selectedQuote.status === 'accepted' ? '✓ Accepted' : 'Accept and schedule'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => setDeclineModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.declineBtnText}>{tl('Decline')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>

          {/* PDF FOOTNOTE */}
          <View style={styles.footnoteBox}>
            <Text style={styles.footnoteText}>
              Accepting creates the event, requests the deposit, and moves the request to Booked. Declining asks for an optional reason that is shared with the provider.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* DECLINE REASON MODAL */}
      <Modal
        visible={declineModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeclineModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Decline Quote')}</Text>
            <Text style={styles.modalSubtitle}>
              Please select a reason to share with {selectedQuote.providerName}.
            </Text>

            <View style={styles.reasonsList}>
              {['Budget scale', 'Found alternative partner', 'Time does not align', 'Scope requirements changed'].map(
                (r) => (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.reasonOption,
                      declineReason === r && styles.reasonOptionActive,
                    ]}
                    onPress={() => setDeclineReason(r)}
                  >
                    <Text
                      style={[
                        styles.reasonOptionText,
                        declineReason === r && styles.reasonOptionTextActive,
                      ]}
                    >
                      {declineReason === r ? '● ' : '○ '} {r}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            <TextInput
              style={styles.declineInput}
              placeholder={tl('Optional message to provider...')}
              value={declineNote}
              onChangeText={setDeclineNote}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeclineModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmDeclineBtn}
                onPress={handleConfirmDecline}
              >
                <Text style={styles.modalConfirmDeclineText}>{tl('Confirm Decline')}</Text>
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
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  scrollMobile: {
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  containerMaxWidth: {
    width: '100%',
    maxWidth: 1040,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 12,
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  subTabsGroup: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
  },
  subTabBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  subTabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  subTabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
  },
  subTabTextActive: {
    color: '#0284C7',
    fontWeight: '700',
  },
  headerBox: {
    marginBottom: 20,
  },
  requestTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  requestMeta: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  acceptedSuccessCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    gap: 6,
  },
  acceptedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#166534',
  },
  acceptedSubtitle: {
    fontSize: 14,
    color: '#15803D',
    fontWeight: '600',
  },
  acceptedDepositNotice: {
    fontSize: 13,
    color: '#166534',
  },
  viewEventBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#059669',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginTop: 6,
  },
  viewEventBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  mainSplitGrid: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'flex-start',
  },
  mainSplitStacked: {
    flexDirection: 'column',
  },
  leftColumn: {
    flex: 1.2,
    gap: 16,
    width: '100%',
  },
  rightColumn: {
    flex: 1,
    gap: 16,
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    gap: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  selectedPill: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  selectedPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  quotesList: {
    gap: 12,
  },
  quoteCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 16,
    gap: 6,
  },
  quoteCardSelected: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  quoteCardAccepted: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  quoteCardDeclined: {
    opacity: 0.6,
    backgroundColor: '#F8FAFC',
  },
  quoteHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  providerNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  providerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  quoteBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  badgeSaved: {
    backgroundColor: '#EFF6FF',
  },
  badgeTimeDiff: {
    backgroundColor: '#FEF3C7',
  },
  badgeDefault: {
    backgroundColor: '#F1F5F9',
  },
  quoteBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextSaved: {
    color: '#1D4ED8',
  },
  badgeTextTimeDiff: {
    color: '#92400E',
  },
  badgeTextDefault: {
    color: '#475569',
  },
  quotePrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  quoteSubtext: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  tableCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 8,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableKey: {
    fontSize: 13,
    color: '#64748B',
  },
  tableVal: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  tableValBold: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '700',
  },
  tableTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    marginTop: 4,
  },
  tableTotalKey: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  tableTotalVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0284C7',
  },
  tableValDeposit: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
  },
  calendarNotifyHint: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
  },
  calendarCheckCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    padding: 12,
    gap: 6,
  },
  calendarCheckTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
    textTransform: 'uppercase',
  },
  calendarCheckBody: {
    fontSize: 13,
    color: '#15803D',
    fontWeight: '600',
  },
  slotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  slotPillText: {
    fontSize: 12,
    color: '#166534',
  },
  freeBadge: {
    backgroundColor: '#DCFCE7',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  acceptBtn: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  declineBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  declineBtnText: {
    color: '#DC2626',
    fontWeight: '600',
    fontSize: 13,
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 12,
    marginTop: 20,
  },
  footnoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    width: '100%',
    maxWidth: 420,
    gap: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  reasonsList: {
    gap: 8,
  },
  reasonOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  reasonOptionActive: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  reasonOptionText: {
    fontSize: 13,
    color: '#334155',
  },
  reasonOptionTextActive: {
    color: '#DC2626',
    fontWeight: '600',
  },
  declineInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    padding: 8,
    fontSize: 13,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modalConfirmDeclineBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#DC2626',
  },
  modalConfirmDeclineText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
