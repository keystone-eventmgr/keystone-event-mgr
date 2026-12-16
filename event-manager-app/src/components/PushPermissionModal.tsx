/**
 * Phase 3: Friendly Pre-Permission Modal & iOS Safari "Add to Home Screen" Guide
 * Only requests Notification permission after explicit user tap.
 */
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Platform } from 'react-native';
import { FEATURE_FLAGS } from '@/lib/feature-flags';
import { useTranslation } from '@/lib/useTranslation';

interface PushPermissionModalProps {
  visible: boolean;
  userId: string;
  onClose: () => void;
  onSubscribed?: () => void;
}

export function detectIosSafariNonStandalone(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone);
  return isIos && !isStandalone;
}

export function PushPermissionModal({
  visible,
  userId,
  onClose,
  onSubscribed,
}: PushPermissionModalProps) {
  const { tl } = useTranslation();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!FEATURE_FLAGS.WEB_PUSH) return null;

  const needsIosInstall = detectIosSafariNonStandalone();

  const handleEnablePush = async () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setStatusMsg('Push notifications are not supported in this browser. Email fallback will be used.');
      return;
    }

    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setStatusMsg('Notification permission was declined. We will use email fallback when enabled.');
        setBusy(false);
        return;
      }

      const reg = await navigator.serviceWorker.register('/sw.js');
      const vapidKey =
        typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_VAPID_PUBLIC_KEY : undefined;

      if (vapidKey && reg.pushManager) {
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: vapidKey,
        });
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, subscription: sub.toJSON() }),
        });
      }

      setStatusMsg('✓ Push notifications enabled for this device!');
      onSubscribed?.();
      setTimeout(() => {
        setBusy(false);
        onClose();
      }, 1200);
    } catch {
      setStatusMsg('Could not complete push setup right now. Email fallback remains active.');
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>🔔 Smart Arrival Reminders</Text>

          {needsIosInstall ? (
            <View style={styles.iosBox}>
              <Text style={styles.iosHeading}>{tl('Install Keystone on iOS / iPadOS First')}</Text>
              <Text style={styles.iosStep}>1. Tap the Share button (⎙) in Safari.</Text>
              <Text style={styles.iosStep}>2. Choose “Add to Home Screen”.</Text>
              <Text style={styles.iosStep}>3. Open Keystone from your Home Screen, then tap Enable Push.</Text>
              <Text style={styles.iosNote}>
                Apple requires iOS 16.4+ and Home Screen installation for Web Push notifications.
              </Text>
            </View>
          ) : (
            <Text style={styles.body}>
              Get notified on your device—even when Keystone is closed—for new bookings,
              reschedules, cancellations, and leave-by reminders. Lock-screen alerts never
              display sensitive client notes.
            </Text>
          )}

          {statusMsg && <Text style={styles.statusText}>{statusMsg}</Text>}

          <View style={styles.actions}>
            {!needsIosInstall && (
              <TouchableOpacity
                style={styles.enableBtn}
                onPress={handleEnablePush}
                disabled={busy}
              >
                <Text style={styles.enableBtnText}>
                  {busy ? 'Enabling…' : 'Enable Push Notifications'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>{tl('Not Now')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#1E293B',
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 14,
  },
  title: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' },
  body: { fontSize: 14, color: '#CBD5E1', lineHeight: 20 },
  iosBox: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 6,
  },
  iosHeading: { fontSize: 14, fontWeight: '800', color: '#F5A623', marginBottom: 4 },
  iosStep: { fontSize: 13, color: '#F8FAFC', fontWeight: '600' },
  iosNote: { fontSize: 11, color: '#94A3B8', marginTop: 4 },
  statusText: { fontSize: 12, fontWeight: '700', color: '#F5A623' },
  actions: { gap: 8, marginTop: 4 },
  enableBtn: {
    backgroundColor: '#F5A623',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  enableBtnText: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  closeBtn: { paddingVertical: 10, alignItems: 'center' },
  closeBtnText: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
});
