/**
 * Mobile Companion Navigation Bar (Wireframe Screen M1–M5)
 * Reference: PDF Page 26
 * 
 * Wireframe specification:
 * - 5 bottom tabs: [ Home | Calendar | Requests | Messages | More ]
 * - "Bottom tabs hold the four daily tasks; 'More' opens payments, notifications, and settings."
 * - "Actions such as quoting, confirming, and approving are one tap from the list so no one needs a desktop."
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { router, usePathname, useLocalSearchParams } from 'expo-router';
import { useTranslation } from '@/lib/useTranslation';

export type MobileTabKey = 'today' | 'calendar' | 'map' | 'requests' | 'jobs';

interface MobileNavItem {
  key: MobileTabKey;
  labelKey: 'screen.mobileHome' | 'nav.calendar' | 'nav.map' | 'nav.noticeboard' | 'nav.jobs';
  route?: string;
  icon: string;
}

const MOBILE_TABS: MobileNavItem[] = [
  { key: 'today', labelKey: 'screen.mobileHome', route: '/(mobile)/home', icon: '☀' },
  { key: 'calendar', labelKey: 'nav.calendar', route: '/(mobile)/calendar', icon: '▣' },
  { key: 'map', labelKey: 'nav.map', route: '/(mobile)/calendar?mode=map', icon: '▥' },
  { key: 'requests', labelKey: 'nav.noticeboard', route: '/(mobile)/requests', icon: '▤' },
  { key: 'jobs', labelKey: 'nav.jobs', route: '/(auth)/referrals', icon: '▣' },
];

function MapTabIcon({ active }: { active: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" style={styles.mapTabIcon}>
      <Path
        fill={active ? '#0F172A' : '#64748B'}
        opacity={active ? 1 : 0.6}
        d="M20.5 3 20.34 3.03 15 5.1 9 3 3.36 4.93c-.21.07-.36.25-.36.48v14.97c0 .32.29.55.61.48L9 19l6 2 5.64-1.93c.21-.07.36-.25.36-.48V3.5c0-.32-.29-.55-.61-.5ZM8 18.24l-3 1.03V6.47l3-1.03v12.8Zm6 1.29-4-1.33V5.47l4 1.33v12.73Zm5-1-3 1.03V5.76l3-1.03v12.8Z"
      />
    </Svg>
  );
}

export function MobileCompanionNav() {
  const pathname = usePathname();
  const params = useLocalSearchParams();
  const { t } = useTranslation();
  const getActiveTab = (): MobileTabKey => {
    if (pathname.includes('/(mobile)/home')) return 'today';
    if (pathname.includes('/calendar') && params.mode === 'map') return 'map';
    if (pathname.includes('/calendar')) return 'calendar';
    if (pathname.includes('/requests')) return 'requests';
    if (pathname.includes('/referrals')) return 'jobs';
    return 'today';
  };

  const activeTab = getActiveTab();

  const handleTabPress = (tab: MobileNavItem) => {
    if (tab.key === 'map') {
      router.push({
        pathname: '/(mobile)/calendar',
        params: { mode: 'map' },
      } as Parameters<typeof router.push>[0]);
      return;
    }
    if (tab.route) {
      router.push(tab.route as unknown as Parameters<typeof router.push>[0]);
    }
  };

  return (
    <>
      <View style={styles.navContainer}>
        <View style={styles.tabRow}>
          {MOBILE_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                onPress={() => handleTabPress(tab)}
                activeOpacity={0.7}
              >
                {tab.key === 'map' ? (
                  <MapTabIcon active={isActive} />
                ) : (
                  <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                    {tab.icon}
                  </Text>
                )}
                <Text
                  style={[styles.tabLabel, isActive && styles.tabLabelActive]}
                  numberOfLines={1}
                >
                  {t(tab.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

    </>
  );
}

const styles = StyleSheet.create({
  navContainer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 20,
    paddingTop: 8,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 12,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: '#F8FAFC',
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 2,
    opacity: 0.6,
  },
  mapTabIcon: {
    marginBottom: 2,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  tabLabelActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 36,
  },
  sheetDragHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#CBD5E1',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  sheetSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
    marginTop: 2,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetItemIcon: {
    fontSize: 22,
    marginRight: 14,
  },
  sheetItemBody: {
    flex: 1,
  },
  sheetItemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  sheetItemSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  sheetChevron: {
    fontSize: 20,
    color: '#94A3B8',
    fontWeight: '600',
  },
  sheetCloseBtn: {
    marginTop: 20,
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  sheetCloseBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
});
