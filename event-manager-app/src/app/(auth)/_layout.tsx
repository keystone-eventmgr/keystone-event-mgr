/**
 * Protected routes layout - requires auth and renders persistent navigation & device mode tester
 */
import { Stack, router, usePathname, useRootNavigationState } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { AUTH_BYPASS_FOR_PREVIEW, getAuth } from '@/lib/auth';
import TopNavBar from '@/components/TopNavBar';
import MobileBottomNav from '@/components/MobileBottomNav';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

export default function ProtectedLayout() {
  const [user, setUser] = useState(getAuth.getCurrentUser());
  const [loading, setLoading] = useState(!AUTH_BYPASS_FOR_PREVIEW && !user);
  const { mode } = useResponsive();
  const { isRtl } = useTranslation();
  const pathname = usePathname();
  const rootNavigationState = useRootNavigationState();
  const isNavReady = Boolean(rootNavigationState?.key);

  useEffect(() => {
    let isMounted = true;
    if (!AUTH_BYPASS_FOR_PREVIEW && !user) {
      getAuth.init().then(() => {
        if (!isMounted) return;
        const current = getAuth.getCurrentUser();
        setUser(current);
        setLoading(false);
        if (!current && isNavReady) {
          const search =
            typeof window !== 'undefined' && window.location?.search
              ? window.location.search
              : '';
          const redirectTarget = `${pathname || '/calendar'}${search}`;
          router.replace(`/login?redirect=${encodeURIComponent(redirectTarget)}` as any);
        }
      });
    }
    return () => {
      isMounted = false;
    };
  }, [user, isNavReady, pathname]);

  if (!AUTH_BYPASS_FOR_PREVIEW && (loading || !user)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#F5A623" />
      </View>
    );
  }

  const isSimulatedMobile = mode === 'mobile';
  const isSimulatedTablet = mode === 'tablet';

  return (
    <View style={styles.outerContainer}>
      <View
        style={[
          styles.container,
          { direction: isRtl ? 'rtl' : 'ltr' },
          isSimulatedMobile && styles.mobileFrame,
          isSimulatedTablet && styles.tabletFrame,
        ]}
      >
        <TopNavBar />
        <View style={styles.content}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#F2F4F8' },
            }}
          >
            <Stack.Screen name="dashboard" />
            <Stack.Screen name="calendar" />
            <Stack.Screen name="chatbot" />
            <Stack.Screen name="services" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="notification-preferences" />
            <Stack.Screen name="bookings" />
            <Stack.Screen name="requests" />
            <Stack.Screen name="quote-form" />
            <Stack.Screen name="compare-quotes" />
            <Stack.Screen name="event-detail" />
            <Stack.Screen name="messages" />
            <Stack.Screen name="payments" />
            <Stack.Screen name="providers" />
            <Stack.Screen name="provider-profile" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="states-showcase" />
            <Stack.Screen name="referrals" />
            <Stack.Screen name="analytics" />
          </Stack>
        </View>
        <MobileBottomNav />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#0B0F17',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: '#F2F4F8',
    overflow: 'hidden',
  },
  mobileFrame: {
    maxWidth: 430,
    maxHeight: 920,
    borderRadius: 36,
    borderWidth: 8,
    borderColor: '#1E293B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 28,
    elevation: 20,
    marginVertical: 16,
  },
  tabletFrame: {
    maxWidth: 860,
    maxHeight: 1180,
    borderRadius: 24,
    borderWidth: 6,
    borderColor: '#1E293B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 16,
    marginVertical: 16,
  },
  content: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F4F8',
  },
});
