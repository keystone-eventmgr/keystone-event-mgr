/**
 * All-in-One Natural Language Chatbot Command Engine
 *
 * Allows users (including low-literacy and non-technical users) to perform every
 * app operation and CRUD workflow by typing natural commands or tapping quick chips
 * instead of navigating calendars, forms, and lists manually.
 *
 * All mutations persist via dbCrud (Supabase PostgreSQL + synchronized local fallback).
 */
import { dbCrud } from './supabase-crud.ts';
import { getSystemToday } from './calendar-views.ts';
import { EVENT_SERVICE_CATEGORIES, ALL_EVENT_SERVICES } from './services.ts';
import { formatINR, getLedgerKPIs } from './payments-ledger.ts';
import { generateMapsNavigationUrl, generatePhoneCallUrl } from './calendar-map.ts';
import { INITIAL_ADMIN_STATS, type AdminRole } from './admin.ts';
import REFERRAL_LIB from './referral.ts';
import { calculateQuoteFinancials } from './provider-quote.ts';
import { calculateQuoteDepositBreakdown } from './quote-comparison.ts';

export interface ChatResultCard {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  badge?: string;
  badgeTone?: 'green' | 'amber' | 'blue' | 'red' | 'slate';
  meta?: string;
  actionLabel?: string;
  actionCommand?: string;
  route?: string;
  externalUrl?: string;
}

export interface ChatCommandResponse {
  replyText: string;
  intent: string;
  status: 'success' | 'info' | 'warning' | 'error';
  cards?: ChatResultCard[];
  suggestedReplies?: string[];
  syncSource: 'supabase' | 'local';
  activeUserEmail?: string;
  dashboardMode?: 'provide' | 'request';
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

/**
 * Extracts ISO YYYY-MM-DD date from natural input ("2026-12-04", "Dec 4", "18 Nov", "today", "tomorrow").
 */
export function parseDateFromText(input: string): string | null {
  const isoMatch = input.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const lower = input.toLowerCase();
  const sysToday = getSystemToday();
  const fmtIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (/\btoday\b/.test(lower)) return fmtIso(sysToday);
  if (/\btomorrow\b/.test(lower)) {
    const tom = new Date(sysToday.getFullYear(), sysToday.getMonth(), sysToday.getDate() + 1);
    return fmtIso(tom);
  }

  const mDay = lower.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?\b/);
  if (mDay) {
    const mm = MONTH_MAP[mDay[1]];
    const dd = mDay[2].padStart(2, '0');
    const yyyy = mDay[3] || '2026';
    return `${yyyy}-${mm}-${dd}`;
  }

  const dayM = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s*(20\d{2}))?\b/);
  if (dayM) {
    const mm = MONTH_MAP[dayM[2]];
    const dd = dayM[1].padStart(2, '0');
    const yyyy = dayM[3] || '2026';
    return `${yyyy}-${mm}-${dd}`;
  }

  return null;
}

function to24h(hourStr: string, minStr?: string, meridiem?: string): string {
  let h = parseInt(hourStr, 10);
  const m = (minStr || '00').padStart(2, '0');
  if (meridiem) {
    const mer = meridiem.toLowerCase();
    if (mer === 'pm' && h < 12) h += 12;
    if (mer === 'am' && h === 12) h = 0;
  }
  return `${h.toString().padStart(2, '0')}:${m}`;
}

/**
 * Extracts startTime and endTime ("13:00-17:00", "13:00 to 17:00", "2pm-5pm", "9am to 12pm").
 */
export function parseTimeRangeFromText(input: string): { startTime: string; endTime: string } | null {
  const rangeMatch = input.match(
    /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i
  );
  if (rangeMatch) {
    return {
      startTime: to24h(rangeMatch[1], rangeMatch[2], rangeMatch[3]),
      endTime: to24h(rangeMatch[4], rangeMatch[5], rangeMatch[6]),
    };
  }
  const singleMatch = input.match(/\b(\d{1,2})(?::(\d{2}))\b/);
  if (singleMatch) {
    const h = parseInt(singleMatch[1], 10);
    const startTime = `${h.toString().padStart(2, '0')}:${singleMatch[2]}`;
    const endHour = Math.min(23, h + 2);
    const endTime = `${endHour.toString().padStart(2, '0')}:${singleMatch[2]}`;
    return { startTime, endTime };
  }
  return null;
}

/**
 * Extracts numeric INR / USD amounts ("₹152,000", "for 45000", "budget 800").
 */
export function parseAmountFromText(input: string): number | null {
  const explicitMatch = input.match(/(?:₹|\$|rs\.?|amount|budget|price|quote|quoted|cost|total|pay|paid|for)\s*([\d,]+(?:\.\d+)?)/i);
  if (explicitMatch) {
    const val = parseFloat(explicitMatch[1].replace(/,/g, ''));
    if (!isNaN(val) && val > 0) return val;
  }
  return null;
}

function matchCatalogService(text: string) {
  const lower = text.toLowerCase();
  return (
    ALL_EVENT_SERVICES.find(s => lower.includes(s.name.toLowerCase())) ||
    ALL_EVENT_SERVICES.find(s => s.name.toLowerCase().split(/\s+/).some(w => w.length > 3 && lower.includes(w)))
  );
}

