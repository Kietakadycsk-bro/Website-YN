import { supabase } from './supabase';
import type { PriorityLevel, TaskItem, TaskStatus, TaskSubtask } from '@/types/database';
import { toVietnameseError } from '@/utils/errorMessages';

export interface TaskFormInput {
  title: string;
  description: string;
  deadline: string;
  priority: PriorityLevel;
  category: string;
  status: TaskStatus;
  estimated_minutes: number;
  subtasks: TaskSubtask[];
}

export const taskService = {
  async listTasks(ownerId: string): Promise<TaskItem[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải danh sách công việc.'));
    return (data ?? []) as TaskItem[];
  },

  async createTask(ownerId: string, input: TaskFormInput): Promise<TaskItem> {
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        owner_id: ownerId,
        title: input.title.trim(),
        description: input.description.trim() || null,
        deadline: input.deadline || null,
        priority: input.priority,
        category: input.category,
        status: input.status,
        estimated_minutes: input.estimated_minutes || 30,
        subtasks: input.subtasks,
      })
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tạo công việc mới.'));
    return data as TaskItem;
  },

  async updateTask(id: string, ownerId: string, patch: Partial<TaskFormInput> & { linked_event_id?: string | null }): Promise<TaskItem> {
    const { data, error } = await supabase
      .from('tasks')
      .update(patch)
      .eq('id', id)
      .eq('owner_id', ownerId)
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể cập nhật công việc.'));
    return data as TaskItem;
  },

  async deleteTask(id: string, ownerId: string): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('owner_id', ownerId);

    if (error) throw new Error(toVietnameseError(error, 'Không thể xóa công việc.'));
  },
};
