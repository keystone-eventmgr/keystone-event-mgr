/**
 * X12 — Contextual Message Thread Pane (CalBridge Wireframe X12)
 * 400px pane attached to REQ/BK context with system audit alerts & structured change proposals.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';

export interface ChatMessage {
  id: string;
  sender: 'you' | 'other' | 'system';
  senderName: string;
  timestamp: string;
  text: string;
  isStructuredChange?: boolean;
}

interface MessageThreadPaneProps {
  visible: boolean;
  contextCode?: string; // "REQ-2052", "BK-2041"
  partyA?: string;      // "Northwind Ops"
  partyB?: string;      // "Fork & Flame"
  onClose: () => void;
  onSendStructuredProposal?: (text: string) => void;
}

export function MessageThreadPane({
  visible,
  contextCode = 'REQ-2052',
  partyA = 'Northwind Ops',
  partyB = 'Fork & Flame',
  onClose,
  onSendStructuredProposal,
}: MessageThreadPaneProps) {
  const { tl } = useTranslation();
  const { isMobile } = useResponsive();
  const [inputText, setInputText] = useState('');
  const [asStructuredChange, setAsStructuredChange] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'you',
      senderName: 'You (Northwind)',
      timestamp: 'Nov 20 · 14:10',
      text: 'Can delivery start at 10:30 on Dec 15 instead of 11:30?',
    },
    {
      id: 'm2',
      sender: 'other',
      senderName: partyB,
      timestamp: 'Nov 20 · 14:25',
      text: 'Yes — 10:30–11:30 works for our staging crew. We can adjust the setup window.',
    },
    {
      id: 'm3',
      sender: 'system',
      senderName: 'SYSTEM',
      timestamp: 'Nov 20 · 14:26',
      text: 'Schedule adjustment proposal created via X1 Conflict Resolver. Pending acceptance.',
      isStructuredChange: true,
    },
  ]);

  if (!visible) return null;

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    const newMsg: ChatMessage = {
      id: `m_${Date.now()}`,
      sender: 'you',
      senderName: 'You',
      timestamp: 'Just now',
      text: inputText.trim(),
      isStructuredChange: asStructuredChange,
    };

    setMessages(prev => [...prev, newMsg]);

    if (asStructuredChange && onSendStructuredProposal) {
      onSendStructuredProposal(inputText.trim());
    }

    setInputText('');
    setAsStructuredChange(false);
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
        <View style={[styles.paneContainer, isMobile && styles.paneContainerMobile]}>
          {isMobile && (
            <View style={styles.sheetHandleContainer}>
              <View style={styles.sheetHandleBar} />
            </View>
          )}
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>
                {partyA} ↔ {partyB}
              </Text>
              <Text style={styles.headerSubtitle}>
                Context: {contextCode} · Shared Thread
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* System Policy Note */}
          <View style={styles.policyNotice}>
            <Text style={styles.policyNoticeText}>
              Chat messages alone never mutate a confirmed booking. Schedule or price
              changes require a structured change proposal.
            </Text>
          </View>

          {/* Message Stream */}
          <ScrollView style={styles.messageStream} showsVerticalScrollIndicator={false}>
            {messages.map(msg => {
              if (msg.sender === 'system') {
                return (
                  <View key={msg.id} style={styles.systemBubble}>
                    <Text style={styles.systemBadge}>{tl('SYSTEM EVENT')}</Text>
                    <Text style={styles.systemText}>{msg.text}</Text>
                    <Text style={styles.systemTime}>{msg.timestamp}</Text>
                  </View>
                );
              }

              const isYou = msg.sender === 'you';
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.messageRow,
                    isYou ? styles.messageRowYou : styles.messageRowOther,
                  ]}
                >
                  <View
                    style={[
                      styles.bubble,
                      isYou ? styles.bubbleYou : styles.bubbleOther,
                      msg.isStructuredChange && styles.bubbleStructured,
                    ]}
                  >
                    <View style={styles.bubbleHeader}>
                      <Text style={styles.senderText}>{msg.senderName}</Text>
                      <Text style={styles.timeText}>{msg.timestamp}</Text>
                    </View>
                    <Text
                      style={[
                        styles.messageText,
                        isYou ? styles.messageTextYou : styles.messageTextOther,
                      ]}
                    >
                      {msg.text}
                    </Text>
                    {msg.isStructuredChange && (
                      <View style={styles.structuredBadge}>
                        <Text style={styles.structuredBadgeText}>
                          ⚡ STRUCTURED PROPOSAL
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Composer Footer */}
          <View style={styles.composerBox}>
            {/* Structured change toggle */}
            <TouchableOpacity
              style={styles.toggleRow}
              onPress={() => setAsStructuredChange(prev => !prev)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.toggleBox,
                  asStructuredChange && styles.toggleBoxActive,
                ]}
              >
                {asStructuredChange && <Text style={styles.toggleCheck}>✓</Text>}
              </View>
              <Text style={styles.toggleLabel}>
                Send as structured change proposal
              </Text>
            </TouchableOpacity>

            <View style={styles.inputRow}>
              <TouchableOpacity style={styles.attachBtn}>
                <Text style={styles.attachIcon}>📎</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.inputField}
                placeholder={tl('Type a message or proposed adjustment…')}
                value={inputText}
                onChangeText={setInputText}
                placeholderTextColor="#64748B"
              />
              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  !inputText.trim() && styles.sendBtnDisabled,
                ]}
                onPress={handleSendMessage}
                disabled={!inputText.trim()}
              >
                <Text style={styles.sendIcon}>→</Text>
              </TouchableOpacity>
            </View>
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
  paneContainer: {
    width: '100%',
    maxWidth: 400,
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
  paneContainerMobile: {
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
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
  policyNotice: {
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  policyNoticeText: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
  },
  messageStream: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  messageRow: {
    marginBottom: 14,
    flexDirection: 'row',
  },
  messageRowYou: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleYou: {
    backgroundColor: '#F5A623',
    borderBottomRightRadius: 2,
  },
  bubbleOther: {
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderBottomLeftRadius: 2,
  },
  bubbleStructured: {
    borderWidth: 1.5,
    borderColor: '#3B82F6',
  },
  bubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  senderText: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(15, 23, 42, 0.7)',
  },
  timeText: {
    fontSize: 10,
    color: 'rgba(15, 23, 42, 0.6)',
  },
  messageText: {
    fontSize: 13,
    lineHeight: 18,
  },
  messageTextYou: {
    color: '#0F172A',
    fontWeight: '500',
  },
  messageTextOther: {
    color: '#F8FAFC',
  },
  structuredBadge: {
    backgroundColor: '#1E293B',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  structuredBadgeText: {
    color: '#60A5FA',
    fontSize: 10,
    fontWeight: '800',
  },
  systemBubble: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.3)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
    alignItems: 'center',
  },
  systemBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#60A5FA',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  systemText: {
    fontSize: 12,
    color: '#93C5FD',
    textAlign: 'center',
    lineHeight: 16,
  },
  systemTime: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },
  composerBox: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#2A364F',
    backgroundColor: '#151D2A',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  toggleBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleBoxActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  toggleCheck: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  toggleLabel: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#2A364F',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 8,
  },
  attachBtn: {
    padding: 6,
  },
  attachIcon: {
    fontSize: 16,
  },
  inputField: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    paddingVertical: 6,
  },
  sendBtn: {
    backgroundColor: '#F5A623',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendIcon: {
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 14,
  },
});
