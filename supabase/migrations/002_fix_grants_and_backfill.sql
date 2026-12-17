-- =============================================================================
-- Khắc phục lỗi permission denied & đồng bộ user đã đăng ký trước khi chạy migration
-- Chạy đoạn SQL này trong Supabase SQL Editor
-- =============================================================================

-- 1. Cấp quyền schema & bảng cho role authenticated và anon
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, UPDATE ON public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedules TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;

-- Khách chưa đăng nhập chỉ có quyền SELECT (RLS sẽ lọc chỉ cho xem lịch trình public)
GRANT SELECT ON public.schedules TO anon;
GRANT SELECT ON public.events TO anon;

-- 2. Đồng bộ các tài khoản đã đăng ký trước đó vào bảng public.users
INSERT INTO public.users (id, email, full_name, avatar_url)
SELECT
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)),
  au.raw_user_meta_data->>'avatar_url'
FROM auth.users au
ON CONFLICT (id) DO NOTHING;
