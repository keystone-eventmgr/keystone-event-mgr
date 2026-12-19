/**
 * Top Global Navigation Bar - Matches the reference design (Option A)
 * Tabs: My Schedule | Jobs/Referrals | Noticeboard | Lead Creators | Profile
 * Integrated with Wireframe X10 Global Search & X11 Alert Preferences
 */
import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router, usePathname, useGlobalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlobalSearchOverlay, type SearchResultItem } from '@/components/GlobalSearchOverlay';
import { AlertPreferencesModal } from '@/components/AlertPreferencesModal';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import type { TranslationKey } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export type NavTabKey = 'schedule' | 'map' | 'chatbot' | 'jobs' | 'noticeboard' | 'leads' | 'profile';

interface NavItem {
  key: NavTabKey;
  labelKey: TranslationKey;
  route: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'schedule', labelKey: 'nav.calendar', route: '/calendar', icon: '📅' },
  { key: 'map', labelKey: 'nav.map', route: '/calendar?mode=map', icon: '🗺️' },
  { key: 'chatbot', labelKey: 'nav.chatbot', route: '/chatbot', icon: '🤖' },
  { key: 'jobs', labelKey: 'nav.jobs', route: '/referrals', icon: '💼' },
  { key: 'noticeboard', labelKey: 'nav.noticeboard', route: '/requests', icon: '📋' },
  { key: 'leads', labelKey: 'nav.discover', route: '/providers', icon: '⭐' },
  { key: 'profile', labelKey: 'nav.profile', route: '/profile', icon: '👤' },
];

