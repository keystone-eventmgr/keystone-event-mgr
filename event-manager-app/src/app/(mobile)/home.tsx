import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { router, Stack } from 'expo-router';
import { getMobileHomeData, dismissMobileAction, MobileActionItem } from '@/lib/mobile-companion';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

function KeystoneHeader() {
  const { t } = useTranslation();
  return (
    <View style={styles.brandRow}>
      <View style={styles.brandMark}><View style={styles.brandMarkInner} /></View>
      <View>
        <Text style={styles.brandName}>Keystone</Text>
        <Text style={styles.brandTagline}>{t('screen.mobileHome')}</Text>
      </View>
      <View style={styles.headerActions}>
        <TouchableOpacity style={styles.iconButton}><Text style={styles.iconText}>⌕</Text></TouchableOpacity>
        <TouchableOpacity style={styles.iconButton}>
          <Text style={styles.iconText}>♢</Text><View style={styles.badge}><Text style={styles.badgeText}>7</Text></View>
        </TouchableOpacity>
        <View style={styles.avatar}><Text style={styles.avatarText}>NE</Text></View>
      </View>
    </View>
  );
}

export default function MobileHomeScreen() {
  const [mode, setMode] = useState<'provide' | 'request'>('provide');
  const [data, setData] = useState(() => getMobileHomeData('provide'));
  const { isTablet, isDesktop } = useResponsive();

  const changeMode = (next: 'provide' | 'request') => {
    setMode(next);
    setData(getMobileHomeData(next));
  };

  const openAction = (item: MobileActionItem) => {
    if (item.targetRoute) router.push(item.targetRoute as never);
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={[styles.content, isTablet && styles.tabletContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <KeystoneHeader />
        <Text style={styles.dateText}>MONDAY · 23 NOVEMBER</Text>
        <Text style={styles.greeting}>Good morning,</Text>
        <Text style={styles.greetingName}>{data.partnerName}</Text>

        <View style={styles.modeTabs}>
          <TouchableOpacity style={[styles.modeTab, mode === 'provide' && styles.modeTabActive]} onPress={() => changeMode('provide')}>
            <Text style={[styles.modeText, mode === 'provide' && styles.modeTextActive]}>Providing</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modeTab, mode === 'request' && styles.modeTabActive]} onPress={() => changeMode('request')}>
            <Text style={[styles.modeText, mode === 'request' && styles.modeTextActive]}>Requesting</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.nextCard}>
          <View style={styles.routeLine}>
            <View style={styles.leavePill}><Text style={styles.leaveText}>◷  Leave by 08:36</Text></View>
            <Text style={styles.routeMeta}>4.2 km · 18 min</Text>
          </View>
          <View style={styles.routeDots}>
            {Array.from({ length: 17 }).map((_, i) => <View key={i} style={[styles.routeDot, i > 10 && styles.routeDotEnd]} />)}
          </View>
          <View style={styles.routeDriver}><View style={styles.driverDot}><Text style={styles.driverArrow}>⌁</Text></View></View>
          <Text style={styles.nextEyebrow}>NEXT STOP · 09:00–12:00</Text>
          <Text style={styles.nextTitle}>{data.nextUpEvent.title}</Text>
          <Text style={styles.nextPlace}>{data.nextUpEvent.client} · Indiranagar Club Hall</Text>
          <Text style={styles.nextAddress}>100 Feet Road, HAL 2nd Stage, Indiranagar</Text>
          <View style={styles.nextActions}>
            <TouchableOpacity style={styles.navigateButton}><Text style={styles.navigateIcon}>↗</Text><Text style={styles.navigateText}>Start navigation</Text></TouchableOpacity>
            <TouchableOpacity style={styles.roundButton}><Text style={styles.roundButtonText}>⌕</Text></TouchableOpacity>
            <TouchableOpacity style={styles.roundButton}><Text style={styles.roundButtonText}>◖</Text></TouchableOpacity>
          </View>
        </View>

        <View style={[styles.statsRow, isTablet && styles.statsRowTablet]}>
          <View style={styles.statCard}><Text style={styles.statLabel}>This week</Text><View style={styles.statValueRow}><Text style={styles.statValue}>7</Text><Text style={styles.statUnit}>events</Text></View><Text style={styles.statFoot}>●  2 to confirm</Text></View>
          <View style={styles.statCard}><Text style={styles.statLabel}>New requests</Text><View style={styles.statValueRow}><Text style={styles.statValue}>12</Text><Text style={styles.statUnit}>open</Text></View><Text style={[styles.statFoot, styles.statFootBlue]}>●  match your services</Text></View>
        </View>

        <View style={styles.laterHeader}><Text style={styles.sectionTitle}>Later today</Text><TouchableOpacity><Text style={styles.fullDay}>Full day</Text></TouchableOpacity></View>
        <View style={styles.agendaCard}>
          {data.actionItems.slice(0, 2).map((item, index) => (
            <TouchableOpacity key={item.id} style={styles.agendaRow} onPress={() => openAction(item)}>
              <Text style={styles.agendaTime}>{index === 0 ? '14:00' : '16:00'}</Text>
              <View style={styles.agendaStrip} />
              <View style={{ flex: 1 }}>
                <Text style={styles.agendaTitle}>{item.title}</Text>
                <Text style={styles.agendaSub}>{item.subtitle}</Text>
              </View>
              <TouchableOpacity onPress={() => setData({ ...data, actionItems: dismissMobileAction(data.actionItems, item.id) })}>
                <Text style={styles.agendaChevron}>›</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F8FC' },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },
  tabletContent: { paddingHorizontal: 32, maxWidth: 820, alignSelf: 'center', width: '100%' },
  desktopContent: { paddingHorizontal: 40, maxWidth: 1120, alignSelf: 'center', width: '100%' },
  brandRow: { height: 58, flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  brandMark: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#171B2E', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  brandMarkInner: { width: 22, height: 16, borderLeftWidth: 3, borderRightWidth: 3, borderBottomWidth: 3, borderTopWidth: 2, borderColor: '#F5A623', transform: [{ rotate: '-2deg' }] },
  brandName: { fontSize: 21, fontWeight: '800', color: '#171B2E', letterSpacing: -0.5 },
  brandTagline: { fontSize: 7, color: '#6B7280', marginTop: 1, maxWidth: 150 },
  headerActions: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E1E5EE', alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 23, color: '#171B2E' },
  badge: { position: 'absolute', top: -5, right: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#F5A623', alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#171B2E', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  dateText: { color: '#6B7280', fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginBottom: 8 },
  greeting: { fontSize: 38, lineHeight: 42, fontWeight: '900', color: '#171B2E', letterSpacing: -1.5 },
  greetingName: { fontSize: 38, lineHeight: 42, fontWeight: '900', color: '#171B2E', letterSpacing: -1.5, marginBottom: 20 },
  modeTabs: { height: 54, backgroundColor: '#FFF', borderRadius: 15, borderWidth: 1, borderColor: '#E1E5EE', flexDirection: 'row', padding: 4, marginBottom: 16 },
  modeTab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  modeTabActive: { backgroundColor: '#F7F8FC', borderWidth: 1, borderColor: '#E1E5EE', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4 },
  modeText: { color: '#8A94A6', fontSize: 15, fontWeight: '700' },
  modeTextActive: { color: '#171B2E' },
  nextCard: { backgroundColor: '#171B58', borderRadius: 24, padding: 18, minHeight: 290, overflow: 'hidden', marginBottom: 16 },
  routeLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  leavePill: { backgroundColor: '#F5A623', borderRadius: 18, paddingHorizontal: 12, height: 34, justifyContent: 'center' },
  leaveText: { color: '#171B2E', fontWeight: '800', fontSize: 13 },
  routeMeta: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  routeDots: { position: 'absolute', top: 72, left: 28, right: 28, flexDirection: 'row', justifyContent: 'space-between' },
  routeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#F5A623' },
  routeDotEnd: { backgroundColor: '#FFB84D' },
  routeDriver: { position: 'absolute', top: 58, left: 16 },
  driverDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFF', borderWidth: 4, borderColor: '#2457FF', alignItems: 'center', justifyContent: 'center' },
  driverArrow: { color: '#2457FF', fontSize: 12, fontWeight: '900' },
  nextEyebrow: { color: '#F5A623', fontSize: 12, fontWeight: '800', marginTop: 82, letterSpacing: 0.8 },
  nextTitle: { color: '#FFF', fontSize: 27, fontWeight: '900', marginTop: 5, letterSpacing: -0.8 },
  nextPlace: { color: '#FFF', fontSize: 15, marginTop: 4 },
  nextAddress: { color: '#C6CBDF', fontSize: 14, marginTop: 2 },
  nextActions: { flexDirection: 'row', gap: 8, marginTop: 18 },
  navigateButton: { flex: 1, height: 54, borderRadius: 28, backgroundColor: '#F5A623', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  navigateIcon: { fontSize: 20, color: '#171B2E', fontWeight: '900' },
  navigateText: { color: '#171B2E', fontSize: 16, fontWeight: '800' },
  roundButton: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#24285F', alignItems: 'center', justifyContent: 'center' },
  roundButtonText: { color: '#FFF', fontSize: 18 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  statsRowTablet: { gap: 16 },
  statCard: { flex: 1, backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#E1E5EE', padding: 16, height: 118 },
  statLabel: { color: '#6B7280', fontSize: 12, fontWeight: '800' },
  statValueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  statValue: { fontSize: 38, color: '#171B2E', fontWeight: '900', letterSpacing: -1 },
  statUnit: { fontSize: 14, color: '#171B2E', fontWeight: '700', marginLeft: 7 },
  statFoot: { color: '#E39A18', fontSize: 12, marginTop: 2 },
  statFootBlue: { color: '#2457FF' },
  laterHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: '#171B2E', fontSize: 23, fontWeight: '900' },
  fullDay: { color: '#2457FF', fontSize: 14, fontWeight: '800' },
  agendaCard: { backgroundColor: '#FFF', borderRadius: 18, borderWidth: 1, borderColor: '#E1E5EE', overflow: 'hidden' },
  agendaRow: { minHeight: 74, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  agendaTime: { width: 55, color: '#171B2E', fontSize: 16, fontWeight: '900' },
  agendaStrip: { width: 4, height: 42, borderRadius: 2, backgroundColor: '#F5A623', marginRight: 12 },
  agendaTitle: { color: '#171B2E', fontSize: 16, fontWeight: '800' },
  agendaSub: { color: '#6B7280', fontSize: 13, marginTop: 2 },
  agendaChevron: { color: '#9AA3B2', fontSize: 28 },
});
