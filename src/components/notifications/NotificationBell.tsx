import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Clock } from 'lucide-react';
import { useEvents } from '@/hooks/useEvents';
import { getNowMinutesHoChiMinh, getTodayHoChiMinh, normalizeTimeHHMM, timeToMinutes } from '@/utils/timezone';
import { useTranslation } from '@/contexts/LanguageContext';

export function NotificationBell({ compact = false }: { compact?: boolean }) {
  const { events } = useEvents();
  const { lang } = useTranslation();
  const [open, setOpen] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(() => getNowMinutesHoChiMinh());
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  );
  const notifiedIds = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMinutes(getNowMinutesHoChiMinh());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const todayISO = getTodayHoChiMinh();

  const upcomingToday = useMemo(() => {
    return events
      .filter((ev) => {
        if (ev.event_date !== todayISO) return false;
        if (ev.status === 'cancelled' || ev.status === 'completed') return false;
        const startMin = timeToMinutes(ev.start_time);
        const endMin = timeToMinutes(ev.end_time);
        // Show events happening now or starting within 120 minutes
        return endMin >= nowMinutes && startMin - nowMinutes <= 120;
      })
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [events, todayISO, nowMinutes]);

  const urgentCount = useMemo(() => {
    return upcomingToday.filter((ev) => {
      const diff = timeToMinutes(ev.start_time) - nowMinutes;
      return diff <= 60;
    }).length;
  }, [upcomingToday, nowMinutes]);

  // Trigger browser notification for events starting within 15 minutes
  useEffect(() => {
    if (permission !== 'granted' || typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    for (const ev of upcomingToday) {
      const diff = timeToMinutes(ev.start_time) - nowMinutes;
      if (diff >= 0 && diff <= 15 && !notifiedIds.current.has(ev.id)) {
        notifiedIds.current.add(ev.id);
        new Notification(`ChronoLux: ${ev.title}`, {
          body: `${normalizeTimeHHMM(ev.start_time)} – ${normalizeTimeHHMM(ev.end_time)}${
            ev.location ? ` · ${ev.location}` : ''
          }`,
        });
      }
    }
  }, [upcomingToday, nowMinutes, permission]);

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const res = await Notification.requestPermission();
    setPermission(res);
  };

  const labels = {
    vi: {
      title: 'Nhắc nhở hôm nay',
      empty: 'Không có sự kiện nào sắp diễn ra trong 2 giờ tới.',
      enablePush: 'Bật thông báo trình duyệt',
      pushEnabled: 'Đã bật thông báo trình duyệt',
      now: 'Đang diễn ra',
      inMin: (m: number) => `Còn ${m} phút`,
      openCal: 'Xem lịch',
    },
    en: {
      title: 'Upcoming Reminders',
      empty: 'No events starting in the next 2 hours.',
      enablePush: 'Enable browser alerts',
      pushEnabled: 'Browser alerts active',
      now: 'Happening now',
      inMin: (m: number) => `In ${m} min`,
      openCal: 'Open Calendar',
    },
    ko: {
      title: '오늘의 알림',
      empty: '2시간 이내에 예정된 일정이 없습니다.',
      enablePush: '브라우저 알림 켜기',
      pushEnabled: '브라우저 알림 켜짐',
      now: '진행 중',
      inMin: (m: number) => `${m}분 후`,
      openCal: '캘린더 보기',
    },
  }[lang];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={labels.title}
        className={`relative flex items-center justify-center rounded-lg border border-[#E4E5DC] bg-[#F6F5EF] text-[#747D73] transition-colors hover:border-[#D4D8CE] hover:text-[#202720] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED] ${
          compact ? 'p-2' : 'p-1.5'
        }`}
        aria-label={labels.title}
      >
        <Bell className="h-3.5 w-3.5" />
        {urgentCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#3F745B] px-1 text-[9px] font-bold text-white dark:bg-[#78A98C] dark:text-[#121915]">
            {urgentCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-2 w-72 rounded-[12px] border border-[#E4E5DC] bg-white p-4 shadow-popover dark:border-[#303C34] dark:bg-[#1B2520] md:left-0">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-display text-xs font-semibold uppercase tracking-[0.06em] text-[#202720] dark:text-[#F0F2ED]">
              {labels.title}
            </h4>
            <Link
              to="/calendar"
              onClick={() => setOpen(false)}
              className="text-[11px] font-medium text-[#3F745B] hover:underline dark:text-[#78A98C]"
            >
              {labels.openCal}
            </Link>
          </div>

          {upcomingToday.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#9A9F97] dark:text-[#A3AEA5]">
              {labels.empty}
            </p>
          ) : (
            <div className="max-h-56 divide-y divide-[#E4E5DC] overflow-y-auto dark:divide-[#303C34]">
              {upcomingToday.map((ev) => {
                const diff = timeToMinutes(ev.start_time) - nowMinutes;
                return (
                  <Link
                    key={ev.id}
                    to="/calendar"
                    onClick={() => setOpen(false)}
                    className="block py-2.5 transition-colors hover:bg-[#F6F5EF]/60 dark:hover:bg-[#233029]/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#202720] dark:text-[#F0F2ED]">
                        {ev.title}
                      </span>
                      <span className="shrink-0 rounded bg-[#DDE8DC] px-1.5 py-0.5 text-[10px] font-semibold text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]">
                        {diff <= 0 ? labels.now : labels.inMin(diff)}
                      </span>
                    </div>
                    <p className="tabular-nums mt-0.5 flex items-center gap-1 text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                      <Clock className="h-3 w-3" />
                      {normalizeTimeHHMM(ev.start_time)} – {normalizeTimeHHMM(ev.end_time)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}

          {'Notification' in window && (
            <div className="mt-3 border-t border-[#E4E5DC] pt-3 dark:border-[#303C34]">
              <button
                type="button"
                onClick={requestBrowserPermission}
                disabled={permission === 'granted'}
                className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF] px-3 py-1.5 text-[11px] font-medium text-[#202720] transition-colors hover:bg-[#F0F1E9] disabled:opacity-70 dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
              >
                <BellRing className="h-3.5 w-3.5 text-[#3F745B] dark:text-[#78A98C]" />
                <span>{permission === 'granted' ? labels.pushEnabled : labels.enablePush}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
