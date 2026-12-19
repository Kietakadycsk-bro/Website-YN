import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import { shareService, type SharedSchedulePayload } from '@/services/shareService';
import { MonthView } from '@/components/calendar/MonthView';
import { WeekView } from '@/components/calendar/WeekView';
import { DayView } from '@/components/calendar/DayView';
import { YearView } from '@/components/calendar/YearView';
import { AgendaView } from '@/components/calendar/AgendaView';
import { Modal } from '@/components/ui/Modal';
import type { CalendarEvent } from '@/types/database';
import { getCategoryMeta, getStatusMeta, type CalendarViewMode } from '@/types/calendar';
import {
  formatDateISO,
  getTodayDateObject,
  getTodayHoChiMinh,
  normalizeTimeHHMM,
  shiftDateByView,
} from '@/utils/timezone';

export function PublicTokenSchedulePage() {
  const { token } = useParams<{ token: string }>();
  const [payload, setPayload] = useState<SharedSchedulePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => getTodayDateObject());
  const [selectedDateISO, setSelectedDateISO] = useState<string>(() => getTodayHoChiMinh());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    shareService
      .getSharedScheduleByToken(token)
      .then((res) => {
        setPayload(res);
        if (res && res.events.length > 0) {
          const firstDate = res.events[0].event_date;
          setAnchorDate(parseISO(firstDate));
          setSelectedDateISO(firstDate);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Không thể tải lịch trình được chia sẻ.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const titleDate = useMemo(() => {
    if (viewMode === 'year') {
      return `Năm ${anchorDate.getFullYear()}`;
    }
    if (viewMode === 'month') {
      const raw = format(anchorDate, 'MMMM yyyy', { locale: vi });
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
    if (viewMode === 'day') {
      const raw = format(anchorDate, 'EEEE, dd/MM/yyyy', { locale: vi });
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
    return `Tuần ${format(anchorDate, 'dd/MM/yyyy')}`;
  }, [anchorDate, viewMode]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-6 dark:bg-[#0D1521]">
        <div className="w-full max-w-3xl space-y-4">
          <div className="h-12 w-64 animate-pulse rounded-[12px] bg-white dark:bg-[#162030]" />
          <div className="h-96 animate-pulse rounded-[12px] border border-[#E2E6EE] bg-white dark:border-[#243247] dark:bg-[#162030]" />
        </div>
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] p-6 text-center dark:bg-[#0D1521]">
        <div className="max-w-md rounded-[14px] border border-[#E2E6EE] bg-white p-8 dark:border-[#243247] dark:bg-[#162030]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E77979]/15 text-[#E77979]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-xl font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
            Liên kết không khả dụng
          </h1>
          <p className="mt-2 text-sm text-[#7B8494] dark:text-[#94A3B8]">
            {error || 'Liên kết chia sẻ này không tồn tại, đã bị chủ sở hữu thu hồi hoặc đã hết hạn.'}
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center justify-center rounded-[9px] bg-[#183153] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#1F3F6B] dark:bg-[#4F83CC]"
          >
            Đi tới trang đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#202B3C] dark:bg-[#0D1521] dark:text-[#EEF2F7]">
      {/* Top public bar */}
      <header className="border-b border-[#E2E6EE] bg-white dark:border-[#243247] dark:bg-[#131C2B]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#183153] text-white dark:bg-[#4F83CC]">
              <CalendarIcon className="h-4 w-4" />
            </div>
            <div className="h-5 w-[1px] bg-[#E2E6EE] dark:bg-[#243247]" />
            <div>
              <h1 className="font-display text-base font-semibold text-[#202B3C] dark:text-[#EEF2F7] sm:text-lg">
                {payload.title}
              </h1>
              <p className="text-[11px] text-[#7B8494] dark:text-[#94A3B8]">
                Lịch trình công khai · Chỉ xem (GMT+7)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A8DCC8]/30 px-3 py-1 text-[11px] font-semibold text-[#183153] dark:bg-[#1F4A3D] dark:text-[#A8DCC8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Chỉ xem</span>
            </span>
            <Link
              to="/login"
              className="rounded-[8px] border border-[#E2E6EE] px-3 py-1.5 text-xs font-medium text-[#202B3C] hover:bg-[#F7F8FA] dark:border-[#243247] dark:text-[#EEF2F7] dark:hover:bg-[#1E2B40]"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E2E6EE] bg-white px-4 py-3 dark:border-[#243247] dark:bg-[#162030]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnchorDate((d) => shiftDateByView(d, viewMode, -1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E2E6EE] text-[#7B8494] hover:bg-[#F7F8FA] dark:border-[#243247] dark:hover:bg-[#1E2B40]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const today = getTodayDateObject();
                setAnchorDate(today);
                setSelectedDateISO(formatDateISO(today));
              }}
              className="rounded-[8px] border border-[#E2E6EE] px-3 py-1.5 text-xs font-medium text-[#202B3C] hover:bg-[#F7F8FA] dark:border-[#243247] dark:text-[#EEF2F7] dark:hover:bg-[#1E2B40]"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate((d) => shiftDateByView(d, viewMode, 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E2E6EE] text-[#7B8494] hover:bg-[#F7F8FA] dark:border-[#243247] dark:hover:bg-[#1E2B40]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-2 font-display text-sm font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
              {titleDate}
            </span>
          </div>

          <div className="inline-flex rounded-[9px] border border-[#E2E6EE] bg-[#F7F8FA] p-1 dark:border-[#243247] dark:bg-[#0D1521]">
            {(
              [
                { id: 'month', label: 'Tháng' },
                { id: 'year', label: 'Năm' },
                { id: 'week', label: 'Tuần' },
                { id: 'day', label: 'Ngày' },
                { id: 'agenda', label: 'Danh sách' },
              ] as { id: CalendarViewMode; label: string }[]
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`rounded-[7px] px-3 py-1 text-xs font-medium transition ${
                  viewMode === mode.id
                    ? 'bg-white text-[#183153] shadow-sm dark:bg-[#162030] dark:text-[#7FA8DF]'
                    : 'text-[#7B8494] hover:text-[#202B3C] dark:text-[#94A3B8]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Calendar Content */}
        {viewMode === 'month' && (
          <MonthView
            anchorDate={anchorDate}
            selectedDateISO={selectedDateISO}
            events={payload.events}
            onSelectDay={(dateISO) => setSelectedDateISO(dateISO)}
            onSelectDateOnly={(dateISO) => setSelectedDateISO(dateISO)}
            onSelectEvent={setSelectedEvent}
            onShowMoreDay={(date, dateISO) => {
              setAnchorDate(date);
              setSelectedDateISO(dateISO);
              setViewMode('day');
            }}
          />
        )}

        {viewMode === 'week' && (
          <WeekView
            anchorDate={anchorDate}
            events={payload.events}
            canEditEvent={() => false}
            onSelectSlot={() => {}}
            onSelectEvent={setSelectedEvent}
            onMoveEvent={async () => {}}
          />
        )}

        {viewMode === 'day' && (
          <DayView
            anchorDate={anchorDate}
            events={payload.events}
            canEditEvent={() => false}
            onSelectSlot={() => {}}
            onSelectEvent={setSelectedEvent}
          />
        )}

        {viewMode === 'year' && (
          <YearView
            anchorDate={anchorDate}
            events={payload.events}
            onSelectMonth={(monthDate) => {
              setAnchorDate(monthDate);
              setViewMode('month');
            }}
            onSelectDay={(dayDate, dateISO) => {
              setAnchorDate(dayDate);
              setSelectedDateISO(dateISO);
              setViewMode('day');
            }}
          />
        )}

        {viewMode === 'agenda' && (
          <AgendaView
            events={payload.events}
            onSelectEvent={setSelectedEvent}
          />
        )}
      </main>

      {/* Read-Only Event Detail Modal */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || 'Chi tiết sự kiện'}
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                style={{ backgroundColor: getCategoryMeta(selectedEvent.category).color }}
              >
                {getCategoryMeta(selectedEvent.category).label}
              </span>
              <span className="rounded-full border border-[#E2E6EE] px-2.5 py-0.5 text-xs font-medium text-[#7B8494] dark:border-[#243247]">
                {getStatusMeta(selectedEvent.status).label}
              </span>
            </div>

            <div className="space-y-2 rounded-[10px] border border-[#E2E6EE] bg-[#F7F8FA] p-4 text-sm dark:border-[#243247] dark:bg-[#0D1521]">
              <div className="flex items-center gap-2 text-[#202B3C] dark:text-[#EEF2F7]">
                <CalendarIcon className="h-4 w-4 text-[#4F83CC]" />
                <span>{selectedEvent.event_date}</span>
              </div>
              <div className="flex items-center gap-2 text-[#202B3C] dark:text-[#EEF2F7]">
                <Clock className="h-4 w-4 text-[#4F83CC]" />
                <span className="tabular-nums">
                  {selectedEvent.is_all_day
                    ? 'Cả ngày'
                    : `${normalizeTimeHHMM(selectedEvent.start_time)} – ${normalizeTimeHHMM(selectedEvent.end_time)}`}
                </span>
              </div>
              {selectedEvent.location && (
                <div className="flex items-center justify-between gap-2 text-[#202B3C] dark:text-[#EEF2F7]">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#4F83CC]" />
                    <span>{selectedEvent.location}</span>
                  </span>
                  {selectedEvent.google_maps_url && (
                    <a
                      href={selectedEvent.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4F83CC] hover:underline"
                    >
                      <span>Bản đồ</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {selectedEvent.description && (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#7B8494]">
                  Mô tả
                </p>
                <p className="whitespace-pre-line text-sm text-[#202B3C] dark:text-[#EEF2F7]">
                  {selectedEvent.description}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
