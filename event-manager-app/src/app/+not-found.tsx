/**
 * Fallback route for unmatched URLs / trailing-slash reloads on Web, Tablet & Mobile.
 * Safely redirects to the default Calendar page once root navigation is ready.
 */
import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router, useRootNavigationState } from 'expo-router';

export default function NotFoundFallback() {
  const rootNavigationState = useRootNavigationState();
  const isNavReady = Boolean(rootNavigationState?.key);

  useEffect(() => {
    if (!isNavReady) return;
    router.replace('/(auth)/calendar');
  }, [isNavReady]);

  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#F5A623" />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F4F8' },
});
