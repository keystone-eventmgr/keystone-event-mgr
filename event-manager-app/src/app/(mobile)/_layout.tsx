/**
 * Mobile Companion Root Layout (Screens M1–M5)
 * Reference: PDF Page 26
 * 
 * Includes:
 * - Simulated iOS Status Bar (9:41, cellular, wifi, battery)
 * - Device chassis container on larger displays with smooth elevation
 * - Persistent MobileCompanionNav with 5 wireframe tabs: [ Home | Calendar | Requests | Messages | More ]
 */

import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import { MobileCompanionNav } from '@/components/MobileCompanionNav';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

export default function MobileCompanionLayout() {
  const { isMobile, mode, width, height } = useResponsive();
  const { isRtl } = useTranslation();
  const window = useWindowDimensions();
  const previewWidth = Math.min(width, window.width - 48);
  const previewHeight = Math.min(height, window.height - 48);
  const isPreviewFrame = mode === 'mobile' || mode === 'tablet';

  return (
    <View style={[styles.outerContainer, mode !== 'auto' && styles.previewContainer, { direction: isRtl ? 'rtl' : 'ltr' } as any]}>
      <View
        style={[
          styles.phoneChassis,
          isPreviewFrame
            ? styles.previewChassis
            : isMobile
            ? styles.phoneChassisMobile
            : styles.webChassis,
          mode === 'tablet' && styles.tabletChassis,
          isPreviewFrame && { width: previewWidth, height: previewHeight },
        ]}
      >
        {/* SCREEN STACK */}
        <View style={styles.contentArea}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#F8FAFC' },
            }}
          >
            <Stack.Screen name="home" />
            <Stack.Screen name="calendar" />
            <Stack.Screen name="requests" />
            <Stack.Screen name="thread" />
            <Stack.Screen name="approval" />
          </Stack>
        </View>

        {/* PERSISTENT 5-TAB MOBILE COMPANION NAVIGATION */}
        <MobileCompanionNav />
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  phoneChassis: {
    width: '100%',
    maxWidth: 430,
    height: '100%',
    maxHeight: 900,
    backgroundColor: '#F8FAFC',
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: '#1E293B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.5,
    shadowRadius: 28,
    elevation: 20,
    marginVertical: 12,
  },
  phoneChassisMobile: {
    maxWidth: '100%',
    maxHeight: '100%',
    borderRadius: 0,
    borderWidth: 0,
    marginVertical: 0,
  },
  previewContainer: {
    backgroundColor: '#0F172A',
  },
  previewChassis: {
    flexShrink: 0,
  },
  webChassis: {
    width: '100%',
    maxWidth: '100%',
    height: '100%',
    maxHeight: '100%',
    borderRadius: 0,
    borderWidth: 0,
    marginVertical: 0,
  },
  tabletChassis: {
    maxWidth: 820,
    maxHeight: 1180,
  },
  statusBar: {
    height: 44,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  statusTime: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  statusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    fontSize: 10,
    color: '#64748B',
    letterSpacing: 1,
  },
  statusBattery: {
    fontSize: 12,
  },
  contentArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
});
