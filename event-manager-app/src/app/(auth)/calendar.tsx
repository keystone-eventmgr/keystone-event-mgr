/**
 * Calendar Screen - Apple Human Interface Design Inspired
 * Interactive Month Grid + 24-Hour Schedule Timeline
 * + Daily Service Requests & Work Orders Dispatch
 */
import { Text, View, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, Alert, Platform } from 'react-native';
import { Stack, router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { calendarApi } from '@/lib/calendar';
import { requestsApi } from '@/lib/requests';
import type { AvailabilitySlot, Booking, ServiceRequest, User } from '@/types';
import { useReferralSystem } from '@/lib/referral-hook';
import { getAuth, mockUsers } from '@/lib/auth';
import { EVENT_SERVICE_CATEGORIES, servicesCatalog } from '@/lib/services';
import { conflictsApi, type ConflictRecord, type ConflictResolutionChoice } from '@/lib/conflicts';
import { dbCrud } from '@/lib/supabase-crud';
import { ConflictResolverDrawer } from '@/components/ConflictResolverDrawer';
import { DayPopover } from '@/components/DayPopover';
import { BookingDetailDrawer } from '@/components/BookingDetailDrawer';
import { MessageThreadPane } from '@/components/MessageThreadPane';
import { CalendarMapGuide } from '@/components/CalendarMapGuide';
import { CalendarEntriesBoard } from '@/components/CalendarEntriesBoard';
import DatePickerModal from '@/components/DatePickerModal';
import {
  getSystemToday,
  getLastAppointmentDate,
  CALENDAR_VIEW_OPTIONS,
  type CalendarViewMode,
  isPastCalendarDate,
  getDateRangeForView,
  buildRangeEntries,
  normalizeDateStart,
} from '@/lib/calendar-views';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import type { TranslationKey } from '@/lib/i18n';
import {
  getCalendarQueryState,
  getSelectedDate as getSharedSelectedDate,
  invalidateAndRefetchDate,
  loadCalendarSnapshot,
  setSelectedDate as setSharedSelectedDate,
  subscribeCalendarCache,
  type ResourceCategory,
} from '@/lib/canonical-store';
import {
  findBestFitSlots,
  getOperationalStatusBadge,
  groupEventsByResource,
} from '@/lib/operational-calendar';

const POPULAR_WORK_ORDERS = [
  'Event Planning',
  'Venue Management',
  'Catering Services',
  'Audiovisual (AV) Services',
  'Photography & Videography',
  'Security Services',
  'Event Marketing & Promotion',
  'Teardown & Demobilization',
];

const VENDOR_PROVIDERS = [
  'Broadcast to All Network Providers',
  'Apex Strategy & Event Planning',
  'GrandSpace Venue & Staging',
  'Grand Gourmet Catering & Bar',
  'SoundMaster Audio Equipment',
  'StreamCast 4K Live Broadcast',
  'Headline Entertainment & Talent',
  'PhotoSnap Studios & Media',
  'FastPass Registration & Ops',
  'Elite Event Security & Logistics',
  'BrandReach Marketing & Sponsors',
  'CleanWrap Teardown & Evaluation',
];

const toFastDateKey = (d: Date | string | number): string => {
  const dt = d instanceof Date ? d : new Date(d);
  return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
};

const isSameDay = (d1: Date | string | number, d2: Date | string | number) => {
  const date1 = d1 instanceof Date ? d1 : new Date(d1);
  const date2 = d2 instanceof Date ? d2 : new Date(d2);
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

export default function CalendarScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, localizeStatus, localizeCategory, formatDate, formatMonthYear, weekdays, tl } = useTranslation();
  const [user] = useState<User | null>(() => getAuth.getCurrentUser() || mockUsers[0]);
  const { calculateCommission, rewardRate } = useReferralSystem(user?.id || 'user-001');

  // Live Global System Date as per Region
  const systemToday = useMemo(() => getSystemToday(), []);

  // Month & Date Navigation State
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const t = getSystemToday();
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<Date>(() => getSystemToday());

  const params = useLocalSearchParams<{ mode?: string; bookingId?: string }>();
  const bookingId = params?.bookingId;

  // Primary View Mode: 'calendar' (schedule & views) | 'map' (interactive venue navigator)
  const primaryTab: 'calendar' | 'map' = params?.mode === 'map' ? 'map' : 'calendar';

  // View Mode: 'today' | 'week' | 'month' (default) | 'full_list' | 'date_range'
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');

  // Date Range state for 'Select From Date – To Date'
  const [fromDate, setFromDate] = useState<Date>(() => getSystemToday());
  const [toDate, setToDate] = useState<Date>(() => {
    const t = getSystemToday();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate() + 6);
  });
  const [datePickerTarget, setDatePickerTarget] = useState<'from' | 'to' | null>(null);
  const [includePastHistory, setIncludePastHistory] = useState<boolean>(false);

  const isPastSelected = useMemo(
    () => isPastCalendarDate(selectedDate, systemToday),
    [selectedDate, systemToday]
  );

  // View Filter: 'all' (24 hours) or 'business' (8 AM to 8 PM)
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'business'>('all');

  // Active Tab for Selected Date Focus: 'timeline' | 'requests' | 'work_orders'
  const [dayFocusTab, setDayFocusTab] = useState<'timeline' | 'requests' | 'work_orders'>('timeline');

  // Data State (initialized synchronously from local snapshot to prevent empty 0-count flash)
  const initialSnapshot = useMemo(
    () => dbCrud.getLocalCalendarSnapshot(user?.id || 'user-001'),
    [user?.id]
  );
  const [slots, setSlots] = useState<AvailabilitySlot[]>(() => initialSnapshot.availability);
  const [bookings, setBookings] = useState<Booking[]>(() => initialSnapshot.bookings);
  const bookingsRef = useRef<Booking[]>(bookings);
  useEffect(() => {
    bookingsRef.current = bookings;
  }, [bookings]);
  const [requests, setRequests] = useState<ServiceRequest[]>(() => initialSnapshot.requests);
  const [conflicts, setConflicts] = useState<ConflictRecord[]>(() => initialSnapshot.conflicts);
  const [loading, setLoading] = useState(true);
  const [canonicalQuery, setCanonicalQuery] = useState(getCalendarQueryState());
  const [opsSurface, setOpsSurface] = useState<'schedule' | 'resources' | 'best_fit'>('schedule');
  const [selectedResourceTab, setSelectedResourceTab] = useState<ResourceCategory>('people');

  const groupedResources = useMemo(
    () =>
      canonicalQuery.snapshot
        ? groupEventsByResource(canonicalQuery.snapshot.events, selectedResourceTab)
        : null,
    [canonicalQuery.snapshot, selectedResourceTab]
  );

  const bestFitSuggestions = useMemo(
    () =>
      canonicalQuery.snapshot
        ? findBestFitSlots(canonicalQuery.snapshot.requests, canonicalQuery.snapshot.availability)
        : [],
    [canonicalQuery.snapshot]
  );

  // Wireframe X1 Conflict Drawer State
  const [selectedConflict, setSelectedConflict] = useState<ConflictRecord | null>(null);
  const [conflictDrawerVisible, setConflictDrawerVisible] = useState(false);

  // Wireframe X9 Day Popover State
  const [popoverVisible, setPopoverVisible] = useState(false);
  const [popoverDate, setPopoverDate] = useState<Date | null>(null);

  // Wireframe X2 Booking Detail Drawer & X12 Message Thread States
  const [drawerBooking, setDrawerBooking] = useState<Booking | null>(null);
  const [threadVisible, setThreadVisible] = useState(false);
  const [threadContextCode, setThreadContextCode] = useState('BK-2041');
  const [threadPartyA, setThreadPartyA] = useState('Your Team');
  const [threadPartyB, setThreadPartyB] = useState('Vendor Partner');

  // Booking Modal States
  const [activeModal, setActiveModal] = useState<'book' | 'details' | 'work_order' | null>(null);
  const [targetHour, setTargetHour] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [serviceAmount, setServiceAmount] = useState('200');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Mobile Auto-Scroll & Web Right-Click / Hour Action Popup States
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const dayScheduleYRef = useRef<number>(0);
  const [contextMenuDate, setContextMenuDate] = useState<Date | null>(null);
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [hourActionTarget, setHourActionTarget] = useState<{
    startTime: string;
    endTime: string;
    label12h: string;
    booking?: Booking;
    slot?: AvailabilitySlot;
  } | null>(null);

  // Always default to Month View & current global system date whenever users open or return to Calendar.
  // If opened via notification/ICS deep link (?bookingId=...), jump to that booking's date and open its drawer.
  useFocusEffect(
    useCallback(() => {
      if (bookingId) {
        const target = bookingsRef.current.find((b) => b.id === bookingId);
        if (target) {
          const bDate = target.date instanceof Date ? target.date : new Date(target.date);
          setViewMode('month');
          setSelectedDate(bDate);
          setCurrentMonth(new Date(bDate.getFullYear(), bDate.getMonth(), 1));
          setSelectedBooking(target);
          setDrawerBooking(target);
          return;
        }
      }
      const today = getSystemToday();
      setViewMode('month');
      setSelectedDate(today);
      setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    }, [bookingId])
  );

  const handleSelectCalendarDate = useCallback(
    (date: Date) => {
      setSelectedDate(date);
      if (isMobile) {
        setTimeout(() => {
          scrollViewRef.current?.scrollTo({
            y: Math.max(0, dayScheduleYRef.current - 12),
            animated: true,
          });
        }, 80);
      }
    },
    [isMobile]
  );

  // Work Order Creation States
  const [woServiceName, setWoServiceName] = useState('Event Planning');
  const [woCategory, setWoCategory] = useState('Planning & Strategy');
  const [woTargetProvider, setWoTargetProvider] = useState(VENDOR_PROVIDERS[0]);
  const [woStartTime, setWoStartTime] = useState('14:00');
  const [woEndTime, setWoEndTime] = useState('17:00');
  const [woBudget, setWoBudget] = useState('500');
  const [woNotes, setWoNotes] = useState('Scheduling, vendor coordination, timeline management, and milestone tracking.');

  // Load Availability, Bookings, Requests and Conflicts
  const refreshData = useCallback(async (userId: string) => {
    try {
      const [availData, bookingsData, requestsData, conflictData] = await Promise.all([
        calendarApi.getAvailability(userId),
        calendarApi.getBookings(userId),
        requestsApi.getAllRequests(userId),
        conflictsApi.getConflicts(),
      ]);
      setSlots(availData);
      setBookings(bookingsData);
      setRequests(requestsData);
      setConflicts(conflictData);
    } catch (e) {
      console.error('Failed to load calendar data', e);
    }
  }, []);

  // Initial hydration once per user session (never re-runs on date click)
  useEffect(() => {
    const activeUserId = user?.id || 'user-001';
    let isMounted = true;
    Promise.all([
      calendarApi.getAvailability(activeUserId),
      calendarApi.getBookings(activeUserId),
      requestsApi.getAllRequests(activeUserId),
      conflictsApi.getConflicts(),
    ])
      .then(([availData, bookingsData, requestsData, conflictData]) => {
        if (isMounted) {
          setSlots(availData);
          setBookings(bookingsData);
          setRequests(requestsData);
          setConflicts(conflictData);
          setLoading(false);
        }
      })
      .catch(e => {
        console.error('Failed to initialize calendar data', e);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Canonical snapshot sync for selectedDate (instant from in-memory cache after first load)
  const selectedIso = useMemo(
    () =>
      `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`,
    [selectedDate]
  );

  useEffect(() => {
    let isMounted = true;
    const unsubCache = subscribeCalendarCache(() => {
      if (!isMounted) return;
      const next = getCalendarQueryState();
      setCanonicalQuery((prev) => {
        if (
          prev.status === next.status &&
          prev.lastUpdatedAt === next.lastUpdatedAt &&
          prev.snapshot?.selectedDate === next.snapshot?.selectedDate
        ) {
          return prev;
        }
        return { ...next };
      });
    });

    setSharedSelectedDate(selectedIso);
    void loadCalendarSnapshot(selectedIso);

    return () => {
      isMounted = false;
      unsubCache();
    };
  }, [selectedIso]);

  // Web keyboard shortcuts: ArrowLeft/Right (prev/next day), T (Today), M/W/D (views), N (New booking/work order)
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      typeof window === 'undefined' ||
      typeof window.addEventListener !== 'function'
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') {
        setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() - 1));
      } else if (e.key === 'ArrowRight') {
        setSelectedDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 1));
      } else if (e.key.toLowerCase() === 't') {
        const t = getSystemToday();
        setSelectedDate(t);
        setCurrentMonth(new Date(t.getFullYear(), t.getMonth(), 1));
      } else if (e.key.toLowerCase() === 'd') {
        setViewMode('today');
      } else if (e.key.toLowerCase() === 'w') {
        setViewMode('week');
      } else if (e.key.toLowerCase() === 'm') {
        setViewMode('month');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      if (typeof window.removeEventListener === 'function') {
        window.removeEventListener('keydown', onKeyDown);
      }
    };
  }, []);

  // Single O(N) date index for month grid cells to prevent JS-thread freezes on Android
  const calendarDateIndex = useMemo(() => {
    const bookedKeys = new Set<string>();
    const slotKeys = new Set<string>();
    const pendingKeys = new Set<string>();
    const workOrderKeys = new Set<string>();

    for (let i = 0; i < bookings.length; i++) {
      const b = bookings[i];
      if (b.status !== 'cancelled') bookedKeys.add(toFastDateKey(b.date));
    }
    for (let i = 0; i < slots.length; i++) {
      slotKeys.add(toFastDateKey(slots[i].date));
    }
    for (let i = 0; i < requests.length; i++) {
      const r = requests[i];
      const key = toFastDateKey(r.date);
      if (r.status === 'open') pendingKeys.add(key);
      if (r.type === 'work_order') workOrderKeys.add(key);
    }

    return { bookedKeys, slotKeys, pendingKeys, workOrderKeys };
  }, [bookings, slots, requests]);

  // Calendar Month Days Calculation — O(42) Set lookups
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const { bookedKeys, slotKeys, pendingKeys, workOrderKeys } = calendarDateIndex;

    const pushDay = (
      list: {
        date: Date;
        isCurrentMonth: boolean;
        dayNumber: number;
        hasAvailability: boolean;
        hasBookings: boolean;
        hasPendingRequests: boolean;
        hasWorkOrders: boolean;
        hasAppointments: boolean;
      }[],
      date: Date,
      dayNumber: number,
      isCurrentMonth: boolean
    ) => {
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const hasBookings = bookedKeys.has(key);
      const hasPendingRequests = pendingKeys.has(key);
      const hasWorkOrders = workOrderKeys.has(key);
      list.push({
        date,
        isCurrentMonth,
        dayNumber,
        hasAvailability: slotKeys.has(key),
        hasBookings,
        hasPendingRequests,
        hasWorkOrders,
        hasAppointments: hasBookings || hasPendingRequests || hasWorkOrders,
      });
    };

    const days: {
      date: Date;
      isCurrentMonth: boolean;
      dayNumber: number;
      hasAvailability: boolean;
      hasBookings: boolean;
      hasPendingRequests: boolean;
      hasWorkOrders: boolean;
      hasAppointments: boolean;
    }[] = [];

    // Leading days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      pushDay(days, new Date(year, month - 1, day), day, false);
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      pushDay(days, new Date(year, month, day), day, true);
    }

    // Trailing days to fill grid
    const remainingCells = (7 - (days.length % 7)) % 7;
    for (let day = 1; day <= remainingCells; day++) {
      pushDay(days, new Date(year, month + 1, day), day, false);
    }

    return days;
  }, [currentMonth, calendarDateIndex]);

  // Group calendarDays into 7-day week rows so Week mode can highlight the active week with a box
  const calendarWeeks = useMemo(() => {
    const weeks: (typeof calendarDays)[] = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      weeks.push(calendarDays.slice(i, i + 7));
    }
    return weeks;
  }, [calendarDays]);

  // Selected Day's Requests and Work Orders
  const selectedDayIncomingRequests = useMemo(() => {
    return requests.filter(r => isSameDay(r.date, selectedDate) && r.type !== 'work_order');
  }, [requests, selectedDate]);

  const selectedDayWorkOrders = useMemo(() => {
    return requests.filter(r => isSameDay(r.date, selectedDate) && r.type === 'work_order');
  }, [requests, selectedDate]);

  // Selected Day's Bookings and Slots
  const selectedDayBookings = useMemo(() => {
    return bookings.filter(b => isSameDay(b.date, selectedDate) && b.status !== 'cancelled');
  }, [bookings, selectedDate]);

  const selectedDaySlots = useMemo(() => {
    return slots.filter(s => isSameDay(s.date, selectedDate));
  }, [slots, selectedDate]);

  // 24 Hours Array
  const hoursList = useMemo(() => {
    const list = Array.from({ length: 24 }, (_, i) => {
      const hourStr = i.toString().padStart(2, '0');
      const nextHourStr = (i + 1).toString().padStart(2, '0');
      const label12h = i === 0 ? '12 AM' : i < 12 ? `${i} AM` : i === 12 ? '12 PM' : `${i - 12} PM`;
      return {
        hourNumber: i,
        startTime: `${hourStr}:00`,
        endTime: `${nextHourStr}:00`,
        label12h,
      };
    });

    if (timelineFilter === 'business') {
      return list.filter(h => h.hourNumber >= 8 && h.hourNumber <= 20);
    }
    return list;
  }, [timelineFilter]);

  // Month navigation handlers
  const handlePrevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleJumpToday = () => {
    const today = getSystemToday();
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  // Timeline interaction handlers
  const handleOpenBookingModal = (hour: string) => {
    if (isPastSelected) return;
    setTargetHour(hour);
    setClientName('');
    setServiceAmount('200');
    setActiveModal('book');
  };

  const handleOpenWorkOrderModal = () => {
    if (isPastSelected) return;
    setActiveModal('work_order');
  };

  const handleConfirmBooking = async () => {
    if (!targetHour || !user) return;
    const amountNum = parseFloat(serviceAmount) || 200;
    const startHourNum = parseInt(targetHour.split(':')[0], 10);
    const endHourStr = `${(startHourNum + 1).toString().padStart(2, '0')}:00`;

    try {
      await calendarApi.createBooking({
        providerId: user.id,
        partnerId: clientName.trim() || 'Direct Client',
        date: selectedDate,
        startTime: targetHour,
        endTime: endHourStr,
        totalAmount: amountNum,
      });

      const commission = calculateCommission(amountNum);
      Alert.alert(
        tl('Booking Confirmed'),
        `${tl('Successfully booked for')} ${targetHour} - ${endHourStr}.\n${tl('Earned')} +$${commission.toFixed(2)} ${tl('referral bonus!')}`
      );
      setActiveModal(null);
      await refreshData(user.id);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : tl('Could not create booking');
      Alert.alert(tl('Booking Notice'), tl(message));
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!user) return;
    try {
      await calendarApi.cancelBooking(bookingId);
      Alert.alert(tl('Booking Cancelled'), tl('The slot is now available.'));
      setActiveModal(null);
      await refreshData(user.id);
    } catch {
      Alert.alert(tl('Error'), tl('Failed to cancel booking.'));
    }
  };

  const handleToggleAvailability = async (hour: string) => {
    if (!user || isPastSelected) return;
    const hourNum = parseInt(hour.split(':')[0], 10);
    const endHourStr = `${(hourNum + 1).toString().padStart(2, '0')}:00`;

    const existingSlot = selectedDaySlots.find(s => {
      const sH = parseInt(s.startTime.split(':')[0], 10);
      const eH = parseInt(s.endTime.split(':')[0], 10);
      return hourNum >= sH && hourNum < eH;
    });

    if (existingSlot) {
      await calendarApi.removeAvailabilitySlot(user.id, existingSlot);
    } else {
      await calendarApi.addAvailabilitySlot(user.id, {
        date: selectedDate,
        startTime: hour,
        endTime: endHourStr,
      });
    }
    await refreshData(user.id);
  };

  // SERVICE REQUEST WORKFLOW HANDLERS
  const handleAcceptRequest = async (request: ServiceRequest) => {
    if (!user || isPastSelected) return;
    try {
      // 1. Create calendar booking for this accepted service request
      let createdBookingId: string | undefined;
      if (request.startTime && request.endTime) {
        const booking = await calendarApi.createBooking({
          providerId: user.id,
          partnerId: request.requesterId,
          date: request.date,
          startTime: request.startTime,
          endTime: request.endTime,
          totalAmount: request.estimatedAmount,
        });
        createdBookingId = booking.id;
      }

      // 2. Mark request as accepted in requestsApi
      await requestsApi.respondToRequest(request.id, 'accept', createdBookingId);

      const bonus = calculateCommission(request.estimatedAmount);
      Alert.alert(
        tl('Request Accepted'),
        `${tl('Scheduled')} "${request.serviceName}" for ${request.startTime} - ${request.endTime}.\n${tl('Earned')} +$${bonus.toFixed(2)} ${tl('referral reward credit!')}`
      );
      await refreshData(user.id);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : tl('Could not accept request');
      Alert.alert(tl('Scheduling Notice'), tl(message));
    }
  };

  const handleRejectRequest = async (request: ServiceRequest) => {
    if (!user || isPastSelected) return;
    try {
      await requestsApi.respondToRequest(request.id, 'reject');
      Alert.alert(tl('Request Declined'), `${tl('Declined request from')} ${request.requesterId}`);
      await refreshData(user.id);
    } catch {
      Alert.alert(tl('Error'), tl('Failed to decline request'));
    }
  };

  // WORK ORDER DISPATCH HANDLER
  const handleDispatchWorkOrder = async () => {
    if (!user || isPastSelected) return;
    if (!woServiceName.trim()) {
      Alert.alert(tl('Missing Field'), tl('Please provide a service title for your work order.'));
      return;
    }

    try {
      const budgetNum = parseFloat(woBudget) || 300;
      await requestsApi.createWorkOrder({
        providerId: woTargetProvider,
        requesterId: user.name || 'Alex Partner',
        serviceName: woServiceName.trim(),
        category: woCategory,
        date: selectedDate,
        startTime: woStartTime,
        endTime: woEndTime,
        estimatedAmount: budgetNum,
        message: woNotes.trim() || `Dispatched service work order for ${selectedDate.toDateString()}`,
      });

      Alert.alert(
        tl('Work Order Dispatched'),
        `${tl('Successfully placed work order for')} "${woServiceName}" on ${formatDate(selectedDate)}.`
      );
      setActiveModal(null);
      setDayFocusTab('work_orders');
      await refreshData(user.id);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : tl('Could not dispatch work order');
      Alert.alert(tl('Error'), tl(message));
    }
  };

  // Helpers (Regional Locale Formatting)
  const formatMonthTitle = (date: Date) => {
    return formatMonthYear(date);
  };

  const formatSelectedDateFull = (date: Date) => {
    return formatDate(date);
  };

  // Top Conflict Banner for Wireframe R1/X1
  const topConflict = useMemo(() => {
    return conflicts.find(c => !c.resolved) || null;
  }, [conflicts]);

  const handleResolveConflict = async (
    conflictId: string,
    choice: ConflictResolutionChoice
  ) => {
    try {
      await conflictsApi.resolveConflict(conflictId, choice);
      Alert.alert(
        tl('Conflict Resolved'),
        choice === 'move_internal'
          ? tl('Internal rehearsal moved to 13:00–14:00.')
          : choice === 'ask_proposal'
          ? tl('Delivery proposal request sent to provider.')
          : tl('Flagged (!) on calendar as acknowledged overlap.')
      );
      if (user) await refreshData(user.id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : tl('Failed to resolve conflict');
      Alert.alert(tl('Resolution Error'), tl(msg));
    }
  };

  const popoverBookings = useMemo(() => {
    if (!popoverDate) return [];
    return bookings.filter(b => isSameDay(b.date, popoverDate) && b.status !== 'cancelled');
  }, [bookings, popoverDate]);

  const popoverRequests = useMemo(() => {
    if (!popoverDate) return [];
    return requests.filter(r => isSameDay(r.date, popoverDate) && r.status !== 'rejected');
  }, [requests, popoverDate]);

  const popoverConflict = useMemo(() => {
    if (!popoverDate) return undefined;
    return conflicts.find(c => isSameDay(c.date, popoverDate) && !c.resolved);
  }, [conflicts, popoverDate]);

  const lastAppointmentDate = useMemo(
    () => getLastAppointmentDate(bookings, requests, systemToday),
    [bookings, requests, systemToday]
  );

  const activeRange = useMemo(
    () =>
      getDateRangeForView(
        viewMode,
        fromDate,
        toDate,
        systemToday,
        lastAppointmentDate
      ),
    [viewMode, fromDate, toDate, systemToday, lastAppointmentDate]
  );

  const rangeDays = useMemo(() => {
    if (viewMode === 'month') return [];
    return buildRangeEntries(
      activeRange.start,
      activeRange.end,
      bookings,
      slots,
      requests,
      conflicts,
      {
        onlyWithEntries: viewMode === 'full_list',
        includePastInFullList: viewMode === 'full_list' && includePastHistory,
      }
    );
  }, [viewMode, activeRange, bookings, slots, requests, conflicts, includePastHistory]);

  const commissionPreview = calculateCommission(parseFloat(serviceAmount) || 200);

  return (
    <View style={styles.outerContainer}>
      <Stack.Screen options={{ title: tl('My Calendar & Locations') }} />

      {/* FROZEN / PINNED ACCESSIBLE NAVIGATION HEADER (CENTRE-ALIGNED 5 VIEW OPTIONS) */}
      <View style={styles.frozenHeaderBar}>
        <View style={styles.frozenHeaderInner}>
          {primaryTab === 'calendar' ? (
            <View style={styles.viewModeSwitcher}>
              {CALENDAR_VIEW_OPTIONS.map((opt) => {
                const isActive = viewMode === opt.key;
                const viewKeyMap: Record<CalendarViewMode, TranslationKey> = {
                  today: 'calendar.today',
                  week: 'calendar.week',
                  month: 'calendar.month',
                  full_list: 'calendar.fullList',
                  date_range: 'calendar.dateRange',
                };
                const viewLabel = t(viewKeyMap[opt.key]);
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.viewModePill, isActive && styles.viewModePillActive]}
                    onPress={() => {
                      const sysToday = getSystemToday();
                      setSelectedDate(sysToday);
                      setCurrentMonth(new Date(sysToday.getFullYear(), sysToday.getMonth(), 1));
                      setViewMode(opt.key);
                    }}
                    accessibilityLabel={viewLabel}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                  >
                    <Text style={[styles.viewModePillText, isActive && styles.viewModePillTextActive]}>
                      {viewLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.mapActivePill}>
              <Text style={styles.mapActivePillText}>📍 {t('calendar.liveMap')}</Text>
            </View>
          )}
        </View>

        {/* OPERATIONAL STATUS, HYDRATION & SURFACE BAR */}
        {primaryTab === 'calendar' && (
          <View style={styles.opsBar}>
            <View style={styles.opsTabGroup}>
              {[
                { key: 'schedule' as const, label: `📅 ${t('calendar.schedule')}` },
                { key: 'resources' as const, label: `👥 ${t('calendar.resources')}` },
                { key: 'best_fit' as const, label: `✨ ${t('calendar.openSlotsFit')}` },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.opsTabPill, opsSurface === tab.key && styles.opsTabPillActive]}
                  onPress={() => setOpsSurface(tab.key)}
                >
                  <Text style={[styles.opsTabText, opsSurface === tab.key && styles.opsTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.opsMetaGroup}>
              <View style={styles.tzPill}>
                <Text style={styles.tzPillText}>🕒 {tl('Asia/Kolkata (IST)')}</Text>
              </View>
              <Text style={styles.lastUpdatedText}>
                {canonicalQuery.lastUpdatedAt
                  ? `${t('common.updated')} ${new Date(canonicalQuery.lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : t('common.loading')}
              </Text>
              <TouchableOpacity
                style={styles.refreshBtn}
                onPress={() => void invalidateAndRefetchDate(getSharedSelectedDate())}
              >
                <Text style={styles.refreshBtnText}>🔄</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* SKELETON / RETRY STATES (Never render 0 bookings before first complete response) */}
      {loading && !canonicalQuery.snapshot && (
        <View style={styles.skeletonBanner}>
          <Text style={styles.skeletonTitle}>{t('calendar.hydrating')}</Text>
          <View style={styles.skeletonBar} />
          <View style={[styles.skeletonBar, { width: '68%' }]} />
        </View>
      )}

      {canonicalQuery.status === 'error' && (
        <View style={styles.retryBanner}>
          <Text style={styles.retryText}>⚠️ {canonicalQuery.error ? tl(canonicalQuery.error) : tl('Calendar query failed.')}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => void invalidateAndRefetchDate(getSharedSelectedDate())}
          >
            <Text style={styles.retryBtnText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* OPERATIONAL RESOURCE VIEW OR BEST FIT VIEW */}
      {primaryTab === 'calendar' && opsSurface === 'resources' && groupedResources && (
        <ScrollView style={styles.container} contentContainerStyle={styles.opsPanel}>
          <View style={styles.opsTabGroup}>
            {(['people', 'equipment', 'vehicles', 'vendors'] as ResourceCategory[]).map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.opsTabPill, selectedResourceTab === cat && styles.opsTabPillActive]}
                onPress={() => setSelectedResourceTab(cat)}
              >
                <Text style={[styles.opsTabText, selectedResourceTab === cat && styles.opsTabTextActive]}>
                  {t(`calendar.${cat}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.opsCardsGrid}>
            {groupedResources[selectedResourceTab].map((ev) => {
              const badge = getOperationalStatusBadge(ev.status);
              return (
                <View key={ev.eventId} style={styles.opsResourceCard}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.opsCardTitle}>{ev.title}</Text>
                    <View style={[styles.opsStatusPill, { backgroundColor: badge.bg, borderColor: badge.border }]}>
                      <Text style={[styles.opsStatusText, { color: badge.text }]}>{localizeStatus(ev.status)}</Text>
                    </View>
                  </View>
                  <Text style={styles.opsCardMeta}>
                    {ev.date} · {ev.startTime}–{ev.endTime} ({ev.localTimezone}) · {t('calendar.assignee')}: {ev.assignedProviderOrTeam}
                  </Text>
                  <Text style={styles.opsCardMeta}>
                    🚗 {t('calendar.travel')}: {ev.travelMinutes}{t('calendar.min')} · ⏱️ {t('calendar.buffer')}: {ev.bufferMinutes}{t('calendar.min')} · 📍 {ev.venue}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {primaryTab === 'calendar' && opsSurface === 'best_fit' && canonicalQuery.snapshot && (
        <ScrollView style={styles.container} contentContainerStyle={styles.opsPanel}>
          <Text style={styles.opsCardTitle}>✨ {t('calendar.bestFitTitle')}</Text>
          <View style={styles.opsCardsGrid}>
            {bestFitSuggestions.map((sug) => (
              <View key={sug.requestId} style={styles.opsResourceCard}>
                <Text style={styles.opsCardTitle}>{sug.requestTitle}</Text>
                <Text style={styles.opsCardMeta}>
                  {t('calendar.bestFit')}: {sug.date} · {sug.startTime}–{sug.endTime} ({tl(sug.slotLabel)}) · {t('calendar.fitScore')} {sug.fitScore}%
                </Text>
                <Text style={styles.opsCardMeta}>{tl(sug.reason)}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {(primaryTab !== 'calendar' || opsSurface === 'schedule') && (
      <ScrollView
        ref={scrollViewRef}
        style={styles.container}
        contentContainerStyle={[styles.contentContainer, isMobile && { paddingBottom: 90 }]}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={Platform.OS === 'android'}
      >
        {/* WIREFRAME R1 / X1 TOP CONFLICT ALERT BANNER */}
        {primaryTab === 'calendar' && topConflict && !topConflict.resolved && (
          <View style={styles.topConflictAlert}>
            <View style={styles.topConflictLeft}>
              <View style={styles.topConflictBadge}>
                <Text style={styles.topConflictBadgeText}>(!)</Text>
              </View>
              <Text style={styles.topConflictText}>
                {topConflict.dateString === '2026-12-15'
                  ? tl('Dec 15 — Catering delivery overlaps Keynote rehearsal 12:00–13:00.')
                  : `${topConflict.itemA.title} ${tl('overlaps')} ${topConflict.itemB.title}`}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.topConflictResolveBtn}
              onPress={() => {
                setSelectedConflict(topConflict);
                setConflictDrawerVisible(true);
              }}
            >
              <Text style={styles.topConflictResolveText}>{tl('Resolve')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {primaryTab === 'map' ? (
          <CalendarMapGuide
            onSelectEventDetails={() => {
              router.push('/(auth)/event-detail' as any);
            }}
          />
        ) : (
        <View style={[styles.calendarLayoutWrapper, isTablet && styles.calendarTabletDualPane]}>
          <View style={[styles.calendarLeftPane, isTablet && styles.calendarLeftPaneTablet]}>
            {/* APPLE-INSPIRED MINI CALENDAR CARD (VISIBLE ACROSS ALL 5 CALENDAR OPTIONS) */}
            <View style={[styles.monthCard, isMobile && styles.monthCardMobile]}>
        {/* Navigation Bar */}
        <View style={[styles.monthHeader, isMobile && styles.monthHeaderMobile]}>
          <Text style={[styles.monthTitle, isMobile && styles.monthTitleMobile]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMonthYear(currentMonth)}
          </Text>
          <View style={[styles.monthControls, isMobile && styles.monthControlsMobile]}>
            <TouchableOpacity style={[styles.todayButton, isMobile && styles.todayButtonMobile]} onPress={handleJumpToday}>
              <Text style={[styles.todayButtonText, isMobile && styles.todayButtonTextMobile]}>{t('calendar.today')}</Text>
            </TouchableOpacity>
            <Text style={[styles.yearTitle, isMobile && styles.yearTitleMobile]}>{currentMonth.getFullYear()}</Text>
            <TouchableOpacity style={[styles.navArrow, isMobile && styles.navArrowMobile]} onPress={handlePrevMonth} accessibilityLabel={tl('Previous month')}>
              <Text style={styles.navArrowText}>‹</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navArrow, isMobile && styles.navArrowMobile]} onPress={handleNextMonth} accessibilityLabel={tl('Next month')}>
              <Text style={styles.navArrowText}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Weekday Row */}
        <View style={styles.weekdaysRow}>
          {weekdays.map((day, idx) => (
            <Text key={`wd-${idx}`} style={styles.weekdayLabel}>{day}</Text>
          ))}
        </View>

        {/* Month Day Grid Grouped by Week Rows */}
        <View style={styles.daysGrid}>
          {calendarWeeks.map((week, weekIdx) => {
            return (
              <View key={`week-${weekIdx}`} style={styles.weekRow}>
                {week.map((item, index) => {
                  if (!item.isCurrentMonth) {
                    return <View key={`${weekIdx}-${index}`} style={styles.dayCell} />;
                  }

                  const isSelected = isSameDay(item.date, selectedDate);
                  const isToday = isSameDay(item.date, systemToday);
                  const isPastDay = isPastCalendarDate(item.date, systemToday);
                  const itemTime = normalizeDateStart(item.date).getTime();

                  // Monthly: rolling 30 calendar days [systemToday, systemToday + 29 days]
                  const isInRollingMonthBox =
                    viewMode === 'month' &&
                    itemTime >= activeRange.start.getTime() &&
                    itemTime <= activeRange.end.getTime();
                  const isMonthBoxStart = isInRollingMonthBox && (itemTime === activeRange.start.getTime() || index === 0);
                  const isMonthBoxEnd = isInRollingMonthBox && (itemTime === activeRange.end.getTime() || index === 6);

                  // Weekly: rolling 7 calendar days [systemToday, systemToday + 6 days]
                  const isInRollingWeekBox =
                    viewMode === 'week' &&
                    itemTime >= activeRange.start.getTime() &&
                    itemTime <= activeRange.end.getTime();
                  const isWeekBoxStart = isInRollingWeekBox && (itemTime === activeRange.start.getTime() || index === 0);
                  const isWeekBoxEnd = isInRollingWeekBox && (itemTime === activeRange.end.getTime() || index === 6);

                  // Full List: continuous marking box from systemToday through lastAppointmentDate across months
                  const fullListEnd = lastAppointmentDate ? lastAppointmentDate.getTime() : systemToday.getTime();
                  const isInFullListBox =
                    viewMode === 'full_list' &&
                    lastAppointmentDate !== null &&
                    itemTime >= systemToday.getTime() &&
                    itemTime <= fullListEnd;
                  const isFullListBoxStart = isInFullListBox && (itemTime === systemToday.getTime() || index === 0);
                  const isFullListBoxEnd = isInFullListBox && (itemTime === fullListEnd || index === 6);
                  const isFullListAppointmentDay = viewMode === 'full_list' && item.hasAppointments;

                  const isInDateRange =
                    viewMode === 'date_range' &&
                    itemTime >= activeRange.start.getTime() &&
                    itemTime <= activeRange.end.getTime();

                  const webContextProps =
                    Platform.OS === 'web'
                      ? {
                          onContextMenu: (e: any) => {
                            if (e?.preventDefault) e.preventDefault();
                            setSelectedDate(item.date);
                            const pageX = e?.nativeEvent?.pageX ?? e?.pageX ?? 160;
                            const pageY = e?.nativeEvent?.pageY ?? e?.pageY ?? 220;
                            setContextMenuPos({ x: pageX, y: pageY });
                            setContextMenuDate(item.date);
                          },
                        }
                      : {};

                  return (
                    <View key={`${weekIdx}-${index}`} style={styles.dayCellWrapper} {...webContextProps}>
                    <TouchableOpacity
                      style={[
                        styles.dayCell,
                        isPastDay && styles.dayCellPast,
                        isInRollingMonthBox && styles.dayCellMonthBox,
                        isMonthBoxStart && styles.dayCellBoxStart,
                        isMonthBoxEnd && styles.dayCellBoxEnd,
                        isInRollingWeekBox && styles.dayCellWeekBox,
                        isWeekBoxStart && styles.dayCellBoxStart,
                        isWeekBoxEnd && styles.dayCellBoxEnd,
                        isInFullListBox && styles.dayCellFullListBox,
                        isFullListBoxStart && styles.dayCellBoxStart,
                        isFullListBoxEnd && styles.dayCellBoxEnd,
                      ]}
                      onPress={() => {
                        if (isSelected && !isMobile) {
                          setPopoverDate(item.date);
                          setPopoverVisible(true);
                        } else {
                          handleSelectCalendarDate(item.date);
                        }
                      }}
                      onLongPress={() => {
                        setPopoverDate(item.date);
                        setPopoverVisible(true);
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={[
                        styles.dayNumberWrapper,
                        isFullListAppointmentDay && styles.dayNumberAppointmentHighlight,
                        isInDateRange && styles.dayNumberRangeHighlight,
                        isSelected && styles.dayNumberSelected,
                        (!isSelected && isToday) && styles.dayNumberToday,
                        isPastDay && !isSelected && !isFullListAppointmentDay && styles.dayNumberPast,
                      ]}>
                        <Text style={[
                          styles.dayText,
                          isPastDay && !isFullListAppointmentDay && styles.dayTextPast,
                          isFullListAppointmentDay && styles.dayTextAppointmentHighlight,
                          isSelected && styles.dayTextSelected,
                          (!isSelected && isToday) && styles.dayTextToday,
                        ]}>
                          {item.dayNumber}
                        </Text>
                      </View>

                      {isToday && <Text style={styles.todayLabel}>{tl('today')}</Text>}

                      {/* Dot Indicators */}
                      <View style={[styles.dotsContainer, isPastDay && !isFullListAppointmentDay && styles.dotsContainerPast]}>
                        {item.hasBookings && <View style={[styles.dot, styles.dotBooking]} />}
                        {item.hasAvailability && <View style={[styles.dot, styles.dotAvailability]} />}
                        {item.hasPendingRequests && <View style={[styles.dot, styles.dotPendingRequest]} />}
                      </View>

                      {(item.hasBookings || item.hasPendingRequests) && (
                        <TouchableOpacity
                          style={[styles.popoverAffordanceBtn, isPastDay && styles.popoverAffordanceBtnPast]}
                          onPress={() => {
                            setPopoverDate(item.date);
                            setPopoverVisible(true);
                          }}
                        >
                          <Text style={[styles.popoverAffordanceText, isPastDay && styles.popoverAffordanceTextPast]}>{tl('+more')}</Text>
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            );
          })}
        </View>

        {/* Apple-Inspired Status Dots Legend */}
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.dotBooking]} />
            <Text style={styles.legendText}>{tl('Booked')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.dotAvailability]} />
            <Text style={styles.legendText}>{tl('Available')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.dotPendingRequest]} />
            <Text style={styles.legendText}>{tl('Pending Request')}</Text>
          </View>
        </View>
      </View>

      {/* SELECTED DATE OVERVIEW & WORK ORDER DISPATCH BAR */}
      <View
        style={[styles.dateBanner, isPastSelected && styles.dateBannerPast]}
        onLayout={(e) => {
          dayScheduleYRef.current = e.nativeEvent.layout.y;
        }}
      >
        <View style={{ flex: 1 }}>
          <View style={styles.dateBannerTitleRow}>
            <Text style={[styles.dateBannerTitle, isPastSelected && styles.pastMutedText]}>
              {formatDate(selectedDate)}
            </Text>
            {isPastSelected && (
              <View style={styles.pastReadOnlyBadge}>
                <Text style={styles.pastReadOnlyBadgeText}>{tl('VIEW ONLY (PAST DATE)')}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.dateBannerSubtitle, isPastSelected && styles.pastMutedSubtext]}>
            {selectedDayBookings.length} {tl(selectedDayBookings.length === 1 ? 'booking' : 'bookings')} • {selectedDayIncomingRequests.filter(r => r.status === 'open').length} {tl(selectedDayIncomingRequests.filter(r => r.status === 'open').length === 1 ? 'pending request' : 'pending requests')} • {selectedDayWorkOrders.length} {tl(selectedDayWorkOrders.length === 1 ? 'work order' : 'work orders')}
          </Text>
        </View>

        {/* Action Button: Create Work Order */}
        <TouchableOpacity
          style={[styles.createWorkOrderBtn, isPastSelected && styles.disabledActionBtn]}
          onPress={handleOpenWorkOrderModal}
          disabled={isPastSelected}
          activeOpacity={0.8}
        >
          <Text style={[styles.createWorkOrderBtnText, isPastSelected && styles.disabledActionBtnText]}>
            {t('calendar.newWorkOrder')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>

    <View style={[styles.calendarRightPane, isTablet && styles.calendarRightPaneTablet]}>
      {viewMode !== 'month' ? (
        <CalendarEntriesBoard
          viewMode={viewMode}
          rangeStart={activeRange.start}
          rangeEnd={activeRange.end}
          days={rangeDays}
          selectedDate={selectedDate}
          includePastHistory={includePastHistory}
          onTogglePastHistory={() => setIncludePastHistory((prev) => !prev)}
          onSelectFromDate={() => setDatePickerTarget('from')}
          onSelectToDate={() => setDatePickerTarget('to')}
          onSelectDay={(d) => {
            setSelectedDate(d);
            setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
          }}
          onOpenBooking={(b) => {
            setSelectedBooking(b);
            setDrawerBooking(b);
          }}
          onOpenRequest={(r, isPast) => {
            setSelectedDate(new Date(r.date));
            setDayFocusTab(r.type === 'work_order' ? 'work_orders' : 'requests');
            if (!isPast) {
              setViewMode('month');
            }
          }}
          onOpenConflict={(c) => {
            setSelectedConflict(c);
            setConflictDrawerVisible(true);
          }}
          onCreateWorkOrder={(d) => {
            if (isPastCalendarDate(d, systemToday)) return;
            setSelectedDate(d);
            setActiveModal('work_order');
          }}
        />
      ) : (
      <>
      {/* APPLE-INSPIRED SECTION NAVIGATION SEGMENT */}
      <View style={styles.viewSegmentCard}>
        <TouchableOpacity
          style={[styles.segmentBtn, dayFocusTab === 'timeline' && styles.segmentBtnActive]}
          onPress={() => setDayFocusTab('timeline')}
        >
          <Text style={[styles.segmentBtnText, dayFocusTab === 'timeline' && styles.segmentBtnTextActive]}>
            {t('calendar.scheduleTimeline')} ({selectedDayBookings.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, dayFocusTab === 'requests' && styles.segmentBtnActive]}
          onPress={() => setDayFocusTab('requests')}
        >
          <Text style={[styles.segmentBtnText, dayFocusTab === 'requests' && styles.segmentBtnTextActive]}>
            {t('nav.noticeboard')} ({selectedDayIncomingRequests.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, dayFocusTab === 'work_orders' && styles.segmentBtnActive]}
          onPress={() => setDayFocusTab('work_orders')}
        >
          <Text style={[styles.segmentBtnText, dayFocusTab === 'work_orders' && styles.segmentBtnTextActive]}>
            {t('calendar.workOrders')} ({selectedDayWorkOrders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* ZERO-STATE OPEN DAY NOTICE */}
      {selectedDayBookings.length === 0 && selectedDaySlots.length === 0 && selectedDayIncomingRequests.length === 0 && selectedDayWorkOrders.length === 0 && (
        <View style={[styles.emptyDayNoticeCard, isPastSelected && styles.pastCardMuted]}>
          <Text style={styles.emptyDayIcon}>🗓️</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.emptyDayTitle, isPastSelected && styles.pastMutedText]}>
              {isPastSelected ? tl('Past Calendar Day (View Only)') : tl('Open Calendar Day')}
            </Text>
            <Text style={[styles.emptyDaySubtitle, isPastSelected && styles.pastMutedSubtext]}>
              {isPastSelected
                ? tl('No historical bookings or requests recorded for this past date. Editing is disabled.')
                : tl('No confirmed bookings or requests for this date. You can add open availability or dispatch a work order.')}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.emptyDayActionBtn, isPastSelected && styles.disabledActionBtn]}
            onPress={handleOpenWorkOrderModal}
            disabled={isPastSelected}
            activeOpacity={0.8}
          >
            <Text style={[styles.emptyDayActionBtnText, isPastSelected && styles.disabledActionBtnText]}>
              {tl('+ Work Order')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 1. SERVICE REQUESTS SECTION (FOR ACCEPTING OR REJECTING) */}
      {dayFocusTab === 'requests' && (
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>{tl('Incoming Service Requests')}</Text>
            <Text style={styles.sectionCountBadge}>
              {selectedDayIncomingRequests.filter(r => r.status === 'open').length} {tl('Available for Acceptance')}
            </Text>
          </View>

          {selectedDayIncomingRequests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>{tl('No incoming requests for this date')}</Text>
              <Text style={styles.emptySubtitle}>
                {tl('Clients and event managers requesting your services will appear here for one-click acceptance.')}
              </Text>
            </View>
          ) : (
            selectedDayIncomingRequests.map(req => {
              const isOpen = req.status === 'open';
              const reqCommission = calculateCommission(req.estimatedAmount);

              return (
                <View key={req.id} style={styles.requestCard}>
                  <View style={styles.requestHeaderRow}>
                    <View style={styles.requestTypeBadge}>
                      <Text style={styles.requestTypeBadgeText}>{tl('INCOMING REQUEST')}</Text>
                    </View>
                    <View style={[
                      styles.requestStatusBadge,
                      req.status === 'accepted' ? styles.statusAccepted : styles.statusOpen
                    ]}>
                      <Text style={styles.requestStatusText}>{req.status.toUpperCase()}</Text>
                    </View>
                  </View>

                  <Text style={styles.requestServiceName}>{req.serviceName}</Text>
                  <Text style={styles.requestClientInfo}>{tl('From:')} {req.requesterId} • {tl('Category:')} {req.category ? localizeCategory(req.category) : tl('Event Service')}</Text>
                  
                  {req.startTime && req.endTime && (
                    <Text style={styles.requestTimeText}>
                      ⏱ {tl('Time:')} {req.startTime} - {req.endTime}
                    </Text>
                  )}

                  <Text style={styles.requestMessage}>{req.message}</Text>

                  <View style={styles.requestPricingRow}>
                    <View>
                      <Text style={styles.requestAmountLabel}>{tl('Estimated Budget')}</Text>
                      <Text style={styles.requestAmountValue}>${req.estimatedAmount.toFixed(2)}</Text>
                    </View>
                    <View style={styles.requestBonusBox}>
                      <Text style={styles.requestBonusText}>
                        ✨ +${reqCommission.toFixed(2)} ({rewardRate * 100}%) {tl('Referral Reward')}
                      </Text>
                    </View>
                  </View>

                  {isOpen && (
                    <View style={styles.requestActionRow}>
                      <TouchableOpacity
                        style={[styles.requestAcceptBtn, isPastSelected && styles.disabledActionBtn]}
                        onPress={() => handleAcceptRequest(req)}
                        disabled={isPastSelected}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.requestAcceptBtnText, isPastSelected && styles.disabledActionBtnText]}>
                          {isPastSelected ? tl('View Only (Past)') : `✓ ${tl('Accept & Schedule on Calendar')}`}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.requestDeclineBtn, isPastSelected && styles.disabledActionBtn]}
                        onPress={() => handleRejectRequest(req)}
                        disabled={isPastSelected}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.requestDeclineBtnText, isPastSelected && styles.disabledActionBtnText]}>{tl('Decline')}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
      )}

      {/* 2. WORK ORDERS SECTION (REQUIRED SERVICES DISPATCHED BY PARTNER) */}
      {dayFocusTab === 'work_orders' && (
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>{tl('Services Required (Work Orders)')}</Text>
            <TouchableOpacity
              style={[styles.sectionAddWorkOrderBtn, isPastSelected && styles.disabledActionBtn]}
              onPress={handleOpenWorkOrderModal}
              disabled={isPastSelected}
            >
              <Text style={[styles.sectionAddWorkOrderText, isPastSelected && styles.disabledActionBtnText]}>
                {tl('+ Create Work Order')}
              </Text>
            </TouchableOpacity>
          </View>

          {selectedDayWorkOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>{tl('No work orders dispatched for this date')}</Text>
              <Text style={styles.emptySubtitle}>
                {tl('Need AV gear, catering, security, or lighting? Create a work order to source verified providers.')}
              </Text>
              <TouchableOpacity
                style={[styles.emptyActionBtn, isPastSelected && styles.disabledActionBtn]}
                onPress={handleOpenWorkOrderModal}
                disabled={isPastSelected}
              >
                <Text style={[styles.emptyActionBtnText, isPastSelected && styles.disabledActionBtnText]}>
                  {isPastSelected ? tl('View Only (Past Date)') : tl('Create Work Order Now')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            selectedDayWorkOrders.map(wo => (
              <View key={wo.id} style={styles.workOrderCard}>
                <View style={styles.requestHeaderRow}>
                  <View style={styles.workOrderTypeBadge}>
                    <Text style={styles.workOrderTypeBadgeText}>{tl('WORK ORDER')}</Text>
                  </View>
                  <View style={styles.workOrderStatusBadge}>
                    <Text style={styles.workOrderStatusText}>{wo.status.toUpperCase()}</Text>
                  </View>
                </View>

                <Text style={styles.requestServiceName}>{wo.serviceName}</Text>
                <Text style={styles.requestClientInfo}>{tl('Dispatched to:')} {wo.providerId} • {wo.category ? localizeCategory(wo.category) : tl('Event Service')}</Text>
                
                {wo.startTime && wo.endTime && (
                  <Text style={styles.requestTimeText}>
                    ⏱ {tl('Scheduled:')} {wo.startTime} - {wo.endTime}
                  </Text>
                )}

                <Text style={styles.requestMessage}>{wo.message}</Text>

                <View style={styles.requestPricingRow}>
                  <View>
                    <Text style={styles.requestAmountLabel}>{tl('Target Budget')}</Text>
                    <Text style={styles.requestAmountValue}>${wo.estimatedAmount.toFixed(2)}</Text>
                  </View>
                  <View style={styles.workOrderVendorBadge}>
                    <Text style={styles.workOrderVendorText}>✓ {tl('Partner Verified Vendor')}</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {/* 3. 24-HOUR TIMELINE VIEW */}
      {dayFocusTab === 'timeline' && (
        <View style={styles.timelineCard}>
          <View style={styles.timelineHeaderRow}>
            <Text style={styles.timelineHeaderLabel}>{tl('TIME')}</Text>
            <View style={styles.timelineControlsRow}>
              <TouchableOpacity
                style={[styles.smallFilterPill, timelineFilter === 'all' && styles.smallFilterPillActive]}
                onPress={() => setTimelineFilter('all')}
              >
                <Text style={[styles.smallFilterPillText, timelineFilter === 'all' && styles.smallFilterPillTextActive]}>
                  {tl('24h')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.smallFilterPill, timelineFilter === 'business' && styles.smallFilterPillActive]}
                onPress={() => setTimelineFilter('business')}
              >
                <Text style={[styles.smallFilterPillText, timelineFilter === 'business' && styles.smallFilterPillTextActive]}>
                  {tl('8 AM - 8 PM')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {hoursList.map(h => {
            const hourNum = h.hourNumber;

            // Check if an existing booking overlaps this hour
            const bookingForHour = selectedDayBookings.find(b => {
              const startH = parseInt(b.startTime.split(':')[0], 10);
              const endH = parseInt(b.endTime.split(':')[0], 10);
              return hourNum >= startH && hourNum < endH;
            });

            // Check if provider set availability on this hour
            const slotForHour = selectedDaySlots.find(s => {
              const startH = parseInt(s.startTime.split(':')[0], 10);
              const endH = parseInt(s.endTime.split(':')[0], 10);
              return hourNum >= startH && hourNum < endH;
            });

            return (
              <View key={h.startTime} style={styles.timelineRow}>
                {/* Left: Time Label */}
                <View style={styles.timeColumn}>
                  <Text style={styles.time12h}>{h.label12h}</Text>
                  <Text style={styles.time24h}>{h.startTime}</Text>
                </View>

                {/* Right: Slot Event / Action Container */}
                <View style={styles.slotCanvas}>
                  {bookingForHour ? (
                    /* BOOKED EVENT CARD */
                    <TouchableOpacity
                      style={styles.bookedEventCard}
                      onPress={() => {
                        setSelectedBooking(bookingForHour);
                        setDrawerBooking(bookingForHour);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={styles.bookedAccentLine} />
                      <View style={styles.bookedDetails}>
                        <View style={styles.bookedHeaderRow}>
                          <Text style={styles.bookedTitle}>{bookingForHour.partnerId}</Text>
                          <View style={styles.badgeConfirmed}>
                            <Text style={styles.badgeConfirmedText}>{bookingForHour.status.toUpperCase()}</Text>
                          </View>
                        </View>
                        <Text style={styles.bookedTimeSpan}>
                          {bookingForHour.startTime} - {bookingForHour.endTime} • ${bookingForHour.totalAmount}
                        </Text>
                        <Text style={styles.bookedReferralBonus}>
                          ✨ +${(bookingForHour.totalAmount * rewardRate).toFixed(2)} ({rewardRate * 100}%) {tl('Referral Reward')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ) : slotForHour ? (
                    /* AVAILABLE PROVIDER SLOT (TAP FOR HOUR ACTION POPUP) */
                    <TouchableOpacity
                      style={styles.availableSlotCard}
                      activeOpacity={0.75}
                      onPress={() =>
                        setHourActionTarget({
                          startTime: h.startTime,
                          endTime: h.endTime,
                          label12h: h.label12h,
                          slot: slotForHour,
                        })
                      }
                    >
                      <View style={styles.availableInfo}>
                        <View style={styles.availableBadge}>
                          <View style={styles.dotAvailabilitySmall} />
                          <Text style={styles.availableBadgeText}>{tl('AVAILABLE SLOT')}</Text>
                        </View>
                        <Text style={styles.availableTimeText}>{h.startTime} - {h.endTime}</Text>
                      </View>
                      <View style={styles.slotActionButtons}>
                        <TouchableOpacity
                          style={[styles.bookSlotButton, isPastSelected && styles.disabledActionBtn]}
                          onPress={() => handleOpenBookingModal(h.startTime)}
                          disabled={isPastSelected}
                        >
                          <Text style={[styles.bookSlotButtonText, isPastSelected && styles.disabledActionBtnText]}>{tl('Book')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.removeSlotButton, isPastSelected && styles.disabledActionBtn]}
                          onPress={() => handleToggleAvailability(h.startTime)}
                          disabled={isPastSelected}
                        >
                          <Text style={[styles.removeSlotButtonText, isPastSelected && styles.disabledActionBtnText]}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  ) : (
                    /* FREE HOUR ROW (TAP ANY HOUR FOR APPLE/GOOGLE CALENDAR ACTION POPUP) */
                    <TouchableOpacity
                      style={styles.freeHourRow}
                      activeOpacity={0.75}
                      onPress={() =>
                        setHourActionTarget({
                          startTime: h.startTime,
                          endTime: h.endTime,
                          label12h: h.label12h,
                        })
                      }
                    >
                      <Text style={[styles.freeHourText, isPastSelected && styles.pastMutedSubtext]}>{t('calendar.noBookings')}</Text>
                      <View style={styles.freeHourActions}>
                        <TouchableOpacity
                          style={[styles.freeAddAvailBtn, isPastSelected && styles.disabledTimelineBtn]}
                          onPress={() => handleToggleAvailability(h.startTime)}
                          disabled={isPastSelected}
                        >
                          <Text style={[styles.freeAddAvailText, isPastSelected && styles.disabledTimelineBtnText]}>{t('calendar.addAvailability')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.freeBookBtn, isPastSelected && styles.disabledTimelineBtn]}
                          onPress={() => handleOpenBookingModal(h.startTime)}
                          disabled={isPastSelected}
                        >
                          <Text style={[styles.freeBookText, isPastSelected && styles.disabledTimelineBtnText]}>{t('calendar.bookBtn')}</Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
      </>
      )}
          </View>
        </View>
      )}

      {/* CREATE WORK ORDER MODAL SHEET */}
      <Modal
        visible={activeModal === 'work_order'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            <View style={styles.modalCard}>
              <View style={styles.modalGrabBar} />
              <Text style={styles.modalHeading}>{tl('Create Service Work Order')}</Text>
              <Text style={styles.modalSubheading}>
                {formatDate(selectedDate)}
              </Text>

              {/* Quick Template Shortcuts */}
              <Text style={styles.formSectionLabel}>{tl('QUICK POPULAR SHORTCUTS')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {POPULAR_WORK_ORDERS.map(item => (
                  <TouchableOpacity
                    key={item}
                    style={[styles.templateChip, woServiceName === item && styles.templateChipActive]}
                    onPress={() => {
                      const srv = servicesCatalog.findServiceByName(item);
                      if (srv) {
                        setWoServiceName(srv.name);
                        setWoCategory(srv.category);
                        setWoBudget(String(srv.defaultBudget));
                        setWoNotes(srv.description);
                      } else {
                        setWoServiceName(item);
                      }
                    }}
                  >
                    <Text style={[styles.templateChipText, woServiceName === item && styles.templateChipTextActive]}>
                      ⚡ {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* 1. Category Selection */}
              <Text style={styles.formSectionLabel}>{tl('1. SELECT EVENT CATEGORY (8 DOMAINS)')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {EVENT_SERVICE_CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[styles.templateChip, woCategory === cat.title && styles.templateChipActive]}
                    onPress={() => {
                      setWoCategory(cat.title);
                      const first = cat.services[0];
                      if (first) {
                        setWoServiceName(first.name);
                        setWoBudget(String(first.defaultBudget));
                        setWoNotes(first.description);
                      }
                    }}
                  >
                    <Text style={[styles.templateChipText, woCategory === cat.title && styles.templateChipTextActive]}>
                      {cat.icon} {cat.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* 2. Specific Service in Category */}
              <Text style={styles.formSectionLabel}>{tl('2. SELECT SERVICE IN')} {localizeCategory(woCategory).toUpperCase()}</Text>
              <View style={styles.chipRow}>
                {EVENT_SERVICE_CATEGORIES.find(c => c.title === woCategory)?.services.map(srv => {
                  const isSelected = woServiceName === srv.name;
                  return (
                    <TouchableOpacity
                      key={srv.id}
                      style={[styles.templateChip, isSelected && styles.templateChipActive]}
                      onPress={() => {
                        setWoServiceName(srv.name);
                        setWoBudget(String(srv.defaultBudget));
                        setWoNotes(srv.description);
                      }}
                    >
                      <Text style={[styles.templateChipText, isSelected && styles.templateChipTextActive]}>
                        {srv.name} (${srv.defaultBudget})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{tl('Service Work Order Title')}</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder={tl('e.g. Stage Lighting Rig, PA Audio')}
                  value={woServiceName}
                  onChangeText={setWoServiceName}
                  placeholderTextColor="#A0A0A5"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{tl('Target Provider / Network')}</Text>
                <View style={styles.providerPickerList}>
                  {VENDOR_PROVIDERS.map(p => (
                    <TouchableOpacity
                      key={p}
                      style={[styles.providerOption, woTargetProvider === p && styles.providerOptionActive]}
                      onPress={() => setWoTargetProvider(p)}
                    >
                      <Text style={[styles.providerOptionText, woTargetProvider === p && styles.providerOptionTextActive]}>
                        {p}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formRowTwo}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>{tl('Start Time')}</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="14:00"
                    value={woStartTime}
                    onChangeText={setWoStartTime}
                    placeholderTextColor="#A0A0A5"
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>{tl('End Time')}</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="17:00"
                    value={woEndTime}
                    onChangeText={setWoEndTime}
                    placeholderTextColor="#A0A0A5"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{tl('Estimated Budget ($)')}</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="350"
                  value={woBudget}
                  onChangeText={setWoBudget}
                  keyboardType="numeric"
                  placeholderTextColor="#A0A0A5"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>{tl('Scope & Requirements Notes')}</Text>
                <TextInput
                  style={[styles.formInput, { height: 70, textAlignVertical: 'top' }]}
                  placeholder={tl('Describe required equipment, crew headcount, or setup notes...')}
                  value={woNotes}
                  onChangeText={setWoNotes}
                  multiline
                  placeholderTextColor="#A0A0A5"
                />
              </View>

              <View style={styles.modalButtonRow}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={() => setActiveModal(null)}
                >
                  <Text style={styles.modalCancelButtonText}>{tl('Cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalConfirmButton}
                  onPress={handleDispatchWorkOrder}
                >
                  <Text style={styles.modalConfirmButtonText}>{tl('Dispatch Work Order')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* CREATE BOOKING ACTION SHEET MODAL */}
      <Modal
        visible={activeModal === 'book'}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalGrabBar} />
            <Text style={styles.modalHeading}>{tl('Schedule Booking')}</Text>
            <Text style={styles.modalSubheading}>
              {formatDate(selectedDate)} • {targetHour}
            </Text>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>{tl('Client / Partner Name')}</Text>
              <TextInput
                style={styles.formInput}
                placeholder={tl('e.g. Venue A, Sound Stage 1')}
                value={clientName}
                onChangeText={setClientName}
                placeholderTextColor="#A0A0A5"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>{tl('Service Booking Rate ($)')}</Text>
              <TextInput
                style={styles.formInput}
                placeholder="200"
                value={serviceAmount}
                onChangeText={setServiceAmount}
                keyboardType="numeric"
                placeholderTextColor="#A0A0A5"
              />
            </View>

            {/* Apple Reward Preview Card */}
            <View style={styles.rewardPreviewCard}>
              <View style={styles.rewardRow}>
                <Text style={styles.rewardLabel}>{tl('Partner Reward Rate:')}</Text>
                <Text style={styles.rewardValue}>{rewardRate * 100}%</Text>
              </View>
              <View style={styles.rewardRow}>
                <Text style={styles.rewardLabel}>{tl('Referral Credit Earned:')}</Text>
                <Text style={styles.rewardValueGreen}>+${commissionPreview.toFixed(2)}</Text>
              </View>
              <Text style={styles.rewardFootnote}>
                {tl('Eligible credits are credited towards your $100 payout balance.')}
              </Text>
            </View>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setActiveModal(null)}
              >
                <Text style={styles.modalCancelButtonText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleConfirmBooking}
              >
                <Text style={styles.modalConfirmButtonText}>{tl('Confirm & Book')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* BOOKING DETAILS INSPECTOR MODAL */}
      <Modal
        visible={activeModal === 'details' && selectedBooking !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalGrabBar} />
            <Text style={styles.modalHeading}>{tl('Booking Inspector')}</Text>
            <Text style={styles.modalSubheading}>{selectedBooking?.partnerId}</Text>

            <View style={styles.inspectorDetailRow}>
              <Text style={styles.inspectorLabel}>{tl('Date & Time:')}</Text>
              <Text style={styles.inspectorValue}>
                {selectedBooking?.startTime} - {selectedBooking?.endTime}
              </Text>
            </View>

            <View style={styles.inspectorDetailRow}>
              <Text style={styles.inspectorLabel}>{tl('Status:')}</Text>
              <Text style={[styles.inspectorValue, { color: '#34C759', fontWeight: '700' }]}>
                {selectedBooking?.status.toUpperCase()}
              </Text>
            </View>

            <View style={styles.inspectorDetailRow}>
              <Text style={styles.inspectorLabel}>{tl('Total Amount:')}</Text>
              <Text style={styles.inspectorValue}>${selectedBooking?.totalAmount.toFixed(2)}</Text>
            </View>

            <View style={styles.inspectorDetailRow}>
              <Text style={styles.inspectorLabel}>{tl('Referral Bonus:')}</Text>
              <Text style={[styles.inspectorValue, { color: '#007AFF', fontWeight: '700' }]}>
                +${((selectedBooking?.totalAmount || 0) * rewardRate).toFixed(2)}
              </Text>
            </View>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.modalDangerButton}
                onPress={() => selectedBooking && handleCancelBooking(selectedBooking.id)}
              >
                <Text style={styles.modalDangerButtonText}>{tl('Cancel Booking')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                onPress={() => setActiveModal(null)}
              >
                <Text style={styles.modalSecondaryButtonText}>{tl('Close')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* WIREFRAME X1 CONFLICT RESOLVER DRAWER */}
      <ConflictResolverDrawer
        visible={conflictDrawerVisible}
        conflict={selectedConflict}
        onClose={() => setConflictDrawerVisible(false)}
        onResolve={handleResolveConflict}
      />

      {/* WIREFRAME X9 DAY POPOVER */}
      <DayPopover
        visible={popoverVisible}
        date={popoverDate}
        bookings={popoverBookings}
        requests={popoverRequests}
        conflict={popoverConflict}
        readOnly={popoverDate ? isPastCalendarDate(popoverDate, systemToday) : false}
        onClose={() => setPopoverVisible(false)}
        onAddEvent={d => {
          if (isPastCalendarDate(d, systemToday)) return;
          setSelectedDate(d);
          setActiveModal('work_order');
        }}
        onOpenDayAgenda={d => {
          setSelectedDate(d);
          setViewMode('full_list');
        }}
        onSelectConflict={c => {
          setSelectedConflict(c);
          setConflictDrawerVisible(true);
        }}
      />

      {/* WIREFRAME X2 BOOKING DETAIL DRAWER */}
      <BookingDetailDrawer
        visible={Boolean(drawerBooking)}
        booking={drawerBooking}
        role={user?.role === 'admin' ? 'provider' : 'requester'}
        readOnly={drawerBooking ? isPastCalendarDate(drawerBooking.date, systemToday) : false}
        onClose={() => setDrawerBooking(null)}
        onMessage={b => {
          setThreadContextCode(`BK-${b.id.substring(0, 4).toUpperCase()}`);
          setThreadPartyA(user?.name || 'Your Team');
          setThreadPartyB(b.partnerId || 'Vendor Partner');
          setThreadVisible(true);
        }}
        onCancelBooking={async id => {
          await handleCancelBooking(id);
          setDrawerBooking(null);
        }}
      />

      {/* WEB RIGHT-CLICK DATE CONTEXT MENU */}
      <Modal
        visible={contextMenuDate !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setContextMenuDate(null)}
      >
        <TouchableOpacity
          style={styles.contextMenuBackdrop}
          activeOpacity={1}
          onPress={() => setContextMenuDate(null)}
        >
          <View
            style={[
              styles.contextMenuCard,
              contextMenuPos && Platform.OS === 'web'
                ? {
                    position: 'absolute',
                    left: Math.max(16, Math.min(contextMenuPos.x, 700)),
                    top: Math.max(16, Math.min(contextMenuPos.y, 460)),
                  }
                : null,
            ]}
          >
            {contextMenuDate && (
              <>
                <View style={styles.contextMenuHeader}>
                  <Text style={styles.contextMenuTitle}>
                    {formatSelectedDateFull(contextMenuDate)}
                  </Text>
                  {isPastCalendarDate(contextMenuDate, systemToday) && (
                    <Text style={styles.contextMenuPastTag}>{tl('VIEW ONLY')}</Text>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.contextMenuItem}
                  onPress={() => {
                    const d = contextMenuDate;
                    setContextMenuDate(null);
                    setSelectedDate(d);
                    setViewMode('month');
                    setDayFocusTab('timeline');
                  }}
                >
                  <Text style={styles.contextMenuItemText}>📅 {tl('View Day Schedule')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.contextMenuItem}
                  onPress={() => {
                    const d = contextMenuDate;
                    setContextMenuDate(null);
                    setSelectedDate(d);
                    setViewMode('month');
                    setDayFocusTab('requests');
                  }}
                >
                  <Text style={styles.contextMenuItemText}>📋 {tl('View Service Requests')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.contextMenuItem}
                  onPress={() => {
                    const d = contextMenuDate;
                    setContextMenuDate(null);
                    setPopoverDate(d);
                    setPopoverVisible(true);
                  }}
                >
                  <Text style={styles.contextMenuItemText}>🔍 {tl('Open Day Summary')}</Text>
                </TouchableOpacity>

                <View style={styles.contextMenuDivider} />

                <TouchableOpacity
                  style={[
                    styles.contextMenuItem,
                    isPastCalendarDate(contextMenuDate, systemToday) && styles.contextMenuItemDisabled,
                  ]}
                  disabled={isPastCalendarDate(contextMenuDate, systemToday)}
                  onPress={() => {
                    const d = contextMenuDate;
                    setContextMenuDate(null);
                    if (isPastCalendarDate(d, systemToday)) return;
                    setSelectedDate(d);
                    setTargetHour('10:00');
                    setClientName('');
                    setServiceAmount('200');
                    setActiveModal('book');
                  }}
                >
                  <Text
                    style={[
                      styles.contextMenuItemText,
                      isPastCalendarDate(contextMenuDate, systemToday) && styles.contextMenuItemTextDisabled,
                    ]}
                  >
                    ➕ Book Service
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.contextMenuItem,
                    isPastCalendarDate(contextMenuDate, systemToday) && styles.contextMenuItemDisabled,
                  ]}
                  disabled={isPastCalendarDate(contextMenuDate, systemToday)}
                  onPress={() => {
                    const d = contextMenuDate;
                    setContextMenuDate(null);
                    if (isPastCalendarDate(d, systemToday)) return;
                    setSelectedDate(d);
                    setActiveModal('work_order');
                  }}
                >
                  <Text
                    style={[
                      styles.contextMenuItemText,
                      isPastCalendarDate(contextMenuDate, systemToday) && styles.contextMenuItemTextDisabled,
                    ]}
                  >
                    🛠️ {tl('Create Work Order / Service')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.contextMenuItem,
                    isPastCalendarDate(contextMenuDate, systemToday) && styles.contextMenuItemDisabled,
                  ]}
                  disabled={isPastCalendarDate(contextMenuDate, systemToday)}
                  onPress={async () => {
                    const d = contextMenuDate;
                    setContextMenuDate(null);
                    if (isPastCalendarDate(d, systemToday) || !user) return;
                    await calendarApi.addAvailabilitySlot(user.id, {
                      date: d,
                      startTime: '10:00',
                      endTime: '11:00',
                    });
                    await refreshData(user.id);
                    setSelectedDate(d);
                  }}
                >
                  <Text
                    style={[
                      styles.contextMenuItemText,
                      isPastCalendarDate(contextMenuDate, systemToday) && styles.contextMenuItemTextDisabled,
                    ]}
                  >
                    🟢 {tl('Add Availability (10:00–11:00)')}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* APPLE/GOOGLE CALENDAR HOUR ACTION POPUP */}
      <Modal
        visible={hourActionTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setHourActionTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalGrabBar} />
            {hourActionTarget && (
              <>
                <Text style={styles.modalHeading}>
                  {hourActionTarget.label12h} ({hourActionTarget.startTime} – {hourActionTarget.endTime})
                </Text>
                <Text style={styles.modalSubheading}>
                  {formatSelectedDateFull(selectedDate)}
                  {isPastSelected ? ` · ${tl('View Only (Past Date)')}` : ''}
                </Text>

                <View style={styles.hourPopupActions}>
                  <TouchableOpacity
                    style={[styles.hourPopupBtn, styles.hourPopupBtnPrimary, isPastSelected && styles.disabledActionBtn]}
                    disabled={isPastSelected}
                    onPress={() => {
                      const st = hourActionTarget.startTime;
                      setHourActionTarget(null);
                      handleOpenBookingModal(st);
                    }}
                  >
                    <Text style={[styles.hourPopupBtnPrimaryText, isPastSelected && styles.disabledActionBtnText]}>
                      ➕ {tl('Book Service')} ({hourActionTarget.startTime} – {hourActionTarget.endTime})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.hourPopupBtn, styles.hourPopupBtnSecondary, isPastSelected && styles.disabledActionBtn]}
                    disabled={isPastSelected}
                    onPress={() => {
                      const st = hourActionTarget.startTime;
                      const et = hourActionTarget.endTime;
                      setHourActionTarget(null);
                      if (isPastSelected) return;
                      setWoStartTime(st);
                      setWoEndTime(et);
                      setActiveModal('work_order');
                    }}
                  >
                    <Text style={[styles.hourPopupBtnSecondaryText, isPastSelected && styles.disabledActionBtnText]}>
                      🛠️ {tl('Create Service / Work Order')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.hourPopupBtn, styles.hourPopupBtnSecondary, isPastSelected && styles.disabledActionBtn]}
                    disabled={isPastSelected}
                    onPress={() => {
                      const st = hourActionTarget.startTime;
                      setHourActionTarget(null);
                      handleToggleAvailability(st);
                    }}
                  >
                    <Text style={[styles.hourPopupBtnSecondaryText, isPastSelected && styles.disabledActionBtnText]}>
                      {hourActionTarget.slot ? `✕ ${tl('Remove Availability Slot')}` : `🟢 ${tl('Mark Hour as Available')}`}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.hourPopupBtn, styles.hourPopupBtnGhost]}
                    onPress={() => setHourActionTarget(null)}
                  >
                    <Text style={styles.hourPopupBtnGhostText}>{tl('Close')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* DATE RANGE PICKER MODAL (FOR SELECT FROM DATE – TO DATE) */}
      <DatePickerModal
        visible={datePickerTarget !== null}
        selectedDate={datePickerTarget === 'to' ? toDate : fromDate}
        title={datePickerTarget === 'to' ? tl('Select To Date') : tl('Select From Date')}
        onSelectDate={(picked) => {
          if (datePickerTarget === 'from') {
            setFromDate(picked);
          } else if (datePickerTarget === 'to') {
            setToDate(picked);
          }
          setDatePickerTarget(null);
        }}
        onClose={() => setDatePickerTarget(null)}
      />

      {/* WIREFRAME X12 CONTEXTUAL MESSAGE THREAD PANE */}
      <MessageThreadPane
        visible={threadVisible}
        contextCode={threadContextCode}
        partyA={threadPartyA}
        partyB={threadPartyB}
        onClose={() => setThreadVisible(false)}
        onSendStructuredProposal={text => {
          Alert.alert(tl('Structured Proposal Sent'), text);
        }}
      />
    </ScrollView>
      )}
  </View>
);
}

const styles = StyleSheet.create({
  outerContainer: { flex: 1, backgroundColor: '#F2F2F7' },
  frozenHeaderBar: {
    backgroundColor: '#0F172A',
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
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  primaryMenuContainer: {
    flexDirection: 'row',
    backgroundColor: '#1A2232',
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 4,
  },
  primaryMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 44,
  },
  primaryMenuBtnIconOnly: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryMenuBtnActive: {
    backgroundColor: '#F5A623',
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryMenuIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  primaryMenuIconOnly: {
    fontSize: 20,
  },
  primaryMenuText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
  },
  primaryMenuTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  viewModeIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  mapActivePill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  mapActivePillText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '700',
  },
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  contentContainer: { padding: 16, paddingBottom: 50 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7', padding: 24 },
  loadingText: { color: '#8E8E93', fontSize: 16, fontWeight: '500' },

  /* RESPONSIVE LAYOUT CONTAINERS */
  calendarLayoutWrapper: {
    width: '100%',
    flexDirection: 'column',
    gap: 16,
  },
  calendarTabletDualPane: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  calendarLeftPane: {
    width: '100%',
  },
  calendarLeftPaneTablet: {
    width: '45%',
  },
  calendarRightPane: {
    width: '100%',
  },
  calendarRightPaneTablet: {
    width: '53%',
  },

  /* MONTH CALENDAR CARD (OPTION A - DEEP SLATE & WARM GOLD) */
  monthCard: {
    backgroundColor: '#1A2232',
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 4,
  },
  monthCardMobile: {
    padding: 12,
    borderRadius: 16,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  monthHeaderMobile: {
    marginBottom: 12,
    paddingHorizontal: 2,
    gap: 6,
  },
  monthTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    flexShrink: 1,
  },
  monthTitleMobile: {
    fontSize: 20,
  },
  monthControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 0,
  },
  monthControlsMobile: {
    gap: 6,
  },
  yearTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.2,
  },
  yearTitleMobile: {
    fontSize: 15,
  },
  todayButton: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 166, 35, 0.3)',
  },
  todayButtonMobile: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  todayButtonText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '600',
  },
  todayButtonTextMobile: {
    fontSize: 12,
  },
  navArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrowMobile: {
    width: 28,
    height: 28,
  },
  navArrowText: {
    fontSize: 22,
    color: '#94A3B8',
    lineHeight: 24,
    fontWeight: '600',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  daysGrid: {
    flexDirection: 'column',
    gap: 2,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    borderRadius: 12,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  weekRowHighlightedBox: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245, 166, 35, 0.12)',
  },
  dayCellWrapper: {
    flex: 1,
  },
  dayCell: {
    flex: 1,
    height: 68,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 3,
    marginVertical: 2,
  },
  dayNumberWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberSelected: {
    borderWidth: 2,
    borderColor: '#F5A623',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  dayNumberToday: {
    backgroundColor: 'rgba(245, 166, 35, 0.18)',
    borderWidth: 1.5,
    borderColor: '#F5A623',
  },
  dayText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  dayTextMuted: {
    color: 'transparent',
  },
  dayTextSelected: {
    color: '#F5A623',
    fontWeight: '700',
    fontSize: 17,
  },
  dayTextToday: {
    color: '#F5A623',
    fontWeight: '700',
  },
  todayLabel: {
    fontSize: 9,
    color: '#F5A623',
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 1,
    textTransform: 'uppercase',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 4,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotBooking: {
    backgroundColor: '#10B981', // Emerald Green (Confirmed Bookings)
  },
  dotAvailability: {
    backgroundColor: '#38BDF8', // Sky Blue (Available Slots)
  },
  dotPendingRequest: {
    backgroundColor: '#F5A623', // Warm Gold (Pending Requests)
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
    paddingTop: 14,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* SELECTED DATE BANNER */
  dateBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  dateBannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.3,
  },
  dateBannerSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  createWorkOrderBtn: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  createWorkOrderBtnText: {
    color: '#1A2232',
    fontSize: 13,
    fontWeight: '700',
  },

  /* VIEW SEGMENT BAR */
  viewSegmentCard: {
    flexDirection: 'row',
    backgroundColor: '#E5E5EA',
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  emptyDayNoticeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  emptyDayIcon: {
    fontSize: 28,
  },
  emptyDayTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A2232',
    marginBottom: 2,
  },
  emptyDaySubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  emptyDayActionBtn: {
    backgroundColor: '#1A2232',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyDayActionBtnText: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '700',
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E93',
  },
  segmentBtnTextActive: {
    color: '#1C1C1E',
    fontWeight: '700',
  },

  /* SECTION CONTAINERS */
  sectionContainer: {
    marginBottom: 16,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  sectionCountBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9500',
  },
  sectionAddWorkOrderBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#E5F1FF',
  },
  sectionAddWorkOrderText: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3A3A3C',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 320,
  },
  emptyActionBtn: {
    marginTop: 14,
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  /* SERVICE REQUEST CARD */
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  requestHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  requestTypeBadge: {
    backgroundColor: '#FFF8E6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FFE0A3',
  },
  requestTypeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B7791F',
    letterSpacing: 0.5,
  },
  requestStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  statusOpen: {
    backgroundColor: '#E5F1FF',
  },
  statusAccepted: {
    backgroundColor: '#E8F8EE',
  },
  requestStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#007AFF',
  },
  requestServiceName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  requestClientInfo: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
  },
  requestTimeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 8,
  },
  requestMessage: {
    fontSize: 13,
    color: '#4A5568',
    backgroundColor: '#F8F9FA',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    lineHeight: 18,
  },
  requestPricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5EA',
    marginBottom: 12,
  },
  requestAmountLabel: {
    fontSize: 11,
    color: '#8E8E93',
  },
  requestAmountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  requestBonusBox: {
    backgroundColor: '#F0FBF4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  requestBonusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#28A745',
  },
  requestActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  requestAcceptBtn: {
    flex: 2,
    backgroundColor: '#34C759',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  requestAcceptBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  requestDeclineBtn: {
    flex: 1,
    backgroundColor: '#FFF2F2',
    borderWidth: 1,
    borderColor: '#FFD1D1',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  requestDeclineBtnText: {
    color: '#FF3B30',
    fontSize: 13,
    fontWeight: '600',
  },

  /* WORK ORDER CARD */
  workOrderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  workOrderTypeBadge: {
    backgroundColor: '#EBF3FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C8DEFC',
  },
  workOrderTypeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2B6CB0',
    letterSpacing: 0.5,
  },
  workOrderStatusBadge: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  workOrderStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#8E8E93',
  },
  workOrderVendorBadge: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  workOrderVendorText: {
    fontSize: 11,
    color: '#4A5568',
    fontWeight: '500',
  },

  /* 24-HOUR TIMELINE CARD */
  timelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  timelineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
    paddingBottom: 8,
    marginBottom: 8,
  },
  timelineHeaderLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E8E93',
    letterSpacing: 0.5,
  },
  timelineControlsRow: {
    flexDirection: 'row',
    backgroundColor: '#E5E5EA',
    borderRadius: 6,
    padding: 2,
  },
  smallFilterPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  smallFilterPillActive: {
    backgroundColor: '#FFFFFF',
  },
  smallFilterPillText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8E8E93',
  },
  smallFilterPillTextActive: {
    color: '#1C1C1E',
    fontWeight: '700',
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F2F2F7',
    paddingVertical: 6,
    alignItems: 'center',
  },
  timeColumn: {
    width: 60,
    paddingRight: 8,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: '#E5E5EA',
    justifyContent: 'center',
  },
  time12h: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  time24h: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 2,
  },
  slotCanvas: {
    flex: 1,
    paddingLeft: 12,
    justifyContent: 'center',
  },

  /* BOOKED EVENT CARD */
  bookedEventCard: {
    flexDirection: 'row',
    backgroundColor: '#F0FBF4',
    borderWidth: 1,
    borderColor: '#C3EEDB',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  bookedAccentLine: {
    width: 4,
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 2,
    marginRight: 10,
  },
  bookedDetails: {
    flex: 1,
  },
  bookedHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  badgeConfirmed: {
    backgroundColor: '#34C759',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeConfirmedText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  bookedTimeSpan: {
    fontSize: 12,
    color: '#555',
    marginTop: 2,
    fontWeight: '500',
  },
  bookedReferralBonus: {
    fontSize: 11,
    color: '#28A745',
    fontWeight: '600',
    marginTop: 3,
  },

  /* AVAILABLE SLOT CARD */
  availableSlotCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    borderWidth: 1,
    borderColor: '#B8DAFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  availableInfo: {
    flex: 1,
  },
  availableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dotAvailabilitySmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#007AFF',
  },
  availableBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#007AFF',
    letterSpacing: 0.5,
  },
  availableTimeText: {
    fontSize: 12,
    color: '#4A5568',
    marginTop: 2,
    fontWeight: '500',
  },
  slotActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookSlotButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  bookSlotButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  removeSlotButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#E5E5EA',
  },
  removeSlotButtonText: {
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '700',
  },

  /* FREE HOUR ROW */
  freeHourRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  freeHourText: {
    fontSize: 12,
    color: '#C7C7CC',
    fontStyle: 'italic',
  },
  freeHourActions: {
    flexDirection: 'row',
    gap: 6,
  },
  freeAddAvailBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F2F2F7',
  },
  freeAddAvailText: {
    fontSize: 11,
    color: '#007AFF',
    fontWeight: '600',
  },
  freeBookBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F2F2F7',
  },
  freeBookText: {
    fontSize: 11,
    color: '#34C759',
    fontWeight: '600',
  },

  /* MODAL / ACTION SHEET */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalScrollContent: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 460,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  modalGrabBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E5EA',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.3,
  },
  modalSubheading: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 4,
    marginBottom: 16,
  },
  formSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E8E93',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  templateChip: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  templateChipActive: {
    backgroundColor: '#007AFF',
  },
  templateChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1C1C1E',
  },
  templateChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  formGroup: {
    marginBottom: 14,
  },
  formRowTwo: {
    flexDirection: 'row',
    gap: 12,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3A3A3C',
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1C1C1E',
  },
  providerPickerList: {
    gap: 6,
  },
  providerOption: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F2F2F7',
  },
  providerOptionActive: {
    backgroundColor: '#E5F1FF',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  providerOptionText: {
    fontSize: 13,
    color: '#4A5568',
  },
  providerOptionTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  rewardPreviewCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 10,
    padding: 12,
    marginVertical: 12,
  },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  rewardLabel: {
    fontSize: 13,
    color: '#666',
  },
  rewardValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  rewardValueGreen: {
    fontSize: 14,
    fontWeight: '700',
    color: '#34C759',
  },
  rewardFootnote: {
    fontSize: 11,
    color: '#8E8E93',
    marginTop: 6,
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
  },
  modalCancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8E8E93',
  },
  modalConfirmButton: {
    flex: 1.4,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    alignItems: 'center',
  },
  modalConfirmButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  inspectorDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F2F2F7',
  },
  inspectorLabel: {
    fontSize: 14,
    color: '#8E8E93',
  },
  inspectorValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  modalDangerButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#FFF2F2',
    borderWidth: 1,
    borderColor: '#FFD1D1',
    alignItems: 'center',
  },
  modalDangerButtonText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '600',
  },
  modalSecondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
  },
  modalSecondaryButtonText: {
    color: '#1C1C1E',
    fontSize: 14,
    fontWeight: '600',
  },

  /* WIREFRAME X1 & X8 TOP VIEW MODE & CONFLICT STYLES */
  topControlSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  viewModeSwitcher: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A2232',
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A364F',
    gap: 4,
  },
  viewModePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewModePillActive: {
    backgroundColor: '#F5A623',
    borderColor: '#3B82F6',
  },
  viewModePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  viewModePillTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  topConflictAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 14,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
    gap: 12,
  },
  topConflictLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  topConflictBadge: {
    backgroundColor: '#D97706',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  topConflictBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  topConflictText: {
    color: '#78350F',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  topConflictResolveBtn: {
    backgroundColor: '#D97706',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
  },
  topConflictResolveText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  popoverAffordanceBtn: {
    marginTop: 2,
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  popoverAffordanceText: {
    color: '#F5A623',
    fontSize: 8,
    fontWeight: '700',
  },
  dayCellMonthBox: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#F5A623',
  },
  dayCellWeekBox: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#F5A623',
  },
  dayCellFullListBox: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#F5A623',
  },
  dayCellBoxStart: {
    borderLeftWidth: 2,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  dayCellBoxEnd: {
    borderRightWidth: 2,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
  },
  dayNumberAppointmentHighlight: {
    backgroundColor: 'rgba(245, 166, 35, 0.22)',
    borderWidth: 1.5,
    borderColor: '#F5A623',
  },
  dayTextAppointmentHighlight: {
    color: '#F5A623',
    fontWeight: '700',
  },
  dayNumberRangeHighlight: {
    backgroundColor: 'rgba(245, 166, 35, 0.18)',
    borderWidth: 1,
    borderColor: '#F5A623',
  },
  dayCellPast: {
    opacity: 0.55,
  },
  dayNumberPast: {
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
  },
  dayTextPast: {
    color: '#64748B',
  },
  dotsContainerPast: {
    opacity: 0.4,
  },
  popoverAffordanceBtnPast: {
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
  popoverAffordanceTextPast: {
    color: '#94A3B8',
  },
  dateBannerPast: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  dateBannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  pastReadOnlyBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pastReadOnlyBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
  },
  pastMutedText: {
    color: '#64748B',
  },
  pastMutedSubtext: {
    color: '#94A3B8',
  },
  pastCardMuted: {
    backgroundColor: '#F8FAFC',
    opacity: 0.75,
  },
  disabledActionBtn: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
    opacity: 0.55,
  },
  disabledActionBtnText: {
    color: '#64748B',
  },
  disabledTimelineBtn: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    opacity: 0.45,
  },
  disabledTimelineBtnText: {
    color: '#94A3B8',
  },
  contextMenuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contextMenuCard: {
    width: 260,
    backgroundColor: '#1A2232',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 16,
  },
  contextMenuHeader: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    marginBottom: 4,
  },
  contextMenuTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F5A623',
  },
  contextMenuPastTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 2,
  },
  contextMenuItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  contextMenuItemDisabled: {
    opacity: 0.45,
  },
  contextMenuItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  contextMenuItemTextDisabled: {
    color: '#94A3B8',
  },
  contextMenuDivider: {
    height: 1,
    backgroundColor: '#2A364F',
    marginVertical: 4,
  },
  hourPopupActions: {
    gap: 10,
    marginTop: 12,
  },
  hourPopupBtn: {
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  hourPopupBtnPrimary: {
    backgroundColor: '#F5A623',
  },
  hourPopupBtnPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  hourPopupBtnSecondary: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  hourPopupBtnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  hourPopupBtnGhost: {
    backgroundColor: 'transparent',
  },
  hourPopupBtnGhostText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  opsBar: {
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  opsTabGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  opsTabPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#1E293B',
  },
  opsTabPillActive: {
    backgroundColor: '#F5A623',
  },
  opsTabText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  opsTabTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  opsMetaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tzPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tzPillText: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '600',
  },
  lastUpdatedText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
  },
  refreshBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  refreshBtnText: {
    fontSize: 12,
  },
  skeletonBanner: {
    margin: 16,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  skeletonTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  skeletonBar: {
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    width: '92%',
  },
  retryBanner: {
    margin: 16,
    padding: 14,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  retryText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  retryBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  opsPanel: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  opsCardsGrid: {
    gap: 8,
  },
  opsResourceCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    gap: 4,
  },
  opsCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  opsCardMeta: {
    fontSize: 12,
    color: '#475569',
  },
  opsStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  opsStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
