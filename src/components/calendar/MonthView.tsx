import { useMemo } from 'react';
import { format, isSameMonth } from 'date-fns';
import { Plus } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getEventEditorialStyle } from '@/types/calendar';
import { useTranslation } from '@/contexts/LanguageContext';
import { getDateFnsLocale } from '@/i18n/translations';
import {
  formatDateISO,
  getMonthGridDays,
  getTodayHoChiMinh,
  getWeekDays,
  normalizeTimeHHMM,
} from '@/utils/timezone';

interface MonthViewProps {
  anchorDate: Date;
  selectedDateISO: string;
  events: CalendarEvent[];
  onSelectDay: (dateISO: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onShowMoreDay?: (date: Date, dateISO: string) => void;
}

export function MonthView({
  anchorDate,
  selectedDateISO,
  events,
  onSelectDay,
  onSelectEvent,
  onShowMoreDay,
}: MonthViewProps) {
  const { lang, t } = useTranslation();
  const locale = getDateFnsLocale(lang);
  const days = useMemo(() => getMonthGridDays(anchorDate), [anchorDate]);
  const weekdayLabels = useMemo(
    () => getWeekDays(anchorDate).map((d) => format(d, 'EEE', { locale })),
    [anchorDate, locale]
  );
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

  return (
    <div className="overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520]">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-[#E4E5DC] bg-[#F0F1E9]/70 dark:border-[#303C34] dark:bg-[#233029]/60">
        {weekdayLabels.map((label, idx) => (
          <div
            key={idx}
            className="px-2 py-2.5 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-[#747D73] dark:text-[#A3AEA5]"
          >
            {label}
          </div>
        ))}
      </div>

      {/* 7-Column Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-[#E4E5DC] dark:divide-[#303C34]">
        {days.map((day) => {
          const dateISO = formatDateISO(day);
          const inCurrentMonth = isSameMonth(day, anchorDate);
          const isToday = dateISO === todayISO;
          const isSelected = dateISO === selectedDateISO;
          const dayEvents = eventsByDate.get(dateISO) ?? [];
          const visibleEvents = dayEvents.slice(0, 3);
          const hiddenCount = dayEvents.length - visibleEvents.length;

          return (
            <div
              key={dateISO}
              onClick={() => onSelectDay(dateISO)}
              className={`group relative min-h-[108px] cursor-pointer p-1.5 transition-colors duration-150 sm:min-h-[124px] sm:p-2 ${
                isSelected && !isToday
                  ? 'bg-[#DDE8DC]/35 dark:bg-[#233029]/80'
                  : inCurrentMonth
                    ? 'bg-white hover:bg-[#F6F5EF]/70 dark:bg-[#1B2520] dark:hover:bg-[#233029]/45'
                    : 'bg-[#F6F5EF]/65 text-[#9A9F97] hover:bg-[#F0F1E9]/70 dark:bg-[#121915]/70 dark:text-[#A3AEA5]/45 dark:hover:bg-[#1B2520]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span
                  className={`tabular-nums inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${
                    isToday
                      ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]'
                      : isSelected
                        ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                        : inCurrentMonth
                          ? 'text-[#202720] dark:text-[#F0F2ED]'
                          : 'text-[#9A9F97]/65 dark:text-[#A3AEA5]/45'
                  }`}
                >
                  {day.getDate()}
                </span>

                <span className="rounded p-0.5 text-[#9A9F97] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]">
                  <Plus className="h-3 w-3" />
                </span>
              </div>

              <div className="space-y-1">
                {visibleEvents.map((ev) => {
                  const style = getEventEditorialStyle(ev.color, ev.category);
                  const isCancelled = ev.status === 'cancelled';

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(ev);
                      }}
                      className={`flex w-full items-center gap-1.5 rounded-[6px] border px-1.5 py-1 text-left text-[11px] transition-all hover:brightness-95 dark:hover:brightness-110 ${
                        isCancelled ? 'opacity-50 line-through' : ''
                      }`}
                      style={{
                        backgroundColor: `${style.accent}18`,
                        borderColor: `${style.accent}32`,
                      }}
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: style.accent }}
                      />
                      <span className="tabular-nums hidden shrink-0 font-medium text-[#747D73] dark:text-[#A3AEA5] sm:inline">
                        {normalizeTimeHHMM(ev.start_time)}
                      </span>
                      <span className="truncate font-medium text-[#202720] dark:text-[#F0F2ED]">
                        {ev.title}
                      </span>
                    </button>
                  );
                })}

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onShowMoreDay) {
                        onShowMoreDay(day, dateISO);
                      } else {
                        onSelectDay(dateISO);
                      }
                    }}
                    className="w-full rounded px-1.5 py-0.5 text-left text-[11px] font-medium text-[#3F745B] transition-colors hover:bg-[#DDE8DC]/50 dark:text-[#78A98C] dark:hover:bg-[#233029]"
                  >
                    + {hiddenCount} {t('moreEvents')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
