import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowRight, Check, MapPin, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { getDateFnsLocale, type TranslationKey } from '@/i18n/translations';
import { useEvents } from '@/hooks/useEvents';
import { useSchedules } from '@/hooks/useSchedules';
import { useToast } from '@/components/ui/Toast';
import { EventModal } from '@/components/calendar/EventModal';
import { ScheduleFormModal } from '@/components/schedule/ScheduleFormModal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';
import type { CalendarEvent, EventStatus } from '@/types/database';
import {
  getEventEditorialStyle,
  getStatusMeta,
  type EventFormValues,
} from '@/types/calendar';
import {
  formatDateISO,
  getNowMinutesHoChiMinh,
  getTodayDateObject,
  getTodayHoChiMinh,
  getWeekDays,
  normalizeTimeHHMM,
  timeToMinutes,
} from '@/utils/timezone';

export function DashboardPage() {
  const { user, profile, isAdmin } = useAuth();
  const { lang, t } = useTranslation();
  const locale = getDateFnsLocale(lang);
  const { showToast } = useToast();
  const { events, loading, createEvent, updateEvent, deleteEvent } = useEvents();
  const { schedules, createSchedule } = useSchedules();

  const todayISO = getTodayHoChiMinh();
  const todayObj = getTodayDateObject();
  const nowMinutes = getNowMinutesHoChiMinh();

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'there';

  const stats = useMemo(() => {
    const total = events.length;
    const completed = events.filter((e) => e.status === 'completed').length;
    const upcoming = events.filter(
      (e) => e.event_date >= todayISO && e.status !== 'cancelled' && e.status !== 'completed'
    ).length;
    const overdue = events.filter(
      (e) =>
        e.event_date < todayISO &&
        (e.status === 'pending' || e.status === 'in_progress')
    ).length;

    const todayEvents = events
      .filter((e) => e.event_date === todayISO)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));

    return { total, completed, upcoming, overdue, todayEvents };
  }, [events, todayISO]);

  const planSummaries = useMemo(() => {
    return schedules.slice(0, 4).map((plan) => {
      const planEvents = events.filter((e) => e.schedule_id === plan.id);
      const done = planEvents.filter((e) => e.status === 'completed').length;
      const pct = planEvents.length > 0 ? Math.round((done / planEvents.length) * 100) : 0;
      const dates = planEvents.map((e) => e.event_date).sort();
      return {
        plan,
        count: planEvents.length,
        pct,
        dateRange:
          dates.length > 0
            ? dates[0] === dates[dates.length - 1]
              ? dates[0]
              : `${dates[0]} – ${dates[dates.length - 1]}`
            : 'No dates yet',
      };
    });
  }, [schedules, events]);

  const weeklyBars = useMemo(() => {
    const weekDays = getWeekDays(todayObj);
    const counts = weekDays.map((day) => {
      const iso = formatDateISO(day);
      return {
        label: format(day, 'EEE'),
        iso,
        isToday: iso === todayISO,
        count: events.filter((e) => e.event_date === iso && e.status !== 'cancelled').length,
      };
    });
    const max = Math.max(1, ...counts.map((c) => c.count));
    return { counts, max };
  }, [events, todayObj, todayISO]);

  const canEditEvent = (ev: CalendarEvent): boolean => {
    if (!user) return false;
    if (isAdmin) return true;
    const parent = schedules.find((s) => s.id === ev.schedule_id);
    return parent?.user_id === user.id;
  };

  const handleSaveEvent = async (values: EventFormValues, editingId?: string) => {
    try {
      if (editingId) {
        await updateEvent(editingId, values);
        showToast('Event updated.', 'success');
      } else {
        await createEvent(values);
        showToast('Event created.', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save event.', 'error');
      throw err;
    }
  };

  const handleQuickStatus = async (eventId: string, status: EventStatus) => {
    try {
      await updateEvent(eventId, { status });
      setSelectedEvent((prev) => (prev && prev.id === eventId ? { ...prev, status } : prev));
      showToast('Status updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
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
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await deleteEvent(eventId);
      showToast('Event deleted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete event.', 'error');
      throw err;
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E5DC] pb-6 dark:border-[#303C34] sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#3F745B] dark:text-[#78A98C]">
            {t('yourWorkspace')}
          </p>
          <h1 className="font-display mt-1 text-[28px] font-semibold leading-tight tracking-tight text-[#202720] dark:text-[#F0F2ED] sm:text-[32px]">
            {Math.floor(nowMinutes / 60) < 12
              ? t('goodMorning')
              : Math.floor(nowMinutes / 60) < 18
                ? t('goodAfternoon')
                : t('goodEvening')}, {displayName}.
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[14px] text-[#747D73] dark:text-[#A3AEA5]">
            <span>{t('overviewSubtitle')}</span>
            <span className="text-[#D4D8CE] dark:text-[#303C34]">•</span>
            <span className="tabular-nums font-medium capitalize text-[#202720] dark:text-[#F0F2ED]">
              {format(todayObj, 'EEEE, MMMM d, yyyy', { locale })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/calendar">
            <SecondaryButton type="button">
              <span>{t('openCalendar')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </SecondaryButton>
          </Link>
          {user && (
            <PrimaryButton
              type="button"
              onClick={() => {
                setSelectedEvent(null);
                setEventModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>{t('createEvent')}</span>
            </PrimaryButton>
          )}
        </div>
      </header>

      {/* Daily Summary: Unified White Surface with Thin Dividers */}
      <section className="grid grid-cols-2 divide-y divide-[#E4E5DC] rounded-[12px] border border-[#E4E5DC] bg-white dark:divide-[#303C34] dark:border-[#303C34] dark:bg-[#1B2520] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: t('totalEvents'), value: stats.total, accent: false },
          { label: t('upcoming'), value: stats.upcoming, accent: true },
          { label: t('completed'), value: stats.completed, accent: false },
          { label: t('overdue'), value: stats.overdue, danger: stats.overdue > 0 },
        ].map((item) => (
          <div key={item.label} className="px-6 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]">
              {item.label}
            </p>
            <p
              className={`tabular-nums font-display mt-2 text-[30px] font-semibold leading-none ${
                item.danger
                  ? 'text-[#B85D55]'
                  : item.accent
                    ? 'text-[#3F745B] dark:text-[#78A98C]'
                    : 'text-[#202720] dark:text-[#F0F2ED]'
              }`}
            >
              {loading ? '—' : item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Empty State when user has zero events */}
      {!loading && events.length === 0 ? (
        <section className="rounded-[12px] border border-[#E4E5DC] bg-white px-8 py-14 text-center dark:border-[#303C34] dark:bg-[#1B2520]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B69A69]">
            WELCOME TO CHRONOLUX
          </p>
          <h2 className="font-display mt-2 text-[20px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
            {t('emptySlateTitle')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-[#747D73] dark:text-[#A3AEA5]">
            {t('emptySlateDesc')}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <PrimaryButton
              type="button"
              onClick={() => {
                setSelectedEvent(null);
                setEventModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>{t('createFirstEvent')}</span>
            </PrimaryButton>
          </div>
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
          {/* Today's Schedule: Vertical Timeline */}
          <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
            <div className="mb-5 flex items-center justify-between border-b border-[#E4E5DC] pb-3.5 dark:border-[#303C34]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]">
                  {t('todayLabel')}
                </p>
                <h2 className="font-display text-[18px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                  {t('todaysSchedule')}
                </h2>
              </div>
              <span className="tabular-nums text-xs font-medium text-[#747D73] dark:text-[#A3AEA5]">
                {stats.todayEvents.length} {t('items')}
              </span>
            </div>

            {stats.todayEvents.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-[14px] text-[#747D73] dark:text-[#A3AEA5]">
                  {t('noEventsToday')}
                </p>
                <SecondaryButton
                  type="button"
                  className="mt-4"
                  onClick={() => {
                    setSelectedEvent(null);
                    setEventModalOpen(true);
                  }}
                >
                  {t('addEventToday')}
                </SecondaryButton>
              </div>
            ) : (
              <div className="relative space-y-1 pl-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-[1px] before:bg-[#E4E5DC] dark:before:bg-[#303C34]">
                {stats.todayEvents.map((ev) => {
                  const startMin = timeToMinutes(ev.start_time);
                  const endMin = timeToMinutes(ev.end_time);
                  const isCurrent = nowMinutes >= startMin && nowMinutes <= endMin && ev.status !== 'cancelled';
                  const style = getEventEditorialStyle(ev.color, ev.category);
                  const status = getStatusMeta(ev.status);
                  const isCompleted = ev.status === 'completed';

                  return (
                    <div
                      key={ev.id}
                      onClick={() => {
                        setSelectedEvent(ev);
                        setEventModalOpen(true);
                      }}
                      className={`group relative flex w-full cursor-pointer flex-col justify-between gap-2 rounded-[10px] border p-3.5 text-left transition-colors sm:flex-row sm:items-center ${
                        isCurrent
                          ? 'border-[#3F745B]/50 bg-[#DDE8DC]/30 dark:border-[#78A98C]/50 dark:bg-[#233029]'
                          : 'border-transparent hover:border-[#E4E5DC] hover:bg-[#F6F5EF]/70 dark:hover:border-[#303C34] dark:hover:bg-[#233029]/60'
                      }`}
                    >
                      {/* Timeline Node */}
                      <span
                        className={`absolute -left-[18px] top-5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-[#1B2520] ${
                          isCurrent ? 'bg-[#3F745B] ring-4 ring-[#DDE8DC] dark:bg-[#78A98C] dark:ring-[#78A98C]/20' : ''
                        }`}
                        style={!isCurrent ? { backgroundColor: style.accent } : undefined}
                      />

                      <div className="flex min-w-0 items-start gap-3">
                        {canEditEvent(ev) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleComplete(ev);
                            }}
                            title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isCompleted
                                ? 'border-[#477A5C] bg-[#477A5C] text-white dark:border-[#78A98C] dark:bg-[#78A98C] dark:text-[#121915]'
                                : 'border-[#D4D8CE] bg-white text-transparent hover:border-[#3F745B] dark:border-[#303C34] dark:bg-[#1B2520] dark:hover:border-[#78A98C]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </button>
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="tabular-nums text-xs font-semibold text-[#747D73] dark:text-[#A3AEA5]">
                              {normalizeTimeHHMM(ev.start_time)} – {normalizeTimeHHMM(ev.end_time)}
                            </span>
                            <span className="text-[11px] text-[#9A9F97] dark:text-[#A3AEA5]">
                              · {t(`cat_${ev.category}` as TranslationKey)}
                            </span>
                            {isCurrent && (
                              <span className="rounded bg-[#3F745B] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white dark:bg-[#78A98C] dark:text-[#121915]">
                                {t('nowBadge')}
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-1 text-[14px] font-semibold text-[#202720] dark:text-[#F0F2ED] ${
                              ev.status === 'cancelled' || isCompleted ? 'line-through opacity-55' : ''
                            }`}
                          >
                            {ev.title}
                          </p>
                          {ev.location && (
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#747D73] dark:text-[#A3AEA5]">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <span className={`shrink-0 self-start rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:self-center ${status.badgeClass}`}>
                        {t(`status_${ev.status}` as TranslationKey)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right Column: Weekly Overview + Upcoming Plans */}
          <div className="space-y-6">
            {/* Weekly Overview Bar Chart */}
            <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]">
                    {t('thisWeek')}
                  </p>
                  <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                    {t('weeklyOverview')}
                  </h2>
                </div>
                <Link
                  to="/insights"
                  className="text-xs font-medium text-[#3F745B] hover:underline dark:text-[#78A98C]"
                >
                  Insights →
                </Link>
              </div>

              <div className="grid h-36 grid-cols-7 items-end gap-2 pt-4">
                {weeklyBars.counts.map((bar) => {
                  const pct = Math.round((bar.count / weeklyBars.max) * 100);
                  return (
                    <div key={bar.iso} className="flex h-full flex-col items-center justify-end gap-1.5">
                      <span className="tabular-nums text-[10px] font-medium text-[#747D73] dark:text-[#A3AEA5]">
                        {bar.count > 0 ? bar.count : ''}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className={`w-full max-w-[26px] rounded-t-[5px] transition-all duration-200 ${
                            bar.isToday
                              ? 'bg-[#183D32] dark:bg-[#78A98C]'
                              : bar.count > 0
                                ? 'bg-[#DDE8DC] dark:bg-[#233029]'
                                : 'bg-[#F0F1E9] dark:bg-[#233029]/40'
                          }`}
                          style={{ height: `${Math.max(8, pct)}%` }}
                          title={`${bar.iso}: ${bar.count} events`}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-semibold uppercase ${
                          bar.isToday
                            ? 'text-[#183D32] dark:text-[#78A98C]'
                            : 'text-[#9A9F97] dark:text-[#A3AEA5]'
                        }`}
                      >
                        {bar.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Upcoming Plans */}
            <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]">
                    PLANS
                  </p>
                  <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                    {t('activePlans')}
                  </h2>
                </div>
                <Link
                  to="/schedules"
                  className="text-xs font-medium text-[#3F745B] hover:underline dark:text-[#78A98C]"
                >
                  {t('viewAll')}
                </Link>
              </div>

              {planSummaries.length === 0 ? (
                <p className="text-xs text-[#9A9F97] dark:text-[#A3AEA5]">
                  {t('noPlansYet')}
                </p>
              ) : (
                <div className="divide-y divide-[#E4E5DC] dark:divide-[#303C34]">
                  {planSummaries.map(({ plan, count, pct, dateRange }) => (
                    <Link
                      key={plan.id}
                      to={`/schedules/${plan.id}`}
                      className="block py-3 transition-colors first:pt-0 last:pb-0 hover:opacity-85"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13.5px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                          {plan.title}
                        </p>
                        <span className="tabular-nums shrink-0 text-[11px] font-medium text-[#747D73] dark:text-[#A3AEA5]">
                          {count} events · {pct}%
                        </span>
                      </div>
                      <p className="tabular-nums mt-0.5 text-[11px] text-[#9A9F97] dark:text-[#A3AEA5]">
                        {dateRange}
                      </p>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#F0F1E9] dark:bg-[#233029]">
                        <div
                          className="h-full rounded-full bg-[#3F745B] dark:bg-[#78A98C]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      <EventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        schedules={selectedEvent ? schedules : schedules.filter((s) => user && (isAdmin || s.user_id === user.id))}
        existingEvents={events}
        selectedEvent={selectedEvent}
        canEdit={selectedEvent ? canEditEvent(selectedEvent) : Boolean(user)}
        initialDate={todayISO}
        initialStartTime="09:00"
        initialEndTime="10:00"
        defaultScheduleId={schedules[0]?.id}
        onSave={handleSaveEvent}
        onQuickStatusChange={handleQuickStatus}
        onDelete={handleDeleteEvent}
        onRequestCreateSchedule={() => setScheduleModalOpen(true)}
      />

      <ScheduleFormModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        onSubmit={async (values) => {
          await createSchedule(values);
          showToast('Plan created.', 'success');
        }}
      />
    </div>
  );
}
