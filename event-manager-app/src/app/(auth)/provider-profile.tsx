/**
 * Screen P14: Public Provider Profile Screen
 * Wireframe reference: Screen P14 (Page 16 of Brightbook wireframes)
 * "Signal AV Co. Verified - Audio and visual · Bengaluru and Mysuru"
 * 
 * Header:
 * - Avatar: S
 * - Title: Signal AV Co. [Verified]
 * - Subtitle: Audio and visual · Bengaluru and Mysuru
 * - CTAs: [Request quote] | [Save partner] | [Message]
 * 
 * 3 Trust / Metric Stat Cards:
 * 1. Rating (sample): 4.6 (from 82 bookings)
 * 2. Typical reply time: 3 hrs
 * 3. Repeat clients: 38%
 * 
 * Sections:
 * - About
 * - Availability Snapshot (Dec 2, Dec 3, Dec 4 [open], Dec 5, Dec 8)
 * - Services Offered (AV setup and technician, Live streaming package)
 * - Trust and verification (Business registration: Checked, GSTIN: Checked, Insurance: Not provided)
 * - Recent reviews (Orion Labs 5.0, Kestrel Group 4.5)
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
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  ProviderProfileData,
  getProviderProfile,
  toggleSavePartnerProfile,
  formatINR,
} from '@/lib/provider-profile';

export default function ProviderProfileScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const params = useLocalSearchParams<{ id?: string }>();
  const [profile, setProfile] = useState<ProviderProfileData>(() =>
    getProviderProfile(params.id)
  );

  // Quote Request Modal
  const [quoteModalVisible, setQuoteModalVisible] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    profile.services[0]?.id || ''
  );
  const [eventDate, setEventDate] = useState('Dec 4, 2026');
  const [quoteNotes, setQuoteNotes] = useState(
    'Need 2 wireless handheld mics, projector, and on-site sound technician.'
  );

  // Toast / Action Notice
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleToggleSave = () => {
    const updated = toggleSavePartnerProfile(profile);
    setProfile(updated);
    showNotification(
      updated.isSaved
        ? `Saved ${profile.name} to your trusted partners!`
        : `Removed ${profile.name} from saved partners.`
    );
  };

  const handleSendQuote = () => {
    setQuoteModalVisible(false);
    showNotification(`Quote request dispatched to ${profile.name} for ${eventDate}!`);
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* TOAST NOTICE */}
      {actionNotice && (
        <View style={styles.toastNotice}>
          <Text style={styles.toastNoticeText}>✓ {actionNotice}</Text>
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
          {/* TOP BREADCRUMB */}
          <View style={styles.topNavRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Text style={styles.backBtnText}>← Back to Discovery</Text>
            </TouchableOpacity>
            <View style={styles.navPathRow}>
              <Text style={styles.navPathDim}>{tl('Discover /')}</Text>
              <Text style={styles.navPathActive}>{profile.name}</Text>
            </View>
          </View>

          {/* SCREEN P14 HERO HEADER */}
          <View style={[styles.heroHeader, isMobile && styles.heroHeaderMobile]}>
            <View style={styles.headerLeftCol}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{profile.initial}</Text>
              </View>

              <View style={styles.headerInfoCol}>
                <View style={styles.nameRow}>
                  <Text style={styles.providerName}>{profile.name}</Text>
                  {profile.verified && (
                    <View style={styles.verifiedBadge}>
                      <Text style={styles.verifiedBadgeText}>{tl('Verified')}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.providerRegions}>{profile.regionsText}</Text>
              </View>
            </View>

            {/* HEADER ACTIONS: Request quote | Save partner | Message */}
            <View style={styles.headerActionsRow}>
              <TouchableOpacity
                style={styles.requestQuoteBtn}
                onPress={() => setQuoteModalVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.requestQuoteBtnText}>{tl('Request quote')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.savePartnerBtn,
                  profile.isSaved && styles.savePartnerBtnActive,
                ]}
                onPress={handleToggleSave}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.savePartnerBtnText,
                    profile.isSaved && styles.savePartnerBtnTextActive,
                  ]}
                >
                  {profile.isSaved ? '★ Saved' : '☆ Save partner'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.messageBtn}
                onPress={() => router.push('/(auth)/messages' as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.messageBtnText}>💬 Message</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 3 TRUST / METRIC STAT CARDS */}
          <View style={[styles.kpisRow, isMobile && styles.kpisRowMobile]}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>{tl('Rating (sample)')}</Text>
              <View style={styles.kpiValueRow}>
                <Text style={styles.kpiStar}>★</Text>
                <Text style={styles.kpiValue}>{profile.rating}</Text>
              </View>
              <Text style={styles.kpiSubtext}>
                from {profile.bookingsCount} bookings
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>{tl('Typical reply time')}</Text>
              <Text style={styles.kpiValue}>{profile.typicalReplyTime}</Text>
              <Text style={styles.kpiSubtext}>{tl('Sample data')}</Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>{tl('Repeat clients')}</Text>
              <Text style={styles.kpiValue}>{profile.repeatClientsPercentage}%</Text>
              <Text style={styles.kpiSubtext}>{tl('Sample data')}</Text>
            </View>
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
              {/* 1. ABOUT CARD */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{tl('About')}</Text>
                <Text style={styles.aboutBodyText}>{profile.aboutText}</Text>
              </View>

              {/* 2. SERVICES CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Services')}</Text>
                  <Text style={styles.cardHeaderSub}>{tl('Direct commercial catalog')}</Text>
                </View>

                <View style={styles.servicesList}>
                  {profile.services.map((srv) => (
                    <View key={srv.id} style={styles.serviceItem}>
                      <View style={styles.serviceInfo}>
                        <Text style={styles.serviceName}>{srv.name}</Text>
                        <Text style={styles.serviceDuration}>
                          {srv.durationText}
                        </Text>
                      </View>

                      <View style={styles.servicePriceCol}>
                        <Text style={styles.servicePriceText}>
                          From {formatINR(srv.startingPrice)}
                        </Text>
                        <TouchableOpacity
                          style={styles.serviceQuoteLink}
                          onPress={() => {
                            setSelectedServiceId(srv.id);
                            setQuoteModalVisible(true);
                          }}
                        >
                          <Text style={styles.serviceQuoteLinkText}>
                            Request quote →
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* 3. RECENT REVIEWS CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Recent reviews')}</Text>
                  <Text style={styles.cardHeaderSub}>{tl('Verified client feedback')}</Text>
                </View>

                <View style={styles.reviewsList}>
                  {profile.reviews.map((rev) => (
                    <View key={rev.id} style={styles.reviewItem}>
                      <View style={styles.reviewHeaderRow}>
                        <Text style={styles.reviewClientName}>
                          {rev.clientName}
                        </Text>
                        <View style={styles.reviewRatingBadge}>
                          <Text style={styles.reviewRatingStar}>★</Text>
                          <Text style={styles.reviewRatingNumber}>
                            {rev.rating.toFixed(1)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.reviewCommentText}>
                        &quot;{rev.comment}&quot;
                      </Text>
                      <Text style={styles.reviewDateText}>{rev.dateStr}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* RIGHT COLUMN */}
            <View style={styles.rightColumn}>
              {/* 4. AVAILABILITY SNAPSHOT CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Availability')}</Text>
                  <Text style={styles.cardHeaderSub}>{tl('Calendar check')}</Text>
                </View>

                <View style={styles.availabilityStrip}>
                  {profile.availability.map((pill) => (
                    <View
                      key={pill.dateStr}
                      style={[
                        styles.availPill,
                        pill.isOpen ? styles.availPillOpen : styles.availPillClosed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.availPillText,
                          pill.isOpen && styles.availPillTextOpen,
                        ]}
                      >
                        {pill.dateStr}
                      </Text>
                      <Text
                        style={[
                          styles.availPillSub,
                          pill.isOpen && styles.availPillSubOpen,
                        ]}
                      >
                        {pill.isOpen ? 'Open' : 'Booked'}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.availFootnote}>
                  Highlighted dates are open to book.
                </Text>
              </View>

              {/* 5. TRUST AND VERIFICATION CARD */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{tl('Trust and verification')}</Text>

                <View style={styles.trustSignalsList}>
                  <View style={styles.trustRow}>
                    <Text style={styles.trustLabel}>{tl('Business registration')}</Text>
                    <View style={styles.checkedBadge}>
                      <Text style={styles.checkedBadgeText}>✓ Checked</Text>
                    </View>
                  </View>

                  <View style={styles.trustRow}>
                    <Text style={styles.trustLabel}>{tl('GSTIN')}</Text>
                    <View style={styles.checkedBadge}>
                      <Text style={styles.checkedBadgeText}>✓ Checked</Text>
                    </View>
                  </View>

                  <View style={[styles.trustRow, styles.noBorderBottom]}>
                    <Text style={styles.trustLabel}>{tl('Insurance')}</Text>
                    <View style={styles.notProvidedBadge}>
                      <Text style={styles.notProvidedBadgeText}>
                        Not provided
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* FOOTNOTE BOX (PDF PAGE 16) */}
              <View style={styles.footnoteBox}>
                <Text style={styles.footnoteText}>
                  The profile is where Discovery cards lead. Trust signals (verification, reviews, response time) are surfaced because B2B buyers will check them before requesting a quote.
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* REQUEST QUOTE MODAL */}
      <Modal
        visible={quoteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setQuoteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Request Quote')}</Text>
            <Text style={styles.modalSubtitle}>
              Direct quote request to {profile.name} · {profile.regionsText}
            </Text>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Selected Service')}</Text>
              <View style={styles.modalServiceSelector}>
                {profile.services.map((srv) => (
                  <TouchableOpacity
                    key={srv.id}
                    style={[
                      styles.modalServiceChip,
                      selectedServiceId === srv.id &&
                        styles.modalServiceChipActive,
                    ]}
                    onPress={() => setSelectedServiceId(srv.id)}
                  >
                    <Text
                      style={[
                        styles.modalServiceChipText,
                        selectedServiceId === srv.id &&
                          styles.modalServiceChipTextActive,
                      ]}
                    >
                      {srv.name} ({formatINR(srv.startingPrice)})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Event Date')}</Text>
              <TextInput
                style={styles.modalInput}
                value={eventDate}
                onChangeText={setEventDate}
                placeholder={tl('e.g. Dec 4, 2026')}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('Scope Requirements & Notes')}</Text>
              <TextInput
                style={[styles.modalInput, styles.modalTextArea]}
                value={quoteNotes}
                onChangeText={setQuoteNotes}
                placeholder={tl('Describe your event requirements...')}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setQuoteModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSendQuote}
              >
                <Text style={styles.modalConfirmBtnText}>{tl('Dispatch Quote Request')}</Text>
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
    elevation: 4,
  },
  toastNoticeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  // BREADCRUMB
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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

  // HERO HEADER
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    flexWrap: 'wrap',
    gap: 16,
  },
  heroHeaderMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerInfoCol: {
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  providerName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  verifiedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  verifiedBadgeText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
  },
  providerRegions: {
    fontSize: 13,
    color: '#94A3B8',
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  requestQuoteBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  requestQuoteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  savePartnerBtn: {
    backgroundColor: '#334155',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#475569',
  },
  savePartnerBtnActive: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderColor: '#F5A623',
  },
  savePartnerBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  savePartnerBtnTextActive: {
    color: '#FBBF24',
    fontWeight: '700',
  },
  messageBtn: {
    backgroundColor: '#334155',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  messageBtnText: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '600',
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
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  kpiLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  kpiValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 4,
  },
  kpiStar: {
    color: '#FBBF24',
    fontSize: 18,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
    marginVertical: 4,
  },
  kpiSubtext: {
    fontSize: 12,
    color: '#64748B',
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

  // CARD BASE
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
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 10,
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#64748B',
  },
  aboutBodyText: {
    fontSize: 14,
    color: '#CBD5E1',
    lineHeight: 22,
  },

  // SERVICES LIST
  servicesList: {
    gap: 12,
  },
  serviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  serviceInfo: {
    flex: 1,
    gap: 2,
  },
  serviceName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  serviceDuration: {
    fontSize: 12,
    color: '#94A3B8',
  },
  servicePriceCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  servicePriceText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#34D399',
  },
  serviceQuoteLink: {
    paddingVertical: 2,
  },
  serviceQuoteLinkText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
  },

  // REVIEWS LIST
  reviewsList: {
    gap: 14,
  },
  reviewItem: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 6,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewClientName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  reviewRatingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  reviewRatingStar: {
    color: '#FBBF24',
    fontSize: 11,
  },
  reviewRatingNumber: {
    color: '#FBBF24',
    fontSize: 11,
    fontWeight: '700',
  },
  reviewCommentText: {
    fontSize: 13,
    color: '#CBD5E1',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  reviewDateText: {
    fontSize: 11,
    color: '#64748B',
  },

  // AVAILABILITY STRIP
  availabilityStrip: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
    flexWrap: 'wrap',
  },
  availPill: {
    flex: 1,
    minWidth: 50,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  availPillOpen: {
    backgroundColor: 'rgba(2, 132, 199, 0.2)',
    borderColor: '#0284C7',
  },
  availPillClosed: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
  },
  availPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  availPillTextOpen: {
    color: '#38BDF8',
  },
  availPillSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  availPillSubOpen: {
    color: '#34D399',
    fontWeight: '600',
  },
  availFootnote: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
    marginTop: 4,
  },

  // TRUST SIGNALS
  trustSignalsList: {
    gap: 12,
    marginTop: 6,
  },
  trustRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  noBorderBottom: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  trustLabel: {
    fontSize: 13,
    color: '#CBD5E1',
  },
  checkedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  checkedBadgeText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
  },
  notProvidedBadge: {
    backgroundColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  notProvidedBadgeText: {
    color: '#94A3B8',
    fontSize: 11,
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
    maxWidth: 480,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 22,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 16,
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
  modalServiceSelector: {
    gap: 6,
  },
  modalServiceChip: {
    padding: 10,
    backgroundColor: '#0F172A',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalServiceChipActive: {
    borderColor: '#0284C7',
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
  },
  modalServiceChipText: {
    fontSize: 13,
    color: '#CBD5E1',
  },
  modalServiceChipTextActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  modalInput: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    padding: 10,
    color: '#F8FAFC',
    fontSize: 13,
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
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  modalCancelBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  modalConfirmBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#0284C7',
  },
  modalConfirmBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
