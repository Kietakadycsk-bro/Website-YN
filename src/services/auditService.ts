import { supabase } from './supabase';
import type { ActivityLog } from '@/types/database';

export const auditService = {
  async logActivity(input: {
    schedule_id: string;
    event_id?: string | null;
    action: string;
    actor_id?: string | null;
    actor_name: string;
    summary: string;
  }): Promise<void> {
    try {
      await supabase.from('activity_logs').insert({
        schedule_id: input.schedule_id,
        event_id: input.event_id ?? null,
        action: input.action,
        actor_id: input.actor_id ?? null,
        actor_name: input.actor_name,
        summary: input.summary,
      });
    } catch {
      // Non-blocking: do not fail main mutation if audit table is not yet migrated
    }
  },

  async listLogsForSchedule(scheduleId: string): Promise<ActivityLog[]> {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .eq('schedule_id', scheduleId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) return [];
    return (data ?? []) as ActivityLog[];
  },

  async listLogsForEvent(eventId: string): Promise<ActivityLog[]> {
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(15);

    if (error) return [];
    return (data ?? []) as ActivityLog[];
  },
};
