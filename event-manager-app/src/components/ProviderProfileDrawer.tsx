/**
 * X3 — Provider Profile Drawer (CalBridge Wireframe X3)
 * 480px drawer displaying public business profile, verified badge & read-only availability strip.
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import type { ServiceProvider } from '@/types';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

interface ProviderProfileDrawerProps {
  visible: boolean;
  provider: ServiceProvider | null;
  onClose: () => void;
  onRequestQuote?: (provider: ServiceProvider) => void;
}

export function ProviderProfileDrawer({
  visible,
  provider,
  onClose,
  onRequestQuote,
}: ProviderProfileDrawerProps) {
  const { tl } = useTranslation();
  const { isMobile } = useResponsive();
  if (!provider) return null;

  // 7-day availability mockup strip (Dec 14 - Dec 20)
  const daysStrip = [
    { day: '14', name: 'Mon', status: 'booked', label: 'Booked' },
    { day: '15', name: 'Tue', status: 'hold', label: 'Hold' },
    { day: '16', name: 'Wed', status: 'free', label: 'Free' },
    { day: '17', name: 'Thu', status: 'free', label: 'Free' },
    { day: '18', name: 'Fri', status: 'booked', label: 'Booked' },
    { day: '19', name: 'Sat', status: 'free', label: 'Free' },
    { day: '20', name: 'Sun', status: 'free', label: 'Free' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, isMobile && styles.backdropMobile]}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.drawerCard, isMobile && styles.drawerCardMobile]}>
          {isMobile && (
            <View style={styles.sheetHandleContainer}>
              <View style={styles.sheetHandleBar} />
            </View>
          )}
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.headerTitleRow}>
                <Text style={styles.headerTitle}>{provider.name}</Text>
              </View>
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedText}>
                  ✓ VERIFIED BUSINESS since 2024
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Business Meta */}
            <View style={styles.metaBox}>
              <Text style={styles.categoryText}>
                {provider.category} · Berlin · 50 km radius
              </Text>
              <Text style={styles.statsText}>
                ★ {provider.rating.toFixed(1)} (86 verified jobs) · responds in ~3h
              </Text>
            </View>

            {/* Catalog of Services with Rates */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeader}>{tl('SERVICES & DAILY RATES')}</Text>

              <View style={styles.serviceRow}>
                <Text style={styles.serviceName}>{tl('Full Conference Package')}</Text>
                <Text style={styles.serviceRate}>$1,800/day</Text>
              </View>
              <View style={styles.serviceRow}>
                <Text style={styles.serviceName}>{tl('LED Display Wall 6×3 m')}</Text>
                <Text style={styles.serviceRate}>$900/day</Text>
              </View>
              <View style={styles.serviceRow}>
                <Text style={styles.serviceName}>{tl('Dedicated Audio Engineer')}</Text>
                <Text style={styles.serviceRate}>$480/day</Text>
              </View>
              <View style={styles.serviceRow}>
                <Text style={styles.serviceName}>{tl('Multi-Mic Speech Setup')}</Text>
                <Text style={styles.serviceRate}>$350/day</Text>
              </View>
            </View>

            {/* Read-Only Availability Strip */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeader}>
                AVAILABILITY · 7-DAY SCHEDULE (READ-ONLY)
              </Text>
              <View style={styles.stripRow}>
                {daysStrip.map(d => (
                  <View key={d.day} style={styles.stripCell}>
                    <Text style={styles.stripDayName}>{d.name}</Text>
                    <View
                      style={[
                        styles.stripDayBox,
                        d.status === 'free' && styles.stripDayFree,
                        d.status === 'booked' && styles.stripDayBooked,
                        d.status === 'hold' && styles.stripDayHold,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stripDayNumber,
                          d.status === 'free' && styles.stripTextFree,
                          d.status === 'booked' && styles.stripTextBooked,
                          d.status === 'hold' && styles.stripTextHold,
                        ]}
                      >
                        {d.day}
                      </Text>
                    </View>
                    <Text style={styles.stripDayLabel}>{d.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Reviews Summary */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeader}>{tl('VERIFIED REVIEWS')}</Text>
              <View style={styles.reviewSnippet}>
                <Text style={styles.reviewStars}>★★★★★</Text>
                <Text style={styles.reviewComment}>
                  &ldquo;BrightAV delivered flawless audio and LED feeds for our 3-day
                  tech symposium. Punctual, responsive, and great crew.&rdquo;
                </Text>
                <Text style={styles.reviewAuthor}>
                  — M. Schmidt, Northwind Ops
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
              <Text style={styles.closeFooterBtnText}>{tl('Close')}</Text>
            </TouchableOpacity>
            {onRequestQuote && (
              <TouchableOpacity
                style={styles.bookActionBtn}
                onPress={() => onRequestQuote(provider)}
              >
                <Text style={styles.bookActionBtnText}>{tl('Request Quote →')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 20, 0.75)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdropMobile: {
    flexDirection: 'column',
    justifyContent: 'flex-end',
  },
  backdropTouchable: {
    flex: 1,
  },
  drawerCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#1A2232',
    borderLeftWidth: 1,
    borderLeftColor: '#2A364F',
    flexDirection: 'column',
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
  },
  drawerCardMobile: {
    maxWidth: '100%',
    height: '88%',
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  sheetHandleContainer: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: '#151D2A',
  },
  sheetHandleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#475569',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  verifiedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginTop: 6,
  },
  verifiedText: {
    color: '#4ADE80',
    fontSize: 11,
    fontWeight: '700',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#222C3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
  },
  metaBox: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    gap: 4,
  },
  categoryText: {
    fontSize: 13,
    color: '#CBD5E1',
    fontWeight: '500',
  },
  statsText: {
    fontSize: 13,
    color: '#F5A623',
    fontWeight: '600',
  },
  sectionCard: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    gap: 8,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  serviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(42, 54, 79, 0.3)',
    paddingVertical: 6,
  },
  serviceName: {
    fontSize: 13,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  serviceRate: {
    fontSize: 13,
    color: '#4ADE80',
    fontWeight: '700',
  },
  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 6,
  },
  stripCell: {
    alignItems: 'center',
    flex: 1,
  },
  stripDayName: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
    marginBottom: 4,
  },
  stripDayBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stripDayFree: {
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    borderWidth: 1,
    borderColor: '#16A34A',
  },
  stripDayBooked: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  stripDayHold: {
    backgroundColor: 'rgba(217, 119, 6, 0.2)',
    borderWidth: 1,
    borderColor: '#D97706',
  },
  stripDayNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  stripTextFree: {
    color: '#4ADE80',
  },
  stripTextBooked: {
    color: '#64748B',
  },
  stripTextHold: {
    color: '#F5A623',
  },
  stripDayLabel: {
    fontSize: 9,
    color: '#94A3B8',
  },
  reviewSnippet: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  reviewStars: {
    color: '#F5A623',
    fontSize: 12,
  },
  reviewComment: {
    color: '#CBD5E1',
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  reviewAuthor: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  closeFooterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  closeFooterBtnText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 14,
  },
  bookActionBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F5A623',
  },
  bookActionBtnText: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 14,
  },
});
