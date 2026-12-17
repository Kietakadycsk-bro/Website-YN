import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, Clock, Compass, Download, ExternalLink, MapPin, Printer } from 'lucide-react';
import { downloadScheduleIcs } from '@/utils/icsExport';
import { SecondaryButton } from '@/components/ui/Button';
import { scheduleService } from '@/services/scheduleService';
import { eventService } from '@/services/eventService';
import type { CalendarEvent, Schedule } from '@/types/database';
import { getCategoryMeta } from '@/types/calendar';
import { normalizeTimeHHMM } from '@/utils/timezone';

export function PublicSchedulePage() {
  const { slug } = useParams<{ slug: string }>();
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    scheduleService
      .getPublicScheduleBySlug(slug)
      .then(async (sched) => {
        setSchedule(sched);
        if (sched) {
          const evs = await eventService.listPublicEventsBySchedule(sched.id);
          setEvents(evs);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500">Đang tải lịch trình công khai...</p>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
        <Compass className="h-10 w-10 text-navy-600" />
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Lịch trình không tồn tại hoặc ở chế độ riêng tư
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Vui lòng kiểm tra lại đường link chia sẻ với chủ sở hữu.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5EF] px-4 py-12 dark:bg-[#121915]">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="rounded-[12px] border border-[#E4E5DC] bg-white p-8 dark:border-[#303C34] dark:bg-[#1B2520]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDE8DC] px-3 py-1 text-[11px] font-semibold text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]">
              <Compass className="h-3.5 w-3.5" /> Lịch trình của tôi
            </span>
            <div className="print-hidden flex items-center gap-2">
              <SecondaryButton type="button" onClick={() => downloadScheduleIcs(schedule, events)}>
                <Download className="h-3.5 w-3.5" />
                <span>Add to Calendar (.ics)</span>
              </SecondaryButton>
              <SecondaryButton type="button" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                <span>Export PDF</span>
              </SecondaryButton>
            </div>
          </div>
          <h1 className="font-display mt-3 text-[28px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
            {schedule.title}
          </h1>
          {schedule.description && (
            <p className="mt-2 text-[14px] leading-relaxed text-[#747D73] dark:text-[#A3AEA5]">
              {schedule.description}
            </p>
          )}
        </header>

        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Lịch trình này chưa có sự kiện nào được thêm.
            </div>
          ) : (
            events.map((ev) => (
              <div
                key={ev.id}
                style={{ borderLeft: `4px solid ${ev.color}` }}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="rounded-lg px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{ backgroundColor: `${ev.color}18`, color: ev.color }}
                  >
                    {getCategoryMeta(ev.category).label}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {ev.event_date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {normalizeTimeHHMM(ev.start_time)} –{' '}
                      {normalizeTimeHHMM(ev.end_time)}
                    </span>
                  </div>
                </div>

                <h2 className="mt-2.5 text-lg font-semibold text-slate-900 dark:text-white">
                  {ev.title}
                </h2>
                {ev.description && (
                  <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                    {ev.description}
                  </p>
                )}

                {ev.location && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{ev.location}</span>
                    {ev.google_maps_url && (
                      <a
                        href={ev.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-navy-600 hover:underline dark:text-navy-400"
                      >
                        Maps <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {ev.image_url && (
                  <img
                    src={ev.image_url}
                    alt={ev.title}
                    className="mt-4 h-48 w-full rounded-xl object-cover"
                  />
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
