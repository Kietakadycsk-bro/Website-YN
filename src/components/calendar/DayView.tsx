import { useMemo } from 'react';
import { Check, Clock, ExternalLink, MapPin, Plus } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getEventEditorialStyle } from '@/types/calendar';
import { useTranslation } from '@/contexts/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import {
  formatDateISO,
  getNowMinutesHoChiMinh,
  getTodayHoChiMinh,
  normalizeTimeHHMM,
  timeToMinutes,
} from '@/utils/timezone';

interface DayViewProps {
  anchorDate: Date;
  events: CalendarEvent[];
  canEditEvent?: (event: CalendarEvent) => boolean;
  onSelectSlot: (dateISO: string, startTime: string, endTime: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onToggleComplete?: (event: CalendarEvent) => void;
}

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

export function DayView({
  anchorDate,
  events,
  canEditEvent,
  onSelectSlot,
  onSelectEvent,
  onToggleComplete,
}: DayViewProps) {
  const { t } = useTranslation();
  const dateISO = formatDateISO(anchorDate);
  const isToday = dateISO === getTodayHoChiMinh();
  const nowMinutes = getNowMinutesHoChiMinh();

  const dayEvents = useMemo(
    () =>
      events
        .filter((ev) => ev.event_date === dateISO)
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [events, dateISO]
  );

  return (
    <div className="overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520]">
      {/* Hourly Timeline */}
      <div className="divide-y divide-[#E4E5DC] dark:divide-[#303C34]">
        {HOURS.map((hour) => {
          const slotStart = `${String(hour).padStart(2, '0')}:00`;
          const slotEnd = `${String(Math.min(23, hour + 1)).padStart(2, '0')}:00`;
          const slotEvents = dayEvents.filter((ev) => {
            const startHour = Math.floor(timeToMinutes(ev.start_time) / 60);
            return startHour === hour;
          });

          const isCurrentHour = isToday && Math.floor(nowMinutes / 60) === hour;

          return (
            <div
              key={hour}
              className={`group flex min-h-[72px] transition-colors ${
                isCurrentHour ? 'bg-[#DDE8DC]/20 dark:bg-[#233029]/45' : ''
              }`}
            >
              <div className="w-20 shrink-0 border-r border-[#E4E5DC] px-3 py-3 text-right dark:border-[#303C34]">
                <span
                  className={`tabular-nums text-xs font-medium ${
                    isCurrentHour
                      ? 'font-semibold text-[#183D32] dark:text-[#78A98C]'
                      : 'text-[#9A9F97] dark:text-[#A3AEA5]'
                  }`}
                >
                  {slotStart}
                </span>
              </div>

              <div
                onClick={() => onSelectSlot(dateISO, slotStart, slotEnd)}
                className="flex flex-1 cursor-pointer flex-col gap-2 p-2.5 transition-colors hover:bg-[#F6F5EF]/70 dark:hover:bg-[#233029]/40"
              >
                {slotEvents.length === 0 ? (
                  <div className="flex h-full items-center opacity-0 transition-opacity group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A9F97] dark:text-[#A3AEA5]">
                      <Plus className="h-3 w-3" /> {t('addEventAt')} {slotStart}
                    </span>
                  </div>
                ) : (
                  slotEvents.map((ev) => {
                    const style = getEventEditorialStyle(ev.color, ev.category);
                    const isCompleted = ev.status === 'completed';

                    return (
                      <div
                        key={ev.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(ev);
                        }}
                        style={{
                          backgroundColor: `${style.accent}14`,
                          borderColor: `${style.accent}35`,
                          borderLeft: `3.5px solid ${style.accent}`,
                        }}
                        className="flex flex-col justify-between gap-2 rounded-[9px] border p-3.5 transition-all hover:brightness-95 dark:hover:brightness-110 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          {onToggleComplete && (!canEditEvent || canEditEvent(ev)) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleComplete(ev);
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

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="tabular-nums inline-flex items-center gap-1 text-xs font-medium text-[#747D73] dark:text-[#A3AEA5]">
                                <Clock className="h-3.5 w-3.5" />
                                {normalizeTimeHHMM(ev.start_time)} – {normalizeTimeHHMM(ev.end_time)}
                              </span>
                              <span className="rounded border border-[#E4E5DC] bg-white px-2 py-0.5 text-[10px] font-medium text-[#747D73] dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#A3AEA5]">
                                {t(`cat_${ev.category}` as TranslationKey)}
                              </span>
                            </div>

                            <h3
                              className={`text-[14px] font-semibold text-[#202720] dark:text-[#F0F2ED] ${
                                ev.status === 'cancelled' || isCompleted ? 'line-through opacity-55' : ''
                              }`}
                            >
                              {ev.title}
                            </h3>

                            {ev.location && (
                              <div className="flex items-center gap-1.5 text-xs text-[#747D73] dark:text-[#A3AEA5]">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{ev.location}</span>
                                {ev.google_maps_url && (
                                  <a
                                    href={ev.google_maps_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-0.5 font-medium text-[#183D32] hover:underline dark:text-[#78A98C]"
                                  >
                                    <span>Maps</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center">
                          <span className="rounded-full border border-[#E4E5DC] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#747D73] dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#A3AEA5]">
                            {t(`status_${ev.status}` as TranslationKey)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
