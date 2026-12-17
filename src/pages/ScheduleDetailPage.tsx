import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Copy, Download, Edit3, Globe, History, Lock, MapPin, Printer, QrCode, User as UserIcon } from 'lucide-react';
import { downloadScheduleIcs } from '@/utils/icsExport';
import { auditService } from '@/services/auditService';
import { ShareModal } from '@/components/schedule/ShareModal';
import { ScheduleFormModal } from '@/components/schedule/ScheduleFormModal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { scheduleService } from '@/services/scheduleService';
import { eventService } from '@/services/eventService';
import type { ActivityLog, CalendarEvent, Schedule } from '@/types/database';
import { getEventEditorialStyle, getStatusMeta } from '@/types/calendar';
import { normalizeTimeHHMM } from '@/utils/timezone';
import { SecondaryButton } from '@/components/ui/Button';

export function ScheduleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      scheduleService.getScheduleById(id),
      eventService.listEventsBySchedule(id),
      auditService.listLogsForSchedule(id),
    ])
      .then(([sched, evs, logList]) => {
        setSchedule(sched);
        setEvents(evs);
        setLogs(logList);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const canEdit = Boolean(user && schedule && (schedule.user_id === user.id || isAdmin));

  const progress = useMemo(() => {
    if (events.length === 0) return 0;
    const completed = events.filter((e) => e.status === 'completed').length;
    return Math.round((completed / events.length) * 100);
  }, [events]);

  if (loading) {
    return <div className="py-12 text-sm text-[#747D73] dark:text-[#A3AEA5]">Loading plan...</div>;
  }

  if (!schedule) {
    return (
      <div className="py-12 text-sm text-[#747D73] dark:text-[#A3AEA5]">
        Plan not found or access denied.
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        to="/schedules"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Plans
      </Link>

      <header className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  schedule.visibility === 'public'
                    ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#78A98C]/20 dark:text-[#78A98C]'
                    : 'border border-[#E4E5DC] bg-[#F6F5EF] text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
                }`}
              >
                {schedule.visibility === 'public' ? (
                  <>
                    <Globe className="h-3 w-3" /> Public
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" /> Private
                  </>
                )}
              </span>
              <span className="tabular-nums text-xs text-[#747D73] dark:text-[#A3AEA5]">
                {events.length} events · {progress}% complete
              </span>
              {schedule.creator_name && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#747D73] dark:text-[#A3AEA5]">
                  <UserIcon className="h-3 w-3" /> {schedule.creator_name}
                </span>
              )}
            </div>

            <h1 className="font-display mt-2.5 text-[24px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
              {schedule.title}
            </h1>
            {schedule.description && (
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#747D73] dark:text-[#A3AEA5]">
                {schedule.description}
              </p>
            )}
          </div>

          <div className="print-hidden flex flex-wrap items-center gap-2">
            {canEdit && (
              <SecondaryButton type="button" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-3.5 w-3.5" />
                <span>Chỉnh sửa</span>
              </SecondaryButton>
            )}
            <SecondaryButton type="button" onClick={() => downloadScheduleIcs(schedule, events)}>
              <Download className="h-3.5 w-3.5" />
              <span>.ICS</span>
            </SecondaryButton>
            <SecondaryButton type="button" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              <span>PDF / Print</span>
            </SecondaryButton>
            {schedule.visibility === 'public' && (
              <>
                <SecondaryButton type="button" onClick={() => setShareOpen(true)}>
                  <QrCode className="h-3.5 w-3.5" />
                  <span>QR Code</span>
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`${window.location.origin}/schedule/${schedule.slug}`);
                    showToast('Public link copied.', 'success');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Public Link</span>
                </SecondaryButton>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#F0F1E9] dark:bg-[#233029]">
          <div
            className="h-full rounded-full bg-[#3F745B] dark:bg-[#78A98C]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <div className="divide-y divide-[#E4E5DC] rounded-[12px] border border-[#E4E5DC] bg-white dark:divide-[#303C34] dark:border-[#303C34] dark:bg-[#1B2520]">
        {events.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#747D73] dark:text-[#A3AEA5]">
            No events in this plan yet.
          </p>
        ) : (
          events.map((ev) => {
            const style = getEventEditorialStyle(ev.color, ev.category);
            return (
              <div
                key={ev.id}
                style={{ borderLeft: `3px solid ${style.accent}` }}
                className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <h3 className="text-[14px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                    {ev.title}
                  </h3>
                  <div className="tabular-nums mt-1.5 flex flex-wrap gap-4 text-xs text-[#747D73] dark:text-[#A3AEA5]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {ev.event_date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {normalizeTimeHHMM(ev.start_time)} –{' '}
                      {normalizeTimeHHMM(ev.end_time)}
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {ev.location}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:self-center ${
                    getStatusMeta(ev.status).badgeClass
                  }`}
                >
                  {getStatusMeta(ev.status).label}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Activity History */}
      {logs.length > 0 && (
        <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-5 dark:border-[#303C34] dark:bg-[#1B2520]">
          <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-[#202720] dark:text-[#F0F2ED]">
            <History className="h-4 w-4 text-[#3F745B] dark:text-[#78A98C]" />
            <span>Lịch sử thay đổi</span>
          </h2>
          <div className="divide-y divide-[#E4E5DC] text-xs dark:divide-[#303C34]">
            {logs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <p className="text-[#747D73] dark:text-[#A3AEA5]">
                  <strong className="font-semibold text-[#202720] dark:text-[#F0F2ED]">
                    {log.actor_name}
                  </strong>{' '}
                  — {log.summary}
                </p>
                <span className="tabular-nums text-[11px] text-[#9A9F97]">
                  {new Date(log.created_at).toLocaleString('vi-VN', {
                    timeZone: 'Asia/Ho_Chi_Minh',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        schedule={schedule}
      />

      <ScheduleFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingSchedule={schedule}
        onSubmit={async (values) => {
          if (!user || !schedule) return;
          const updated = await scheduleService.updateSchedule(schedule.id, user.id, values, isAdmin);
          setSchedule(updated);
          showToast('Đã cập nhật lịch trình.', 'success');
        }}
      />
    </div>
  );
}
