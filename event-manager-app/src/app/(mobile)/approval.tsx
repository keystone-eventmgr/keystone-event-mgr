import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Switch, StyleSheet } from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

export default function MobileApprovalScreen() {
  const { t } = useTranslation();
  const [confirmed,setConfirmed]=useState(true);
  const [travel,setTravel]=useState(true);
  const [quote,setQuote]=useState('52,000');
  const [offer,setOffer]=useState(false);
  const { isTablet, isDesktop }=useResponsive();
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{headerShown:false}} />
      <View style={styles.sheetHandle} />
      <ScrollView contentContainerStyle={[styles.content,isTablet&&styles.tabletContent,isDesktop&&styles.desktopContent]} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}><TouchableOpacity onPress={()=>router.back()}><Text style={styles.cancelText}>{t('common.cancel')}</Text></TouchableOpacity><Text style={styles.topTitle}>{t('screen.mobileApproval')}</Text><View style={{width:54}} /></View>
        <Text style={styles.category}>●  PLANNING &amp; STRATEGY</Text>
        <Text style={styles.title}>Concept &amp; Creative Direction</Text>
        <Text style={styles.meta}><Text style={styles.pmBadge}>PM</Text>  Prism Media Productions · Wed 4 Nov · 10:00–13:00</Text>
        <View style={styles.dateCard}>
          <Text style={styles.dateLabel}>Your Wednesday</Text><Text style={styles.blockMeta}>3 h block</Text>
          <View style={styles.timeline}>
            <View style={styles.timeSlotAvailable}/>
            <View style={[styles.timeSlotSelected,styles.timeSelected10]}><Text style={styles.timeSelectedText}>10–13</Text></View>
            <View style={styles.timeSlotAvailable}/>
          </View>
          <View style={styles.timeLabels}>{['08','10','12','14','16','18'].map(t=><Text key={t} style={styles.timeLabel}>{t}</Text>)}</View>
          <View style={styles.conflictPill}><Text style={styles.checkText}>✓</Text><Text style={styles.conflictText}>No conflicts · 30 min travel buffer fits before</Text></View>
        </View>
        <Text style={styles.quoteLabel}>Your quote</Text>
        <View style={styles.quoteBox}><Text style={styles.rupee}>₹</Text><TextInput style={styles.quoteInput} value={quote} onChangeText={setQuote} keyboardType="numeric"/><View style={styles.budgetPill}><Text style={styles.budgetText}>Budget ₹45–60k</Text></View></View>
        <View style={styles.toggleRow}><Text style={styles.toggleText}>Add to calendar as confirmed</Text><Switch value={confirmed} onValueChange={setConfirmed} trackColor={{false:'#CDD4DE',true:'#137A52'}} thumbColor="#FFF"/></View>
        <View style={styles.toggleRow}><Text style={styles.toggleText}>Block 30 min for travel</Text><Switch value={travel} onValueChange={setTravel} trackColor={{false:'#CDD4DE',true:'#137A52'}} thumbColor="#FFF"/></View>
        <TouchableOpacity style={styles.acceptButton} onPress={()=>setOffer(false)}><Text style={styles.acceptText}>Accept &amp; add to calendar</Text></TouchableOpacity>
        <TouchableOpacity style={styles.counterButton} onPress={()=>setOffer(true)}><Text style={styles.counterText}>Send a counter-offer</Text></TouchableOpacity>
      </ScrollView>
    </View>
  );
}
const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#FFF'},sheetHandle:{width:44,height:5,borderRadius:3,backgroundColor:'#DDE1EA',alignSelf:'center',marginTop:8},content:{paddingHorizontal:24,paddingTop:12,paddingBottom:40},tabletContent:{maxWidth:620,alignSelf:'center',width:'100%'},desktopContent:{maxWidth:760,alignSelf:'center',width:'100%'},
  topRow:{height:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},cancelText:{color:'#2457FF',fontSize:15},topTitle:{fontSize:16,fontWeight:'900',color:'#171B2E'},category:{color:'#2457FF',fontSize:11,fontWeight:'900',letterSpacing:.8,marginTop:12},title:{fontSize:31,lineHeight:35,fontWeight:'900',color:'#171B2E',letterSpacing:-1,marginTop:8},meta:{color:'#2457FF',fontSize:13,fontWeight:'700',marginTop:10},pmBadge:{backgroundColor:'#EEF3FF',paddingHorizontal:6,paddingVertical:3,borderRadius:10,fontSize:11},
  dateCard:{marginTop:18,backgroundColor:'#F7F8FC',borderRadius:16,borderWidth:1,borderColor:'#E1E5EE',padding:14,height:190},dateLabel:{color:'#171B2E',fontSize:16,fontWeight:'900'},blockMeta:{position:'absolute',right:14,top:14,color:'#6B7280',fontSize:12},timeline:{height:52,marginTop:16,backgroundColor:'#FFF',borderRadius:12,flexDirection:'row',alignItems:'center',overflow:'hidden'},timeSlotAvailable:{flex:1,height:52,borderWidth:1,borderColor:'#EDF0F5'},timeSlotSelected:{position:'absolute',height:36,width:80,borderRadius:10,backgroundColor:'#F5A623',alignItems:'center',justifyContent:'center'},timeSelected10:{left:48},timeSelectedText:{color:'#171B2E',fontWeight:'900'},timeLabels:{flexDirection:'row',justifyContent:'space-between',marginTop:8},timeLabel:{color:'#6B7280',fontSize:10},conflictPill:{height:34,marginTop:10,borderRadius:17,backgroundColor:'#EEF8F2',flexDirection:'row',alignItems:'center',paddingHorizontal:10},checkText:{color:'#137A52',fontWeight:'900',marginRight:6},conflictText:{color:'#137A52',fontSize:12,fontWeight:'700'},
  quoteLabel:{color:'#171B2E',fontSize:15,fontWeight:'800',marginTop:18,marginBottom:8},quoteBox:{height:74,borderRadius:16,borderWidth:1,borderColor:'#E1E5EE',flexDirection:'row',alignItems:'center',paddingHorizontal:14},rupee:{fontSize:24,color:'#171B2E',fontWeight:'900',marginRight:8},quoteInput:{flex:1,fontSize:28,color:'#171B2E',fontWeight:'900'},budgetPill:{backgroundColor:'#F7F8FC',borderRadius:16,paddingHorizontal:10,paddingVertical:8},budgetText:{color:'#6B7280',fontSize:12},
  toggleRow:{height:54,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#EEF0F5'},toggleText:{color:'#171B2E',fontSize:15},acceptButton:{height:56,borderRadius:28,backgroundColor:'#2457FF',alignItems:'center',justifyContent:'center',marginTop:18},acceptText:{color:'#FFF',fontSize:16,fontWeight:'900'},counterButton:{height:56,borderRadius:28,borderWidth:1,borderColor:'#E1E5EE',alignItems:'center',justifyContent:'center',marginTop:10},counterText:{color:'#2457FF',fontSize:15,fontWeight:'800'},
});
