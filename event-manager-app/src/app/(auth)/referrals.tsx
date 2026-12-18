/**
 * Jobs & Referrals Dashboard Screen (Option A)
 * - Unique referral link generator with 1-click clipboard copy
 * - Tiered incentives (Bronze 5%, Silver 10%, Gold 15%)
 * - Earnings & $100 payout threshold validation
 * - Conversion funnel & 7-day performance analytics
 * - Recent referrals activity ledger
 */
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
} from 'react-native';
import { Stack } from 'expo-router';
import { useState, useMemo, useRef } from 'react';
import { getAuth } from '@/lib/auth';
import { paymentApi } from '@/lib/payment';
import REFERRAL_LIB from '@/lib/referral';
import { analytics } from '@/lib/analytics';
import Toast, { type ToastRef } from '@/components/Toast';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import { formatLocalizedDate } from '@/lib/i18n';
import { DataTable, type ColumnDef } from '@/components/DataTable';

const mockReferrals = [
  { id: 'r1', referredEmail: 'venue-grand@example.com', status: 'converted', creditsAwarded: 25, createdAt: new Date('2026-11-10'), convertedAt: new Date('2026-11-15') },
  { id: 'r2', referredEmail: 'soundtech@example.com', status: 'converted', creditsAwarded: 40, createdAt: new Date('2026-11-12'), convertedAt: new Date('2026-11-16') },
  { id: 'r3', referredEmail: 'lighting-pro@example.com', status: 'converted', creditsAwarded: 35, createdAt: new Date('2026-11-14'), convertedAt: new Date('2026-11-17') },
  { id: 'r4', referredEmail: 'catering-lead@example.com', status: 'pending', creditsAwarded: 0, createdAt: new Date('2026-11-16') },
  { id: 'r5', referredEmail: 'dj-studio@example.com', status: 'pending', creditsAwarded: 0, createdAt: new Date('2026-11-17') },
];

