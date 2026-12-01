-- =============================================================================
-- Event Manager App (Brightbook / Keystone) — Full Relational Schema & Seed Data
-- Target Project: https://hcuohuhvrmrhhhaarkir.supabase.co
-- Run this idempotent script in Supabase SQL Editor to create all tables,
-- workspace policies, indexes, and initial application seed data.
-- =============================================================================

-- 1. PROFILES (Users & Partner Tiers)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT CHECK (role IN ('partner', 'admin')) DEFAULT 'partner',
  referral_count INTEGER DEFAULT 0,
  tier TEXT CHECK (tier IN ('bronze', 'silver', 'gold')) DEFAULT 'bronze',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. AVAILABILITY SLOTS
CREATE TABLE IF NOT EXISTS public.availability_slots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL, -- ISO YYYY-MM-DD
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BOOKINGS
CREATE TABLE IF NOT EXISTS public.bookings (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL,
  partner_id TEXT NOT NULL,
  title TEXT,
  location TEXT,
  date TEXT NOT NULL, -- ISO YYYY-MM-DD
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')) DEFAULT 'pending',
  total_amount NUMERIC NOT NULL DEFAULT 0,
  referral_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. SERVICE REQUESTS & WORK ORDERS
CREATE TABLE IF NOT EXISTS public.service_requests (
  id TEXT PRIMARY KEY,
  booking_id TEXT,
  provider_id TEXT NOT NULL,
  requester_id TEXT NOT NULL,
  service_name TEXT NOT NULL,
  category TEXT,
  date TEXT NOT NULL, -- ISO YYYY-MM-DD
  start_time TEXT,
  end_time TEXT,
  estimated_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT CHECK (status IN ('open', 'accepted', 'rejected', 'modified')) DEFAULT 'open',
  message TEXT,
  type TEXT CHECK (type IN ('incoming', 'work_order')) DEFAULT 'incoming',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  responded_at TIMESTAMPTZ
);

-- 5. SERVICE PROVIDERS (Discovery Directory)
CREATE TABLE IF NOT EXISTS public.service_providers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  rating NUMERIC DEFAULT 4.5,
  bookings_count INTEGER DEFAULT 0,
  category TEXT NOT NULL,
  location TEXT,
  city TEXT,
  starting_price NUMERIC DEFAULT 0,
  is_saved BOOLEAN DEFAULT FALSE,
  available_dates JSONB DEFAULT '[]'::jsonb,
  typical_reply TEXT DEFAULT '3 hrs',
  repeat_clients_percentage INTEGER DEFAULT 70,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. QUOTES (Provider Proposals & Quote Comparison)
CREATE TABLE IF NOT EXISTS public.quotes (
  id TEXT PRIMARY KEY,
  request_id TEXT,
  provider_name TEXT NOT NULL,
  client_name TEXT,
  is_saved_partner BOOLEAN DEFAULT FALSE,
  base_price NUMERIC NOT NULL DEFAULT 0,
  gst_amount NUMERIC NOT NULL DEFAULT 0,
  total_price NUMERIC NOT NULL DEFAULT 0,
  deposit_amount NUMERIC NOT NULL DEFAULT 0,
  inclusions_text TEXT,
  proposed_date TEXT,
  proposed_time TEXT,
  requires_admin_approval BOOLEAN DEFAULT FALSE,
  status TEXT CHECK (status IN ('available', 'pending', 'accepted', 'declined', 'awaiting_admin')) DEFAULT 'available',
  badge_label TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. SCHEDULE CONFLICTS
CREATE TABLE IF NOT EXISTS public.conflicts (
  id TEXT PRIMARY KEY,
  date_string TEXT NOT NULL,
  item_a JSONB NOT NULL,
  item_b JSONB NOT NULL,
  overlap_minutes INTEGER NOT NULL DEFAULT 0,
  overlap_start TEXT NOT NULL,
  overlap_end TEXT NOT NULL,
  resolved BOOLEAN DEFAULT FALSE,
  resolution_choice TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. B2B INVOICES (Receivable & Payable Ledger)
CREATE TABLE IF NOT EXISTS public.invoices (
  id TEXT PRIMARY KEY,
  mode TEXT CHECK (mode IN ('receivable', 'payable')) DEFAULT 'receivable',
  party_name TEXT NOT NULL,
  event_name TEXT NOT NULL,
  due_date TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT CHECK (status IN ('draft', 'sent', 'overdue', 'paid')) DEFAULT 'draft',
  reminded_at TEXT,
  event_id TEXT,
  notes TEXT,
  created_at_label TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. MESSAGE THREADS & MESSAGES
CREATE TABLE IF NOT EXISTS public.message_threads (
  id TEXT PRIMARY KEY,
  contact_name TEXT NOT NULL,
  context_title TEXT NOT NULL,
  context_link_text TEXT,
  context_route TEXT,
  category TEXT CHECK (category IN ('Events', 'Requests')) DEFAULT 'Events',
  unread_count INTEGER DEFAULT 0,
  status_badge TEXT,
  status_style TEXT DEFAULT 'confirmed',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.thread_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT REFERENCES public.message_threads(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  is_you BOOLEAN DEFAULT FALSE,
  timestamp_label TEXT NOT NULL,
  text TEXT NOT NULL,
  attachment JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT,
  timestamp_label TEXT NOT NULL,
  date_group TEXT CHECK (date_group IN ('Today', 'Yesterday', 'Earlier')) DEFAULT 'Today',
  category TEXT CHECK (category IN ('request', 'events', 'payments', 'messages', 'network')) DEFAULT 'events',
  action_type TEXT DEFAULT 'none',
  action_label TEXT DEFAULT '',
  is_actionable BOOLEAN DEFAULT FALSE,
  is_unread BOOLEAN DEFAULT TRUE,
  target_route TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. MAP LOCATIONS (Field & Venue Navigation)
CREATE TABLE IF NOT EXISTS public.map_locations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  client TEXT NOT NULL,
  category TEXT,
  date TEXT NOT NULL,
  day_label TEXT,
  start_time TEXT,
  end_time TEXT,
  venue_name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  lat NUMERIC DEFAULT 12.9716,
  lng NUMERIC DEFAULT 77.5946,
  map_x NUMERIC DEFAULT 50,
  map_y NUMERIC DEFAULT 50,
  status TEXT CHECK (status IN ('confirmed', 'pending', 'in_progress')) DEFAULT 'confirmed',
  icon TEXT DEFAULT '📍',
  phone TEXT,
  notes TEXT,
  estimated_drive_time TEXT DEFAULT '20 mins',
  distance_km NUMERIC DEFAULT 5.0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. REFERRALS
CREATE TABLE IF NOT EXISTS public.referrals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  referred_email TEXT NOT NULL,
  referral_code TEXT UNIQUE,
  status TEXT CHECK (status IN ('pending', 'converted', 'expired')) DEFAULT 'pending',
  reward_rate NUMERIC DEFAULT 0.05,
  credits_awarded NUMERIC DEFAULT 0,
  converted_booking_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days')
);

-- 13. ADMIN TEAM MEMBERS & ACTIVITY LOGS
CREATE TABLE IF NOT EXISTS public.admin_team_members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('Owner', 'Manager', 'Scheduler', 'Finance')) DEFAULT 'Scheduler',
  last_active TEXT DEFAULT 'Just now',
  status TEXT CHECK (status IN ('Active', 'Invited')) DEFAULT 'Invited',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id TEXT PRIMARY KEY,
  member TEXT NOT NULL,
  action TEXT NOT NULL,
  time_label TEXT NOT NULL,
  category TEXT CHECK (category IN ('Booking', 'Permissions', 'Payment', 'Partners', 'Calendar', 'Error')) DEFAULT 'Booking',
  before_value TEXT,
  after_value TEXT,
  affected_entity TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. CHATBOT AUDIT HISTORY
CREATE TABLE IF NOT EXISTS public.chatbot_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  sender TEXT CHECK (sender IN ('user', 'assistant')) NOT NULL,
  message TEXT NOT NULL,
  intent TEXT,
  action_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- ROW LEVEL SECURITY (Workspace Out-of-the-Box + Auth Access)
-- Allows immediate demo/workspace CRUD on load while preserving RLS structure.
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thread_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.map_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chatbot_history ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
  tbls TEXT[] := ARRAY[
    'profiles', 'availability_slots', 'bookings', 'service_requests',
    'service_providers', 'quotes', 'conflicts', 'invoices',
    'message_threads', 'thread_messages', 'notifications', 'map_locations',
    'referrals', 'admin_team_members', 'admin_activity_logs', 'chatbot_history'
  ];
BEGIN
  FOREACH tbl IN ARRAY tbls LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Workspace full access on %s" ON public.%s;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Workspace full access on %s" ON public.%s FOR ALL USING (true) WITH CHECK (true);', tbl, tbl);
  END LOOP;
END $$;

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_bookings_date ON public.bookings(date);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON public.bookings(provider_id);
CREATE INDEX IF NOT EXISTS idx_requests_date ON public.service_requests(date);
CREATE INDEX IF NOT EXISTS idx_invoices_mode ON public.invoices(mode);
CREATE INDEX IF NOT EXISTS idx_thread_messages_thread ON public.thread_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_history_user ON public.chatbot_history(user_id);

-- =============================================================================
-- SEED DATA (Idempotent: Safe to re-run)
-- =============================================================================

INSERT INTO public.profiles (id, email, name, phone, role, referral_count, tier) VALUES
  ('user-001', 'partner@event.local', 'Alex Partner', '+91 98450 11220', 'partner', 0, 'bronze'),
  ('user-002', 'soundmaster@event.local', 'SoundMaster', '+91 98450 33440', 'partner', 12, 'silver'),
  ('user-003', 'admin@event.local', 'Admin User', '+91 98450 99000', 'admin', 45, 'gold')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.availability_slots (id, user_id, date, start_time, end_time) VALUES
  ('slot-1', 'user-001', '2026-11-18', '09:00', '12:00'),
  ('slot-2', 'user-001', '2026-11-18', '14:00', '17:00'),
  ('slot-3', 'user-001', '2026-11-19', '10:00', '16:00'),
  ('slot-4', 'user-001', '2026-11-20', '09:00', '12:00'),
  ('slot-5', 'user-001', '2026-11-20', '13:00', '18:00'),
  ('slot-6', 'user-001', '2026-11-24', '11:00', '18:00'),
  ('slot-7', 'user-002', '2026-11-18', '13:00', '18:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bookings (id, provider_id, partner_id, title, location, date, start_time, end_time, status, total_amount) VALUES
  ('b-init-1', 'user-001', 'Venue A - Sound Stage', 'Venue A Sound Stage', 'Bengaluru', '2026-11-18', '10:00', '11:00', 'confirmed', 250),
  ('b-init-2', 'user-001', 'Gala Events Co', 'Gala Events AV Check', 'Indiranagar, Bengaluru', '2026-11-19', '14:00', '15:00', 'confirmed', 200),
  ('b-init-3', 'user-001', 'Metropolis Expo', 'Metropolis Expo Main Hall', 'BIEC, Bengaluru', '2026-11-20', '11:00', '12:00', 'confirmed', 300),
  ('b-init-4', 'user-001', 'Apex Tech Summit', 'Apex Tech Keynote Setup', 'Whitefield, Bengaluru', '2026-11-22', '09:00', '10:00', 'pending', 350),
  ('b-init-10', 'user-001', 'Horizon Arts Live Stream', 'Horizon Arts Live Stream', 'Koramangala, Bengaluru', '2026-11-24', '15:00', '18:00', 'confirmed', 450),
  ('b-init-11', 'user-001', 'Annual Charity Gala Lighting', 'Annual Charity Gala', 'MG Road, Bengaluru', '2026-11-27', '17:00', '20:00', 'confirmed', 550)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.service_requests (id, provider_id, requester_id, service_name, category, date, start_time, end_time, estimated_amount, status, message, type) VALUES
  ('req-101', 'user-001', 'Prism Media Productions', 'Audiovisual (AV) Services', 'Technical & Audiovisual', '2026-11-18', '15:00', '17:00', 650, 'open', 'Need urgent setup of 3x2m 4K LED panels and SDI video feed routing for product launch keynote.', 'incoming'),
  ('req-102', 'user-001', 'Alex Partner', 'Security Services', 'Registration & Operations', '2026-11-18', '18:00', '22:00', 400, 'accepted', 'Work order dispatched for 2 certified security personnel for evening VIP reception.', 'work_order'),
  ('req-103', 'user-001', 'Grand Hyatt Conference Center', 'Sound & Lighting', 'Technical & Audiovisual', '2026-11-19', '11:00', '13:00', 550, 'open', 'Require 4 Shure ULX-D wireless handheld microphones and antenna distribution unit.', 'incoming'),
  ('req-104', 'user-001', 'Downtown Arts Pavilion', 'Decorations & Styling', 'Venue & Facilities', '2026-11-20', '14:00', '16:00', 500, 'open', 'Stage drapery, custom floral arrangements, and ambient lighting accents for opening gala.', 'incoming'),
  ('req-105', 'user-001', 'Alex Partner', 'Catering Services', 'Catering & Hospitality', '2026-11-20', '08:00', '11:00', 800, 'open', 'Work order placed for espresso machine rental and morning pastries for 80 attendees.', 'work_order'),
  ('req-107', 'user-001', 'Summit Global Events', 'Event Planning', 'Planning & Strategy', '2026-11-23', '10:00', '14:00', 500, 'open', 'On-site lead producer needed to supervise timeline execution, stage cues, and VIP itineraries.', 'incoming')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.service_providers (id, name, verified, rating, bookings_count, category, location, city, starting_price, is_saved, available_dates, typical_reply, repeat_clients_percentage, bio) VALUES
  ('prov-signal-av', 'Signal AV Co.', true, 4.6, 82, 'Audio and visual', 'Audio and visual · Bengaluru', 'Bengaluru', 96000, false, '["2026-12-04","2026-12-05","2026-12-06"]', '3 hrs', 74, 'Premier commercial audio-visual engineering, high-lumen laser projectors, and digital wireless mics.'),
  ('prov-clearstage', 'Clearstage', true, 4.7, 54, 'Audio and visual', 'Audio and visual · Bengaluru', 'Bengaluru', 144000, false, '["2026-12-04","2026-12-07"]', '2 hrs', 81, 'Concert grade trussing, stage line arrays, dynamic LED backdrops, and dedicated broadcast sound masters.'),
  ('prov-pixel-pulse', 'Pixel and Pulse', false, 4.3, 19, 'Audio and visual', 'Audio and visual · Mysuru', 'Mysuru', 72000, true, '["2026-12-04","2026-12-08"]', '5 hrs', 62, 'Compact conference AV, hybrid zoom rooms, and cost-efficient sound reinforcement.'),
  ('prov-grand-gourmet', 'Grand Gourmet Catering', true, 4.8, 47, 'Catering', 'Catering · Bengaluru', 'Bengaluru', 85000, false, '["2026-12-04","2026-12-09"]', '1 hr', 88, 'Curated artisanal menus, live cocktail bars, and executive conference dining.'),
  ('prov-grandspace', 'GrandSpace Staging & Venues', true, 4.8, 39, 'Venues', 'Venues · Bengaluru', 'Bengaluru', 110000, true, '["2026-12-04","2026-12-10"]', '4 hrs', 70, 'Bespoke conference pavilions, acoustic room partition systems, and heavy power distribution.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.quotes (id, request_id, provider_name, client_name, is_saved_partner, base_price, gst_amount, total_price, deposit_amount, inclusions_text, proposed_date, proposed_time, requires_admin_approval, status, badge_label) VALUES
  ('q-northwind', 'req-briefing-av-80', 'Northwind Events', 'Harbor Legal', true, 152000, 27360, 179360, 89680, 'Includes technician', 'Dec 4', '13:00 – 17:00', false, 'available', 'Saved partner'),
  ('q-signal', 'req-briefing-av-80', 'Signal AV Co.', 'Harbor Legal', false, 132000, 23760, 155760, 77880, 'Technician extra', 'Dec 4', '14:00 – 18:00', false, 'available', 'Compare'),
  ('q-clearstage', 'req-briefing-av-80', 'Clearstage', 'Harbor Legal', false, 184000, 33120, 217120, 108560, 'Includes technician', 'Dec 5', '10:00 – 14:00', false, 'available', 'Time differs')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.conflicts (id, date_string, item_a, item_b, overlap_minutes, overlap_start, overlap_end, resolved) VALUES
  ('conf-dec15', '2026-12-15', '{"id":"internal-rehearsal","title":"Rehearsal — Keynote","type":"internal","startTime":"12:00","endTime":"13:00","location":"Hall B","owner":"JD","statusText":"internal booking"}', '{"id":"req-catering-dec15","title":"Catering delivery","type":"request","startTime":"11:30","endTime":"12:45","location":"Fork & Flame","owner":"Fork & Flame","code":"REQ-2052","statusText":"response, not yet booked"}', 45, '12:00', '12:45', false),
  ('conf-nov18', '2026-11-18', '{"id":"b-init-1","title":"Venue A - Sound Stage Booking","type":"booking","startTime":"10:00","endTime":"11:00","location":"Main Sound Stage","owner":"Venue A","code":"BK-1001","statusText":"confirmed"}', '{"id":"req-sound-nov18","title":"Acoustic Calibration Session","type":"request","startTime":"10:30","endTime":"11:30","location":"Stage B","owner":"SoundMaster","code":"REQ-2044","statusText":"awaiting confirmation"}', 30, '10:30', '11:00', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.invoices (id, mode, party_name, event_name, due_date, amount, status, notes, created_at_label) VALUES
  ('#1042', 'receivable', 'Delta Freight', 'Site visit', 'Nov 15', 152000, 'overdue', 'Commercial AV site inspection', 'Nov 01, 2026'),
  ('#1045', 'receivable', 'Orion Labs', 'Offsite setup', 'Nov 30', 236000, 'sent', 'Technical direction & stage lighting', 'Nov 18, 2026'),
  ('#1046', 'receivable', 'Harbor Legal', 'AV setup (deposit)', 'Nov 22', 76000, 'paid', '50% deposit for Dec 4 client briefing', 'Nov 20, 2026'),
  ('#1047', 'receivable', 'Kestrel Group', 'Launch AV', 'Dec 8', 112000, 'draft', 'Product launch wireless audio suite', 'Nov 22, 2026'),
  ('#PAY-301', 'payable', 'LightPro Cinema', 'Lighting gear rental', 'Nov 28', 48000, 'sent', 'Fresnel & LED stage floodlights', 'Nov 14, 2026'),
  ('#PAY-298', 'payable', 'Grand Gourmet Bar', 'Catering deposit', 'Nov 10', 76000, 'paid', 'Offsite lunch catering for 80 attendees', 'Nov 02, 2026'),
  ('#PAY-305', 'payable', 'SoundMaster Audio', 'PA system backup', 'Dec 02', 32000, 'draft', 'Subwoofers and line array rigging', 'Nov 21, 2026')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.message_threads (id, contact_name, context_title, context_link_text, context_route, category, unread_count, status_badge, status_style) VALUES
  ('th-harbor-legal', 'Harbor Legal', 'Client briefing AV setup', 'Linked to: Client briefing AV setup · Dec 4', '/(auth)/event-detail', 'Events', 2, 'Confirmed', 'confirmed'),
  ('th-kestrel-group', 'Kestrel Group', 'Launch AV · Quote sent', 'Linked to: Product launch AV, Kestrel · Nov 24', '/(auth)/quote-form', 'Requests', 0, 'Quote sent', 'pending'),
  ('th-orion-labs', 'Orion Labs', 'Reschedule proposed', 'Linked to: Stage & Lighting walkthrough · Nov 25', '/(auth)/calendar', 'Events', 0, 'Reschedule proposed', 'warning'),
  ('th-delta-freight', 'Delta Freight', 'Invoice #1042', 'Linked to: Invoice #1042 · Overdue', '/(admin)/billing', 'Requests', 0, 'Invoice #1042', 'danger')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.thread_messages (id, thread_id, sender_name, is_you, timestamp_label, text, attachment) VALUES
  ('msg-hl-1', 'th-harbor-legal', 'Harbor Legal', false, 'Nov 22 · 14:10', 'Hi, can you confirm power requirements for the two mics and projector?', NULL),
  ('msg-hl-2', 'th-harbor-legal', 'Northwind Events', true, 'Nov 22 · 14:20', 'Yes. We bring our own power strips. One standard socket near the stage is enough.', NULL),
  ('msg-hl-3', 'th-harbor-legal', 'Harbor Legal', false, 'Nov 22 · 14:25', 'Great. Sharing the venue plan now.', NULL),
  ('msg-kg-1', 'th-kestrel-group', 'Kestrel Group', false, 'Nov 21 · 09:30', 'Can you provide dual wireless handheld mics and a lavalier set?', NULL),
  ('msg-ol-1', 'th-orion-labs', 'Orion Labs', false, 'Nov 20 · 16:45', 'We proposed moving the walkthrough to Nov 25 at 15:00. Does that time work for your team?', NULL),
  ('msg-df-1', 'th-delta-freight', 'Delta Freight', false, 'Nov 18 · 10:00', 'Our finance department has queued invoice #1042 (₹1,52,000) for payment release.', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.notifications (id, title, subtitle, timestamp_label, date_group, category, action_type, action_label, is_actionable, is_unread, target_route) VALUES
  ('notif-1', 'New request matching you: AV setup, 80 guests', 'Harbor Legal · Dec 4 · budget ₹1,20,000 – ₹2,00,000', '9:30', 'Today', 'request', 'send_quote', 'Send quote', true, true, '/quote-form'),
  ('notif-2', 'Reschedule proposed', 'Orion Labs moved Catering Tasting to Nov 26, 2 pm', '9:05', 'Today', 'events', 'review', 'Review', true, true, '/calendar'),
  ('notif-3', 'New message from Harbor Legal', 'Can you confirm power requirements?', '8:40', 'Today', 'messages', 'reply', 'Reply', true, true, '/messages'),
  ('notif-4', 'Quote accepted: Client briefing AV setup', 'Deposit of ₹76,000 received', '17:12', 'Yesterday', 'payments', 'confirmed', 'Confirmed', false, true, '/event-detail'),
  ('notif-5', 'Invoice #1042 is overdue', 'Delta Freight · ₹1,52,000', '09:00', 'Yesterday', 'payments', 'overdue', 'Overdue', true, true, '/payments')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.map_locations (id, title, client, category, date, day_label, start_time, end_time, venue_name, address, city, lat, lng, map_x, map_y, status, icon, phone, notes, estimated_drive_time, distance_km) VALUES
  ('loc-1', 'Offsite Stage & AV Setup', 'Orion Labs', 'Audiovisual (AV)', '2026-11-23', 'Mon 23', '09:00', '12:00', 'Indiranagar Club Hall', '100 Feet Road, HAL 2nd Stage, Indiranagar', 'Bengaluru', 12.9719, 77.6412, 42, 38, 'confirmed', '🎪', '+91 98450 12345', 'Enter via Gate 2 for equipment loading ramp.', '15 mins', 4.2),
  ('loc-2', 'Product Launch Audio Rigging', 'Kestrel Group', 'Sound & Lighting', '2026-11-24', 'Tue 24', '14:00', '17:00', 'The Leela Palace Convention', 'Old Airport Road, Kodihalli', 'Bengaluru', 12.9606, 77.6484, 58, 48, 'pending', '🎤', '+91 98765 43210', 'Wireless microphone testing and main stage sound check.', '22 mins', 6.8),
  ('loc-3', 'Site Inspection & Acoustic Check', 'Delta Freight', 'Planning & Strategy', '2026-11-25', 'Wed 25', '11:00', '13:00', 'Logistics Park Auditorium', 'Koramangala 4th Block, 80 Feet Road', 'Bengaluru', 12.9352, 77.6245, 35, 65, 'confirmed', '🏢', '+91 91234 56789', 'Meet site supervisor Mr. Rao at the main reception desk.', '18 mins', 5.1),
  ('loc-4', 'Corporate Catering Tasting', 'Orion Labs', 'Catering Services', '2026-11-26', 'Thu 26', '14:00', '16:00', 'Grand Gourmet Dining Suite', 'MG Road, Central Business District (CBD)', 'Bengaluru', 12.9754, 77.6066, 25, 32, 'confirmed', '🍽️', '+91 98800 11223', 'Menu walkthrough with corporate team for 200 pax banquet.', '12 mins', 3.0),
  ('loc-5', 'Summit Registration Kiosks', 'Conf. Co.', 'Registration & Ops', '2026-11-27', 'Fri 27', '09:00', '13:00', 'BIEC Exhibition Centre - Hall 3', 'Tumkur Road, Madavara Post', 'Bengaluru', 13.0631, 77.4764, 78, 20, 'confirmed', '📋', '+91 97410 99887', 'Badge printing desks and queue stanchion setup.', '45 mins', 18.5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.referrals (id, user_id, referred_email, referral_code, status, reward_rate, credits_awarded) VALUES
  ('ref-1', 'user-001', 'events@harborlegal.in', 'USER-001-VIP1', 'converted', 0.05, 7600),
  ('ref-2', 'user-002', 'audio@kestrelgroup.com', 'USER-002-PRO2', 'pending', 0.10, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_team_members (id, name, email, role, last_active, status) VALUES
  ('tm-1', 'Meera K.', 'meera@northwindevents.in', 'Owner', 'Online now', 'Active'),
  ('tm-2', 'Rahul M.', 'rahul@northwindevents.in', 'Manager', '14 mins ago', 'Active'),
  ('tm-3', 'Anita D.', 'anita@northwindevents.in', 'Scheduler', '2 hours ago', 'Active'),
  ('tm-4', 'Priya S.', 'priya@northwindevents.in', 'Finance', 'Yesterday', 'Active'),
  ('tm-5', 'Karthik R.', 'karthik@northwindevents.in', 'Scheduler', 'Invited Nov 14', 'Invited')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_activity_logs (id, member, action, time_label, category) VALUES
  ('act-1', 'Rahul M.', 'accepted a booking: Launch AV, Kestrel Group', '9:12', 'Booking'),
  ('act-2', 'Meera K.', 'Changed Anita D. from Manager to Scheduler', 'Yesterday', 'Permissions'),
  ('act-3', 'Priya S.', 'Marked Invoice #1046 (Harbor Legal) as Paid', 'Nov 22', 'Payment')
ON CONFLICT (id) DO NOTHING;
