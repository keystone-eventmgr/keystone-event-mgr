/**
 * Screen M4: Mobile Contextual Thread
 * Wireframe reference: Screen M4 (Page 26 of Brightbook wireframes)
 * 
 * Wireframe specifications:
 * - Header: ‹ Harbor Legal
 * - Sticky contextual bar: "Client briefing AV setup · Dec 4" (clickable -> event detail)
 * - Status pill: "Awaiting you"
 * - Messages stream:
 *   1. Priya S. (Harbor Legal job): "Can you confirm power requirements for the mics and projector?"
 *   2. You: "Yes. We bring our own power strips. One standard socket near the stage is enough."
 *   3. Priya S.: "Great. Sharing the venue plan now." + 📎 Venue plan.pdf
 * - Bottom message composer: [Message input] [Send]
 * - Bottom navigation: [ Home | Calendar | Requests | Messages (active) | More ]
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, Stack } from 'expo-router';
import {
  getMobileThreadContext,
  getMobileThreadMessages,
  sendMobileThreadMessage,
  MobileMessageBubble,
  MobileThreadContext,
} from '@/lib/mobile-thread';
import { useTranslation } from '@/lib/useTranslation';

export default function MobileThreadScreen() {
  const { t } = useTranslation();
  const [context, setContext] = useState<MobileThreadContext>(() =>
    getMobileThreadContext()
  );
  const [messages, setMessages] = useState<MobileMessageBubble[]>(() =>
    getMobileThreadMessages()
  );
  const [inputText, setInputText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const scrollViewRef = useRef<any>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    const { updatedMessages, updatedContext } = sendMobileThreadMessage(
      messages,
      inputText.trim()
    );
    setMessages(updatedMessages);
    setContext(updatedContext);
    setInputText('');
    showToast('Message sent to Harbor Legal');

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleDownloadAttachment = (fileName: string) => {
    showToast(`Downloading "${fileName}"...`);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screenContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* TOP HEADER: ‹ Harbor Legal */}
      <View style={styles.topHeaderRow}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backBtnText}>‹ Harbor Legal</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.infoBtn}
          onPress={() =>
            router.push(
              context.eventRoute as unknown as Parameters<typeof router.push>[0]
            )
          }
          activeOpacity={0.7}
        >
          <Text style={styles.infoBtnText}>Booking ↗</Text>
        </TouchableOpacity>
      </View>

      {/* STICKY CONTEXT BAR */}
      <View style={styles.contextBar}>
        <TouchableOpacity
          style={styles.contextLeft}
          onPress={() =>
            router.push(
              context.eventRoute as unknown as Parameters<typeof router.push>[0]
            )
          }
          activeOpacity={0.8}
        >
          <Text style={styles.contextTitle}>
            🔗 {context.eventTitle} · {context.eventDate}
          </Text>
        </TouchableOpacity>

        <View
          style={[
            styles.statusPill,
            context.statusBadge === 'Awaiting you'
              ? styles.statusPillAmber
              : styles.statusPillGreen,
          ]}
        >
          <Text
            style={[
              styles.statusPillText,
              context.statusBadge === 'Awaiting you'
                ? styles.statusPillTextAmber
                : styles.statusPillTextGreen,
            ]}
          >
            {context.statusBadge}
          </Text>
        </View>
      </View>

      {/* TOAST BANNER */}
      {toastMessage && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastBannerText}>✓ {toastMessage}</Text>
        </View>
      )}

      {/* MESSAGES STREAM */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          const isMine = msg.isMine;

          return (
            <View
              key={msg.id}
              style={[
                styles.messageRow,
                isMine ? styles.messageRowMine : styles.messageRowTheirs,
              ]}
            >
              {msg.senderSubtitle && (
                <Text style={styles.senderSubtext}>{msg.senderSubtitle}</Text>
              )}

              <View
                style={[
                  styles.bubble,
                  isMine ? styles.bubbleMine : styles.bubbleTheirs,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    isMine ? styles.messageTextMine : styles.messageTextTheirs,
                  ]}
                >
                  {msg.text}
                </Text>

                {/* ATTACHMENT CARD */}
                {msg.attachment && (
                  <TouchableOpacity
                    style={styles.attachmentCard}
                    onPress={() =>
                      handleDownloadAttachment(msg.attachment!.fileName)
                    }
                    activeOpacity={0.8}
                  >
                    <Text style={styles.attachmentIcon}>📎</Text>
                    <View style={styles.attachmentBody}>
                      <Text style={styles.attachmentName}>
                        {msg.attachment.fileName}
                      </Text>
                      <Text style={styles.attachmentMeta}>
                        {msg.attachment.fileSize} · Tap to download
                      </Text>
                    </View>
                    <Text style={styles.downloadIcon}>⬇</Text>
                  </TouchableOpacity>
                )}

                <Text
                  style={[
                    styles.timestampText,
                    isMine
                      ? styles.timestampTextMine
                      : styles.timestampTextTheirs,
                  ]}
                >
                  {msg.timestamp}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* BOTTOM COMPOSER: Message input [Send] */}
      <View style={styles.composerContainer}>
        <TextInput
          style={styles.composerInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Message"
          placeholderTextColor="#94A3B8"
          returnKeyType="send"
          onSubmitEditing={handleSendMessage}
        />

        <TouchableOpacity
          style={[
            styles.sendBtn,
            inputText.trim().length === 0 && styles.sendBtnDisabled,
          ]}
          onPress={handleSendMessage}
          disabled={inputText.trim().length === 0}
          activeOpacity={0.8}
        >
          <Text style={styles.sendBtnText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeaderRow: {
    height: 48,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    paddingVertical: 6,
  },
  backBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  infoBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  infoBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  contextBar: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  contextLeft: {
    flex: 1,
    marginRight: 8,
  },
  contextTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  statusPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusPillAmber: {
    backgroundColor: '#FEF3C7',
  },
  statusPillGreen: {
    backgroundColor: '#DCFCE7',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextAmber: {
    color: '#B45309',
  },
  statusPillTextGreen: {
    color: '#15803D',
  },
  toastBanner: {
    backgroundColor: '#0F172A',
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  toastBannerText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  messageRow: {
    marginBottom: 4,
  },
  messageRowTheirs: {
    alignItems: 'flex-start',
  },
  messageRowMine: {
    alignItems: 'flex-end',
  },
  senderSubtext: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
    marginLeft: 4,
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleTheirs: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
  },
  bubbleMine: {
    backgroundColor: '#0F172A',
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTextTheirs: {
    color: '#0F172A',
  },
  messageTextMine: {
    color: '#FFFFFF',
  },
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
    gap: 8,
  },
  attachmentIcon: {
    fontSize: 20,
  },
  attachmentBody: {
    flex: 1,
  },
  attachmentName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  attachmentMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  downloadIcon: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '700',
  },
  timestampText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timestampTextTheirs: {
    color: '#94A3B8',
  },
  timestampTextMine: {
    color: '#94A3B8',
  },
  composerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  composerInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
  },
  sendBtn: {
    backgroundColor: '#0F172A',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
