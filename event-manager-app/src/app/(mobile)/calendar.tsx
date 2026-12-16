import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { getMobileCalendarDays, getDaySchedule, MobileScheduleSlot } from '@/lib/mobile-calendar';
import { SEED_MAP_LOCATIONS } from '@/lib/calendar-map';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

function Header() {
  const { t } = useTranslation();
  return (
    <View style={styles.brandRow}>
      <View style={styles.brandMark}><View style={styles.brandMarkInner} /></View>
      <Text style={styles.brandName}>Keystone</Text>
      <View style={styles.headerActions}>
        <TouchableOpacity style={styles.iconButton}><Text style={styles.iconText}>⌕</Text></TouchableOpacity>
        <TouchableOpacity style={styles.iconButton}><Text style={styles.iconText}>♢</Text><View style={styles.badge}><Text style={styles.badgeText}>7</Text></View></TouchableOpacity>
        <View style={styles.avatar}><Text style={styles.avatarText}>NE</Text></View>
      </View>
    </View>
  );
}

export default function MobileCalendarScreen() {
  const params = useLocalSearchParams();
  const isMap = params.mode === 'map';
  const days = getMobileCalendarDays();
  const [selected, setSelected] = useState(23);
  const [selectedMapStop, setSelectedMapStop] = useState<(typeof SEED_MAP_LOCATIONS)[number] | null>(null);
  const [view, setView] = useState<'Day'|'Week'|'Month'>('Month');
  const [schedule, setSchedule] = useState<MobileScheduleSlot[]>(() => getDaySchedule(23));
  const { isTablet, isDesktop } = useResponsive();

  if (isMap) return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={[styles.content, isTablet && styles.tabletContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <Header />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayFilters}>
          {['All','Mon','Tue','Wed','Thu'].map((d, i) => <TouchableOpacity key={d} style={[styles.filterPill, i===0 && styles.filterPillActive]}><Text style={[styles.filterText, i===0 && styles.filterTextActive]}>{d}</Text></TouchableOpacity>)}
        </ScrollView>
        <View style={styles.mapCanvas}>
          <View style={styles.mapGrid} />
          <View style={[styles.zone, styles.zoneEast]}><Text style={styles.zoneText}>EAST ZONE · INDIRANAGAR</Text></View>
          <View style={[styles.zone, styles.zoneCentral]}><Text style={styles.zoneText}>CBD · CENTRAL</Text></View>
          {SEED_MAP_LOCATIONS.map((stop, index) => {
            const isSelected = selectedMapStop?.id === stop.id;
            const isPending = stop.status === 'pending';

            return (
              <Pressable
                key={stop.id}
                style={[
                  styles.pin,
                  { left: `${stop.mapX}%`, top: `${stop.mapY}%` },
                  isPending && styles.pinPending,
                  isSelected && styles.pinSelected,
                ]}
                onHoverIn={() => setSelectedMapStop(stop)}
                onFocus={() => setSelectedMapStop(stop)}
                onPress={() => setSelectedMapStop(stop)}
                accessibilityRole="button"
                accessibilityLabel={`Stop ${index + 1}: ${stop.title}, ${stop.dayLabel} ${stop.startTime}, ${stop.venueName}`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={styles.pinText}>{index + 1}</Text>
                {isSelected && (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.pinCallout,
                      stop.mapX >= 65 ? styles.pinCalloutRight : styles.pinCalloutLeft,
                      stop.mapY <= 25 ? styles.pinCalloutBelow : styles.pinCalloutAbove,
                    ]}
                  >
                    <Text style={styles.pinCalloutTime}>{stop.dayLabel} · {stop.startTime}</Text>
                    <Text style={styles.pinCalloutTitle} numberOfLines={1}>{stop.title}</Text>
                    <Text style={styles.pinCalloutVenue} numberOfLines={1}>{stop.venueName}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
          <TouchableOpacity style={styles.locationButton}><Text style={styles.locationButtonText}>⌖</Text></TouchableOpacity>
        </View>
        <View style={styles.mapStopCard}>
          <View style={styles.stopRow}><Text style={styles.stopEyebrow}>NEXT STOP · LEAVE BY 08:36</Text><Text style={styles.stopTime}>18 min</Text></View>
          <View style={styles.stopRow}><Text style={styles.stopTitle}>Indiranagar Club Hall</Text><Text style={styles.stopDistance}>4.2 km</Text></View>
          <Text style={styles.stopSub}>Team offsite setup · Orion Labs</Text>
          <TouchableOpacity style={styles.navigateButton}><Text style={styles.navigateIcon}>↗</Text><Text style={styles.navigateText}>Navigate</Text></TouchableOpacity>
        </View>
        <View style={styles.weekHeader}><Text style={styles.sectionTitle}>This week · 5 places</Text><Text style={styles.weekMeta}>4 confirmed · 1 pending</Text></View>
        {SEED_MAP_LOCATIONS.map((stop, index) => {
          const isSelected = selectedMapStop?.id === stop.id;
          const isConfirmed = stop.status !== 'pending';

          return (
            <Pressable
              key={stop.id}
              style={[styles.placeRow, isSelected && styles.placeRowSelected]}
              onHoverIn={() => setSelectedMapStop(stop)}
              onFocus={() => setSelectedMapStop(stop)}
              onPress={() => setSelectedMapStop(stop)}
              accessibilityRole="button"
              accessibilityLabel={`Stop ${index + 1}: ${stop.title}, ${stop.dayLabel} ${stop.startTime}`}
              accessibilityState={{ selected: isSelected }}
            >
              <View style={[styles.placeNumber, isConfirmed ? styles.placeNumberActive : styles.placeNumberPending]}>
                <Text style={styles.placeNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.placeInfo}>
                <Text style={styles.placeTitle} numberOfLines={1}>{stop.title}</Text>
                <Text style={styles.placeSub} numberOfLines={1}>{stop.dayLabel} {stop.startTime} · {stop.client}</Text>
              </View>
              <View style={[styles.placeStatus, isConfirmed ? styles.placeStatusConfirmed : styles.placeStatusPending]}>
                <Text style={[styles.placeStatusText, isConfirmed && styles.placeStatusTextConfirmed]}>
                  {isConfirmed ? 'Confirmed' : 'Pending'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={[styles.content, isTablet && styles.tabletContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <Header />
        <View style={styles.titleRow}><View><Text style={styles.monthTitle}>November <Text style={styles.monthYear}>2026</Text></Text></View><View style={styles.titleActions}><View style={styles.todayPill}><Text style={styles.todayText}>Today</Text></View><TouchableOpacity style={styles.addButton}><Text style={styles.addText}>＋</Text></TouchableOpacity></View></View>
        <View style={styles.segment}>
          {(['Day','Week','Month'] as const).map(v => <TouchableOpacity key={v} style={[styles.segmentButton, view===v && styles.segmentButtonActive]} onPress={() => setView(v)}><Text style={[styles.segmentText, view===v && styles.segmentTextActive]}>{v}</Text></TouchableOpacity>)}
        </View>
        <View style={styles.dayStrip}>
          {days.map(d => { const active=d.dateNum===selected; return <TouchableOpacity key={d.dateNum} style={[styles.dayPill, active && styles.dayPillActive]} onPress={() => {setSelected(d.dateNum); setSchedule(getDaySchedule(d.dateNum));}}><Text style={[styles.dayName, active&&styles.dayNameActive]}>{d.dayOfWeek}</Text><Text style={[styles.dayNumber, active&&styles.dayNumberActive]}>{d.dateNum}</Text>{d.hasEvents && <View style={[styles.eventDot,active&&styles.eventDotActive]} />}</TouchableOpacity>; })}
        </View>
        <View style={styles.conflict}><Text style={styles.conflictIcon}>△</Text><Text style={styles.conflictText}><Text style={{fontWeight:'800'}}>15 Dec · Catering delivery</Text>{'\n'}overlaps Keynote rehearsal</Text><TouchableOpacity style={styles.resolveButton}><Text style={styles.resolveText}>Resolve</Text></TouchableOpacity></View>
        <View style={styles.timeline}>
          <View style={styles.timeMarker}><Text style={styles.timeText}>08:00</Text><Text style={[styles.timeText,{color:'#E39A18'}]}>08:18</Text></View>
          <View style={styles.leaveLine}><Text style={styles.leaveLineText}>•  Leave 08:36 · 18 min drive</Text></View>
          {schedule.map((slot, i) => (
            <View key={slot.id} style={[styles.slotRow, i===0&&styles.slotRowFirst]}>
              <Text style={styles.slotTime}>{slot.timeStr}</Text>
              <View style={[styles.slotCard, slot.status==='pending' ? styles.slotPending : slot.status==='open' ? styles.slotOpen : null]}>
                <Text style={[styles.slotTitle, slot.status==='open'&&{color:'#137A52'}, slot.status==='pending'&&styles.slotTitlePending]}>{slot.title}</Text>
                {slot.status !== 'open' && <Text style={[styles.slotSub,slot.status==='pending'&&styles.slotSubPending]}>{slot.client} · {slot.duration}</Text>}
                {slot.status==='open' && <Text style={styles.slotOpenSub}>Tap to offer this time</Text>}
                {slot.status==='confirmed' && <View style={styles.confirmedPill}><Text style={styles.confirmedText}>✓  Confirmed</Text></View>}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#F7F8FC'}, content:{paddingHorizontal:20,paddingTop:14,paddingBottom:32}, tabletContent:{paddingHorizontal:32,maxWidth:820,alignSelf:'center',width:'100%'}, desktopContent:{paddingHorizontal:40,maxWidth:1120,alignSelf:'center',width:'100%'},
  brandRow:{height:58,flexDirection:'row',alignItems:'center',marginBottom:12}, brandMark:{width:44,height:44,borderRadius:22,backgroundColor:'#171B2E',alignItems:'center',justifyContent:'center',marginRight:10}, brandMarkInner:{width:22,height:16,borderLeftWidth:3,borderRightWidth:3,borderBottomWidth:3,borderTopWidth:2,borderColor:'#F5A623'}, brandName:{fontSize:20,fontWeight:'900',color:'#171B2E'}, headerActions:{marginLeft:'auto',flexDirection:'row',gap:8,alignItems:'center'}, iconButton:{width:46,height:46,borderRadius:23,borderWidth:1,borderColor:'#E1E5EE',backgroundColor:'#FFF',alignItems:'center',justifyContent:'center'},iconText:{fontSize:21,color:'#171B2E'},badge:{position:'absolute',top:-5,right:-2,width:20,height:20,borderRadius:10,backgroundColor:'#F5A623',alignItems:'center',justifyContent:'center'},badgeText:{color:'#FFF',fontSize:10,fontWeight:'900'},avatar:{width:46,height:46,borderRadius:23,backgroundColor:'#171B2E',alignItems:'center',justifyContent:'center'},avatarText:{color:'#FFF',fontWeight:'800',fontSize:13},
  titleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:14},monthTitle:{fontSize:31,fontWeight:'900',color:'#171B2E',letterSpacing:-1},monthYear:{color:'#8A94A6'},titleActions:{flexDirection:'row',gap:8},todayPill:{height:50,paddingHorizontal:16,borderRadius:25,backgroundColor:'#FFF',borderWidth:1,borderColor:'#E1E5EE',justifyContent:'center'},todayText:{color:'#171B2E',fontWeight:'800'},addButton:{width:50,height:50,borderRadius:25,backgroundColor:'#171B2E',alignItems:'center',justifyContent:'center'},addText:{color:'#FFF',fontSize:22,fontWeight:'800'},
  segment:{height:54,backgroundColor:'#F0F2F7',borderRadius:16,flexDirection:'row',padding:4,marginBottom:14}, segmentButton:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:12},segmentButtonActive:{backgroundColor:'#FFF'},segmentText:{color:'#6B7280',fontSize:15,fontWeight:'700'},segmentTextActive:{color:'#171B2E'},
  dayStrip:{height:86,backgroundColor:'#FFF',borderRadius:18,borderWidth:1,borderColor:'#E1E5EE',flexDirection:'row',alignItems:'center',justifyContent:'space-around',marginBottom:14},dayPill:{width:46,height:66,borderRadius:23,alignItems:'center',justifyContent:'center'},dayPillActive:{backgroundColor:'#171B2E'},dayName:{color:'#6B7280',fontSize:11,fontWeight:'800'},dayNameActive:{color:'#FFF'},dayNumber:{color:'#171B2E',fontSize:17,fontWeight:'900',marginTop:4},dayNumberActive:{color:'#FFF'},eventDot:{width:6,height:6,borderRadius:3,backgroundColor:'#2457FF',marginTop:5},eventDotActive:{backgroundColor:'#F5A623'},
  conflict:{height:68,backgroundColor:'#FCECEC',borderRadius:12,flexDirection:'row',alignItems:'center',paddingHorizontal:12,marginBottom:10},conflictIcon:{color:'#C72A2A',fontSize:20,marginRight:8},conflictText:{flex:1,color:'#171B2E',fontSize:13,lineHeight:18},resolveButton:{backgroundColor:'#C72A2A',height:44,borderRadius:22,paddingHorizontal:16,justifyContent:'center'},resolveText:{color:'#FFF',fontWeight:'800'},
  timeline:{minHeight:430},timeMarker:{height:58,justifyContent:'space-between',paddingTop:2},timeText:{color:'#171B2E',fontSize:12,fontWeight:'700'},leaveLine:{height:40,borderTopWidth:2,borderStyle:'dashed',borderTopColor:'#F5A623',marginLeft:58,justifyContent:'center'},leaveLineText:{backgroundColor:'#F7F8FC',alignSelf:'flex-start',marginLeft:-8,paddingHorizontal:8,color:'#171B2E',fontSize:12,fontWeight:'700'},slotRow:{flexDirection:'row',minHeight:82},slotRowFirst:{marginTop:8},slotTime:{width:58,color:'#171B2E',fontSize:12,fontWeight:'700',paddingTop:6},slotCard:{flex:1,minHeight:74,borderRadius:16,padding:14,borderWidth:1,borderColor:'#E1E5EE',backgroundColor:'#FFF'},slotPending:{backgroundColor:'#2457FF',borderWidth:0},slotOpen:{borderWidth:2,borderStyle:'dashed',borderColor:'#4AAB78'},slotTitle:{color:'#171B2E',fontSize:16,fontWeight:'900'},slotTitlePending:{color:'#FFFFFF'},slotSub:{color:'#6B7280',fontSize:12,marginTop:4},slotSubPending:{color:'#E5EAFF'},slotOpenSub:{color:'#137A52',fontSize:12,marginTop:4},confirmedPill:{position:'absolute',left:14,bottom:10,backgroundColor:'#FFF',borderRadius:14,paddingHorizontal:12,paddingVertical:7},confirmedText:{color:'#2457FF',fontSize:12,fontWeight:'800'},
  dayFilters:{gap:8,paddingBottom:12},filterPill:{height:48,paddingHorizontal:18,borderRadius:24,backgroundColor:'#FFF',borderWidth:1,borderColor:'#E1E5EE',justifyContent:'center'},filterPillActive:{backgroundColor:'#171B2E'},filterText:{color:'#171B2E',fontWeight:'800'},filterTextActive:{color:'#FFF'},mapCanvas:{height:330,backgroundColor:'#EAF0F7',borderRadius:20,overflow:'hidden',marginBottom:12,position:'relative'},mapGrid:{position:'absolute',left:-40,right:-40,top:-20,bottom:-20,transform:[{rotate:'-12deg'}],borderLeftWidth:35,borderRightWidth:35,borderColor:'#FFF'},zone:{position:'absolute'},zoneEast:{top:18,left:190},zoneCentral:{top:18,left:8},zoneText:{color:'#8A94A6',fontSize:9,fontWeight:'800',letterSpacing:1},pin:{width:46,height:46,borderRadius:23,backgroundColor:'#171B2E',borderWidth:4,borderColor:'#FFF',alignItems:'center',justifyContent:'center',position:'absolute',marginLeft:-23,marginTop:-23,zIndex:1},pinPending:{backgroundColor:'#2457FF'},pinSelected:{borderColor:'#F5A623',zIndex:3,elevation:6},pinText:{color:'#FFF',fontWeight:'900'},pinCallout:{position:'absolute',width:180,paddingHorizontal:10,paddingVertical:8,borderRadius:12,backgroundColor:'#171B2E',zIndex:4,elevation:8},pinCalloutLeft:{left:-60},pinCalloutRight:{right:-8},pinCalloutAbove:{bottom:54},pinCalloutBelow:{top:54},pinCalloutTime:{color:'#9FB6FF',fontSize:10,fontWeight:'800'},pinCalloutTitle:{color:'#FFF',fontSize:12,fontWeight:'800',marginTop:2},pinCalloutVenue:{color:'#CDD3E2',fontSize:10,marginTop:2},locationButton:{position:'absolute',right:12,bottom:12,width:48,height:48,borderRadius:24,backgroundColor:'#FFF',alignItems:'center',justifyContent:'center'},locationButtonText:{fontSize:22},
  mapStopCard:{backgroundColor:'#FFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E1E5EE',marginBottom:16},stopRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'},stopEyebrow:{color:'#2457FF',fontSize:11,fontWeight:'800'},stopTime:{color:'#171B2E',fontSize:18,fontWeight:'900'},stopTitle:{fontSize:22,color:'#171B2E',fontWeight:'900',marginTop:6},stopDistance:{color:'#6B7280',fontSize:12},stopSub:{color:'#6B7280',fontSize:13,marginTop:3},navigateButton:{height:54,backgroundColor:'#2457FF',borderRadius:27,marginTop:14,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},navigateIcon:{color:'#FFF',fontSize:18},navigateText:{color:'#FFF',fontSize:16,fontWeight:'800'},weekHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',marginBottom:8},sectionTitle:{fontSize:20,fontWeight:'900',color:'#171B2E'},weekMeta:{color:'#6B7280',fontSize:11},placeRow:{height:62,backgroundColor:'#FFF',borderRadius:14,borderWidth:1,borderColor:'#E1E5EE',flexDirection:'row',alignItems:'center',paddingHorizontal:12,marginBottom:8},placeRowSelected:{borderColor:'#2457FF',backgroundColor:'#F5F7FF'},placeNumber:{width:38,height:38,borderRadius:19,alignItems:'center',justifyContent:'center',marginRight:10},placeNumberActive:{backgroundColor:'#F5A623'},placeNumberPending:{backgroundColor:'#FFF',borderWidth:2,borderStyle:'dashed',borderColor:'#2457FF'},placeNumberText:{color:'#171B2E',fontWeight:'900'},placeInfo:{flex:1,marginRight:8},placeTitle:{fontSize:14,fontWeight:'800',color:'#171B2E'},placeSub:{fontSize:11,color:'#6B7280',marginTop:2},placeStatus:{borderRadius:12,paddingHorizontal:10,paddingVertical:6},placeStatusConfirmed:{backgroundColor:'#E3F4EC'},placeStatusPending:{backgroundColor:'#FFF1D2'},placeStatusText:{fontSize:11,fontWeight:'800',color:'#B46A00'},placeStatusTextConfirmed:{color:'#137A52'},
});
