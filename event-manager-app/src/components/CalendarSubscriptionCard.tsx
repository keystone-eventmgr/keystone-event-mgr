/**
 * Phase 2: Private Calendar Subscription Card
 * Displays the user's secret webcal:// feed, copy/regenerate/revoke controls,
 * and delay disclaimer (Google Calendar may take 12-24h to refresh feeds).
 */
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { FEATURE_FLAGS } from '@/lib/feature-flags';
import { useTranslation } from '@/lib/useTranslation';
import { buildFeedUrls, calendarFeedApi } from '@/lib/calendar-feed';

interface CalendarSubscriptionCardProps {
  userId: string;
}

export function CalendarSubscriptionCard({ userId }: CalendarSubscriptionCardProps) {
  const { t, tl } = useTranslation();
  const [token, setToken] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!FEATURE_FLAGS.CALENDAR_FEED) return;
    calendarFeedApi.getOrCreateToken(userId).then((t) => setToken(t.token));
  }, [userId]);

  if (!FEATURE_FLAGS.CALENDAR_FEED) return null;

  const urls = token ? buildFeedUrls(token) : null;

  const handleCopyWebcal = async () => {
    if (!urls) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urls.webcalUrl);
        setFeedback('✓ Copied private webcal:// feed URL');
      } else {
        await Linking.openURL(urls.webcalUrl);
      }
    } catch {
      setFeedback('Feed URL ready above');
    }
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleRegenerate = async () => {
    const next = await calendarFeedApi.regenerateToken(userId);
    setToken(next.token);
    setFeedback('✓ Regenerated secret token (previous link revoked)');
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleRevoke = async () => {
    await calendarFeedApi.revokeToken(userId);
    setToken(null);
    setFeedback('Feed link revoked');
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>🔗 {t('cal.subscribeFeed')}</Text>
      <Text style={styles.subtitle}>
        Subscribe once in Apple Calendar, Google Calendar, or Outlook using your private feed URL.
        Only your own appointments are included (private notes are omitted).
      </Text>

      <View style={styles.noticeBox}>
        <Text style={styles.noticeText}>
          ⏱ Sync delay notice: Google Calendar can take 12–24 hours to refresh subscribed feeds and may ignore feed alarms. Keep push notifications enabled for urgent updates and reminders.
        </Text>
      </View>

      {urls ? (
        <View style={styles.urlBox}>
          <Text style={styles.urlText} numberOfLines={2}>
            {urls.webcalUrl}
          </Text>
        </View>
      ) : (
        <Text style={styles.revokedText}>{tl('No active feed token. Generate a new link below.')}</Text>
      )}

      <View style={styles.actionsRow}>
        {urls && (
          <TouchableOpacity style={styles.primaryBtn} onPress={handleCopyWebcal}>
            <Text style={styles.primaryBtnText}>{t('cal.copyFeedUrl')}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleRegenerate}>
          <Text style={styles.secondaryBtnText}>{urls ? t('cal.regenerateToken') : t('cal.copyFeedUrl')}</Text>
        </TouchableOpacity>
        {urls && (
          <TouchableOpacity style={styles.dangerBtn} onPress={handleRevoke}>
            <Text style={styles.dangerBtnText}>{tl('Revoke')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {feedback && <Text style={styles.feedbackText}>{feedback}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
    marginBottom: 16,
  },
  title: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#475569', lineHeight: 18 },
  noticeBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    padding: 10,
  },
  noticeText: { fontSize: 12, color: '#92400E', lineHeight: 17, fontWeight: '500' },
  urlBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  urlText: { fontSize: 12, color: '#0F172A', fontWeight: '600' },
  revokedText: { fontSize: 12, color: '#64748B', fontStyle: 'italic' },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  primaryBtn: { backgroundColor: '#1E293B', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  primaryBtnText: { color: '#F5A623', fontSize: 12, fontWeight: '800' },
  secondaryBtn: { backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  secondaryBtnText: { color: '#0F172A', fontSize: 12, fontWeight: '700' },
  dangerBtn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  dangerBtnText: { color: '#DC2626', fontSize: 12, fontWeight: '700' },
  feedbackText: { fontSize: 12, fontWeight: '700', color: '#10B981' },
});
