import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { taskService, type TaskFormInput } from '@/services/taskService';
import type { TaskItem } from '@/types/database';
import { getTodayHoChiMinh } from '@/utils/timezone';

export function useTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await taskService.listTasks(user.id);
      const todayISO = getTodayHoChiMinh();
      // Compute overdue status dynamically if deadline passed and not completed
      const normalized = data.map((t) => {
        if (t.status !== 'completed' && t.deadline && t.deadline < todayISO) {
          return { ...t, status: 'overdue' as const };
        }
        return t;
      });
      setTasks(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách công việc.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const createTask = async (input: TaskFormInput) => {
    if (!user) throw new Error('Vui lòng đăng nhập để tạo công việc.');
    const created = await taskService.createTask(user.id, input);
    setTasks((prev) => [created, ...prev]);
    return created;
  };

  const updateTask = async (
    id: string,
    patch: Partial<TaskFormInput> & { linked_event_id?: string | null }
  ) => {
    if (!user) throw new Error('Vui lòng đăng nhập để cập nhật công việc.');
    const updated = await taskService.updateTask(id, user.id, patch);
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  };

  const deleteTask = async (id: string) => {
    if (!user) throw new Error('Vui lòng đăng nhập để xóa công việc.');
    await taskService.deleteTask(id, user.id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return {
    tasks,
    loading,
    error,
    refreshTasks: fetchTasks,
    createTask,
    updateTask,
    deleteTask,
  };
}
