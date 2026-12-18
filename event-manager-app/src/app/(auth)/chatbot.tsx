/**
 * All-in-One Chatbot Command Screen
 * Allows performing every app feature & Supabase DB CRUD operation simply by typing
 * or tapping guided command chips instead of navigating through calendars and forms.
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import {
  type ChatResultCard,
} from '@/lib/chatbot-engine';
import {
  createAgentSession,
  runAgentTurn,
  type AgentSession,
} from '@/lib/chatbot-agent';
import { useTranslation } from '@/lib/useTranslation';
import type { TranslationKey } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { dbCrud } from '@/lib/supabase-crud';
import { getAuth, mockUsers } from '@/lib/auth';

interface ChatBubbleMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  status?: 'success' | 'info' | 'warning' | 'error';
  cards?: ChatResultCard[];
  suggestedReplies?: string[];
}

const QUICK_ACTION_CHIPS: Array<{ icon: string; labelKey: TranslationKey; command: string }> = [
  { icon: '📅', labelKey: 'chatbot.chip.schedule', command: 'Show schedule' },
  { icon: '➕', labelKey: 'chatbot.chip.guidedBook', command: 'Book an event' },
  { icon: '👤', labelKey: 'chatbot.chip.profile', command: 'Show profile' },
  { icon: '🚗', labelKey: 'chatbot.chip.onMyWay', command: "I'm on my way" },
  { icon: '📅', labelKey: 'chatbot.chip.icsSync', command: 'Export calendar .ics' },
  { icon: '📋', labelKey: 'chatbot.chip.requests', command: 'Show requests' },
  { icon: '🛠️', labelKey: 'chatbot.chip.newRequest', command: 'Create request' },
  { icon: '💰', labelKey: 'chatbot.chip.invoices', command: 'Show invoices' },
  { icon: '⚠️', labelKey: 'chatbot.chip.clashes', command: 'Show conflicts' },
  { icon: '💬', labelKey: 'chatbot.chip.messages', command: 'Show messages' },
  { icon: '🗺️', labelKey: 'chatbot.chip.map', command: 'Show map locations' },
  { icon: '⭐', labelKey: 'chatbot.chip.providers', command: 'Find providers' },
  { icon: '📈', labelKey: 'chatbot.chip.analytics', command: 'Show analytics' },
  { icon: '👥', labelKey: 'chatbot.chip.team', command: 'Show team' },
  { icon: '🎁', labelKey: 'chatbot.chip.referrals', command: 'Show referrals' },
  { icon: '🗄️', labelKey: 'chatbot.chip.dbStatus', command: 'Check DB status' },
  { icon: '❓', labelKey: 'chatbot.chip.help', command: 'help' },
];

const WELCOME_MESSAGE: ChatBubbleMessage = {
  id: 'welcome-1',
  sender: 'assistant',
  text:
    '👋 Welcome to your **Event Manager Assistant**!\n\n' +
    'You can manage your entire business just by typing here — **Create, View, Update, Reschedule, or Cancel** bookings, requests, quotes, invoices, messages, team members, and venue locations.\n\n' +
    'Tap any shortcut chip above or type a command below to begin!',
  timestamp: 'Ready',
  status: 'info',
  suggestedReplies: [
    'Show schedule',
    'Show overdue invoices',
    'Show requests',
    'Check DB status',
  ],
};

export default function ChatbotScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { language, t, tl } = useTranslation();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [messages, setMessages] = useState<ChatBubbleMessage[]>([WELCOME_MESSAGE]);
  const [agentSession, setAgentSession] = useState<AgentSession>(() =>
    createAgentSession(language)
  );
  const [inputText, setInputText] = useState('');
  const [busy, setBusy] = useState(false);
  const [dbReady, setDbReady] = useState<boolean | null>(null);
  const [activeEmail, setActiveEmail] = useState<string>(
    (getAuth.getCurrentUser() || mockUsers[0]).email
  );

  useEffect(() => {
    let mounted = true;
    const timeout = new Promise<{ tablesReady: boolean }>((resolve) =>
      setTimeout(() => resolve({ tablesReady: false }), 2500)
    );
    Promise.race([dbCrud.checkHealth(), timeout])
      .then((health) => {
        if (mounted) setDbReady(health.tablesReady);
      })
      .catch(() => {
        if (mounted) setDbReady(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  const handleSendCommand = async (overrideText?: string) => {
    const raw = (overrideText ?? inputText).trim();
    if (!raw || busy) return;

    if (!overrideText) {
      setInputText('');
    }

    const userMsg: ChatBubbleMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: raw,
      timestamp: 'Now',
    };

    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);
    scrollToBottom();

    try {
      const response = await runAgentTurn(raw, { ...agentSession, language });
      setAgentSession(response.session);
      if (response.activeUserEmail) {
        setActiveEmail(response.activeUserEmail);
        const matched = mockUsers.find((u) => u.email === response.activeUserEmail);
        if (matched) getAuth.setUser(matched);
      }
      if (response.intent === 'system.db_status') {
        setDbReady(response.status === 'success');
      }
      if (response.navigateTo) {
        setTimeout(() => {
          router.push(response.navigateTo as any);
        }, 350);
      }

      const botMsg: ChatBubbleMessage = {
        id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        sender: 'assistant',
        text: response.replyText,
        timestamp: response.syncSource === 'supabase' ? 'Synced · Supabase' : 'Synced · Workspace',
        status: response.status,
        cards: response.cards,
        suggestedReplies: response.suggestedReplies,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errMsg: ChatBubbleMessage = {
        id: `e_${Date.now()}`,
        sender: 'assistant',
        text: `Error executing command: ${err instanceof Error ? err.message : 'Unknown error'}`,
        timestamp: 'Error',
        status: 'error',
        suggestedReplies: ['help', 'Show schedule'],
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setBusy(false);
      scrollToBottom();
    }
  };

  const handleClearChat = async () => {
    const user = getAuth.getCurrentUser() || mockUsers[0];
    await dbCrud.clearChatHistory(user.id);
    setAgentSession(createAgentSession(language));
    setMessages([WELCOME_MESSAGE]);
  };

  const getBadgeStyle = (tone?: ChatResultCard['badgeTone']) => {
    switch (tone) {
      case 'green':
        return styles.badgeGreen;
      case 'amber':
        return styles.badgeAmber;
      case 'red':
        return styles.badgeRed;
      case 'blue':
        return styles.badgeBlue;
      default:
        return styles.badgeSlate;
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.outerContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* FROZEN HEADER */}
      <View style={styles.frozenHeader}>
        <View style={styles.frozenHeaderInner}>
          <View style={styles.headerTitleGroup}>
            <View style={styles.botAvatar}>
              <Text style={styles.botAvatarText}>🤖</Text>
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle} numberOfLines={1}>{t('chatbot.title')}</Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {activeEmail} · {t('chatbot.subtitle')}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <LanguageSwitcher compact />
            <TouchableOpacity
              style={[
                styles.dbStatusPill,
                dbReady === true
                  ? styles.dbPillLive
                  : dbReady === false
                  ? styles.dbPillLocal
                  : styles.dbPillChecking,
              ]}
              onPress={() => handleSendCommand('Check DB status')}
            >
              <Text style={styles.dbStatusText}>
                {dbReady === true
                  ? isMobile
                    ? '🟢 DB'
                    : `🟢 ${tl('Supabase Connected')}`
                  : dbReady === false
                  ? isMobile
                    ? '🟡 Local'
                    : `🟡 ${tl('DB Ready (Run SQL)')}`
                  : `⏳ ${tl('Checking DB...')}`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClearChat}
              accessibilityLabel={tl('Clear chat history')}
            >
              <Text style={styles.clearBtnText}>{isMobile || isTablet ? '🗑️' : `🗑️ ${tl('Clear')}`}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* QUICK ACTION BAR */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickChipsScroll}
        >
          {QUICK_ACTION_CHIPS.map((chip) => (
            <TouchableOpacity
              key={chip.labelKey}
              style={styles.quickChip}
              onPress={() => {
                if (chip.command) {
                  void handleSendCommand(chip.command);
                }
              }}
              activeOpacity={0.75}
            >
              <Text style={styles.quickChipText}>{chip.icon} {t(chip.labelKey)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* CHAT CONVERSATION TIMELINE */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatScroll}
        contentContainerStyle={[
          styles.chatScrollContent,
          isMobile && { paddingHorizontal: 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.chatMaxWidth}>
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <View
                key={msg.id}
                style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowBot]}
              >
                <View
                  style={[
                    styles.bubble,
                    isUser ? styles.bubbleUser : styles.bubbleBot,
                    !isUser && msg.status === 'success' && styles.bubbleSuccessBorder,
                    !isUser && msg.status === 'warning' && styles.bubbleWarningBorder,
                    !isUser && msg.status === 'error' && styles.bubbleErrorBorder,
                  ]}
                >
                  <Text style={isUser ? styles.bubbleTextUser : styles.bubbleTextBot}>
                    {msg.id === 'welcome-1' ? `👋 ${t('chatbot.welcome')}` : msg.text}
                  </Text>

                  {/* INTERACTIVE STRUCTURED RESULT CARDS */}
                  {msg.cards && msg.cards.length > 0 && (
                    <View style={styles.cardsContainer}>
                      {msg.cards.map((card) => (
                        <View key={card.id} style={styles.resultCard}>
                          <View style={styles.cardTopRow}>
                            <Text style={styles.cardIcon}>{card.icon}</Text>
                            <View style={styles.cardBody}>
                              <Text style={styles.cardTitle}>{card.title}</Text>
                              <Text style={styles.cardSubtitle}>{card.subtitle}</Text>
                              {card.meta && <Text style={styles.cardMeta}>{card.meta}</Text>}
                            </View>
                            {card.badge && (
                              <View style={[styles.cardBadge, getBadgeStyle(card.badgeTone)]}>
                                <Text style={styles.cardBadgeText}>{card.badge}</Text>
                              </View>
                            )}
                          </View>

                          {(card.actionCommand || card.route || card.externalUrl) && (
                            <View style={styles.cardActionsRow}>
                              {card.actionCommand && (
                                <TouchableOpacity
                                  style={styles.cardPrimaryBtn}
                                  onPress={() => handleSendCommand(card.actionCommand)}
                                >
                                  <Text style={styles.cardPrimaryBtnText}>
                                    {card.actionLabel || 'Run Action'}
                                  </Text>
                                </TouchableOpacity>
                              )}

                              {card.externalUrl && (
                                <TouchableOpacity
                                  style={styles.cardMapBtn}
                                  onPress={() => Linking.openURL(card.externalUrl!)}
                                >
                                  <Text style={styles.cardMapBtnText}>
                                    {card.externalUrl.startsWith('tel:') ? '📞 Call' : '📍 Open Maps'}
                                  </Text>
                                </TouchableOpacity>
                              )}

                              {card.route && (
                                <TouchableOpacity
                                  style={styles.cardRouteBtn}
                                  onPress={() => router.push(card.route as any)}
                                >
                                  <Text style={styles.cardRouteBtnText}>{tl('Open Screen ›')}</Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  <Text style={isUser ? styles.timestampUser : styles.timestampBot}>
                    {msg.timestamp === 'Ready' ? tl('Ready') : msg.timestamp}
                  </Text>
                </View>

                {/* CONTEXTUAL FOLLOW-UP CHIPS */}
                {!isUser && msg.suggestedReplies && msg.suggestedReplies.length > 0 && (
                  <View style={styles.suggestionsRow}>
                    {msg.suggestedReplies.map((reply) => (
                      <TouchableOpacity
                        key={reply}
                        style={styles.suggestionPill}
                        onPress={() => handleSendCommand(reply)}
                      >
                        <Text style={styles.suggestionPillText}>{tl(reply)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            );
          })}

          {busy && (
            <View style={styles.typingIndicator}>
              <ActivityIndicator size="small" color="#F5A623" />
              <Text style={styles.typingText}>{tl('Executing operation...')}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* BOTTOM COMMAND INPUT COMPOSER */}
      <View style={styles.composerBar}>
        <View style={styles.composerInner}>
          <TextInput
            style={styles.composerInput}
            placeholder={t('chatbot.placeholder')}
            placeholderTextColor="#64748B"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSendCommand()}
            returnKeyType="send"
            testID="chatbot-command-input"
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!inputText.trim() || busy) && styles.sendBtnDisabled,
            ]}
            onPress={() => handleSendCommand()}
            disabled={!inputText.trim() || busy}
            accessibilityLabel={tl('Send command')}
            testID="chatbot-send-btn"
          >
            <Text style={styles.sendBtnText}>{t('chatbot.send')} ➤</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  frozenHeader: {
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    paddingTop: 12,
    paddingBottom: 10,
    zIndex: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  frozenHeaderInner: {
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  botAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5A623',
    alignItems: 'center',
    justifyContent: 'center',
  },
  botAvatarText: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  dbStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  dbPillLive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10B981',
  },
  dbPillLocal: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: '#F59E0B',
  },
  dbPillChecking: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  dbStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  clearBtn: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  quickChipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickChip: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickChipPrefill: {
    backgroundColor: 'rgba(245, 166, 35, 0.14)',
    borderColor: '#F5A623',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  chatScroll: {
    flex: 1,
  },
  chatScrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  chatMaxWidth: {
    maxWidth: 880,
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  },
  msgRow: {
    width: '100%',
  },
  msgRowUser: {
    alignItems: 'flex-end',
  },
  msgRowBot: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '90%',
    borderRadius: 16,
    padding: 14,
  },
  bubbleUser: {
    backgroundColor: '#F5A623',
    borderBottomRightRadius: 4,
  },
  bubbleBot: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  bubbleSuccessBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  bubbleWarningBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  bubbleErrorBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  bubbleTextUser: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  bubbleTextBot: {
    color: '#1E293B',
    fontSize: 14,
    lineHeight: 21,
  },
  timestampUser: {
    fontSize: 10,
    color: '#475569',
    marginTop: 6,
    textAlign: 'right',
    fontWeight: '600',
  },
  timestampBot: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 8,
    fontWeight: '600',
  },
  cardsContainer: {
    marginTop: 12,
    gap: 8,
  },
  resultCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardIcon: {
    fontSize: 20,
    marginTop: 2,
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  cardMeta: {
    fontSize: 11,
    color: '#0F766E',
    fontWeight: '600',
    marginTop: 3,
  },
  cardBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeGreen: { backgroundColor: '#10B981' },
  badgeAmber: { backgroundColor: '#F59E0B' },
  badgeRed: { backgroundColor: '#EF4444' },
  badgeBlue: { backgroundColor: '#2563EB' },
  badgeSlate: { backgroundColor: '#64748B' },
  cardBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  cardActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  cardPrimaryBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  cardPrimaryBtnText: {
    color: '#F5A623',
    fontSize: 11,
    fontWeight: '700',
  },
  cardMapBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  cardMapBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cardRouteBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  cardRouteBtnText: {
    color: '#1E293B',
    fontSize: 11,
    fontWeight: '700',
  },
  suggestionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  suggestionPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  suggestionPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0F172A',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
  },
  typingText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  composerBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  composerInner: {
    maxWidth: 880,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  composerInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
  },
  sendBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
  sendBtnText: {
    color: '#F5A623',
    fontSize: 13,
    fontWeight: '800',
  },
});
