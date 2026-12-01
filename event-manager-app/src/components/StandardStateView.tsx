/**
 * Standard State View Component (Screen P15)
 * Wireframe reference: Screen P15 (Page 17 of Brightbook wireframes)
 * "States to design for every list"
 * 
 * Implements the 4 unified state patterns:
 * 1. Empty: new account (No events yet -> List a service | Post a request)
 * 2. Empty: waiting for quotes (No quotes yet -> Invite a saved partner | Edit request)
 * 3. Loading (Skeleton rows keeping layout steady)
 * 4. Error: sync failed (We could not sync Outlook -> Try again | Reconnect)
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import {
  StandardStateKind,
  SCREEN_P15_STATES,
} from '@/lib/states-cancellation';

interface StandardStateViewProps {
  kind: StandardStateKind;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
}

export function StandardStateView({
  kind,
  onPrimaryAction,
  onSecondaryAction,
}: StandardStateViewProps) {
  const stateDef = SCREEN_P15_STATES[kind];

  if (kind === 'loading_skeleton') {
    return (
      <View style={styles.skeletonContainer}>
        <View style={styles.skeletonHeaderRow}>
          <View style={styles.skeletonCircle} />
          <View style={styles.skeletonLineShort} />
        </View>
        <View style={styles.skeletonLineFull} />
        <View style={styles.skeletonLineMedium} />
        <View style={styles.skeletonLineFull} />
        <View style={styles.skeletonLineShort} />
        <Text style={styles.skeletonFootnote}>
          Skeleton rows keep the layout steady while data loads.
        </Text>
      </View>
    );
  }

  const handlePrimary = () => {
    if (onPrimaryAction) {
      onPrimaryAction();
    } else if (stateDef.primaryActionRoute) {
      router.push(stateDef.primaryActionRoute as any);
    }
  };

  const handleSecondary = () => {
    if (onSecondaryAction) {
      onSecondaryAction();
    } else if (stateDef.secondaryActionRoute) {
      router.push(stateDef.secondaryActionRoute as any);
    }
  };

  const isError = kind === 'error_sync_failed';

  return (
    <View style={[styles.cardContainer, isError && styles.errorCardContainer]}>
      <View
        style={[
          styles.iconBubble,
          isError ? styles.errorIconBubble : styles.standardIconBubble,
        ]}
      >
        <Text
          style={[
            styles.iconText,
            isError ? styles.errorIconText : styles.standardIconText,
          ]}
        >
          {stateDef.icon}
        </Text>
      </View>

      <Text style={styles.titleText}>{stateDef.title}</Text>
      <Text style={styles.descriptionText}>{stateDef.description}</Text>

      <View style={styles.actionsRow}>
        {stateDef.primaryActionLabel && (
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              isError && styles.errorPrimaryBtn,
            ]}
            onPress={handlePrimary}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>
              {stateDef.primaryActionLabel}
            </Text>
          </TouchableOpacity>
        )}

        {stateDef.secondaryActionLabel && (
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handleSecondary}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryBtnText}>
              {stateDef.secondaryActionLabel}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  errorCardContainer: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: '#1F1E2E',
  },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  standardIconBubble: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  errorIconBubble: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  iconText: {
    fontSize: 22,
    fontWeight: '700',
  },
  standardIconText: {
    color: '#38BDF8',
  },
  errorIconText: {
    color: '#EF4444',
  },
  titleText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  descriptionText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  primaryBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  errorPrimaryBtn: {
    backgroundColor: '#DC2626',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#334155',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#475569',
  },
  secondaryBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },

  // SKELETON
  skeletonContainer: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 14,
    width: '100%',
  },
  skeletonHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#334155',
  },
  skeletonLineShort: {
    width: 140,
    height: 14,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  skeletonLineMedium: {
    width: '60%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#27354A',
  },
  skeletonLineFull: {
    width: '100%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#27354A',
  },
  skeletonFootnote: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
    marginTop: 6,
    textAlign: 'center',
  },
});
