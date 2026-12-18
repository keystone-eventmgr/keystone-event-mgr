/**
 * Screen P11: Notification Center Screen
 * Wireframe reference: Screen P11 (Page 13 of Brightbook wireframes)
 * "Notifications - 5 unread"
 * Tabs: All | Actions needed | Events | Payments
 * Chronological groups: Today | Yesterday | Earlier
 * Action buttons: Send quote | Review | Reply | Confirmed | Overdue
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  NotificationTab,
  NotificationItem,
  SEED_NOTIFICATIONS,
  filterNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
  groupNotificationsByDate,
} from '@/lib/notifications';
import { AlertPreferencesModal } from '@/components/AlertPreferencesModal';
import { dbCrud } from '@/lib/supabase-crud';

export default function NotificationsScreen() {
  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const [notifications, setNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState<NotificationTab>('all');
  const [preferencesVisible, setPreferencesVisible] = useState(false);

  useEffect(() => {
    dbCrud.listNotifications().then(setNotifications);
  }, []);

  const unreadCount = getUnreadCount(notifications);
  const filteredList = filterNotifications(notifications, activeTab);
  const groupedList = groupNotificationsByDate(filteredList);

  const handleMarkAllRead = () => {
    setNotifications((prev) => markAllAsRead(prev));
    void dbCrud.markNotificationsRead();
  };

  const handleItemPress = (item: NotificationItem) => {
    setNotifications((prev) => markAsRead(prev, item.id));
    void dbCrud.markNotificationsRead(item.id);
    if (item.targetRoute) {
      router.push(item.targetRoute as any);
    }
  };

  const handleActionPress = (e: any, item: NotificationItem) => {
    e.stopPropagation?.();
    setNotifications((prev) => markAsRead(prev, item.id));
    void dbCrud.markNotificationsRead(item.id);
    if (item.targetRoute) {
      router.push(item.targetRoute as any);
    }
  };

  const getActionBadgeStyle = (actionType: NotificationItem['actionType']) => {
    switch (actionType) {
      case 'send_quote':
        return styles.actionBtnBlue;
      case 'review':
        return styles.actionBtnAmber;
      case 'reply':
        return styles.actionBtnIndigo;
      case 'confirmed':
        return styles.badgeGreen;
      case 'overdue':
        return styles.badgeRose;
      default:
        return styles.actionBtnDefault;
    }
  };

  const getActionTextStyle = (actionType: NotificationItem['actionType']) => {
    switch (actionType) {
      case 'confirmed':
        return styles.badgeTextGreen;
      case 'overdue':
        return styles.badgeTextRose;
      default:
        return styles.actionBtnText;
    }
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollContentMobile,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.containerMaxWidth}>
          {/* TOP HEADER */}
          <View style={styles.headerRow}>
            <View style={styles.titleWithBadge}>
              <Text style={styles.screenTitle}>{t('screen.notifications')}</Text>
              {unreadCount > 0 ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>{unreadCount} {tl('unread')}</Text>
                </View>
              ) : (
                <View style={styles.allReadBadge}>
                  <Text style={styles.allReadBadgeText}>{tl('All caught up')}</Text>
                </View>
              )}
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.preferencesBtn}
                onPress={() => setPreferencesVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.preferencesBtnText}>⚙️ {tl('Preferences')}</Text>
              </TouchableOpacity>

              {unreadCount > 0 && (
                <TouchableOpacity
                  style={styles.markAllReadBtn}
                  onPress={handleMarkAllRead}
                  activeOpacity={0.8}
                >
                  <Text style={styles.markAllReadText}>{t('notif.markAllRead')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* FILTER TABS */}
          <View style={styles.tabsRow}>
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'actions_needed', label: 'Actions needed' },
                { key: 'events', label: 'Events' },
                { key: 'payments', label: 'Payments' },
              ] as { key: NotificationTab; label: string }[]
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabButton, isActive && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab.key)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[styles.tabButtonText, isActive && styles.tabButtonTextActive]}
                  >
                    {tl(tab.label)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* NOTIFICATION CHRONOLOGICAL LIST */}
          {groupedList.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔔</Text>
              <Text style={styles.emptyTitle}>{tl('No notifications in this filter')}</Text>
              <Text style={styles.emptySubtitle}>
                {tl("You are all caught up! Switch to 'All' to view previous notifications.")}
              </Text>
            </View>
          ) : (
            groupedList.map((group) => (
              <View key={tl(group.groupName)} style={styles.dateGroupSection}>
                <Text style={styles.dateGroupHeader}>{tl(group.groupName)}</Text>

                <View style={styles.notificationsCard}>
                  {group.items.map((item, index) => {
                    const isLast = index === group.items.length - 1;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.notificationItemRow,
                          item.isUnread && styles.notificationItemUnread,
                          !isLast && styles.itemBorderBottom,
                        ]}
                        onPress={() => handleItemPress(item)}
                        activeOpacity={0.7}
                      >
                        {/* Unread indicator dot */}
                        <View style={styles.unreadDotCol}>
                          {item.isUnread ? (
                            <View style={styles.unreadDot} />
                          ) : (
                            <View style={styles.readDotSpacer} />
                          )}
                        </View>

                        {/* Title & Subtitle column */}
                        <View style={styles.itemTextContent}>
                          <Text
                            style={[
                              styles.itemTitle,
                              item.isUnread && styles.itemTitleUnread,
                            ]}
                            numberOfLines={2}
                          >
                            {tl(item.title)}
                          </Text>
                          <Text style={styles.itemSubtitle} numberOfLines={2}>
                            {tl(item.subtitle)}
                          </Text>
                        </View>

                        {/* Timestamp & Action Button column */}
                        <View style={styles.itemMetaCol}>
                          <Text style={styles.itemTimestamp}>{item.timestamp}</Text>

                          {item.actionLabel ? (
                            <TouchableOpacity
                              style={[
                                styles.actionBtnBase,
                                getActionBadgeStyle(item.actionType),
                              ]}
                              onPress={(e) => handleActionPress(e, item)}
                              activeOpacity={0.8}
                            >
                              <Text
                                style={[
                                  styles.actionBtnText,
                                  getActionTextStyle(item.actionType),
                                ]}
                              >
                                {tl(item.actionLabel)}
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))
          )}

          {/* EXPLANATORY FOOTNOTE BOX FROM PDF */}
          <View style={styles.footnoteBox}>
            <Text style={styles.footnoteText}>
              {tl('Actionable items carry their own button so the next step happens straight from the list. Selecting a row opens the related request, event, or invoice. Unread items are tinted and marked with a dot.')}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* ALERT PREFERENCES MODAL (Screen P12 Integration) */}
      <AlertPreferencesModal
        visible={preferencesVisible}
        onClose={() => setPreferencesVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  scrollContentMobile: {
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  containerMaxWidth: {
    width: '100%',
    maxWidth: 860,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 12,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  unreadBadge: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  unreadBadgeText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '700',
  },
  allReadBadge: {
    backgroundColor: '#F0FDF4',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  allReadBadgeText: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  preferencesBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  preferencesBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  markAllReadBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  markAllReadText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0284C7',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 24,
    gap: 8,
  },
  tabButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: '#0284C7',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  tabButtonTextActive: {
    color: '#0284C7',
    fontWeight: '700',
  },
  dateGroupSection: {
    marginBottom: 24,
  },
  dateGroupHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 10,
    paddingLeft: 4,
  },
  notificationsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  notificationItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  notificationItemUnread: {
    backgroundColor: '#F0F9FF', // Wireframe: unread items are tinted
  },
  itemBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  unreadDotCol: {
    width: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0284C7', // Wireframe: marked with a dot
  },
  readDotSpacer: {
    width: 8,
    height: 8,
  },
  itemTextContent: {
    flex: 1,
    gap: 4,
  },
  itemTitle: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  itemTitleUnread: {
    fontWeight: '700',
    color: '#0F172A',
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  itemMetaCol: {
    alignItems: 'flex-end',
    gap: 8,
    minWidth: 90,
  },
  itemTimestamp: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  actionBtnBase: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnBlue: {
    backgroundColor: '#0284C7',
  },
  actionBtnAmber: {
    backgroundColor: '#D97706',
  },
  actionBtnIndigo: {
    backgroundColor: '#4F46E5',
  },
  badgeGreen: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  badgeRose: {
    backgroundColor: '#FFE4E6',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  actionBtnDefault: {
    backgroundColor: '#F1F5F9',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  badgeTextGreen: {
    color: '#15803D',
  },
  badgeTextRose: {
    color: '#BE123C',
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 14,
    marginTop: 12,
  },
  footnoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
});
