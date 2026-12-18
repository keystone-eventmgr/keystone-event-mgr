import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import {
  SEED_MAP_LOCATIONS,
  type MapEventLocation,
  generateMapsNavigationUrl,
  generatePhoneCallUrl,
  filterMapLocations,
} from '@/lib/calendar-map';
import { useTranslation } from '@/lib/useTranslation';

interface CalendarMapGuideProps {
  onSelectEventDetails?: (location: MapEventLocation) => void;
}

export function CalendarMapGuide({ onSelectEventDetails }: CalendarMapGuideProps) {
  const { t, tl, localizeCategory, localizeStatus } = useTranslation();
  const [selectedLoc, setSelectedLoc] = useState<MapEventLocation>(SEED_MAP_LOCATIONS[0]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'pending'>('all');
  const [readAloudMessage, setReadAloudMessage] = useState<string | null>(null);

  const displayedLocations = filterMapLocations(SEED_MAP_LOCATIONS, {
    status: statusFilter,
  });

  const handleOpenMaps = async (location: MapEventLocation) => {
    const url = generateMapsNavigationUrl(location);
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Linking.openURL(url);
      }
    } catch {
      Alert.alert(
        tl('Location Details'),
        `${location.venueName}\n${location.address}, ${location.city}\n\n${tl('Coordinates:')} ${location.lat}, ${location.lng}`
      );
    }
  };

  const handleCall = async (phone: string, name: string) => {
    const url = generatePhoneCallUrl(phone);
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(tl('Call Coordinator'), `${tl('Phone')}: ${phone}\n${tl('Coordinator')}: ${name}`);
    }
  };

  const handleReadAloud = (loc: MapEventLocation) => {
    const speechText = `${tl('Next destination')}: ${loc.title} (${loc.client}). ${tl('Location:')} ${loc.venueName}, ${loc.address}. ${loc.startTime} – ${loc.endTime} (${loc.estimatedDriveTime}).`;
    setReadAloudMessage(speechText);
    Alert.alert(`🔊 ${tl('Voice Summary')}`, speechText, [
      { text: tl('OK'), onPress: () => setReadAloudMessage(null) },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* ACCESSIBILITY HELPER BANNER */}
      <View style={styles.accessibilityBanner}>
        <View style={styles.bannerIconContainer}>
          <Text style={styles.bannerIcon}>📍</Text>
        </View>
        <View style={styles.bannerTextContainer}>
          <Text style={styles.bannerTitle}>{t('nav.map')} & {t('cal.directions')}</Text>
          <Text style={styles.bannerSubtitle}>
            {tl('Tap any pin on the map or tap the green button below to get direct driving directions.')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.bannerAudioBtn}
          onPress={() => handleReadAloud(selectedLoc)}
          accessibilityLabel={tl('Read current destination aloud')}
        >
          <Text style={styles.bannerAudioIcon}>🔊</Text>
          <Text style={styles.bannerAudioText}>{tl('Speak')}</Text>
        </TouchableOpacity>
      </View>

      {/* READ ALOUD VOICE CARD */}
      {readAloudMessage && (
        <View style={styles.voicePromptCard}>
          <Text style={styles.voicePromptIcon}>🔊</Text>
          <Text style={styles.voicePromptText}>{readAloudMessage}</Text>
          <TouchableOpacity
            onPress={() => setReadAloudMessage(null)}
            style={styles.voicePromptClose}
            accessibilityLabel={tl('Close voice message')}
          >
            <Text style={styles.voicePromptCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* QUICK FILTER BAR */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[styles.filterChip, statusFilter === 'all' && styles.filterChipActive]}
          onPress={() => setStatusFilter('all')}
        >
          <Text style={[styles.filterChipText, statusFilter === 'all' && styles.filterChipTextActive]}>
            {tl('All Places')} ({SEED_MAP_LOCATIONS.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, statusFilter === 'confirmed' && styles.filterChipActive]}
          onPress={() => setStatusFilter('confirmed')}
        >
          <Text style={[styles.filterChipText, statusFilter === 'confirmed' && styles.filterChipTextActive]}>
            🟢 {t('status.confirmed')} (4)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, statusFilter === 'pending' && styles.filterChipActive]}
          onPress={() => setStatusFilter('pending')}
        >
          <Text style={[styles.filterChipText, statusFilter === 'pending' && styles.filterChipTextActive]}>
            🟡 {t('status.pending')} (1)
          </Text>
        </TouchableOpacity>
      </View>

      {/* INTERACTIVE VISUAL MAP CANVAS */}
      <View style={styles.mapCanvasWrapper}>
        <View style={styles.mapCanvas}>
          {/* Simulated Geographic Grid Lines & Roadways */}
          <View style={[styles.mapRoadH, { top: '35%' }]} />
          <View style={[styles.mapRoadH, { top: '65%' }]} />
          <View style={[styles.mapRoadV, { left: '40%' }]} />
          <View style={[styles.mapRoadV, { left: '70%' }]} />
          <View style={[styles.mapExpressway, { top: '50%', transform: [{ rotate: '-25deg' }] }]} />

          {/* District Labels for Spatial Orientation */}
          <Text style={[styles.districtLabel, { top: 12, left: 16 }]}>{tl('CBD / Central')}</Text>
          <Text style={[styles.districtLabel, { top: 12, right: 16 }]}>{tl('East Zone / Indiranagar')}</Text>
          <Text style={[styles.districtLabel, { bottom: 12, left: 16 }]}>{tl('South Zone / Koramangala')}</Text>
          <Text style={[styles.districtLabel, { bottom: 12, right: 16 }]}>{tl('Tech Corridor / Whitefield')}</Text>

          {/* Interactive Event Location Pins */}
          {displayedLocations.map((loc, idx) => {
            const isSelected = selectedLoc.id === loc.id;
            return (
              <TouchableOpacity
                key={loc.id}
                style={[
                  styles.mapPin,
                  { left: `${loc.mapX}%`, top: `${loc.mapY}%` },
                  isSelected && styles.mapPinSelected,
                ]}
                onPress={() => setSelectedLoc(loc)}
                accessibilityLabel={`${loc.title} at ${loc.venueName}`}
              >
                <View style={[styles.pinBadge, isSelected && styles.pinBadgeSelected]}>
                  <Text style={styles.pinIcon}>{loc.icon}</Text>
                  <Text style={styles.pinNumber}>{idx + 1}</Text>
                </View>
                <View style={[styles.pinCallout, isSelected && styles.pinCalloutSelected]}>
                  <Text style={styles.pinCalloutTime}>{loc.startTime}</Text>
                  <Text style={styles.pinCalloutClient} numberOfLines={1}>
                    {loc.client}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* SELECTED DESTINATION SPOTLIGHT CARD */}
      <View style={styles.spotlightCard}>
        <View style={styles.spotlightHeader}>
          <View style={styles.spotlightIconBubble}>
            <Text style={styles.spotlightIcon}>{selectedLoc.icon}</Text>
          </View>
          <View style={styles.spotlightTitleBlock}>
            <View style={styles.spotlightStatusRow}>
              <View
                style={[
                  styles.statusBadge,
                  selectedLoc.status === 'confirmed' ? styles.statusBadgeConfirmed : styles.statusBadgePending,
                ]}
              >
                <Text style={styles.statusBadgeText}>
                  {selectedLoc.status === 'confirmed' ? `🟢 ${localizeStatus('confirmed')}` : `🟡 ${localizeStatus('pending')}`}
                </Text>
              </View>
              <Text style={styles.distanceTag}>📍 {t('dashboard.kmAway', { km: selectedLoc.distanceKm })}</Text>
            </View>
            <Text style={styles.spotlightTitle}>{selectedLoc.title}</Text>
            <Text style={styles.spotlightClient}>{tl('Client:')} {selectedLoc.client} · {localizeCategory(selectedLoc.category)}</Text>
          </View>
        </View>

        <View style={styles.spotlightDetailsSection}>
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>🏢</Text>
            <View style={styles.detailContent}>
              <Text style={styles.detailHeading}>{tl('Venue & Address')}</Text>
              <Text style={styles.detailText}>{selectedLoc.venueName}</Text>
              <Text style={styles.detailSubtext}>{selectedLoc.address}, {selectedLoc.city}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>🕒</Text>
            <View style={styles.detailContent}>
              <Text style={styles.detailHeading}>{tl('Time & Travel')}</Text>
              <Text style={styles.detailText}>
                {selectedLoc.dayLabel} · {selectedLoc.startTime} – {selectedLoc.endTime}
              </Text>
              <Text style={styles.detailSubtext}>{tl('Estimated driving time:')} {selectedLoc.estimatedDriveTime}</Text>
            </View>
          </View>

          {selectedLoc.notes ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesIcon}>📝</Text>
              <Text style={styles.notesText}>{selectedLoc.notes}</Text>
            </View>
          ) : null}
        </View>

        {/* LARGE ACCESSIBLE ACTION BUTTONS */}
        <View style={styles.spotlightActions}>
          <TouchableOpacity
            style={styles.primaryNavigateBtn}
            onPress={() => handleOpenMaps(selectedLoc)}
            accessibilityLabel={tl('Start navigation in Google Maps')}
          >
            <Text style={styles.navigateBtnIcon}>🗺️</Text>
            <View style={styles.navigateBtnTextWrapper}>
              <Text style={styles.primaryNavigateBtnText}>{tl('Open in Google Maps')}</Text>
              <Text style={styles.primaryNavigateBtnSub}>{tl('Tap to start GPS turn-by-turn navigation')}</Text>
            </View>
          </TouchableOpacity>

          {onSelectEventDetails && (
            <TouchableOpacity
              style={styles.detailsButton}
              onPress={() => onSelectEventDetails(selectedLoc)}
              accessibilityLabel={tl('View full booking details')}
            >
              <Text style={styles.actionBtnIcon}>📄</Text>
              <Text style={styles.detailsButtonText}>{tl('View Event Details')}</Text>
            </TouchableOpacity>
          )}

          <View style={styles.secondaryActionsRow}>
            <TouchableOpacity
              style={styles.callButton}
              onPress={() => handleCall(selectedLoc.phone, selectedLoc.client)}
              accessibilityLabel={tl('Call venue coordinator')}
            >
              <Text style={styles.actionBtnIcon}>📞</Text>
              <Text style={styles.callButtonText}>{tl('Call Coordinator')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.listenButton}
              onPress={() => handleReadAloud(selectedLoc)}
              accessibilityLabel={tl('Listen to voice instructions')}
            >
              <Text style={styles.actionBtnIcon}>🔊</Text>
              <Text style={styles.listenButtonText}>{tl('Read Aloud')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* ALL DESTINATIONS TIMELINE LIST */}
      <View style={styles.listSection}>
        <Text style={styles.listSectionTitle}>{tl('All Event Stops')} ({displayedLocations.length})</Text>
        <Text style={styles.listSectionSubtitle}>{tl('Tap any stop to preview location details and start navigation.')}</Text>

        {displayedLocations.map((loc, idx) => {
          const isSelected = selectedLoc.id === loc.id;
          return (
            <TouchableOpacity
              key={loc.id}
              style={[styles.stopCard, isSelected && styles.stopCardSelected]}
              onPress={() => setSelectedLoc(loc)}
            >
              <View style={styles.stopNumberBadge}>
                <Text style={styles.stopNumberText}>{idx + 1}</Text>
              </View>

              <View style={styles.stopInfo}>
                <View style={styles.stopHeaderRow}>
                  <Text style={styles.stopDayTag}>{loc.dayLabel} · {loc.startTime}</Text>
                  <Text style={styles.stopDistance}>{t('dashboard.kmAway', { km: loc.distanceKm })}</Text>
                </View>
                <Text style={styles.stopTitle}>{loc.title}</Text>
                <Text style={styles.stopVenue}>{loc.venueName}</Text>
                <Text style={styles.stopAddress}>{loc.address}</Text>
              </View>

              <TouchableOpacity
                style={styles.stopNavBtn}
                onPress={() => handleOpenMaps(loc)}
                accessibilityLabel={`${tl('Navigate to')} ${loc.venueName}`}
              >
                <Text style={styles.stopNavBtnIcon}>🚗</Text>
                <Text style={styles.stopNavBtnText}>{tl('Go')}</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  accessibilityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  bannerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bannerIcon: {
    fontSize: 22,
  },
  bannerTextContainer: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  bannerSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
  },
  bannerAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8,
    minHeight: 44,
  },
  bannerAudioIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  bannerAudioText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  voicePromptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0369A1',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  voicePromptIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  voicePromptText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  voicePromptClose: {
    padding: 6,
    marginLeft: 8,
  },
  voicePromptCloseText: {
    color: '#E0F2FE',
    fontSize: 14,
    fontWeight: '700',
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#475569',
  },
  detailsButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    minHeight: 40,
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: '#F5A623',
    borderColor: '#F5A623',
  },
  filterChipText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },

  mapCanvasWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#334155',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  mapCanvas: {
    height: 320,
    backgroundColor: '#0B1329',
    position: 'relative',
    overflow: 'hidden',
  },
  mapRoadH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: '#1E293B',
  },
  mapRoadV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 8,
    backgroundColor: '#1E293B',
  },
  mapExpressway: {
    position: 'absolute',
    left: '-20%',
    right: '-20%',
    height: 12,
    backgroundColor: '#334155',
  },
  districtLabel: {
    position: 'absolute',
    color: '#475569',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  mapPin: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    zIndex: 10,
  },
  mapPinSelected: {
    zIndex: 50,
  },
  pinBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E293B',
    borderWidth: 2,
    borderColor: '#F5A623',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 6,
  },
  pinBadgeSelected: {
    backgroundColor: '#F5A623',
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.15 }],
  },
  pinIcon: {
    fontSize: 16,
  },
  pinNumber: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#10B981',
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    width: 16,
    height: 16,
    borderRadius: 8,
    textAlign: 'center',
    lineHeight: 16,
  },
  pinCallout: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#334155',
    maxWidth: 90,
    alignItems: 'center',
  },
  pinCalloutSelected: {
    borderColor: '#F5A623',
    backgroundColor: '#1A2232',
  },
  pinCalloutTime: {
    color: '#F5A623',
    fontSize: 10,
    fontWeight: '700',
  },
  pinCalloutClient: {
    color: '#CBD5E1',
    fontSize: 9,
    fontWeight: '500',
  },

  spotlightCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  spotlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  spotlightIconBubble: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0F172A',
    borderWidth: 2,
    borderColor: '#F5A623',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  spotlightIcon: {
    fontSize: 28,
  },
  spotlightTitleBlock: {
    flex: 1,
  },
  spotlightStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeConfirmed: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  statusBadgePending: {
    backgroundColor: 'rgba(245, 166, 35, 0.2)',
    borderWidth: 1,
    borderColor: '#F5A623',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  distanceTag: {
    fontSize: 12,
    fontWeight: '600',
    color: '#38BDF8',
  },
  spotlightTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  spotlightClient: {
    fontSize: 13,
    color: '#94A3B8',
  },

  spotlightDetailsSection: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2A364F',
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailIcon: {
    fontSize: 18,
    marginRight: 12,
    marginTop: 2,
  },
  detailContent: {
    flex: 1,
  },
  detailHeading: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  detailText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  detailSubtext: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 1,
  },
  notesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#F5A623',
  },
  notesIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  notesText: {
    fontSize: 12,
    color: '#CBD5E1',
    flex: 1,
  },

  spotlightActions: {
    gap: 10,
  },
  primaryNavigateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 52,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  navigateBtnIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  navigateBtnTextWrapper: {
    flex: 1,
  },
  primaryNavigateBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  primaryNavigateBtnSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },

  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  callButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 46,
  },
  listenButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 46,
  },
  actionBtnIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  callButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  listenButtonText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 13,
  },

  listSection: {
    marginTop: 8,
  },
  listSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  listSectionSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 12,
  },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
    minHeight: 64,
  },
  stopCardSelected: {
    borderColor: '#F5A623',
    backgroundColor: '#27354A',
  },
  stopNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#F5A623',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stopNumberText: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '800',
  },
  stopInfo: {
    flex: 1,
  },
  stopHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  stopDayTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38BDF8',
  },
  stopDistance: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  stopTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 1,
  },
  stopVenue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  stopAddress: {
    fontSize: 11,
    color: '#64748B',
  },
  stopNavBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 10,
    minHeight: 44,
  },
  stopNavBtnIcon: {
    fontSize: 16,
  },
  stopNavBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
