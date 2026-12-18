/**
 * Screen P8: Discovery Screen
 * Wireframe reference: Screen P8 (Page 10 of Brightbook wireframes)
 * "Discover - Providers | Open requests | Saved partners"
 * 
 * Features:
 * - Mode switcher: [ Providers | Open requests | Saved partners ]
 * - Search services bar: "Search services, for example 'AV setup'"
 * - Category filter chips: Audio and visual | Catering | Venues | Registration | Photography
 * - Filter row: Location selector (Bengaluru), Budget range (Any budget), Calendar date filter (Available Dec 4), Verified only toggle
 * - Provider cards:
 *   - Signal AV Co. Verified · 4.6 · 82 bookings · Audio and visual · Bengaluru · From ₹96,000 per event
 *   - Clearstage Verified · 4.7 · 54 bookings · Audio and visual · Bengaluru · From ₹1,44,000 per event
 *   - Pixel and Pulse · 4.3 · 19 bookings · Audio and visual · Mysuru · From ₹72,000 per event · Saved
 * - Open requests view: list of active requests with budget range and matching providers count
 * - Saved partners shortcut: quick quote requesting for trusted vendors
 * - Responsive Web / Tablet / Mobile layouts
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
import { Stack, router } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  DiscoveryMode,
  DiscoveryProvider,
  SEED_DISCOVERY_PROVIDERS,
  SEED_DISCOVERY_OPEN_REQUESTS,
  DISCOVERY_CATEGORIES,
  DISCOVERY_CITIES,
  BUDGET_FILTER_OPTIONS,
  filterDiscoveryProviders,
  toggleSaveProvider,
  formatINR,
} from '@/lib/discovery';

export default function DiscoveryScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl, localizeCategory } = useTranslation();
  const [mode, setMode] = useState<DiscoveryMode>('providers');
  const [providers, setProviders] = useState<DiscoveryProvider[]>(
    SEED_DISCOVERY_PROVIDERS
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [selectedBudgetIndex, setSelectedBudgetIndex] = useState(0);
  const [availableDec4Only, setAvailableDec4Only] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  // Modals
  const [quoteModalProvider, setQuoteModalProvider] =
    useState<DiscoveryProvider | null>(null);
  const [quoteNotes, setQuoteNotes] = useState('');
  const [selectedCityPickerOpen, setSelectedCityPickerOpen] = useState(false);
  const [selectedBudgetPickerOpen, setSelectedBudgetPickerOpen] = useState(false);

  // Toast / feedback message
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNoticeMessage(msg);
    setTimeout(() => setNoticeMessage(null), 3500);
  };

  const selectedBudgetOption = BUDGET_FILTER_OPTIONS[selectedBudgetIndex];

  const filteredProviders = filterDiscoveryProviders(providers, {
    category: selectedCategory,
    city: selectedCity,
    budgetMax: selectedBudgetOption.maxAmount,
    availableDate: availableDec4Only ? '2026-12-04' : undefined,
    verifiedOnly,
    searchQuery,
    savedOnly: mode === 'saved_partners',
  });

  const handleToggleSave = (providerId: string) => {
    const { updatedProviders, targetProvider, isNowSaved } = toggleSaveProvider(
      providerId,
      providers
    );
    setProviders(updatedProviders);
    showToast(
      isNowSaved
        ? `${tl('Saved')} "${targetProvider.name}" ${tl('to trusted partners.')}`
        : `${tl('Removed')} "${targetProvider.name}" ${tl('from saved partners.')}`
    );
  };

  const handleSendQuoteRequest = () => {
    if (!quoteModalProvider) return;
    showToast(
      `${tl('Quote request dispatched to')} ${quoteModalProvider.name} ${tl('for Dec 4!')}`
    );
    setQuoteModalProvider(null);
    setQuoteNotes('');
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
          {/* HEADER ROW WITH DISCOVER TITLE & MODE SWITCHER */}
          <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
            <View>
              <Text style={styles.pageTitle}>{t('nav.discover')}</Text>
              <Text style={styles.pageSubtitle}>
                {tl('Verified B2B Event Services, Open Requests & Saved Partners')}
              </Text>
            </View>

            {/* MODE SWITCHER: Providers | Open requests | Saved partners */}
            <View style={styles.modeToggleGroup}>
              <TouchableOpacity
                style={[
                  styles.modeToggleBtn,
                  mode === 'providers' && styles.modeToggleBtnActive,
                ]}
                onPress={() => setMode('providers')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modeToggleText,
                    mode === 'providers' && styles.modeToggleTextActive,
                  ]}
                >
                  {tl('Providers')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeToggleBtn,
                  mode === 'open_requests' && styles.modeToggleBtnActive,
                ]}
                onPress={() => setMode('open_requests')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modeToggleText,
                    mode === 'open_requests' && styles.modeToggleTextActive,
                  ]}
                >
                  {tl('Open requests')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeToggleBtn,
                  mode === 'saved_partners' && styles.modeToggleBtnActive,
                ]}
                onPress={() => setMode('saved_partners')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modeToggleText,
                    mode === 'saved_partners' && styles.modeToggleTextActive,
                  ]}
                >
                  {tl('Saved partners')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* SEARCH SERVICES BAR */}
          <View style={styles.searchBarCard}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={tl('Search services, for example "AV setup"')}
              placeholderTextColor="#64748B"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={styles.clearSearchBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* CATEGORY FILTER CHIPS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryChipsRow}
          >
            {DISCOVERY_CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={localizeCategory(cat)}
                  style={[
                    styles.categoryChip,
                    isActive && styles.categoryChipActive,
                  ]}
                  onPress={() => setSelectedCategory(cat)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      isActive && styles.categoryChipTextActive,
                    ]}
                  >
                    {localizeCategory(cat)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* FILTER ROW: CITY | BUDGET | DATE FILTER | VERIFIED TOGGLE */}
          <View style={[styles.filterRow, isMobile && styles.filterRowMobile]}>
            {/* 1. City / Location selector */}
            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => setSelectedCityPickerOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownBtnLabel}>📍 {tl(selectedCity)}</Text>
              <Text style={styles.dropdownChevron}>▼</Text>
            </TouchableOpacity>

            {/* 2. Budget selector */}
            <TouchableOpacity
              style={styles.dropdownBtn}
              onPress={() => setSelectedBudgetPickerOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownBtnLabel}>
                💰 {tl(selectedBudgetOption.label)}
              </Text>
              <Text style={styles.dropdownChevron}>▼</Text>
            </TouchableOpacity>

            {/* 3. Date availability filter (Available Dec 4) */}
            <TouchableOpacity
              style={[
                styles.dateFilterBtn,
                availableDec4Only && styles.dateFilterBtnActive,
              ]}
              onPress={() => setAvailableDec4Only(!availableDec4Only)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.dateFilterBtnText,
                  availableDec4Only && styles.dateFilterBtnTextActive,
                ]}
              >
                📅 {tl('Available Dec 4')} {availableDec4Only ? '✓' : ''}
              </Text>
            </TouchableOpacity>

            {/* 4. Verified only toggle */}
            <TouchableOpacity
              style={[
                styles.verifiedToggleBtn,
                verifiedOnly && styles.verifiedToggleBtnActive,
              ]}
              onPress={() => setVerifiedOnly(!verifiedOnly)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.verifiedToggleBtnText,
                  verifiedOnly && styles.verifiedToggleBtnTextActive,
                ]}
              >
                🛡️ {tl('Verified only')} {verifiedOnly ? '✓' : ''}
              </Text>
            </TouchableOpacity>
          </View>

          {/* MAIN CONTENT DISPLAY ACCORDING TO ACTIVE MODE */}
          {mode === 'open_requests' ? (
            /* ================= OPEN REQUESTS VIEW ================= */
            <View style={styles.openRequestsContainer}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {tl('Open Requests Posted by Network Partners')}
                </Text>
                <Text style={styles.sectionSub}>
                  {tl('Broadcasted gigs accepting quotes from verified vendors.')}
                </Text>
              </View>

              <View style={styles.openRequestsGrid}>
                {SEED_DISCOVERY_OPEN_REQUESTS.map((req) => (
                  <View key={req.id} style={styles.openRequestCard}>
                    <View style={styles.openRequestHeader}>
                      <View style={styles.categoryPill}>
                        <Text style={styles.categoryPillText}>
                          {req.category}
                        </Text>
                      </View>
                      <Text style={styles.openRequestCloses}>
                        {tl('Closes')} {req.closesDate}
                      </Text>
                    </View>

                    <Text style={styles.openRequestTitle}>{req.title}</Text>
                    <Text style={styles.openRequestMeta}>
                      📍 {req.city} · 📅 {req.dateStr}
                    </Text>

                    <View style={styles.openRequestFooter}>
                      <View>
                        <Text style={styles.budgetLabel}>{tl('Budget range')}</Text>
                        <Text style={styles.budgetVal}>{req.budgetRange}</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.quoteBtn}
                        onPress={() => router.push('/(auth)/quote-form' as any)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.quoteBtnText}>{tl('Send quote')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            /* ================= PROVIDERS / SAVED PARTNERS VIEW ================= */
            <View style={styles.providersContainer}>
              <View style={styles.resultsInfoRow}>
                <Text style={styles.resultsCountText}>
                  {filteredProviders.length}{' '}
                  {mode === 'saved_partners' ? tl('Saved Partners') : tl('Providers Found')}
                </Text>
                {availableDec4Only && (
                  <View style={styles.calendarFilterTag}>
                    <Text style={styles.calendarFilterTagText}>
                      ✓ {tl('Calendars checked for Dec 4 availability')}
                    </Text>
                  </View>
                )}
              </View>

              {filteredProviders.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>
                    {mode === 'saved_partners'
                      ? tl('No saved partners match your filters.')
                      : tl('No providers match your filter criteria.')}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    {tl('Try clearing date or budget filters to expand search results.')}
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.providersGrid,
                    (isTablet || !isMobile) && styles.providersGridMulti,
                  ]}
                >
                  {filteredProviders.map((prov) => {
                    return (
                      <View key={prov.id} style={styles.providerCard}>
                        {/* Top Row: Name, Verified Badge, Rating */}
                        <View style={styles.providerHeaderRow}>
                          <TouchableOpacity
                            style={styles.providerTitleCol}
                            onPress={() =>
                              router.push({
                                pathname: '/(auth)/provider-profile',
                                params: { id: prov.id },
                              } as any)
                            }
                            activeOpacity={0.7}
                          >
                            <View style={styles.nameBadgeRow}>
                              <Text style={styles.providerName}>
                                {prov.name}
                              </Text>
                              {prov.verified && (
                                <View style={styles.verifiedBadge}>
                                  <Text style={styles.verifiedBadgeText}>
                                    {tl('Verified')}
                                  </Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.providerLocation}>
                              {prov.location}
                            </Text>
                          </TouchableOpacity>

                          <View style={styles.ratingBox}>
                            <Text style={styles.ratingNumber}>
                              ★ {prov.rating}
                            </Text>
                            <Text style={styles.bookingsCount}>
                              · {prov.bookingsCount} {tl('bookings')}
                            </Text>
                          </View>
                        </View>

                        {/* Starting Price */}
                        <View style={styles.pricingRow}>
                          <Text style={styles.startingPriceText}>
                            {tl('From')} {formatINR(prov.startingPrice)} {tl('per event')}
                          </Text>
                          <Text style={styles.replyTimeText}>
                            {tl('Replies in')} ~{prov.typicalReply}
                          </Text>
                        </View>

                        {/* Bio snippet if present */}
                        {prov.bio && (
                          <Text style={styles.bioText} numberOfLines={2}>
                            {prov.bio}
                          </Text>
                        )}

                        {/* Action CTAs: [Request quote] and [Save / Saved] */}
                        <View style={styles.cardActionsRow}>
                          <TouchableOpacity
                            style={styles.requestQuoteBtn}
                            onPress={() => setQuoteModalProvider(prov)}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.requestQuoteBtnText}>
                              {tl('Request quote')}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.savePartnerBtn,
                              prov.isSaved && styles.savePartnerBtnActive,
                            ]}
                            onPress={() => handleToggleSave(prov.id)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.savePartnerBtnText,
                                prov.isSaved && styles.savePartnerBtnTextActive,
                              ]}
                            >
                              {prov.isSaved ? `★ ${tl('Saved')}` : `☆ ${tl('Save')}`}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* FOOTNOTE BOX (PDF PAGE 10) */}
          <View style={styles.footnoteBox}>
            <Text style={styles.footnoteText}>
              {tl('Filtering by availability on a date uses providers\' calendars, which links discovery directly to the calendar. Saved partners get a shortcut when posting a request, supporting the hybrid public and trusted-partner model.')}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* REQUEST QUOTE MODAL */}
      <Modal
        visible={Boolean(quoteModalProvider)}
        transparent
        animationType="fade"
        onRequestClose={() => setQuoteModalProvider(null)}
      >
        <View style={styles.modalOverlay}>
          {quoteModalProvider && (
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {tl('Request Quote from')} {quoteModalProvider.name}
              </Text>
              <Text style={styles.modalSubtitle}>
                {tl('Pre-filled for Dec 4, 2026')} · {quoteModalProvider.city}. {tl('Provider will respond with scope and price.')}
              </Text>

              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>{tl('Service Scope & Notes')}</Text>
                <TextInput
                  style={[styles.modalInput, styles.modalTextArea]}
                  value={quoteNotes}
                  onChangeText={setQuoteNotes}
                  placeholder={tl('Need 2 wireless mics, projector, and on-site technician...')}
                  placeholderTextColor="#64748B"
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>{tl('Event Date & Location')}</Text>
                <Text style={styles.modalValueReadonly}>
                  Dec 4, 2026 · {quoteModalProvider.city}
                </Text>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setQuoteModalProvider(null)}
                >
                  <Text style={styles.modalCancelBtnText}>{tl('Cancel')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalConfirmBtn}
                  onPress={handleSendQuoteRequest}
                >
                  <Text style={styles.modalConfirmBtnText}>{tl('Dispatch Request')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* CITY PICKER MODAL */}
      <Modal
        visible={selectedCityPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedCityPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedCityPickerOpen(false)}
        >
          <View style={styles.pickerMenuCard}>
            <Text style={styles.pickerMenuTitle}>{tl('Select City')}</Text>
            {DISCOVERY_CITIES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.pickerMenuItem,
                  selectedCity === c && styles.pickerMenuItemActive,
                ]}
                onPress={() => {
                  setSelectedCity(c);
                  setSelectedCityPickerOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerMenuText,
                    selectedCity === c && styles.pickerMenuTextActive,
                  ]}
                >
                  {tl(c)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* BUDGET PICKER MODAL */}
      <Modal
        visible={selectedBudgetPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBudgetPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedBudgetPickerOpen(false)}
        >
          <View style={styles.pickerMenuCard}>
            <Text style={styles.pickerMenuTitle}>{tl('Budget Range')}</Text>
            {BUDGET_FILTER_OPTIONS.map((opt, idx) => (
              <TouchableOpacity
                key={opt.label}
                style={[
                  styles.pickerMenuItem,
                  selectedBudgetIndex === idx && styles.pickerMenuItemActive,
                ]}
                onPress={() => {
                  setSelectedBudgetIndex(idx);
                  setSelectedBudgetPickerOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerMenuText,
                    selectedBudgetIndex === idx && styles.pickerMenuTextActive,
                  ]}
                >
                  {tl(opt.label)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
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
    gap: 16,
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

  // HEADER ROW
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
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

  // SEARCH BAR
  searchBarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#F8FAFC',
    paddingVertical: 8,
  },
  clearSearchBtn: {
    color: '#64748B',
    fontSize: 14,
    padding: 4,
  },

  // CATEGORY CHIPS
  categoryChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  categoryChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  categoryChipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // FILTER ROW
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 8,
  },
  dropdownBtnLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  dropdownChevron: {
    fontSize: 9,
    color: '#94A3B8',
  },
  dateFilterBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  dateFilterBtnActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderColor: '#38BDF8',
  },
  dateFilterBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  dateFilterBtnTextActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  verifiedToggleBtn: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  verifiedToggleBtnActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
  },
  verifiedToggleBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  verifiedToggleBtnTextActive: {
    color: '#34D399',
    fontWeight: '700',
  },

  // RESULTS HEADER
  resultsInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  resultsCountText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  calendarFilterTag: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  calendarFilterTagText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
  },

  // PROVIDERS GRID
  providersContainer: {
    gap: 12,
  },
  providersGrid: {
    gap: 14,
  },
  providersGridMulti: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  providerCard: {
    flex: 1,
    minWidth: 320,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 10,
  },
  providerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  providerTitleCol: {
    flex: 1,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  providerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  verifiedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  verifiedBadgeText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
  },
  providerLocation: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingNumber: {
    color: '#FBBF24',
    fontSize: 13,
    fontWeight: '700',
  },
  bookingsCount: {
    color: '#64748B',
    fontSize: 12,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 8,
  },
  startingPriceText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  replyTimeText: {
    fontSize: 11,
    color: '#64748B',
  },
  bioText: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 16,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  requestQuoteBtn: {
    flex: 1,
    backgroundColor: '#0284C7',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  requestQuoteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  savePartnerBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#334155',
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

  // OPEN REQUESTS VIEW
  openRequestsContainer: {
    gap: 14,
  },
  sectionHeader: {
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  sectionSub: {
    fontSize: 12,
    color: '#94A3B8',
  },
  openRequestsGrid: {
    gap: 12,
  },
  openRequestCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 8,
  },
  openRequestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryPill: {
    backgroundColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  categoryPillText: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '600',
  },
  openRequestCloses: {
    fontSize: 11,
    color: '#94A3B8',
  },
  openRequestTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  openRequestMeta: {
    fontSize: 12,
    color: '#94A3B8',
  },
  openRequestFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 8,
  },
  budgetLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  budgetVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#34D399',
  },
  quoteBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  quoteBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // EMPTY
  emptyBox: {
    padding: 36,
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
  },

  // FOOTNOTE
  footnoteBox: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    marginTop: 8,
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
    minHeight: 70,
    textAlignVertical: 'top',
  },
  modalValueReadonly: {
    fontSize: 13,
    color: '#38BDF8',
    fontWeight: '600',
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

  // PICKER MENU
  pickerMenuCard: {
    width: 260,
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#334155',
    elevation: 8,
  },
  pickerMenuTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    marginBottom: 6,
  },
  pickerMenuItem: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  pickerMenuItemActive: {
    backgroundColor: '#0284C7',
  },
  pickerMenuText: {
    fontSize: 13,
    color: '#E2E8F0',
  },
  pickerMenuTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
