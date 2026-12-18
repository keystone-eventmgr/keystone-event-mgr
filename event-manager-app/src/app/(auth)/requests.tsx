/**
 * Noticeboard Screen (Option A)
 * Central B2B Event Services Bulletin
 * - Accept incoming gigs & auto-schedule into calendar
 * - Dispatch work orders / create service requests to network partners
 */
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { requestsApi } from '@/lib/requests';
import { calendarApi } from '@/lib/calendar';
import { getAuth } from '@/lib/auth';
import { useReferralSystem } from '@/lib/referral-hook';
import type { Booking, ServiceProvider, ServiceRequest, User } from '@/types';
import { CounterOfferModal, type CounterProposalData } from '@/components/CounterOfferModal';
import { DeclineReasonModal, type DeclineReason } from '@/components/DeclineReasonModal';
import { AcceptConfirmationModal } from '@/components/AcceptConfirmationModal';
import { PostRequestWizardModal } from '@/components/PostRequestWizardModal';
import { BookingDetailDrawer } from '@/components/BookingDetailDrawer';
import { ProviderProfileDrawer } from '@/components/ProviderProfileDrawer';
import { MessageThreadPane } from '@/components/MessageThreadPane';
import { conflictsApi, type ConflictRecord } from '@/lib/conflicts';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import { formatLocalizedDate } from '@/lib/i18n';
import { DataTable, type ColumnDef } from '@/components/DataTable';

import {
  EVENT_SERVICE_CATEGORIES,
  servicesCatalog,
} from '@/lib/services';
import DatePickerModal from '@/components/DatePickerModal';
import Toast, { type ToastRef } from '@/components/Toast';

const POPULAR_TEMPLATES = [
  'Event Planning',
  'Venue Management',
  'Catering Services',
  'Audiovisual (AV) Services',
  'Photography & Videography',
  'Security Services',
  'Event Marketing & Promotion',
  'Teardown & Demobilization',
];

const NETWORK_PROVIDERS = [
  'Broadcast to All Network Providers',
  'SoundMaster Audio Equipment',
  'LightPro Cinema Lighting',
  'PhotoSnap Studios',
  'Elite Event Security',
  'Apex Strategy & Event Planning',
  'Grand Gourmet Catering & Bar',
  'FastPass Registration & Ops',
  'BrandReach Marketing & Sponsors',
];

