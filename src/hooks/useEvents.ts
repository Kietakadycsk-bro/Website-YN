import { useCallback, useEffect, useState } from 'react';
import { addDays, addMonths, addWeeks, parseISO } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { eventService } from '@/services/eventService';
import type { CalendarEvent } from '@/types/database';
import type { EventFormValues } from '@/types/calendar';
import { formatDateISO } from '@/utils/timezone';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly';

export function useEvents() {
  const { user, isAdmin } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await eventService.listEventsForUser(user.id, undefined, undefined, isAdmin);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách sự kiện.');
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const createEvent = async (values: EventFormValues): Promise<CalendarEvent> => {
    if (!user) throw new Error('Bạn cần đăng nhập để tạo sự kiện.');
    const created = await eventService.createEvent(user.id, values, isAdmin);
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
        isAdmin
      );
      createdList.push(created);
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
    // Optimistic UI update for smooth drag-and-drop & editing
    const previous = events;
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, ...patch } : ev))
    );
    try {
      const updated = await eventService.updateEvent(eventId, user.id, patch, isAdmin);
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
    const previous = events;
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    try {
      await eventService.deleteEvent(eventId, user.id, isAdmin);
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
    deleteEvent,
  };
}
