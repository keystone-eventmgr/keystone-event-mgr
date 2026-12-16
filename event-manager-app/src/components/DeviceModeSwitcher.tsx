import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import {
  useResponsive,
  setDeviceMode,
  type DeviceMode,
} from '@/lib/useResponsive';
import { router } from 'expo-router';
import { useTranslation } from '@/lib/useTranslation';

export default function DeviceModeSwitcher() {
  const { tl } = useTranslation();
  const { mode, tier, width } = useResponsive();
  const [minimized, setMinimized] = useState(true);

  const MODES: { id: DeviceMode; label: string; icon: string; desc: string }[] = [
    { id: 'mobile', label: 'Mobile', icon: '📱', desc: '390px' },
    { id: 'tablet', label: 'Tablet', icon: '📟', desc: '820px' },
    { id: 'desktop', label: 'Web', icon: '💻', desc: 'Desktop' },
    { id: 'auto', label: 'Auto', icon: '⚡', desc: 'Window' },
  ];

  if (minimized) {
    return (
      <View style={styles.minimizedContainer}>
        <TouchableOpacity
          style={styles.minimizedButton}
          onPress={() => setMinimized(false)}
          activeOpacity={0.8}
          testID="device-switcher-expand"
        >
          <Text style={styles.minimizedIcon}>
            {mode === 'mobile' ? '📱' : mode === 'tablet' ? '📟' : mode === 'desktop' ? '💻' : '⚡'}
          </Text>
          <Text style={styles.minimizedText}>{mode.toUpperCase()}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container} testID="device-mode-switcher">
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.titleIcon}>🧪</Text>
          <Text style={styles.titleText}>{tl('Layout Switcher')}</Text>
          <View style={styles.tierBadge}>
            <Text style={styles.tierBadgeText}>{tier.toUpperCase()} ({width}px)</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => setMinimized(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.closeBtnText}>—</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.buttonsRow}>
        {MODES.map((item) => {
          const isActive = mode === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.modeButton, isActive && styles.modeButtonActive]}
              onPress={() => {
                setDeviceMode(item.id);
                setMinimized(true);
              }}
              activeOpacity={0.8}
              testID={`device-mode-${item.id}`}
            >
              <Text style={styles.buttonIcon}>{item.icon}</Text>
              <Text style={[styles.buttonLabel, isActive && styles.buttonLabelActive]}>
                {item.label}
              </Text>
              <Text style={[styles.buttonDesc, isActive && styles.buttonDescActive]}>
                {item.desc}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.mobileCompanionLink}
        onPress={() =>
          router.push(
            '/(mobile)/home' as unknown as Parameters<typeof router.push>[0]
          )
        }
        activeOpacity={0.8}
      >
        <Text style={styles.mobileCompanionLinkText}>
          📱 Open Mobile Companion (M1–M5) →
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    zIndex: 999999,
    backgroundColor: 'rgba(26, 34, 50, 0.96)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3B4863',
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 12,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(12px)',
          userSelect: 'none',
        } as object)
      : {}),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleIcon: {
    fontSize: 14,
  },
  titleText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tierBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#2A364F',
  },
  tierBadgeText: {
    color: '#F5A623',
    fontSize: 10,
    fontWeight: '700',
  },
  closeBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#2A364F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 14,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#2A364F',
    minWidth: 64,
  },
  modeButtonActive: {
    backgroundColor: '#F5A623',
    borderColor: '#F5A623',
  },
  buttonIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  buttonLabel: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
  },
  buttonLabelActive: {
    color: '#1A2232',
  },
  buttonDesc: {
    color: '#94A3B8',
    fontSize: 9,
    marginTop: 1,
  },
  buttonDescActive: {
    color: '#4A3207',
    fontWeight: '600',
  },
  minimizedContainer: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    zIndex: 999999,
  },
  minimizedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1A2232',
    borderWidth: 1.5,
    borderColor: '#F5A623',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  minimizedIcon: {
    fontSize: 14,
  },
  minimizedText: {
    color: '#F5A623',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  mobileCompanionLink: {
    marginTop: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#3B4863',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileCompanionLinkText: {
    color: '#F5A623',
    fontSize: 10.5,
    fontWeight: '700',
  },
});
