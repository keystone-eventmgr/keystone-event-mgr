/**
 * X1 — Resolve Conflict Drawer (CalBridge Wireframe X1 & S3)
 * 480px right drawer for resolving overlapping bookings, events & service proposals.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import type { ConflictRecord, ConflictResolutionChoice } from '@/lib/conflicts';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

interface ConflictResolverDrawerProps {
  visible: boolean;
  conflict: ConflictRecord | null;
  onClose: () => void;
  onResolve: (
    conflictId: string,
    choice: ConflictResolutionChoice,
    auditNote?: string
  ) => void;
}

export function ConflictResolverDrawer({
  visible,
  conflict,
  onClose,
  onResolve,
}: ConflictResolverDrawerProps) {
  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const [selectedChoice, setSelectedChoice] =
    useState<ConflictResolutionChoice>('move_internal');
  const [isApplying, setIsApplying] = useState(false);

  if (!conflict) return null;

  const itemA = conflict.itemA;
  const itemB = conflict.itemB;

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onResolve(conflict.id, selectedChoice);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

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
        <View style={[styles.drawerContainer, isMobile && styles.drawerContainerMobile]}>
          {isMobile && (
            <View style={styles.sheetHandleContainer}>
              <View style={styles.sheetHandleBar} />
            </View>
          )}
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerTitle}>
                {t('calendar.resolveConflict')} · {conflict.dateString || t('calendar.conflicts')}
              </Text>
              <View style={styles.conflictBadge}>
                <Text style={styles.conflictBadgeText}>(!)</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityLabel={tl('Close Drawer')}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Warning Message */}
            <Text style={styles.warningText}>
              Two items overlap on this date:
            </Text>

            {/* Overlapping Items Cards */}
            <View style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <View style={styles.itemNumberBadge}>
                  <Text style={styles.itemNumberText}>1</Text>
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>{itemA.title}</Text>
                  <Text style={styles.itemSubtitle}>
                    {itemA.startTime}–{itemA.endTime} · {itemA.location || 'Main Venue'}
                    {itemA.owner ? ` · (${itemA.owner})` : ''}
                  </Text>
                </View>
              </View>
              {itemA.statusText && (
                <View style={styles.itemStatusPill}>
                  <Text style={styles.itemStatusText}>{itemA.statusText}</Text>
                </View>
              )}
            </View>

            <View style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <View style={styles.itemNumberBadge}>
                  <Text style={styles.itemNumberText}>2</Text>
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle}>{itemB.title}</Text>
                  <Text style={styles.itemSubtitle}>
                    {itemB.startTime}–{itemB.endTime} · {itemB.location || 'Vendor Delivery'}
                    {itemB.code ? ` · ${itemB.code}` : ''}
                  </Text>
                </View>
              </View>
              {itemB.statusText && (
                <View style={[styles.itemStatusPill, styles.requestPill]}>
                  <Text style={styles.requestPillText}>{itemB.statusText}</Text>
                </View>
              )}
            </View>

            {/* Overlap Summary Chip */}
            <View style={styles.overlapBanner}>
              <Text style={styles.overlapBannerIcon}>⚡</Text>
              <Text style={styles.overlapBannerText}>
                Overlap {conflict.overlapStart}–{conflict.overlapEnd} (
                {conflict.overlapMinutes} min)
              </Text>
            </View>

            {/* RESOLUTION OPTIONS */}
            <Text style={styles.sectionHeader}>{tl('RESOLUTION OPTIONS')}</Text>

            {/* Option 1: Move internal */}
            <TouchableOpacity
              style={[
                styles.optionRow,
                selectedChoice === 'move_internal' && styles.optionRowActive,
              ]}
              onPress={() => setSelectedChoice('move_internal')}
              activeOpacity={0.8}
            >
              <View style={styles.radioButton}>
                {selectedChoice === 'move_internal' && (
                  <View style={styles.radioSelected} />
                )}
              </View>
              <View style={styles.optionDetails}>
                <Text style={styles.optionTitle}>
                  Move internal item → 13:00–14:00
                </Text>
                <Text style={styles.optionSubtitle}>
                  internal change · applies instantly to schedule
                </Text>
              </View>
            </TouchableOpacity>

            {/* Option 2: Ask delivery proposal */}
            <TouchableOpacity
              style={[
                styles.optionRow,
                selectedChoice === 'ask_proposal' && styles.optionRowActive,
              ]}
              onPress={() => setSelectedChoice('ask_proposal')}
              activeOpacity={0.8}
            >
              <View style={styles.radioButton}>
                {selectedChoice === 'ask_proposal' && (
                  <View style={styles.radioSelected} />
                )}
              </View>
              <View style={styles.optionDetails}>
                <Text style={styles.optionTitle}>
                  Ask delivery 10:30–11:30
                </Text>
                <Text style={styles.optionSubtitle}>
                  provider proposal · pending vendor confirmation
                </Text>
              </View>
            </TouchableOpacity>

            {/* Option 3: Keep both */}
            <TouchableOpacity
              style={[
                styles.optionRow,
                selectedChoice === 'keep_both' && styles.optionRowActive,
              ]}
              onPress={() => setSelectedChoice('keep_both')}
              activeOpacity={0.8}
            >
              <View style={styles.radioButton}>
                {selectedChoice === 'keep_both' && (
                  <View style={styles.radioSelected} />
                )}
              </View>
              <View style={styles.optionDetails}>
                <Text style={styles.optionTitle}>
                  Keep both — flag (!) on the day
                </Text>
                <Text style={styles.optionSubtitle}>
                  explicit confirmation required · visual badge remains
                </Text>
              </View>
            </TouchableOpacity>

            {/* Helper Note */}
            <View style={styles.helperNoteBox}>
              <Text style={styles.helperNoteText}>
                Provider-facing changes become structured proposals; internal
                moves apply immediately. Every outcome is logged in audit trail.
              </Text>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>{tl('Cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.applyButton, isApplying && styles.disabledButton]}
              onPress={handleApply}
              disabled={isApplying}
              activeOpacity={0.8}
            >
              <Text style={styles.applyButtonText}>
                {isApplying ? 'Applying...' : 'Apply →'}
              </Text>
            </TouchableOpacity>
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
  drawerContainer: {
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
  drawerContainerMobile: {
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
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
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  conflictBadge: {
    backgroundColor: 'rgba(217, 119, 6, 0.2)',
    borderColor: '#D97706',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  conflictBadgeText: {
    color: '#F5A623',
    fontWeight: '800',
    fontSize: 12,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#222C3F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  warningText: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 14,
  },
  itemCard: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  itemNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2A364F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemNumberText: {
    color: '#F8FAFC',
    fontWeight: '700',
    fontSize: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  itemStatusPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E293B',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 8,
    marginLeft: 36,
  },
  itemStatusText: {
    fontSize: 11,
    color: '#60A5FA',
    fontWeight: '600',
  },
  requestPill: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  requestPillText: {
    fontSize: 11,
    color: '#F5A623',
    fontWeight: '600',
  },
  overlapBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217, 119, 6, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.4)',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginVertical: 16,
    gap: 8,
  },
  overlapBannerIcon: {
    fontSize: 16,
  },
  overlapBannerText: {
    color: '#FBBF24',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141C2B',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  optionRowActive: {
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245, 166, 35, 0.08)',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F5A623',
  },
  optionDetails: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  optionSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  helperNoteBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  helperNoteText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#64748B',
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cancelButtonText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 14,
  },
  applyButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F5A623',
  },
  applyButtonText: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.6,
  },
});
