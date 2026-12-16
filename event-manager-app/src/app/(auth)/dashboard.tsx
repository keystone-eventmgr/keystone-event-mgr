/**
 * Screen P1: Partner Dashboard (Flagship Web, Tablet, and Mobile Screen)
 * Wireframe reference: Screen P1 (Page 3 of Brightbook wireframes)
 * "Good morning, Northwind Events - Sunday, 22 November"
 * Mode toggle: Provide / Request
 * KPIs: Events this week (7) | New requests (12) | Awaiting payment (₹3,88,000)
 * Prioritized inbox: "Needs your action"
 * Secondary sections: "Upcoming events" and "Messages"
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  DashboardMode,
  getLiveDashboardData,
  getLiveNextUpDestination,
  formatKPIValue,
  formatINR,
  ActionInboxItem,
  getDashboardVoiceSummary,
  buildOperationalDashboard,
} from '@/lib/partner-dashboard';
import {
  getCalendarQueryState,
  getSelectedDate,
  loadCalendarSnapshot,
  subscribeCalendarCache,
} from '@/lib/canonical-store';

export default function PartnerDashboardScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, formatDate, localizeStatus, tl } = useTranslation();
  const [mode, setMode] = useState<DashboardMode>('provide');
  const [queryState, setQueryState] = useState(getCalendarQueryState());

  useEffect(() => {
    const unsub = subscribeCalendarCache(() => {
      setQueryState({ ...getCalendarQueryState() });
    });
    void loadCalendarSnapshot(getSelectedDate());
    return unsub;
  }, []);

  const data = getLiveDashboardData(mode);
  const nextUpDestination = getLiveNextUpDestination();
  const snapshot = queryState.snapshot;
  const opsData = buildOperationalDashboard({
    selectedDate: snapshot?.selectedDate || getSelectedDate(),
    events: snapshot?.events || [],
    clashesCount: snapshot?.clashes.length || 0,
    openSlotsCount: snapshot?.availability.length || 2,
    openRequestsCount: snapshot?.requests.length || 2,
    lastUpdatedAt: queryState.lastUpdatedAt,
  });

  const handleActionClick = (item: ActionInboxItem) => {
    if (item.targetRoute) {
      router.push(item.targetRoute as any);
    }
  };

  const handleOpenGoogleMaps = async () => {
    const dest = nextUpDestination;
    const query = encodeURIComponent(`${dest.venueName}, ${dest.address}`);
    const url = `https://www.google.com/maps/search/?api=1&query=${query}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Next Event Location',
        `${dest.venueName}\n${dest.address}\n\nClient: ${dest.client}\nTime: ${dest.timeWindow}`
      );
    }
  };

  const handleCallVenue = async () => {
    const tel = `tel:${nextUpDestination.phone.replace(/[^0-9+]/g, '')}`;
    try {
      await Linking.openURL(tel);
    } catch {
      Alert.alert(
        'Coordinator Contact',
        `Phone: ${nextUpDestination.phone}\nClient: ${nextUpDestination.client}`
      );
    }
  };

  const handleReadAloud = () => {
    const text = getDashboardVoiceSummary(nextUpDestination);
    Alert.alert('🔊 Voice Summary', text);
  };

  const getActionBtnStyle = (style: ActionInboxItem['actionStyle']) => {
    switch (style) {
      case 'primary':
        return styles.actionBtnBlue;
      case 'warning':
        return styles.actionBtnAmber;
      case 'danger':
        return styles.actionBtnRose;
      case 'success':
        return styles.badgeConfirmed;
      default:
        return styles.actionBtnBlue;
    }
  };

  const getActionTextStyle = (style: ActionInboxItem['actionStyle']) => {
    switch (style) {
      case 'danger':
        return styles.actionTextRose;
      case 'success':
        return styles.actionTextGreen;
      default:
        return styles.actionTextLight;
    }
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* FROZEN / PINNED ACCESSIBLE TOP HEADER */}
      <View style={styles.frozenHeaderBar}>
        <View style={styles.frozenHeaderInner}>
          <View style={styles.frozenHeaderTitleBlock}>
            <Text style={styles.frozenHeaderTitle}>
              {data.businessName}
            </Text>
            <Text style={styles.frozenHeaderSub}>
              {data.currentDateText}
            </Text>
          </View>

          <View style={styles.frozenActionsRow}>
            <TouchableOpacity
              style={[
                styles.frozenActionBtnCalendar,
                (isMobile || isTablet) && styles.frozenActionBtnIconOnly,
              ]}
              onPress={() => router.push('/(auth)/chatbot' as any)}
              accessibilityLabel={tl('Open Command Chatbot')}
            >
              <Text style={(isMobile || isTablet) ? styles.frozenActionIconOnly : styles.frozenActionIcon}>🤖</Text>
              {!isMobile && !isTablet && <Text style={styles.frozenActionTextLight}>{tl('Chatbot')}</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.frozenActionBtnCalendar,
                (isMobile || isTablet) && styles.frozenActionBtnIconOnly,
              ]}
              onPress={() => router.push('/(auth)/calendar' as any)}
              accessibilityLabel={tl('Open Calendar')}
            >
              <Text style={(isMobile || isTablet) ? styles.frozenActionIconOnly : styles.frozenActionIcon}>📅</Text>
              {!isMobile && !isTablet && <Text style={styles.frozenActionTextLight}>{tl('Calendar')}</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.frozenActionBtnMap,
                (isMobile || isTablet) && styles.frozenActionBtnIconOnly,
              ]}
              onPress={() => router.push('/(auth)/calendar?mode=map' as any)}
              accessibilityLabel={tl('Open Map')}
            >
              <Text style={(isMobile || isTablet) ? styles.frozenActionIconOnly : styles.frozenActionIcon}>🗺️</Text>
              {!isMobile && !isTablet && <Text style={styles.frozenActionTextLight}>{tl('Map')}</Text>}
            </TouchableOpacity>

            <View style={styles.frozenModeToggle}>
              <TouchableOpacity
                style={[styles.frozenModeBtn, mode === 'provide' && styles.frozenModeBtnActive]}
                onPress={() => setMode('provide')}
              >
                <Text style={[styles.frozenModeText, mode === 'provide' && styles.frozenModeTextActive]}>
                  Provide
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.frozenModeBtn, mode === 'request' && styles.frozenModeBtnActive]}
                onPress={() => setMode('request')}
              >
                <Text style={[styles.frozenModeText, mode === 'request' && styles.frozenModeTextActive]}>
                  Request
                </Text>
              </TouchableOpacity>
            </View>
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
          {/* PRIORITY 1: TODAY + ACTION INBOX + SCHEDULE HEALTH + REVENUE + QUICK ACTIONS */}
          <View style={styles.opsTodayBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.opsTodayTitle}>
                {t('dashboard.today')} · {formatDate(opsData.todayDate)} · {opsData.workingHours}
              </Text>
              <Text style={styles.opsTodaySub}>
                📍 {opsData.location} · {opsData.nextEventTitle} ({localizeStatus(opsData.nextEventStatus)})
              </Text>
              <Text style={styles.opsTodayMeta}>{opsData.nextEventMeta}</Text>
            </View>
            <View style={styles.opsUpdatedPill}>
              <Text style={styles.opsUpdatedText}>
                {opsData.lastUpdatedAt
                  ? `${t('common.lastUpdated')} ${new Date(opsData.lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : t('common.loading')}
              </Text>
            </View>
          </View>

          {/* QUICK ACTIONS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsRow}
          >
            {[
              { label: `➕ ${t('dashboard.createBooking')}`, route: '/calendar' },
              { label: `📋 ${t('dashboard.postRequest')}`, route: '/requests' },
              { label: `🗓️ ${t('dashboard.addAvailability')}`, route: '/calendar' },
              { label: `💬 ${t('dashboard.sendQuote')}`, route: '/quote-form' },
              { label: `🧾 ${t('dashboard.createInvoice')}`, route: '/payments' },
            ].map((qa) => (
              <TouchableOpacity
                key={qa.label}
                style={styles.quickActionPill}
                onPress={() => router.push(qa.route as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.quickActionPillText}>{qa.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* PRIMARY SURFACE: ACTION INBOX */}
          <View style={styles.opsSectionCard}>
            <View style={styles.opsSectionHeader}>
              <Text style={styles.opsSectionTitle}>{t('dashboard.actionInbox')}</Text>
              <Text style={styles.opsSectionSub}>
                {t('dashboard.prioritizedItems', { count: opsData.actionInbox.length })}
              </Text>
            </View>
            <View style={styles.opsInboxList}>
              {opsData.actionInbox.map((item) => {
                const localizedCta =
                  item.category === 'quote_due'
                    ? t('dashboard.ctaSendQuote')
                    : item.category === 'reschedule_review'
                    ? t('dashboard.ctaReviewReschedule')
                    : item.category === 'overdue_invoice'
                    ? t('dashboard.ctaCollect', { amount: formatINR(opsData.revenueSnapshot.overduePayments) })
                    : item.category === 'pending_approval'
                    ? t('dashboard.ctaAssignCrew')
                    : item.category === 'unread_message'
                    ? t('dashboard.ctaReply')
                    : opsData.scheduleHealth.conflicts > 0
                    ? t('dashboard.ctaResolveClash')
                    : t('dashboard.ctaInspectSchedule');
                return (
                <View key={item.id} style={[styles.opsActionCard, isMobile && styles.opsActionCardMobile]}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.opsActionTitle}>{item.title}</Text>
                    <Text style={styles.opsActionMeta}>
                      {t('dashboard.owner')}: {item.owner} · {t('dashboard.deadline')}: {item.deadline}
                    </Text>
                    <Text style={styles.opsActionImpact}>{t('dashboard.impact')}: {item.impact}</Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.opsCtaBtn,
                      item.actionStyle === 'danger' && styles.opsCtaDanger,
                      item.actionStyle === 'warning' && styles.opsCtaWarning,
                      item.actionStyle === 'success' && styles.opsCtaSuccess,
                    ]}
                    onPress={() => router.push(item.targetRoute as any)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.opsCtaText}>{localizedCta}</Text>
                  </TouchableOpacity>
                </View>
                );
              })}
            </View>
          </View>

          {/* SCHEDULE HEALTH & REVENUE SNAPSHOT */}
          <View style={[styles.opsDualRow, isMobile && styles.opsDualStack]}>
            <View style={[styles.opsSectionCard, { flex: 1 }]}>
              <Text style={styles.opsSectionTitle}>{t('dashboard.scheduleHealth')}</Text>
              <View style={styles.opsMetricGrid}>
                <Text style={styles.opsMetricLine}>✓ {t('status.confirmed')}: {opsData.scheduleHealth.confirmedWork}</Text>
                <Text style={styles.opsMetricLine}>⚠️ {t('status.unassigned')}: {opsData.scheduleHealth.unassignedWork}</Text>
                <Text style={styles.opsMetricLine}>🟢 {t('status.open')}: {opsData.scheduleHealth.gaps}</Text>
                <Text style={styles.opsMetricLine}>⛔ {t('dashboard.conflicts')}: {opsData.scheduleHealth.conflicts}</Text>
                <Text style={styles.opsMetricLine}>🚗 {t('dashboard.travelRisk')}: {opsData.scheduleHealth.travelRisk}</Text>
              </View>
            </View>
            <View style={[styles.opsSectionCard, { flex: 1 }]}>
              <Text style={styles.opsSectionTitle}>{t('dashboard.revenueSnapshot')}</Text>
              <View style={styles.opsMetricGrid}>
                <Text style={styles.opsMetricLine}>{t('dashboard.confirmedRevenue')}: {formatINR(opsData.revenueSnapshot.confirmedRevenue)}</Text>
                <Text style={styles.opsMetricLine}>{t('dashboard.pendingQuotes')}: {formatINR(opsData.revenueSnapshot.pendingQuotes)}</Text>
                <Text style={styles.opsMetricLine}>{t('dashboard.overdue')}: {formatINR(opsData.revenueSnapshot.overduePayments)}</Text>
                <Text style={styles.opsMetricLine}>{t('dashboard.forecast')}: {formatINR(opsData.revenueSnapshot.forecast)}</Text>
              </View>
            </View>
          </View>

          {/* ACCESSIBLE NEXT EVENT DESTINATION & GPS NAVIGATION CARD */}
          <View style={styles.nextEventCard}>
            <View style={styles.nextEventHeaderRow}>
              <View style={styles.nextEventIconCircle}>
                <Text style={styles.nextEventIcon}>📍</Text>
              </View>
              <View style={styles.nextEventInfo}>
                <View style={styles.nextEventBadgeRow}>
                  <View style={styles.nextEventStatusBadge}>
                    <Text style={styles.nextEventStatusText}>{tl('NEXT STOP')}</Text>
                  </View>
                  <Text style={styles.nextEventDistance}>
                    {nextUpDestination.distanceKm} km away
                  </Text>
                </View>
                <Text style={styles.nextEventTitle}>
                  {nextUpDestination.title} · {nextUpDestination.client}
                </Text>
                <Text style={styles.nextEventVenue}>
                  {nextUpDestination.venueName}
                </Text>
                <Text style={styles.nextEventAddress}>
                  {nextUpDestination.address}
                </Text>
                <Text style={styles.nextEventTime}>
                  🕒 {nextUpDestination.timeWindow}
                </Text>
              </View>
            </View>

            <View style={styles.nextEventActionsRow}>
              <TouchableOpacity
                style={styles.nextEventNavPrimaryBtn}
                onPress={handleOpenGoogleMaps}
                accessibilityLabel={tl('Open in Google Maps GPS navigation')}
              >
                <Text style={styles.nextEventNavIcon}>🗺️</Text>
                <View style={styles.nextEventNavTextWrapper}>
                  <Text style={styles.nextEventNavPrimaryTitle}>{tl('Start GPS Navigation')}</Text>
                  <Text style={styles.nextEventNavPrimarySub}>{tl('Turn-by-turn Google Maps driving route')}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.nextEventCallBtn}
                onPress={handleCallVenue}
                accessibilityLabel={tl('Call venue coordinator')}
              >
                <Text style={styles.nextEventBtnIcon}>📞</Text>
                <Text style={styles.nextEventCallText}>{tl('Call')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.nextEventSpeakBtn}
                onPress={handleReadAloud}
                accessibilityLabel={tl('Read next stop out loud')}
              >
                <Text style={styles.nextEventBtnIcon}>🔊</Text>
                <Text style={styles.nextEventSpeakText}>{tl('Speak')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* HEADER ROW WITH GREETING, MODE TOGGLE & POST CTA */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greetingTitle}>
                {data.greeting}, {data.businessName}
              </Text>
              <Text style={styles.currentDateText}>{data.currentDateText}</Text>
            </View>

            <View style={styles.headerRightActions}>
              {/* MODE TOGGLE: PROVIDE / REQUEST */}
              <View style={styles.modeToggleGroup}>
                <TouchableOpacity
                  style={[
                    styles.modeToggleBtn,
                    mode === 'provide' && styles.modeToggleBtnActive,
                  ]}
                  onPress={() => setMode('provide')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.modeToggleText,
                      mode === 'provide' && styles.modeToggleTextActive,
                    ]}
                  >
                    Provide
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modeToggleBtn,
                    mode === 'request' && styles.modeToggleBtnActive,
                  ]}
                  onPress={() => setMode('request')}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.modeToggleText,
                      mode === 'request' && styles.modeToggleTextActive,
                    ]}
                  >
                    Request
                  </Text>
                </TouchableOpacity>
              </View>

              {/* POST A REQUEST CTA */}
              <TouchableOpacity
                style={styles.postRequestBtn}
                onPress={() => router.push('/(auth)/requests' as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.postRequestBtnText}>+ Post a request</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 3 METRIC / KPI SUMMARY CARDS */}
          <View style={styles.kpiCardsRow}>
            {data.kpis.map((kpi) => (
              <View key={kpi.id} style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>{kpi.label}</Text>
                <Text style={styles.kpiValue}>{formatKPIValue(kpi)}</Text>
                <Text style={styles.kpiSubtext}>{kpi.subtext}</Text>
              </View>
            ))}
          </View>

          {/* MAIN DUAL-COLUMN GRID (Web/Tablet) OR STACKED (Mobile) */}
          <View
            style={[
              styles.mainGrid,
              (isMobile || isTablet) && styles.mainGridStacked,
            ]}
          >
            {/* LEFT / MAIN COLUMN: NEEDS YOUR ACTION INBOX */}
            <View style={styles.leftColumn}>
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Needs your action')}</Text>
                  <View style={styles.actionCountBadge}>
                    <Text style={styles.actionCountText}>
                      {data.needsActionItems.length} pending
                    </Text>
                  </View>
                </View>

                <View style={styles.actionItemsList}>
                  {data.needsActionItems.map((item, index) => {
                    const isLast = index === data.needsActionItems.length - 1;
                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.actionItemRow,
                          !isLast && styles.itemBorderBottom,
                        ]}
                      >
                        <View style={styles.actionItemTextCol}>
                          <Text style={styles.actionItemTitle}>{item.title}</Text>
                          <Text style={styles.actionItemSubtitle}>
                            {item.subtitle}
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={[
                            styles.actionBtnBase,
                            getActionBtnStyle(item.actionStyle),
                          ]}
                          onPress={() => handleActionClick(item)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.actionBtnText,
                              getActionTextStyle(item.actionStyle),
                            ]}
                          >
                            {item.actionLabel}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* PDF FOOTNOTE */}
              <View style={styles.footnoteBox}>
                <Text style={styles.footnoteText}>
                  Mode toggle (Provide / Request) switches the dashboard between incoming work and the requests this business has posted. &quot;Needs your action&quot; is the single prioritized inbox for both modes.
                </Text>
              </View>
            </View>

            {/* RIGHT COLUMN: UPCOMING EVENTS & RECENT MESSAGES */}
            <View style={styles.rightColumn}>
              {/* UPCOMING EVENTS CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Upcoming events')}</Text>
                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/calendar' as any)}
                  >
                    <Text style={styles.cardHeaderLink}>{tl('Calendar →')}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.eventsList}>
                  {data.upcomingEvents.map((ev, idx) => {
                    const isLast = idx === data.upcomingEvents.length - 1;
                    return (
                      <TouchableOpacity
                        key={ev.id}
                        style={[
                          styles.eventRow,
                          !isLast && styles.itemBorderBottom,
                        ]}
                        onPress={() => router.push('/(auth)/event-detail' as any)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.eventTextCol}>
                          <Text style={styles.eventDatetime}>{ev.datetime}</Text>
                          <Text style={styles.eventTitle}>{ev.title}</Text>
                        </View>

                        <View
                          style={[
                            styles.eventStatusBadge,
                            ev.statusStyle === 'pending'
                              ? styles.eventStatusPending
                              : styles.eventStatusBooked,
                          ]}
                        >
                          <Text
                            style={[
                              styles.eventStatusText,
                              ev.statusStyle === 'pending'
                                ? styles.eventStatusTextPending
                                : styles.eventStatusTextBooked,
                            ]}
                          >
                            {ev.status}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* MESSAGES CARD */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{tl('Messages')}</Text>
                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/messages' as any)}
                  >
                    <Text style={styles.cardHeaderLink}>{tl('View all →')}</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.messagePreviewCard}
                  onPress={() => router.push(data.recentMessage.targetRoute as any)}
                  activeOpacity={0.7}
                >
                  <View style={styles.messageHeaderRow}>
                    <Text style={styles.messageSender}>
                      {data.recentMessage.sender}
                    </Text>
                    {data.recentMessage.unreadCount > 0 && (
                      <View style={styles.messageUnreadPill}>
                        <Text style={styles.messageUnreadText}>
                          {data.recentMessage.unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.messagePreviewText} numberOfLines={2}>
                    {data.recentMessage.preview}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
    maxWidth: 1040,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  frozenHeaderTitleBlock: {
    flex: 1,
    minWidth: 140,
  },
  frozenHeaderTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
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
    flexWrap: 'wrap',
  },
  frozenActionBtnCalendar: {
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
  frozenActionBtnMap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 40,
  },
  frozenActionIcon: {
    fontSize: 15,
    marginRight: 4,
  },
  frozenActionTextLight: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  frozenModeToggle: {
    flexDirection: 'row',
    backgroundColor: '#1A2232',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: '#334155',
  },
  frozenModeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  frozenModeBtnActive: {
    backgroundColor: '#F5A623',
  },
  frozenModeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  frozenModeTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },

  // NEXT DESTINATION & GPS CARD
  nextEventCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  nextEventHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  nextEventIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0F172A',
    borderWidth: 2,
    borderColor: '#F5A623',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    marginTop: 2,
  },
  nextEventIcon: {
    fontSize: 24,
  },
  nextEventInfo: {
    flex: 1,
  },
  nextEventBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  nextEventStatusBadge: {
    backgroundColor: 'rgba(245, 166, 35, 0.2)',
    borderWidth: 1,
    borderColor: '#F5A623',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  nextEventStatusText: {
    color: '#F5A623',
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  nextEventDistance: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 12,
  },
  nextEventTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
    marginBottom: 2,
  },
  nextEventVenue: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 1,
  },
  nextEventAddress: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 4,
  },
  nextEventTime: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  nextEventActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  nextEventNavPrimaryBtn: {
    flex: 2,
    minWidth: 190,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  nextEventNavIcon: {
    fontSize: 22,
    marginRight: 10,
  },
  nextEventNavTextWrapper: {
    flex: 1,
  },
  nextEventNavPrimaryTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  nextEventNavPrimarySub: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
  },
  nextEventCallBtn: {
    flex: 1,
    minWidth: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  nextEventSpeakBtn: {
    flex: 1,
    minWidth: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
  },
  nextEventBtnIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  nextEventCallText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  nextEventSpeakText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 13,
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 16,
  },
  greetingTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  currentDateText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    fontWeight: '500',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modeToggleGroup: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modeToggleBtn: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  modeToggleBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  modeToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  modeToggleTextActive: {
    color: '#0284C7',
    fontWeight: '700',
  },
  postRequestBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  postRequestBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  kpiCardsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  kpiCard: {
    flex: 1,
    minWidth: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    gap: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  kpiLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  kpiValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  kpiSubtext: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  mainGrid: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'flex-start',
  },
  mainGridStacked: {
    flexDirection: 'column',
  },
  leftColumn: {
    flex: 1.4,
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
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardHeaderLink: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0284C7',
  },
  actionCountBadge: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  actionCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  actionItemsList: {
    gap: 0,
  },
  actionItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  itemBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  actionItemTextCol: {
    flex: 1,
    gap: 3,
  },
  actionItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 19,
  },
  actionItemSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  actionBtnBase: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnBlue: {
    backgroundColor: '#0284C7',
  },
  actionBtnAmber: {
    backgroundColor: '#D97706',
  },
  actionBtnRose: {
    backgroundColor: '#FFE4E6',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  badgeConfirmed: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionTextLight: {
    color: '#FFFFFF',
  },
  actionTextRose: {
    color: '#BE123C',
  },
  actionTextGreen: {
    color: '#15803D',
  },
  eventsList: {
    gap: 0,
  },
  eventRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  eventTextCol: {
    flex: 1,
    gap: 2,
  },
  eventDatetime: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0284C7',
  },
  eventTitle: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
  },
  eventStatusBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  eventStatusBooked: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  eventStatusPending: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  eventStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  eventStatusTextBooked: {
    color: '#166534',
  },
  eventStatusTextPending: {
    color: '#92400E',
  },
  messagePreviewCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  messageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  messageSender: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  messageUnreadPill: {
    backgroundColor: '#0284C7',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageUnreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  messagePreviewText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 14,
  },
  footnoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  opsTodayBar: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  opsTodayTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  opsTodaySub: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 4,
  },
  opsTodayMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  opsUpdatedPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  opsUpdatedText: {
    color: '#F5A623',
    fontSize: 11,
    fontWeight: '600',
  },
  quickActionsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  quickActionPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  quickActionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  opsSectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },
  opsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  opsSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  opsSectionSub: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  opsInboxList: {
    gap: 10,
  },
  opsActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  opsActionCardMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  opsActionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  opsActionMeta: {
    fontSize: 12,
    color: '#475569',
  },
  opsActionImpact: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  opsCtaBtn: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  opsCtaDanger: {
    backgroundColor: '#DC2626',
  },
  opsCtaWarning: {
    backgroundColor: '#D97706',
  },
  opsCtaSuccess: {
    backgroundColor: '#059669',
  },
  opsCtaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  opsDualRow: {
    flexDirection: 'row',
    gap: 12,
  },
  opsDualStack: {
    flexDirection: 'column',
  },
  opsMetricGrid: {
    marginTop: 10,
    gap: 6,
  },
  opsMetricLine: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
});
