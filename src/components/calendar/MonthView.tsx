import { useMemo } from 'react';
import { format, isSameMonth, parseISO } from 'date-fns';
import { MapPin, Plus } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getEventEditorialStyle } from '@/types/calendar';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getDateFnsLocale, type TranslationKey } from '@/i18n/translations';
import {
  formatDateISO,
  getMonthGridDays,
  getTodayHoChiMinh,
  getWeekDays,
} from '@/utils/timezone';

interface MonthViewProps {
  anchorDate: Date;
  selectedDateISO: string;
  events: CalendarEvent[];
  onSelectDay: (dateISO: string) => void;
  onSelectDateOnly?: (dateISO: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onShowMoreDay?: (date: Date, dateISO: string) => void;
}

export function MonthView({
  anchorDate,
  selectedDateISO,
  events,
  onSelectDay,
  onSelectDateOnly,
  onSelectEvent,
  onShowMoreDay,
}: MonthViewProps) {
  const { lang, t } = useTranslation();
  const { weekStartsOn, formatTimeDisplay } = usePreferences();
  const locale = getDateFnsLocale(lang);
  const days = useMemo(() => getMonthGridDays(anchorDate, weekStartsOn), [anchorDate, weekStartsOn]);
  const weekdayLabels = useMemo(
    () => getWeekDays(anchorDate, weekStartsOn).map((d) => format(d, 'EEE', { locale })),
    [anchorDate, weekStartsOn, locale]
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

  const selectedDayEvents = eventsByDate.get(selectedDateISO) ?? [];

  return (
    <div className="space-y-3">
      {/* MOBILE (< sm): Compact Month Picker + Selected Day Agenda */}
      <div className="overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520] sm:hidden">
        <div className="grid grid-cols-7 border-b border-[#E4E5DC] bg-[#F0F1E9]/70 py-2 dark:border-[#303C34] dark:bg-[#233029]/60">
          {weekdayLabels.map((label, idx) => (
            <div
              key={idx}
              className="text-center text-[10px] font-semibold uppercase text-[#747D73] dark:text-[#A3AEA5]"
            >
              {label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1 p-2">
          {days.map((day) => {
            const dateISO = formatDateISO(day);
            const inCurrentMonth = isSameMonth(day, anchorDate);
            const isToday = dateISO === todayISO;
            const isSelected = dateISO === selectedDateISO;
            const dayEvents = eventsByDate.get(dateISO) ?? [];

            return (
              <button
                key={dateISO}
                type="button"
                onClick={() => {
                  if (onSelectDateOnly) {
                    onSelectDateOnly(dateISO);
                  } else {
                    onSelectDay(dateISO);
                  }
                }}
                className="flex flex-col items-center justify-center py-1"
              >
                <span
                  className={`tabular-nums flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                    isToday
                      ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]'
                      : isSelected
                        ? 'bg-[#DDE8DC] text-[#183D32] ring-1 ring-[#3F745B]/50 dark:bg-[#233029] dark:text-[#78A98C]'
                        : inCurrentMonth
                          ? 'text-[#202720] dark:text-[#F0F2ED]'
                          : 'text-[#9A9F97]/50 dark:text-[#A3AEA5]/40'
                  }`}
                >
                  {day.getDate()}
                </span>
                <div className="mt-1 flex h-1.5 items-center gap-0.5">
                  {dayEvents.slice(0, 3).map((ev) => {
                    const style = getEventEditorialStyle(ev.color, ev.category);
                    return (
                      <span
                        key={ev.id}
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: style.accent }}
                      />
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Agenda List on Mobile */}
        <div className="border-t border-[#E4E5DC] p-3.5 dark:border-[#303C34]">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold capitalize text-[#202720] dark:text-[#F0F2ED]">
              {format(parseISO(selectedDateISO), 'EEEE, dd/MM', { locale })}
            </p>
            <button
              type="button"
              onClick={() => onSelectDay(selectedDateISO)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#DDE8DC]/60 px-2.5 py-1 text-[11px] font-semibold text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]"
            >
              <Plus className="h-3 w-3" />
              <span>{t('createEvent')}</span>
            </button>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="py-3 text-center text-xs text-[#9A9F97] dark:text-[#A3AEA5]">
              {t('noEventsToday')}
            </p>
          ) : (
            <div className="space-y-2">
              {selectedDayEvents.map((ev) => {
                const style = getEventEditorialStyle(ev.color, ev.category);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    style={{
                      backgroundColor: `${style.accent}16`,
                      borderColor: `${style.accent}35`,
                      borderLeft: `3.5px solid ${style.accent}`,
                    }}
                    className="flex w-full items-start justify-between gap-2 rounded-[9px] border p-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="tabular-nums text-[11px] font-medium text-[#7B8494] dark:text-[#94A3B8]">
                        {ev.is_all_day
                          ? 'Cả ngày'
                          : `${formatTimeDisplay(ev.start_time)} – ${formatTimeDisplay(ev.end_time)}`}{' '}
                        · {t(`cat_${ev.category}` as TranslationKey)}
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                        {ev.title}
                      </p>
                      {ev.location && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP & TABLET (>= sm): Full 7-Column Grid */}
      <div className="hidden overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520] sm:block">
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
                className={`group relative min-h-[118px] cursor-pointer p-2 transition-colors duration-150 ${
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
                        <span className="tabular-nums hidden shrink-0 font-medium text-[#7B8494] dark:text-[#94A3B8] md:inline">
                          {ev.is_all_day ? 'Cả ngày' : formatTimeDisplay(ev.start_time)}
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
    </div>
  );
}
