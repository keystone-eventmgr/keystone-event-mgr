/**
 * Root entry point for Expo Router
 */
import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { AUTH_BYPASS_FOR_PREVIEW, getAuth } from '@/lib/auth';
import { useResponsive } from '@/lib/useResponsive';

export default function App() {
  const { isMobile, isTablet } = useResponsive();
  useEffect(() => {
    let isMounted = true;
    const checkAuth = async () => {
      if (AUTH_BYPASS_FOR_PREVIEW) {
        router.replace('/(mobile)/home');
        return;
      }
      await getAuth.init();
      if (!isMounted) return;
      const user = getAuth.getCurrentUser();
      if (user) {
        router.replace(isMobile || isTablet ? '/(mobile)/home' : '/(auth)/dashboard');
      } else {
        router.replace('/login');
      }
    };
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, [isMobile, isTablet]);

  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#007AFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
});