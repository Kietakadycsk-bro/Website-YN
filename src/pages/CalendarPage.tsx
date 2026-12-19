import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { parseISO } from 'date-fns';
import { CalendarHeader } from '@/components/calendar/CalendarHeader';
import { MonthView } from '@/components/calendar/MonthView';
import { WeekView } from '@/components/calendar/WeekView';
import { DayView } from '@/components/calendar/DayView';
import { YearView } from '@/components/calendar/YearView';
import { AgendaView } from '@/components/calendar/AgendaView';
import { CalendarSidebarPanel } from '@/components/calendar/CalendarSidebarPanel';
import { EventModal } from '@/components/calendar/EventModal';
import { ScheduleFormModal } from '@/components/schedule/ScheduleFormModal';
import { useAuth } from '@/contexts/AuthContext';
import { useEvents, type RecurrenceEditScope, type RecurrenceFrequency } from '@/hooks/useEvents';
import { useSchedules } from '@/hooks/useSchedules';
import { useToast } from '@/components/ui/Toast';
import { findConflictingEvents } from '@/utils/conflict';
import type { CalendarEvent, EventStatus } from '@/types/database';
import type {
  CalendarFilterState,
  CalendarViewMode,
  EventFormValues,
} from '@/types/calendar';
import {
  formatDateISO,
  getTodayDateObject,
  getTodayHoChiMinh,
  shiftDateByView,
} from '@/utils/timezone';
import { PrimaryButton } from '@/components/ui/Button';

