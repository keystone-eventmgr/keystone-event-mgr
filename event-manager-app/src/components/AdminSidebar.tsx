import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import type { TranslationKey } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export type AdminTierMode = 'master' | 'partner';

interface AdminNavItem {
  id: string;
  label: string;
  labelKey?: TranslationKey;
  route: string;
  icon: string;
  badge?: string;
  tier?: AdminTierMode;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { id: 'overview', label: 'Overview', labelKey: 'screen.adminOverview', route: '/(admin)/overview', icon: '📊' },
  {
    id: 'master-categories',
    label: 'Master Categories',
    labelKey: 'adm.masterCategories',
    route: '/(admin)/master-categories',
    icon: '🗂️',
    badge: 'MASTER',
    tier: 'master',
  },
  {
    id: 'partner-categories',
    label: 'Partner Categories',
    labelKey: 'adm.partnerCategories',
    route: '/(admin)/partner-categories',
    icon: '🏷️',
    badge: 'PARTNER',
    tier: 'partner',
  },
  { id: 'team', label: 'Team and roles', labelKey: 'screen.adminTeam', route: '/(admin)/team', icon: '👥' },
  { id: 'billing', label: 'Billing', labelKey: 'screen.adminBilling', route: '/(admin)/billing', icon: '💳' },
  { id: 'activity', label: 'Activity log', labelKey: 'screen.adminActivity', route: '/(admin)/activity', icon: '📜' },
  { id: 'integrations', label: 'Integrations', labelKey: 'screen.adminIntegrations', route: '/(admin)/integrations', icon: '🔌' },
  { id: 'settings', label: 'Account settings', labelKey: 'screen.adminSettings', route: '/(admin)/settings', icon: '⚙️' },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const inferredTier: AdminTierMode = pathname.includes('master-categories')
    ? 'master'
    : 'partner';
  const [selectedTier, setSelectedTier] = useState<AdminTierMode>(inferredTier);
  const activeTier: AdminTierMode = pathname.includes('master-categories')
    ? 'master'
    : pathname.includes('partner-categories')
    ? 'partner'
    : selectedTier;

  const handleNavigate = (route: string) => {
    router.push(route as any);
  };

  const handleSelectTier = (tier: AdminTierMode) => {
    setSelectedTier(tier);
    router.push(
      (tier === 'master' ? '/(admin)/master-categories' : '/(admin)/partner-categories') as any
    );
  };

  const handleReturnToPartner = () => {
    router.push('/(auth)/calendar' as any);
  };

