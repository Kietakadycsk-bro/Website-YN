import { useMemo, useState } from 'react';
import { format, isSameMonth, parseISO } from 'date-fns';
import { Clock, MapPin, Plus } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getCategoryMeta, getEventEditorialStyle, getStatusMeta } from '@/types/calendar';
import { Modal } from '@/components/ui/Modal';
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
  const [dayTableISO, setDayTableISO] = useState<string | null>(null);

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
            const primaryStyle =
              dayEvents.length > 0
                ? getEventEditorialStyle(dayEvents[0].color, dayEvents[0].category)
                : null;

            return (
              <div
                key={dateISO}
                onClick={() => {
                  onSelectDateOnly?.(dateISO);
                  if (dayEvents.length > 0) {
                    setDayTableISO(dateISO);
                  } else {
                    onSelectDay(dateISO);
                  }
                }}
                style={
                  primaryStyle
                    ? {
                        backgroundColor: `${primaryStyle.accent}24`,
                        boxShadow: `inset 0 0 0 1px ${primaryStyle.accent}4D`,
                      }
                    : undefined
                }
                className={`group relative min-h-[118px] cursor-pointer p-2 transition-colors duration-150 ${
                  primaryStyle
                    ? 'hover:brightness-95 dark:hover:brightness-110'
                    : isSelected && !isToday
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

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDay(dateISO);
                    }}
                    title={t('createEvent')}
                    className="rounded p-0.5 text-[#9A9F97] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#E2E6EE]/60 hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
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

      {/* 2-Column Day Table Modal (1 bên là ngày, 1 bên là list công việc đã note) */}
      <Modal
        open={Boolean(dayTableISO)}
        onClose={() => setDayTableISO(null)}
        title="Chi tiết lịch trong ngày"
        maxWidthClass="max-w-2xl"
      >
        {dayTableISO && (() => {
          const dayObj = parseISO(dayTableISO);
          const dayList = eventsByDate.get(dayTableISO) ?? [];
          const weekdayText = format(dayObj, 'EEEE', { locale });
          const fullDateText = format(dayObj, 'dd/MM/yyyy');

          return (
            <div className="overflow-hidden rounded-[12px] border border-[#E2E6EE] bg-white dark:border-[#243247] dark:bg-[#162030]">
              <div className="grid divide-y divide-[#E2E6EE] dark:divide-[#243247] sm:grid-cols-[200px_1fr] sm:divide-x sm:divide-y-0">
                {/* Cột trái: Thông tin ngày */}
                <div className="flex flex-col justify-between bg-[#F7F8FA] p-5 dark:bg-[#0D1521]">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F83CC]">
                      {weekdayText}
                    </p>
                    <p className="tabular-nums font-display mt-1 text-4xl font-bold text-[#183153] dark:text-[#7FA8DF]">
                      {dayObj.getDate()}
                    </p>
                    <p className="tabular-nums mt-1 text-xs font-medium text-[#7B8494] dark:text-[#94A3B8]">
                      {fullDateText}
                    </p>
                    <div className="mt-4 inline-flex items-center rounded-full bg-[#A8DCC8]/30 px-2.5 py-1 text-[11px] font-semibold text-[#183153] dark:bg-[#1F4A3D] dark:text-[#A8DCC8]">
                      {dayList.length} công việc đã note
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const targetISO = dayTableISO;
                      setDayTableISO(null);
                      onSelectDay(targetISO);
                    }}
                    className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-[9px] bg-[#183153] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#1F3F6B] dark:bg-[#4F83CC] dark:hover:bg-[#3B6DB3]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('createEvent')}</span>
                  </button>
                </div>

                {/* Cột phải: Danh sách công việc đã note */}
                <div className="divide-y divide-[#E2E6EE] dark:divide-[#243247]">
                  <div className="grid grid-cols-[120px_1fr] bg-[#F7F8FA]/60 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#7B8494] dark:bg-[#0D1521]/40 dark:text-[#94A3B8]">
                    <span>Thời gian</span>
                    <span>Công việc đã note</span>
                  </div>
                  <div className="max-h-[360px] divide-y divide-[#E2E6EE] overflow-y-auto dark:divide-[#243247]">
                    {dayList.map((ev) => {
                      const style = getEventEditorialStyle(ev.color, ev.category);
                      const catMeta = getCategoryMeta(ev.category);
                      const statusMeta = getStatusMeta(ev.status);
                      const isCancelled = ev.status === 'cancelled';

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setDayTableISO(null);
                            onSelectEvent(ev);
                          }}
                          className={`grid w-full grid-cols-[120px_1fr] items-start gap-2 px-4 py-3 text-left transition hover:bg-[#F7F8FA] dark:hover:bg-[#1E2B40]/60 ${
                            isCancelled ? 'opacity-55' : ''
                          }`}
                        >
                          <div className="flex items-center gap-1.5 pt-0.5 text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-[#4F83CC]" />
                            <span className="tabular-nums">
                              {ev.is_all_day
                                ? 'Cả ngày'
                                : `${formatTimeDisplay(ev.start_time)} - ${formatTimeDisplay(ev.end_time)}`}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: style.accent }}
                              />
                              <span
                                className={`truncate text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7] ${
                                  isCancelled ? 'line-through' : ''
                                }`}
                              >
                                {ev.title}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#7B8494] dark:text-[#94A3B8]">
                              <span className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-medium dark:bg-[#0D1521]">
                                {t(`cat_${ev.category}` as TranslationKey) || catMeta.label}
                              </span>
                              <span>· {statusMeta.label}</span>
                              {ev.location && (
                                <span className="inline-flex items-center gap-1 truncate">
                                  · <MapPin className="h-3 w-3 shrink-0" />
                                  {ev.location}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
