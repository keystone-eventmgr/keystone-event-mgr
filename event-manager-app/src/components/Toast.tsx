/**
 * Toast notification component
 * Slides in from bottom, auto-dismisses after 2500ms.
 * Usage: const toastRef = useRef<ToastRef>(null); toastRef.current?.show({ message, type })
 */
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export interface ToastRef {
  show: (opts: { message: string; type?: 'success' | 'error' | 'info' }) => void;
}

interface ToastConfig {
  message: string;
  type: 'success' | 'error' | 'info';
}

const TYPE_COLORS: Record<'success' | 'error' | 'info', string> = {
  success: '#10B981',
  error: '#EF4444',
  info: '#38BDF8',
};

const TYPE_ICONS: Record<'success' | 'error' | 'info', string> = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
};

const Toast = forwardRef<ToastRef>((_, ref) => {
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const [config, setConfig] = useState<ToastConfig>({ message: '', type: 'info' });
  const [visible, setVisible] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useImperativeHandle(ref, () => ({
    show({ message, type = 'info' }) {
      // Cancel any pending hide timer
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }

      setConfig({ message, type });
      setVisible(true);

      // Reset position
      translateY.setValue(100);
      opacity.setValue(0);

      // Slide in
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-dismiss after 2500ms
      hideTimer.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: 100,
            duration: 260,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(() => setVisible(false));
      }, 2500);
    },
  }));

  if (!visible) {
    return null;
  }

  const accentColor = TYPE_COLORS[config.type];
  const icon = TYPE_ICONS[config.type];

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ translateY }], opacity },
      ]}
      pointerEvents="none"
    >
      <View style={[styles.pill, { borderLeftColor: accentColor }]}>
        <Text style={[styles.icon, { color: accentColor }]}>{icon}</Text>
        <Text style={styles.message} numberOfLines={2}>
          {config.message}
        </Text>
      </View>
    </Animated.View>
  );
});

Toast.displayName = 'Toast';
export default Toast;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 9999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    maxWidth: 420,
    width: '100%',
  },
  icon: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: 10,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 20,
  },
});
