/**
 * Deterministic On-Device App Agent
 *
 * Wraps the core CRUD command engine with:
 * 1. Multi-turn slot filling (guided booking, request, and service creation)
 * 2. Confirmation gates for destructive actions (cancel/delete)
 * 3. Full app action coverage (Profile, Smart Reminders/.ics, Analytics, Admin, Navigation)
 * 4. Multilingual keyword normalization & localized replies (English + 18 Indian languages)
 */

import {
  processChatbotCommand,
  type ChatCommandResponse,
  type ChatResultCard,
} from './chatbot-engine.ts';
import { t, type LanguageCode } from './i18n.ts';
import {
  getSelectedDate,
  invalidateAndRefetchDate,
} from './canonical-store.ts';
import {
  addCertification,
  addPortfolioItem,
  addProfileService,
  createDefaultUserProfile,
  getCachedUserProfile,
  getPublicProfileUrl,
  setCachedUserProfile,
  type UserProfileData,
} from './user-profile.ts';

export type SlotFlowIntent =
  | 'booking.create'
  | 'request.create'
  | 'profile.add_service';

export interface PendingSlotFlow {
  intent: SlotFlowIntent;
  step: number;
  slots: Record<string, string>;
}

export interface PendingConfirmation {
  commandToRun: string;
  summary: string;
}

export interface AgentSession {
  language: LanguageCode;
  pendingSlotFlow: PendingSlotFlow | null;
  pendingConfirmation: PendingConfirmation | null;
  lastIntent: string | null;
}

export interface AgentTurnResult extends ChatCommandResponse {
  session: AgentSession;
  navigateTo?: string;
}

export function createAgentSession(
  language: LanguageCode = 'en'
): AgentSession {
  return {
    language,
    pendingSlotFlow: null,
    pendingConfirmation: null,
    lastIntent: null,
  };
}

function getOrInitProfile(): UserProfileData {
  const cached = getCachedUserProfile();
  if (cached) return cached;
  const created = createDefaultUserProfile();
  setCachedUserProfile(created);
  return created;
}

/**
 * Maps common Indian-language & Hinglish phrases to canonical English intents
 * so users can type naturally in their language.
 */
function normalizeMultilingualInput(raw: string): string {
  const text = raw.trim();
  const lower = text.toLowerCase();

  // Affirmative / negative
  if (/^(हाँ|हां|जी|confirm|yes|ok|okay|ಸರಿ|ಹೌದು|అవును|ஆம்|হ্যাঁ|होय|ਜੀ)$/i.test(lower)) {
    return 'confirm';
  }
  if (/^(नहीं|रद्द|cancel|no|stop|बंद|వద్దు|ಬೇಡ|வேண்டாம்|না|नाही|ਨਹੀਂ)$/i.test(lower)) {
    return 'cancel';
  }

  // Help
  if (/(मदद|सहायता|हेल्प|సహాయం|ಸಹಾಯ|உதவி|সাহায্য|मदत)/i.test(lower)) {
    return 'help';
  }

  // Schedule / Calendar
  if (/(कैलेंडर|शेड्यूल|आज का कार्यक्रम|క్యాలెండర్|ಕ್ಯಾಲೆಂಡರ್|நாட்காட்டி|ক্যালেন্ডার|दिनदर्शिका)/i.test(lower)) {
    return 'Show schedule';
  }

  // Profile
  if (/(प्रोफ़ाइल|प्रोफाइल|मेरी जानकारी|ప్రొఫైల్|ಪ್ರೊಫೈಲ್|சுயவிவரம்|প্রোফাইল|प्रोफाइल)/i.test(lower)) {
    return 'show profile';
  }

  // Invoices / Payments
  if (/(बिल|इनवॉइस|भुगतान|బిల్లులు|ಬಿಲ್|பில்|বিল)/i.test(lower)) {
    return 'Show invoices';
  }

  // Requests
  if (/(अनुरोध|रिक्वेस्ट|విజ్ఞప్తులు|ವಿನಂತಿ|கோரிக்கை|অনুরোধ)/i.test(lower)) {
    return 'Show requests';
  }

  return text;
}

function isDestructiveCommand(normalized: string): boolean {
  const lower = normalized.toLowerCase();
  return (
    (/\b(cancel|delete|remove)\b/.test(lower) &&
      /\b(booking|event|invoice|request)\b/.test(lower)) ||
    /^delete\s+/.test(lower)
  );
}

