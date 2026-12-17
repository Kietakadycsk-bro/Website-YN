import { supabase } from './supabase';
import type { CalendarEvent, EventStatus } from '@/types/database';
import type { EventFormValues } from '@/types/calendar';
import { toVietnameseError } from '@/utils/errorMessages';

export const eventService = {
  async listEventsForUser(
    userId: string,
    startDate?: string,
    endDate?: string,
    isAdmin = false
  ): Promise<CalendarEvent[]> {
    let scheduleIds: string[] | null = null;
    if (!isAdmin) {
      const { data: schedules, error: schedError } = await supabase
        .from('schedules')
        .select('id')
        .eq('user_id', userId);

      if (schedError) throw new Error(toVietnameseError(schedError, 'Không thể kiểm tra danh sách lịch trình.'));
      scheduleIds = (schedules ?? []).map((s) => s.id);
      if (scheduleIds.length === 0) return [];
    }

    let query = supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (scheduleIds) query = query.in('schedule_id', scheduleIds);

    if (startDate) query = query.gte('event_date', startDate);
    if (endDate) query = query.lte('event_date', endDate);

    const { data, error } = await query;
    if (error) throw new Error(toVietnameseError(error, 'Không thể tải danh sách sự kiện.'));
    return (data ?? []) as CalendarEvent[];
  },

  async listEventsBySchedule(scheduleId: string): Promise<CalendarEvent[]> {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('schedule_id', scheduleId)
      .order('event_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải sự kiện của lịch trình.'));
    return (data ?? []) as CalendarEvent[];
  },

  async listPublicEventsBySchedule(scheduleId: string): Promise<CalendarEvent[]> {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('schedule_id', scheduleId)
      .eq('visibility', 'public')
      .order('event_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải sự kiện công khai.'));
    return (data ?? []) as CalendarEvent[];
  },

  async createEvent(userId: string, values: EventFormValues, isAdmin = false): Promise<CalendarEvent> {
    if (!isAdmin) {
      const { data: ownerCheck, error: checkErr } = await supabase
        .from('schedules')
        .select('id')
        .eq('id', values.schedule_id)
        .eq('user_id', userId)
        .maybeSingle();

      if (checkErr) throw new Error(toVietnameseError(checkErr, 'Không thể xác minh quyền sở hữu lịch trình.'));
      if (!ownerCheck) {
        throw new Error('Bạn không có quyền thêm sự kiện vào lịch trình này.');
      }
    }

    const { data, error } = await supabase
      .from('events')
      .insert({
        schedule_id: values.schedule_id,
        title: values.title.trim(),
        description: values.description.trim() || null,
        event_date: values.event_date,
        start_time: values.start_time,
        end_time: values.end_time,
        location: values.location.trim() || null,
        google_maps_url: values.google_maps_url.trim() || null,
        category: values.category,
        color: values.color,
        image_url: values.image_url.trim() || null,
        status: values.status,
        visibility: values.visibility,
      })
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tạo sự kiện mới.'));
    return data as CalendarEvent;
  },

  async updateEvent(
    eventId: string,
    userId: string,
    patch: Partial<EventFormValues> & { sort_order?: number },
    isAdmin = false
  ): Promise<CalendarEvent> {
    if (!isAdmin) {
      const { data: existing, error: fetchErr } = await supabase
        .from('events')
        .select('id, schedule_id, schedules!inner(user_id)')
        .eq('id', eventId)
        .maybeSingle();

      if (fetchErr) throw new Error(toVietnameseError(fetchErr, 'Không thể kiểm tra thông tin sự kiện.'));
      const ownerId = (existing as unknown as { schedules?: { user_id: string } } | null)?.schedules?.user_id;
      if (!existing || ownerId !== userId) {
        throw new Error('Bạn không có quyền chỉnh sửa sự kiện này.');
      }
    }

    const cleanPatch: Record<string, unknown> = { ...patch };
    if (typeof cleanPatch.title === 'string') cleanPatch.title = cleanPatch.title.trim();
    if (typeof cleanPatch.description === 'string') {
      cleanPatch.description = cleanPatch.description.trim() || null;
    }
    if (typeof cleanPatch.location === 'string') {
      cleanPatch.location = cleanPatch.location.trim() || null;
    }
    if (typeof cleanPatch.google_maps_url === 'string') {
      cleanPatch.google_maps_url = cleanPatch.google_maps_url.trim() || null;
    }
    if (typeof cleanPatch.image_url === 'string') {
      cleanPatch.image_url = cleanPatch.image_url.trim() || null;
    }

    const { data, error } = await supabase
      .from('events')
      .update(cleanPatch)
      .eq('id', eventId)
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể cập nhật sự kiện.'));
    return data as CalendarEvent;
  },

  async updateEventStatus(eventId: string, userId: string, status: EventStatus): Promise<CalendarEvent> {
    return this.updateEvent(eventId, userId, { status });
  },

  async deleteEvent(eventId: string, userId: string, isAdmin = false): Promise<void> {
    if (!isAdmin) {
      const { data: existing, error: fetchErr } = await supabase
        .from('events')
        .select('id, schedules!inner(user_id)')
        .eq('id', eventId)
        .maybeSingle();

      if (fetchErr) throw new Error(toVietnameseError(fetchErr, 'Không thể kiểm tra thông tin sự kiện.'));
      const ownerId = (existing as unknown as { schedules?: { user_id: string } } | null)?.schedules?.user_id;
      if (!existing || ownerId !== userId) {
        throw new Error('Bạn không có quyền xóa sự kiện này.');
      }
    }

    const { error } = await supabase.from('events').delete().eq('id', eventId);
    if (error) throw new Error(toVietnameseError(error, 'Không thể xóa sự kiện.'));
  },
};
