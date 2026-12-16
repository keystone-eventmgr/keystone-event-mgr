/**
 * Phase 1: "Add to Calendar" Menu Component
 * Offers Apple / Device (.ics download), Google Calendar, and Outlook Web links
 * behind FEATURE_FLAGS.CALENDAR_ICS.
 */
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import type { Booking } from '@/types';
import { FEATURE_FLAGS } from '@/lib/feature-flags';
import { useTranslation } from '@/lib/useTranslation';
import {
  buildBookingIcs,
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  downloadIcsFile,
} from '@/lib/ics';

interface AddToCalendarMenuProps {
  booking: Booking;
  compact?: boolean;
}

export function AddToCalendarMenu({ booking, compact = false }: AddToCalendarMenuProps) {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!FEATURE_FLAGS.CALENDAR_ICS) {
    return null;
  }

  const handleDownloadIcs = () => {
    const ics = buildBookingIcs(booking);
    const downloaded = downloadIcsFile(`keystone-${booking.id}.ics`, ics);
    if (downloaded) {
      setFeedback('✓ Downloaded .ics file (Apple / Device Calendar)');
      setTimeout(() => setFeedback(null), 3500);
    } else {
      Alert.alert(
        'Apple / Device Calendar (.ics)',
        'Open this booking on Web to download the .ics file, or use your private Calendar Subscription feed.'
      );
    }
  };

  const handleOpenExternal = async (provider: 'google' | 'outlook') => {
    const url =
      provider === 'google'
        ? buildGoogleCalendarUrl(booking)
        : buildOutlookCalendarUrl(booking);
    try {
      await Linking.openURL(url);
      setFeedback(`✓ Opened ${provider === 'google' ? 'Google' : 'Outlook'} Calendar`);
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      Alert.alert('Calendar Link', url);
    }
  };

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <Text style={styles.heading}>📅 {t('cal.addToCalendar')}</Text>
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={styles.calBtn}
          onPress={handleDownloadIcs}
          activeOpacity={0.8}
          testID="add-to-calendar-apple"
        >
          <Text style={styles.calBtnText}>{t('cal.appleIcs')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.calBtn}
          onPress={() => handleOpenExternal('google')}
          activeOpacity={0.8}
          testID="add-to-calendar-google"
        >
          <Text style={styles.calBtnText}>{t('cal.googleCal')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.calBtn}
          onPress={() => handleOpenExternal('outlook')}
          activeOpacity={0.8}
          testID="add-to-calendar-outlook"
        >
          <Text style={styles.calBtnText}>{t('cal.outlookCal')}</Text>
        </TouchableOpacity>
      </View>

      {feedback && <Text style={styles.feedbackText}>{feedback}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
    marginTop: 10,
  },
  containerCompact: {
    padding: 10,
    marginTop: 8,
  },
  heading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  calBtn: {
    flex: 1,
    minWidth: 84,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  calBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F5A623',
  },
  feedbackText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
});
