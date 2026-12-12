-- Phase 1–4 Calendar Integration, Private Feeds, Web Push & Smart Reminder Ladder
-- Safe idempotent migration for public.bookings and new reminder/push tables

-- 1. Extend bookings with UTC timestamps, IANA time zone, stable ICS UID, SEQUENCE & organizer/checklist fields
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS time_zone TEXT NOT NULL DEFAULT 'Asia/Kolkata';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS start_at_utc TIMESTAMPTZ;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS end_at_utc TIMESTAMPTZ;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS ics_uid TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS sequence INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS organizer_name TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS organizer_email TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS checklist JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS muted_reminders BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE public.bookings
SET ics_uid = 'booking-' || id || '@keystoneeventmgr.app'
WHERE ics_uid IS NULL;

-- 2. Private per-user Calendar Subscription Tokens (Phase 2)
CREATE TABLE IF NOT EXISTS public.calendar_feed_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_calendar_feed_tokens_user ON public.calendar_feed_tokens(user_id);

-- 3. Web Push Subscriptions (Phase 3)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON public.push_subscriptions(user_id);

-- 4. Saved Location Travel Times & Buffers (Phase 4)
CREATE TABLE IF NOT EXISTS public.saved_locations_travel (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  location_name TEXT NOT NULL,
  travel_minutes INTEGER NOT NULL DEFAULT 30,
  buffer_minutes INTEGER NOT NULL DEFAULT 15,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, location_name)
);

-- 5. Scheduled Reminders & Delivery Logs (Phase 4)
CREATE TABLE IF NOT EXISTS public.scheduled_reminders (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  step_type TEXT NOT NULL CHECK (step_type IN ('day_before', 'morning_digest', 'leave_by', 'ten_min_followup')),
  channel TEXT NOT NULL CHECK (channel IN ('push', 'email')),
  scheduled_at_utc TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'cancelled', 'acknowledged', 'failed')) DEFAULT 'pending',
  idempotency_key TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_scheduled_reminders_due ON public.scheduled_reminders(status, scheduled_at_utc);
CREATE INDEX IF NOT EXISTS idx_scheduled_reminders_booking ON public.scheduled_reminders(booking_id);

CREATE TABLE IF NOT EXISTS public.reminder_delivery_logs (
  id TEXT PRIMARY KEY,
  reminder_id TEXT NOT NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL,
  provider_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
