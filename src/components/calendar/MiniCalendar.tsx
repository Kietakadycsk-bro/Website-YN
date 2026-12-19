import { useMemo } from 'react';
import { addMonths, format, isSameMonth } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { formatDateISO, getMonthGridDays, getTodayHoChiMinh } from '@/utils/timezone';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getDateFnsLocale } from '@/i18n/translations';

interface MiniCalendarProps {
  anchorDate: Date;
  selectedDateISO: string;
  events: CalendarEvent[];
  onSelectDate: (date: Date, dateISO: string) => void;
  onChangeMonth: (nextDate: Date) => void;
}

const SHORT_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MiniCalendar({
  anchorDate,
  selectedDateISO,
  events,
  onSelectDate,
  onChangeMonth,
}: MiniCalendarProps) {
  const { lang } = useTranslation();
  const { weekStartsOn } = usePreferences();
  const locale = getDateFnsLocale(lang);
  const days = useMemo(() => getMonthGridDays(anchorDate, weekStartsOn), [anchorDate, weekStartsOn]);
  const todayISO = getTodayHoChiMinh();

  const eventDates = useMemo(() => {
    const set = new Set<string>();
    for (const ev of events) {
      set.add(ev.event_date);
    }
    return set;
  }, [events]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-display text-[13px] font-semibold capitalize text-[#202720] dark:text-[#F0F2ED]">
          {format(anchorDate, 'MMMM yyyy', { locale })}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onChangeMonth(addMonths(anchorDate, -1))}
            className="rounded p-1 text-[#747D73] transition-colors hover:bg-[#F0F1E9] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(addMonths(anchorDate, 1))}
            className="rounded p-1 text-[#747D73] transition-colors hover:bg-[#F0F1E9] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
            aria-label="Next month"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mb-1 grid grid-cols-7 text-center">
        {SHORT_DAYS.map((d, idx) => (
          <span key={idx} className="text-[10px] font-semibold text-[#9A9F97] dark:text-[#A3AEA5]">
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {days.map((day) => {
          const iso = formatDateISO(day);
          const inMonth = isSameMonth(day, anchorDate);
          const isToday = iso === todayISO;
          const isSelected = iso === selectedDateISO;
          const hasEvent = eventDates.has(iso);

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(day, iso)}
              className={`tabular-nums relative mx-auto flex h-7 w-7 flex-col items-center justify-center rounded-full text-[11px] font-medium transition-colors ${
                isToday
                  ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]'
                  : isSelected
                    ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                    : inMonth
                      ? 'text-[#202720] hover:bg-[#F0F1E9] dark:text-[#F0F2ED] dark:hover:bg-[#233029]'
                      : 'text-[#9A9F97]/50 hover:bg-[#F0F1E9] dark:text-[#A3AEA5]/40 dark:hover:bg-[#233029]'
              }`}
            >
              <span>{day.getDate()}</span>
              {hasEvent && !isToday && (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#3F745B] dark:bg-[#78A98C]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
