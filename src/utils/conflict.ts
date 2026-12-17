import type { CalendarEvent } from '@/types/database';
import { timeToMinutes } from './timezone';

/**
 * Tìm các sự kiện bị trùng khung giờ trong cùng một ngày (loại trừ sự kiện đã hủy và chính sự kiện đang sửa).
 */
export function findConflictingEvents(
  events: CalendarEvent[],
  targetDate: string,
  startTime: string,
  endTime: string,
  excludeEventId?: string
): CalendarEvent[] {
  const startA = timeToMinutes(startTime);
  const endA = timeToMinutes(endTime);
  if (endA <= startA) return [];

  return events.filter((ev) => {
    if (ev.id === excludeEventId) return false;
    if (ev.status === 'cancelled') return false;
    if (ev.event_date !== targetDate) return false;

    const startB = timeToMinutes(ev.start_time);
    const endB = timeToMinutes(ev.end_time);
    return startA < endB && endA > startB;
  });
}
