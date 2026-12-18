/**
 * Screen P6: Web 2-Pane Messaging Center
 * Wireframe reference: Screen P6 (Page 8 of Brightbook wireframes)
 * "Messages - All | Events | Requests | Unread"
 * 
 * Features:
 * - Left Pane: Filterable thread list (All, Events, Requests, Unread)
 *   with unread indicators, search input, and status pills
 * - Right Pane: Contextual conversation thread with header linked to event/request
 * - Attachment rendering (e.g. Venue plan.pdf) with download action
 * - Bottom message composer with Send and file attachment trigger
 * - Responsive 2-pane layout (Side-by-side on Web/Tablet, Master-Detail stack on Mobile)
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  SEED_MESSAGE_THREADS,
  MessageThread,
  ThreadCategory,
  filterThreads,
  sendMessageToThread,
  markThreadAsRead,
  getTotalUnreadCount,
} from '@/lib/messages';
import { dbCrud } from '@/lib/supabase-crud';

export default function MessagesScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();
  const [threads, setThreads] = useState<MessageThread[]>(SEED_MESSAGE_THREADS);
  const [selectedThreadId, setSelectedThreadId] = useState<string>('th-harbor-legal');
  const [activeCategoryTab, setActiveCategoryTab] = useState<ThreadCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [mobileViewActive, setMobileViewActive] = useState<'list' | 'thread'>('list');

  // Attachment Modal
  const [attachModalVisible, setAttachModalVisible] = useState(false);
  const [newAttachmentName, setNewAttachmentName] = useState('');

  // Toast / notification
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    dbCrud.listThreads().then(setThreads);
  }, []);

  const showNotification = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const filteredThreads = filterThreads(threads, activeCategoryTab, searchQuery);
  const activeThread = threads.find((t) => t.id === selectedThreadId) || threads[0];
  const totalUnread = getTotalUnreadCount(threads);

  const handleSelectThread = (threadId: string) => {
    setSelectedThreadId(threadId);
    setThreads((prev) => markThreadAsRead(prev, threadId));
    void dbCrud.markThreadRead(threadId);
    if (isMobile) {
      setMobileViewActive('thread');
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || !activeThread) return;
    const text = inputText.trim();
    const { updatedThreads } = sendMessageToThread(
      threads,
      activeThread.id,
      text
    );
    setThreads(updatedThreads);
    setInputText('');
    await dbCrud.sendMessage(activeThread.id, text);
  };

  const handleSendAttachment = async () => {
    if (!newAttachmentName.trim() || !activeThread) return;
    const attachment = {
      id: `att-${Date.now()}`,
      name: newAttachmentName.trim(),
      size: '1.8 MB',
      downloadUrl: `#download-${newAttachmentName.trim().toLowerCase().replace(/\s+/g, '-')}`,
    };
    const msgText = `${newAttachmentName.trim()} attached`;
    const { updatedThreads } = sendMessageToThread(
      threads,
      activeThread.id,
      msgText,
      attachment
    );
    setThreads(updatedThreads);
    setNewAttachmentName('');
    setAttachModalVisible(false);
    await dbCrud.sendMessage(activeThread.id, msgText, attachment);
    showNotification(`Attachment "${attachment.name}" sent.`);
  };

  const getStatusBadgeStyle = (style?: MessageThread['statusStyle']) => {
    switch (style) {
      case 'confirmed':
        return styles.statusBadgeConfirmed;
      case 'pending':
        return styles.statusBadgePending;
      case 'warning':
        return styles.statusBadgeWarning;
      case 'danger':
        return styles.statusBadgeDanger;
      default:
        return styles.statusBadgeDefault;
    }
  };

  const getStatusTextStyle = (style?: MessageThread['statusStyle']) => {
    switch (style) {
      case 'confirmed':
        return styles.statusTextConfirmed;
      case 'pending':
        return styles.statusTextPending;
      case 'warning':
        return styles.statusTextWarning;
      case 'danger':
        return styles.statusTextDanger;
      default:
        return styles.statusTextDefault;
    }
  };

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* ACTION NOTICE TOAST */}
      {actionNotice && (
        <View style={styles.toastNotice}>
          <Text style={styles.toastNoticeText}>✓ {actionNotice}</Text>
        </View>
      )}

      <View style={styles.containerMaxWidth}>
        {/* TOP SUB-BAR / BREADCRUMBS */}
        <View style={styles.topSubBar}>
          <View style={styles.topTitleGroup}>
            <Text style={styles.pageTitle}>{t('screen.messages')}</Text>
            {totalUnread > 0 && (
              <View style={styles.unreadHeaderBadge}>
                <Text style={styles.unreadHeaderBadgeText}>
                  {totalUnread} {tl('unread')}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.pageSubtitle}>
            {tl('Every thread is tied to a request or event, so context travels with the conversation.')}
          </Text>
        </View>

        {/* 2-PANE MESSAGING CENTER CONTAINER */}
        <View style={styles.paneContainer}>
          {/* ================= LEFT PANE: THREAD LIST ================= */}
          {(!isMobile || mobileViewActive === 'list') && (
            <View style={[styles.leftPane, isTablet && styles.leftPaneTablet, isMobile && styles.leftPaneMobile]}>
              {/* Category Filter Tabs */}
              <View style={styles.filterTabsRow}>
                {(['All', 'Events', 'Requests', 'Unread'] as ThreadCategory[]).map((tab) => (
                  <TouchableOpacity
                    key={tab}
                    style={[
                      styles.filterTabBtn,
                      activeCategoryTab === tab && styles.filterTabBtnActive,
                    ]}
                    onPress={() => setActiveCategoryTab(tab)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.filterTabText,
                        activeCategoryTab === tab && styles.filterTabTextActive,
                      ]}
                    >
                      {tl(tab)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Search Box */}
              <View style={styles.searchBox}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={tl('Search threads…')}
                  placeholderTextColor="#64748B"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Text style={styles.clearSearchBtn}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Scrollable Threads List */}
              <ScrollView style={styles.threadsScroll} showsVerticalScrollIndicator={false}>
                {filteredThreads.length === 0 ? (
                  <View style={styles.emptyThreadsBox}>
                    <Text style={styles.emptyThreadsText}>{tl('No threads found in this view')}</Text>
                  </View>
                ) : (
                  filteredThreads.map((thread) => {
                    const isSelected = thread.id === selectedThreadId;
                    const lastMessage =
                      thread.messages[thread.messages.length - 1];

                    return (
                      <TouchableOpacity
                        key={thread.id}
                        style={[
                          styles.threadItem,
                          isSelected && styles.threadItemSelected,
                        ]}
                        onPress={() => handleSelectThread(thread.id)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.threadHeaderRow}>
                          <View style={styles.contactNameRow}>
                            <Text
                              style={[
                                styles.threadContactName,
                                isSelected && styles.threadContactNameSelected,
                              ]}
                            >
                              {thread.contactName}
                            </Text>
                            {thread.unreadCount > 0 && (
                              <View style={styles.unreadCountBadge}>
                                <Text style={styles.unreadCountBadgeText}>
                                  {thread.unreadCount}
                                </Text>
                              </View>
                            )}
                          </View>
                          {thread.statusBadge && (
                            <View
                              style={[
                                styles.statusBadgeBase,
                                getStatusBadgeStyle(thread.statusStyle),
                              ]}
                            >
                              <Text
                                style={[
                                  styles.statusTextBase,
                                  getStatusTextStyle(thread.statusStyle),
                                ]}
                              >
                                {tl(thread.statusBadge)}
                              </Text>
                            </View>
                          )}
                        </View>

                        <Text style={styles.threadContextTitle} numberOfLines={1}>
                          {thread.contextTitle}
                        </Text>

                        {lastMessage && (
                          <Text style={styles.threadSnippet} numberOfLines={1}>
                            {lastMessage.text}
                          </Text>
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </View>
          )}

          {/* ================= RIGHT PANE: ACTIVE THREAD ================= */}
          {(!isMobile || mobileViewActive === 'thread') && activeThread && (
            <View style={[styles.rightPane, isMobile && styles.rightPaneMobile]}>
              {/* Contextual Header */}
              <View style={styles.activeHeader}>
                {isMobile && (
                  <TouchableOpacity
                    style={styles.mobileBackBtn}
                    onPress={() => setMobileViewActive('list')}
                  >
                    <Text style={styles.mobileBackBtnText}>← {tl('Threads')}</Text>
                  </TouchableOpacity>
                )}

                <View style={styles.activeHeaderMain}>
                  <Text style={styles.activeContactName}>
                    {activeThread.contactName}
                  </Text>
                  <TouchableOpacity
                    style={styles.contextLinkBtn}
                    onPress={() => router.push(activeThread.contextRoute as any)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.contextLinkText}>
                      🔗 {activeThread.contextLinkText} →
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Messages Conversation Stream */}
              <ScrollView
                style={styles.messagesStream}
                contentContainerStyle={styles.messagesStreamContent}
                showsVerticalScrollIndicator={false}
              >
                {activeThread.messages.map((msg) => {
                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.messageRow,
                        msg.isYou ? styles.messageRowYou : styles.messageRowOther,
                      ]}
                    >
                      <View
                        style={[
                          styles.messageBubble,
                          msg.isYou
                            ? styles.messageBubbleYou
                            : styles.messageBubbleOther,
                        ]}
                      >
                        <View style={styles.messageMetaRow}>
                          <Text
                            style={[
                              styles.messageSenderName,
                              msg.isYou && styles.messageSenderYou,
                            ]}
                          >
                            {msg.senderName}
                          </Text>
                          <Text style={styles.messageTimestamp}>
                            {msg.timestamp}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.messageText,
                            msg.isYou && styles.messageTextYou,
                          ]}
                        >
                          {msg.text}
                        </Text>

                        {/* ATTACHMENT CARD */}
                        {msg.attachment && (
                          <View style={styles.attachmentCard}>
                            <View style={styles.attachmentInfo}>
                              <Text style={styles.attachmentIcon}>📄</Text>
                              <View>
                                <Text style={styles.attachmentName}>
                                  {msg.attachment.name}
                                </Text>
                                <Text style={styles.attachmentSize}>
                                  {msg.attachment.size}
                                </Text>
                              </View>
                            </View>
                            <TouchableOpacity
                              style={styles.downloadAttachBtn}
                              onPress={() =>
                                showNotification(
                                  `${tl('Downloading')} ${msg.attachment?.name}...`
                                )
                              }
                              activeOpacity={0.8}
                            >
                              <Text style={styles.downloadAttachBtnText}>
                                {tl('Download')}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {/* Bottom Composer */}
              <View style={styles.composerBar}>
                <TouchableOpacity
                  style={styles.attachBtn}
                  onPress={() => setAttachModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.attachBtnText}>📎</Text>
                </TouchableOpacity>

                <TextInput
                  style={styles.composerInput}
                  value={inputText}
                  onChangeText={setInputText}
                  placeholder={tl('Write a message…')}
                  placeholderTextColor="#64748B"
                  onSubmitEditing={handleSendMessage}
                  returnKeyType="send"
                />

                <TouchableOpacity
                  style={[
                    styles.sendBtn,
                    !inputText.trim() && styles.sendBtnDisabled,
                  ]}
                  onPress={handleSendMessage}
                  disabled={!inputText.trim()}
                  activeOpacity={0.8}
                >
                  <Text style={styles.sendBtnText}>{tl('Send')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* PDF FOOTNOTE */}
        <View style={styles.footnoteBox}>
          <Text style={styles.footnoteText}>
            {tl('Every thread is tied to a request or event, so context travels with the conversation.')} {tl('Unread counts also feed the notification center.')}
          </Text>
        </View>
      </View>

      {/* ATTACHMENT MODAL */}
      <Modal
        visible={attachModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAttachModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Attach Document')}</Text>
            <Text style={styles.modalSubtitle}>
              {tl('Share a floor plan, technical specification, or revised brief with')} {activeThread?.contactName}.
            </Text>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>{tl('File Name')}</Text>
              <TextInput
                style={styles.modalInput}
                value={newAttachmentName}
                onChangeText={setNewAttachmentName}
                placeholder={tl('e.g. Venue plan.pdf')}
                autoFocus
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAttachModalVisible(false)}
              >
                <Text style={styles.modalCancelBtnText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSendAttachment}
              >
                <Text style={styles.modalConfirmBtnText}>{tl('Send Attachment')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  containerMaxWidth: {
    flex: 1,
    width: '100%',
    padding: 20,
  },
  toastNotice: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    zIndex: 999,
    backgroundColor: '#10B981',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    elevation: 4,
  },
  toastNoticeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  // TOP SUB-BAR
  topSubBar: {
    marginBottom: 16,
  },
  topTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  unreadHeaderBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  unreadHeaderBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
  },

  // 2-PANE CONTAINER
  paneContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
    minHeight: 520,
  },

  // LEFT PANE
  leftPane: {
    width: 340,
    borderRightWidth: 1,
    borderRightColor: '#334155',
    backgroundColor: '#1E293B',
    flexDirection: 'column',
  },
  leftPaneTablet: {
    width: 280,
  },
  leftPaneMobile: {
    width: '100%',
    borderRightWidth: 0,
  },
  filterTabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    padding: 8,
    gap: 4,
  },
  filterTabBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 6,
  },
  filterTabBtnActive: {
    backgroundColor: '#334155',
  },
  filterTabText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    margin: 10,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  searchIcon: {
    fontSize: 13,
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 13,
    paddingVertical: 6,
  },
  clearSearchBtn: {
    color: '#64748B',
    fontSize: 12,
    padding: 4,
  },
  threadsScroll: {
    flex: 1,
  },
  emptyThreadsBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyThreadsText: {
    color: '#64748B',
    fontSize: 13,
  },
  threadItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    gap: 4,
  },
  threadItemSelected: {
    backgroundColor: '#27354A',
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
  },
  threadHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  threadContactName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  threadContactNameSelected: {
    color: '#38BDF8',
  },
  unreadCountBadge: {
    backgroundColor: '#EF4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  statusBadgeBase: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeConfirmed: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusBadgePending: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
  },
  statusBadgeWarning: {
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  statusBadgeDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusBadgeDefault: {
    backgroundColor: '#334155',
  },
  statusTextBase: {
    fontSize: 10,
    fontWeight: '600',
  },
  statusTextConfirmed: {
    color: '#34D399',
  },
  statusTextPending: {
    color: '#38BDF8',
  },
  statusTextWarning: {
    color: '#FBBF24',
  },
  statusTextDanger: {
    color: '#F87171',
  },
  statusTextDefault: {
    color: '#94A3B8',
  },
  threadContextTitle: {
    fontSize: 12,
    color: '#94A3B8',
  },
  threadSnippet: {
    fontSize: 12,
    color: '#64748B',
  },

  // RIGHT PANE
  rightPane: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: '#0F172A',
  },
  rightPaneMobile: {
    width: '100%',
  },
  activeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    gap: 12,
  },
  mobileBackBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#334155',
    borderRadius: 4,
  },
  mobileBackBtnText: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '600',
  },
  activeHeaderMain: {
    flex: 1,
  },
  activeContactName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  contextLinkBtn: {
    marginTop: 2,
  },
  contextLinkText: {
    fontSize: 12,
    color: '#38BDF8',
    fontWeight: '500',
  },

  // MESSAGES STREAM
  messagesStream: {
    flex: 1,
  },
  messagesStreamContent: {
    padding: 16,
    gap: 14,
  },
  messageRow: {
    flexDirection: 'row',
    width: '100%',
  },
  messageRowYou: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 10,
    padding: 12,
  },
  messageBubbleOther: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  messageBubbleYou: {
    backgroundColor: '#0284C7',
  },
  messageMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  messageSenderName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  messageSenderYou: {
    color: '#E0F2FE',
  },
  messageTimestamp: {
    fontSize: 10,
    color: '#64748B',
  },
  messageText: {
    fontSize: 13,
    color: '#F8FAFC',
    lineHeight: 18,
  },
  messageTextYou: {
    color: '#FFFFFF',
  },

  // ATTACHMENT CARD
  attachmentCard: {
    marginTop: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attachmentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachmentIcon: {
    fontSize: 16,
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  attachmentSize: {
    fontSize: 10,
    color: '#94A3B8',
  },
  downloadAttachBtn: {
    backgroundColor: '#334155',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  downloadAttachBtnText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
  },

  // COMPOSER
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#1E293B',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    gap: 10,
  },
  attachBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachBtnText: {
    fontSize: 16,
  },
  composerInput: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#F8FAFC',
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sendBtn: {
    backgroundColor: '#0284C7',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  sendBtnDisabled: {
    backgroundColor: '#334155',
    opacity: 0.5,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // FOOTNOTE
  footnoteBox: {
    marginTop: 14,
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
  },
  footnoteText: {
    fontSize: 12,
    color: '#94A3B8',
    fontStyle: 'italic',
  },

  // MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginBottom: 16,
    lineHeight: 18,
  },
  modalField: {
    marginBottom: 14,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    padding: 10,
    color: '#F8FAFC',
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#334155',
  },
  modalCancelBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  modalConfirmBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#0284C7',
  },
  modalConfirmBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
