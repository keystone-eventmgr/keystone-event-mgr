/**
 * Admin Console Login Screen (/admin/login)
 * Enforces role === 'admin' before granting access to /(admin)/* routes.
 */
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Stack, router, useLocalSearchParams, useRootNavigationState } from 'expo-router';
import { getAuth } from '@/lib/auth';
import { useTranslation } from '@/lib/useTranslation';

export default function AdminLoginScreen() {
  const { t, tl } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const params = useLocalSearchParams<{ redirect?: string }>();
  const rootNavigationState = useRootNavigationState();
  const isNavReady = Boolean(rootNavigationState?.key);

  const targetRoute =
    params?.redirect && params.redirect.startsWith('/')
      ? params.redirect
      : '/(admin)/overview';

  useEffect(() => {
    if (!isNavReady) return;
    getAuth.initAdmin().then(() => {
      if (getAuth.getCurrentAdminUser()) {
        router.replace(targetRoute as any);
      }
    });
  }, [isNavReady, targetRoute]);

  const handleAdminLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password.trim()) {
      setErrorMsg(tl('Please enter both admin email and password.'));
      return;
    }
    const ok = await getAuth.loginAdmin(email, password);
    if (ok) {
      router.replace(targetRoute as any);
    } else {
      const msg = tl('Access denied. Valid administrator credentials are required.');
      setErrorMsg(msg);
      Alert.alert(tl('Admin Authentication Required'), msg);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: t('screen.adminLogin'), headerShown: false }} />

      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t('screen.adminLogin')}</Text>
        </View>
        <Text style={styles.title}>{t('screen.adminLogin')}</Text>
        <Text style={styles.subtitle}>
          {tl('Sign in with an administrator account to manage categories, billing, team roles, and platform settings.')}
        </Text>

        {errorMsg && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
          </View>
        )}

        <View style={styles.formGroup}>
          <Text style={styles.label}>{tl('Admin Email')}</Text>
          <TextInput
            style={styles.input}
            placeholder={tl('admin@event.local')}
            placeholderTextColor="#64748B"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            testID="admin-login-email"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>{tl('Password')}</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#64748B"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            testID="admin-login-password"
          />
        </View>

        <TouchableOpacity
          style={styles.loginBtn}
          onPress={handleAdminLogin}
          activeOpacity={0.85}
          testID="admin-login-submit"
        >
          <Text style={styles.loginBtnText}>{tl('Sign In to Admin Console')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.replace('/(auth)/calendar')}
          activeOpacity={0.8}
        >
          <Text style={styles.backBtnText}>{tl('← Return to Partner Calendar')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 14,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
    borderWidth: 1,
    borderColor: '#F5A623',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F5A623',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 19,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 8,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FCA5A5',
  },
  formGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  input: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#F8FAFC',
  },
  loginBtn: {
    backgroundColor: '#F5A623',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  loginBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  backBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
