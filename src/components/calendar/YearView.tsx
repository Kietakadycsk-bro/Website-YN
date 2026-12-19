import { useMemo } from 'react';
import { format, isSameMonth, startOfMonth } from 'date-fns';
import { vi } from 'date-fns/locale';
import type { CalendarEvent } from '@/types/database';
import { getEventEditorialStyle } from '@/types/calendar';
import { usePreferences } from '@/contexts/PreferencesContext';
import { formatDateISO, getMonthGridDays, getTodayHoChiMinh, getWeekDays } from '@/utils/timezone';

interface YearViewProps {
  anchorDate: Date;
  events: CalendarEvent[];
  onSelectMonth: (monthDate: Date) => void;
  onSelectDay: (dayDate: Date, dateISO: string) => void;
}

export function YearView({
  anchorDate,
  events,
  onSelectMonth,
  onSelectDay,
}: YearViewProps) {
  const { weekStartsOn } = usePreferences();
  const year = anchorDate.getFullYear();
  const todayISO = getTodayHoChiMinh();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.event_date) ?? [];
      list.push(ev);
      map.set(ev.event_date, list);
    }
    return map;
  }, [events]);

  const months = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => new Date(year, idx, 1)),
    [year]
  );

  const weekdayLabels = useMemo(
    () =>
      getWeekDays(anchorDate, weekStartsOn).map((d) => {
        const day = d.getDay();
        if (day === 0) return 'CN';
        return `T${day + 1}`;
      }),
    [anchorDate, weekStartsOn]
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {months.map((monthDate) => {
        const gridDays = getMonthGridDays(monthDate, weekStartsOn).slice(0, 42);
        const monthTitle = `Tháng ${monthDate.getMonth() + 1}`;
        const monthPrefix = format(monthDate, 'yyyy-MM');
        const monthEventCount = events.filter((e) => e.event_date.startsWith(monthPrefix)).length;

        return (
          <div
            key={monthDate.getMonth()}
            className="rounded-[12px] border border-[#E2E6EE] bg-white p-3.5 dark:border-[#243247] dark:bg-[#162030]"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onSelectMonth(startOfMonth(monthDate))}
                className="font-display text-sm font-semibold text-[#183153] hover:underline dark:text-[#7FA8DF]"
              >
                {monthTitle}
              </button>
              {monthEventCount > 0 && (
                <span className="tabular-nums rounded-full bg-[#A8DCC8]/35 px-2 py-0.5 text-[10px] font-semibold text-[#183153] dark:bg-[#1F4A3D] dark:text-[#A8DCC8]">
                  {monthEventCount} lịch
                </span>
              )}
            </div>

            <div className="mb-1 grid grid-cols-7 gap-0.5 text-center">
              {weekdayLabels.map((lbl, i) => (
                <span
                  key={i}
                  className="text-[10px] font-semibold text-[#7B8494] dark:text-[#94A3B8]"
                >
                  {lbl}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {gridDays.map((day) => {
                const dateISO = formatDateISO(day);
                const inMonth = isSameMonth(day, monthDate);
                const isToday = dateISO === todayISO;
                const dayEvents = eventsByDate.get(dateISO) ?? [];
                const primaryStyle =
                  dayEvents.length > 0
                    ? getEventEditorialStyle(dayEvents[0].color, dayEvents[0].category)
                    : null;

                return (
                  <button
                    key={dateISO}
                    type="button"
                    onClick={() => onSelectDay(day, dateISO)}
                    title={
                      dayEvents.length > 0
                        ? `${format(day, 'dd/MM/yyyy', { locale: vi })}: ${dayEvents.length} công việc`
                        : format(day, 'dd/MM/yyyy', { locale: vi })
                    }
                    style={
                      inMonth && primaryStyle
                        ? {
                            backgroundColor: primaryStyle.accent,
                            color: '#FFFFFF',
                          }
                        : undefined
                    }
                    className={`tabular-nums flex h-7 items-center justify-center rounded-[6px] text-[11px] font-medium transition ${
                      !inMonth
                        ? 'text-[#7B8494]/30 dark:text-[#94A3B8]/25'
                        : isToday && !primaryStyle
                          ? 'bg-[#183153] font-bold text-white dark:bg-[#4F83CC]'
                          : isToday && primaryStyle
                            ? 'ring-2 ring-[#183153] ring-offset-1 dark:ring-white'
                            : primaryStyle
                              ? 'font-semibold shadow-sm hover:brightness-110'
                              : 'text-[#202B3C] hover:bg-[#F7F8FA] dark:text-[#EEF2F7] dark:hover:bg-[#1E2B40]'
                    }`}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
