import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { vi } from 'date-fns/locale';

export const APP_TIMEZONE = 'Asia/Ho_Chi_Minh';

/**
 * Returns today's date string (YYYY-MM-DD) in Asia/Ho_Chi_Minh timezone.
 */
export function getTodayHoChiMinh(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Returns current time (HH:mm) and minutes since midnight in Asia/Ho_Chi_Minh.
 */
export function getNowMinutesHoChiMinh(): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return hour * 60 + minute;
}

export function getTodayDateObject(): Date {
  return parseISO(getTodayHoChiMinh());
}

export function formatDateISO(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatMonthTitle(date: Date): string {
  return format(date, 'MMMM yyyy', { locale: vi });
}

export function formatDayHeader(date: Date): string {
  return format(date, 'EEEE, dd/MM/yyyy', { locale: vi });
}

export function formatShortDay(date: Date): string {
  return format(date, 'EEE', { locale: vi });
}

/**
 * Builds a 42-day (6 weeks x 7 days) grid starting on Monday for Month View.
 */
export function getMonthGridDays(anchorDate: Date, weekStartsOn: 0 | 1 = 1): Date[] {
  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn });

  const days: Date[] = [];
  let cursor = gridStart;
  while (cursor <= gridEnd || days.length < 42) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
    if (days.length >= 42 && cursor > gridEnd) break;
  }
  return days;
}

/**
 * Builds the 7 days of the week for Week View.
 */
export function getWeekDays(anchorDate: Date, weekStartsOn: 0 | 1 = 1): Date[] {
  const weekStart = startOfWeek(anchorDate, { weekStartsOn });
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function shiftDateByView(
  anchorDate: Date,
  view: 'year' | 'month' | 'week' | 'day' | 'agenda',
  direction: -1 | 1
): Date {
  if (view === 'year') return addYears(anchorDate, direction);
  if (view === 'month') return addMonths(anchorDate, direction);
  if (view === 'week' || view === 'agenda') return addWeeks(anchorDate, direction);
  return addDays(anchorDate, direction);
}

/**
 * Converts "HH:mm" or "HH:mm:ss" to total minutes since 00:00.
 */
export function timeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  return Math.max(0, Math.min(24 * 60, h * 60 + m));
}

/**
 * Converts minutes since 00:00 to "HH:mm".
 */
export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function normalizeTimeHHMM(timeStr: string): string {
  const [h = '00', m = '00'] = timeStr.split(':');
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}