export default function NoticeboardScreen() {
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const { t, tl, language, localizeCategory, localizeStatus } = useTranslation();
  const [user] = useState<User | null>(() => getAuth.getCurrentUser());
  const { calculateCommission, rewardRate } = useReferralSystem(user?.id || 'user-001');

  // Tabs: 'incoming' (client requests) | 'dispatched' (work orders placed)
  const [activeTab, setActiveTab] = useState<'incoming' | 'dispatched'>('incoming');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'accepted' | 'rejected'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const toastRef = useRef<ToastRef>(null);

  // Data state
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(() => Boolean(getAuth.getCurrentUser()));

  // Wireframe X4, X5, X6, X2, X3 modal states
  const [acceptModalRequest, setAcceptModalRequest] = useState<ServiceRequest | null>(null);
  const [counterModalRequest, setCounterModalRequest] = useState<ServiceRequest | null>(null);
  const [declineModalRequest, setDeclineModalRequest] = useState<ServiceRequest | null>(null);
  const [drawerBooking, setDrawerBooking] = useState<Booking | null>(null);
  const [drawerProvider, setDrawerProvider] = useState<ServiceProvider | null>(null);
  const [threadVisible, setThreadVisible] = useState(false);
  const [threadContextCode, setThreadContextCode] = useState('REQ-2052');
  const [threadPartyA, setThreadPartyA] = useState('Northwind Ops');
  const [threadPartyB, setThreadPartyB] = useState('Fork & Flame');
  const [conflicts, setConflicts] = useState<ConflictRecord[]>([]);

  const noticeboardColumns: ColumnDef<ServiceRequest>[] = useMemo(() => [
    {
      key: 'serviceName',
      header: tl('Service / Work Order'),
      width: 220,
      sortable: true,
      render: (r) => (
        <View>
          <Text style={{ fontWeight: '700', color: '#1A202C', fontSize: 13 }}>{r.serviceName}</Text>
          <Text style={{ color: '#64748B', fontSize: 11 }} numberOfLines={1}>
            {r.type === 'work_order' ? `${tl('To:')} ${r.providerId || tl('Network Vendor')}` : `${tl('Requester:')} ${r.requesterId}`}
          </Text>
        </View>
      ),
      sortValue: (r) => r.serviceName,
    },
    {
      key: 'category',
      header: tl('Category'),
      width: 170,
      sortable: true,
      render: (r) => (
        <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' }}>
          <Text style={{ fontSize: 11, color: '#334155', fontWeight: '600' }}>{r.category ? localizeCategory(r.category) : tl('Event Service')}</Text>
        </View>
      ),
      sortValue: (r) => r.category || 'Event Service',
    },
    {
      key: 'date',
      header: tl('Schedule'),
      width: 140,
      sortable: true,
      render: (r) => (
        <View>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>
            {formatLocalizedDate(r.date, language)}
          </Text>
          <Text style={{ fontSize: 11, color: '#64748B' }}>{r.startTime || '12:00'} - {r.endTime || '16:00'}</Text>
        </View>
      ),
      sortValue: (r) => new Date(r.date).getTime(),
    },
    {
      key: 'estimatedAmount',
      header: tl('Budget'),
      width: 110,
      sortable: true,
      render: (r) => (
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
          ${r.estimatedAmount || 350}
        </Text>
      ),
      sortValue: (r) => r.estimatedAmount || 350,
    },
    {
      key: 'status',
      header: tl('Status'),
      width: 120,
      sortable: true,
      render: (r) => {
        const bg = r.status === 'accepted' ? '#DCFCE7' : r.status === 'rejected' ? '#FEE2E2' : '#FEF3C7';
        const fg = r.status === 'accepted' ? '#166534' : r.status === 'rejected' ? '#991B1B' : '#92400E';
        return (
          <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' }}>
            <Text style={{ fontSize: 11, color: fg, fontWeight: '700' }}>{localizeStatus(r.status)}</Text>
          </View>
        );
      },
      sortValue: (r) => r.status,
    },
    {
      key: 'actions',
      header: tl('Actions'),
      width: 180,
      align: 'right',
      render: (r) => (
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'flex-end' }}>
          <TouchableOpacity
            style={{ backgroundColor: '#1A2232', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6 }}
            onPress={() => {
              setThreadContextCode(`REQ-${r.id.substring(0, 4).toUpperCase()}`);
              setThreadPartyA('You');
              setThreadPartyB(r.requesterId || 'Partner');
              setThreadVisible(true);
            }}
          >
            <Text style={{ color: '#F5A623', fontSize: 11, fontWeight: '700' }}>{tl('Chat')}</Text>
          </TouchableOpacity>
          {r.status === 'open' && (
            <TouchableOpacity
              style={{ backgroundColor: '#10B981', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6 }}
              onPress={() => setAcceptModalRequest(r)}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{tl('Accept')}</Text>
            </TouchableOpacity>
          )}
        </View>
      ),
    },
  ], [language, localizeCategory, localizeStatus, tl]);

  useEffect(() => {
    conflictsApi.getConflicts().then(setConflicts).catch(console.error);
  }, []);

  // Modal for Create Service Request / Work Order
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [category, setCategory] = useState('Planning & Strategy');
  const [serviceName, setServiceName] = useState('Event Planning');
  const [targetProvider, setTargetProvider] = useState(NETWORK_PROVIDERS[0]);
  const [dateStr, setDateStr] = useState('2026-11-18');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('18:00');
  const [budget, setBudget] = useState('500');
  const [notes, setNotes] = useState('Scheduling, vendor coordination, timeline management, and milestone tracking.');

  const refreshRequests = useCallback(async (userId: string) => {
    try {
      const data = await requestsApi.getAllRequests(userId);
      setRequests(data);
    } catch (e) {
      console.error('Failed to load noticeboard requests', e);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const current = getAuth.getCurrentUser();
    if (!current) return;

    requestsApi.getAllRequests(current.id)
      .then(data => {
        if (isMounted) {
          setRequests(data);
          setLoading(false);
        }
      })
      .catch(e => {
        console.error('Failed to initialize noticeboard', e);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Split requests into incoming vs dispatched work orders
  const incomingRequests = useMemo(() => {
    return requests.filter(r => r.type !== 'work_order');
  }, [requests]);

  const dispatchedWorkOrders = useMemo(() => {
    return requests.filter(r => r.type === 'work_order');
  }, [requests]);

  const filteredItems = useMemo(() => {
    let list = activeTab === 'incoming' ? incomingRequests : dispatchedWorkOrders;
    if (statusFilter !== 'all') {
      list = list.filter(item => item.status === statusFilter);
    }
    if (categoryFilter !== 'All') {
      list = list.filter(item => item.category === categoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(item =>
        (item.serviceName || '').toLowerCase().includes(q) ||
        (item.requesterId || '').toLowerCase().includes(q) ||
        (item.message || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeTab, incomingRequests, dispatchedWorkOrders, statusFilter, categoryFilter, searchQuery]);

  // Current category's specific services
  const currentCategoryServices = useMemo(() => {
    const found = EVENT_SERVICE_CATEGORIES.find(c => c.title === category);
    return found ? found.services : [];
  }, [category]);

  // Acceptance handler: accepts request and auto-schedules booking in calendarApi
  const handleAcceptRequest = async (request: ServiceRequest) => {
    if (!user) return;
    try {
      let createdBookingId = request.bookingId;

      if (!createdBookingId) {
        const bookingDate = request.date ? new Date(request.date) : new Date(2026, 10, 18);
        const booking = await calendarApi.createBooking({
          providerId: user.id,
          partnerId: request.requesterId || 'Client',
          date: bookingDate,
          startTime: request.startTime || '14:00',
          endTime: request.endTime || '18:00',
          totalAmount: request.estimatedAmount,
        });
        createdBookingId = booking.id;
      }

      await requestsApi.respondToRequest(request.id, 'accept', createdBookingId);
      const commission = calculateCommission(request.estimatedAmount);

      toastRef.current?.show({
        message: `Accepted "${request.serviceName}"! +$${commission.toFixed(2)} reward`,
        type: 'success',
      });
      await refreshRequests(user.id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not accept request';
      toastRef.current?.show({ message: msg, type: 'error' });
    }
  };

  const handleDeclineRequest = async (request: ServiceRequest) => {
    if (!user) return;
    try {
      await requestsApi.respondToRequest(request.id, 'reject');
      toastRef.current?.show({
        message: `Declined "${request.serviceName}"`,
        type: 'info',
      });
      await refreshRequests(user.id);
    } catch {
      toastRef.current?.show({ message: 'Failed to decline request', type: 'error' });
    }
  };

  const handleConfirmAcceptModal = async (
    requestId: string,
    autoDeclineOthers: boolean
  ) => {
    const req = requests.find(r => r.id === requestId);
    if (!req) return;
    await handleAcceptRequest(req);
    if (autoDeclineOthers) {
      toastRef.current?.show({
        message: 'Auto-declined competing bids with standard courtesy notice.',
        type: 'info',
      });
    }
  };

  const handleConfirmCounterModal = async (counter: CounterProposalData) => {
    if (!user) return;
    try {
      toastRef.current?.show({
        message: `Counter-offer of $${counter.price.toFixed(2)} (${counter.startTime}–${counter.endTime}) dispatched! Status: [CNTR]`,
        type: 'success',
      });
      await refreshRequests(user.id);
    } catch {
      toastRef.current?.show({ message: 'Failed to send counter-offer', type: 'error' });
    }
  };

  const handleConfirmDeclineModal = async (
    requestId: string,
    reason: DeclineReason,
    note?: string
  ) => {
    const req = requests.find(r => r.id === requestId);
    if (!req) return;
    await handleDeclineRequest(req);
    toastRef.current?.show({
      message: `Declined (${reason})${note ? `: "${note}"` : ''}`,
      type: 'info',
    });
  };

  const handleCreateWorkOrder = async () => {
    if (!user) return;
    if (!serviceName.trim()) {
      Alert.alert('Required Field', 'Please provide a title for the service request.');
      return;
    }

    try {
      const budgetNum = parseFloat(budget) || 300;
      const parsedDate = new Date(dateStr);
      const targetDate = isNaN(parsedDate.getTime()) ? new Date(2026, 10, 18) : parsedDate;

      await requestsApi.createWorkOrder({
        providerId: targetProvider,
        requesterId: user.name || 'Partner Host',
        serviceName: serviceName.trim(),
        category,
        date: targetDate,
        startTime,
        endTime,
        estimatedAmount: budgetNum,
        message: notes.trim() || `Dispatched service work order for ${targetDate.toLocaleDateString()}`,
      });

      toastRef.current?.show({
        message: `Work order for "${serviceName}" dispatched!`,
        type: 'success',
      });
      setCreateModalVisible(false);
      setActiveTab('dispatched');
      await refreshRequests(user.id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not dispatch work order';
      toastRef.current?.show({ message: msg, type: 'error' });
    }
  };

  const selectTemplate = (name: string) => {
    const srv = servicesCatalog.findServiceByName(name);
    if (srv) {
      setCategory(srv.category);
      setServiceName(srv.name);
      setBudget(String(srv.defaultBudget));
      setNotes(srv.description);
    } else {
      setServiceName(name);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.contentContainer, isMobile && { paddingBottom: 90 }]}>
      <Stack.Screen options={{ title: t('nav.noticeboard') }} />

      {/* NOTICEBOARD HERO HEADER */}
      <View style={styles.heroCard}>
        <View style={styles.heroTextCol}>
          <View style={styles.heroBadgeRow}>
            <View style={styles.activePillBadge}>
              <Text style={styles.activePillBadgeText}>📋 {tl('B2B NOTICEBOARD')}</Text>
            </View>
            <Text style={styles.rewardTierNote}>
              {tl('Active Tier Rate:')} {rewardRate * 100}%
            </Text>
          </View>
          <Text style={styles.heroTitle}>{tl('Event Services Bulletin')}</Text>
          <Text style={styles.heroSubtitle}>
            {tl('Accept verified incoming gig requests into your calendar or dispatch required vendor work orders.')}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <TouchableOpacity
            style={[styles.heroCreateButton, { backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155' }]}
            onPress={() => router.push('/(auth)/compare-quotes' as any)}
            activeOpacity={0.8}
          >
            <Text style={[styles.heroCreateButtonText, { color: '#93C5FD' }]}>📊 {tl('Compare Quotes (P4)')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.heroCreateButton}
            onPress={() => setCreateModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.heroCreateButtonText}>+ {tl('Post a request')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN NAVIGATION TABS */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'incoming' && styles.tabButtonActive]}
          onPress={() => {
            setActiveTab('incoming');
            setStatusFilter('all');
          }}
        >
          <Text style={[styles.tabButtonText, activeTab === 'incoming' && styles.tabButtonTextActive]}>
            {tl('Incoming Gigs')} ({incomingRequests.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'dispatched' && styles.tabButtonActive]}
          onPress={() => {
            setActiveTab('dispatched');
            setStatusFilter('all');
          }}
        >
          <Text style={[styles.tabButtonText, activeTab === 'dispatched' && styles.tabButtonTextActive]}>
            {tl('Dispatched Work Orders')} ({dispatchedWorkOrders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* STATUS FILTER PILLS */}
      <View style={styles.filterPillsRow}>
        <TouchableOpacity
          style={[styles.filterPill, statusFilter === 'all' && styles.filterPillActive]}
          onPress={() => setStatusFilter('all')}
        >
          <Text style={[styles.filterPillText, statusFilter === 'all' && styles.filterPillTextActive]}>
            {tl('All')} ({activeTab === 'incoming' ? incomingRequests.length : dispatchedWorkOrders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterPill, statusFilter === 'open' && styles.filterPillActive]}
          onPress={() => setStatusFilter('open')}
        >
          <Text style={[styles.filterPillText, statusFilter === 'open' && styles.filterPillTextActive]}>
            {tl('Open / Pending')} ({activeTab === 'incoming' ? incomingRequests.filter(r => r.status === 'open').length : dispatchedWorkOrders.filter(r => r.status === 'open').length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterPill, statusFilter === 'accepted' && styles.filterPillActive]}
          onPress={() => setStatusFilter('accepted')}
        >
          <Text style={[styles.filterPillText, statusFilter === 'accepted' && styles.filterPillTextActive]}>
            {tl('Accepted')} ({activeTab === 'incoming' ? incomingRequests.filter(r => r.status === 'accepted').length : dispatchedWorkOrders.filter(r => r.status === 'accepted').length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* 8-CATEGORY FILTER PILLS */}
      {/* SEARCH BAR */}
      <View style={styles.searchBar}>
        <Text>🔍</Text>
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={tl('Search by service, requester, or keyword…')}
          placeholderTextColor="#94A3B8"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity style={styles.searchClearBtn} onPress={() => setSearchQuery('')}>
            <Text style={styles.searchClearText}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 8-CATEGORY FILTER PILLS */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryFilterScroll}>
        <TouchableOpacity
          style={[styles.catFilterPill, categoryFilter === 'All' && styles.catFilterPillActive]}
          onPress={() => setCategoryFilter('All')}
        >
          <Text style={[styles.catFilterPillText, categoryFilter === 'All' && styles.catFilterPillTextActive]}>
            {tl('All Categories')}
          </Text>
        </TouchableOpacity>
        {EVENT_SERVICE_CATEGORIES.map(cat => {
          const count = (activeTab === 'incoming' ? incomingRequests : dispatchedWorkOrders).filter(
            r => r.category === cat.title
          ).length;
          const isActive = categoryFilter === cat.title;
          return (
            <TouchableOpacity
              key={cat.key}
              style={[styles.catFilterPill, isActive && styles.catFilterPillActive]}
              onPress={() => setCategoryFilter(cat.title)}
            >
              <Text style={[styles.catFilterPillText, isActive && styles.catFilterPillTextActive]}>
                {cat.icon} {cat.title} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* RESULTS HEADER WITH VIEW MODE TOGGLE */}
      <View style={styles.resultsHeaderRow}>
        <Text style={styles.resultsCount}>
          {filteredItems.length} {tl(activeTab === 'incoming' ? 'Incoming Gigs' : 'Dispatched Work Orders')} ({localizeStatus(statusFilter)})
        </Text>
        <View style={styles.viewModeToggleRow}>
          <TouchableOpacity
            style={[styles.viewModeBtn, viewMode === 'cards' && styles.viewModeBtnActive]}
            onPress={() => setViewMode('cards')}
            activeOpacity={0.8}
            accessibilityLabel={tl('Cards view')}
          >
            <Text style={[styles.viewModeBtnText, viewMode === 'cards' && styles.viewModeBtnTextActive]}>
              ▦ {tl('Cards')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewModeBtn, viewMode === 'table' && styles.viewModeBtnActive]}
            onPress={() => setViewMode('table')}
            activeOpacity={0.8}
            accessibilityLabel={tl('Table view')}
          >
            <Text style={[styles.viewModeBtnText, viewMode === 'table' && styles.viewModeBtnTextActive]}>
              ▤ {tl('Table')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* NOTICEBOARD LIST */}
      {loading ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.loadingText}>{tl('Loading noticeboard bulletin...')}</Text>
        </View>
      ) : filteredItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>
            {tl(activeTab === 'incoming' ? 'No incoming gig requests in this view' : 'No dispatched work orders in this view')}
          </Text>
          <Text style={styles.emptySubtitle}>
            {activeTab === 'incoming'
              ? tl('New client bookings and venue requests will appear here with one-click calendar scheduling.')
              : tl('Need sound systems, stage lighting, or security? Create a work order to broadcast to the network.')}
          </Text>
          {activeTab === 'dispatched' && (
            <TouchableOpacity
              style={styles.emptyActionButton}
              onPress={() => setCreateModalVisible(true)}
            >
              <Text style={styles.emptyActionButtonText}>+ {tl('Create Work Order Now')}</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : viewMode === 'table' ? (
        <DataTable<ServiceRequest>
          data={filteredItems}
          columns={noticeboardColumns}
          keyExtractor={item => item.id}
          initialSortKey="date"
          emptyMessage={tl('No matching requests.')}
        />
      ) : (
        <View style={[styles.cardsList, (isTablet || isDesktop) && styles.cardsListMultiColumn]}>
          {filteredItems.map(item => {
            const isIncoming = item.type !== 'work_order';
            const isOpen = item.status === 'open';
            const commission = calculateCommission(item.estimatedAmount);
            const dateDisplay = item.date instanceof Date
              ? formatLocalizedDate(item.date, language)
              : String(item.date);

            return (
              <View key={item.id} style={[styles.noticeCard, isTablet && styles.noticeCardTablet]}>
                {/* Header Row */}
                <View style={styles.noticeCardHeader}>
                  <View style={styles.categoryPill}>
                    <Text style={styles.categoryPillText}>{item.category ? localizeCategory(item.category) : tl(isIncoming ? 'Event Service' : 'Vendor Work Order')}</Text>
                  </View>

                  <View style={[
                    styles.statusBadge,
                    item.status === 'accepted' && styles.statusBadgeAccepted,
                    item.status === 'rejected' && styles.statusBadgeRejected,
                    item.status === 'open' && styles.statusBadgeOpen,
                  ]}>
                    <Text style={[
                      styles.statusBadgeText,
                      item.status === 'accepted' && styles.statusTextAccepted,
                      item.status === 'rejected' && styles.statusTextRejected,
                      item.status === 'open' && styles.statusTextOpen,
                    ]}>
                      {localizeStatus(item.status)}
                    </Text>
                  </View>
                </View>

                {/* Title & Parties */}
                <Text style={styles.noticeTitle}>{item.serviceName}</Text>
                <TouchableOpacity
                  onPress={() => {
                    setDrawerProvider({
                      id: 'prov-mock',
                      name: isIncoming ? item.requesterId : item.providerId,
                      category: item.category || 'Event Production',
                      contact: 'contact@calbridge-network.com',
                      rating: 4.9,
                      availability: [],
                    });
                  }}
                >
                  <Text style={styles.noticeSubinfo}>
                    {isIncoming ? `${tl('Requested by:')} ${item.requesterId} ↗` : `${tl('Dispatched to:')} ${item.providerId} ↗`}
                  </Text>
                </TouchableOpacity>

                {/* Schedule & Time */}
                <View style={styles.scheduleRow}>
                  <Text style={styles.scheduleText}>📅 {dateDisplay}</Text>
                  {item.startTime && item.endTime && (
                    <Text style={styles.scheduleText}>⏱ {item.startTime} - {item.endTime}</Text>
                  )}
                </View>

                {/* Description */}
                {Boolean(item.message) && (
                  <Text style={styles.noticeMessage}>{item.message}</Text>
                )}

                {/* Work Order Status Pipeline (dispatched only) */}
                {!isIncoming && item.type === 'work_order' && (() => {
                  const status = item.status;
                  const isUnderReview = status !== 'open';
                  const isFinal = status === 'accepted' || status === 'rejected';
                  const isRejected = status === 'rejected';
                  return (
                    <View style={styles.statusPipeline}>
                      {/* Step 1: Dispatched — always active */}
                      <View style={[styles.statusPipelineStep, styles.statusPipelineStepActive]}>
                        <Text style={[styles.statusPipelineStepText, { color: '#F5A623' }]}>{tl('Dispatched')}</Text>
                      </View>
                      <Text style={styles.statusPipelineArrow}>›</Text>
                      {/* Step 2: Under Review */}
                      <View style={[styles.statusPipelineStep, isUnderReview && styles.statusPipelineStepActive]}>
                        <Text style={[styles.statusPipelineStepText, isUnderReview ? { color: '#F5A623' } : { color: '#94A3B8' }]}>{tl('Under Review')}</Text>
                      </View>
                      <Text style={styles.statusPipelineArrow}>›</Text>
                      {/* Step 3: Accepted / Rejected */}
                      <View style={[
                        styles.statusPipelineStep,
                        isFinal && !isRejected && styles.statusPipelineStepActive,
                        isRejected && styles.statusPipelineStepRejected,
                      ]}>
                        <Text style={[
                          styles.statusPipelineStepText,
                          isFinal && !isRejected ? { color: '#F5A623' } : isRejected ? { color: '#EF4444' } : { color: '#94A3B8' },
                        ]}>
                          {tl(isRejected ? 'Rejected' : 'Accepted')}
                        </Text>
                      </View>
                    </View>
                  );
                })()}

                {/* Payout & Referral Reward Banner */}
                <View style={styles.pricingBanner}>
                  <View>
                    <Text style={styles.priceLabel}>{tl('Estimated Budget')}</Text>
                    <Text style={styles.priceValue}>${item.estimatedAmount.toFixed(2)}</Text>
                  </View>
                  {isIncoming && (
                    <View style={styles.rewardBox}>
                      <Text style={styles.rewardBoxText}>
                        ✨ +${commission.toFixed(2)} ({rewardRate * 100}%) {tl('Reward')}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Actions for Incoming Requests */}
                {isIncoming && isOpen && (
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      onPress={() => setAcceptModalRequest(item)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.acceptButtonText}>✓ {tl('Accept')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.counterButton}
                      onPress={() => setCounterModalRequest(item)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.counterButtonText}>{tl('Counter')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.declineButton}
                      onPress={() => setDeclineModalRequest(item)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.declineButtonText}>{tl('Decline')}</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Notice for Scheduled Booking */}
                {item.bookingId && (
                  <TouchableOpacity
                    style={styles.bookedNotice}
                    onPress={async () => {
                      const bookings = await calendarApi.getBookings(user?.id || 'user-001');
                      const b = bookings.find(x => x.id === item.bookingId);
                      if (b) {
                        setDrawerBooking(b);
                      } else {
                        setDrawerBooking({
                          id: item.bookingId || 'bk-default',
                          providerId: user?.id || 'user-001',
                          partnerId: item.requesterId || 'Client',
                          date: new Date(item.date),
                          startTime: item.startTime || '14:00',
                          endTime: item.endTime || '18:00',
                          status: 'confirmed',
                          totalAmount: item.estimatedAmount,
                          createdAt: new Date(),
                          updatedAt: new Date(),
                        });
                      }
                    }}
                  >
                    <Text style={styles.bookedNoticeText}>
                      ✓ {tl('Confirmed on My Schedule')} (Booking #{item.bookingId}) · {tl('Tap for BK-####')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* WIREFRAME SCREEN P3: POST A REQUEST 4-STEP WIZARD */}
      <PostRequestWizardModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onPublish={async (req) => {
          if (!user) return;
          try {
            await requestsApi.createWorkOrder({
              providerId: 'All Network Providers',
              requesterId: user.name || 'Northwind Events',
              serviceName: req.title,
              category: req.category,
              date: new Date(req.date),
              startTime: req.startTime,
              endTime: req.endTime,
              estimatedAmount: req.budgetMax,
              message: req.notes,
            });
            toastRef.current?.show({
              message: `Request "${req.title}" published! Matching providers: ${req.audience.savedPartners ? 'saved & public' : 'marketplace'}`,
              type: 'success',
            });
            setCreateModalVisible(false);
            setActiveTab('dispatched');
            await refreshRequests(user.id);
          } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : 'Could not publish request';
            toastRef.current?.show({ message: msg, type: 'error' });
          }
        }}
      />

      {/* LEGACY CREATE MODAL (FALLBACK) */}
      <Modal
        visible={false}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalCard}>
              <View style={styles.modalGrabBar} />

              <Text style={styles.modalTitle}>{tl('Create Service Request / Work Order')}</Text>
              <Text style={styles.modalSubtitle}>
                {tl('Dispatch an event service requirement to verified network partners or broadcast to the entire pool.')}
              </Text>

              {/* Quick Template Chips */}
              <Text style={styles.fieldSectionLabel}>{tl('Quick Template Services')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templateScroll}>
                {POPULAR_TEMPLATES.map(tpl => (
                  <TouchableOpacity
                    key={tpl}
                    style={[styles.templateChip, serviceName === tpl && styles.templateChipActive]}
                    onPress={() => selectTemplate(tpl)}
                  >
                    <Text style={[styles.templateChipText, serviceName === tpl && styles.templateChipTextActive]}>
                      {tpl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Category (8 Industry Categories) */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{tl('1. Select Event Category (8 Industry Domains) *')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                  {EVENT_SERVICE_CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat.key}
                      style={[styles.categoryChip, category === cat.title && styles.categoryChipActive]}
                      onPress={() => {
                        setCategory(cat.title);
                        const first = cat.services[0];
                        if (first) {
                          setServiceName(first.name);
                          setBudget(String(first.defaultBudget));
                          setNotes(first.description);
                        }
                      }}
                    >
                      <Text style={[styles.categoryChipText, category === cat.title && styles.categoryChipTextActive]}>
                        {cat.icon} {cat.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Specific Services in Selected Category */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  {tl('2. Choose Specific Service in')} {localizeCategory(category)} *
                </Text>
                <View style={styles.servicesGrid}>
                  {currentCategoryServices.map(srv => {
                    const isSelected = serviceName === srv.name;
                    return (
                      <TouchableOpacity
                        key={srv.id}
                        style={[styles.serviceSelectCard, isSelected && styles.serviceSelectCardActive]}
                        onPress={() => {
                          setServiceName(srv.name);
                          setBudget(String(srv.defaultBudget));
                          setNotes(srv.description);
                        }}
                        activeOpacity={0.8}
                      >
                        <View style={styles.serviceSelectHeader}>
                          <Text style={[styles.serviceSelectName, isSelected && styles.serviceSelectNameActive]}>
                            {srv.name}
                          </Text>
                          <Text style={[styles.serviceSelectBudget, isSelected && styles.serviceSelectBudgetActive]}>
                            ${srv.defaultBudget} {tl('est.')}
                          </Text>
                        </View>
                        <Text style={styles.serviceSelectDesc} numberOfLines={2}>
                          {srv.description}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Service Title */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{tl('3. Service Work Order Title *')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={serviceName}
                  onChangeText={setServiceName}
                  placeholder={tl('e.g. Event Planning & Timeline Management')}
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Target Provider */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{tl('Target Provider / Dispatch Destination')}</Text>
                {NETWORK_PROVIDERS.map(prov => (
                  <TouchableOpacity
                    key={prov}
                    style={[styles.providerRow, targetProvider === prov && styles.providerRowActive]}
                    onPress={() => setTargetProvider(prov)}
                  >
                    <Text style={[styles.providerRowText, targetProvider === prov && styles.providerRowTextActive]}>
                      {prov === NETWORK_PROVIDERS[0] ? `📡 ${prov}` : `🏢 ${prov}`}
                    </Text>
                    {targetProvider === prov && <Text style={styles.providerCheck}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>

              {/* Interactive Calendar Date Picker Selector */}
              <View style={styles.inputGroup}>
                <View style={styles.dateLabelRow}>
                  <Text style={styles.inputLabel}>{tl('Scheduled Date *')}</Text>
                  <TouchableOpacity
                    onPress={() => setDatePickerVisible(true)}
                    style={styles.openPickerLink}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.openPickerLinkText}>{tl('Open Month Grid 📅')}</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.dateSelectorCard}
                  onPress={() => setDatePickerVisible(true)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={tl('Select Event Date')}
                >
                  <View style={styles.dateSelectorLeft}>
                    <View style={styles.dateIconWrapper}>
                      <Text style={styles.dateIcon}>📅</Text>
                    </View>
                    <View>
                      <Text style={styles.dateSelectedMain}>
                        {formatLocalizedDate(new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`), language)}
                      </Text>
                      <Text style={styles.dateSelectedSub}>{dateStr}</Text>
                    </View>
                  </View>
                  <View style={styles.changeDatePill}>
                    <Text style={styles.changeDatePillText}>{tl('Change Date')}</Text>
                  </View>
                </TouchableOpacity>

                {/* Quick Date Presets */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.quickPresetsRow}
                >
                  {[
                    { label: 'Today', val: '2026-11-18' },
                    { label: 'Tomorrow', val: '2026-11-19' },
                    { label: 'This Fri', val: '2026-11-20' },
                    { label: 'This Sat', val: '2026-11-21' },
                    { label: 'Next Week', val: '2026-11-25' },
                    { label: 'Dec 1', val: '2026-12-01' },
                  ].map(preset => {
                    const isPresetSelected = dateStr === preset.val;
                    return (
                      <TouchableOpacity
                        key={preset.label}
                        style={[
                          styles.quickPresetChip,
                          isPresetSelected && styles.quickPresetChipActive,
                        ]}
                        onPress={() => setDateStr(preset.val)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.quickPresetText,
                            isPresetSelected && styles.quickPresetTextActive,
                          ]}
                        >
                          {preset.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{tl('Estimated Budget ($) *')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={budget}
                  onChangeText={setBudget}
                  keyboardType="numeric"
                  placeholder="350"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.twoColRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>{tl('Start Time (HH:MM)')}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={startTime}
                    onChangeText={setStartTime}
                    placeholder="14:00"
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>{tl('End Time (HH:MM)')}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={endTime}
                    onChangeText={setEndTime}
                    placeholder="18:00"
                    placeholderTextColor="#94A3B8"
                  />
                </View>
              </View>

              {/* Notes */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>{tl('Scope & Requirements')}</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                  placeholder={tl('Detail equipment requirements, setup location, or venue check-in instructions...')}
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Action Buttons */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setCreateModalVisible(false)}
                >
                  <Text style={styles.modalCancelBtnText}>{tl('Cancel')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalSubmitBtn}
                  onPress={handleCreateWorkOrder}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSubmitBtnText}>{tl('Dispatch Work Order')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* INTERACTIVE CALENDAR DATE PICKER MODAL */}
      <DatePickerModal
        visible={datePickerVisible}
        selectedDate={new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`)}
        onSelectDate={d => {
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          setDateStr(`${yyyy}-${mm}-${dd}`);
          setDatePickerVisible(false);
        }}
        onClose={() => setDatePickerVisible(false)}
        title="Select Work Order Date"
      />

      {/* WIREFRAME X4 ACCEPT CONFIRMATION MODAL */}
      <AcceptConfirmationModal
        visible={Boolean(acceptModalRequest)}
        request={acceptModalRequest}
        conflict={
          acceptModalRequest
            ? conflicts.find(c => !c.resolved) || null
            : null
        }
        onClose={() => setAcceptModalRequest(null)}
        onConfirmAccept={handleConfirmAcceptModal}
      />

      {/* WIREFRAME X5 COUNTER-OFFER MODAL */}
      <CounterOfferModal
        visible={Boolean(counterModalRequest)}
        request={counterModalRequest}
        onClose={() => setCounterModalRequest(null)}
        onSubmitCounter={handleConfirmCounterModal}
      />

      {/* WIREFRAME X6 DECLINE REASON MODAL */}
      <DeclineReasonModal
        visible={Boolean(declineModalRequest)}
        request={declineModalRequest}
        onClose={() => setDeclineModalRequest(null)}
        onConfirmDecline={handleConfirmDeclineModal}
      />

      {/* WIREFRAME X2 BOOKING DETAIL DRAWER */}
      <BookingDetailDrawer
        visible={Boolean(drawerBooking)}
        booking={drawerBooking}
        role={user?.role === 'admin' ? 'provider' : 'requester'}
        onClose={() => setDrawerBooking(null)}
        onMessage={b => {
          setThreadContextCode(`BK-${b.id.substring(0, 4).toUpperCase()}`);
          setThreadPartyA(user?.name || 'Your Team');
          setThreadPartyB(b.partnerId || 'BrightAV Services');
          setThreadVisible(true);
        }}
        onCancelBooking={async id => {
          await calendarApi.cancelBooking(id);
          toastRef.current?.show({ message: 'Booking cancelled.', type: 'info' });
          setDrawerBooking(null);
          if (user) await refreshRequests(user.id);
        }}
      />

      {/* WIREFRAME X3 PROVIDER PROFILE DRAWER */}
      <ProviderProfileDrawer
        visible={Boolean(drawerProvider)}
        provider={drawerProvider}
        onClose={() => setDrawerProvider(null)}
        onRequestQuote={prov => {
          setTargetProvider(prov.name);
          setServiceName(prov.category);
          setCreateModalVisible(true);
          setDrawerProvider(null);
        }}
      />

      {/* WIREFRAME X12 CONTEXTUAL MESSAGE THREAD PANE */}
      <MessageThreadPane
        visible={threadVisible}
        contextCode={threadContextCode}
        partyA={threadPartyA}
        partyB={threadPartyB}
        onClose={() => setThreadVisible(false)}
        onSendStructuredProposal={text => {
          toastRef.current?.show({
            message: `Structured change proposal recorded: "${text.substring(0, 30)}..."`,
            type: 'success',
          });
        }}
      />

      {/* NON-BLOCKING TOAST FEEDBACK */}
      <Toast ref={toastRef} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F4F8',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 60,
    maxWidth: 860,
    width: '100%',
    alignSelf: 'center',
  },

  /* HERO CARD */
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
  },
  heroTextCol: {
    flex: 1,
    minWidth: 260,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  activePillBadge: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activePillBadgeText: {
    color: '#1A2232',
    fontSize: 12,
    fontWeight: '700',
  },
  rewardTierNote: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A2232',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  heroCreateButton: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  heroCreateButtonText: {
    color: '#1A2232',
    fontSize: 14,
    fontWeight: '700',
  },

  /* TAB BAR */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabButtonTextActive: {
    color: '#1A2232',
    fontWeight: '700',
  },

  /* FILTER PILLS */
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#1A2232',
    borderColor: '#1A2232',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  categoryFilterScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  catFilterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  catFilterPillActive: {
    backgroundColor: '#F5A623',
    borderColor: '#F5A623',
  },
  catFilterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  catFilterPillTextActive: {
    color: '#1A2232',
    fontWeight: '700',
  },

  /* RESULTS & VIEW MODE TOGGLE */
  resultsHeaderRow: {
    paddingHorizontal: 4,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  resultsCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  viewModeToggleRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  viewModeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  viewModeBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  viewModeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  viewModeBtnTextActive: {
    color: '#1A202C',
    fontWeight: '700',
  },

  /* LIST CARDS */
  cardsList: {
    gap: 14,
  },
  cardsListMultiColumn: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  noticeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  noticeCardTablet: {
    width: '48.5%',
  },
  noticeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeOpen: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  statusBadgeAccepted: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusBadgeRejected: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextOpen: {
    color: '#D97706',
  },
  statusTextAccepted: {
    color: '#059669',
  },
  statusTextRejected: {
    color: '#DC2626',
  },
  noticeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A2232',
    marginBottom: 4,
  },
  noticeSubinfo: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 8,
  },
  scheduleRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 10,
  },
  scheduleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#334155',
  },
  noticeMessage: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  pricingBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 12,
  },
  priceLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A2232',
  },
  rewardBox: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(245, 166, 35, 0.3)',
  },
  rewardBoxText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  acceptButton: {
    flex: 2,
    backgroundColor: '#1A2232',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '700',
  },
  counterButton: {
    flex: 1.5,
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderWidth: 1,
    borderColor: '#F5A623',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  counterButtonText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '700',
  },
  declineButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  declineButtonText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
  bookedNotice: {
    marginTop: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  bookedNoticeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },

  /* EMPTY STATES */
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A2232',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 380,
    marginBottom: 16,
  },
  emptyActionButton: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyActionButtonText: {
    color: '#1A2232',
    fontSize: 13,
    fontWeight: '700',
  },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalScroll: {
    maxHeight: '90%',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  modalGrabBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A2232',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 16,
  },
  fieldSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  templateScroll: {
    marginBottom: 16,
  },
  templateChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  templateChipActive: {
    backgroundColor: '#1A2232',
    borderColor: '#1A2232',
  },
  templateChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  templateChipTextActive: {
    color: '#F5A623',
  },
  categoryScroll: {
    marginTop: 4,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipActive: {
    backgroundColor: '#F5A623',
    borderColor: '#F5A623',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#475569',
  },
  categoryChipTextActive: {
    color: '#1A2232',
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1A2232',
  },
  textArea: {
    height: 72,
    textAlignVertical: 'top',
  },
  providerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginBottom: 6,
  },
  providerRowActive: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245, 166, 35, 0.08)',
  },
  providerRowText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  providerRowTextActive: {
    color: '#1A2232',
    fontWeight: '700',
  },
  providerCheck: {
    color: '#F5A623',
    fontWeight: '700',
    fontSize: 14,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  modalCancelBtnText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F5A623',
    alignItems: 'center',
  },
  modalSubmitBtnText: {
    color: '#1A2232',
    fontSize: 14,
    fontWeight: '700',
  },

  /* SERVICES GRID & SELECTOR */
  servicesGrid: {
    gap: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  serviceSelectCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  serviceSelectCardActive: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245, 166, 35, 0.08)',
  },
  serviceSelectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  serviceSelectName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A2232',
  },
  serviceSelectNameActive: {
    color: '#B45309',
  },
  serviceSelectBudget: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  serviceSelectBudgetActive: {
    color: '#B45309',
  },
  serviceSelectDesc: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 15,
  },

  /* DATE PICKER SELECTOR STYLES */
  dateLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  openPickerLink: {
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  openPickerLinkText: {
    fontSize: 12,
    color: '#D97706',
    fontWeight: '700',
  },
  dateSelectorCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  dateSelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateIcon: {
    fontSize: 18,
  },
  dateSelectedMain: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A2232',
  },
  dateSelectedSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  changeDatePill: {
    backgroundColor: '#1A2232',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  changeDatePillText: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '700',
  },
  quickPresetsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  quickPresetChip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 6,
  },
  quickPresetChipActive: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F5A623',
  },
  quickPresetText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  quickPresetTextActive: {
    color: '#B45309',
    fontWeight: '700',
  },

  /* KEYWORD SEARCH BAR */
  searchBar: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A2232',
    padding: 0,
  },
  searchClearBtn: {
    padding: 4,
  },
  searchClearText: {
    fontSize: 16,
    color: '#94A3B8',
    fontWeight: '700',
  },

  /* WORK ORDER STATUS PIPELINE */
  statusPipeline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignSelf: 'flex-start',
  },
  statusPipelineStep: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  statusPipelineStepActive: {
    backgroundColor: '#1A2232',
  },
  statusPipelineStepRejected: {
    backgroundColor: '#FEE2E2',
  },
  statusPipelineStepText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPipelineArrow: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '700',
  },
});
