/**
 * Screen A4: Activity Log & 12-Month Team Audit Trail (PDF Page 23)
 * Comprehensive audit trail, multi-criteria filtering, CSV export, and side-panel diff inspection drawer.
 */
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_AUDIT_LOG_ITEMS,
  filterActivityLogs,
  exportActivityLogsToCSV,
  type AdminActivityItem,
} from '@/lib/admin';

export default function ActivityLogScreen() {
  const { isMobile } = useResponsive();
  const { t } = useTranslation();

  // State
  const [logs] = useState<AdminActivityItem[]>(INITIAL_AUDIT_LOG_ITEMS);
  const [searchQuery, setSearchQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState('All members');
  const [categoryFilter, setCategoryFilter] = useState('All categories');
  const [dateRangeFilter, setDateRangeFilter] = useState('Last 30 days');

  // Inspection Drawer
  const [selectedLog, setSelectedLog] = useState<AdminActivityItem[] | null>(null);
  const activeInspection = selectedLog ? selectedLog[0] : null;

  // Feedback Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredLogs = useMemo(() => {
    return filterActivityLogs(logs, searchQuery, memberFilter, categoryFilter, dateRangeFilter);
  }, [logs, searchQuery, memberFilter, categoryFilter, dateRangeFilter]);

  const handleExportCSV = () => {
    const csvContent = exportActivityLogsToCSV(filteredLogs);

    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      try {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `northwind-activity-log-${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch {
        // Fallback for sandboxed web environments
      }
    }
    showToast(`Exported ${filteredLogs.length} audit entries to CSV.`);
  };

  const handleJumpToEntity = (link?: string) => {
    if (link) {
      setSelectedLog(null);
      router.push(link as any);
    }
  };

  const MEMBERS = ['All members', 'Rahul M.', 'Meera K.', 'Priya S.', 'Anita D.', 'System'];
  const CATEGORIES = ['All categories', 'Booking', 'Permissions', 'Payment', 'Partners', 'Calendar', 'Error'];
  const DATES = ['Last 30 days', 'Last 24 hours', 'All time'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
        <View>
          <Text style={styles.screenTitle}>{t('screen.adminActivity')}</Text>
          <Text style={styles.screenSubtitle}>
            Every change made by your team, kept for 12 months
          </Text>
        </View>
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExportCSV}
          activeOpacity={0.8}
          testID="admin-export-csv-btn"
        >
          <Text style={styles.exportBtnIcon}>📥</Text>
          <Text style={styles.exportBtnText}>Export CSV</Text>
        </TouchableOpacity>
      </View>

      {/* Filter & Search Bar */}
      <View style={styles.filterBarContainer}>
        {/* Search Input */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search activity"
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            testID="admin-activity-search-input"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearSearchIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Member Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {MEMBERS.map((m) => {
            const isActive = memberFilter === m;
            return (
              <TouchableOpacity
                key={m}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setMemberFilter(m)}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {m}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Category Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {CATEGORIES.map((c) => {
            const isActive = categoryFilter === c;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setCategoryFilter(c)}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {c}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Date Range Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {DATES.map((d) => {
            const isActive = dateRangeFilter === d;
            return (
              <TouchableOpacity
                key={d}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setDateRangeFilter(d)}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {d}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Audit Log Table (Click row to inspect diff) */}
      <View style={styles.tableCard}>
        {isMobile ? (
          // Mobile Card Representation
          <View style={styles.mobileList}>
            {filteredLogs.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.mobileLogCard}
                onPress={() => setSelectedLog([item])}
                activeOpacity={0.7}
              >
                <View style={styles.mobileLogTop}>
                  <Text style={styles.mobileLogTime}>{item.time}</Text>
                  <View style={[styles.categoryBadge, getCategoryBadgeStyle(item.category)]}>
                    <Text style={[styles.categoryBadgeText, getCategoryTextStyle(item.category)]}>
                      {item.category}
                    </Text>
                  </View>
                </View>
                <Text style={styles.mobileLogAction}>
                  <Text style={styles.memberHighlight}>{item.member}: </Text>
                  {item.action}
                </Text>
                <Text style={styles.inspectAffordanceText}>Tap to inspect details →</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          // Web / Tablet Structured Table
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.thCell, { flex: 1.2 }]}>When</Text>
              <Text style={[styles.thCell, { flex: 1 }]}>Member</Text>
              <Text style={[styles.thCell, { flex: 3 }]}>Action</Text>
              <Text style={[styles.thCell, { flex: 1, textAlign: 'right' }]}>Category</Text>
            </View>
            {filteredLogs.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.tableRow}
                onPress={() => setSelectedLog([item])}
                activeOpacity={0.7}
                testID={`admin-audit-row-${item.id}`}
              >
                <Text style={[styles.tdCell, styles.timeText, { flex: 1.2 }]}>{item.time}</Text>
                <Text style={[styles.tdCell, styles.memberText, { flex: 1 }]}>{item.member}</Text>
                <Text style={[styles.tdCell, styles.actionText, { flex: 3 }]} numberOfLines={1}>
                  {item.action}
                </Text>
                <View style={[styles.tdCell, { flex: 1, alignItems: 'flex-end' }]}>
                  <View style={[styles.categoryBadge, getCategoryBadgeStyle(item.category)]}>
                    <Text style={[styles.categoryBadgeText, getCategoryTextStyle(item.category)]}>
                      {item.category}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Screen A4 Explanatory Note Callout */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          Rows are read-only. Selecting a row opens a side panel with the before and after values and a link to the affected event, invoice, or member.
        </Text>
      </View>

      {/* Side Panel / Diff Inspection Modal Drawer */}
      <Modal visible={!!activeInspection} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.drawerCard}>
            <View style={styles.drawerHeaderRow}>
              <View>
                <Text style={styles.drawerTitle}>Audit Entry Inspection</Text>
                <Text style={styles.drawerSubtitle}>{activeInspection?.time} · {activeInspection?.id}</Text>
              </View>
              <TouchableOpacity
                style={styles.closeDrawerBtn}
                onPress={() => setSelectedLog(null)}
              >
                <Text style={styles.closeDrawerBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {activeInspection && (
              <View style={styles.drawerBody}>
                <View style={styles.drawerSection}>
                  <Text style={styles.sectionLabel}>Action Performed</Text>
                  <Text style={styles.actionDetailText}>{activeInspection.action}</Text>
                  <View style={styles.actorRow}>
                    <Text style={styles.actorLabel}>Initiated by:</Text>
                    <Text style={styles.actorName}>{activeInspection.member}</Text>
                    <View style={[styles.categoryBadge, getCategoryBadgeStyle(activeInspection.category)]}>
                      <Text style={[styles.categoryBadgeText, getCategoryTextStyle(activeInspection.category)]}>
                        {activeInspection.category}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Before & After Values Diff Container */}
                <View style={styles.diffContainer}>
                  <Text style={styles.sectionLabel}>State Change (Before & After)</Text>

                  <View style={styles.diffBoxBefore}>
                    <Text style={styles.diffHeaderBefore}>BEFORE</Text>
                    <Text style={styles.diffTextBefore}>{activeInspection.beforeValue}</Text>
                  </View>

                  <View style={styles.diffBoxAfter}>
                    <Text style={styles.diffHeaderAfter}>AFTER</Text>
                    <Text style={styles.diffTextAfter}>{activeInspection.afterValue}</Text>
                  </View>
                </View>

                {/* Affected Resource Link */}
                <View style={styles.affectedSection}>
                  <Text style={styles.sectionLabel}>Affected Resource</Text>
                  <Text style={styles.affectedEntityText}>{activeInspection.affectedEntity}</Text>
                  {activeInspection.affectedLink && (
                    <TouchableOpacity
                      style={styles.jumpLinkBtn}
                      onPress={() => handleJumpToEntity(activeInspection.affectedLink)}
                    >
                      <Text style={styles.jumpLinkText}>View affected item in app →</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            <View style={styles.drawerFooter}>
              <TouchableOpacity
                style={styles.dismissBtn}
                onPress={() => setSelectedLog(null)}
              >
                <Text style={styles.dismissBtnText}>Close inspection</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function getCategoryBadgeStyle(cat: string) {
  switch (cat) {
    case 'Booking':
      return { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' };
    case 'Permissions':
      return { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' };
    case 'Payment':
      return { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' };
    case 'Partners':
      return { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' };
    case 'Calendar':
      return { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' };
    case 'Error':
      return { backgroundColor: '#FEF2F2', borderColor: '#FECACA' };
    default:
      return { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' };
  }
}

function getCategoryTextStyle(cat: string) {
  switch (cat) {
    case 'Booking':
      return { color: '#1D4ED8' };
    case 'Permissions':
      return { color: '#B45309' };
    case 'Payment':
      return { color: '#15803D' };
    case 'Partners':
      return { color: '#475569' };
    case 'Calendar':
      return { color: '#0284C7' };
    case 'Error':
      return { color: '#DC2626' };
    default:
      return { color: '#64748B' };
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 60,
  },
  toast: {
    position: 'absolute',
    top: 24,
    right: 24,
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F5A623',
    zIndex: 9999,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  toastText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    gap: 16,
  },
  headerRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  exportBtnIcon: {
    fontSize: 13,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  filterBarContainer: {
    gap: 10,
    marginBottom: 20,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  searchIcon: {
    fontSize: 13,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  clearSearchIcon: {
    fontSize: 12,
    color: '#94A3B8',
    paddingHorizontal: 4,
  },
  filterScroll: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#1E40AF',
    borderColor: '#1E40AF',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  table: {
    width: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  thCell: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tdCell: {
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 13,
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
  memberText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  actionText: {
    fontSize: 13,
    color: '#334155',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  mobileList: {
    padding: 12,
    gap: 10,
  },
  mobileLogCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  mobileLogTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mobileLogTime: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  mobileLogAction: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  memberHighlight: {
    fontWeight: '700',
    color: '#0F172A',
  },
  inspectAffordanceText: {
    fontSize: 11,
    color: '#1E40AF',
    fontWeight: '600',
    marginTop: 4,
  },
  footerCallout: {
    backgroundColor: '#F1F5F9',
    borderLeftWidth: 3,
    borderLeftColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
    marginTop: 20,
  },
  footerCalloutText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  drawerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    maxWidth: 500,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  drawerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 14,
    marginBottom: 16,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  drawerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeDrawerBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeDrawerBtnText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
  },
  drawerBody: {
    gap: 16,
  },
  drawerSection: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionDetailText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 20,
  },
  actorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  actorLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  actorName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  diffContainer: {
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  diffBoxBefore: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
    padding: 8,
    borderRadius: 4,
  },
  diffHeaderBefore: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  diffTextBefore: {
    fontSize: 12,
    color: '#991B1B',
  },
  diffBoxAfter: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 3,
    borderLeftColor: '#22C55E',
    padding: 8,
    borderRadius: 4,
  },
  diffHeaderAfter: {
    fontSize: 10,
    fontWeight: '800',
    color: '#16A34A',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  diffTextAfter: {
    fontSize: 12,
    color: '#166534',
  },
  affectedSection: {
    gap: 6,
  },
  affectedEntityText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  jumpLinkBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 4,
  },
  jumpLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  drawerFooter: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  dismissBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#1E293B',
    borderRadius: 6,
  },
  dismissBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
});
