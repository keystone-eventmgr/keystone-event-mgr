import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, StyleSheet } from 'react-native';
import { router, Stack } from 'expo-router';
import { getMobileRequests, RequestTabKey, MobileRequestItem, markQuoteSent } from '@/lib/mobile-requests';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

export default function MobileRequestsScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<RequestTabKey>('open');
  const [openRequests, setOpenRequests] = useState(() => getMobileRequests('open'));
  const mine = getMobileRequests('mine');
  const booked = getMobileRequests('booked');
  const requests = tab === 'open' ? openRequests : tab === 'mine' ? mine : booked;
  const { isTablet, isDesktop } = useResponsive();

  const quote = (item: MobileRequestItem) => {
    setOpenRequests(markQuoteSent(openRequests, item.id));
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={[styles.content, isTablet && styles.tabletContent, isDesktop && styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}><View style={styles.brandMarkInner} /></View>
          <Text style={styles.brandName}>Keystone</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconButton}><Text style={styles.iconText}>⌕</Text></TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}><Text style={styles.iconText}>♢</Text><View style={styles.badge}><Text style={styles.badgeText}>7</Text></View></TouchableOpacity>
            <View style={styles.avatar}><Text style={styles.avatarText}>NE</Text></View>
          </View>
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.title}>{t('nav.noticeboard')}</Text>
          <TouchableOpacity style={styles.postButton}><Text style={styles.postText}>＋  Post</Text></TouchableOpacity>
        </View>

        <View style={styles.segment}>
          {([
            ['incoming','Incoming 9'],
            ['dispatched','Dispatched 3'],
          ] as const).map(([key,label]) => {
            const active = (tab === 'open' && key === 'incoming') || (tab === 'mine' && key === 'dispatched');
            return <TouchableOpacity key={key} style={[styles.segmentButton,active&&styles.segmentButtonActive]} onPress={() => setTab(key==='incoming'?'open':'mine')}><Text style={[styles.segmentText,active&&styles.segmentTextActive]}>{label}</Text></TouchableOpacity>;
          })}
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}><Text style={styles.searchIcon}>⌕</Text><TextInput style={styles.searchInput} placeholder="Search service, client, keyword" placeholderTextColor="#98A1B3" /></View>
          <TouchableOpacity style={styles.filterButton}><Text style={styles.filterIcon}>≡</Text></TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {['All · 9','Planning & Strategy · 2','Venue & Logistics','AV & Production','Catering'].map((c,i)=><TouchableOpacity key={c} style={[styles.categoryPill,i===0&&styles.categoryPillActive]}><Text style={[styles.categoryText,i===0&&styles.categoryTextActive]}>{c}</Text></TouchableOpacity>)}
        </ScrollView>
        <View style={styles.listMeta}><Text style={styles.listMetaText}>{requests.length} open · soonest first</Text><Text style={styles.compareText}>Ⅱ  Compare quotes</Text></View>

        <View style={styles.requestList}>
          {requests.map((item, index) => (
            <View key={item.id} style={[styles.requestCard, index===0&&styles.requestCardFirst]}>
              <Text style={[styles.categoryLabel, index===0&&styles.categoryLabelPurple]}>{index===0?'● PLANNING & STRATEGY':'● VENUE & LOGISTICS'}</Text>
              <View style={styles.cardTitleRow}><Text style={styles.requestTitle}>{item.title}</Text><View style={styles.openBadge}><Text style={styles.openBadgeText}>{item.urgencyBadge||'Open'}</Text></View></View>
              <Text style={styles.requestMeta}>PM · {item.client} · Wed 4 Nov · 10:00–13:00</Text>
              <Text style={styles.requestDesc}>{item.location ? `Need ${item.location.toLowerCase()}` : 'Creative direction and stage branding strategy for a product reveal show.'}</Text>
              {index===0 && <View style={styles.fitRow}><Text style={styles.fitCheck}>✓</Text><Text style={styles.fitText}>Fits your calendar</Text></View>}
              <View style={styles.cardFooter}>
                <View><Text style={styles.budgetLabel}>Est. budget</Text><Text style={styles.budgetValue}>{item.budgetRange||'₹45–60k'}</Text></View>
                <TouchableOpacity style={styles.quoteButton} onPress={() => quote(item)}><Text style={styles.quoteText}>Quote</Text></TouchableOpacity>
                <TouchableOpacity style={styles.acceptButton} onPress={() => router.push('/(mobile)/approval')}><Text style={styles.acceptText}>Accept</Text></TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#F7F8FC'},content:{paddingHorizontal:20,paddingTop:14,paddingBottom:32},tabletContent:{paddingHorizontal:32,maxWidth:820,alignSelf:'center',width:'100%'},desktopContent:{paddingHorizontal:40,maxWidth:1120,alignSelf:'center',width:'100%'},
  brandRow:{height:58,flexDirection:'row',alignItems:'center',marginBottom:10},brandMark:{width:44,height:44,borderRadius:22,backgroundColor:'#171B2E',alignItems:'center',justifyContent:'center',marginRight:10},brandMarkInner:{width:22,height:16,borderLeftWidth:3,borderRightWidth:3,borderBottomWidth:3,borderTopWidth:2,borderColor:'#F5A623'},brandName:{fontSize:20,fontWeight:'900',color:'#171B2E'},headerActions:{marginLeft:'auto',flexDirection:'row',gap:8,alignItems:'center'},iconButton:{width:46,height:46,borderRadius:23,borderWidth:1,borderColor:'#E1E5EE',backgroundColor:'#FFF',alignItems:'center',justifyContent:'center'},iconText:{fontSize:21},badge:{position:'absolute',top:-5,right:-2,width:20,height:20,borderRadius:10,backgroundColor:'#F5A623',alignItems:'center',justifyContent:'center'},badgeText:{color:'#FFF',fontSize:10,fontWeight:'900'},avatar:{width:46,height:46,borderRadius:23,backgroundColor:'#171B2E',alignItems:'center',justifyContent:'center'},avatarText:{color:'#FFF',fontWeight:'800'},
  titleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},title:{fontSize:31,fontWeight:'900',color:'#171B2E',letterSpacing:-1},postButton:{height:48,paddingHorizontal:18,borderRadius:24,backgroundColor:'#2457FF',alignItems:'center',justifyContent:'center'},postText:{color:'#FFF',fontSize:15,fontWeight:'800'},
  segment:{height:54,backgroundColor:'#F0F2F7',borderRadius:16,padding:4,flexDirection:'row',marginBottom:12},segmentButton:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:12},segmentButtonActive:{backgroundColor:'#FFF'},segmentText:{color:'#6B7280',fontWeight:'700'},segmentTextActive:{color:'#171B2E'},
  searchRow:{flexDirection:'row',gap:8,marginBottom:12},searchBox:{flex:1,height:52,borderRadius:26,borderWidth:1,borderColor:'#E1E5EE',backgroundColor:'#FFF',flexDirection:'row',alignItems:'center',paddingHorizontal:15},searchIcon:{fontSize:20,color:'#7B8495',marginRight:8},searchInput:{flex:1,fontSize:14,color:'#171B2E'},filterButton:{width:52,height:52,borderRadius:26,backgroundColor:'#FFF',borderWidth:1,borderColor:'#E1E5EE',alignItems:'center',justifyContent:'center'},filterIcon:{fontSize:20,color:'#171B2E'},
  categories:{gap:8,paddingBottom:12},categoryPill:{height:44,paddingHorizontal:14,borderRadius:22,backgroundColor:'#FFF',borderWidth:1,borderColor:'#E1E5EE',justifyContent:'center'},categoryPillActive:{backgroundColor:'#171B2E'},categoryText:{color:'#171B2E',fontWeight:'800',fontSize:13},categoryTextActive:{color:'#FFF'},listMeta:{flexDirection:'row',justifyContent:'space-between',marginBottom:10},listMetaText:{color:'#2457FF',fontSize:12,fontWeight:'800'},compareText:{color:'#2457FF',fontSize:12,fontWeight:'800'},
  requestList:{gap:10},requestCard:{backgroundColor:'#FFF',borderRadius:18,borderWidth:1,borderColor:'#E1E5EE',padding:14},requestCardFirst:{borderTopWidth:3,borderTopColor:'#2457FF'},categoryLabel:{color:'#137A52',fontSize:10,fontWeight:'900',letterSpacing:.7,marginBottom:8},categoryLabelPurple:{color:'#2457FF'},cardTitleRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},requestTitle:{flex:1,fontSize:20,fontWeight:'900',color:'#171B2E',letterSpacing:-.5},openBadge:{backgroundColor:'#FFF1D2',borderRadius:14,paddingHorizontal:10,paddingVertical:6},openBadgeText:{color:'#A86100',fontSize:11,fontWeight:'800'},requestMeta:{color:'#2457FF',fontSize:12,fontWeight:'700',marginTop:6},requestDesc:{color:'#171B2E',fontSize:13,lineHeight:19,marginTop:10},fitRow:{height:34,backgroundColor:'#ECF7F1',borderRadius:17,flexDirection:'row',alignItems:'center',marginTop:10,paddingHorizontal:10},fitCheck:{color:'#137A52',fontWeight:'900',marginRight:6},fitText:{color:'#137A52',fontSize:12,fontWeight:'800'},cardFooter:{height:62,flexDirection:'row',alignItems:'center',borderTopWidth:1,borderTopColor:'#EEF0F5',marginTop:12,paddingTop:10},budgetLabel:{color:'#6B7280',fontSize:10},budgetValue:{color:'#171B2E',fontSize:17,fontWeight:'900'},quoteButton:{height:44,paddingHorizontal:16,borderRadius:22,borderWidth:1,borderColor:'#E1E5EE',alignItems:'center',justifyContent:'center',marginLeft:'auto'},quoteText:{color:'#171B2E',fontWeight:'800'},acceptButton:{height:44,paddingHorizontal:16,borderRadius:22,backgroundColor:'#2457FF',alignItems:'center',justifyContent:'center',marginLeft:8},acceptText:{color:'#FFF',fontWeight:'800'},
});
