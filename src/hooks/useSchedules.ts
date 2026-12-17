import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { scheduleService, type CreateScheduleInput } from '@/services/scheduleService';
import { auditService } from '@/services/auditService';
import type { Schedule } from '@/types/database';

export function useSchedules() {
  const { user, profile } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actorName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  const fetchSchedules = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setSchedules([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await scheduleService.listVisibleSchedules();
      setSchedules(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách lịch trình.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules, user?.id]);

  const createSchedule = async (
    input: Omit<CreateScheduleInput, 'user_id' | 'creator_name'>
  ): Promise<Schedule> => {
    if (!user) throw new Error('Bạn cần đăng nhập để tạo lịch trình.');
    const created = await scheduleService.createSchedule({
      ...input,
      user_id: user.id,
      creator_name: actorName,
    });
    await auditService.logActivity({
      schedule_id: created.id,
      action: 'create_schedule',
      actor_id: user.id,
      actor_name: actorName,
      summary: `Tạo kế hoạch "${created.title}"`,
    });
    setSchedules((prev) => [created, ...prev]);
    return created;
  };

  return {
    schedules,
    loading,
    error,
    refreshSchedules: fetchSchedules,
    createSchedule,
  };
}
