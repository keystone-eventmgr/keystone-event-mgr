/**
 * Screen P13: Provider View of a Request with Quote Form
 * Wireframe reference: Screen P13 (Page 15 of Brightbook wireframes)
 * "AV setup for client briefing - Reply within 48 hours - Posted by Harbor Legal"
 * Real-time 18% GST calculation, calendar free/busy check, and ₹4,00,000 admin approval limit
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import { formatINR } from '@/lib/admin';
import {
  SEED_PROVIDER_REQUEST,
  INITIAL_QUOTE_FORM,
  calculateQuoteFinancials,
  checkCalendarAvailability,
  validateQuoteForm,
  QuoteFormData,
  ADMIN_APPROVAL_LIMIT,
} from '@/lib/provider-quote';

export default function ProviderQuoteScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const request = SEED_PROVIDER_REQUEST;

  const [form, setForm] = useState<QuoteFormData>(INITIAL_QUOTE_FORM);
  const [newItemText, setNewItemText] = useState('');
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submittedStatus, setSubmittedStatus] = useState<string | null>(null);

  // Decline Modal
  const [declineModalVisible, setDeclineModalVisible] = useState(false);
  const [selectedDeclineReason, setSelectedDeclineReason] = useState<string>('Fully booked');
  const [declineNote, setDeclineNote] = useState('');

  const calendarCheck = checkCalendarAvailability(
    request.date,
    request.startTime,
    request.endTime,
    [
      { date: '2026-12-04', startTime: '09:00', endTime: '12:00', status: 'confirmed' },
      { date: '2026-12-04', startTime: '18:00', endTime: '21:00', status: 'confirmed' },
    ]
  );

  const financials = calculateQuoteFinancials(form.basePrice, ADMIN_APPROVAL_LIMIT);

  const handlePriceChange = (val: string) => {
    const rawNum = parseInt(val.replace(/\D/g, ''), 10) || 0;
    setForm((prev) => ({ ...prev, basePrice: rawNum }));
    setSubmittedStatus(null);
  };

  const addItem = () => {
    if (!newItemText.trim()) return;
    setForm((prev) => ({
      ...prev,
      includedItems: [...prev.includedItems, newItemText.trim()],
    }));
    setNewItemText('');
    setIsAddingItem(false);
  };

  const removeItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      includedItems: prev.includedItems.filter((_, i) => i !== index),
    }));
  };

  const handleSendQuote = () => {
    const validation = validateQuoteForm(form);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }
    setFormErrors({});
    if (financials.requiresAdminApproval) {
      setSubmittedStatus('submitted_for_approval');
    } else {
      setSubmittedStatus('quote_sent');
    }
  };

  const handleSaveDraft = () => {
    setSubmittedStatus('draft_saved');
  };

  const handleConfirmDecline = () => {
    setDeclineModalVisible(false);
    setSubmittedStatus('request_declined');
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

            <View style={styles.urgentBadge}>
              <Text style={styles.urgentBadgeText}>⏳ {request.replyDeadline}</Text>
            </View>
          </View>

          {/* SCREEN HEADER */}
          <View style={styles.headerBox}>
            <Text style={styles.requestTitle}>{request.title}</Text>
            <Text style={styles.requestMeta}>
              Posted by {request.requesterName} {request.isVerifiedRequester && '✓'} · closes {request.closesDate}
            </Text>
          </View>

          {/* STATUS CONFIRMATION BANNER */}
          {submittedStatus && (
            <View
              style={[
                styles.statusBanner,
                submittedStatus === 'quote_sent' && styles.statusBannerSuccess,
                submittedStatus === 'submitted_for_approval' && styles.statusBannerWarning,
                submittedStatus === 'draft_saved' && styles.statusBannerInfo,
                submittedStatus === 'request_declined' && styles.statusBannerDanger,
              ]}
            >
              <Text
                style={[
                  styles.statusBannerText,
                  submittedStatus === 'quote_sent' && styles.statusTextSuccess,
                  submittedStatus === 'submitted_for_approval' && styles.statusTextWarning,
                  submittedStatus === 'draft_saved' && styles.statusTextInfo,
                  submittedStatus === 'request_declined' && styles.statusTextDanger,
                ]}
              >
                {submittedStatus === 'quote_sent' && '✓ Quote sent directly to Harbor Legal! Total: ' + formatINR(financials.totalPrice)}
                {submittedStatus === 'submitted_for_approval' && '⚠️ Quote total (' + formatINR(financials.totalPrice) + ') exceeds ₹4,00,000. Submitted for admin approval.'}
                {submittedStatus === 'draft_saved' && '✓ Quote draft saved successfully.'}
                {submittedStatus === 'request_declined' && 'Request declined. Requester notified.'}
              </Text>
            </View>
          )}

          {/* 2-COLUMN SPLIT VIEW (Web/Tablet) OR STACKED (Mobile) */}
          <View style={[styles.splitGrid, (isMobile || isTablet) && styles.splitGridStacked]}>
            {/* LEFT COLUMN: REQUEST DETAILS */}
            <View style={styles.leftColumn}>
              <View style={styles.card}>
                <Text style={styles.cardSectionTitle}>{tl('Request details')}</Text>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Requester')}</Text>
                  <View style={styles.requesterValRow}>
                    <Text style={styles.detailValueBold}>{request.requesterName}</Text>
                    {request.isVerifiedRequester && (
                      <View style={styles.verifiedBadge}>
                        <Text style={styles.verifiedBadgeText}>{tl('Verified')}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Date and time')}</Text>
                  <Text style={styles.detailValue}>{request.dateTime}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Location')}</Text>
                  <Text style={styles.detailValue}>📍 {request.location}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Guests')}</Text>
                  <Text style={styles.detailValue}>{request.guestsCount}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Budget')}</Text>
                  <Text style={styles.detailValueBold}>
                    {formatINR(request.budgetMin)} – {formatINR(request.budgetMax)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Notes')}</Text>
                  <Text style={styles.detailValue}>{request.notes}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{tl('Files')}</Text>
                  <View style={styles.filesWrap}>
                    {request.files.map((file) => (
                      <TouchableOpacity key={file.name} style={styles.fileChip}>
                        <Text style={styles.fileIcon}>📄</Text>
                        <Text style={styles.fileName}>{file.name}</Text>
                        <Text style={styles.fileSize}>({file.size})</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              {/* CALENDAR CHECK BOX */}
              <View style={styles.calendarCheckCard}>
                <Text style={styles.calendarCheckTitle}>{tl('Calendar check')}</Text>
                <Text style={styles.calendarSlotText}>{request.dateTime}</Text>
                {calendarCheck.isFree ? (
                  <View style={styles.freeIndicator}>
                    <Text style={styles.freeIndicatorText}>✓ Your team is free</Text>
                  </View>
                ) : (
                  <View style={styles.clashIndicator}>
                    <Text style={styles.clashIndicatorText}>⚠️ {calendarCheck.conflictMessage}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* RIGHT COLUMN: YOUR QUOTE */}
            <View style={styles.rightColumn}>
              <View style={styles.card}>
                <Text style={styles.cardSectionTitle}>{tl('Your quote')}</Text>

                {/* Price (before GST) */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>{tl('Price (before GST)')}</Text>
                  <View style={styles.priceInputRow}>
                    <Text style={styles.currencyPrefix}>₹</Text>
                    <TextInput
                      style={[styles.priceInput, formErrors.basePrice && styles.inputError]}
                      value={form.basePrice ? form.basePrice.toLocaleString('en-IN') : ''}
                      onChangeText={handlePriceChange}
                      placeholder="1,52,000"
                      keyboardType="numeric"
                    />
                  </View>
                  {formErrors.basePrice && (
                    <Text style={styles.errorText}>{formErrors.basePrice}</Text>
                  )}
                </View>

                {/* What is included */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>{tl('What is included')}</Text>
                  <View style={styles.inclusionsWrap}>
                    {form.includedItems.map((item, idx) => (
                      <View key={idx} style={styles.inclusionBadge}>
                        <Text style={styles.inclusionText}>{item}</Text>
                        <TouchableOpacity onPress={() => removeItem(idx)}>
                          <Text style={styles.inclusionRemove}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}

                    {isAddingItem ? (
                      <View style={styles.addingItemRow}>
                        <TextInput
                          style={styles.addingItemInput}
                          value={newItemText}
                          onChangeText={setNewItemText}
                          placeholder={tl('Item name...')}
                          autoFocus
                          onSubmitEditing={addItem}
                        />
                        <TouchableOpacity style={styles.addingItemAddBtn} onPress={addItem}>
                          <Text style={styles.addingItemAddText}>{tl('Add')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setIsAddingItem(false)}>
                          <Text style={styles.addingItemCancel}>{tl('Cancel')}</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.addInclusionBtn}
                        onPress={() => setIsAddingItem(true)}
                      >
                        <Text style={styles.addInclusionText}>+ Add item</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {formErrors.includedItems && (
                    <Text style={styles.errorText}>{formErrors.includedItems}</Text>
                  )}
                </View>

                {/* Proposed time & Validity row */}
                <View style={styles.formTwoCols}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.formLabel}>{tl('Proposed time')}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.proposedTime}
                      onChangeText={(val) => setForm((p) => ({ ...p, proposedTime: val }))}
                    />
                  </View>

                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.formLabel}>{tl('Quote valid for')}</Text>
                    <View style={styles.validityChipsRow}>
                      {[3, 7, 14, 30].map((d) => (
                        <TouchableOpacity
                          key={d}
                          style={[
                            styles.validityChip,
                            form.validityDays === d && styles.validityChipActive,
                          ]}
                          onPress={() => setForm((p) => ({ ...p, validityDays: d }))}
                        >
                          <Text
                            style={[
                              styles.validityChipText,
                              form.validityDays === d && styles.validityChipTextActive,
                            ]}
                          >
                            {d} days
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                {/* Message to requester */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>{tl('Message to requester')}</Text>
                  <TextInput
                    style={styles.textArea}
                    value={form.message}
                    onChangeText={(val) => setForm((p) => ({ ...p, message: val }))}
                    placeholder={tl('Provide logistics notes, team details, or custom terms...')}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                {/* Financial calculations breakdown */}
                <View style={styles.financialCard}>
                  <View style={styles.financialRow}>
                    <Text style={styles.financialLabel}>{tl('Price before GST')}</Text>
                    <Text style={styles.financialVal}>{formatINR(financials.basePrice)}</Text>
                  </View>
                  <View style={styles.financialRow}>
                    <Text style={styles.financialLabel}>{tl('GST 18%')}</Text>
                    <Text style={styles.financialVal}>{formatINR(financials.gstAmount)}</Text>
                  </View>
                  <View style={[styles.financialRow, styles.financialTotalRow]}>
                    <Text style={styles.financialTotalLabel}>{tl('Requester sees')}</Text>
                    <Text style={styles.financialTotalVal}>{formatINR(financials.totalPrice)}</Text>
                  </View>
                </View>

                {/* Approval Limit Policy Alert */}
                {financials.requiresAdminApproval ? (
                  <View style={styles.approvalWarningBox}>
                    <Text style={styles.approvalWarningTitle}>⚠️ Admin Approval Required</Text>
                    <Text style={styles.approvalWarningText}>
                      Quotes above your approval limit of ₹4,00,000 go to an admin first.
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.approvalPolicyHint}>
                    Quotes above your approval limit of ₹4,00,000 go to an admin first.
                  </Text>
                )}

                {/* ACTION BUTTONS */}
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.primarySendBtn,
                      financials.requiresAdminApproval && styles.approvalSendBtn,
                    ]}
                    onPress={handleSendQuote}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.primarySendBtnText}>
                      {financials.requiresAdminApproval ? 'Submit for admin approval' : 'Send quote'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.saveDraftBtn}
                    onPress={handleSaveDraft}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.saveDraftBtnText}>{tl('Save draft')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => setDeclineModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.declineBtnText}>{tl('Decline request')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>

          {/* PDF FOOTNOTE */}
          <View style={styles.footnoteBox}>
            <Text style={styles.footnoteText}>
              This is the missing half of the booking flow: the provider sees everything the requester posted, checks their own calendar, and replies from the same screen.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* DECLINE REASONS MODAL */}
      <Modal
        visible={declineModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeclineModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Decline Request')}</Text>
            <Text style={styles.modalSubtitle}>
              Please select a reason so we can help Harbor Legal find alternative providers.
            </Text>

            <View style={styles.declineReasonsList}>
              {[
                'Fully booked / Schedule clash',
                'Outside service area',
                'Budget does not match scale',
                'Equipment / capability unavailable',
                'Insufficient lead time',
              ].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={[
                    styles.reasonOption,
                    selectedDeclineReason === reason && styles.reasonOptionActive,
                  ]}
                  onPress={() => setSelectedDeclineReason(reason)}
                >
                  <Text
                    style={[
                      styles.reasonOptionText,
                      selectedDeclineReason === reason && styles.reasonOptionTextActive,
                    ]}
                  >
                    {selectedDeclineReason === reason ? '● ' : '○ '}
                    {reason}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.declineTextArea}
              placeholder={tl('Optional message to client...')}
              value={declineNote}
              onChangeText={setDeclineNote}
              multiline
              numberOfLines={2}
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
  urgentBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  urgentBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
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
  statusBanner: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  statusBannerSuccess: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  statusBannerWarning: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  statusBannerInfo: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  statusBannerDanger: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  statusBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusTextSuccess: {
    color: '#065F46',
  },
  statusTextWarning: {
    color: '#92400E',
  },
  statusTextInfo: {
    color: '#0369A1',
  },
  statusTextDanger: {
    color: '#991B1B',
  },
  splitGrid: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'flex-start',
  },
  splitGridStacked: {
    flexDirection: 'column',
  },
  leftColumn: {
    flex: 1,
    gap: 16,
    width: '100%',
  },
  rightColumn: {
    flex: 1.2,
    gap: 16,
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    gap: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  detailRow: {
    gap: 4,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  requesterValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailValueBold: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailValue: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  verifiedBadge: {
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  verifiedBadgeText: {
    color: '#166534',
    fontSize: 11,
    fontWeight: '700',
  },
  filesWrap: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    gap: 6,
  },
  fileIcon: {
    fontSize: 14,
  },
  fileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  fileSize: {
    fontSize: 12,
    color: '#64748B',
  },
  calendarCheckCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 6,
  },
  calendarCheckTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  calendarSlotText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  freeIndicator: {
    backgroundColor: '#ECFDF5',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  freeIndicatorText: {
    color: '#047857',
    fontWeight: '700',
    fontSize: 13,
  },
  clashIndicator: {
    backgroundColor: '#FEF2F2',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  clashIndicatorText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 13,
  },
  formGroup: {
    gap: 6,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  currencyPrefix: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748B',
    marginRight: 6,
  },
  priceInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
  },
  inclusionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inclusionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  inclusionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155',
  },
  inclusionRemove: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '700',
  },
  addInclusionBtn: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#0284C7',
    borderStyle: 'dashed',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  addInclusionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0284C7',
  },
  addingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addingItemInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    fontSize: 13,
    minWidth: 120,
  },
  addingItemAddBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  addingItemAddText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  addingItemCancel: {
    fontSize: 12,
    color: '#64748B',
  },
  formTwoCols: {
    flexDirection: 'row',
    gap: 12,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#0F172A',
  },
  validityChipsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  validityChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  validityChipActive: {
    backgroundColor: '#0284C7',
  },
  validityChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  validityChipTextActive: {
    color: '#FFFFFF',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 70,
  },
  financialCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  financialLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  financialVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  financialTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    marginTop: 4,
  },
  financialTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  financialTotalVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0284C7',
  },
  approvalWarningBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  approvalWarningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B45309',
  },
  approvalWarningText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 16,
  },
  approvalPolicyHint: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  primarySendBtn: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  approvalSendBtn: {
    backgroundColor: '#D97706',
  },
  primarySendBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  saveDraftBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  saveDraftBtnText: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 13,
  },
  declineBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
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
    padding: 14,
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
    maxWidth: 440,
    gap: 16,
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
  declineReasonsList: {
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
  declineTextArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    minHeight: 60,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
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
