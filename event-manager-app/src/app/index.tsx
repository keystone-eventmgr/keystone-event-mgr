/**
 * Root entry point for Expo Router
 */
import { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';
import { AUTH_BYPASS_FOR_PREVIEW, getAuth } from '@/lib/auth';
import { useResponsive } from '@/lib/useResponsive';

export default function App() {
  const { isMobile, isTablet } = useResponsive();
  const rootNavigationState = useRootNavigationState();
  const isNavReady = Boolean(rootNavigationState?.key);

  useEffect(() => {
    if (!isNavReady) return;
    let isMounted = true;
    const checkAuth = async () => {
      if (AUTH_BYPASS_FOR_PREVIEW) {
        router.replace('/(auth)/calendar');
        return;
      }
      await getAuth.init();
      if (!isMounted) return;
      const user = getAuth.getCurrentUser();
      if (user) {
        router.replace('/(auth)/calendar');
      } else {
        router.replace('/login');
      }
    };
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, [isNavReady, isMobile, isTablet]);

  return (
    <View style={styles.center}>
      <View style={styles.brandCard}>
        <Text style={styles.brandTitle}>Keystone</Text>
        <ActivityIndicator size="large" color="#F5A623" style={styles.spinner} />
        <Text style={styles.loadingLabel}>Loading your Calendar…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0F172A', padding: 24 },
  brandCard: { alignItems: 'center', backgroundColor: '#1E293B', paddingHorizontal: 32, paddingVertical: 28, borderRadius: 20, borderWidth: 1, borderColor: '#334155' },
  brandTitle: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  spinner: { marginVertical: 16 },
  loadingLabel: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
});