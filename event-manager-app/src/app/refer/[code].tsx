/**
 * Referral Landing Screen - Captures deep link referrals
 * Route: eventmanager://refer/:code or /refer/:code
 */
import { Text, View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { storage } from '@/lib/storage';
import REFERRAL_LIB from '@/lib/referral';
import { useTranslation } from '@/lib/useTranslation';

export default function ReferralLandingScreen() {
  const { t } = useTranslation();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [saved, setSaved] = useState(false);

  const referralCode = Array.isArray(code) ? code[0] : code || 'WELCOME';

  useEffect(() => {
    let isMounted = true;
    if (referralCode && referralCode !== 'WELCOME') {
      const record = REFERRAL_LIB.createAttributionRecord(referralCode);
      storage.setItem('referral:attribution', JSON.stringify(record)).then(() => {
        if (isMounted) setSaved(true);
      });
    }
    return () => {
      isMounted = false;
    };
  }, [referralCode]);

  const handleContinue = () => {
    router.replace('/login');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: 'Referral Invitation' }} />

      <View style={styles.card}>
        <Text style={styles.badge}>SPECIAL INVITATION</Text>
        <Text style={styles.title}>{t('screen.onboarding')}</Text>
        <Text style={styles.subtitle}>
          You were invited by a verified partner using the referral code below:
        </Text>

        <View style={styles.codeBox}>
          <Text style={styles.codeText}>{referralCode}</Text>
        </View>

        {saved && (
          <Text style={styles.savedNotice}>
            ✓ Referral code applied! 30-day attribution window active.
          </Text>
        )}

        <View style={styles.perks}>
          <Text style={styles.perkHeader}>Partner Perks:</Text>
          <Text style={styles.perkItem}>• 5% base commission on your first bookings</Text>
          <Text style={styles.perkItem}>• Tier upgrades at 10 (10%) and 50 (15%) referrals</Text>
          <Text style={styles.perkItem}>• Automated payouts when balance reaches $100</Text>
        </View>

        <TouchableOpacity style={styles.button} onPress={handleContinue}>
          <Text style={styles.buttonText}>Claim Invitation & Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#f8f9fa', padding: 24, justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 24, borderWidth: 1, borderColor: '#e5e5e5' },
  badge: { fontSize: 12, fontWeight: '700', color: '#007AFF', letterSpacing: 1, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: '700', color: '#111', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 16 },
  codeBox: { backgroundColor: '#f0f7ff', borderWidth: 1, borderColor: '#b8daff', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 12 },
  codeText: { fontSize: 20, fontWeight: '700', color: '#007AFF', fontFamily: 'monospace' },
  savedNotice: { fontSize: 13, color: '#28a745', fontWeight: '500', marginBottom: 16, textAlign: 'center' },
  perks: { backgroundColor: '#fdfdfd', borderWidth: 1, borderColor: '#eee', borderRadius: 8, padding: 16, marginBottom: 20 },
  perkHeader: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#333' },
  perkItem: { fontSize: 13, color: '#555', marginBottom: 4 },
  button: { backgroundColor: '#007AFF', padding: 16, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
