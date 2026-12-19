import { useCallback, useEffect, useState } from 'react';
import { addDays, addMonths, addWeeks, parseISO } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { eventService } from '@/services/eventService';
import { auditService } from '@/services/auditService';
import type { CalendarEvent } from '@/types/database';
import type { EventFormValues } from '@/types/calendar';
import { formatDateISO, normalizeTimeHHMM } from '@/utils/timezone';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly';
export type RecurrenceEditScope = 'single' | 'following' | 'all';

export function useEvents() {
  const { user, profile, isAdmin } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const actorName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  const fetchEvents = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await eventService.listVisibleEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách sự kiện.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents, user?.id]);

  const createEvent = async (values: EventFormValues): Promise<CalendarEvent> => {
    if (!user) throw new Error('Bạn cần đăng nhập để tạo sự kiện.');
    const created = await eventService.createEvent(user.id, values, isAdmin, actorName);
    await auditService.logActivity({
      schedule_id: created.schedule_id,
      event_id: created.id,
      action: 'create_event',
      actor_id: user.id,
      actor_name: actorName,
      summary: `Tạo sự kiện "${created.title}" (${created.event_date} · ${normalizeTimeHHMM(created.start_time)}–${normalizeTimeHHMM(created.end_time)})`,
    });
    setEvents((prev) =>
      [...prev, created].sort((a, b) =>
        a.event_date === b.event_date
          ? a.start_time.localeCompare(b.start_time)
          : a.event_date.localeCompare(b.event_date)
      )
    );
    return created;
  };

  const createRecurringEvents = async (
    values: EventFormValues,
    frequency: RecurrenceFrequency,
    occurrences: number
  ): Promise<CalendarEvent[]> => {
    if (!user) throw new Error('Bạn cần đăng nhập để tạo sự kiện.');
    const count = frequency === 'none' ? 1 : Math.max(1, Math.min(12, occurrences));
    const baseDate = parseISO(values.event_date);
    const createdList: CalendarEvent[] = [];
    const groupId = frequency !== 'none' && count > 1 ? crypto.randomUUID() : null;
    const rule = frequency !== 'none' && count > 1 ? frequency : null;

    for (let i = 0; i < count; i++) {
      let targetDate = baseDate;
      if (i > 0) {
        if (frequency === 'daily') targetDate = addDays(baseDate, i);
        else if (frequency === 'weekly') targetDate = addWeeks(baseDate, i);
        else if (frequency === 'monthly') targetDate = addMonths(baseDate, i);
      }
      const created = await eventService.createEvent(
        user.id,
        {
          ...values,
          event_date: formatDateISO(targetDate),
        },
        isAdmin,
        actorName,
        { recurrence_group_id: groupId, recurrence_rule: rule }
      );
      createdList.push(created);
    }

    if (createdList.length > 0) {
      await auditService.logActivity({
        schedule_id: createdList[0].schedule_id,
        event_id: createdList[0].id,
        action: 'create_event',
        actor_id: user.id,
        actor_name: actorName,
        summary: `Tạo ${createdList.length} sự kiện lặp lại "${values.title}"`,
      });
    }

    setEvents((prev) =>
      [...prev, ...createdList].sort((a, b) =>
        a.event_date === b.event_date
          ? a.start_time.localeCompare(b.start_time)
          : a.event_date.localeCompare(b.event_date)
      )
    );
    return createdList;
  };

  const updateEvent = async (
    eventId: string,
    patch: Partial<EventFormValues>
  ): Promise<CalendarEvent> => {
    if (!user) throw new Error('Bạn cần đăng nhập để chỉnh sửa sự kiện.');
    const previous = events;
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, ...patch } : ev))
    );
    try {
      const updated = await eventService.updateEvent(eventId, user.id, patch, isAdmin);
      await auditService.logActivity({
        schedule_id: updated.schedule_id,
        event_id: updated.id,
        action: 'update_event',
        actor_id: user.id,
        actor_name: actorName,
        summary: `Cập nhật sự kiện "${updated.title}" (${updated.event_date} · ${normalizeTimeHHMM(updated.start_time)}–${normalizeTimeHHMM(updated.end_time)})`,
      });
      setEvents((prev) =>
        prev
          .map((ev) => (ev.id === eventId ? updated : ev))
          .sort((a, b) =>
            a.event_date === b.event_date
              ? a.start_time.localeCompare(b.start_time)
              : a.event_date.localeCompare(b.event_date)
          )
      );
      return updated;
    } catch (err) {
      setEvents(previous);
      throw err;
    }
  };

  const deleteEvent = async (eventId: string): Promise<void> => {
    if (!user) throw new Error('Bạn cần đăng nhập để xóa sự kiện.');
    const target = events.find((e) => e.id === eventId);
    const previous = events;
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    try {
      await eventService.deleteEvent(eventId, user.id, isAdmin);
      if (target) {
        await auditService.logActivity({
          schedule_id: target.schedule_id,
          action: 'delete_event',
          actor_id: user.id,
          actor_name: actorName,
          summary: `Đã xóa sự kiện "${target.title}" (${target.event_date})`,
        });
      }
    } catch (err) {
      setEvents(previous);
      throw err;
    }
  };

  const updateEventScope = async (
    event: CalendarEvent,
    patch: Partial<EventFormValues>,
    scope: RecurrenceEditScope
  ): Promise<void> => {
    if (!user) throw new Error('Bạn cần đăng nhập để chỉnh sửa sự kiện.');
    if (scope === 'single' || !event.recurrence_group_id) {
      await updateEvent(event.id, patch);
      return;
    }
    const previous = events;
    try {
      const updatedRows = await eventService.updateEventSeries(
        event.recurrence_group_id,
        user.id,
        patch,
        scope,
        event.event_date,
        isAdmin
      );
      const updatedMap = new Map(updatedRows.map((r) => [r.id, r]));
      setEvents((prev) =>
        prev
          .map((ev) => updatedMap.get(ev.id) ?? ev)
          .sort((a, b) =>
            a.event_date === b.event_date
              ? a.start_time.localeCompare(b.start_time)
              : a.event_date.localeCompare(b.event_date)
          )
      );
      await auditService.logActivity({
        schedule_id: event.schedule_id,
        event_id: event.id,
        action: 'update_event',
        actor_id: user.id,
        actor_name: actorName,
        summary: `Cập nhật chuỗi sự kiện "${patch.title || event.title}" (${scope === 'all' ? 'toàn bộ chuỗi' : 'từ ' + event.event_date})`,
      });
    } catch (err) {
      setEvents(previous);
      throw err;
    }
  };

  const deleteEventScope = async (
    event: CalendarEvent,
    scope: RecurrenceEditScope
  ): Promise<void> => {
    if (!user) throw new Error('Bạn cần đăng nhập để xóa sự kiện.');
    if (scope === 'single' || !event.recurrence_group_id) {
      await deleteEvent(event.id);
      return;
    }
    const previous = events;
    setEvents((prev) =>
      prev.filter((ev) => {
        if (ev.recurrence_group_id !== event.recurrence_group_id) return true;
        if (scope === 'following') return ev.event_date < event.event_date;
        return false;
      })
    );
    try {
      await eventService.deleteEventSeries(
        event.recurrence_group_id,
        user.id,
        scope,
        event.event_date,
        isAdmin
      );
      await auditService.logActivity({
        schedule_id: event.schedule_id,
        action: 'delete_event',
        actor_id: user.id,
        actor_name: actorName,
        summary: `Đã xóa chuỗi sự kiện "${event.title}" (${scope === 'all' ? 'toàn bộ chuỗi' : 'từ ' + event.event_date})`,
      });
    } catch (err) {
      setEvents(previous);
      throw err;
    }
  };

  return {
    events,
    loading,
    error,
    refreshEvents: fetchEvents,
    createEvent,
    createRecurringEvents,
    updateEvent,
    updateEventScope,
    deleteEvent,
    deleteEventScope,
  };
}