  if (isMobile) {
    // Mobile compact header with horizontal bar & back to partner
    return (
      <View style={styles.mobileNavContainer}>
        <View style={styles.mobileTopRow}>
          <View>
            <Text style={styles.brandTitle}>Brightbook</Text>
            <Text style={styles.brandSubtitle}>{tl('ADMIN CONSOLE')}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <LanguageSwitcher compact />
            <TouchableOpacity
              style={styles.mobileSwitchBtn}
              onPress={handleReturnToPartner}
              activeOpacity={0.8}
            >
              <Text style={styles.mobileSwitchBtnText}>⇄ {t('adm.switchToPartner')}</Text>
            </TouchableOpacity>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mobileScroll}>
          {ADMIN_NAV_ITEMS.map((item) => {
            const isActive = pathname.includes(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.mobilePill, isActive && styles.mobilePillActive]}
                onPress={() => handleNavigate(item.route)}
                activeOpacity={0.8}
              >
                <Text style={[styles.mobilePillText, isActive && styles.mobilePillTextActive]}>
                  {item.icon} {item.labelKey ? t(item.labelKey) : item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.sidebarContainer, isTablet && styles.sidebarTablet]}>
      {/* Brand Header */}
      <View style={styles.brandBox}>
        <Text style={styles.brandTitle}>Brightbook</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          <View style={styles.adminConsoleBadge}>
            <Text style={styles.brandSubtitle}>{tl('ADMIN CONSOLE')}</Text>
          </View>
          <LanguageSwitcher compact />
        </View>
      </View>

      {/* Account Switcher to Partner App */}
      <TouchableOpacity
        style={styles.partnerSwitchBtn}
        onPress={handleReturnToPartner}
        activeOpacity={0.8}
        testID="admin-switch-to-partner"
      >
        <Text style={styles.partnerSwitchIcon}>‹</Text>
        <Text style={styles.partnerSwitchText}>{tl('Back to Partner')}</Text>
      </TouchableOpacity>

      {/* Master Admin vs Partner Admin Tier Switcher */}
      <View style={styles.tierSwitcherBox}>
        <TouchableOpacity
          style={[styles.tierTab, activeTier === 'master' && styles.tierTabMasterActive]}
          onPress={() => handleSelectTier('master')}
          testID="admin-tier-master-btn"
        >
          <Text style={[styles.tierTabText, activeTier === 'master' && styles.tierTabTextActive]}>
            🛡️ {tl('Master')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tierTab, activeTier === 'partner' && styles.tierTabPartnerActive]}
          onPress={() => handleSelectTier('partner')}
          testID="admin-tier-partner-btn"
        >
          <Text style={[styles.tierTabText, activeTier === 'partner' && styles.tierTabTextActive]}>
            🏢 {tl('Partner')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      {/* Navigation Links */}
      <View style={styles.navLinks}>
        {ADMIN_NAV_ITEMS.map((item) => {
          const isActive = pathname.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => handleNavigate(item.route)}
              activeOpacity={0.8}
              testID={`admin-nav-${item.id}`}
            >
              <Text style={styles.navIcon}>{item.icon}</Text>
              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                {item.labelKey ? t(item.labelKey) : tl(item.label)}
              </Text>
              {item.badge && (
                <View
                  style={[
                    styles.navBadge,
                    item.tier === 'master' ? styles.navBadgeMaster : styles.navBadgePartner,
                  ]}
                >
                  <Text style={styles.navBadgeText}>{tl(item.badge)}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Organization Footer */}
      <View style={styles.sidebarFooter}>
        <Text style={styles.footerOrgName}>Northwind Events</Text>
        <Text style={styles.footerPlan}>{tl('Business Plan · 14/20')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebarContainer: {
    width: 240,
    backgroundColor: '#0F172A',
    borderRightWidth: 1,
    borderRightColor: '#1E293B',
    paddingVertical: 24,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  sidebarTablet: {
    width: 200,
    paddingHorizontal: 12,
  },
  brandBox: {
    marginBottom: 20,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
  },
  adminConsoleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  brandSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F5A623',
    letterSpacing: 0.8,
  },
  partnerSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 16,
  },
  partnerSwitchIcon: {
    color: '#F5A623',
    fontSize: 16,
    fontWeight: '700',
  },
  partnerSwitchText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginBottom: 16,
  },
  navLinks: {
    gap: 4,
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  navItemActive: {
    backgroundColor: '#1E293B',
    borderLeftWidth: 3,
    borderLeftColor: '#F5A623',
  },
  navIcon: {
    fontSize: 16,
  },
  navLabel: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  navLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tierSwitcherBox: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 3,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 3,
  },
  tierTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  tierTabMasterActive: {
    backgroundColor: '#F5A623',
  },
  tierTabPartnerActive: {
    backgroundColor: '#10B981',
  },
  tierTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  tierTabTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  navBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  navBadgeMaster: {
    backgroundColor: 'rgba(245, 166, 35, 0.2)',
  },
  navBadgePartner: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  navBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#E2E8F0',
  },
  sidebarFooter: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  footerOrgName: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  footerPlan: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 2,
  },
  mobileNavContainer: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  mobileTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  mobileSwitchBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  mobileSwitchBtnText: {
    color: '#F5A623',
    fontSize: 11,
    fontWeight: '700',
  },
  mobileScroll: {
    flexDirection: 'row',
  },
  mobilePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
    backgroundColor: '#1E293B',
  },
  mobilePillActive: {
    backgroundColor: '#F5A623',
  },
  mobilePillText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  mobilePillTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
});
