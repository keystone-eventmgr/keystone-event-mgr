-- =============================================================================
-- Event Manager App — Master Admin & Partner Admin Categories / Sub-categories
-- Target Project: https://hcuohuhvrmrhhhaarkir.supabase.co
-- Run this idempotent migration in Supabase SQL Editor.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.service_categories (
  id TEXT PRIMARY KEY,
  scope TEXT CHECK (scope IN ('master', 'partner')) NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'platform',
  key TEXT NOT NULL,
  title TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '📁',
  description TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.service_subcategories (
  id TEXT PRIMARY KEY,
  category_id TEXT REFERENCES public.service_categories(id) ON DELETE CASCADE NOT NULL,
  scope TEXT CHECK (scope IN ('master', 'partner')) NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'platform',
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  default_budget NUMERIC NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_subcategories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Workspace full access on service_categories" ON public.service_categories;
CREATE POLICY "Workspace full access on service_categories"
  ON public.service_categories FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Workspace full access on service_subcategories" ON public.service_subcategories;
CREATE POLICY "Workspace full access on service_subcategories"
  ON public.service_subcategories FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_service_categories_scope ON public.service_categories(scope, owner_id);
CREATE INDEX IF NOT EXISTS idx_service_subcategories_category ON public.service_subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_service_subcategories_scope ON public.service_subcategories(scope, owner_id);

-- =============================================================================
-- MASTER ADMIN SEED CATEGORIES (8 Global Industry Categories)
-- =============================================================================
INSERT INTO public.service_categories (id, scope, owner_id, key, title, icon, description, is_active, sort_order) VALUES
  ('mcat-planning', 'master', 'platform', 'planning', 'Planning & Strategy', '🎯', 'Global Planning & Strategy standards & service taxonomy (5 sub-categories).', true, 1),
  ('mcat-venue', 'master', 'platform', 'venue', 'Venue & Facilities', '🏛️', 'Global Venue & Facilities standards & service taxonomy (6 sub-categories).', true, 2),
  ('mcat-catering', 'master', 'platform', 'catering', 'Catering & Hospitality', '🍽️', 'Global Catering & Hospitality standards & service taxonomy (4 sub-categories).', true, 3),
  ('mcat-technical', 'master', 'platform', 'technical', 'Technical & Audiovisual', '⚡', 'Global Technical & Audiovisual standards & service taxonomy (5 sub-categories).', true, 4),
  ('mcat-entertainment', 'master', 'platform', 'entertainment', 'Entertainment & Content', '🎭', 'Global Entertainment & Content standards & service taxonomy (4 sub-categories).', true, 5),
  ('mcat-registration', 'master', 'platform', 'registration', 'Registration & Operations', '📋', 'Global Registration & Operations standards & service taxonomy (5 sub-categories).', true, 6),
  ('mcat-marketing', 'master', 'platform', 'marketing', 'Marketing & Sponsorship', '📢', 'Global Marketing & Sponsorship standards & service taxonomy (3 sub-categories).', true, 7),
  ('mcat-post_event', 'master', 'platform', 'post_event', 'Post-Event', '🏁', 'Global Post-Event standards & service taxonomy (2 sub-categories).', true, 8)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- MASTER ADMIN SEED SUB-CATEGORIES (34 Global Service Sub-categories)
-- =============================================================================
INSERT INTO public.service_subcategories (id, category_id, scope, owner_id, name, description, default_budget, is_active) VALUES
  ('srv-plan-01', 'mcat-planning', 'master', 'platform', 'Event Planning', 'Scheduling, vendor coordination, timeline management, and milestone tracking.', 500, true),
  ('srv-plan-02', 'mcat-planning', 'master', 'platform', 'Budget & Cost Management', 'Financial planning, expense forecasting, invoice auditing, and cost control.', 350, true),
  ('srv-plan-03', 'mcat-planning', 'master', 'platform', 'Concept & Creative Direction', 'Theme formulation, visual identity, brand cohesion, and creative motifs.', 450, true),
  ('srv-plan-04', 'mcat-planning', 'master', 'platform', 'Event Insurance', 'Comprehensive general liability, property coverage, and cancellation protection.', 300, true),
  ('srv-plan-05', 'mcat-planning', 'master', 'platform', 'Risk Management', 'Safety planning, incident protocols, emergency evacuation, and compliance.', 400, true),
  ('srv-venue-01', 'mcat-venue', 'master', 'platform', 'Venue Management', 'Securing, contracting, liaisoning, and overseeing the physical location.', 600, true),
  ('srv-venue-02', 'mcat-venue', 'master', 'platform', 'Space Design & Layout', '2D/3D floor plans, seating arrangements, crowd flow, and stage placement.', 350, true),
  ('srv-venue-03', 'mcat-venue', 'master', 'platform', 'Decorations & Styling', 'Visual styling, floral arrangements, drapery, centerpiece setup, and ambiance.', 500, true),
  ('srv-venue-04', 'mcat-venue', 'master', 'platform', 'Signage & Branding', 'Wayfinding, vinyl wraps, entrance banners, and sponsor branding displays.', 250, true),
  ('srv-venue-05', 'mcat-venue', 'master', 'platform', 'Power & Electrical Services', 'Heavy duty wiring, backup generators, voltage balancing, and load management.', 450, true),
  ('srv-venue-06', 'mcat-venue', 'master', 'platform', 'Waste Management', 'Post-event cleanup, sorting, green waste recycling, and venue reclamation.', 200, true),
  ('srv-cat-01', 'mcat-catering', 'master', 'platform', 'Catering Services', 'Culinary preparation, plated dinners, buffet stations, hors d’oeuvres, and dietary options.', 800, true),
  ('srv-cat-02', 'mcat-catering', 'master', 'platform', 'Bar & Beverage Services', 'Licensed mixologists, cocktail bars, wine service, and premium non-alcoholic refreshments.', 400, true),
  ('srv-cat-03', 'mcat-catering', 'master', 'platform', 'Guest Management', 'Attendee hospitality, VIP lounge concierges, protocol escort, and personalized care.', 350, true),
  ('srv-cat-04', 'mcat-catering', 'master', 'platform', 'Travel & Accommodation', 'Hotel room block booking, shuttle coordination, and guest arrival logistics.', 500, true),
  ('srv-tech-01', 'mcat-technical', 'master', 'platform', 'Audiovisual (AV) Services', 'High-power PA systems, 4K projection, LED video walls, and switcher operation.', 650, true),
  ('srv-tech-02', 'mcat-technical', 'master', 'platform', 'Sound & Lighting', 'Acoustic engineering, wireless mic arrays, intelligent moving heads, and spotlighting.', 550, true),
  ('srv-tech-03', 'mcat-technical', 'master', 'platform', 'Technical Direction', 'Run-of-show execution, stage cueing, teleprompter control, and intercom orchestration.', 500, true),
  ('srv-tech-04', 'mcat-technical', 'master', 'platform', 'Live Streaming Services', 'Broadcast-grade multi-cam capture, RTMP encoding, hybrid attendee feeds, and recording.', 450, true),
  ('srv-tech-05', 'mcat-technical', 'master', 'platform', 'Equipment Rental', 'Staging risers, trussing, backline gear, microphone packages, and lighting rigs.', 600, true),
  ('srv-ent-01', 'mcat-entertainment', 'master', 'platform', 'Entertainment & Talent', 'Live bands, DJs, keynote speakers, master of ceremonies (MC), and specialty acts.', 750, true),
  ('srv-ent-02', 'mcat-entertainment', 'master', 'platform', 'Photography & Videography', 'Documentary style photography, cinematic highlight reels, drone shots, and rush edits.', 450, true),
  ('srv-ent-03', 'mcat-entertainment', 'master', 'platform', 'Content Creation', 'Vertical short-form video, event reels, motion graphics, and presentation decks.', 300, true),
  ('srv-ent-04', 'mcat-entertainment', 'master', 'platform', 'Social Media Management', 'Real-time social storytelling, community engagement, hashtag campaigns, and livestream clips.', 350, true),
  ('srv-reg-01', 'mcat-registration', 'master', 'platform', 'Registration & Check-in Services', 'QR fast pass check-in, on-demand badge printing, credential validation, and attendance tallies.', 300, true),
  ('srv-reg-02', 'mcat-registration', 'master', 'platform', 'Ticketing Services', 'Online ticket tiers, box office management, refund handling, and gate access scanners.', 350, true),
  ('srv-reg-03', 'mcat-registration', 'master', 'platform', 'Staffing & Human Resources', 'Ushers, brand ambassadors, stage hands, security personnel, and shift supervisors.', 500, true),
  ('srv-reg-04', 'mcat-registration', 'master', 'platform', 'Transportation & Logistics', 'Freight load-in/out, executive transport, golf cart shuttles, and freight tracking.', 450, true),
  ('srv-reg-05', 'mcat-registration', 'master', 'platform', 'Security Services', 'Licensed security guards, metal detection, crowd flow management, and perimeter monitoring.', 400, true),
  ('srv-mkt-01', 'mcat-marketing', 'master', 'platform', 'Event Marketing & Promotion', 'Multi-channel advertising, digital campaigns, email sequences, and press releases.', 450, true),
  ('srv-mkt-02', 'mcat-marketing', 'master', 'platform', 'Sponsorship Services', 'Sponsor prospectus authoring, booth package sales, activation oversight, and ROI metrics.', 500, true),
  ('srv-mkt-03', 'mcat-marketing', 'master', 'platform', 'Guest List Management', 'Attendee database maintenance, RSVP tracking, VIP confirmations, and reminder dispatches.', 250, true),
  ('srv-post-01', 'mcat-post_event', 'master', 'platform', 'Teardown & Demobilization', 'Structured load-out, staging dismantling, gear inventory checks, and venue hand-off.', 350, true),
  ('srv-post-02', 'mcat-post_event', 'master', 'platform', 'Event Evaluation', 'Post-event debrief, attendee survey analytics, budget reconciliation, and ROI report cards.', 250, true)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- PARTNER ADMIN SEED CATEGORIES & SUB-CATEGORIES (Northwind Events)
-- =============================================================================
INSERT INTO public.service_categories (id, scope, owner_id, key, title, icon, description, is_active, sort_order) VALUES
  ('pcat-av-packages', 'partner', 'user-001', 'partner_av_packages', 'Northwind Custom AV Packages', '🎛️', 'Turnkey Bengaluru conference & launch AV rigs curated by Northwind Events.', true, 1),
  ('pcat-stage-lighting', 'partner', 'user-001', 'partner_stage_lighting', 'Stage Rigging & Hybrid Production', '💡', 'Custom stage trusses, LED walls, and multi-camera live broadcast bundles.', true, 2),
  ('pcat-vip-hospitality', 'partner', 'user-001', 'partner_vip_hospitality', 'Corporate VIP Lounge Add-ons', '🥂', 'Preferred partner hospitality desks, check-in tablets, and concierge support.', true, 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.service_subcategories (id, category_id, scope, owner_id, name, description, default_budget, is_active) VALUES
  ('psub-01', 'pcat-av-packages', 'partner', 'user-001', '80-Guest Executive Briefing AV Kit', 'Laser projector, 2 Shure wireless mics, power strips & dedicated on-site technician.', 152000, true),
  ('psub-02', 'pcat-av-packages', 'partner', 'user-001', 'Townhall Wireless Audio Bundle', 'Dual PA array, 4 handheld mics, digital mixer, and acoustic soundcheck.', 96000, true),
  ('psub-03', 'pcat-stage-lighting', 'partner', 'user-001', '3x2m 4K LED Backdrop Wall', 'Modular P2.6 indoor LED panels with Novastar controller and SDI video routing.', 185000, true),
  ('psub-04', 'pcat-stage-lighting', 'partner', 'user-001', 'Multi-Cam Live Stream Rig', '3-camera HD/4K switching, dedicated bonded internet uplink & recording.', 115000, true),
  ('psub-05', 'pcat-vip-hospitality', 'partner', 'user-001', 'QR Fast-Pass Check-In Desk', '2 tablet kiosks, thermal badge printers, and bilingual hospitality host.', 48000, true)
ON CONFLICT (id) DO NOTHING;
