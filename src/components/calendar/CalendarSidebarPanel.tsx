import { useMemo } from 'react';
import type { CalendarEvent } from '@/types/database';
import { getEventEditorialStyle } from '@/types/calendar';
import { getTodayHoChiMinh, normalizeTimeHHMM } from '@/utils/timezone';
import { useTranslation } from '@/contexts/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import { MiniCalendar } from './MiniCalendar';

interface CalendarSidebarPanelProps {
  anchorDate: Date;
  selectedDateISO: string;
  events: CalendarEvent[];
  onSelectDate: (date: Date, dateISO: string) => void;
  onChangeMonth: (nextDate: Date) => void;
  onSelectEvent: (event: CalendarEvent) => void;
}

export function CalendarSidebarPanel({
  anchorDate,
  selectedDateISO,
  events,
  onSelectDate,
  onChangeMonth,
  onSelectEvent,
}: CalendarSidebarPanelProps) {
  const { t } = useTranslation();
  const todayISO = getTodayHoChiMinh();

  const summary = useMemo(() => {
    const total = events.length;
    const completed = events.filter((e) => e.status === 'completed').length;
    const upcomingList = events
      .filter((e) => e.event_date >= todayISO && e.status !== 'cancelled' && e.status !== 'completed')
      .sort((a, b) =>
        a.event_date === b.event_date
          ? a.start_time.localeCompare(b.start_time)
          : a.event_date.localeCompare(b.event_date)
      );
    return {
      total,
      completed,
      upcomingCount: upcomingList.length,
      upcomingPreview: upcomingList.slice(0, 5),
    };
  }, [events, todayISO]);

  return (
    <aside className="rounded-[12px] border border-[#E4E5DC] bg-white divide-y divide-[#E4E5DC] dark:border-[#303C34] dark:bg-[#1B2520] dark:divide-[#303C34]">
      {/* Mini Calendar */}
      <div className="p-4">
        <MiniCalendar
          anchorDate={anchorDate}
          selectedDateISO={selectedDateISO}
          events={events}
          onSelectDate={onSelectDate}
          onChangeMonth={onChangeMonth}
        />
      </div>

      {/* Upcoming Events */}
      <div className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]">
            {t('upcoming')}
          </h3>
          <span className="tabular-nums text-[11px] font-medium text-[#747D73] dark:text-[#A3AEA5]">
            {summary.upcomingCount}
          </span>
        </div>

        {summary.upcomingPreview.length === 0 ? (
          <p className="py-3 text-xs text-[#9A9F97] dark:text-[#A3AEA5]">
            {t('noUpcomingEvents')}
          </p>
        ) : (
          <div className="divide-y divide-[#E4E5DC]/70 dark:divide-[#303C34]/70">
            {summary.upcomingPreview.map((ev) => {
              const style = getEventEditorialStyle(ev.color, ev.category);

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  className="flex w-full items-start gap-2.5 py-2.5 text-left transition-colors hover:bg-[#F6F5EF]/70 dark:hover:bg-[#233029]/60"
                >
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: style.accent }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[#202720] dark:text-[#F0F2ED]">
                      {ev.title}
                    </p>
                    <p className="tabular-nums mt-0.5 text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                      {ev.event_date} · {normalizeTimeHHMM(ev.start_time)} · {t(`cat_${ev.category}` as TranslationKey)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
