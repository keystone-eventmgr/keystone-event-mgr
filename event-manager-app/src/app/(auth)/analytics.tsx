/**
 * Analytics Dashboard Screen - Shows metrics and performance with charts
 */
import { Text, View, StyleSheet, ScrollView } from 'react-native';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { getAuth } from '@/lib/auth';
import { User } from '@/types';
import { analytics, ReferralMetrics, UserMetrics } from '@/lib/analytics';
import REFERRAL_LIB from '@/lib/referral';
import { useTranslation } from '@/lib/useTranslation';

export default function AnalyticsScreen() {
  const { t, tl } = useTranslation();
  const [user] = useState<User | null>(() => getAuth.getCurrentUser());
  const [referralMetrics, setReferralMetrics] = useState<ReferralMetrics | null>(null);
  const [userMetrics, setUserMetrics] = useState<UserMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      const currentUser = getAuth.getCurrentUser();
      if (!currentUser) {
        if (isMounted) setLoading(false);
        return;
      }

      const referrals = analytics.getReferralMetrics(currentUser.id);
      const metrics = analytics.getUserMetrics(currentUser.id);

      if (isMounted) {
        setReferralMetrics(referrals);
        setUserMetrics(metrics);
        setLoading(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading || !referralMetrics || !userMetrics || !user) {
    return (
      <View style={styles.center}>
        <Text>{tl('Loading analytics...')}</Text>
      </View>
    );
  }

  const conversionRate = referralMetrics.totalReferrals > 0 
    ? (referralMetrics.convertedReferrals / referralMetrics.totalReferrals) * 100 
    : 0;

  const referralCount = user.referralCount ?? 0;
  const tier = user?.tier as 'bronze' | 'silver' | 'gold' || 'bronze';

  const chartData = [
    { day: 'Mon', referrals: 2, conversions: 1 },
    { day: 'Tue', referrals: 1, conversions: 0 },
    { day: 'Wed', referrals: 3, conversions: 2 },
    { day: 'Thu', referrals: 2, conversions: 1 },
    { day: 'Fri', referrals: 1, conversions: 1 },
    { day: 'Sat', referrals: 0, conversions: 0 },
    { day: 'Sun', referrals: 1, conversions: 0 },
  ];

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: t('screen.analytics') }} />
      
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{tl('Conversion Funnel')}</Text>
        <View style={styles.funnelRow}>
          <View style={styles.funnelItem}>
            <Text style={styles.number}>{referralMetrics.totalReferrals}</Text>
            <Text style={styles.label}>{tl('Total Shares')}</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
          <View style={styles.funnelItem}>
            <Text style={styles.number}>{referralMetrics.convertedReferrals}</Text>
            <Text style={styles.label}>{tl('Conversions')}</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
          <View style={styles.funnelItem}>
            <Text style={styles.number}>{conversionRate.toFixed(1)}%</Text>
            <Text style={styles.label}>{tl('Conversion Rate')}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{tl('Revenue & Commissions')}</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metricItem}>
            <Text style={styles.metricValue}>{userMetrics.totalBookings}</Text>
            <Text style={styles.metricLabel}>{tl('Total Bookings')}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricValue}>${userMetrics.revenue.toFixed(2)}</Text>
            <Text style={styles.metricLabel}>{tl('Revenue')}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricValue}>{userMetrics.completedBookings}</Text>
            <Text style={styles.metricLabel}>{tl('Completed')}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{tl('Referral Activity (7 Days)')}</Text>
        <View style={styles.chartContainer}>
          {chartData.map((item, i) => (
            <View key={i} style={styles.barContainer}>
              <View style={styles.barWrapper}>
                <View style={[
                  styles.bar,
                  { height: Math.max(item.conversions * 15, 10) }
                ]} />
              </View>
              <Text style={styles.dayLabel}>{item.day}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{tl('Referral Performance')}</Text>
        <Text style={styles.totalCommission}>
          Total Commission Earned: ${referralMetrics.totalCommissionEarned.toFixed(2)}
        </Text>
        
        {referralMetrics.topReferralCodes.length > 0 ? (
          <View style={{ marginTop: 12, gap: 8 }}>
            {referralMetrics.topReferralCodes.map(item => (
              <View key={item.code} style={styles.codeItem}>
                <Text style={styles.code}>{item.code}</Text>
                <Text style={styles.convCount}>{item.conversions} conversions</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.noData}>{tl('No referral data yet')}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{tl('Referral Tier Progress')}</Text>
        <Text style={styles.tierInfo}>
          Current: {tier?.toUpperCase()} ({referralCount} referrals)
        </Text>
        
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill,
              { width: `${Math.min(referralCount, 50) / 50 * 100}%` }
            ]} 
          />
        </View>
        
        <View style={styles.tierLabels}>
          <Text style={styles.tierLabel}>{tl('Silver (10)')}</Text>
          <Text style={styles.tierLabel}>{tl('Gold (50)')}</Text>
        </View>
        
        {tier !== 'gold' && referralCount >= REFERRAL_LIB.REFERRAL_SILVER_THRESHOLD - 5 && (
          <Text style={styles.nextTierTip}>
            🔥 5 more referrals to Gold tier (15% reward rate)!
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#f8f9fa', borderRadius: 8, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 12 },
  funnelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  funnelItem: { alignItems: 'center' },
  number: { fontSize: 24, fontWeight: '700', color: '#007AFF' },
  label: { fontSize: 12, color: '#666', marginTop: 4 },
  arrow: { fontSize: 20, color: '#666', textAlign: 'center' },
  metricsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  metricItem: { alignItems: 'center', flex: 1 },
  metricValue: { fontSize: 20, fontWeight: '600', color: '#007AFF' },
  metricLabel: { fontSize: 12, color: '#666', marginTop: 4 },
  totalCommission: { fontSize: 16, fontWeight: '500', marginBottom: 12 },
  codeItem: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#fff', borderRadius: 6 },
  code: { fontFamily: 'monospace', fontSize: 14, fontWeight: '500', color: '#007AFF' },
  convCount: { fontSize: 14, color: '#666' },
  noData: { color: '#999', textAlign: 'center', padding: 12 },
  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 120, marginTop: 8 },
  barContainer: { alignItems: 'center' },
  barWrapper: { height: 100, justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: 20, backgroundColor: '#007AFF', borderRadius: 4, maxWidth: 60 },
  dayLabel: { fontSize: 10, color: '#666', marginTop: 4 },
  progressBar: { height: 12, backgroundColor: '#e0e0e0', borderRadius: 6, overflow: 'hidden', marginTop: 12 },
  progressFill: { height: '100%', backgroundColor: '#007AFF' },
  tierLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  tierLabel: { fontSize: 12, color: '#666' },
  nextTierTip: { marginTop: 8, color: '#28a745', fontWeight: '500' },
  tierInfo: { fontSize: 14, color: '#666', marginBottom: 12 },
});