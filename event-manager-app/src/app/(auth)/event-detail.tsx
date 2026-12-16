/**
 * Screen P5: Event Detail Screen
 * Wireframe reference: Screen P5 (Page 7 of Brightbook wireframes)
 * "Client briefing AV setup · Confirmed · Dec 4, 2026 · 13:00 – 17:00 · Indiranagar, Bengaluru"
 * 
 * Features:
 * - Header with status pill, Reschedule, and Cancel CTAs
 * - Overview: Requester, Provider, Scope, Price (₹1,52,000)
 * - Status timeline with Mark Complete CTA (advances to Final Invoice and Review)
 * - Attendees and assignments (Rahul M., Anita D., Ravi N.)
 * - Payment breakdown (50% Deposit paid, Balance due after event)
 * - Conversation preview with "Open thread" CTA
 * - Files download list with "+ Add file" action
 * - Reschedule modal (proposes time change to counterparty)
 * - Cancellation modal with 14-day deposit forfeiture guardrail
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
  Linking,
  Alert,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  SEED_EVENT_DETAIL,
  EventDetailData,
  markEventComplete,
  proposeReschedule,
  cancelEvent,
  addEventFile,
  updateAttendeeStatus,
  formatINR,
  generateEventGoogleMapsUrl,
  generateEventPhoneUrl,
  getEventReadAloudSummary,
} from '@/lib/event-detail';
import { CancelEventModal } from '@/components/CancelEventModal';

export default function EventDetailScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const [eventData, setEventData] = useState<EventDetailData>(SEED_EVENT_DETAIL);

  // Reschedule Modal State
  const [rescheduleModalVisible, setRescheduleModalVisible] = useState(false);
  const [proposedDate, setProposedDate] = useState('Dec 5, 2026');
  const [proposedTime, setProposedTime] = useState('14:00 – 18:00');
  const [rescheduleNote, setRescheduleNote] = useState('Adjusting for client arrival schedule');

  // Cancel Modal State
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason] = useState('Client requested cancellation');

  // Add File Modal State
  const [addFileModalVisible, setAddFileModalVisible] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  // Toast / Status Message
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleMarkComplete = () => {
    const updated = markEventComplete(eventData);
    setEventData(updated);
    showNotification('Event marked complete! Final invoice generated for Harbor Legal.');
  };

  const handleConfirmReschedule = () => {
    const updated = proposeReschedule(
      eventData,
      proposedDate,
      proposedTime,
      rescheduleNote
    );
    setEventData(updated);
    setRescheduleModalVisible(false);
    showNotification(
      `Reschedule proposed to ${eventData.overview.requester}: ${proposedDate} (${proposedTime}). Awaiting confirmation.`
    );
  };

  const handleConfirmCancel = (reason?: string) => {
    const finalReason = reason || cancelReason;
    const updated = cancelEvent(eventData, finalReason);
    setEventData(updated);
    setCancelModalVisible(false);
    showNotification(
      'Event cancelled. 50% deposit (₹76,000) retained under cancellation terms.'
    );
  };

  const handleAddFile = () => {
    if (!newFileName.trim()) return;
    const updated = addEventFile(eventData, newFileName.trim(), '1.5 MB');
    setEventData(updated);
    setNewFileName('');
    setAddFileModalVisible(false);
    showNotification(`File "${newFileName.trim()}" added to attachments.`);
  };

  const handleToggleAttendee = (attendeeId: string) => {
    const current = eventData.attendees.find((a) => a.id === attendeeId);
    if (!current) return;
    const nextStatus = current.status === 'Accepted' ? 'Awaiting' : 'Accepted';
    const updated = updateAttendeeStatus(eventData, attendeeId, nextStatus);
    setEventData(updated);
  };

  const getStatusBadgeStyle = (status: EventDetailData['status']) => {
    switch (status) {
      case 'Confirmed':
        return styles.badgeConfirmed;
      case 'Completed':
        return styles.badgeCompleted;
      case 'Reschedule Proposed':
        return styles.badgeReschedule;
      case 'Cancelled':
        return styles.badgeCancelled;
      default:
        return styles.badgeConfirmed;
    }
  };

  const handleOpenGoogleMaps = async () => {
    const url = generateEventGoogleMapsUrl(eventData.location, eventData.title);
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Venue Location',
        `Location: ${eventData.location}\nDate: ${eventData.dateStr}\nTime: ${eventData.timeWindow}`
      );
    }
  };

  const handleCallClient = async () => {
    const url = generateEventPhoneUrl('+919845012345');
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Contact Client', `Client: ${eventData.overview.requester}\nPhone: +91 98450 12345`);
    }
  };

  const handleReadAloud = () => {
    const summary = getEventReadAloudSummary(eventData);
    Alert.alert('🔊 Event Summary', summary);
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* FROZEN / PINNED ACCESSIBLE TOP HEADER */}
      <View style={styles.frozenHeaderBar}>
        <View style={styles.frozenHeaderInner}>
          <TouchableOpacity
            style={styles.frozenBackBtn}
            onPress={() => router.back()}
            accessibilityLabel={tl('Return to Calendar')}
          >
            <Text style={styles.frozenBackIcon}>‹</Text>
            <Text style={styles.frozenBackText}>{tl('Calendar')}</Text>
          </TouchableOpacity>

          <View style={styles.frozenHeaderTitleBlock}>
            <Text style={styles.frozenHeaderTitle} numberOfLines={1}>
              {eventData.title}
            </Text>
            <Text style={styles.frozenHeaderSub} numberOfLines={1}>
              📍 {eventData.location} · {eventData.dateStr}
            </Text>
          </View>

          <View style={styles.frozenActionsRow}>
            <TouchableOpacity
              style={[
                styles.frozenActionBtnMap,
                (isMobile || isTablet) && styles.frozenActionBtnIconOnly,
              ]}
              onPress={handleOpenGoogleMaps}
              accessibilityLabel={tl('Open in Google Maps')}
            >
              <Text style={(isMobile || isTablet) ? styles.frozenActionIconOnly : styles.frozenActionIcon}>🗺️</Text>
              {!isMobile && !isTablet && <Text style={styles.frozenActionTextMap}>{tl('Map')}</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.frozenActionBtnCall,
                (isMobile || isTablet) && styles.frozenActionBtnIconOnly,
              ]}
              onPress={handleCallClient}
              accessibilityLabel={tl('Call client')}
            >
              <Text style={(isMobile || isTablet) ? styles.frozenActionIconOnly : styles.frozenActionIcon}>📞</Text>
              {!isMobile && !isTablet && <Text style={styles.frozenActionTextCall}>{tl('Call')}</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.frozenActionBtnSpeak,
                (isMobile || isTablet) && styles.frozenActionBtnIconOnly,
              ]}
              onPress={handleReadAloud}
              accessibilityLabel={tl('Read aloud')}
            >
              <Text style={(isMobile || isTablet) ? styles.frozenActionIconOnly : styles.frozenActionIcon}>🔊</Text>
              {!isMobile && !isTablet && <Text style={styles.frozenActionTextSpeak}>{tl('Speak')}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollMobile,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.containerMaxWidth}>
          {/* ACCESSIBLE DESTINATION & 1-TAP NAVIGATION CARD (FOR UNEDUCATED / FIELD USERS) */}
          <View style={styles.accessibleVenueCard}>
            <View style={styles.accessibleVenueHeader}>
              <View style={styles.accessibleVenueIconCircle}>
                <Text style={styles.accessibleVenueIcon}>📍</Text>
              </View>
              <View style={styles.accessibleVenueInfo}>
                <Text style={styles.accessibleVenueTitle}>{tl('Event Destination')}</Text>
                <Text style={styles.accessibleVenueAddress}>{eventData.location}</Text>
                <Text style={styles.accessibleVenueTime}>
                  🕒 {eventData.dateStr} · {eventData.timeWindow} · Client: {eventData.overview.requester}
                </Text>
              </View>
            </View>

            <View style={styles.accessibleVenueActionRow}>
              <TouchableOpacity
                style={styles.venueNavigatePrimaryBtn}
                onPress={handleOpenGoogleMaps}
                accessibilityLabel={tl('Open Google Maps GPS navigation')}
              >
                <Text style={styles.venueNavigatePrimaryIcon}>🗺️</Text>
                <View style={styles.venueNavigateTextWrapper}>
                  <Text style={styles.venueNavigatePrimaryTitle}>{tl('Open in Google Maps')}</Text>
                  <Text style={styles.venueNavigatePrimarySub}>{tl('Tap to start GPS turn-by-turn navigation')}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.venueCallBtn}
                onPress={handleCallClient}
                accessibilityLabel={tl('Call client coordinator')}
              >
                <Text style={styles.venueActionIcon}>📞</Text>
                <Text style={styles.venueCallBtnText}>{tl('Call Client')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.venueSpeakBtn}
                onPress={handleReadAloud}
                accessibilityLabel={tl('Read event aloud')}
              >
                <Text style={styles.venueActionIcon}>🔊</Text>
                <Text style={styles.venueSpeakBtnText}>{tl('Read Aloud')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ACTION NOTIFICATION BANNER */}
          {actionNotice && (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeBannerText}>✓ {actionNotice}</Text>
            </View>
          )}

          {/* RESCHEDULE PROPOSAL BANNER IF ACTIVE */}
          {eventData.status === 'Reschedule Proposed' && eventData.rescheduleProposal && (
            <View style={styles.rescheduleAlertBanner}>
              <Text style={styles.rescheduleAlertTitle}>
                ⏳ Reschedule Proposed (Pending Response)
              </Text>
              <Text style={styles.rescheduleAlertText}>
                Proposed new date: {eventData.rescheduleProposal.proposedDate} · {eventData.rescheduleProposal.proposedTime}
                {eventData.rescheduleProposal.note ? ` ("${eventData.rescheduleProposal.note}")` : ''}
              </Text>
              <Text style={styles.rescheduleAlertSub}>
                Per Brightbook policy: Reschedule proposes a new time to the other party instead of changing it unilaterally.
              </Text>
            </View>
          )}

          {/* CANCELLATION BANNER IF CANCELLED */}
          {eventData.status === 'Cancelled' && eventData.cancellationNotice && (
            <View style={styles.cancelledAlertBanner}>
              <Text style={styles.cancelledAlertTitle}>⚠️ Booking Cancelled</Text>
              <Text style={styles.cancelledAlertText}>
                Reason: {eventData.cancellationNotice.reason}
              </Text>
              <Text style={styles.cancelledAlertSub}>
                {eventData.cancellationNotice.depositPolicyNote}
              </Text>
            </View>
          )}

          {/* SCREEN P5 HERO HEADER */}
          <View style={[styles.heroHeader, isMobile && styles.heroHeaderMobile]}>
            <View style={styles.heroLeft}>
              <View style={styles.titleRow}>
                <Text style={styles.heroTitle}>{eventData.title}</Text>
                <View style={[styles.statusBadge, getStatusBadgeStyle(eventData.status)]}>
                  <Text style={styles.statusBadgeText}>{eventData.status}</Text>
                </View>
              </View>
              <Text style={styles.heroMetaText}>
                {eventData.dateStr} · {eventData.timeWindow} · {eventData.location}
              </Text>
            </View>

            {/* HEADER ACTIONS: RESCHEDULE & CANCEL */}
            {eventData.status !== 'Cancelled' && (
              <View style={styles.heroActionsRow}>
                <TouchableOpacity
                  style={styles.rescheduleBtn}
                  onPress={() => setRescheduleModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.rescheduleBtnText}>{tl('Reschedule')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setCancelModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelBtnText}>{tl('Cancel')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* MAIN DUAL-COLUMN CONTENT GRID */}
          <View
            style={[
              styles.mainGrid,
              (isMobile || isTablet) && styles.mainGridStacked,
            ]}
          >
            {/* LEFT / PRIMARY COLUMN */}
            <View style={styles.leftColumn}>
              {/* 1. OVERVIEW CARD */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{tl('Overview')}</Text>

                <View style={styles.overviewRows}>
                  <View style={styles.overviewRow}>
                    <Text style={styles.overviewLabel}>{tl('Requester')}</Text>
                    <View style={styles.overviewValueGroup}>
                      <Text style={styles.overviewValueBold}>
                        {eventData.overview.requester}
                      </Text>
                      <TouchableOpacity
                        style={styles.inlineActionLink}
                        onPress={() => router.push('/(auth)/messages' as any)}
                      >
                        <Text style={styles.inlineActionLinkText}>{tl('Message')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.overviewRow}>
                    <Text style={styles.overviewLabel}>{tl('Provider')}</Text>
                    <View style={styles.overviewValueGroup}>
                      <Text style={styles.overviewValueBold}>
                        {eventData.overview.provider}
                      </Text>
                      <View style={styles.savedPartnerTag}>
                        <Text style={styles.savedPartnerTagText}>{tl('Saved partner')}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.overviewRow}>
                    <Text style={styles.overviewLabel}>{tl('Scope')}</Text>
                    <Text style={styles.overviewValueText}>
                      {eventData.overview.scope}
                    </Text>
                  </View>

                  <View style={[styles.overviewRow, styles.noBorderBottom]}>
                    <Text style={styles.overviewLabel}>{tl('Price')}</Text>
                    <View>
                      <Text style={styles.priceHighlight}>
                        {formatINR(eventData.overview.price)}
                      </Text>
                      <Text style={styles.gstSubtext}>
                        + 18% GST ({formatINR(eventData.overview.price * eventData.overview.gstRate)}) = {formatINR(eventData.overview.price * 1.18)}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* 2. STATUS TIMELINE CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Status timeline')}</Text>
                  <Text style={styles.cardHeaderSub}>{tl('Booking lifecycle')}</Text>
                </View>

                <View style={styles.timelineList}>
                  {eventData.timeline.map((step, idx) => {
                    const isCompleted = step.status === 'completed';
                    const isActive = step.status === 'active';
                    const isLast = idx === eventData.timeline.length - 1;

                    return (
                      <View key={step.id} style={styles.timelineStepRow}>
                        <View style={styles.timelineMarkerCol}>
                          <View
                            style={[
                              styles.timelineCircle,
                              isCompleted && styles.timelineCircleCompleted,
                              isActive && styles.timelineCircleActive,
                            ]}
                          >
                            <Text style={styles.timelineCircleText}>
                              {isCompleted ? '✓' : isActive ? '●' : '○'}
                            </Text>
                          </View>
                          {!isLast && (
                            <View
                              style={[
                                styles.timelineConnector,
                                isCompleted && styles.timelineConnectorDone,
                              ]}
                            />
                          )}
                        </View>

                        <View style={styles.timelineContent}>
                          <Text
                            style={[
                              styles.timelineLabel,
                              isActive && styles.timelineLabelActive,
                              isCompleted && styles.timelineLabelDone,
                            ]}
                          >
                            {step.label}
                          </Text>
                          <Text style={styles.timelineDate}>{step.dateStr}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* MARK COMPLETE CTA */}
                {eventData.status === 'Confirmed' && (
                  <View style={styles.markCompleteContainer}>
                    <TouchableOpacity
                      style={styles.markCompleteBtn}
                      onPress={handleMarkComplete}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.markCompleteBtnText}>✓ Mark complete</Text>
                    </TouchableOpacity>
                    <Text style={styles.markCompleteSubtext}>
                      Final invoice and review
                    </Text>
                  </View>
                )}
              </View>

              {/* 3. CONVERSATION CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Conversation')}</Text>
                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/messages' as any)}
                  >
                    <Text style={styles.openThreadLink}>{tl('Open thread →')}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.conversationBox}>
                  <View style={styles.messageBubble}>
                    <Text style={styles.messageSender}>
                      {eventData.conversation.lastSender}
                    </Text>
                    <Text style={styles.messageText}>
                      &quot;{eventData.conversation.lastMessage}&quot;
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.openThreadBtn}
                    onPress={() => router.push('/(auth)/messages' as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.openThreadBtnText}>{tl('Open thread')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* RIGHT COLUMN */}
            <View style={styles.rightColumn}>
              {/* 4. ATTENDEES AND ASSIGNMENTS CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Attendees and assignments')}</Text>
                </View>

                <View style={styles.attendeesList}>
                  {eventData.attendees.map((attendee) => {
                    const isAccepted = attendee.status === 'Accepted';
                    return (
                      <View key={attendee.id} style={styles.attendeeRow}>
                        <View style={styles.attendeeInfo}>
                          <Text style={styles.attendeeName}>{attendee.name}</Text>
                          <Text style={styles.attendeeRole}>· {attendee.role}</Text>
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.attendeeStatusBadge,
                            isAccepted
                              ? styles.attendeeAccepted
                              : styles.attendeeAwaiting,
                          ]}
                          onPress={() => handleToggleAttendee(attendee.id)}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.attendeeStatusText,
                              isAccepted
                                ? styles.attendeeAcceptedText
                                : styles.attendeeAwaitingText,
                            ]}
                          >
                            {attendee.status}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* 5. PAYMENT BREAKDOWN CARD */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{tl('Payment')}</Text>

                <View style={styles.paymentRows}>
                  <View style={styles.paymentRow}>
                    <View>
                      <Text style={styles.paymentLabel}>{tl('Deposit (50%)')}</Text>
                      <Text style={styles.paymentSub}>{eventData.payment.depositNote}</Text>
                    </View>
                    <View style={styles.paidPill}>
                      <Text style={styles.paidPillText}>✓ Paid</Text>
                    </View>
                  </View>

                  <View style={[styles.paymentRow, styles.noBorderBottom]}>
                    <View>
                      <Text style={styles.paymentLabel}>{tl('Balance')}</Text>
                      <Text style={styles.paymentSub}>{eventData.payment.balanceNote}</Text>
                    </View>
                    <View style={styles.duePill}>
                      <Text style={styles.duePillText}>
                        {eventData.payment.balanceStatus === 'invoiced'
                          ? 'Invoiced'
                          : 'Due after event'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* 6. FILES ATTACHMENTS CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Files')}</Text>
                  <TouchableOpacity
                    style={styles.addFileTrigger}
                    onPress={() => setAddFileModalVisible(true)}
                  >
                    <Text style={styles.addFileTriggerText}>+ Add file</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.filesList}>
                  {eventData.files.map((file) => (
                    <View key={file.id} style={styles.fileItemRow}>
                      <View style={styles.fileIconCol}>
                        <Text style={styles.fileIcon}>📄</Text>
                        <View>
                          <Text style={styles.fileName}>{file.name}</Text>
                          <Text style={styles.fileSize}>{file.size}</Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.downloadBtn}
                        onPress={() => showNotification(`Downloading ${file.name}...`)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.downloadBtnText}>{tl('Download')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>

              {/* FOOTNOTE BOX (PDF PAGE 7) */}
              <View style={styles.footnoteBox}>
                <Text style={styles.footnoteText}>
                  Everything about one booking lives here: people, files, payment, and history. Reschedule proposes a new time to the other party instead of changing it unilaterally.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* RESCHEDULE PROPOSAL MODAL */}
      <Modal
        visible={rescheduleModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRescheduleModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Propose Reschedule')}</Text>
            <Text style={styles.modalSubtitle}>
              Propose an alternate date and time window to {eventData.overview.requester}.
              Your schedule will be updated once they confirm.
            </Text>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Proposed Date')}</Text>
              <TextInput
                style={styles.modalInput}
                value={proposedDate}
                onChangeText={setProposedDate}
                placeholder={tl('e.g. Dec 5, 2026')}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Proposed Time Window')}</Text>
              <TextInput
                style={styles.modalInput}
                value={proposedTime}
                onChangeText={setProposedTime}
                placeholder={tl('e.g. 14:00 – 18:00')}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Note to Counterparty')}</Text>
              <TextInput
                style={[styles.modalInput, styles.modalTextArea]}
                value={rescheduleNote}
                onChangeText={setRescheduleNote}
                placeholder={tl('Explain the proposed schedule change...')}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRescheduleModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{tl('Dismiss')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmReschedule}
              >
                <Text style={styles.modalConfirmBtnText}>{tl('Propose New Time')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CANCELLATION GUARDRAIL MODAL (Screen P16 Wireframe Component) */}
      <CancelEventModal
        visible={cancelModalVisible}
        event={{
          eventId: eventData.id,
          eventTitle: eventData.title,
          counterpartyName: eventData.overview.requester,
          dateStr: eventData.dateStr,
          timeWindow: eventData.timeWindow,
          depositAmount: eventData.payment.depositAmount,
          reason: cancelReason,
        }}
        onClose={() => setCancelModalVisible(false)}
        onConfirmCancel={(reason) => {
          handleConfirmCancel(reason);
        }}
      />

      {/* ADD FILE MODAL */}
      <Modal
        visible={addFileModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddFileModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Attach File')}</Text>
            <Text style={styles.modalSubtitle}>
              Add venue specifications, technical riders, or contracts to this booking.
            </Text>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Document Name')}</Text>
              <TextInput
                style={styles.modalInput}
                value={newFileName}
                onChangeText={setNewFileName}
                placeholder={tl('e.g. Stage-dimensions.pdf')}
                autoFocus
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAddFileModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleAddFile}
              >
                <Text style={styles.modalConfirmBtnText}>{tl('Add Document')}</Text>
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
  frozenHeaderBar: {
    backgroundColor: '#0B111D',
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    paddingHorizontal: 16,
    paddingVertical: 10,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 8,
  },
  frozenHeaderInner: {
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  frozenBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    minHeight: 40,
  },
  frozenBackIcon: {
    fontSize: 18,
    color: '#F5A623',
    fontWeight: '800',
    marginRight: 4,
  },
  frozenBackText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  frozenHeaderTitleBlock: {
    flex: 1,
    minWidth: 150,
  },
  frozenHeaderTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  frozenHeaderSub: {
    color: '#94A3B8',
    fontSize: 12,
  },
  frozenActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  frozenActionBtnMap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 40,
  },
  frozenActionBtnIconOnly: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frozenActionIconOnly: {
    fontSize: 18,
  },
  frozenActionBtnCall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 40,
  },
  frozenActionBtnSpeak: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 40,
  },
  frozenActionIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  frozenActionTextMap: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  frozenActionTextCall: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  frozenActionTextSpeak: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 12,
  },

  // ACCESSIBLE VENUE DESTINATION CARD
  accessibleVenueCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  accessibleVenueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  accessibleVenueIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0F172A',
    borderWidth: 2,
    borderColor: '#F5A623',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  accessibleVenueIcon: {
    fontSize: 24,
  },
  accessibleVenueInfo: {
    flex: 1,
  },
  accessibleVenueTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38BDF8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  accessibleVenueAddress: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  accessibleVenueTime: {
    fontSize: 12,
    color: '#94A3B8',
  },
  accessibleVenueActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  venueNavigatePrimaryBtn: {
    flex: 2,
    minWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  venueNavigatePrimaryIcon: {
    fontSize: 22,
    marginRight: 10,
  },
  venueNavigateTextWrapper: {
    flex: 1,
  },
  venueNavigatePrimaryTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  venueNavigatePrimarySub: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
  },
  venueCallBtn: {
    flex: 1,
    minWidth: 110,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  venueSpeakBtn: {
    flex: 1,
    minWidth: 110,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  venueActionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  venueCallBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  venueSpeakBtnText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 13,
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
  },

  // NAV / BREADCRUMB
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  backBtnText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  navPathRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navPathDim: {
    color: '#64748B',
    fontSize: 13,
  },
  navPathActive: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },

  // BANNERS
  noticeBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  noticeBannerText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '600',
  },
  rescheduleAlertBanner: {
    backgroundColor: 'rgba(245, 166, 35, 0.12)',
    borderColor: '#F5A623',
    borderWidth: 1,
    padding: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  rescheduleAlertTitle: {
    color: '#F5A623',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  rescheduleAlertText: {
    color: '#FEF3C7',
    fontSize: 13,
    marginBottom: 4,
  },
  rescheduleAlertSub: {
    color: '#CBD5E1',
    fontSize: 12,
    fontStyle: 'italic',
  },
  cancelledAlertBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#EF4444',
    borderWidth: 1,
    padding: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  cancelledAlertTitle: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  cancelledAlertText: {
    color: '#FEE2E2',
    fontSize: 13,
    marginBottom: 4,
  },
  cancelledAlertSub: {
    color: '#FCA5A5',
    fontSize: 12,
  },

  // HERO HEADER
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#1E293B',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
    gap: 16,
  },
  heroHeaderMobile: {
    flexDirection: 'column',
  },
  heroLeft: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeConfirmed: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10B981',
    borderWidth: 1,
  },
  badgeCompleted: {
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
    borderColor: '#0284C7',
    borderWidth: 1,
  },
  badgeReschedule: {
    backgroundColor: 'rgba(245, 166, 35, 0.2)',
    borderColor: '#F5A623',
    borderWidth: 1,
  },
  badgeCancelled: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderColor: '#EF4444',
    borderWidth: 1,
  },
  statusBadgeText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  heroMetaText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  heroActionsRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  rescheduleBtn: {
    backgroundColor: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#475569',
  },
  rescheduleBtnText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  cancelBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  cancelBtnText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
  },

  // MAIN GRID
  mainGrid: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
  },
  mainGridStacked: {
    flexDirection: 'column',
  },
  leftColumn: {
    flex: 3,
    gap: 20,
  },
  rightColumn: {
    flex: 2,
    gap: 20,
  },

  // CARD STYLES
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 12,
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#64748B',
  },

  // OVERVIEW CARD DETAILS
  overviewRows: {
    gap: 12,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  noBorderBottom: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  overviewLabel: {
    fontSize: 13,
    color: '#94A3B8',
    width: 90,
  },
  overviewValueGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    flexWrap: 'wrap',
  },
  overviewValueBold: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  inlineActionLink: {
    backgroundColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  inlineActionLinkText: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '600',
  },
  savedPartnerTag: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  savedPartnerTagText: {
    color: '#60A5FA',
    fontSize: 11,
    fontWeight: '600',
  },
  overviewValueText: {
    flex: 1,
    fontSize: 13,
    color: '#CBD5E1',
    textAlign: 'right',
  },
  priceHighlight: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    textAlign: 'right',
  },
  gstSubtext: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'right',
    marginTop: 2,
  },

  // TIMELINE
  timelineList: {
    paddingLeft: 4,
    marginVertical: 4,
  },
  timelineStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineMarkerCol: {
    alignItems: 'center',
    width: 28,
  },
  timelineCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#475569',
  },
  timelineCircleCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#059669',
  },
  timelineCircleActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0369A1',
  },
  timelineCircleText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  timelineConnector: {
    width: 2,
    height: 28,
    backgroundColor: '#334155',
    marginVertical: 2,
  },
  timelineConnectorDone: {
    backgroundColor: '#10B981',
  },
  timelineContent: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 16,
  },
  timelineLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  timelineLabelDone: {
    color: '#F8FAFC',
    fontWeight: '600',
  },
  timelineLabelActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  timelineDate: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  markCompleteContainer: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#334155',
    alignItems: 'flex-start',
  },
  markCompleteBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  markCompleteBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  markCompleteSubtext: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 6,
  },

  // CONVERSATION CARD
  conversationBox: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  messageBubble: {
    marginBottom: 12,
  },
  messageSender: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: '#F8FAFC',
    fontStyle: 'italic',
  },
  openThreadBtn: {
    backgroundColor: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  openThreadBtnText: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '600',
  },
  openThreadLink: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
  },

  // ATTENDEES
  attendeesList: {
    gap: 10,
  },
  attendeeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  attendeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  attendeeName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  attendeeRole: {
    fontSize: 12,
    color: '#94A3B8',
  },
  attendeeStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  attendeeAccepted: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  attendeeAwaiting: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  attendeeStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  attendeeAcceptedText: {
    color: '#34D399',
  },
  attendeeAwaitingText: {
    color: '#FBBF24',
  },

  // PAYMENT BREAKDOWN
  paymentRows: {
    gap: 12,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  paymentLabel: {
    fontSize: 13,
    color: '#F8FAFC',
    fontWeight: '600',
  },
  paymentSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  paidPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  paidPillText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
  },
  duePill: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  duePillText: {
    color: '#FBBF24',
    fontSize: 11,
    fontWeight: '700',
  },

  // FILES ATTACHMENTS
  addFileTrigger: {
    backgroundColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  addFileTriggerText: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '600',
  },
  filesList: {
    gap: 10,
  },
  fileItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  fileIconCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fileIcon: {
    fontSize: 18,
  },
  fileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  fileSize: {
    fontSize: 11,
    color: '#64748B',
  },
  downloadBtn: {
    backgroundColor: '#334155',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 4,
  },
  downloadBtnText: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
  },

  // FOOTNOTE
  footnoteBox: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#F5A623',
  },
  footnoteText: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 18,
    fontStyle: 'italic',
  },

  // MODAL STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  modalTitleWarning: {
    fontSize: 18,
    fontWeight: '700',
    color: '#EF4444',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginBottom: 16,
    lineHeight: 18,
  },
  policyWarningBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  policyWarningTitle: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  policyWarningText: {
    color: '#FCA5A5',
    fontSize: 12,
    lineHeight: 16,
  },
  modalField: {
    marginBottom: 14,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    padding: 10,
    color: '#F8FAFC',
    fontSize: 14,
  },
  modalTextArea: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  modalCancelBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  modalConfirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#0284C7',
  },
  modalConfirmBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  modalDangerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#DC2626',
  },
  modalDangerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