const NAVIGATION_ROUTES: Array<{ pattern: RegExp; route: string; label: string; icon: string }> = [
  { pattern: /^open\s+(my\s+)?calendar\b/i, route: '/calendar', label: 'Calendar', icon: '📅' },
  { pattern: /^open\s+map\b/i, route: '/calendar?mode=map', label: 'Map View', icon: '🗺️' },
  { pattern: /^open\s+(my\s+)?profile\b/i, route: '/profile', label: 'Profile', icon: '👤' },
  { pattern: /^open\s+dashboard\b/i, route: '/dashboard', label: 'Dashboard', icon: '📊' },
  { pattern: /^open\s+requests?\b/i, route: '/requests', label: 'Noticeboard / Requests', icon: '📋' },
  { pattern: /^open\s+(providers?|discover)\b/i, route: '/providers', label: 'Discover Providers', icon: '⭐' },
  { pattern: /^open\s+bookings?\b/i, route: '/bookings', label: 'Bookings', icon: '🗓️' },
  { pattern: /^open\s+payments?\b/i, route: '/payments', label: 'Payments', icon: '💰' },
  { pattern: /^open\s+messages?\b/i, route: '/messages', label: 'Messages', icon: '💬' },
  { pattern: /^open\s+notifications?\b/i, route: '/notifications', label: 'Notifications', icon: '🔔' },
  { pattern: /^open\s+(reminder\s+)?(prefs|preferences|settings)\b/i, route: '/notification-preferences', label: 'Notification Preferences', icon: '⚙️' },
  { pattern: /^open\s+analytics\b/i, route: '/analytics', label: 'Analytics', icon: '📈' },
  { pattern: /^open\s+referrals?\b/i, route: '/referrals', label: 'Referrals', icon: '🎁' },
  { pattern: /^open\s+(admin\s+)?billing\b/i, route: '/admin/billing', label: 'Admin Billing', icon: '💳' },
  { pattern: /^open\s+(admin\s+)?activity\b/i, route: '/admin/activity', label: 'Activity Log', icon: '📜' },
];

