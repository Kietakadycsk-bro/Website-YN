-- =============================================================================
-- Personal Itinerary & Public Schedule Website
-- Migration: 001_initial_schema.sql
-- =============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. USERS TABLE (Synced with auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger to automatically create profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.users.full_name);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. SCHEDULES TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  slug TEXT UNIQUE NOT NULL,
  cover_image TEXT,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schedules_user_id ON public.schedules(user_id);
CREATE INDEX IF NOT EXISTS idx_schedules_slug ON public.schedules(slug);
CREATE INDEX IF NOT EXISTS idx_schedules_visibility ON public.schedules(visibility);

-- Trigger to update updated_at automatically
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_schedules_updated_at ON public.schedules;
CREATE TRIGGER trg_schedules_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. EVENTS TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES public.schedules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  location TEXT,
  google_maps_url TEXT,
  category TEXT NOT NULL DEFAULT 'work',
  color TEXT NOT NULL DEFAULT '#1E3A8A',
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_event_time_order CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_events_schedule_date ON public.events(schedule_id, event_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON public.events(category);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- USERS: Owner-only read/update (never expose user PII publicly)
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- SCHEDULES: Owner full CRUD + Public read when visibility = 'public'
DROP POLICY IF EXISTS "Owners can view own schedules" ON public.schedules;
CREATE POLICY "Owners can view own schedules"
  ON public.schedules FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can view public schedules" ON public.schedules;
CREATE POLICY "Public can view public schedules"
  ON public.schedules FOR SELECT
  USING (visibility = 'public');

DROP POLICY IF EXISTS "Owners can insert own schedules" ON public.schedules;
CREATE POLICY "Owners can insert own schedules"
  ON public.schedules FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owners can update own schedules" ON public.schedules;
CREATE POLICY "Owners can update own schedules"
  ON public.schedules FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owners can delete own schedules" ON public.schedules;
CREATE POLICY "Owners can delete own schedules"
  ON public.schedules FOR DELETE
  USING (auth.uid() = user_id);

-- EVENTS: Owner full CRUD via parent schedule + Public read when parent schedule is public
DROP POLICY IF EXISTS "Owners can view own events" ON public.events;
CREATE POLICY "Owners can view own events"
  ON public.events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Public can view events of public schedules" ON public.events;
CREATE POLICY "Public can view events of public schedules"
  ON public.events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.visibility = 'public'
    )
  );

DROP POLICY IF EXISTS "Owners can insert events into own schedules" ON public.events;
CREATE POLICY "Owners can insert events into own schedules"
  ON public.events FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can update events in own schedules" ON public.events;
CREATE POLICY "Owners can update events in own schedules"
  ON public.events FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can delete events in own schedules" ON public.events;
CREATE POLICY "Owners can delete events in own schedules"
  ON public.events FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 5. STORAGE BUCKET FOR EVENT & SCHEDULE IMAGES
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('schedule-media', 'schedule-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read access for schedule-media" ON storage.objects;
CREATE POLICY "Public read access for schedule-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'schedule-media');

DROP POLICY IF EXISTS "Authenticated users can upload to own folder" ON storage.objects;
CREATE POLICY "Authenticated users can upload to own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'schedule-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own media" ON storage.objects;
CREATE POLICY "Users can delete own media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'schedule-media'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
