import { supabase } from './supabase';
import type { Schedule, ScheduleVisibility } from '@/types/database';
import { slugifyTitle } from '@/utils/validation';
import { toVietnameseError } from '@/utils/errorMessages';

export interface CreateScheduleInput {
  user_id: string;
  creator_name?: string;
  title: string;
  description?: string;
  slug?: string;
  cover_image?: string | null;
  visibility?: ScheduleVisibility;
}

export interface UpdateScheduleInput {
  title?: string;
  description?: string | null;
  slug?: string;
  cover_image?: string | null;
  visibility?: ScheduleVisibility;
}

export const scheduleService = {
  /**
   * Lists all schedules visible to the current user (or anonymous guest via RLS).
   * RLS ensures guests see only `visibility = 'public'`, owners see public + their private, admins see all.
   */
  async listVisibleSchedules(): Promise<Schedule[]> {
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải danh sách lịch trình.'));
    return (data ?? []) as Schedule[];
  },

  async getScheduleById(id: string): Promise<Schedule | null> {
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải thông tin lịch trình.'));
    return data as Schedule | null;
  },

  async getPublicScheduleBySlug(slug: string): Promise<Schedule | null> {
    const { data, error } = await supabase
      .from('schedules')
      .select('id, user_id, title, description, slug, cover_image, visibility, created_at, updated_at')
      .eq('slug', slug)
      .eq('visibility', 'public')
      .maybeSingle();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tải lịch trình công khai.'));
    return data as Schedule | null;
  },

  async createSchedule(input: CreateScheduleInput): Promise<Schedule> {
    const baseSlug = slugifyTitle(input.slug?.trim() || input.title) || 'schedule';
    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const finalSlug = input.slug?.trim() ? baseSlug : `${baseSlug}-${uniqueSuffix}`;

    const { data, error } = await supabase
      .from('schedules')
      .insert({
        user_id: input.user_id,
        creator_name: input.creator_name || null,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        slug: finalSlug,
        cover_image: input.cover_image || null,
        visibility: input.visibility ?? 'private',
      })
      .select()
      .single();

    if (error) throw new Error(toVietnameseError(error, 'Không thể tạo lịch trình mới.'));
    return data as Schedule;
  },

  async updateSchedule(
    id: string,
    userId: string,
    input: UpdateScheduleInput,
    isAdmin = false
  ): Promise<Schedule> {
    let query = supabase
      .from('schedules')
      .update(input)
      .eq('id', id);

    if (!isAdmin) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.select().single();
    if (error) throw new Error(toVietnameseError(error, 'Không thể cập nhật lịch trình.'));
    return data as Schedule;
  },

  async deleteSchedule(id: string, userId: string, isAdmin = false): Promise<void> {
    let query = supabase
      .from('schedules')
      .delete()
      .eq('id', id);

    if (!isAdmin) {
      query = query.eq('user_id', userId);
    }

    const { error } = await query;
    if (error) throw new Error(toVietnameseError(error, 'Không thể xóa lịch trình.'));
  },

  async duplicateSchedule(sourceId: string, userId: string, creatorName?: string): Promise<Schedule> {
    const source = await this.getScheduleById(sourceId);
    if (!source) {
      throw new Error('Không tìm thấy kế hoạch gốc hoặc bạn không có quyền sao chép.');
    }

    const clonedSchedule = await this.createSchedule({
      user_id: userId,
      creator_name: creatorName,
      title: `${source.title} (Copy)`,
      description: source.description ?? undefined,
      cover_image: source.cover_image,
      visibility: 'private',
    });

    const { data: sourceEvents, error: evErr } = await supabase
      .from('events')
      .select('*')
      .eq('schedule_id', sourceId);

    if (evErr) throw new Error(toVietnameseError(evErr, 'Không thể sao chép sự kiện.'));

    if (sourceEvents && sourceEvents.length > 0) {
      const payload = sourceEvents.map((ev) => ({
        schedule_id: clonedSchedule.id,
        title: ev.title,
        description: ev.description,
        event_date: ev.event_date,
        start_time: ev.start_time,
        end_time: ev.end_time,
        location: ev.location,
        google_maps_url: ev.google_maps_url,
        category: ev.category,
        color: ev.color,
        image_url: ev.image_url,
        status: ev.status === 'cancelled' ? 'cancelled' : 'pending',
        sort_order: ev.sort_order ?? 0,
      }));

      const { error: insertErr } = await supabase.from('events').insert(payload);
      if (insertErr) throw new Error(toVietnameseError(insertErr, 'Không thể sao chép danh sách sự kiện.'));
    }

    return clonedSchedule;
  },
};
