import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { scheduleService, type CreateScheduleInput } from '@/services/scheduleService';
import type { Schedule } from '@/types/database';

export function useSchedules() {
  const { user, isAdmin } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedules = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setSchedules([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await scheduleService.listMySchedules(user.id, isAdmin);
      setSchedules(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách lịch trình.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const createSchedule = async (
    input: Omit<CreateScheduleInput, 'user_id'>
  ): Promise<Schedule> => {
    if (!user) throw new Error('Bạn cần đăng nhập để tạo lịch trình.');
    const created = await scheduleService.createSchedule({
      ...input,
      user_id: user.id,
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