export async function runAgentTurn(
  rawInput: string,
  prevSession: AgentSession
): Promise<AgentTurnResult> {
  const session: AgentSession = { ...prevSession };
  const lang = session.language;
  const normalized = normalizeMultilingualInput(rawInput);
  const lower = normalized.toLowerCase();

  // 1. Handle pending confirmation gate
  if (session.pendingConfirmation) {
    if (lower === 'confirm' || lower === 'yes') {
      const cmd = session.pendingConfirmation.commandToRun;
      session.pendingConfirmation = null;
      const res = await processChatbotCommand(cmd);
      session.lastIntent = res.intent;
      return { ...res, session };
    }
    if (lower === 'cancel' || lower === 'no') {
      session.pendingConfirmation = null;
      return {
        replyText: `${t('common.cancel', lang)} — ${t('chatbot.cancelledAction', lang)}`,
        intent: 'agent.confirmation_cancelled',
        status: 'info',
        syncSource: 'local',
        suggestedReplies: ['Show schedule', 'Show profile', 'Help'],
        session,
      };
    }
  }

  // 2. Handle active multi-turn slot flow
  if (session.pendingSlotFlow) {
    if (lower === 'cancel') {
      session.pendingSlotFlow = null;
      return {
        replyText: `${t('common.cancel', lang)} — guided workflow cancelled.`,
        intent: 'agent.flow_cancelled',
        status: 'info',
        syncSource: 'local',
        suggestedReplies: ['Show schedule', 'Book an event', 'Show profile'],
        session,
      };
    }

    const flow = {
      ...session.pendingSlotFlow,
      slots: { ...session.pendingSlotFlow.slots },
    };

    if (flow.intent === 'booking.create') {
      if (flow.step === 1) {
        flow.slots.titleAndClient = normalized;
        flow.step = 2;
        session.pendingSlotFlow = flow;
        return {
          replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 2/3: What **date and time**? (e.g. \`2026-12-20 14:00-18:00\`)`,
          intent: 'agent.slot_fill',
          status: 'info',
          syncSource: 'local',
          suggestedReplies: ['2026-12-20 14:00-18:00', '2026-12-22 10:00-13:00', 'Cancel'],
          session,
        };
      }
      if (flow.step === 2) {
        flow.slots.dateTime = normalized;
        flow.step = 3;
        session.pendingSlotFlow = flow;
        return {
          replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 3/3: What is the **amount in INR**? (e.g. \`95000\`)`,
          intent: 'agent.slot_fill',
          status: 'info',
          syncSource: 'local',
          suggestedReplies: ['75000', '95000', '150000', 'Cancel'],
          session,
        };
      }
      if (flow.step === 3) {
        const amount = normalized.replace(/[^0-9]/g, '') || '50000';
        const fullCmd = `Book ${flow.slots.titleAndClient} on ${flow.slots.dateTime} for ${amount}`;
        session.pendingSlotFlow = null;
        const res = await processChatbotCommand(fullCmd);
        session.lastIntent = res.intent;
        return { ...res, session };
      }
    }

    if (flow.intent === 'request.create') {
      if (flow.step === 1) {
        flow.slots.titleAndClient = normalized;
        flow.step = 2;
        session.pendingSlotFlow = flow;
        return {
          replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 2/2: Provide **date, time, and budget** (e.g. \`2026-12-21 15:00-19:00 budget 60000\`).`,
          intent: 'agent.slot_fill',
          status: 'info',
          syncSource: 'local',
          suggestedReplies: ['2026-12-21 15:00-19:00 budget 60000', 'Cancel'],
          session,
        };
      }
      if (flow.step === 2) {
        const fullCmd = `Create request ${flow.slots.titleAndClient} on ${normalized}`;
        session.pendingSlotFlow = null;
        const res = await processChatbotCommand(fullCmd);
        session.lastIntent = res.intent;
        return { ...res, session };
      }
    }

    if (flow.intent === 'profile.add_service') {
      if (flow.step === 1) {
        flow.slots.title = normalized;
        flow.step = 2;
        session.pendingSlotFlow = flow;
        return {
          replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 2/2: What is the **price range**? (e.g. \`₹25,000 - ₹50,000\`)`,
          intent: 'agent.slot_fill',
          status: 'info',
          syncSource: 'local',
          suggestedReplies: ['₹25,000 - ₹50,000', '₹50,000 - ₹1,00,000', 'Cancel'],
          session,
        };
      }
      if (flow.step === 2) {
        const current = getOrInitProfile();
        const updated = addProfileService(current, {
          title: flow.slots.title,
          priceRange: normalized,
          description: 'Added via Keystone App Agent',
        });
        setCachedUserProfile(updated);
        session.pendingSlotFlow = null;
        session.lastIntent = 'profile.add_service';
        return {
          replyText: `✅ Added service **${flow.slots.title}** (${normalized}) to your profile.`,
          intent: 'profile.add_service',
          status: 'success',
          syncSource: 'local',
          cards: [
            {
              id: updated.services[updated.services.length - 1].id,
              icon: '🛠️',
              title: flow.slots.title,
              subtitle: normalized,
              badge: 'Profile Service',
              badgeTone: 'green',
              actionLabel: 'Open Profile',
              route: '/profile',
            },
          ],
          suggestedReplies: ['Show profile', 'Preview profile', 'Show schedule'],
          session,
        };
      }
    }
  }

  // 3. Direct Navigation Commands
  for (const nav of NAVIGATION_ROUTES) {
    if (nav.pattern.test(normalized)) {
      session.lastIntent = 'agent.navigate';
      return {
        replyText: `${nav.icon} Opening **${nav.label}**...`,
        intent: 'agent.navigate',
        status: 'success',
        syncSource: 'local',
        navigateTo: nav.route,
        cards: [
          {
            id: `nav-${nav.route}`,
            icon: nav.icon,
            title: nav.label,
            subtitle: `Route: ${nav.route}`,
            badge: 'Navigate',
            badgeTone: 'blue',
            actionLabel: `Open ${nav.label}`,
            route: nav.route,
          },
        ],
        session,
      };
    }
  }

  // 4. Profile Agent Actions
  if (/^(show|view|my)\s+profile\b|^profile$/i.test(lower)) {
    const p = getOrInitProfile();
    session.lastIntent = 'profile.read';
    return {
      replyText: `👤 **${p.fullName || p.username}** (@${p.username})\n• ${t('common.available', lang)}: ${p.isAvailable ? t('common.available', lang) : t('common.unavailable', lang)}\n• ${t('profile.professionTitle', lang)}: ${p.professionTitle || t('common.notProvided', lang)}\n• ${t('profile.location', lang)}: ${[p.city, p.state].filter(Boolean).join(', ') || t('common.notProvided', lang)}\n• ${t('profile.portfolio', lang)}: ${p.portfolioItems.length} | ${t('profile.certifications', lang)}: ${p.certifications.length} | ${t('profile.services', lang)}: ${p.services.length}`,
      intent: 'profile.read',
      status: 'info',
      syncSource: 'local',
      cards: [
        {
          id: 'profile-summary',
          icon: '👤',
          title: `${p.fullName || p.username} (@${p.username})`,
          subtitle: `${p.professionTitle} · ${p.city || 'Bengaluru'}`,
          badge: p.isAvailable ? t('common.available', lang) : t('common.unavailable', lang),
          badgeTone: p.isAvailable ? 'green' : 'amber',
          meta: getPublicProfileUrl(p.username),
          actionLabel: t('nav.profile', lang),
          route: '/profile',
        },
      ],
      suggestedReplies: [
        'Set availability off',
        'Add profile service',
        'Open profile',
      ],
      session,
    };
  }

  const availMatch = lower.match(/^(?:set|mark)\s+availab(?:le|ility)\s+(on|off|true|false)\b/);
  if (availMatch) {
    const isAvailable = availMatch[1] === 'on' || availMatch[1] === 'true';
    const current = getOrInitProfile();
    setCachedUserProfile({ ...current, isAvailable });
    session.lastIntent = 'profile.availability';
    return {
      replyText: `✅ Profile availability updated to **${isAvailable ? 'Available' : 'Unavailable'}**.`,
      intent: 'profile.availability',
      status: 'success',
      syncSource: 'local',
      suggestedReplies: ['Show profile', 'Open profile'],
      session,
    };
  }

  const cityMatch = normalized.match(/^update\s+profile\s+city\s+(.+)$/i);
  if (cityMatch) {
    const city = cityMatch[1].trim();
    const current = getOrInitProfile();
    setCachedUserProfile({ ...current, city });
    session.lastIntent = 'profile.update';
    return {
      replyText: `✅ Updated profile city to **${city}**.`,
      intent: 'profile.update',
      status: 'success',
      syncSource: 'local',
      suggestedReplies: ['Show profile', 'Open profile'],
      session,
    };
  }

  const portMatch = normalized.match(/^add\s+portfolio\s+(.+)$/i);
  if (portMatch) {
    const title = portMatch[1].trim();
    const current = getOrInitProfile();
    setCachedUserProfile(
      addPortfolioItem(current, { title, imageUrl: '', description: '' })
    );
    session.lastIntent = 'profile.add_portfolio';
    return {
      replyText: `✅ Added portfolio item **${title}**.`,
      intent: 'profile.add_portfolio',
      status: 'success',
      syncSource: 'local',
      suggestedReplies: ['Show profile', 'Open profile'],
      session,
    };
  }

  const certMatch = normalized.match(/^add\s+cert(?:ification)?\s+(.+)$/i);
  if (certMatch) {
    const name = certMatch[1].trim();
    const current = getOrInitProfile();
    setCachedUserProfile(
      addCertification(current, { name, issuer: 'Verified', year: '2026' })
    );
    session.lastIntent = 'profile.add_certification';
    return {
      replyText: `✅ Added certification **${name}**.`,
      intent: 'profile.add_certification',
      status: 'success',
      syncSource: 'local',
      suggestedReplies: ['Show profile', 'Open profile'],
      session,
    };
  }

  if (/^add\s+profile\s+service$/i.test(lower)) {
    session.pendingSlotFlow = {
      intent: 'profile.add_service',
      step: 1,
      slots: {},
    };
    return {
      replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 1/2: What is the **service title**? (e.g. \`Wedding Photography\`)`,
      intent: 'agent.slot_fill',
      status: 'info',
      syncSource: 'local',
      suggestedReplies: ['Wedding Photography', 'Stage Lighting Package', 'Cancel'],
      session,
    };
  }

  // 5. Smart Reminders & Calendar Sync Agent Actions
  if (/^(?:i'?m\s+on\s+my\s+way|on\s+my\s+way)\b/i.test(lower)) {
    session.lastIntent = 'reminder.on_my_way';
    return {
      replyText: `🚗 ${t('chatbot.onMyWay', lang)}`,
      intent: 'reminder.on_my_way',
      status: 'success',
      syncSource: 'local',
      suggestedReplies: ['Show schedule', 'Open calendar'],
      session,
    };
  }

  const lateMatch = lower.match(/running\s+late(?:\s+(\d+))?/i);
  if (lateMatch) {
    const mins = lateMatch[1] || '10';
    session.lastIntent = 'reminder.running_late';
    return {
      replyText: `⏱️ ${t('chatbot.runningLate', lang, { mins })}`,
      intent: 'reminder.running_late',
      status: 'warning',
      syncSource: 'local',
      suggestedReplies: ['Show schedule', 'I\'m on my way'],
      session,
    };
  }

  if (/(export|download|get)\s+(calendar\s+)?(\.ics|ics|feed)/i.test(lower)) {
    session.lastIntent = 'calendar.ics_export';
    return {
      replyText: `📅 ${t('chatbot.icsReady', lang)}`,
      intent: 'calendar.ics_export',
      status: 'info',
      syncSource: 'local',
      cards: [
        {
          id: 'ics-card',
          icon: '📅',
          title: 'Calendar Sync & .ics Feed',
          subtitle: 'Export appointments or copy your private webcal feed',
          badge: 'Calendar Sync',
          badgeTone: 'blue',
          actionLabel: 'Open Calendar',
          route: '/calendar',
        },
      ],
      suggestedReplies: ['Open calendar', 'Open notification preferences'],
      session,
    };
  }

  // 6. Analytics & Admin Shortcuts
  if (/^(show\s+)?analytics\b/i.test(lower)) {
    session.lastIntent = 'analytics.read';
    return {
      replyText: `📈 ${t('chatbot.analyticsSummary', lang)}`,
      intent: 'analytics.read',
      status: 'info',
      syncSource: 'local',
      cards: [
        {
          id: 'analytics-card',
          icon: '📈',
          title: 'Keystone Analytics',
          subtitle: 'Revenue, booking velocity, and response time metrics',
          badge: 'Live',
          badgeTone: 'green',
          actionLabel: 'Open Analytics',
          route: '/analytics',
        },
      ],
      suggestedReplies: ['Show invoices', 'Show schedule'],
      session,
    };
  }

  // 7. Start multi-turn slot filling when user gives incomplete booking/request command
  if (/^book(\s+an?\s+event)?$/i.test(lower) || /^create\s+booking$/i.test(lower)) {
    session.pendingSlotFlow = {
      intent: 'booking.create',
      step: 1,
      slots: {},
    };
    return {
      replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 1/3: What **service and client** is this booking for? (e.g. \`AV setup for Harbor Legal\`)`,
      intent: 'agent.slot_fill',
      status: 'info',
      syncSource: 'local',
      suggestedReplies: ['AV setup for Harbor Legal', 'Stage Lighting for Orion Labs', 'Cancel'],
      session,
    };
  }

  if (/^create\s+request$/i.test(lower) || /^new\s+request$/i.test(lower)) {
    session.pendingSlotFlow = {
      intent: 'request.create',
      step: 1,
      slots: {},
    };
    return {
      replyText: `${t('chatbot.needMoreInfo', lang)}\nStep 1/2: What **service and client** is the request for? (e.g. \`Sound & Lighting for Orion Labs\`)`,
      intent: 'agent.slot_fill',
      status: 'info',
      syncSource: 'local',
      suggestedReplies: ['Sound & Lighting for Orion Labs', 'Cancel'],
      session,
    };
  }

  // 8. Confirmation gate for destructive commands
  if (isDestructiveCommand(normalized)) {
    session.pendingConfirmation = {
      commandToRun: normalized,
      summary: normalized,
    };
    return {
      replyText: `⚠️ ${t('chatbot.confirmPrompt', lang)}\n\`${normalized}\``,
      intent: 'agent.confirmation_required',
      status: 'warning',
      syncSource: 'local',
      suggestedReplies: ['Confirm', 'Cancel'],
      session,
    };
  }

  // 9. Delegate to core CRUD chatbot engine & invalidate affected date cache on mutations
  const res = await processChatbotCommand(normalized);
  if (
    res.status === 'success' &&
    /^(booking|request|availability|conflicts)\./.test(res.intent)
  ) {
    await invalidateAndRefetchDate(getSelectedDate());
  }
  session.lastIntent = res.intent;
  return { ...res, session };
}
