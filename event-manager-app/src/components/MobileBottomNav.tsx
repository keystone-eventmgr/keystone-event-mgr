/**
 * Mobile Bottom Navigation Bar
 * Shown exclusively on mobile viewports (< 768px) to provide thumb-friendly
 * 1-tap navigation across the 5 core Option A sections.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router, usePathname, useGlobalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import type { TranslationKey } from '@/lib/i18n';

export type NavTabKey = 'schedule' | 'map' | 'chatbot' | 'jobs' | 'noticeboard' | 'leads' | 'profile';

interface NavItem {
  key: NavTabKey;
  label: string;
  labelKey: TranslationKey;
  route: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'schedule', label: 'Calendar', labelKey: 'nav.calendar', route: '/calendar', icon: '📅' },
  { key: 'map', label: 'Map', labelKey: 'nav.map', route: '/calendar?mode=map', icon: '🗺️' },
  { key: 'chatbot', label: 'Chatbot', labelKey: 'nav.chatbot', route: '/chatbot', icon: '🤖' },
  { key: 'noticeboard', label: 'Noticeboard', labelKey: 'nav.noticeboard', route: '/requests', icon: '📋' },
  { key: 'jobs', label: 'Jobs', labelKey: 'nav.jobs', route: '/referrals', icon: '💼' },
  { key: 'profile', label: 'Profile', labelKey: 'nav.profile', route: '/profile', icon: '👤' },
];

export default function MobileBottomNav() {
  const { isMobile } = useResponsive();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const params = useGlobalSearchParams<{ mode?: string }>();

  if (!isMobile) {
    return null;
  }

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

  return (
    <View style={[styles.bottomBarWrapper, { paddingBottom: Math.max(insets.bottom + 6, 12) }]}>
      <View style={styles.navRow}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
              onPress={() => router.push(item.route as unknown as Parameters<typeof router.push>[0])}
              activeOpacity={0.7}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                {item.icon}
              </Text>
              <Text
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                {t(item.labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomBarWrapper: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 12,
    paddingTop: 8,
    paddingHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 90,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 2,
    borderRadius: 8,
    minWidth: 0,
    flex: 1,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(245, 166, 35, 0.12)',
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 3,
  },
  tabIconActive: {
    transform: [{ scale: 1.05 }],
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
  },
  tabLabelActive: {
    color: '#D97706',
    fontWeight: '700',
  },
});
