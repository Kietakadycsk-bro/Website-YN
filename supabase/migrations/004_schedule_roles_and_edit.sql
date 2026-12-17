-- =============================================================================
-- Migration: 004_schedule_roles_and_edit.sql
-- Phân quyền chỉnh sửa lịch trình: Người tạo (owner) hoặc Admin
-- =============================================================================

-- 1. Thêm cột role vào bảng public.users
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'
  CHECK (role IN ('user', 'admin'));

-- 2. Hàm kiểm tra quyền Admin (SECURITY DEFINER để tránh đệ quy RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 3. Cập nhật RLS cho bảng schedules: Owner hoặc Admin
DROP POLICY IF EXISTS "Owners can view own schedules" ON public.schedules;
CREATE POLICY "Owners or admins can view schedules"
  ON public.schedules FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Owners can update own schedules" ON public.schedules;
CREATE POLICY "Owners or admins can update schedules"
  ON public.schedules FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Owners can delete own schedules" ON public.schedules;
CREATE POLICY "Owners or admins can delete schedules"
  ON public.schedules FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- 4. Cập nhật RLS cho bảng events: Owner của schedule hoặc Admin
DROP POLICY IF EXISTS "Owners can view own events" ON public.events;
CREATE POLICY "Owners or admins can view events"
  ON public.events FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can insert events into own schedules" ON public.events;
CREATE POLICY "Owners or admins can insert events"
  ON public.events FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can update events in own schedules" ON public.events;
CREATE POLICY "Owners or admins can update events"
  ON public.events FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can delete events in own schedules" ON public.events;
CREATE POLICY "Owners or admins can delete events"
  ON public.events FOR DELETE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.schedules s
      WHERE s.id = events.schedule_id AND s.user_id = auth.uid()
    )
  );

-- Lưu ý: Để cấp quyền Admin cho một tài khoản, chạy lệnh sau trong SQL Editor:
-- UPDATE public.users SET role = 'admin' WHERE email = 'email-cua-ban@example.com';
