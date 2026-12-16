/**
 * Screen A2: Team and Roles & Permissions Matrix (PDF Page 21)
 * Active member roster, role filters, search, invitation workflow, and the 5-rule by 4-role permission matrix.
 */
import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_TEAM_MEMBERS,
  ROLE_PERMISSIONS_MATRIX,
  filterTeamMembers,
  type TeamMember,
  type AdminRole,
} from '@/lib/admin';
import { dbCrud } from '@/lib/supabase-crud';

type RoleFilterTab = 'All' | 'Owners' | 'Managers' | 'Schedulers' | 'Finance' | 'Invited';

export default function TeamAndRolesScreen() {
  const { isMobile } = useResponsive();
  const { t } = useTranslation();
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_TEAM_MEMBERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<RoleFilterTab>('All');

  useEffect(() => {
    dbCrud.listTeamMembers().then(setMembers);
  }, []);

  // Modals & feedback
  const [inviteModalVisible, setInviteModalVisible] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>('Scheduler');
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const activeCount = useMemo(() => members.filter((m) => m.status === 'Active').length, [members]);
  const invitedCount = useMemo(() => members.filter((m) => m.status === 'Invited').length, [members]);

  const filteredMembers = useMemo(() => {
    return filterTeamMembers(members, searchQuery, activeTab);
  }, [members, searchQuery, activeTab]);

  const handleSendInvite = async () => {
    if (!inviteEmail.trim()) return;
    const newMember = await dbCrud.createTeamMember(
      inviteEmail.split('@')[0],
      inviteEmail.trim(),
      inviteRole
    );
    setMembers((prev) => [...prev, newMember]);
    showToast(`Invitation sent to ${inviteEmail} as ${inviteRole}.`);
    setInviteEmail('');
    setInviteModalVisible(false);
  };

  const handleSaveRole = async (memberId: string, newRole: AdminRole) => {
    await dbCrud.updateTeamMemberRole(memberId, newRole);
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
    );
    showToast(`Updated role to ${newRole}.`);
    setEditingMember(null);
  };

  const handleRemoveMember = async (memberId: string) => {
    const target = members.find((m) => m.id === memberId);
    await dbCrud.deleteTeamMember(memberId);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    showToast(`Removed ${target?.name || 'member'}. Open events will prompt for reassignment.`);
    setEditingMember(null);
  };

  const handleResendInvite = (member: TeamMember) => {
    showToast(`Invitation reminder re-sent to ${member.email}.`);
  };

  const TABS: RoleFilterTab[] = ['All', 'Owners', 'Managers', 'Schedulers', 'Finance', 'Invited'];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Header Row */}
      <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
        <View>
          <Text style={styles.screenTitle}>{t('screen.adminTeam')}</Text>
          <Text style={styles.screenSubtitle}>
            {activeCount} active · {invitedCount} invited
          </Text>
        </View>
        <View style={[styles.headerActions, isMobile && styles.headerActionsMobile]}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or email"
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              testID="admin-team-search-input"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={styles.clearSearchIcon}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.inviteBtn}
            onPress={() => setInviteModalVisible(true)}
            activeOpacity={0.8}
            testID="admin-team-invite-btn"
          >
            <Text style={styles.inviteBtnText}>Invite team member</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs Row */}
      <View style={styles.tabsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTab, isActive && styles.filterTabActive]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}
                testID={`admin-team-tab-${tab.toLowerCase()}`}
              >
                <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Team Members List / Table */}
      <View style={styles.cardContainer}>
        {isMobile ? (
          // Mobile Touch Card Stack
          <View style={styles.mobileCardList}>
            {filteredMembers.map((member) => (
              <View key={member.id} style={styles.mobileMemberCard}>
                <View style={styles.mobileMemberTop}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{member.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.mobileMemberDetails}>
                    <Text style={styles.memberName}>{member.name}</Text>
                    <Text style={styles.memberEmail}>{member.email}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      member.status === 'Active' ? styles.statusPillActive : styles.statusPillInvited,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        member.status === 'Active'
                          ? styles.statusPillTextActive
                          : styles.statusPillTextInvited,
                      ]}
                    >
                      {member.status}
                    </Text>
                  </View>
                </View>
                <View style={styles.mobileMemberMetaRow}>
                  <Text style={styles.mobileRoleBadge}>{member.role}</Text>
                  <Text style={styles.lastActiveText}>Active: {member.lastActive}</Text>
                  {member.status === 'Active' ? (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => setEditingMember(member)}
                    >
                      <Text style={styles.actionBtnText}>Edit</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleResendInvite(member)}
                    >
                      <Text style={styles.actionBtnText}>Resend</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        ) : (
          // Web / Tablet Table View
          <View style={styles.tableWrapper}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.thCell, { flex: 2 }]}>Name</Text>
              <Text style={[styles.thCell, { flex: 1.2 }]}>Role</Text>
              <Text style={[styles.thCell, { flex: 1.2 }]}>Last active</Text>
              <Text style={[styles.thCell, { flex: 1 }]}>Status</Text>
              <Text style={[styles.thCell, { flex: 0.8, textAlign: 'right' }]}>Action</Text>
            </View>
            {filteredMembers.map((member) => (
              <View key={member.id} style={styles.tableRow}>
                <View style={[styles.tdCell, { flex: 2, flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{member.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text style={styles.memberName}>{member.name}</Text>
                    <Text style={styles.memberEmail}>{member.email}</Text>
                  </View>
                </View>
                <Text style={[styles.tdCell, styles.roleCellText, { flex: 1.2 }]}>{member.role}</Text>
                <Text style={[styles.tdCell, styles.lastActiveText, { flex: 1.2 }]}>{member.lastActive}</Text>
                <View style={[styles.tdCell, { flex: 1 }]}>
                  <View
                    style={[
                      styles.statusPill,
                      member.status === 'Active' ? styles.statusPillActive : styles.statusPillInvited,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        member.status === 'Active'
                          ? styles.statusPillTextActive
                          : styles.statusPillTextInvited,
                      ]}
                    >
                      {member.status}
                    </Text>
                  </View>
                </View>
                <View style={[styles.tdCell, { flex: 0.8, alignItems: 'flex-end' }]}>
                  {member.status === 'Active' ? (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => setEditingMember(member)}
                      testID={`admin-edit-member-${member.id}`}
                    >
                      <Text style={styles.actionBtnText}>Edit</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleResendInvite(member)}
                      testID={`admin-resend-member-${member.id}`}
                    >
                      <Text style={styles.actionBtnText}>Resend</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Permissions by Role Matrix (Screen A2 Lower Table) */}
      <View style={[styles.cardContainer, { marginTop: 24 }]}>
        <Text style={styles.matrixTitle}>Permissions by role</Text>
        <ScrollView horizontal={isMobile} showsHorizontalScrollIndicator={false}>
          <View style={[styles.matrixTable, isMobile && { minWidth: 540 }]}>
            <View style={styles.matrixHeaderRow}>
              <Text style={[styles.matrixTh, { flex: 2.2 }]}>Permission</Text>
              <Text style={[styles.matrixTh, styles.matrixThCenter]}>Owner</Text>
              <Text style={[styles.matrixTh, styles.matrixThCenter]}>Manager</Text>
              <Text style={[styles.matrixTh, styles.matrixThCenter]}>Scheduler</Text>
              <Text style={[styles.matrixTh, styles.matrixThCenter]}>Finance</Text>
            </View>

            {ROLE_PERMISSIONS_MATRIX.map((rule) => (
              <View key={rule.id} style={styles.matrixRow}>
                <Text style={[styles.matrixLabel, { flex: 2.2 }]}>{rule.label}</Text>
                <View style={[styles.matrixCell, styles.matrixThCenter]}>
                  <PermissionIndicator checked={rule.owner} />
                </View>
                <View style={[styles.matrixCell, styles.matrixThCenter]}>
                  <PermissionIndicator checked={rule.manager} />
                </View>
                <View style={[styles.matrixCell, styles.matrixThCenter]}>
                  <PermissionIndicator checked={rule.scheduler} />
                </View>
                <View style={[styles.matrixCell, styles.matrixThCenter]}>
                  <PermissionIndicator checked={rule.finance} />
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Policy Callout Footer Note */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          Four preset roles keep setup fast. Custom roles and an approval limit field would sit behind &quot;Create custom role&quot;. Removing a member prompts the admin to reassign their open events.
        </Text>
      </View>

      {/* Invite Member Modal */}
      <Modal visible={inviteModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Invite team member</Text>
            <Text style={styles.modalSubtitle}>
              Current seats: {activeCount} of 20 active.
            </Text>

            <Text style={styles.inputLabel}>Email address</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. colleague@northwind.com"
              placeholderTextColor="#94A3B8"
              value={inviteEmail}
              onChangeText={setInviteEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.inputLabel}>Role assignment</Text>
            <View style={styles.rolesRow}>
              {(['Scheduler', 'Manager', 'Finance', 'Owner'] as AdminRole[]).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleChip, inviteRole === r && styles.roleChipActive]}
                  onPress={() => setInviteRole(r)}
                >
                  <Text style={[styles.roleChipText, inviteRole === r && styles.roleChipTextActive]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setInviteModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleSendInvite}
              >
                <Text style={styles.confirmBtnText}>Send invitation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Role Modal */}
      <Modal visible={!!editingMember} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit member role</Text>
            <Text style={styles.modalSubtitle}>
              {editingMember?.name} ({editingMember?.email})
            </Text>

            <Text style={styles.inputLabel}>Change role</Text>
            <View style={styles.rolesRow}>
              {(['Scheduler', 'Manager', 'Finance', 'Owner'] as AdminRole[]).map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleChip, editingMember?.role === r && styles.roleChipActive]}
                  onPress={() => editingMember && handleSaveRole(editingMember.id, r)}
                >
                  <Text style={[styles.roleChipText, editingMember?.role === r && styles.roleChipTextActive]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.dangerZoneBox}>
              <Text style={styles.dangerNoteText}>
                ⚠️ Removing a member prompts the admin to reassign their open events.
              </Text>
              <TouchableOpacity
                style={styles.removeMemberBtn}
                onPress={() => editingMember && handleRemoveMember(editingMember.id)}
              >
                <Text style={styles.removeMemberBtnText}>Remove member</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditingMember(null)}
              >
                <Text style={styles.cancelBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function PermissionIndicator({ checked }: { checked: boolean }) {
  if (checked) {
    return (
      <View style={styles.checkCapsule}>
        <Text style={styles.checkText}>✓</Text>
      </View>
    );
  }
  return <View style={styles.emptyCircle} />;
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerActionsMobile: {
    flexDirection: 'column',
    width: '100%',
    alignItems: 'stretch',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
    minWidth: 220,
  },
  searchIcon: {
    fontSize: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  clearSearchIcon: {
    fontSize: 11,
    color: '#94A3B8',
    paddingHorizontal: 4,
  },
  inviteBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  inviteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  tabsRow: {
    marginBottom: 16,
  },
  tabsScroll: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterTabActive: {
    backgroundColor: '#1E40AF',
    borderColor: '#1E40AF',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cardContainer: {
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
  tableWrapper: {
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tdCell: {
    justifyContent: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  memberName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  memberEmail: {
    fontSize: 12,
    color: '#64748B',
  },
  roleCellText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  lastActiveText: {
    fontSize: 12,
    color: '#64748B',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusPillActive: {
    backgroundColor: '#F0FDF4',
  },
  statusPillInvited: {
    backgroundColor: '#FEF3C7',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextActive: {
    color: '#15803D',
  },
  statusPillTextInvited: {
    color: '#B45309',
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  mobileCardList: {
    padding: 12,
    gap: 12,
  },
  mobileMemberCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  mobileMemberTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileMemberDetails: {
    flex: 1,
  },
  mobileMemberMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  mobileRoleBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E40AF',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  matrixTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  matrixTable: {
    width: '100%',
  },
  matrixHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  matrixTh: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  matrixThCenter: {
    flex: 1,
    alignItems: 'center',
    textAlign: 'center',
  },
  matrixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  matrixLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  matrixCell: {
    flex: 1,
    justifyContent: 'center',
  },
  checkCapsule: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#1E40AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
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
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    maxWidth: 440,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 16,
  },
  rolesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
  },
  roleChipActive: {
    borderColor: '#1E40AF',
    backgroundColor: '#EFF6FF',
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  roleChipTextActive: {
    color: '#1E40AF',
    fontWeight: '700',
  },
  dangerZoneBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    gap: 8,
  },
  dangerNoteText: {
    fontSize: 11,
    color: '#991B1B',
    lineHeight: 16,
  },
  removeMemberBtn: {
    backgroundColor: '#DC2626',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  removeMemberBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
  },
  cancelBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  confirmBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
