-- =============================================================================
-- Migration: 005_public_calendar_and_audit_logs.sql
-- 1. Lưu tên người tạo (creator_name) trên schedules & events (không lộ email)
-- 2. Tạo bảng activity_logs lưu lịch sử thay đổi lịch trình & sự kiện
-- =============================================================================

ALTER TABLE public.schedules
  ADD COLUMN IF NOT EXISTS creator_name TEXT;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS creator_name TEXT;

-- Backfill creator_name từ public.users cho dữ liệu cũ
UPDATE public.schedules s
SET creator_name = COALESCE(u.full_name, split_part(u.email, '@', 1))
FROM public.users u
WHERE s.user_id = u.id AND s.creator_name IS NULL;

UPDATE public.events e
SET creator_name = s.creator_name
FROM public.schedules s
WHERE e.schedule_id = s.id AND e.creator_name IS NULL;

-- Bảng lịch sử thay đổi
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES public.schedules(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_schedule ON public.activity_logs(schedule_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_event ON public.activity_logs(event_id, created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.activity_logs TO anon;
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;

-- Khách công khai & người dùng được xem log của các lịch trình công khai
DROP POLICY IF EXISTS "Public can view logs of public schedules" ON public.activity_logs;
CREATE POLICY "Public can view logs of public schedules"
  ON public.activity_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = activity_logs.schedule_id AND s.visibility = 'public'
    )
  );

-- Chủ sở hữu hoặc Admin được xem log của mọi lịch trình thuộc quyền quản lý
DROP POLICY IF EXISTS "Owners or admins can view logs" ON public.activity_logs;
CREATE POLICY "Owners or admins can view logs"
  ON public.activity_logs FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = activity_logs.schedule_id AND s.user_id = auth.uid()
    )
  );

-- Chỉ chủ sở hữu lịch trình hoặc Admin mới được ghi log
DROP POLICY IF EXISTS "Owners or admins can insert logs" ON public.activity_logs;
CREATE POLICY "Owners or admins can insert logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = activity_logs.schedule_id AND s.user_id = auth.uid()
    )
  );
