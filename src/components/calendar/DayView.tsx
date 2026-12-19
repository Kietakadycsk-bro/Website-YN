import { useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, Check, Clock, MapPin } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getCategoryMeta, getEventEditorialStyle, getStatusMeta } from '@/types/calendar';
import { usePreferences } from '@/contexts/PreferencesContext';
import {
  formatDateISO,
  getNowMinutesHoChiMinh,
  getTodayHoChiMinh,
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

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 60;

function formatDuration(startTime: string, endTime: string): string {
  const diff = Math.max(0, timeToMinutes(endTime) - timeToMinutes(startTime));
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function layoutDayOverlaps(dayEvents: CalendarEvent[]) {
  const sorted = [...dayEvents].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const result: Array<{ event: CalendarEvent; col: number; totalCols: number; hasConflict: boolean }> = [];
  let cluster: CalendarEvent[] = [];
  let clusterEnd = -1;

  const flush = () => {
    if (cluster.length === 0) return;
    const colsEnd: number[] = [];
    const assigned: Array<{ event: CalendarEvent; col: number }> = [];
    for (const ev of cluster) {
      const start = timeToMinutes(ev.start_time);
      const end = Math.max(start + 15, timeToMinutes(ev.end_time));
      let colIdx = colsEnd.findIndex((e) => e <= start);
      if (colIdx === -1) {
        colIdx = colsEnd.length;
        colsEnd.push(end);
      } else {
        colsEnd[colIdx] = end;
      }
      assigned.push({ event: ev, col: colIdx });
    }
    const totalCols = Math.max(1, colsEnd.length);
    const hasConflict = cluster.length > 1 && totalCols > 1;
    for (const item of assigned) {
      result.push({ ...item, totalCols, hasConflict });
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
      flush();
      cluster.push(ev);
      clusterEnd = end;
    }
  }
  flush();
  return result;
}

export function DayView({
  anchorDate,
  events,
  canEditEvent,
  onSelectSlot,
  onSelectEvent,
  onToggleComplete,
}: DayViewProps) {
  const { formatTimeDisplay } = usePreferences();
  const scrollRef = useRef<HTMLDivElement>(null);
  const dateISO = formatDateISO(anchorDate);
  const isToday = dateISO === getTodayHoChiMinh();
  const nowMinutes = getNowMinutesHoChiMinh();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 6.5 * HOUR_HEIGHT;
    }
  }, []);

  const dayEvents = useMemo(
    () =>
      events
        .filter((ev) => ev.event_date === dateISO)
        .sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [events, dateISO]
  );

  const allDayEvents = useMemo(() => dayEvents.filter((ev) => ev.is_all_day), [dayEvents]);
  const timedEvents = useMemo(() => dayEvents.filter((ev) => !ev.is_all_day), [dayEvents]);
  const positioned = useMemo(() => layoutDayOverlaps(timedEvents), [timedEvents]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E8EF] bg-white dark:border-[#2B3748] dark:bg-[#172130]">
      {/* All-Day Strip */}
      {allDayEvents.length > 0 && (
        <div className="border-b border-[#E5E8EF] bg-[#F7F8FA] px-4 py-2.5 dark:border-[#2B3748] dark:bg-[#0F1722]/60">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#7B8494]">
            Cả ngày
          </p>
          <div className="flex flex-wrap gap-2">
            {allDayEvents.map((ev) => {
              const style = getEventEditorialStyle(ev.color, ev.category);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  style={{
                    backgroundColor: `${style.accent}18`,
                    borderLeft: `3px solid ${style.accent}`,
                  }}
                  className="rounded-md px-2.5 py-1 text-xs font-semibold text-[#202B3C] dark:text-[#F1F5F9]"
                >
                  {ev.title}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 00:00 - 24:00 Timeline */}
      <div ref={scrollRef} className="max-h-[680px] overflow-y-auto">
        <div className="grid grid-cols-[64px_1fr]">
          {/* Time Gutter */}
          <div className="border-r border-[#E5E8EF] bg-[#F7F8FA]/60 dark:border-[#2B3748] dark:bg-[#0F1722]/40">
            {HOURS.map((hour) => (
              <div key={hour} style={{ height: HOUR_HEIGHT }} className="relative pr-2.5 text-right">
                <span className="tabular-nums relative -top-2 text-[11px] font-medium text-[#7B8494] dark:text-[#94A3B8]">
                  {formatTimeDisplay(`${String(hour).padStart(2, '0')}:00`)}
                </span>
              </div>
            ))}
          </div>

          {/* Positioned Timeline Column */}
          <div className="relative" style={{ height: 24 * HOUR_HEIGHT }}>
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
                className="cursor-pointer border-b border-[#E5E8EF]/80 transition-colors hover:bg-[#EBF2FC]/40 dark:border-[#2B3748]/80 dark:hover:bg-[#4F83CC]/10"
              />
            ))}

            {/* Current Time Line */}
            {isToday && (
              <div
                className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                style={{ top: nowMinutes }}
              >
                <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-[#4F83CC]" />
                <div className="h-[2px] flex-1 bg-[#4F83CC]" />
              </div>
            )}

            {/* Events */}
            {positioned.map(({ event: ev, col, totalCols, hasConflict }) => {
              const startMin = timeToMinutes(ev.start_time);
              const endMin = timeToMinutes(ev.end_time);
              const height = Math.max(36, endMin - startMin);
              const style = getEventEditorialStyle(ev.color, ev.category);
              const cat = getCategoryMeta(ev.category);
              const statusMeta = getStatusMeta(ev.status);
              const isCompleted = ev.status === 'completed';
              const isEditable = canEditEvent ? canEditEvent(ev) : false;

              const widthPct = 100 / totalCols;
              const leftPct = col * widthPct;

              return (
                <div
                  key={ev.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEvent(ev);
                  }}
                  style={{
                    top: startMin,
                    height,
                    left: `calc(${leftPct}% + 6px)`,
                    width: `calc(${widthPct}% - 12px)`,
                    backgroundColor: `${style.accent}15`,
                    borderColor: `${style.accent}35`,
                    borderLeft: `4px solid ${style.accent}`,
                  }}
                  className={`group absolute z-10 flex cursor-pointer flex-col justify-between overflow-hidden rounded-lg border px-3 py-2 text-left transition-all hover:z-20 hover:brightness-95 dark:hover:brightness-110 ${
                    ev.status === 'cancelled' || isCompleted ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      {onToggleComplete && isEditable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleComplete(ev);
                          }}
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            isCompleted
                              ? 'border-[#2E7D60] bg-[#2E7D60] text-white'
                              : 'border-[#D1D6E0] bg-white text-transparent hover:border-[#183153] dark:border-[#2B3748] dark:bg-[#0F1722]'
                          }`}
                        >
                          <Check className="h-3 w-3 stroke-[2.5]" />
                        </button>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[13px] font-semibold text-[#202B3C] dark:text-[#F1F5F9] ${
                              isCompleted || ev.status === 'cancelled' ? 'line-through' : ''
                            }`}
                          >
                            {ev.title}
                          </span>
                          {hasConflict && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#F3B66D]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#9A5B13] dark:text-[#F3B66D]">
                              <AlertTriangle className="h-2.5 w-2.5" /> Trùng giờ
                            </span>
                          )}
                        </div>
                        <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#7B8494] dark:text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimeDisplay(ev.start_time)} – {formatTimeDisplay(ev.end_time)}
                          </span>
                          <span>({formatDuration(ev.start_time, ev.end_time)})</span>
                          <span>· {cat.label}</span>
                          {ev.location && height >= 54 && (
                            <span className="inline-flex items-center gap-1">
                              · <MapPin className="h-3 w-3" /> {ev.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline-block ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