export default function TopNavBar() {
  const pathname = usePathname();
  const params = useGlobalSearchParams<{ mode?: string }>();
  const [searchOverlayVisible, setSearchOverlayVisible] = useState(false);
  const [alertPreferencesVisible, setAlertPreferencesVisible] = useState(false);

  // Desktop keyboard-first hotkey: press "/" to open Global Search Overlay (Wireframe X10)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.addEventListener === 'function'
    ) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === '/' && !searchOverlayVisible) {
          const target = e.target as HTMLElement | null;
          if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
            return;
          }
          e.preventDefault();
          setSearchOverlayVisible(true);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        if (typeof window.removeEventListener === 'function') {
          window.removeEventListener('keydown', handleKeyDown);
        }
      };
    }
  }, [searchOverlayVisible]);

  const getActiveTab = (): NavTabKey => {
    const path = pathname || '';
    if (path.includes('/chatbot')) return 'chatbot';
    if (path.includes('/calendar') && params?.mode === 'map') return 'map';
    if (path.includes('/calendar') || path.includes('/bookings')) return 'schedule';
    if (path.includes('/referrals') || path.includes('/analytics')) return 'jobs';
    if (path.includes('/requests')) return 'noticeboard';
    if (path.includes('/providers')) return 'leads';
    if (path.includes('/profile') || path.includes('/dashboard')) return 'profile';
    return 'schedule';
  };

  const activeTab = getActiveTab();

  const handleSelectSearchResult = (item: SearchResultItem) => {
    if (item.category === 'events') {
      router.push('/calendar');
    } else if (item.category === 'requests') {
      router.push('/requests');
    } else if (item.category === 'providers') {
      router.push('/providers');
    }
  };

  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const insets = useSafeAreaInsets();
  const activeNavItem = NAV_ITEMS.find(i => i.key === activeTab);

  return (
    <View
      style={[
        styles.headerWrapper,
        {
          paddingTop: Math.max(insets.top + 6, 10),
          paddingHorizontal: isMobile ? 12 : 20,
        },
      ]}
    >
      <View style={[styles.topBarContent, isMobile && styles.topBarContentMobile]}>
        {/* On mobile, show brand badge; on tablet/desktop, show full navigation tabs */}
        {isMobile ? (
          <View style={styles.mobileBrandRow}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>Keystone</Text>
            </View>
            <Text style={styles.mobileActiveLabel}>{activeNavItem ? t(activeNavItem.labelKey) : ''}</Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.navContainer}
          >
            {NAV_ITEMS.map(item => {
              const isActive = activeTab === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.navTab, isActive && styles.navTabActive]}
                  onPress={() => router.push(item.route as unknown as Parameters<typeof router.push>[0])}
                  activeOpacity={0.8}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                >
                  <Text style={[styles.navIcon, isActive && styles.navIconActive]}>
                    {item.icon}
                  </Text>
                  <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                    {t(item.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Global Utilities: Language, Search (X10) & Alerts (X11) */}
        <View style={[styles.utilitiesRow, isMobile && styles.utilitiesRowMobile]}>
          <LanguageSwitcher compact />
          <TouchableOpacity
            style={[styles.searchTrigger, isMobile && styles.utilityCompactBtn]}
            onPress={() => setSearchOverlayVisible(true)}
            activeOpacity={0.8}
            accessibilityLabel={tl('Search events, requests, providers')}
          >
            <Text style={styles.searchTriggerIcon}>🔍</Text>
            {!isMobile && (
              <>
                <Text style={styles.searchTriggerPlaceholder}>{t('nav.search')}</Text>
                <View style={styles.slashKeyBadge}>
                  <Text style={styles.slashKeyText}>/</Text>
                </View>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.alertsTrigger, isMobile && styles.utilityCompactBtn]}
            onPress={() => router.push('/(auth)/messages' as any)}
            activeOpacity={0.8}
            accessibilityLabel={tl('Messages')}
            testID="top-nav-messages-btn"
          >
            <Text style={styles.alertsIcon}>💬</Text>
            <Text style={styles.alertsBadgeText}>
              {isMobile ? '(2)' : `${t('nav.messages')} (2)`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.alertsTrigger, isMobile && styles.utilityCompactBtn]}
            onPress={() => router.push('/(auth)/notifications' as any)}
            activeOpacity={0.8}
            accessibilityLabel={tl('Notifications')}
            testID="top-nav-notifications-btn"
          >
            <Text style={styles.alertsIcon}>🔔</Text>
            <Text style={styles.alertsBadgeText}>
              {isMobile ? '(5)' : `${t('nav.alerts')} (5)`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.adminSwitchBtn, isMobile && styles.utilityCompactBtn]}
            onPress={() => router.push('/(admin)/overview' as any)}
            activeOpacity={0.8}
            accessibilityLabel={tl('Admin Console')}
            testID="top-nav-admin-console-btn"
          >
            <Text style={styles.adminSwitchIcon}>⚙️</Text>
            {!isMobile && <Text style={styles.adminSwitchText}>{tl('Admin')}</Text>}
          </TouchableOpacity>
        </View>
      </View>

      {/* WIREFRAME X10 GLOBAL SEARCH OVERLAY */}
      <GlobalSearchOverlay
        visible={searchOverlayVisible}
        onClose={() => setSearchOverlayVisible(false)}
        onSelectItem={handleSelectSearchResult}
      />

      {/* WIREFRAME X11 ALERT PREFERENCES MODAL */}
      <AlertPreferencesModal
        visible={alertPreferencesVisible}
        onClose={() => setAlertPreferencesVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 20,
    zIndex: 100,
    elevation: 3,
  },
  topBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  topBarContentMobile: {
    gap: 8,
  },
  mobileBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    backgroundColor: '#1A2232',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  brandBadgeText: {
    color: '#F5A623',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  mobileActiveLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  navContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
  },
  navTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 8,
    backgroundColor: 'transparent',
  },
  navTabActive: {
    backgroundColor: '#F5A623',
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  navIcon: {
    fontSize: 16,
    color: '#334155',
  },
  navIconActive: {
    color: '#1A202C',
    fontWeight: '700',
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  navLabelActive: {
    color: '#1A202C',
    fontWeight: '700',
  },
  utilitiesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  utilitiesRowMobile: {
    gap: 6,
    width: '100%',
    justifyContent: 'flex-start',
  },
  utilityCompactBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
  },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchTriggerIcon: {
    fontSize: 12,
  },
  searchTriggerPlaceholder: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  slashKeyBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  slashKeyText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  alertsTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  alertsIcon: {
    fontSize: 13,
  },
  alertsBadgeText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
  },
  adminSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 5,
    borderWidth: 1,
    borderColor: '#334155',
  },
  adminSwitchIcon: {
    fontSize: 12,
  },
  adminSwitchText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F5A623',
  },
});

