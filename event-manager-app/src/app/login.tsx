/**
 * Login Screen - Entry point for partners
 */
import { Text, View, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Stack, router, useLocalSearchParams, useRootNavigationState } from 'expo-router';
import { useEffect, useState } from 'react';
import { AUTH_BYPASS_FOR_PREVIEW, getAuth } from '@/lib/auth';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { isMobile, isTablet } = useResponsive();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ redirect?: string }>();
  const rootNavigationState = useRootNavigationState();
  const isNavReady = Boolean(rootNavigationState?.key);
  const targetRoute = (params?.redirect && params.redirect.startsWith('/'))
    ? params.redirect
    : '/(auth)/calendar';

  useEffect(() => {
    if (!isNavReady) return;
    if (AUTH_BYPASS_FOR_PREVIEW) {
      router.replace(targetRoute as any);
    }
  }, [isNavReady, targetRoute]);

  if (AUTH_BYPASS_FOR_PREVIEW) {
    return (
      <View style={[styles.container, styles.previewRedirect]}>
        <Text style={styles.logoText}>Opening Keystone…</Text>
      </View>
    );
  }

  const handleLogin = async () => {
    const success = await getAuth.login(email, password);
    if (success) {
      router.replace(targetRoute as any);
    } else {
      Alert.alert('Login Failed', 'Invalid credentials. Try: partner@event.local');
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Partner Login' }} />
      
      <View style={styles.logo}>
        <View style={styles.logoMark}><View style={styles.logoMarkInner} /></View>
        <Text style={styles.logoText}>Keystone</Text>
        <Text style={styles.logoSubtext}>The one booking everything else rests on.</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="partner@example.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.loginBtn} onPress={handleLogin}>
          <Text style={styles.loginText}>{t('auth.signInBtn')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.onboardingBtn}
          onPress={() => router.push('/onboarding' as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.onboardingBtnText}>New to Keystone? Start Partner Onboarding →</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.testHint}>
        Test: partner@event.local / password
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 24, justifyContent: 'center' },
  previewRedirect: { alignItems: 'center' },
  logo: { alignItems: 'center', marginBottom: 48 },
  logoMark: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#171B2E', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  logoMarkInner: { width: 30, height: 22, borderLeftWidth: 4, borderRightWidth: 4, borderBottomWidth: 4, borderTopWidth: 3, borderColor: '#F5A623' },
  logoText: { fontSize: 32, fontWeight: '900', color: '#171B2E', letterSpacing: -1 },
  logoSubtext: { fontSize: 13, color: '#64748B', marginTop: 6 },
  form: { gap: 16 },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 4 },
  input: { 
    borderWidth: 1, 
    borderColor: '#e5e5e5', 
    borderRadius: 8, 
    padding: 16,
    fontSize: 16,
  },
  loginBtn: { 
    backgroundColor: '#007AFF', 
    padding: 16, 
    borderRadius: 8, 
    alignItems: 'center',
    marginTop: 8,
  },
  loginText: { color: '#fff', fontWeight: '500', fontSize: 16 },
  onboardingBtn: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  onboardingBtnText: { color: '#0284C7', fontWeight: '600', fontSize: 14 },
  testHint: { marginTop: 24, textAlign: 'center', color: '#999', fontSize: 12 },
});