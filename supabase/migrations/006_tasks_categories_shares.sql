-- =============================================================================
-- Migration: 006_tasks_categories_shares.sql
-- Module C (Recurrence & Priority), Module D (Tasks), Module E (Categories), Module F (Secure Share Links)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EVENTS ENHANCEMENTS (Priority, All-day, Recurrence Group)
-- -----------------------------------------------------------------------------
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'medium'
  CHECK (priority IN ('low', 'medium', 'high'));

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS is_all_day BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS recurrence_group_id UUID;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT;

CREATE INDEX IF NOT EXISTS idx_events_recurrence_group ON public.events(recurrence_group_id);

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'tag',
  color TEXT NOT NULL DEFAULT '#183153',
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_owner ON public.categories(owner_id);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;

DROP POLICY IF EXISTS "Owners or admins can manage categories" ON public.categories;
CREATE POLICY "Owners or admins can manage categories"
  ON public.categories FOR ALL
  USING (auth.uid() = owner_id OR public.is_admin())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. TASKS TABLE (Module D)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  deadline DATE,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  category TEXT NOT NULL DEFAULT 'work',
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'overdue')),
  estimated_minutes INTEGER NOT NULL DEFAULT 30,
  subtasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  linked_event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_owner_status ON public.tasks(owner_id, status, deadline);

DROP TRIGGER IF EXISTS trg_tasks_updated_at ON public.tasks;
CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;

DROP POLICY IF EXISTS "Owners or admins can manage tasks" ON public.tasks;
CREATE POLICY "Owners or admins can manage tasks"
  ON public.tasks FOR ALL
  USING (auth.uid() = owner_id OR public.is_admin())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. SHARE LINKS TABLE & SECURE TOKEN RPC (Module F)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  schedule_id UUID REFERENCES public.schedules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  scope TEXT NOT NULL DEFAULT 'all' CHECK (scope IN ('all', 'range', 'categories')),
  start_date DATE,
  end_date DATE,
  categories TEXT[] DEFAULT '{}',
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_share_links_token ON public.share_links(token);
CREATE INDEX IF NOT EXISTS idx_share_links_owner ON public.share_links(owner_id);

DROP TRIGGER IF EXISTS trg_share_links_updated_at ON public.share_links;
CREATE TRIGGER trg_share_links_updated_at
  BEFORE UPDATE ON public.share_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.share_links ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.share_links TO authenticated;

DROP POLICY IF EXISTS "Owners or admins can manage share_links" ON public.share_links;
CREATE POLICY "Owners or admins can manage share_links"
  ON public.share_links FOR ALL
  USING (auth.uid() = owner_id OR public.is_admin())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin());

-- Public RPC to fetch ONLY scoped, non-expired, non-revoked public events without exposing PII
CREATE OR REPLACE FUNCTION public.get_shared_schedule_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_link public.share_links%ROWTYPE;
  v_events JSONB;
BEGIN
  SELECT * INTO v_link
  FROM public.share_links
  WHERE token = p_token
    AND is_active = true
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > now())
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(ev_row ORDER BY ev_row.event_date, ev_row.start_time), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT
      e.id,
      e.title,
      e.description,
      e.event_date,
      e.start_time,
      e.end_time,
      e.location,
      e.google_maps_url,
      e.category,
      e.color,
      e.status,
      e.priority,
      e.is_all_day
    FROM public.events e
    JOIN public.schedules s ON s.id = e.schedule_id
    WHERE s.user_id = v_link.owner_id
      AND (v_link.schedule_id IS NULL OR e.schedule_id = v_link.schedule_id)
      AND COALESCE(e.visibility, 'public') = 'public'
      AND (
        v_link.scope = 'all'
        OR (
          v_link.scope = 'range'
          AND (v_link.start_date IS NULL OR e.event_date >= v_link.start_date)
          AND (v_link.end_date IS NULL OR e.event_date <= v_link.end_date)
        )
        OR (
          v_link.scope = 'categories'
          AND e.category = ANY(v_link.categories)
        )
      )
  ) ev_row;

  RETURN jsonb_build_object(
    'title', v_link.title,
    'scope', v_link.scope,
    'start_date', v_link.start_date,
    'end_date', v_link.end_date,
    'expires_at', v_link.expires_at,
    'events', v_events
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_schedule_by_token(TEXT) TO anon, authenticated;
