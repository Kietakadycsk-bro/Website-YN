import type { CalendarEvent, Schedule } from '@/types/database';
import { normalizeTimeHHMM } from './timezone';

function toIcsDateTime(dateISO: string, timeStr: string): string {
  const datePart = dateISO.replace(/-/g, '');
  const [hh, mm] = normalizeTimeHHMM(timeStr).split(':');
  return `${datePart}T${hh}${mm}00`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function generateIcsContent(scheduleTitle: string, events: CalendarEvent[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ChronoLux//Personal Itinerary//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(scheduleTitle)}`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  for (const ev of events) {
    if (ev.status === 'cancelled') continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@chronolux.app`);
    lines.push(`DTSTART;TZID=Asia/Ho_Chi_Minh:${toIcsDateTime(ev.event_date, ev.start_time)}`);
    lines.push(`DTEND;TZID=Asia/Ho_Chi_Minh:${toIcsDateTime(ev.event_date, ev.end_time)}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`);
    }
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadScheduleIcs(schedule: Pick<Schedule, 'title' | 'slug'>, events: CalendarEvent[]) {
  const content = generateIcsContent(schedule.title, events);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${schedule.slug || 'schedule'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