function extractPartyOrClient(text: string, fallback = 'Client Event'): string {
  const forMatch = text.match(/\b(?:for|with|to|client)\s+([A-Za-z0-9 &.'-]+?)(?=\s+(?:on|at|from|amount|budget|due|date|event|for|\d{4}-\d{2}-\d{2}|₹|\$|:)|$)/i);
  if (forMatch && forMatch[1].trim().length > 1) {
    return forMatch[1].trim();
  }
  return fallback;
}

function formatDateDisplay(d: Date | string): string {
  if (typeof d === 'string') return d.split('T')[0];
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const HELP_SUGGESTIONS = [
  'Show schedule',
  'Show requests',
  'Show overdue invoices',
  'Show conflicts',
  'Show messages',
  'Show map locations',
  'Check DB status',
];

export async function processChatbotCommand(rawInput: string): Promise<ChatCommandResponse> {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const currentUser = dbCrud.getActiveWorkspaceUser();
  const userId = currentUser.id;

  const finalize = async (
    resp: Omit<ChatCommandResponse, 'syncSource'>,
    logSummary?: string
  ): Promise<ChatCommandResponse> => {
    await dbCrud.appendChatHistory(userId, 'user', input, resp.intent);
    await dbCrud.appendChatHistory(userId, 'assistant', resp.replyText, resp.intent, logSummary);
    return {
      ...resp,
      syncSource: dbCrud.getSyncState().source,
    };
  };

  if (!input) {
    return finalize({
      replyText: 'Please type what you would like to do — for example: "Show schedule", "Book AV setup for Harbor Legal on Dec 4 13:00-17:00 for 152000", or tap a button below.',
      intent: 'prompt.empty',
      status: 'info',
      suggestedReplies: HELP_SUGGESTIONS,
    });
  }

  // ---------------------------------------------------------------------------
  // 1. HELP & CAPABILITIES OVERVIEW
  // ---------------------------------------------------------------------------
  if (/^(help|menu|commands|what can you do|hi|hello|start)\b/i.test(lower)) {
    return finalize({
      replyText:
        `Hello ${currentUser.name}! I can perform **every action in Event Manager** right here via chat (connected to Supabase):\n\n` +
        `• **📅 Calendar & Bookings:** "Show schedule", "Book [event] for [client] on [date] [time] for [amount]", "Reschedule booking [id] to [date] [time]", "Confirm/Complete/Cancel booking [id]"\n` +
        `• **🟢 Availability:** "Show availability", "Add availability [date] [time]", "Remove availability [date] [time]"\n` +
        `• **📋 Requests & Catalog:** "Show requests", "Create request [service] for [client] on [date] budget [amount]", "Accept/Reject/Delete request [id]", "List services"\n` +
        `• **💼 Quotes & Conflicts:** "Send quote [amount] for [client]", "Compare quotes", "Show conflicts", "Resolve conflict [id] move internal"\n` +
        `• **💰 Invoices & Payments:** "Show invoices", "Create invoice for [client] amount [₹] event [name] due [date]", "Mark invoice [#id] paid", "Send reminder [#id]", "Delete invoice [#id]"\n` +
        `• **💬 Messages & Alerts:** "Show messages", "Message [contact]: [text]", "Show notifications", "Mark all notifications read"\n` +
        `• **🗺️ Map & Providers:** "Show map", "Add venue [name] in [city] for [client] on [date]", "Find AV providers", "Save provider [name]"\n` +
        `• **👥 Team, Referrals & DB:** "Show team", "Invite team [email] as [role]", "My referrals", "Switch to admin", "DB status"`,
      intent: 'system.help',
      status: 'info',
      suggestedReplies: HELP_SUGGESTIONS,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. SUPABASE HEALTH / DB STATUS
  // ---------------------------------------------------------------------------
  if (/\b(db status|database status|supabase|check db|sync status|sql setup)\b/i.test(lower)) {
    const health = await dbCrud.checkHealth();
    return finalize({
      replyText:
        `**Supabase Integration Status**\n` +
        `• Project: ${health.projectUrl}\n` +
        `• Configured: ${health.configured ? 'Yes' : 'No'}\n` +
        `• Network Reachable: ${health.connected ? 'Yes' : 'No (Offline/Local Sync)'}\n` +
        `• Tables Ready: ${health.tablesReady ? 'Yes (Live PostgreSQL CRUD Active)' : 'Pending SQL Migration'}\n` +
        `• Details: ${health.message}`,
      intent: 'system.db_status',
      status: health.tablesReady ? 'success' : 'warning',
      suggestedReplies: ['Show schedule', 'Show invoices', 'Show requests'],
    });
  }

  // ---------------------------------------------------------------------------
  // 3. ACCOUNT & MODE SWITCHING
  // ---------------------------------------------------------------------------
  if (/\bswitch\s+(?:to\s+)?(admin|soundmaster|partner|alex|provide|request)\b/i.test(lower)) {
    const match = lower.match(/\bswitch\s+(?:to\s+)?(admin|soundmaster|partner|alex|provide|request)\b/i);
    const target = match?.[1];
    if (target === 'provide' || target === 'request') {
      return finalize({
        replyText: `Switched workspace view preference to **${target.toUpperCase()} mode**.`,
        intent: 'account.mode_switch',
        status: 'success',
        dashboardMode: target,
        cards: [
          {
            id: 'mode-card',
            icon: target === 'provide' ? '🛠️' : '📝',
            title: `Workspace Mode: ${target === 'provide' ? 'Provider' : 'Requester'}`,
            subtitle: 'Tap below to view your Partner Dashboard.',
            route: '/(auth)/dashboard',
          },
        ],
        suggestedReplies: ['Show schedule', 'Show requests', 'Open dashboard'],
      });
    }

    const workspaceUsers = dbCrud.getWorkspaceUsers();
    const userMatch =
      target === 'admin'
        ? workspaceUsers[2]
        : target === 'soundmaster'
        ? workspaceUsers[1]
        : workspaceUsers[0];
    dbCrud.setActiveWorkspaceUser(userMatch);
    return finalize({
      replyText: `Switched active account to **${userMatch.name}** (${userMatch.email} · ${userMatch.tier.toUpperCase()} tier · Role: ${userMatch.role}).`,
      intent: 'account.switch',
      status: 'success',
      activeUserEmail: userMatch.email,
      suggestedReplies: ['Show schedule', 'My tier', 'Admin overview'],
    });
  }

  // ---------------------------------------------------------------------------
  // 4. AVAILABILITY SLOTS CRUD
  // ---------------------------------------------------------------------------
  if (/\b(add|create|set)\s+(?:free\s+)?(availability|slot)\b/i.test(lower) || /\bfree on\b/i.test(lower)) {
    const dateIso = parseDateFromText(input) || '2026-11-28';
    const time = parseTimeRangeFromText(input) || { startTime: '09:00', endTime: '17:00' };
    const slot = await dbCrud.createAvailabilitySlot(userId, {
      date: new Date(`${dateIso}T00:00:00`),
      startTime: time.startTime,
      endTime: time.endTime,
    });
    return finalize({
      replyText: `Added availability slot on **${dateIso}** from **${slot.startTime} to ${slot.endTime}** (ID: \`${slot.id}\`).`,
      intent: 'availability.create',
      status: 'success',
      cards: [
        {
          id: slot.id,
          icon: '🟢',
          title: `Open Availability · ${dateIso}`,
          subtitle: `${slot.startTime} – ${slot.endTime}`,
          badge: 'Available',
          badgeTone: 'blue',
          actionLabel: 'Remove Slot',
          actionCommand: `remove availability ${slot.id}`,
          route: '/(auth)/calendar',
        },
      ],
      suggestedReplies: ['Show availability', `Book event on ${dateIso} ${time.startTime}-${time.endTime}`, 'Show schedule'],
    }, `Added availability ${dateIso} ${slot.startTime}-${slot.endTime}`);
  }

  if (/\b(remove|delete|clear)\s+(?:free\s+)?(availability|slot)\b/i.test(lower)) {
    const idMatch = input.match(/\b(slot[-_][a-zA-Z0-9_-]+)\b/i);
    const dateIso = parseDateFromText(input);
    const time = parseTimeRangeFromText(input);
    const removed = idMatch
      ? await dbCrud.deleteAvailabilitySlot(userId, idMatch[1])
      : dateIso
      ? await dbCrud.deleteAvailabilitySlot(userId, dateIso, time?.startTime)
      : false;

    return finalize({
      replyText: removed
        ? `Removed availability slot${idMatch ? ` \`${idMatch[1]}\`` : ` on ${dateIso}`}.`
        : 'Could not find a matching availability slot. Try `"Show availability"` first to see slot IDs and dates.',
      intent: 'availability.delete',
      status: removed ? 'success' : 'warning',
      suggestedReplies: ['Show availability', 'Add availability 2026-11-28 09:00-17:00'],
    });
  }

  if (/\b(show|list|my|view)\s+(availability|free slots|slots)\b/i.test(lower)) {
    const slots = await dbCrud.listAvailability(userId);
    const dateFilter = parseDateFromText(input);
    const visible = dateFilter
      ? slots.filter(s => formatDateDisplay(s.date) === dateFilter)
      : slots.slice(0, 8);

    return finalize({
      replyText:
        visible.length > 0
          ? `Found **${visible.length}** open availability slots${dateFilter ? ` on ${dateFilter}` : ''} (showing latest):`
          : 'No open availability slots found for that filter.',
      intent: 'availability.read',
      status: 'info',
      cards: visible.map(s => ({
        id: s.id,
        icon: '🔵',
        title: `${formatDateDisplay(s.date)}`,
        subtitle: `${s.startTime} – ${s.endTime}`,
        badge: 'Free',
        badgeTone: 'blue',
        meta: s.id,
        actionLabel: 'Remove',
        actionCommand: `remove availability ${s.id}`,
      })),
      suggestedReplies: ['Add availability 2026-11-29 10:00-16:00', 'Show schedule'],
    });
  }

  // ---------------------------------------------------------------------------
  // 4B. ADMIN CATEGORIES & SUB-CATEGORIES CRUD (MASTER vs PARTNER)
  // ---------------------------------------------------------------------------
  if (/\b(master|partner)\s+(sub-?categor(?:y|ies)|categor(?:y|ies))\b/i.test(lower)) {
    const scope = /\bmaster\b/i.test(lower) ? 'master' : 'partner';
    const isSub = /\bsub-?categor/i.test(lower);
    const route =
      scope === 'master' ? '/(admin)/master-categories' : '/(admin)/partner-categories';

    if (/\b(add|create|new)\b/i.test(lower)) {
      if (isSub) {
        const cats = await dbCrud.listCategories(scope);
        const targetCat =
          cats.find(c => lower.includes(c.title.toLowerCase()) || lower.includes(c.id.toLowerCase())) ||
          cats[0];
        if (!targetCat) {
          return finalize({
            replyText: `No ${scope} category exists yet. Create a ${scope} category first.`,
            intent: `admin.${scope}_subcategory_create`,
            status: 'warning',
          });
        }
        const nameMatch = input.match(/\bsub-?categor(?:y|ies)\s+([A-Za-z0-9 &.'-]+?)(?=\s+(?:to|in|for|budget|rate|₹|$)|$)/i);
        const name = nameMatch?.[1]?.trim() || `Custom ${scope} service`;
        const budget = parseAmountFromText(input) || 25000;
        const created = await dbCrud.createSubcategory({
          scope,
          categoryId: targetCat.id,
          name,
          defaultBudget: budget,
          description: `Added via Chatbot (${scope} admin)`,
        });
        return finalize({
          replyText: `✅ Created **${scope.toUpperCase()}** sub-category **${created.name}** under **${targetCat.title}** (${formatINR(created.defaultBudget)}).`,
          intent: `admin.${scope}_subcategory_create`,
          status: 'success',
          cards: [
            {
              id: created.id,
              icon: scope === 'master' ? '🗂️' : '🏷️',
              title: `${created.name} · ${formatINR(created.defaultBudget)}`,
              subtitle: `Category: ${targetCat.title} · Scope: ${scope.toUpperCase()}`,
              badge: scope.toUpperCase(),
              badgeTone: scope === 'master' ? 'amber' : 'green',
              route,
            },
          ],
          suggestedReplies: [`Show ${scope} categories`],
        });
      }

      const titleMatch = input.match(/\bcategor(?:y|ies)\s+([A-Za-z0-9 &.'-]+?)(?=\s+(?:desc|description|$)|$)/i);
      const title = titleMatch?.[1]?.trim() || `${scope === 'master' ? 'Global' : 'Custom'} Event Category`;
      const created = await dbCrud.createCategory({
        scope,
        title,
        description: `Created via Chatbot in ${scope} catalog`,
      });
      return finalize({
        replyText: `✅ Created **${scope.toUpperCase()}** category **${created.title}** (ID: \`${created.id}\`).`,
        intent: `admin.${scope}_category_create`,
        status: 'success',
        cards: [
          {
            id: created.id,
            icon: created.icon,
            title: created.title,
            subtitle: created.description || `${scope} category`,
            badge: scope.toUpperCase(),
            badgeTone: scope === 'master' ? 'amber' : 'green',
            actionLabel: 'Delete',
            actionCommand: `delete ${scope} category ${created.id}`,
            route,
          },
        ],
        suggestedReplies: [`Show ${scope} categories`],
      });
    }

    if (/\b(delete|remove)\b/i.test(lower)) {
      const idMatch = input.match(/\b((?:mcat|pcat|msub|psub|srv)[-_][a-zA-Z0-9_-]+)\b/i);
      if (isSub && idMatch) {
        const ok = await dbCrud.deleteSubcategory(idMatch[1], scope);
        return finalize({
          replyText: ok
            ? `🗑️ Deleted ${scope} sub-category **${idMatch[1]}**.`
            : `Sub-category \`${idMatch[1]}\` not found in ${scope} scope.`,
          intent: `admin.${scope}_subcategory_delete`,
          status: ok ? 'success' : 'warning',
        });
      }
      const cats = await dbCrud.listCategories(scope);
      const target = idMatch
        ? cats.find(c => c.id.toLowerCase() === idMatch[1].toLowerCase())
        : cats.find(c => lower.includes(c.title.toLowerCase()));
      const ok = target ? await dbCrud.deleteCategory(target.id, scope) : false;
      return finalize({
        replyText: ok
          ? `🗑️ Deleted **${scope.toUpperCase()}** category **${target?.title}** (${target?.id}).`
          : `Could not find ${scope} category to delete.`,
        intent: `admin.${scope}_category_delete`,
        status: ok ? 'success' : 'warning',
        suggestedReplies: [`Show ${scope} categories`],
      });
    }

    const cats = await dbCrud.listCategories(scope);
    const subs = await dbCrud.listSubcategories(scope);
    return finalize({
      replyText: `${scope === 'master' ? '🛡️ **Master Admin' : '🏢 **Partner Admin'} Catalog**: **${cats.length}** categories & **${subs.length}** sub-categories:`,
      intent: `admin.${scope}_category_read`,
      status: 'info',
      cards: cats.map(c => {
        const count = subs.filter(s => s.categoryId === c.id).length;
        return {
          id: c.id,
          icon: c.icon,
          title: c.title,
          subtitle: `${count} sub-categories · ${c.description}`,
          badge: c.isActive ? 'ACTIVE' : 'INACTIVE',
          badgeTone: c.isActive ? 'green' : 'slate',
          route,
        };
      }),
      suggestedReplies: [`Add ${scope} category VIP Decor`, `Show ${scope === 'master' ? 'partner' : 'master'} categories`],
    });
  }

  // ---------------------------------------------------------------------------
  // 5. SERVICE CATALOG
  // ---------------------------------------------------------------------------
  if (/\b(list|show|view)\s+(?:service\s+)?(catalog|services|categories)\b/i.test(lower)) {
    return finalize({
      replyText: `Brightbook supports **${EVENT_SERVICE_CATEGORIES.length} Categories & ${ALL_EVENT_SERVICES.length} Event Services**:`,
      intent: 'services.list',
      status: 'info',
      cards: EVENT_SERVICE_CATEGORIES.map(cat => ({
        id: cat.key,
        icon: cat.icon,
        title: cat.title,
        subtitle: cat.services.map(s => s.name).join(', '),
        badge: `${cat.services.length} services`,
        badgeTone: 'slate',
        actionLabel: 'Create Request',
        actionCommand: `create request ${cat.services[0].name} for Client on 2026-12-05 budget ${cat.services[0].defaultBudget}`,
      })),
      suggestedReplies: ['Create request Sound & Lighting for Orion Labs on Dec 2 budget 550', 'Show requests'],
    });
  }

  // ---------------------------------------------------------------------------
  // 6. QUOTES & PROPOSALS (CREATE, COMPARE, ACCEPT)
  // ---------------------------------------------------------------------------
  if (/\b(compare|show|list)\s+quotes?\b/i.test(lower)) {
    const quotes = await dbCrud.listQuotes();
    return finalize({
      replyText: `Comparing **${quotes.length}** active vendor quotes (including 18% GST & 50% deposit):`,
      intent: 'quotes.compare',
      status: 'info',
      cards: quotes.map(q => ({
        id: q.id,
        icon: '💼',
        title: `${q.providerName} · ${q.price > 0 ? formatINR(q.totalPrice) : 'Pending'}`,
        subtitle: `${q.proposedDate} (${q.proposedTime}) · ${q.inclusionsText}${q.depositAmount > 0 ? ` · Deposit: ${formatINR(q.depositAmount)}` : ''}`,
        badge: q.status,
        badgeTone: q.status === 'accepted' ? 'green' : q.status === 'pending' ? 'amber' : 'blue',
        actionLabel: q.status === 'available' ? 'Accept Quote' : undefined,
        actionCommand: q.status === 'available' ? `accept quote ${q.id}` : undefined,
        route: '/(auth)/compare-quotes',
      })),
      suggestedReplies: ['Send quote 152000 for Harbor Legal', 'Accept quote q-signal'],
    });
  }

  if (/\baccept\s+quote\b/i.test(lower)) {
    const qMatch = input.match(/\b(q[-_][a-zA-Z0-9_-]+)\b/i);
    const quotes = await dbCrud.listQuotes();
    const target = qMatch
      ? quotes.find(q => q.id.toLowerCase() === qMatch[1].toLowerCase())
      : quotes.find(q => lower.includes(q.providerName.toLowerCase()));

    if (!target) {
      return finalize({
        replyText: 'Quote not found. Type `"Compare quotes"` to see quote IDs.',
        intent: 'quotes.accept',
        status: 'warning',
        suggestedReplies: ['Compare quotes'],
      });
    }
    target.status = 'accepted';
    const booking = await dbCrud.createBooking({
      providerId: userId,
      partnerId: `${target.providerName} (${target.inclusionsText})`,
      date: new Date('2026-12-04T00:00:00'),
      startTime: '13:00',
      endTime: '17:00',
      totalAmount: target.totalPrice,
      status: 'confirmed',
    });
    return finalize({
      replyText: `Accepted quote **${target.id}** from **${target.providerName}**! Booking **${booking.id}** scheduled for Dec 4 (50% deposit requested: ${formatINR(target.depositAmount)}).`,
      intent: 'quotes.accept',
      status: 'success',
      cards: [
        {
          id: booking.id,
          icon: '✅',
          title: `Booked: ${target.providerName}`,
          subtitle: `Total: ${formatINR(target.totalPrice)} · Deposit: ${formatINR(target.depositAmount)}`,
          badge: 'Confirmed',
          badgeTone: 'green',
          route: '/(auth)/calendar',
        },
      ],
      suggestedReplies: ['Show schedule', 'Compare quotes'],
    }, `Accepted quote ${target.id}`);
  }

  if (/\b(send|create|submit|draft)\s+quote\b/i.test(lower)) {
    const amount = parseAmountFromText(input) || 152000;
    const client = extractPartyOrClient(input, 'Harbor Legal');
    const dateIso = parseDateFromText(input) || 'Dec 4';
    const financials = calculateQuoteFinancials(amount);
    const breakdown = calculateQuoteDepositBreakdown(amount);
    const created = await dbCrud.createQuote({
      providerName: currentUser.name || 'Northwind Events',
      clientName: client,
      basePrice: amount,
      proposedDate: dateIso,
      inclusionsText: 'Full service setup + technician',
    });
    await dbCrud.logActivity({
      member: currentUser.name,
      action: `Submitted quote for ${client} (${formatINR(financials.totalPrice)} incl. GST)`,
      category: 'Booking',
    });

    return finalize({
      replyText:
        financials.requiresAdminApproval
          ? `⚠️ Quote for **${client}** created (**${created.id}**), but total **${formatINR(financials.totalPrice)}** exceeds ₹4,00,000 and has been routed for **Admin Approval**.`
          : `✅ Quote **${created.id}** submitted to **${client}**!\n• Base Price: ${formatINR(financials.basePrice)}\n• 18% GST: ${formatINR(financials.gstAmount)}\n• Client Total: **${formatINR(financials.totalPrice)}** (50% Deposit: ${formatINR(breakdown.depositAmount)})`,
      intent: 'quotes.create',
      status: financials.requiresAdminApproval ? 'warning' : 'success',
      cards: [
        {
          id: created.id,
          icon: financials.requiresAdminApproval ? '⚠️' : '📄',
          title: `${client} · ${formatINR(financials.totalPrice)}`,
          subtitle: `Base ${formatINR(financials.basePrice)} + GST ${formatINR(financials.gstAmount)}`,
          badge: financials.requiresAdminApproval ? 'Admin Approval' : 'Sent',
          badgeTone: financials.requiresAdminApproval ? 'amber' : 'green',
          route: '/(auth)/quote-form',
        },
      ],
      suggestedReplies: ['Compare quotes', 'Show schedule'],
    }, `Created quote ${created.id}`);
  }

  // ---------------------------------------------------------------------------
  // 7. CONFLICTS / CLASHES
  // ---------------------------------------------------------------------------
  if (/\bresolve\s+conflict\b/i.test(lower)) {
    const cMatch = input.match(/\b(conf[-_][a-zA-Z0-9_-]+)\b/i);
    const conflicts = await dbCrud.listConflicts();
    const target = cMatch
      ? conflicts.find(c => c.id.toLowerCase() === cMatch[1].toLowerCase())
      : conflicts.find(c => !c.resolved);

    if (!target) {
      return finalize({
        replyText: 'No matching unresolved conflict found. Your schedule is currently clash-free!',
        intent: 'conflicts.resolve',
        status: 'info',
        suggestedReplies: ['Show conflicts', 'Show schedule'],
      });
    }

    const choice = /ask|proposal/i.test(lower)
      ? 'ask_proposal'
      : /keep|both/i.test(lower)
      ? 'keep_both'
      : 'move_internal';

    await dbCrud.resolveConflict(target.id, choice);
    return finalize({
      replyText: `Resolved conflict **${target.id}** (${target.dateString}) using option: **${choice.replace('_', ' ')}**.`,
      intent: 'conflicts.resolve',
      status: 'success',
      suggestedReplies: ['Show conflicts', 'Show schedule'],
    }, `Resolved conflict ${target.id}`);
  }

  if (/\b(show|check|list)\s+(?:all\s+)?(conflicts?|clash(?:es)?)\b/i.test(lower)) {
    const conflicts = await dbCrud.listConflicts();
    const unresolved = conflicts.filter(c => !c.resolved);
    return finalize({
      replyText:
        unresolved.length > 0
          ? `Found **${unresolved.length}** unresolved schedule conflict(s):`
          : '✅ Zero unresolved schedule conflicts!',
      intent: 'conflicts.read',
      status: unresolved.length > 0 ? 'warning' : 'success',
      cards: conflicts.map(c => ({
        id: c.id,
        icon: c.resolved ? '✅' : '⚠️',
        title: `${c.itemA.title} vs ${c.itemB.title}`,
        subtitle: `${c.dateString} · Overlap ${c.overlapStart}–${c.overlapEnd} (${c.overlapMinutes} mins)`,
        badge: c.resolved ? `Resolved (${c.resolutionChoice})` : 'Clash',
        badgeTone: c.resolved ? 'green' : 'amber',
        actionLabel: c.resolved ? undefined : 'Move Internal',
        actionCommand: c.resolved ? undefined : `resolve conflict ${c.id} move internal`,
        route: '/(auth)/calendar',
      })),
      suggestedReplies: unresolved[0]
        ? [`resolve conflict ${unresolved[0].id} move internal`, `resolve conflict ${unresolved[0].id} keep both`]
        : ['Show schedule'],
    });
  }

  // ---------------------------------------------------------------------------
  // 8. INVOICES & PAYMENTS CRUD
  // ---------------------------------------------------------------------------
  if (/\b(create|add|new|generate)\s+(invoice|bill)\b/i.test(lower)) {
    const amount = parseAmountFromText(input) || 85000;
    const party = extractPartyOrClient(input, 'Orion Labs');
    const eventMatch = input.match(/\bevent\s+([A-Za-z0-9 &.'-]+?)(?=\s+(?:due|amount|for|$)|$)/i);
    const dueMatch = input.match(/\bdue\s+([A-Za-z0-9 ,-]+?)(?=\s+(?:amount|event|$)|$)/i);
    const mode = /\bbill|payable\b/i.test(lower) ? 'payable' : 'receivable';
    const created = await dbCrud.createInvoice(mode, {
      partyName: party,
      eventName: eventMatch?.[1]?.trim() || 'Event AV & Staging',
      dueDate: dueMatch?.[1]?.trim() || 'Dec 15',
      amount,
    });
    return finalize({
      replyText: `Created ${mode} invoice **${created.id}** for **${created.partyName}** (${formatINR(created.amount)}, due ${created.dueDate}).`,
      intent: 'invoice.create',
      status: 'success',
      cards: [
        {
          id: created.id,
          icon: '🧾',
          title: `${created.id} · ${created.partyName}`,
          subtitle: `${created.eventName} · Due ${created.dueDate}`,
          badge: formatINR(created.amount),
          badgeTone: 'blue',
          actionLabel: 'Mark Paid',
          actionCommand: `mark invoice ${created.id} paid`,
          route: '/(auth)/payments',
        },
      ],
      suggestedReplies: [`mark invoice ${created.id} paid`, 'Show invoices'],
    }, `Created invoice ${created.id}`);
  }

  if (/\b(mark|set)\s+(?:invoice\s+)?(#?[a-zA-Z0-9-]+)\s+(?:as\s+)?paid\b/i.test(lower)) {
    const idMatch = input.match(/\b(mark|set)\s+(?:invoice\s+)?(#?[a-zA-Z0-9-]+)\s+(?:as\s+)?paid\b/i);
    const invId = idMatch?.[2] || '';
    const updated = await dbCrud.updateInvoice(invId, { status: 'paid' });
    return finalize({
      replyText: updated
        ? `✅ Marked invoice **${updated.id}** (${updated.partyName} · ${formatINR(updated.amount)}) as **Paid**.`
        : `Could not find invoice "${invId}". Type "Show invoices" to see valid IDs.`,
      intent: 'invoice.update_paid',
      status: updated ? 'success' : 'warning',
      suggestedReplies: ['Show invoices', 'Payment summary'],
    }, updated ? `Marked ${updated.id} paid` : undefined);
  }

  if (/\b(send\s+)?remind(?:er)?\b/i.test(lower) && /#|invoice|delta|freight|overdue/i.test(lower)) {
    const idMatch = input.match(/(#[a-zA-Z0-9-]+|\b10\d{2}\b)/);
    const receivables = await dbCrud.listInvoices('receivable');
    const target = idMatch
      ? receivables.find(i => i.id.replace('#', '') === idMatch[1].replace('#', ''))
      : receivables.find(i => i.status === 'overdue');

    if (!target) {
      return finalize({
        replyText: 'No matching overdue invoice found to remind.',
        intent: 'invoice.remind',
        status: 'info',
      });
    }
    const updated = await dbCrud.updateInvoice(target.id, { remindedAt: 'Just now' });
    return finalize({
      replyText: `🔔 Payment reminder dispatched to **${target.partyName}** for overdue invoice **${target.id}** (${formatINR(target.amount)}).`,
      intent: 'invoice.remind',
      status: 'success',
      cards: updated
        ? [
            {
              id: updated.id,
              icon: '🔔',
              title: `Reminded: ${updated.partyName}`,
              subtitle: `Invoice ${updated.id} · ${formatINR(updated.amount)}`,
              badge: 'Reminded',
              badgeTone: 'amber',
            },
          ]
        : undefined,
      suggestedReplies: [`mark invoice ${target.id} paid`, 'Show invoices'],
    }, `Sent reminder for ${target.id}`);
  }

  if (/\b(delete|remove)\s+invoice\s+(#?[a-zA-Z0-9-]+)\b/i.test(lower)) {
    const m = input.match(/\b(delete|remove)\s+invoice\s+(#?[a-zA-Z0-9-]+)\b/i);
    const deleted = m ? await dbCrud.deleteInvoice(m[2]) : false;
    return finalize({
      replyText: deleted
        ? `🗑️ Deleted invoice **${m?.[2]}** from ledger.`
        : `Invoice **${m?.[2]}** not found.`,
      intent: 'invoice.delete',
      status: deleted ? 'success' : 'warning',
      suggestedReplies: ['Show invoices'],
    });
  }

  if (/\b(show|list|view)?\s*(overdue|payable|receivable)?\s*(invoices?|payments?|payment summary)\b/i.test(lower)) {
    const mode = /payable/i.test(lower) ? 'payable' : 'receivable';
    const invoices = await dbCrud.listInvoices(mode);
    const filtered = /overdue/i.test(lower)
      ? invoices.filter(i => i.status === 'overdue')
      : invoices;
    const kpis = getLedgerKPIs(mode, invoices);
    return finalize({
      replyText:
        `**${mode === 'receivable' ? 'Receivable' : 'Payable'} Ledger** · Outstanding: **${formatINR(kpis.outstandingAmount)}** · Paid this month: **${formatINR(kpis.paidThisMonthAmount)}**\nShowing ${filtered.length} invoice(s):`,
      intent: 'invoice.read',
      status: 'info',
      cards: filtered.map(inv => ({
        id: inv.id,
        icon: inv.status === 'overdue' ? '🚨' : inv.status === 'paid' ? '✅' : '🧾',
        title: `${inv.id} · ${inv.partyName}`,
        subtitle: `${inv.eventName} · Due ${inv.dueDate} · ${formatINR(inv.amount)}`,
        badge: inv.status.toUpperCase(),
        badgeTone: inv.status === 'overdue' ? 'red' : inv.status === 'paid' ? 'green' : 'amber',
        actionLabel: inv.status === 'overdue' ? 'Send Reminder' : inv.status !== 'paid' ? 'Mark Paid' : undefined,
        actionCommand: inv.status === 'overdue' ? `send reminder ${inv.id}` : inv.status !== 'paid' ? `mark invoice ${inv.id} paid` : undefined,
        route: '/(auth)/payments',
      })),
      suggestedReplies: ['Create invoice for Orion Labs amount 95000 event Audio Setup due Dec 15', 'Send reminder #1042'],
    });
  }

  // ---------------------------------------------------------------------------
  // 9. MESSAGES / INBOX CRUD
  // ---------------------------------------------------------------------------
  if (/\b(?:send\s+)?(?:message|reply|chat)\s+(?:to\s+)?([A-Za-z0-9 &.'-]+?)\s*[:,-]\s*(.+)$/i.test(lower)) {
    const m = input.match(/\b(?:send\s+)?(?:message|reply|chat)\s+(?:to\s+)?([A-Za-z0-9 &.'-]+?)\s*[:,-]\s*(.+)$/i);
    const recipient = m?.[1]?.trim() || 'Harbor Legal';
    const text = m?.[2]?.trim() || 'Confirmed.';
    const { thread, message } = await dbCrud.sendMessage(recipient, text);
    return finalize({
      replyText: `💬 Sent message to **${thread.contactName}**: "${message.text}"`,
      intent: 'messages.send',
      status: 'success',
      cards: [
        {
          id: message.id,
          icon: '💬',
          title: `To: ${thread.contactName}`,
          subtitle: message.text,
          badge: 'Sent',
          badgeTone: 'green',
          route: '/(auth)/messages',
        },
      ],
      suggestedReplies: ['Show messages', 'Show schedule'],
    }, `Messaged ${thread.contactName}`);
  }

  if (/\b(show|list|read|unread)\s+(?:all\s+)?(messages?|inbox|threads?|chat)\b/i.test(lower)) {
    const threads = await dbCrud.listThreads();
    const visible = /unread/i.test(lower) ? threads.filter(t => t.unreadCount > 0) : threads;
    return finalize({
      replyText: `You have **${visible.length}** conversation thread(s):`,
      intent: 'messages.read',
      status: 'info',
      cards: visible.map(t => {
        const last = t.messages[t.messages.length - 1];
        return {
          id: t.id,
          icon: t.unreadCount > 0 ? '📩' : '💬',
          title: `${t.contactName} — ${t.contextTitle}`,
          subtitle: last ? `${last.senderName}: "${last.text}"` : 'No messages yet',
          badge: t.unreadCount > 0 ? `${t.unreadCount} unread` : t.statusBadge || 'Read',
          badgeTone: t.unreadCount > 0 ? 'amber' : 'slate',
          actionLabel: 'Quick Reply',
          actionCommand: `message ${t.contactName}: Confirmed and on track!`,
          route: '/(auth)/messages',
        };
      }),
      suggestedReplies: ['Message Harbor Legal: Arriving 1 hour early for setup', 'Show notifications'],
    });
  }

  // ---------------------------------------------------------------------------
  // 10. NOTIFICATIONS
  // ---------------------------------------------------------------------------
  if (/\bmark\s+(?:all\s+)?notifications?\s+read\b/i.test(lower)) {
    await dbCrud.markNotificationsRead();
    return finalize({
      replyText: '✅ Marked all notifications as read.',
      intent: 'notifications.mark_all_read',
      status: 'success',
      suggestedReplies: ['Show notifications', 'Show schedule'],
    });
  }

  if (/\b(show|list|unread)\s+(notifications?|alerts?)\b/i.test(lower)) {
    const items = await dbCrud.listNotifications();
    const unread = items.filter(n => n.isUnread).length;
    return finalize({
      replyText: `**Notifications** (${unread} unread):`,
      intent: 'notifications.read',
      status: 'info',
      cards: items.slice(0, 6).map(n => ({
        id: n.id,
        icon: n.isUnread ? '🔔' : '🔕',
        title: n.title,
        subtitle: `${n.subtitle} · ${n.timestamp}`,
        badge: n.isUnread ? 'Unread' : 'Read',
        badgeTone: n.isUnread ? 'amber' : 'slate',
        route: `/(auth)${n.targetRoute}` as string,
      })),
      suggestedReplies: ['Mark all notifications read', 'Show messages'],
    });
  }

  // ---------------------------------------------------------------------------
  // 11. MAP VENUES & DIRECTIONS CRUD
  // ---------------------------------------------------------------------------
  if (/\b(add|create)\s+(?:map\s+)?(venue|location)\b/i.test(lower)) {
    const dateIso = parseDateFromText(input) || '2026-12-06';
    const client = extractPartyOrClient(input, 'Corporate Client');
    const nameMatch = input.match(/\b(?:venue|location)\s+([A-Za-z0-9 &.'-]+?)(?=\s+(?:in|for|on|at|$)|$)/i);
    const cityMatch = input.match(/\bin\s+([A-Za-z ]+?)(?=\s+(?:for|on|at|$)|$)/i);
    const venueName = nameMatch?.[1]?.trim() || 'Grand Event Hall';
    const city = cityMatch?.[1]?.trim() || 'Bengaluru';

    const loc = await dbCrud.createMapLocation({
      title: `${venueName} Setup`,
      client,
      venueName,
      address: `${venueName}, ${city}`,
      city,
      date: dateIso,
    });
    return finalize({
      replyText: `📍 Added map venue **${loc.venueName}** (${loc.city}) for **${loc.client}** on ${loc.date}.`,
      intent: 'map.create',
      status: 'success',
      cards: [
        {
          id: loc.id,
          icon: '🗺️',
          title: `${loc.venueName} (${loc.city})`,
          subtitle: `${loc.client} · ${loc.date}`,
          badge: 'Saved to Map',
          badgeTone: 'green',
          externalUrl: generateMapsNavigationUrl(loc),
          route: '/(auth)/calendar?mode=map',
        },
      ],
      suggestedReplies: ['Show map locations', 'Show schedule'],
    }, `Added map location ${loc.venueName}`);
  }

  if (/\b(delete|remove)\s+(?:map\s+)?(?:venue|location)\s+(loc[-_][a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\b(loc[-_][a-zA-Z0-9_-]+)\b/i);
    const ok = m ? await dbCrud.deleteMapLocation(m[1]) : false;
    return finalize({
      replyText: ok ? `🗑️ Removed map location **${m?.[1]}**.` : 'Location ID not found.',
      intent: 'map.delete',
      status: ok ? 'success' : 'warning',
      suggestedReplies: ['Show map locations'],
    });
  }

  if (/\b(show|list|open)?\s*(map|venues?|locations?|directions?|navigate|call)\b/i.test(lower)) {
    const locations = await dbCrud.listMapLocations();
    const matched = locations.filter(
      l =>
        lower.includes(l.venueName.toLowerCase()) ||
        lower.includes(l.client.toLowerCase()) ||
        lower.includes(l.city.toLowerCase())
    );
    const list = matched.length > 0 ? matched : locations;

    return finalize({
      replyText: `📍 Found **${list.length}** event venue location(s) with direct Google Maps & Phone shortcuts:`,
      intent: 'map.read',
      status: 'info',
      cards: list.map(l => ({
        id: l.id,
        icon: l.icon,
        title: `${l.venueName} · ${l.client}`,
        subtitle: `${l.date} (${l.startTime}–${l.endTime}) · ${l.address} · ${l.estimatedDriveTime}`,
        badge: l.status,
        badgeTone: l.status === 'confirmed' ? 'green' : 'amber',
        meta: `📞 ${l.phone}`,
        actionLabel: 'Call Venue',
        externalUrl: /\bcall\b/i.test(lower)
          ? generatePhoneCallUrl(l.phone)
          : generateMapsNavigationUrl(l),
        route: '/(auth)/calendar?mode=map',
      })),
      suggestedReplies: ['Add venue Palace Grounds in Bengaluru for Orion Labs on Dec 8', 'Show schedule'],
    });
  }

  // ---------------------------------------------------------------------------
  // 12. DISCOVERY & PROVIDERS CRUD
  // ---------------------------------------------------------------------------
  if (/\b(save|bookmark|unsave)\s+provider\b/i.test(lower)) {
    const namePart = input.replace(/.*\b(save|bookmark|unsave)\s+provider\s+/i, '').trim();
    const updated = await dbCrud.toggleSaveProvider(namePart);
    return finalize({
      replyText: updated
        ? `${updated.isSaved ? '⭐ Saved' : 'Removed'} **${updated.name}** ${updated.isSaved ? 'to' : 'from'} your Trusted Partners list.`
        : `Could not find provider "${namePart}". Type "Find providers" to browse verified vendors.`,
      intent: 'providers.toggle_save',
      status: updated ? 'success' : 'warning',
      suggestedReplies: ['Find providers', 'Compare quotes'],
    });
  }

  if (/\b(find|search|show|list)\s+(?:av|catering|venue|photography|verified|saved)?\s*(providers?|vendors?|partners?)\b/i.test(lower)) {
    const all = await dbCrud.listProviders();
    const filtered = all.filter(p => {
      if (/\bsaved\b/i.test(lower) && !p.isSaved) return false;
      if (/\bverified\b/i.test(lower) && !p.verified) return false;
      if (/\bav\b/i.test(lower) && !p.category.toLowerCase().includes('audio')) return false;
      if (/\bcatering\b/i.test(lower) && !p.category.toLowerCase().includes('catering')) return false;
      if (/\bbengaluru\b/i.test(lower) && p.city.toLowerCase() !== 'bengaluru') return false;
      if (/\bmysuru\b/i.test(lower) && p.city.toLowerCase() !== 'mysuru') return false;
      return true;
    });
    return finalize({
      replyText: `⭐ Found **${filtered.length}** matching provider(s):`,
      intent: 'providers.read',
      status: 'info',
      cards: filtered.map(p => ({
        id: p.id,
        icon: p.verified ? '✅' : '⭐',
        title: `${p.name} (${p.rating}★)`,
        subtitle: `${p.location} · From ${formatINR(p.startingPrice)} · Replies in ${p.typicalReply}`,
        badge: p.isSaved ? 'Saved' : p.verified ? 'Verified' : 'Partner',
        badgeTone: p.isSaved ? 'amber' : 'blue',
        actionLabel: p.isSaved ? 'Unsave' : 'Save Partner',
        actionCommand: `save provider ${p.name}`,
        route: '/(auth)/providers',
      })),
      suggestedReplies: ['Save provider Signal AV Co.', 'Compare quotes'],
    });
  }

  // ---------------------------------------------------------------------------
  // 13. REFERRALS & TIER
  // ---------------------------------------------------------------------------
  if (/\b(generate\s+referral|referral\s+code|refer\s+|my\s+tier|show\s+referrals?|payout)\b/i.test(lower)) {
    const emailMatch = input.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    if (emailMatch || /\bgenerate\s+referral\b/i.test(lower)) {
      const targetEmail = emailMatch?.[1] || 'newpartner@event.local';
      const created = await dbCrud.createReferral(userId, targetEmail);
      const deepLink = REFERRAL_LIB.generateReferralLink(created.referralCode);
      return finalize({
        replyText: `🎁 Generated referral code **${created.referralCode}** for **${targetEmail}**!\nShare link: \`${deepLink}\``,
        intent: 'referrals.create',
        status: 'success',
        cards: [
          {
            id: created.id,
            icon: '🎁',
            title: created.referralCode,
            subtitle: `For ${targetEmail} · Deep link: ${deepLink}`,
            badge: '5% Tier',
            badgeTone: 'amber',
            route: '/(auth)/referrals',
          },
        ],
        suggestedReplies: ['Show referrals', 'Show schedule'],
      }, `Generated referral code ${created.referralCode}`);
    }

    const referrals = await dbCrud.listReferrals(userId);
    const rate = Math.round(REFERRAL_LIB.getRewardRate(currentUser.referralCount) * 100);
    return finalize({
      replyText: `🏆 **Tier:** ${currentUser.tier.toUpperCase()} (${rate}% commission) · Referrals tracked: **${referrals.length}**`,
      intent: 'referrals.read',
      status: 'info',
      cards: referrals.map(r => ({
        id: r.id,
        icon: '🤝',
        title: r.referralCode,
        subtitle: `Referred: ${r.referredEmail} · Credits: ${formatINR(r.creditsAwarded)}`,
        badge: r.status,
        badgeTone: r.status === 'converted' ? 'green' : 'amber',
        route: '/(auth)/referrals',
      })),
      suggestedReplies: ['Generate referral code', 'Refer friend@company.com'],
    });
  }

  // ---------------------------------------------------------------------------
  // 14. ADMIN CONSOLE (OVERVIEW, TEAM CRUD, ACTIVITY LOG)
  // ---------------------------------------------------------------------------
  if (/\b(invite|add)\s+(?:team\s+)?(?:member\s+)?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i.test(lower)) {
    const emailMatch = input.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    const roleMatch = input.match(/\b(Owner|Manager|Scheduler|Finance)\b/i);
    const email = emailMatch?.[1] || 'teammate@northwind.in';
    const role = (roleMatch
      ? roleMatch[1].charAt(0).toUpperCase() + roleMatch[1].slice(1).toLowerCase()
      : 'Scheduler') as AdminRole;
    const member = await dbCrud.createTeamMember(email.split('@')[0], email, role);
    return finalize({
      replyText: `👥 Invited **${member.email}** as **${member.role}** (ID: \`${member.id}\`).`,
      intent: 'admin.team_invite',
      status: 'success',
      suggestedReplies: ['Show team', 'Admin overview'],
    }, `Invited ${member.email}`);
  }

  if (/\bchange\s+role\s+(?:of\s+)?(.+?)\s+to\s+(Owner|Manager|Scheduler|Finance)\b/i.test(lower)) {
    const m = input.match(/\bchange\s+role\s+(?:of\s+)?(.+?)\s+to\s+(Owner|Manager|Scheduler|Finance)\b/i);
    const nameOrId = m?.[1]?.trim() || '';
    const role = (m?.[2]
      ? m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase()
      : 'Scheduler') as AdminRole;
    const updated = await dbCrud.updateTeamMemberRole(nameOrId, role);
    return finalize({
      replyText: updated
        ? `✅ Updated **${updated.name}**'s role to **${updated.role}**.`
        : `Team member "${nameOrId}" not found.`,
      intent: 'admin.team_update',
      status: updated ? 'success' : 'warning',
      suggestedReplies: ['Show team'],
    });
  }

  if (/\b(remove|delete)\s+team\s+(?:member\s+)?(.+)$/i.test(lower)) {
    const m = input.match(/\b(?:remove|delete)\s+team\s+(?:member\s+)?(.+)$/i);
    const target = m?.[1]?.trim() || '';
    const ok = await dbCrud.deleteTeamMember(target);
    return finalize({
      replyText: ok ? `🗑️ Removed team member **${target}**.` : `Team member "${target}" not found.`,
      intent: 'admin.team_delete',
      status: ok ? 'success' : 'warning',
      suggestedReplies: ['Show team'],
    });
  }

  if (/\b(show|list)\s+(?:admin\s+)?team\b/i.test(lower)) {
    const members = await dbCrud.listTeamMembers();
    return finalize({
      replyText: `👥 **Team Roster** (${members.length} members):`,
      intent: 'admin.team_read',
      status: 'info',
      cards: members.map(m => ({
        id: m.id,
        icon: m.status === 'Active' ? '👤' : '✉️',
        title: `${m.name} (${m.role})`,
        subtitle: `${m.email} · ${m.lastActive}`,
        badge: m.status,
        badgeTone: m.status === 'Active' ? 'green' : 'amber',
        route: '/(admin)/team',
      })),
      suggestedReplies: ['Invite team priya.r@northwind.in as Manager', 'Activity log'],
    });
  }

  if (/\b(admin\s+overview|activity\s+log|audit\s+trail)\b/i.test(lower)) {
    const logs = await dbCrud.listActivityLogs();
    return finalize({
      replyText:
        `⚙️ **Admin Overview (${INITIAL_ADMIN_STATS.businessName})**\n` +
        `• Plan: ${INITIAL_ADMIN_STATS.planName} (${INITIAL_ADMIN_STATS.activeSeats}/${INITIAL_ADMIN_STATS.totalSeats} seats)\n` +
        `• Events this month: ${INITIAL_ADMIN_STATS.eventsThisMonth} (${INITIAL_ADMIN_STATS.eventsAwaitingConfirmation} awaiting confirmation)\n` +
        `• Outstanding Balance: ${formatINR(INITIAL_ADMIN_STATS.outstandingBalanceINR)} (${INITIAL_ADMIN_STATS.overdueInvoicesCount} overdue)`,
      intent: 'admin.overview',
      status: 'info',
      cards: logs.slice(0, 5).map(l => ({
        id: l.id,
        icon: '📜',
        title: `${l.member} · ${l.category}`,
        subtitle: `${l.action} (${l.time})`,
        route: '/(admin)/activity',
      })),
      suggestedReplies: ['Show team', 'Show invoices', 'Show schedule'],
    });
  }

  // ---------------------------------------------------------------------------
  // 15. SERVICE REQUESTS & WORK ORDERS CRUD
  // ---------------------------------------------------------------------------
  if (/\b(accept|approve)\s+request\s+([a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\b(?:accept|approve)\s+request\s+([a-zA-Z0-9_-]+)\b/i);
    const reqId = m?.[1] || '';
    const updated = await dbCrud.updateRequest(reqId, { status: 'accepted' });
    if (updated) {
      await dbCrud.createBooking({
        providerId: updated.providerId,
        partnerId: `${updated.requesterId} (${updated.serviceName})`,
        date: updated.date,
        startTime: updated.startTime || '10:00',
        endTime: updated.endTime || '13:00',
        totalAmount: updated.estimatedAmount,
        status: 'confirmed',
      });
    }
    return finalize({
      replyText: updated
        ? `✅ Accepted request **${updated.id}** (${updated.serviceName} for ${updated.requesterId}) and added it to your confirmed calendar!`
        : `Request \`${reqId}\` not found. Type "Show requests" to see IDs.`,
      intent: 'request.accept',
      status: updated ? 'success' : 'warning',
      suggestedReplies: ['Show schedule', 'Show requests'],
    }, updated ? `Accepted request ${updated.id}` : undefined);
  }

  if (/\b(reject|decline)\s+request\s+([a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\b(?:reject|decline)\s+request\s+([a-zA-Z0-9_-]+)\b/i);
    const reqId = m?.[1] || '';
    const updated = await dbCrud.updateRequest(reqId, { status: 'rejected' });
    return finalize({
      replyText: updated
        ? `❌ Declined request **${updated.id}** (${updated.serviceName}).`
        : `Request \`${reqId}\` not found.`,
      intent: 'request.reject',
      status: updated ? 'info' : 'warning',
      suggestedReplies: ['Show requests'],
    });
  }

  if (/\b(delete|remove)\s+request\s+([a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\b(?:delete|remove)\s+request\s+([a-zA-Z0-9_-]+)\b/i);
    const reqId = m?.[1] || '';
    const ok = await dbCrud.deleteRequest(reqId);
    return finalize({
      replyText: ok ? `🗑️ Deleted request **${reqId}**.` : `Request \`${reqId}\` not found.`,
      intent: 'request.delete',
      status: ok ? 'success' : 'warning',
      suggestedReplies: ['Show requests'],
    });
  }

  if (/\b(create|post|add|dispatch)\s+(?:new\s+)?(request|work order)\b/i.test(lower)) {
    const matchedService = matchCatalogService(input);
    const serviceName = matchedService?.name || 'Audiovisual (AV) Services';
    const category = matchedService?.category || 'Technical & Audiovisual';
    const dateIso = parseDateFromText(input) || '2026-12-01';
    const time = parseTimeRangeFromText(input) || { startTime: '14:00', endTime: '17:00' };
    const amount = parseAmountFromText(input) || matchedService?.defaultBudget || 500;
    const requester = extractPartyOrClient(input, currentUser.name);
    const isWorkOrder = /\bwork order\b/i.test(lower);

    const created = await dbCrud.createRequest({
      providerId: userId,
      requesterId: requester,
      serviceName,
      category,
      date: new Date(`${dateIso}T00:00:00`),
      startTime: time.startTime,
      endTime: time.endTime,
      estimatedAmount: amount,
      message: `${isWorkOrder ? 'Work order' : 'Service request'} created via Assistant: ${input}`,
      type: isWorkOrder ? 'work_order' : 'incoming',
    });

    return finalize({
      replyText: `📋 Created ${isWorkOrder ? 'Work Order' : 'Service Request'} **${created.id}**!\n• Service: ${created.serviceName} (${created.category})\n• Client: ${created.requesterId}\n• When: ${dateIso} · ${created.startTime}–${created.endTime}\n• Budget: ${formatINR(created.estimatedAmount)}`,
      intent: 'request.create',
      status: 'success',
      cards: [
        {
          id: created.id,
          icon: '📋',
          title: `${created.serviceName} · ${created.id}`,
          subtitle: `${created.requesterId} · ${dateIso} ${created.startTime}–${created.endTime} · ${formatINR(created.estimatedAmount)}`,
          badge: 'Open',
          badgeTone: 'amber',
          actionLabel: 'Accept',
          actionCommand: `accept request ${created.id}`,
          route: '/(auth)/requests',
        },
      ],
      suggestedReplies: [`accept request ${created.id}`, 'Show requests'],
    }, `Created request ${created.id}`);
  }

  if (/\b(show|list|view|open)\s+(?:all\s+)?(requests?|work orders?|noticeboard)\b/i.test(lower)) {
    const requests = await dbCrud.listRequests();
    const visible = /\bopen\b/i.test(lower)
      ? requests.filter(r => r.status === 'open')
      : /\bwork order/i.test(lower)
      ? requests.filter(r => r.type === 'work_order')
      : requests;

    return finalize({
      replyText: `📋 Showing **${visible.length}** service request(s) / work order(s):`,
      intent: 'request.read',
      status: 'info',
      cards: visible.slice(0, 8).map(r => ({
        id: r.id,
        icon: r.type === 'work_order' ? '🛠️' : '📩',
        title: `${r.serviceName} (${r.id})`,
        subtitle: `${r.requesterId} · ${formatDateDisplay(r.date)} ${r.startTime || ''}–${r.endTime || ''} · ${formatINR(r.estimatedAmount)}`,
        badge: r.status.toUpperCase(),
        badgeTone: r.status === 'accepted' ? 'green' : r.status === 'rejected' ? 'red' : 'amber',
        actionLabel: r.status === 'open' ? 'Accept' : undefined,
        actionCommand: r.status === 'open' ? `accept request ${r.id}` : undefined,
        route: '/(auth)/requests',
      })),
      suggestedReplies: [
        'Create request Catering Services for Orion Labs on Dec 3 12:00-15:00 budget 80000',
        'Show schedule',
      ],
    });
  }

  // ---------------------------------------------------------------------------
  // 16. BOOKINGS & CALENDAR EVENTS CRUD
  // ---------------------------------------------------------------------------
  if (/\b(confirm|complete)\s+booking\s+([a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\b(confirm|complete)\s+booking\s+([a-zA-Z0-9_-]+)\b/i);
    const nextStatus = m?.[1]?.toLowerCase() === 'complete' ? 'completed' : 'confirmed';
    const bookingId = m?.[2] || '';
    const updated = await dbCrud.updateBooking(bookingId, { status: nextStatus });
    return finalize({
      replyText: updated
        ? `✅ Updated booking **${updated.id}** (${updated.partnerId}) status to **${nextStatus.toUpperCase()}**.`
        : `Booking \`${bookingId}\` not found. Type "Show schedule" to see booking IDs.`,
      intent: `booking.${nextStatus}`,
      status: updated ? 'success' : 'warning',
      suggestedReplies: ['Show schedule'],
    });
  }

  if (/\breschedule\s+booking\s+([a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\breschedule\s+booking\s+([a-zA-Z0-9_-]+)\b/i);
    const bookingId = m?.[1] || '';
    const newDate = parseDateFromText(input);
    const newTime = parseTimeRangeFromText(input);
    const updated = await dbCrud.updateBooking(bookingId, {
      ...(newDate ? { date: new Date(`${newDate}T00:00:00`) } : {}),
      ...(newTime ? { startTime: newTime.startTime, endTime: newTime.endTime } : {}),
    });
    return finalize({
      replyText: updated
        ? `📅 Rescheduled booking **${updated.id}** (${updated.partnerId}) to **${formatDateDisplay(updated.date)}** at **${updated.startTime}–${updated.endTime}**.`
        : `Booking \`${bookingId}\` not found.`,
      intent: 'booking.reschedule',
      status: updated ? 'success' : 'warning',
      suggestedReplies: ['Show schedule'],
    }, updated ? `Rescheduled ${updated.id}` : undefined);
  }

  if (/\b(cancel|delete|remove)\s+booking\s+([a-zA-Z0-9_-]+)\b/i.test(lower)) {
    const m = input.match(/\b(cancel|delete|remove)\s+booking\s+([a-zA-Z0-9_-]+)\b/i);
    const hardDelete = m?.[1]?.toLowerCase() !== 'cancel';
    const bookingId = m?.[2] || '';
    const ok = await dbCrud.deleteBooking(bookingId, hardDelete);
    return finalize({
      replyText: ok
        ? `${hardDelete ? '🗑️ Deleted' : '🚫 Cancelled'} booking **${bookingId}**.`
        : `Booking \`${bookingId}\` not found.`,
      intent: hardDelete ? 'booking.delete' : 'booking.cancel',
      status: ok ? 'success' : 'warning',
      suggestedReplies: ['Show schedule'],
    });
  }

  if (/\b(book|create booking|schedule)\b/i.test(lower) && !/\b(show|list|view)\b/i.test(lower)) {
    const dateIso = parseDateFromText(input) || '2026-12-04';
    const time = parseTimeRangeFromText(input) || { startTime: '13:00', endTime: '17:00' };
    const amount = parseAmountFromText(input) || 25000;
    const partnerName = extractPartyOrClient(input, 'New Event Booking');

    const created = await dbCrud.createBooking({
      providerId: userId,
      partnerId: partnerName,
      date: new Date(`${dateIso}T00:00:00`),
      startTime: time.startTime,
      endTime: time.endTime,
      totalAmount: amount,
      status: 'confirmed',
    });

    await dbCrud.logActivity({
      member: currentUser.name,
      action: `Booked ${created.partnerId} on ${dateIso} (${time.startTime}–${time.endTime}) via Chatbot`,
      category: 'Booking',
    });

    return finalize({
      replyText: `✅ Booked **${created.partnerId}** (ID: \`${created.id}\`)\n• Date: **${dateIso}**\n• Time: **${created.startTime} – ${created.endTime}**\n• Amount: **${formatINR(created.totalAmount)}**`,
      intent: 'booking.create',
      status: 'success',
      cards: [
        {
          id: created.id,
          icon: '📅',
          title: `${created.partnerId}`,
          subtitle: `${dateIso} · ${created.startTime}–${created.endTime} · ${formatINR(created.totalAmount)}`,
          badge: 'Confirmed',
          badgeTone: 'green',
          meta: created.id,
          actionLabel: 'Cancel',
          actionCommand: `cancel booking ${created.id}`,
          route: '/(auth)/calendar',
        },
      ],
      suggestedReplies: ['Show schedule', `Reschedule booking ${created.id} to 2026-12-05 14:00-18:00`, `Cancel booking ${created.id}`],
    }, `Created booking ${created.id}`);
  }

  if (/\b(show|list|view|my|upcoming|what'?s on)\b.*\b(schedule|calendar|bookings?|events?)\b/i.test(lower) || parseDateFromText(input) !== null) {
    const bookings = await dbCrud.listBookings(userId);
    const dateIso = parseDateFromText(input);
    const filtered = dateIso
      ? bookings.filter(b => formatDateDisplay(b.date) === dateIso)
      : bookings.filter(b => b.status !== 'cancelled');

    return finalize({
      replyText:
        filtered.length > 0
          ? `📅 Found **${filtered.length}** event booking(s)${dateIso ? ` on ${dateIso}` : ''}:`
          : `No bookings scheduled${dateIso ? ` on ${dateIso}` : ''}. You can create one right here by typing "Book AV setup for Harbor Legal on ${dateIso || 'Dec 4'} 13:00-17:00".`,
      intent: 'booking.read',
      status: 'info',
      cards: filtered.slice(0, 8).map(b => ({
        id: b.id,
        icon: b.status === 'confirmed' ? '🟢' : b.status === 'completed' ? '🏁' : '🟠',
        title: `${b.partnerId} (${b.id})`,
        subtitle: `${formatDateDisplay(b.date)} · ${b.startTime}–${b.endTime} · ${formatINR(b.totalAmount)}`,
        badge: b.status.toUpperCase(),
        badgeTone: b.status === 'confirmed' || b.status === 'completed' ? 'green' : b.status === 'cancelled' ? 'red' : 'amber',
        actionLabel: b.status === 'pending' ? 'Confirm' : b.status === 'confirmed' ? 'Complete' : undefined,
        actionCommand: b.status === 'pending' ? `confirm booking ${b.id}` : b.status === 'confirmed' ? `complete booking ${b.id}` : undefined,
        route: '/(auth)/calendar',
      })),
      suggestedReplies: ['Book Stage Lighting for Orion Labs on Dec 6 14:00-18:00 for 45000', 'Show availability', 'Show conflicts'],
    });
  }

  // ---------------------------------------------------------------------------
  // FALLBACK: GUIDED RESPONSE
  // ---------------------------------------------------------------------------
  return finalize({
    replyText: `I didn't quite catch "${input}", or it didn't match an action yet.\nTry commands like:\n• "Show schedule" or "Book AV setup for Harbor Legal on Dec 4 13:00-17:00 for 152000"\n• "Show requests" or "Create request Catering on Dec 5 budget 50000"\n• "Show invoices" or "Mark invoice #1042 paid"\n• "Message Harbor Legal: On site now"\n• Type **"help"** for all commands.`,
    intent: 'fallback.unrecognized',
    status: 'info',
    suggestedReplies: HELP_SUGGESTIONS,
  });
}