export function CalendarPage() {
  const { user, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { schedules, createSchedule } = useSchedules();
  const {
    events,
    loading,
    error,
    refreshEvents,
    createEvent,
    createRecurringEvents,
    updateEvent,
    updateEventScope,
    deleteEvent,
    deleteEventScope,
  } = useEvents();

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => getTodayDateObject());
  const [selectedDateISO, setSelectedDateISO] = useState<string>(() => getTodayHoChiMinh());

  const [filters, setFilters] = useState<CalendarFilterState>({
    search: '',
    scheduleId: 'all',
    category: 'all',
    status: 'all',
  });

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [slotDefaults, setSlotDefaults] = useState<{
    date: string;
    startTime: string;
    endTime: string;
  }>({
    date: getTodayHoChiMinh(),
    startTime: '09:00',
    endTime: '10:00',
  });

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1' && user) {
      setSelectedEvent(null);
      setSlotDefaults({
        date: getTodayHoChiMinh(),
        startTime: '09:00',
        endTime: '10:00',
      });
      setEventModalOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, user]);

  const filteredEvents = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return events.filter((ev) => {
      if (filters.scheduleId !== 'all' && ev.schedule_id !== filters.scheduleId) return false;
      if (filters.category !== 'all' && ev.category !== filters.category) return false;
      if (filters.status !== 'all' && ev.status !== filters.status) return false;
      if (q) {
        const hay = `${ev.title} ${ev.location ?? ''} ${ev.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, filters]);

  const editableSchedules = useMemo(
    () =>
      user
        ? schedules.filter((s) => isAdmin || s.user_id === user.id)
        : [],
    [schedules, user, isAdmin]
  );

  const canEditEvent = (ev: CalendarEvent): boolean => {
    if (!user) return false;
    if (isAdmin) return true;
    const parent = schedules.find((s) => s.id === ev.schedule_id);
    return parent?.user_id === user.id;
  };

  const handleOpenCreateForDay = (dateISO: string, startTime = '09:00', endTime = '10:00') => {
    setSelectedDateISO(dateISO);
    if (!user) return;
    setSelectedEvent(null);
    setSlotDefaults({ date: dateISO, startTime, endTime });
    setEventModalOpen(true);
  };

  const handleOpenEventDetail = (ev: CalendarEvent) => {
    setSelectedDateISO(ev.event_date);
    setSelectedEvent(ev);
    setEventModalOpen(true);
  };

  const handleSelectMiniDate = (date: Date, dateISO: string) => {
    setAnchorDate(date);
    setSelectedDateISO(dateISO);
  };

  const handleShowMoreDay = (date: Date, dateISO: string) => {
    setAnchorDate(date);
    setSelectedDateISO(dateISO);
    setViewMode('day');
  };

  const handleSaveEvent = async (
    values: EventFormValues,
    editingEventId?: string,
    recurrence?: { frequency: RecurrenceFrequency; occurrences: number },
    editScope?: RecurrenceEditScope
  ) => {
    try {
      if (editingEventId) {
        if (editScope && editScope !== 'single' && selectedEvent) {
          await updateEventScope(selectedEvent, values, editScope);
          showToast('Đã cập nhật chuỗi sự kiện.', 'success');
        } else {
          await updateEvent(editingEventId, values);
          showToast('Đã cập nhật sự kiện.', 'success');
        }
      } else if (recurrence && recurrence.frequency !== 'none') {
        const created = await createRecurringEvents(
          values,
          recurrence.frequency,
          recurrence.occurrences
        );
        showToast(`Đã tạo ${created.length} sự kiện lặp lại.`, 'success');
      } else {
        await createEvent(values);
        showToast('Đã tạo sự kiện mới.', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu sự kiện.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const handleQuickStatusChange = async (eventId: string, status: EventStatus) => {
    try {
      await updateEvent(eventId, { status });
      setSelectedEvent((prev) => (prev && prev.id === eventId ? { ...prev, status } : prev));
      showToast('Đã cập nhật trạng thái sự kiện.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
      throw err;
    }
  };

  const handleToggleComplete = async (ev: CalendarEvent) => {
    const nextStatus: EventStatus = ev.status === 'completed' ? 'pending' : 'completed';
    try {
      await updateEvent(ev.id, { status: nextStatus });
      showToast(
        nextStatus === 'completed' ? 'Đã đánh dấu hoàn thành.' : 'Đã chuyển về chưa thực hiện.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
    }
  };

  const handleDeleteEvent = async (eventId: string, deleteScope?: RecurrenceEditScope) => {
    try {
      if (deleteScope && deleteScope !== 'single' && selectedEvent) {
        await deleteEventScope(selectedEvent, deleteScope);
        showToast('Đã xóa chuỗi sự kiện.', 'success');
      } else {
        await deleteEvent(eventId);
        showToast('Đã xóa sự kiện.', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xóa sự kiện.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const handleMoveEvent = async (
    eventId: string,
    newDateISO: string,
    newStartTime: string,
    newEndTime: string
  ) => {
    const conflicts = findConflictingEvents(events, newDateISO, newStartTime, newEndTime, eventId);
    try {
      await updateEvent(eventId, {
        event_date: newDateISO,
        start_time: newStartTime,
        end_time: newEndTime,
      });
      if (conflicts.length > 0) {
        showToast(
          `Đã cập nhật (${newStartTime}–${newEndTime}). Lưu ý: trùng giờ với "${conflicts[0].title}".`,
          'info'
        );
      } else {
        showToast(`Đã chuyển sự kiện sang ${newDateISO} (${newStartTime}–${newEndTime}).`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể di chuyển sự kiện.', 'error');
    }
  };

  const handleCreateSchedule = async (values: {
    title: string;
    description: string;
    slug: string;
    visibility: 'private' | 'public';
  }) => {
    try {
      const created = await createSchedule(values);
      setFilters((prev) => ({ ...prev, scheduleId: created.id }));
      showToast(`Đã tạo kế hoạch "${created.title}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo kế hoạch.', 'error');
      throw err;
    }
  };

  const handleToday = () => {
    const today = getTodayDateObject();
    setAnchorDate(today);
    setSelectedDateISO(formatDateISO(today));
  };

  return (
    <div className="space-y-5">
      <CalendarHeader
        anchorDate={anchorDate}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onPrev={() => setAnchorDate((d) => shiftDateByView(d, viewMode, -1))}
        onNext={() => setAnchorDate((d) => shiftDateByView(d, viewMode, 1))}
        onToday={handleToday}
        onCreateEvent={() => handleOpenCreateForDay(selectedDateISO || getTodayHoChiMinh())}
        onCreateSchedule={() => setScheduleModalOpen(true)}
        canCreate={Boolean(user)}
        filters={filters}
        onFiltersChange={setFilters}
        schedules={schedules}
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_276px]">
        <div className="min-w-0 space-y-4">
          {loading && (
            <div className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
              <div className="animate-pulse space-y-3">
                <div className="h-5 w-40 rounded bg-[#F0F1E9] dark:bg-[#233029]" />
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <div key={i} className="h-24 rounded bg-[#F6F5EF] dark:bg-[#121915]" />
                  ))}
                </div>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="flex flex-col items-center justify-center rounded-[12px] border border-[#B85D55]/30 bg-white p-10 text-center dark:bg-[#1B2520]">
              <p className="text-sm font-medium text-[#B85D55]">{error}</p>
              <PrimaryButton type="button" onClick={refreshEvents} className="mt-4">
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </PrimaryButton>
            </div>
          )}

          {!loading && !error && (
            <>
              {viewMode === 'month' && (
                <MonthView
                  anchorDate={anchorDate}
                  selectedDateISO={selectedDateISO}
                  events={filteredEvents}
                  onSelectDay={(dateISO) => handleOpenCreateForDay(dateISO)}
                  onSelectDateOnly={(dateISO) => setSelectedDateISO(dateISO)}
                  onSelectEvent={handleOpenEventDetail}
                  onShowMoreDay={handleShowMoreDay}
                />
              )}

              {viewMode === 'week' && (
                <WeekView
                  anchorDate={anchorDate}
                  events={filteredEvents}
                  canEditEvent={canEditEvent}
                  onSelectSlot={(dateISO, start, end) =>
                    handleOpenCreateForDay(dateISO, start, end)
                  }
                  onSelectEvent={handleOpenEventDetail}
                  onMoveEvent={handleMoveEvent}
                />
              )}

              {viewMode === 'day' && (
                <DayView
                  anchorDate={anchorDate}
                  events={filteredEvents}
                  canEditEvent={canEditEvent}
                  onSelectSlot={(dateISO, start, end) =>
                    handleOpenCreateForDay(dateISO, start, end)
                  }
                  onSelectEvent={handleOpenEventDetail}
                  onToggleComplete={handleToggleComplete}
                />
              )}

              {viewMode === 'year' && (
                <YearView
                  anchorDate={anchorDate}
                  events={filteredEvents}
                  onSelectMonth={(monthDate) => {
                    setAnchorDate(monthDate);
                    setViewMode('month');
                  }}
                  onSelectDay={(dayDate, dateISO) => {
                    setAnchorDate(dayDate);
                    setSelectedDateISO(dateISO);
                    setViewMode('day');
                  }}
                />
              )}

              {viewMode === 'agenda' && (
                <AgendaView
                  events={filteredEvents}
                  onSelectEvent={handleOpenEventDetail}
                />
              )}
            </>
          )}

          {!loading && !error && user && editableSchedules.length === 0 && (
            <div className="flex flex-col items-center justify-between gap-4 rounded-[12px] border border-dashed border-[#D4D8CE] bg-white p-5 text-center dark:border-[#303C34] dark:bg-[#1B2520] sm:flex-row sm:text-left">
              <div>
                <p className="text-sm font-semibold text-[#202720] dark:text-[#F0F2ED]">
                  Create your first plan
                </p>
                <p className="mt-0.5 text-xs text-[#747D73] dark:text-[#A3AEA5]">
                  Organize events into personal or public plans.
                </p>
              </div>
              <PrimaryButton type="button" onClick={() => setScheduleModalOpen(true)}>
                + Create Plan
              </PrimaryButton>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="self-start">
          <CalendarSidebarPanel
            anchorDate={anchorDate}
            selectedDateISO={selectedDateISO}
            events={events}
            onSelectDate={handleSelectMiniDate}
            onChangeMonth={(next) => setAnchorDate(next)}
            onSelectEvent={(ev) => {
              setAnchorDate(parseISO(ev.event_date));
              handleOpenEventDetail(ev);
            }}
          />
        </div>
      </div>

      <EventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        schedules={selectedEvent ? schedules : editableSchedules}
        existingEvents={events}
        selectedEvent={selectedEvent}
        canEdit={selectedEvent ? canEditEvent(selectedEvent) : Boolean(user)}
        initialDate={slotDefaults.date}
        initialStartTime={slotDefaults.startTime}
        initialEndTime={slotDefaults.endTime}
        defaultScheduleId={filters.scheduleId !== 'all' ? filters.scheduleId : schedules[0]?.id}
        onSave={handleSaveEvent}
        onQuickStatusChange={handleQuickStatusChange}
        onDelete={handleDeleteEvent}
        onRequestCreateSchedule={() => setScheduleModalOpen(true)}
      />

      <ScheduleFormModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        onSubmit={handleCreateSchedule}
      />
    </div>
  );
}
