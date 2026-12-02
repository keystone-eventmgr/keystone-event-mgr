/**
 * Admin Console Root Layout (Screens A1–A6)
 * Features persistent dark sidebar navigation, responsive layout adaptation, and device mode switcher.
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import AdminSidebar from '@/components/AdminSidebar';
import { useResponsive } from '@/lib/useResponsive';

export default function AdminLayout() {
  const { isMobile, mode } = useResponsive();

  const isSimulatedMobile = mode === 'mobile';
  const isSimulatedTablet = mode === 'tablet';

  return (
    <View style={styles.outerContainer}>
      <View
        style={[
          styles.container,
          isSimulatedMobile && styles.mobileFrame,
          isSimulatedTablet && styles.tabletFrame,
        ]}
      >
        <View style={[styles.mainLayout, isMobile && styles.mainLayoutMobile]}>
          <AdminSidebar />
          <View style={styles.contentArea}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: '#F8FAFC' },
              }}
            >
              <Stack.Screen name="overview" />
              <Stack.Screen name="master-categories" />
              <Stack.Screen name="partner-categories" />
              <Stack.Screen name="team" />
              <Stack.Screen name="billing" />
              <Stack.Screen name="activity" />
              <Stack.Screen name="integrations" />
              <Stack.Screen name="settings" />
            </Stack>
          </View>
        </View>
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
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  mainLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  mainLayoutMobile: {
    flexDirection: 'column',
  },
  contentArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
});
