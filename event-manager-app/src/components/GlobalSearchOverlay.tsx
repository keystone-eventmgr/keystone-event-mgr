/**
 * X10 — Global Search Overlay (CalBridge Wireframe X10)
 * 640px keyboard-first overlay opened with / or search bar click.
 * Role-scoped search across Events, Requests, and Providers.
 */
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import type { Booking, ServiceRequest } from '@/types';
import { useTranslation } from '@/lib/useTranslation';
import { localizeStatus } from '@/lib/i18n';

export interface SearchResultItem {
  id: string;
  code: string; // "EVT-118", "REQ-2052", "BK-2041"
  title: string;
  subtitle: string;
  category: 'events' | 'requests' | 'providers';
  statusBadge?: string;
  statusType?: 'open' | 'booked' | 'response' | 'completed';
  rawData?: any;
}

interface GlobalSearchOverlayProps {
  visible: boolean;
  onClose: () => void;
  onSelectItem?: (item: SearchResultItem) => void;
  bookings?: Booking[];
  requests?: ServiceRequest[];
}

export function GlobalSearchOverlay({
  visible,
  onClose,
  onSelectItem,
  bookings = [],
  requests = [],
}: GlobalSearchOverlayProps) {
  const { t, tl, language } = useTranslation();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    'all' | 'events' | 'requests' | 'providers'
  >('all');

  // Static wireframe demo records (CalBridge dataset) + dynamic items
  const searchIndex = useMemo<SearchResultItem[]>(() => {
    const list: SearchResultItem[] = [
      // Wireframe X10 canonical items
      {
        id: 'evt-118',
        code: 'EVT-118',
        title: "Sales Kickoff '27",
        subtitle: 'Dec 14–15 · Berlin HQ, Hall B',
        category: 'events',
        statusBadge: '[EVENT]',
        statusType: 'booked',
      },
      {
        id: 'evt-119',
        code: 'EVT-119',
        title: 'Q4 Town Hall & Executive Address',
        subtitle: 'Dec 18 · Auditorium A',
        category: 'events',
        statusBadge: '[EVENT]',
        statusType: 'open',
      },
      {
        id: 'req-2052',
        code: 'REQ-2052',
        title: 'Catering — Sales Kickoff',
        subtitle: 'Fork & Flame · 11:30–12:45',
        category: 'requests',
        statusBadge: '[R] 2 responses',
        statusType: 'response',
      },
      {
        id: 'req-2041',
        code: 'REQ-2041',
        title: 'AV Production Rig — Kickoff',
        subtitle: 'BrightAV Services · Dec 14–15',
        category: 'requests',
        statusBadge: '[B] Booked',
        statusType: 'booked',
      },
      {
        id: 'req-2054',
        code: 'REQ-2054',
        title: 'Town Hall Live Stream Switcher',
        subtitle: 'StreamCast 4K · Dec 18',
        category: 'requests',
        statusBadge: '[O] Open',
        statusType: 'open',
      },
      {
        id: 'prov-brightav',
        code: 'PRV-101',
        title: 'BrightAV Services',
        subtitle: 'AV & Production · ★4.9 (86 jobs)',
        category: 'providers',
        statusBadge: 'Verified',
        statusType: 'booked',
      },
      {
        id: 'prov-forkflame',
        code: 'PRV-102',
        title: 'Fork & Flame Catering',
        subtitle: 'Hospitality & Bar · ★4.8 (120 jobs)',
        category: 'providers',
        statusBadge: 'Verified',
        statusType: 'response',
      },
    ];

    // Add dynamic requests
    requests.forEach(r => {
      list.push({
        id: r.id,
        code: `REQ-${r.id.substring(0, 4).toUpperCase()}`,
        title: r.serviceName,
        subtitle: `${r.requesterId} · $${r.estimatedAmount}`,
        category: 'requests',
        statusBadge: `[${localizeStatus(r.status, language)}]`,
        statusType: r.status === 'open' ? 'open' : r.status === 'accepted' ? 'booked' : 'response',
        rawData: r,
      });
    });

    // Add dynamic bookings
    bookings.forEach(b => {
      list.push({
        id: b.id,
        code: `BK-${b.id.substring(0, 4).toUpperCase()}`,
        title: b.partnerId,
        subtitle: `${b.startTime}–${b.endTime} · $${b.totalAmount}`,
        category: 'events',
        statusBadge: `[${localizeStatus(b.status, language)}]`,
        statusType: b.status === 'confirmed' ? 'booked' : 'open',
        rawData: b,
      });
    });

    return list;
  }, [bookings, requests, language]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    let items = searchIndex;

    if (activeCategory !== 'all') {
      items = items.filter(i => i.category === activeCategory);
    }

    if (!q) {
      // Empty query: show recent searches / items
      return items.slice(0, 5);
    }

    return items.filter(
      i =>
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q)
    );
  }, [query, activeCategory, searchIndex]);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.overlayCard}>
          {/* Search Input Bar */}
          <View style={styles.searchBarRow}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder={t('common.searchPlaceholder')}
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholderTextColor="#64748B"
            />
            {Boolean(query) && (
              <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
                <Text style={styles.clearText}>✕</Text>
              </TouchableOpacity>
            )}
            <View style={styles.escBadge}>
              <Text style={styles.escText}>ESC</Text>
            </View>
          </View>

          {/* Filter Categories */}
          <View style={styles.categoryFilterRow}>
            <TouchableOpacity
              style={[
                styles.categoryChip,
                activeCategory === 'all' && styles.categoryChipActive,
              ]}
              onPress={() => setActiveCategory('all')}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  activeCategory === 'all' && styles.categoryChipTextActive,
                ]}
              >
                {tl('All')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.categoryChip,
                activeCategory === 'events' && styles.categoryChipActive,
              ]}
              onPress={() => setActiveCategory('events')}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  activeCategory === 'events' && styles.categoryChipTextActive,
                ]}
              >
                {tl('Events')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.categoryChip,
                activeCategory === 'requests' && styles.categoryChipActive,
              ]}
              onPress={() => setActiveCategory('requests')}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  activeCategory === 'requests' && styles.categoryChipTextActive,
                ]}
              >
                {tl('Requests')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.categoryChip,
                activeCategory === 'providers' && styles.categoryChipActive,
              ]}
              onPress={() => setActiveCategory('providers')}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  activeCategory === 'providers' && styles.categoryChipTextActive,
                ]}
              >
                {tl('Providers')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Result List Stream */}
          <ScrollView style={styles.resultsList} showsVerticalScrollIndicator={false}>
            {!query.trim() && (
              <Text style={styles.recentLabel}>
                {tl('RECENT ITEMS & SHORTCUTS')}
              </Text>
            )}

            {filteredResults.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyTitle}>{t('common.noResults')}</Text>
                <Text style={styles.emptySubtitle}>
                  {tl('Try checking your query or switching category filters above.')}
                </Text>
              </View>
            ) : (
              filteredResults.map(item => (
                <TouchableOpacity
                  key={`${item.category}-${item.id}`}
                  style={styles.resultRow}
                  onPress={() => {
                    if (onSelectItem) onSelectItem(item);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.itemCodeBadge}>
                    <Text style={styles.itemCodeText}>{item.code}</Text>
                  </View>

                  <View style={styles.itemMainInfo}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
                  </View>

                  {item.statusBadge && (
                    <View
                      style={[
                        styles.statusPill,
                        item.statusType === 'booked' && styles.statusBooked,
                        item.statusType === 'response' && styles.statusResponse,
                        item.statusType === 'open' && styles.statusOpen,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          item.statusType === 'booked' && styles.statusTextBooked,
                          item.statusType === 'response' && styles.statusTextResponse,
                          item.statusType === 'open' && styles.statusTextOpen,
                        ]}
                      >
                        {item.statusBadge}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          {/* Footer Shortcuts Hint */}
          <View style={styles.footerHints}>
            <Text style={styles.hintText}>
              ↑↓ {tl('navigate')} · <Text style={styles.hintKey}>Enter</Text> {tl('open')} ·{' '}
              <Text style={styles.hintKey}>Esc</Text> {tl('close')} · {tl('role-scoped search')}
            </Text>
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
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 16,
  },
  backdropTouchable: {
    ...StyleSheet.absoluteFill,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 640,
    backgroundColor: '#1A2232',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2A364F',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 25,
    overflow: 'hidden',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    backgroundColor: '#151D2A',
    gap: 12,
  },
  searchIcon: {
    fontSize: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  clearBtn: {
    padding: 4,
  },
  clearText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
  escBadge: {
    backgroundColor: '#2A364F',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  escText: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
  },
  categoryFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(42, 54, 79, 0.5)',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#121824',
  },
  categoryChipActive: {
    backgroundColor: '#F5A623',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  categoryChipTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  resultsList: {
    maxHeight: 380,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  recentLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#64748B',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 12,
  },
  itemCodeBadge: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  itemCodeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F5A623',
  },
  itemMainInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  itemSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: '#1E293B',
  },
  statusBooked: {
    backgroundColor: 'rgba(22, 163, 74, 0.15)',
  },
  statusResponse: {
    backgroundColor: 'rgba(37, 99, 235, 0.15)',
  },
  statusOpen: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  statusTextBooked: {
    color: '#4ADE80',
  },
  statusTextResponse: {
    color: '#60A5FA',
  },
  statusTextOpen: {
    color: '#F5A623',
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    color: '#F8FAFC',
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  footerHints: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  hintText: {
    fontSize: 12,
    color: '#64748B',
  },
  hintKey: {
    color: '#94A3B8',
    fontWeight: '700',
  },
});
