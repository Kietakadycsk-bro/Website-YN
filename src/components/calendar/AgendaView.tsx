import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Clock, MapPin } from 'lucide-react';
import type { CalendarEvent } from '@/types/database';
import { getCategoryMeta, getEventEditorialStyle, getStatusMeta } from '@/types/calendar';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTodayHoChiMinh } from '@/utils/timezone';

interface AgendaViewProps {
  events: CalendarEvent[];
  onSelectEvent: (event: CalendarEvent) => void;
}

export function AgendaView({ events, onSelectEvent }: AgendaViewProps) {
  const { formatTimeDisplay } = usePreferences();
  const todayISO = getTodayHoChiMinh();

  const groupedByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const sorted = [...events].sort((a, b) =>
      a.event_date === b.event_date
        ? a.start_time.localeCompare(b.start_time)
        : a.event_date.localeCompare(b.event_date)
    );
    for (const ev of sorted) {
      const list = map.get(ev.event_date) ?? [];
      list.push(ev);
      map.set(ev.event_date, list);
    }
    return Array.from(map.entries());
  }, [events]);

  if (groupedByDate.length === 0) {
    return (
      <div className="rounded-xl border border-[#E5E8EF] bg-white p-12 text-center dark:border-[#2B3748] dark:bg-[#172130]">
        <p className="font-display text-base font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
          Không có sự kiện nào phù hợp
        </p>
        <p className="mt-1 text-xs text-[#7B8494] dark:text-[#94A3B8]">
          Thử thay đổi bộ lọc danh mục / trạng thái hoặc tạo sự kiện mới.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groupedByDate.map(([dateISO, dayEvents]) => {
        const isToday = dateISO === todayISO;
        const dateLabel = format(parseISO(dateISO), 'EEEE, dd/MM/yyyy', { locale: vi });

        return (
          <section
            key={dateISO}
            className="overflow-hidden rounded-xl border border-[#E5E8EF] bg-white dark:border-[#2B3748] dark:bg-[#172130]"
          >
            <div className="flex items-center justify-between border-b border-[#E5E8EF] bg-[#F7F8FA] px-5 py-3 dark:border-[#2B3748] dark:bg-[#0F1722]/60">
              <div className="flex items-center gap-2.5">
                <h3 className="font-display text-sm font-semibold capitalize text-[#202B3C] dark:text-[#F1F5F9]">
                  {dateLabel}
                </h3>
                {isToday && (
                  <span className="rounded-full bg-[#183153] px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-[#4F83CC]">
                    Hôm nay
                  </span>
                )}
              </div>
              <span className="tabular-nums text-xs text-[#7B8494] dark:text-[#94A3B8]">
                {dayEvents.length} sự kiện
              </span>
            </div>

            <div className="divide-y divide-[#E5E8EF] dark:divide-[#2B3748]">
              {dayEvents.map((ev) => {
                const style = getEventEditorialStyle(ev.color, ev.category);
                const cat = getCategoryMeta(ev.category);
                const status = getStatusMeta(ev.status);

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className="flex w-full flex-col justify-between gap-2 px-5 py-3.5 text-left transition-colors hover:bg-[#F7F8FA]/80 dark:hover:bg-[#1F2C3F]/60 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: style.accent }}
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
                          {ev.title}
                        </p>
                        <div className="tabular-nums mt-1 flex flex-wrap items-center gap-3 text-xs text-[#7B8494] dark:text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {ev.is_all_day
                              ? 'Cả ngày'
                              : `${formatTimeDisplay(ev.start_time)} – ${formatTimeDisplay(ev.end_time)}`}
                          </span>
                          <span>{cat.label}</span>
                          {ev.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              <span className="truncate">{ev.location}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:self-center ${status.badgeClass}`}>
                      {status.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