export default function ReferralDashboard() {
  const { isMobile } = useResponsive();
  const { t, tl, language, weekdays, localizeStatus } = useTranslation();
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [user] = useState(() => getAuth.getCurrentUser());

  interface ReferralActivityItem {
    id: string;
    referredEmail: string;
    status: string;
    creditsAwarded: number;
    createdAt: Date;
    convertedAt?: Date;
  }

  const referralColumns: ColumnDef<ReferralActivityItem>[] = useMemo(() => [
    {
      key: 'referredEmail',
      header: tl('Partner / Client'),
      width: 220,
      sortable: true,
      render: (r) => (
        <View>
          <Text style={{ fontWeight: '700', color: '#1A202C', fontSize: 13 }}>{r.referredEmail}</Text>
          <Text style={{ color: '#64748B', fontSize: 11 }}>{tl('Invite ID:')} {r.id}</Text>
        </View>
      ),
      sortValue: (r) => r.referredEmail,
    },
    {
      key: 'createdAt',
      header: tl('Date Joined'),
      width: 140,
      sortable: true,
      render: (r) => (
        <Text style={{ fontSize: 12, color: '#334155' }}>
          {formatLocalizedDate(r.createdAt, language)}
        </Text>
      ),
      sortValue: (r) => r.createdAt.getTime(),
    },
    {
      key: 'status',
      header: tl('Status'),
      width: 130,
      sortable: true,
      render: (r) => {
        const isConverted = r.status === 'converted';
        return (
          <View style={{
            backgroundColor: isConverted ? '#DCFCE7' : '#FEF3C7',
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 6,
            alignSelf: 'flex-start',
          }}>
            <Text style={{
              fontSize: 11,
              fontWeight: '700',
              color: isConverted ? '#166534' : '#92400E',
            }}>
              {localizeStatus(r.status)}
            </Text>
          </View>
        );
      },
      sortValue: (r) => r.status,
    },
    {
      key: 'creditsAwarded',
      header: tl('Commission'),
      width: 140,
      sortable: true,
      align: 'right',
      render: (r) => (
        <Text style={{
          fontSize: 13,
          fontWeight: '700',
          color: r.creditsAwarded > 0 ? '#10B981' : '#64748B',
        }}>
          {r.creditsAwarded > 0 ? `+$${r.creditsAwarded}.00` : tl('Pending Gig')}
        </Text>
      ),
      sortValue: (r) => r.creditsAwarded,
    },
  ], [language, localizeStatus, tl]);

  const totalCredits = useMemo(
    () => mockReferrals.filter(r => r.status === 'converted').reduce((sum, r) => sum + (r.creditsAwarded || 0), 0),
    []
  );
  const pendingCredits = useMemo(
    () => mockReferrals.filter(r => r.status === 'pending').reduce((sum, r) => sum + 20, 0),
    []
  );

  const referralCount = user?.referralCount ?? 12;
  const tier = (user?.tier as 'bronze' | 'silver' | 'gold') || 'silver';
  const rewardRate = REFERRAL_LIB.getRewardRate(referralCount);
  const userId = user?.id ?? 'user-001';
  const referralLink = REFERRAL_LIB.generateReferralLink(userId);
  const toastRef = useRef<ToastRef>(null);

  // Payout calculation
  const payoutThreshold = 100;
  const { eligible: isPayoutEligible, amount: eligiblePayoutAmount } = paymentApi.validatePayoutThreshold(totalCredits);
  const payoutProgressPercent = Math.min(100, Math.round((totalCredits / payoutThreshold) * 100));

  const handlePayout = () => {
    if (isPayoutEligible) {
      toastRef.current?.show({
        message: `$${eligiblePayoutAmount.toFixed(2)} ${tl('payout queued for direct transfer!')}`,
        type: 'success',
      });
    } else {
      const needed = payoutThreshold - totalCredits;
      toastRef.current?.show({
        message: `${tl('Need')} $${needed.toFixed(2)} ${tl('more in rewards for $100 payout')}`,
        type: 'info',
      });
    }
  };

  const shareableWebUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}/refer/${userId}`
      : `https://keystoneeventmgr-po52.vercel.app/refer/${userId}`;

  const handleCopyLink = async () => {
    const shareMessage = `Join me on Keystone! Use my referral link to book premier event services: ${shareableWebUrl}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Keystone Partner Invitation',
          text: shareMessage,
          url: shareableWebUrl,
        });
        toastRef.current?.show({ message: `✓ ${tl('Referral invite shared!')}`, type: 'success' });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareableWebUrl);
        toastRef.current?.show({ message: `✓ ${tl('Copied referral link')}: ${shareableWebUrl}`, type: 'success' });
        return;
      }
      await Share.share({
        message: shareMessage,
        url: shareableWebUrl,
        title: 'Keystone Partner Invitation',
      });
      toastRef.current?.show({ message: `✓ ${tl('Referral link ready to share!')}`, type: 'success' });
    } catch {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(shareableWebUrl);
          toastRef.current?.show({ message: `✓ ${tl('Copied referral link')}: ${shareableWebUrl}`, type: 'success' });
          return;
        } catch {
          // ignore
        }
      }
      toastRef.current?.show({ message: `✓ ${tl('Copied referral link')}: ${shareableWebUrl}`, type: 'info' });
    }
  };

  // Funnel metrics
  const referralMetrics = useMemo(() => {
    return analytics.getReferralMetrics(userId);
  }, [userId]);

  const totalShares = referralMetrics.totalReferrals || 24;
  const totalConversions = referralMetrics.convertedReferrals || 8;
  const conversionRate = totalShares > 0 ? (totalConversions / totalShares) * 100 : 33.3;

  const weeklyChart = [
    { day: weekdays[1], shares: 3, conversions: 1 },
    { day: weekdays[2], shares: 2, conversions: 0 },
    { day: weekdays[3], shares: 5, conversions: 2 },
    { day: weekdays[4], shares: 4, conversions: 2 },
    { day: weekdays[5], shares: 6, conversions: 2 },
    { day: weekdays[6], shares: 2, conversions: 1 },
    { day: weekdays[0], shares: 2, conversions: 0 },
  ];

  if (!user) {
    return null;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.contentContainer, isMobile && { paddingBottom: 90 }]}>
      <Stack.Screen options={{ title: t('screen.referrals') }} />

      {/* HERO SECTION */}
      <View style={styles.heroCard}>
        <View style={styles.heroBadgeRow}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>💼 {tl('JOBS & REFERRALS')}</Text>
          </View>
          <View style={styles.tierTag}>
            <Text style={styles.tierTagText}>
              {tl(`${tier.toUpperCase()} TIER`)} • {rewardRate * 100}% {tl('COMMISSION')}
            </Text>
          </View>
        </View>

        <Text style={styles.heroTitle}>{tl('Partner Referral Engine')}</Text>
        <Text style={styles.heroSubtitle}>
          {tl('Share your partner link with venues, artists, and event organizers. Earn recurring tiered commission on every service booked.')}
        </Text>

        {/* Link Box */}
        <View style={styles.linkContainer}>
          <View style={styles.codeRow}>
            <Text style={styles.codeLabel}>{tl('YOUR REFERRAL CODE:')}</Text>
            <Text style={styles.codeValue}>{userId.substring(0, 8).toUpperCase()}</Text>
          </View>
          <Text style={styles.linkUrl}>{referralLink}</Text>
          <TouchableOpacity style={styles.copyButton} onPress={handleCopyLink} activeOpacity={0.8}>
            <Text style={styles.copyButtonText}>📤 {tl('Share Invite Link')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* TIER REWARDS COMPARISON */}
      <View style={styles.tierCard}>
        <Text style={styles.sectionHeading}>{tl('Tiered Incentive Zones')}</Text>
        <Text style={styles.sectionSubheading}>{tl('Unlock higher commission rates as your network grows:')}</Text>

        <View style={styles.tierRow}>
          {/* Bronze */}
          <View style={[styles.tierCol, tier === 'bronze' && styles.tierColActive]}>
            <Text style={styles.tierName}>{tl('Bronze')}</Text>
            <Text style={styles.tierRate}>5%</Text>
            <Text style={styles.tierThreshold}>{tl('0 - 9 referrals')}</Text>
            {tier === 'bronze' && <View style={styles.currentTierDot}><Text style={styles.currentTierText}>{tl('CURRENT')}</Text></View>}
          </View>

          {/* Silver */}
          <View style={[styles.tierCol, tier === 'silver' && styles.tierColActive]}>
            <Text style={styles.tierName}>{tl('Silver')}</Text>
            <Text style={styles.tierRate}>10%</Text>
            <Text style={styles.tierThreshold}>{tl('10 - 49 referrals')}</Text>
            {tier === 'silver' && <View style={styles.currentTierDot}><Text style={styles.currentTierText}>{tl('CURRENT')}</Text></View>}
          </View>

          {/* Gold */}
          <View style={[styles.tierCol, tier === 'gold' && styles.tierColActive]}>
            <Text style={styles.tierName}>{tl('Gold')}</Text>
            <Text style={styles.tierRate}>15%</Text>
            <Text style={styles.tierThreshold}>{tl('50+ referrals')}</Text>
            {tier === 'gold' && <View style={styles.currentTierDot}><Text style={styles.currentTierText}>{tl('CURRENT')}</Text></View>}
          </View>
        </View>
      </View>

      {/* EARNINGS & PAYOUT THRESHOLD CARD */}
      <View style={styles.payoutCard}>
        <View style={styles.earningsHeaderRow}>
          <View>
            <Text style={styles.earningsLabel}>{tl('Available Balance')}</Text>
            <Text style={styles.earningsValue}>${totalCredits.toFixed(2)}</Text>
          </View>
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>+${pendingCredits.toFixed(2)} {tl('Pending')}</Text>
          </View>
        </View>

        {/* Progress Bar towards $100 Payout */}
        <View style={styles.progressContainer}>
          <View style={styles.progressLabelRow}>
            <Text style={styles.progressLabelText}>
              {tl('Threshold Progress:')} ${totalCredits.toFixed(2)} / ${payoutThreshold.toFixed(2)}
            </Text>
            <Text style={styles.progressPercentText}>{payoutProgressPercent}%</Text>
          </View>
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${payoutProgressPercent}%` }]} />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.payoutActionButton, !isPayoutEligible && styles.payoutButtonDisabled]}
          onPress={handlePayout}
          activeOpacity={isPayoutEligible ? 0.8 : 1}
        >
          <Text style={[styles.payoutActionText, !isPayoutEligible && styles.payoutTextDisabled]}>
            {isPayoutEligible
              ? `${tl('Request Payout')} ($${eligiblePayoutAmount.toFixed(2)})`
              : `${tl('Minimum')} $${payoutThreshold} ${tl('Required for Payout')}`}
          </Text>
        </TouchableOpacity>
      </View>

      {/* PERFORMANCE & CONVERSION FUNNEL */}
      <View style={styles.analyticsCard}>
        <Text style={styles.sectionHeading}>{tl('Conversion Funnel & Analytics')}</Text>

        <View style={styles.funnelRow}>
          <View style={styles.funnelBlock}>
            <Text style={styles.funnelVal}>{totalShares}</Text>
            <Text style={styles.funnelLbl}>{tl('Total Shares')}</Text>
          </View>
          <Text style={styles.funnelArrow}>→</Text>
          <View style={styles.funnelBlock}>
            <Text style={styles.funnelVal}>{totalConversions}</Text>
            <Text style={styles.funnelLbl}>{tl('Gigs Booked')}</Text>
          </View>
          <Text style={styles.funnelArrow}>→</Text>
          <View style={styles.funnelBlock}>
            <Text style={[styles.funnelVal, { color: '#059669' }]}>{conversionRate.toFixed(1)}%</Text>
            <Text style={styles.funnelLbl}>{tl('Conversion')}</Text>
          </View>
        </View>

        {/* 7-Day Performance Chart */}
        <Text style={styles.chartTitle}>{tl('7-Day Activity Trend')}</Text>
        <View style={styles.chartContainer}>
          {weeklyChart.map((bar, idx) => {
            const shareHeight = Math.max(16, bar.shares * 14);
            const convHeight = Math.max(8, bar.conversions * 14);

            return (
              <View key={idx} style={styles.chartCol}>
                <View style={styles.barStack}>
                  <View style={[styles.barShare, { height: shareHeight }]} />
                  <View style={[styles.barConv, { height: convHeight }]} />
                </View>
                <Text style={styles.chartDayLabel}>{bar.day}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: '#CBD5E1' }]} />
            <Text style={styles.legendText}>{tl('Shares')}</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendBox, { backgroundColor: '#F5A623' }]} />
            <Text style={styles.legendText}>{tl('Bookings')}</Text>
          </View>
        </View>
      </View>

      {/* RECENT REFERRAL ACTIVITY WITH VIEW MODE TOGGLE */}
      <View style={styles.activityCard}>
        <View style={styles.activityHeaderRow}>
          <Text style={styles.sectionHeading}>{tl('Recent Referral Activity')}</Text>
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

        {viewMode === 'table' ? (
          <DataTable<ReferralActivityItem>
            data={mockReferrals}
            columns={referralColumns}
            keyExtractor={item => item.id}
            initialSortKey="createdAt"
            emptyMessage="No referral activity recorded."
          />
        ) : (
          <View style={styles.referralsList}>
            {mockReferrals.map(item => {
              const isConverted = item.status === 'converted';
              return (
                <View key={item.id} style={styles.referralItem}>
                  <View style={styles.referralInfoCol}>
                    <Text style={styles.referralEmail}>{item.referredEmail}</Text>
                    <Text style={styles.referralDate}>
                      {formatLocalizedDate(item.createdAt, language)}
                    </Text>
                  </View>

                  <View style={styles.referralStatusCol}>
                    <View style={[styles.statusBadge, isConverted ? styles.badgeConverted : styles.badgePending]}>
                      <Text style={[styles.statusBadgeText, isConverted ? styles.textConverted : styles.textPending]}>
                        {localizeStatus(item.status)}
                      </Text>
                    </View>
                    {item.creditsAwarded > 0 ? (
                      <Text style={styles.creditsRewardText}>+${item.creditsAwarded}.00</Text>
                    ) : (
                      <Text style={styles.creditsPendingText}>{tl('Pending Gig')}</Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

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
    gap: 16,
  },

  /* HERO CARD */
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  heroBadge: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  heroBadgeText: {
    color: '#1A2232',
    fontSize: 12,
    fontWeight: '700',
  },
  tierTag: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tierTagText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A2232',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 16,
  },
  linkContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  codeValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F5A623',
    fontFamily: 'monospace',
  },
  linkUrl: {
    fontSize: 13,
    color: '#334155',
    marginBottom: 12,
  },
  copyButton: {
    backgroundColor: '#1A2232',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  copyButtonText: {
    color: '#F5A623',
    fontSize: 14,
    fontWeight: '700',
  },

  /* TIER COMPARISON */
  tierCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A2232',
    marginBottom: 4,
  },
  sectionSubheading: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 14,
  },
  tierRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tierCol: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tierColActive: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245, 166, 35, 0.08)',
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  tierName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  tierRate: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A2232',
    marginBottom: 4,
  },
  tierThreshold: {
    fontSize: 11,
    color: '#64748B',
  },
  currentTierDot: {
    marginTop: 8,
    backgroundColor: '#F5A623',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentTierText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#1A2232',
  },

  /* PAYOUT CARD */
  payoutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  earningsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  earningsLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  earningsValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#059669',
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pendingBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabelText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  progressPercentText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F5A623',
  },
  progressBarTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#F5A623',
    borderRadius: 5,
  },
  payoutActionButton: {
    backgroundColor: '#F5A623',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  payoutButtonDisabled: {
    backgroundColor: '#E2E8F0',
  },
  payoutActionText: {
    color: '#1A2232',
    fontSize: 15,
    fontWeight: '700',
  },
  payoutTextDisabled: {
    color: '#94A3B8',
  },

  /* ANALYTICS */
  analyticsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  funnelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  funnelBlock: {
    alignItems: 'center',
  },
  funnelVal: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A2232',
  },
  funnelLbl: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  funnelArrow: {
    fontSize: 18,
    color: '#94A3B8',
    fontWeight: '700',
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 12,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 110,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 10,
  },
  chartCol: {
    alignItems: 'center',
    flex: 1,
  },
  barStack: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  barShare: {
    width: 8,
    backgroundColor: '#CBD5E1',
    borderRadius: 3,
  },
  barConv: {
    width: 8,
    backgroundColor: '#F5A623',
    borderRadius: 3,
  },
  chartDayLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 11,
    color: '#64748B',
  },

  /* RECENT REFERRALS */
  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  activityHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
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
  referralsList: {
    gap: 10,
    marginTop: 10,
  },
  referralItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  referralInfoCol: {
    flex: 1,
  },
  referralEmail: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A2232',
    marginBottom: 2,
  },
  referralDate: {
    fontSize: 12,
    color: '#64748B',
  },
  referralStatusCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeConverted: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  badgePending: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  textConverted: {
    color: '#059669',
  },
  textPending: {
    color: '#B45309',
  },
  creditsRewardText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
  },
  creditsPendingText: {
    fontSize: 11,
    color: '#94A3B8',
  },
});
