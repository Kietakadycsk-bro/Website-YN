-- =============================================================================
-- Migration: 003_event_visibility.sql
-- Thêm quyền hiển thị riêng cho từng sự kiện ('public' | 'private')
-- =============================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'public'
  CHECK (visibility IN ('public', 'private'));

CREATE INDEX IF NOT EXISTS idx_events_visibility ON public.events(visibility);

-- Cập nhật RLS: Khách công khai chỉ xem được sự kiện có visibility = 'public'
-- nằm trong lịch trình có visibility = 'public'
DROP POLICY IF EXISTS "Public can view events of public schedules" ON public.events;
CREATE POLICY "Public can view events of public schedules"
  ON public.events FOR SELECT
  USING (
    events.visibility = 'public'
    AND EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.visibility = 'public'
    )
  );
