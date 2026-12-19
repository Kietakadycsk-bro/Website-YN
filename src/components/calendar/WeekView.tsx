import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { format } from 'date-fns';
import { GripVertical, MapPin, Plus } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getEventEditorialStyle } from '@/types/calendar';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getDateFnsLocale, type TranslationKey } from '@/i18n/translations';
import {
  formatDateISO,
  getNowMinutesHoChiMinh,
  getTodayHoChiMinh,
  getWeekDays,
  minutesToTime,
  normalizeTimeHHMM,
  timeToMinutes,
} from '@/utils/timezone';

interface WeekViewProps {
  anchorDate: Date;
  events: CalendarEvent[];
  canEditEvent?: (event: CalendarEvent) => boolean;
  onSelectSlot: (dateISO: string, startTime: string, endTime: string) => void;
  onSelectEvent: (event: CalendarEvent) => void;
  onMoveEvent: (
    eventId: string,
    newDateISO: string,
    newStartTime: string,
    newEndTime: string
  ) => Promise<void>;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 60;

/**
 * Computes side-by-side column indices for overlapping events in the same day.
 */
function layoutOverlappingEvents(dayEvents: CalendarEvent[]) {
  const sorted = [...dayEvents].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const positioned: Array<{
    event: CalendarEvent;
    col: number;
    totalCols: number;
  }> = [];

  let cluster: CalendarEvent[] = [];
  let clusterEnd = -1;

  const flushCluster = () => {
    if (cluster.length === 0) return;
    const colsEnd: number[] = [];
    const assigned: Array<{ event: CalendarEvent; col: number }> = [];

    for (const ev of cluster) {
      const start = timeToMinutes(ev.start_time);
      const end = Math.max(start + 15, timeToMinutes(ev.end_time));
      let colIdx = colsEnd.findIndex((cEnd) => cEnd <= start);
      if (colIdx === -1) {
        colIdx = colsEnd.length;
        colsEnd.push(end);
      } else {
        colsEnd[colIdx] = end;
      }
      assigned.push({ event: ev, col: colIdx });
    }

    const totalCols = Math.max(1, colsEnd.length);
    for (const item of assigned) {
      positioned.push({ event: item.event, col: item.col, totalCols });
    }
    cluster = [];
    clusterEnd = -1;
  };

  for (const ev of sorted) {
    const start = timeToMinutes(ev.start_time);
    const end = Math.max(start + 15, timeToMinutes(ev.end_time));
    if (cluster.length === 0 || start < clusterEnd) {
      cluster.push(ev);
      clusterEnd = Math.max(clusterEnd, end);
    } else {
      flushCluster();
      cluster.push(ev);
      clusterEnd = end;
    }
  }
  flushCluster();
  return positioned;
}

export function WeekView({
  anchorDate,
  events,
  canEditEvent,
  onSelectSlot,
  onSelectEvent,
  onMoveEvent,
}: WeekViewProps) {
  const { lang, t } = useTranslation();
  const { weekStartsOn, formatTimeDisplay } = usePreferences();
  const locale = getDateFnsLocale(lang);
  const scrollRef = useRef<HTMLDivElement>(null);
  const days = useMemo(() => getWeekDays(anchorDate, weekStartsOn), [anchorDate, weekStartsOn]);
  const todayISO = getTodayHoChiMinh();
  const nowMinutes = getNowMinutesHoChiMinh();
  const [mobileDayISO, setMobileDayISO] = useState<string>(() => {
    const dayISOs = getWeekDays(anchorDate, weekStartsOn).map((d) => formatDateISO(d));
    return dayISOs.includes(todayISO) ? todayISO : dayISOs[0];
  });

  useEffect(() => {
    const dayISOs = days.map((d) => formatDateISO(d));
    if (!dayISOs.includes(mobileDayISO)) {
      setMobileDayISO(dayISOs.includes(todayISO) ? todayISO : dayISOs[0]);
    }
  }, [days, mobileDayISO, todayISO]);

  const mobileDayEvents = useMemo(
    () =>
      events
        .filter((ev) => ev.event_date === mobileDayISO)
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [events, mobileDayISO]
  );

  const [draggingEvent, setDraggingEvent] = useState<{
    event: CalendarEvent;
    offsetMinutes: number;
  } | null>(null);
  const [dropPreview, setDropPreview] = useState<{
    dateISO: string;
    startMinutes: number;
  } | null>(null);

  const [resizing, setResizing] = useState<{
    event: CalendarEvent;
    previewEndMinutes: number;
  } | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 7 * HOUR_HEIGHT;
    }
  }, []);

  const handleResizeStart = (e: React.MouseEvent, ev: CalendarEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const startMin = timeToMinutes(ev.start_time);
    const initialEndMin = timeToMinutes(ev.end_time);
    let latestEndMin = initialEndMin;

    setResizing({ event: ev, previewEndMinutes: initialEndMin });

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = moveEvent.clientY - startY;
      const snapped = Math.round((initialEndMin + deltaY) / 15) * 15;
      latestEndMin = Math.max(startMin + 15, Math.min(23 * 60 + 59, snapped));
      setResizing({ event: ev, previewEndMinutes: latestEndMin });
    };

    const onMouseUp = async () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setResizing(null);
      if (latestEndMin !== initialEndMin) {
        await onMoveEvent(
          ev.id,
          ev.event_date,
          normalizeTimeHHMM(ev.start_time),
          minutesToTime(latestEndMin)
        );
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const layoutByDate = useMemo(() => {
    const map = new Map<string, ReturnType<typeof layoutOverlappingEvents>>();
    for (const day of days) {
      const iso = formatDateISO(day);
      const dayEvs = events.filter((ev) => ev.event_date === iso);
      map.set(iso, layoutOverlappingEvents(dayEvs));
    }
    return map;
  }, [events, days]);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, ev: CalendarEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = Math.max(0, e.clientY - rect.top);
    setDraggingEvent({ event: ev, offsetMinutes: offsetY });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ev.id);
  };

  const computeSnappedMinutes = (e: DragEvent<HTMLDivElement>, offsetMinutes: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawY = e.clientY - rect.top - offsetMinutes;
    const snapped = Math.round(rawY / 15) * 15;
    return Math.max(0, Math.min(23 * 60 + 45, snapped));
  };

  const handleDragOverColumn = (e: DragEvent<HTMLDivElement>, dateISO: string) => {
    if (!draggingEvent) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const startMinutes = computeSnappedMinutes(e, draggingEvent.offsetMinutes);
    setDropPreview({ dateISO, startMinutes });
  };

  const handleDropColumn = async (e: DragEvent<HTMLDivElement>, dateISO: string) => {
    e.preventDefault();
    if (!draggingEvent) return;

    const { event, offsetMinutes } = draggingEvent;
    const oldStart = timeToMinutes(event.start_time);
    const oldEnd = timeToMinutes(event.end_time);
    const duration = Math.max(15, oldEnd - oldStart);

    let newStart = computeSnappedMinutes(e, offsetMinutes);
    if (newStart + duration > 24 * 60 - 1) {
      newStart = Math.max(0, 24 * 60 - 1 - duration);
    }
    const newEnd = newStart + duration;

    setDraggingEvent(null);
    setDropPreview(null);

    await onMoveEvent(
      event.id,
      dateISO,
      minutesToTime(newStart),
      minutesToTime(newEnd)
    );
  };

  const handleDragEnd = () => {
    setDraggingEvent(null);
    setDropPreview(null);
  };

  return (
    <div>
      {/* MOBILE (< md): 7-Day Strip + Clean Vertical Agenda (No Horizontal Scroll) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520] md:hidden">
        <div className="grid grid-cols-7 border-b border-[#E4E5DC] bg-[#F0F1E9]/70 p-1.5 dark:border-[#303C34] dark:bg-[#233029]/60">
          {days.map((day) => {
            const iso = formatDateISO(day);
            const active = iso === mobileDayISO;
            const isToday = iso === todayISO;
            const hasEvents = events.some((e) => e.event_date === iso);

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setMobileDayISO(iso)}
                className={`flex flex-col items-center rounded-[8px] py-1.5 transition-colors ${
                  active
                    ? 'bg-white text-[#183D32] ring-1 ring-[#E4E5DC] dark:bg-[#1B2520] dark:text-[#78A98C] dark:ring-[#303C34]'
                    : 'text-[#747D73] dark:text-[#A3AEA5]'
                }`}
              >
                <span className="text-[10px] font-semibold uppercase">
                  {format(day, 'EEE', { locale })}
                </span>
                <span
                  className={`tabular-nums mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    isToday ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]' : ''
                  }`}
                >
                  {format(day, 'dd')}
                </span>
                <span
                  className={`mt-0.5 h-1 w-1 rounded-full ${
                    hasEvents ? 'bg-[#3F745B] dark:bg-[#78A98C]' : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#747D73] dark:text-[#A3AEA5]">
              {mobileDayISO}
            </span>
            <button
              type="button"
              onClick={() => onSelectSlot(mobileDayISO, '09:00', '10:00')}
              className="inline-flex items-center gap-1 rounded-lg bg-[#DDE8DC]/60 px-2.5 py-1 text-[11px] font-semibold text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]"
            >
              <Plus className="h-3 w-3" />
              <span>{t('createEvent')}</span>
            </button>
          </div>

          {mobileDayEvents.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#9A9F97] dark:text-[#A3AEA5]">
              {t('noEventsToday')}
            </p>
          ) : (
            <div className="space-y-2">
              {mobileDayEvents.map((ev) => {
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
                    className="w-full rounded-[9px] border p-3 text-left"
                  >
                      <p className="tabular-nums text-[11px] font-medium text-[#7B8494] dark:text-[#94A3B8]">
                        {formatTimeDisplay(ev.start_time)} – {formatTimeDisplay(ev.end_time)} ·{' '}
                        {t(`cat_${ev.category}` as TranslationKey)}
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
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP & TABLET (>= md): Full 7-Column Drag & Drop Grid */}
      <div className="hidden overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520] md:block">
      {/* Week Header */}
      <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[#E4E5DC] bg-[#F0F1E9]/70 dark:border-[#303C34] dark:bg-[#233029]/60">
        <div className="flex items-center justify-center border-r border-[#E4E5DC] py-2.5 text-[10px] font-semibold tracking-wider text-[#9A9F97] dark:border-[#303C34] dark:text-[#A3AEA5]">
          GMT+7
        </div>
        {days.map((day) => {
          const dateISO = formatDateISO(day);
          const isToday = dateISO === todayISO;
          return (
            <div
              key={dateISO}
              className={`flex flex-col items-center justify-center border-r border-[#E4E5DC] py-2 last:border-r-0 dark:border-[#303C34] ${
                isToday ? 'bg-[#DDE8DC]/40 dark:bg-[#233029]' : ''
              }`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#747D73] dark:text-[#A3AEA5]">
                {format(day, 'EEE')}
              </span>
              <span
                className={`tabular-nums mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  isToday
                    ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]'
                    : 'text-[#202720] dark:text-[#F0F2ED]'
                }`}
              >
                {format(day, 'dd')}
              </span>
            </div>
          );
        })}
      </div>

      {/* Scrollable 24h Time Grid */}
      <div ref={scrollRef} className="max-h-[660px] overflow-y-auto">
        <div className="grid min-w-[720px] grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          {/* Time Axis */}
          <div className="relative border-r border-[#E4E5DC] bg-[#F6F5EF]/50 dark:border-[#303C34] dark:bg-[#121915]/40">
            {HOURS.map((hour) => (
              <div key={hour} style={{ height: HOUR_HEIGHT }} className="relative pr-2 text-right">
                <span className="tabular-nums relative -top-2 text-[11px] font-medium text-[#9A9F97] dark:text-[#A3AEA5]">
                  {String(hour).padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>

          {/* 7 Day Columns */}
          {days.map((day) => {
            const dateISO = formatDateISO(day);
            const isToday = dateISO === todayISO;
            const positioned = layoutByDate.get(dateISO) ?? [];

            return (
              <div
                key={dateISO}
                onDragOver={(e) => handleDragOverColumn(e, dateISO)}
                onDrop={(e) => handleDropColumn(e, dateISO)}
                className={`relative border-r border-[#E4E5DC] last:border-r-0 dark:border-[#303C34] ${
                  isToday ? 'bg-[#DDE8DC]/15 dark:bg-[#233029]/25' : ''
                }`}
                style={{ height: 24 * HOUR_HEIGHT }}
              >
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    onClick={() =>
                      onSelectSlot(
                        dateISO,
                        `${String(hour).padStart(2, '0')}:00`,
                        `${String(Math.min(23, hour + 1)).padStart(2, '0')}:00`
                      )
                    }
                    style={{ height: HOUR_HEIGHT }}
                    className="cursor-pointer border-b border-[#E4E5DC]/75 transition-colors hover:bg-[#DDE8DC]/25 dark:border-[#303C34]/75 dark:hover:bg-[#233029]/50"
                  />
                ))}

                {/* Current Time Indicator */}
                {isToday && (
                  <div
                    className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                    style={{ top: nowMinutes }}
                  >
                    <span className="-ml-1 h-2 w-2 rounded-full bg-[#3F745B] dark:bg-[#78A98C]" />
                    <div className="h-[1.5px] flex-1 bg-[#3F745B] dark:bg-[#78A98C]" />
                  </div>
                )}

                {dropPreview?.dateISO === dateISO && (
                  <div
                    className="pointer-events-none absolute left-1 right-1 z-30 rounded-[8px] border border-dashed border-[#3F745B] bg-[#DDE8DC]/60 px-2 py-0.5 text-[10px] font-semibold text-[#183D32] dark:border-[#78A98C] dark:bg-[#233029]/80 dark:text-[#78A98C]"
                    style={{
                      top: dropPreview.startMinutes,
                      height: 36,
                    }}
                  >
                    Drop at {minutesToTime(dropPreview.startMinutes)}
                  </div>
                )}

                {positioned.map(({ event: ev, col, totalCols }) => {
                  const startMin = timeToMinutes(ev.start_time);
                  const isEditable = canEditEvent ? canEditEvent(ev) : true;
                  const isResizingThis = resizing?.event.id === ev.id;
                  const endMin = isResizingThis
                    ? resizing.previewEndMinutes
                    : timeToMinutes(ev.end_time);
                  const height = Math.max(26, endMin - startMin);
                  const style = getEventEditorialStyle(ev.color, ev.category);
                  const isCancelled = ev.status === 'cancelled';

                  const widthPct = 100 / totalCols;
                  const leftPct = col * widthPct;

                  return (
                    <div
                      key={ev.id}
                      draggable={isEditable && !isResizingThis}
                      onDragStart={(e) => isEditable && handleDragStart(e, ev)}
                      onDragEnd={handleDragEnd}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(ev);
                      }}
                      style={{
                        top: startMin,
                        height,
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                        backgroundColor: `${style.accent}18`,
                        borderColor: `${style.accent}38`,
                        borderLeft: `3.5px solid ${style.accent}`,
                      }}
                      className={`group absolute z-10 flex flex-col overflow-hidden rounded-[7px] border px-2 py-1.5 text-left transition-all hover:z-20 hover:brightness-95 dark:hover:brightness-110 ${
                        isEditable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                      } ${isCancelled ? 'opacity-50 line-through' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p
                          className={`text-[11px] font-semibold leading-snug text-[#202720] dark:text-[#F0F2ED] break-words ${
                            height >= 75 ? 'line-clamp-2' : 'truncate'
                          }`}
                        >
                          {ev.title}
                        </p>
                        {isEditable && (
                          <GripVertical className="mt-0.5 h-3 w-3 shrink-0 text-[#9A9F97] opacity-0 transition-opacity group-hover:opacity-100" />
                        )}
                      </div>

                      {height >= 38 && (
                        <p className="tabular-nums mt-0.5 shrink-0 text-[10px] font-medium text-[#7B8494] dark:text-[#94A3B8]">
                          {formatTimeDisplay(ev.start_time)} –{' '}
                          {isResizingThis
                            ? formatTimeDisplay(minutesToTime(endMin))
                            : formatTimeDisplay(ev.end_time)}
                        </p>
                      )}

                      {height >= 58 && ev.location && (
                        <p
                          className={`mt-1 flex items-start gap-1 text-[10px] leading-snug text-[#747D73] dark:text-[#A3AEA5] ${
                            height >= 90 ? 'line-clamp-2' : 'truncate'
                          }`}
                        >
                          <MapPin className="mt-0.5 h-2.5 w-2.5 shrink-0" />
                          <span className="break-words">{ev.location}</span>
                        </p>
                      )}

                      {height >= 110 && ev.description && (
                        <p className="mt-1.5 line-clamp-4 break-words border-t border-[#E4E5DC]/70 pt-1 text-[10px] leading-relaxed text-[#747D73] dark:border-[#303C34] dark:text-[#A3AEA5]">
                          {ev.description}
                        </p>
                      )}

                      {/* Bottom Resize Handle */}
                      {isEditable && (
                        <div
                          onMouseDown={(e) => handleResizeStart(e, ev)}
                          title="Kéo để đổi thời lượng"
                          className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <div className="mx-auto mt-0.5 h-0.5 w-6 rounded-full bg-[#3F745B]/60 dark:bg-[#78A98C]/70" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}
