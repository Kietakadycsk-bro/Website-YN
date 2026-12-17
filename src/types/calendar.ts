import type { EventCategory, EventStatus, EventVisibility } from './database';

export type CalendarViewMode = 'month' | 'week' | 'day';

export interface EventFormValues {
  schedule_id: string;
  title: string;
  description: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  google_maps_url: string;
  category: EventCategory | string;
  color: string;
  image_url: string;
  status: EventStatus;
  visibility: EventVisibility;
}

export interface CalendarFilterState {
  search: string;
  scheduleId: string;
  category: string;
  status: string;
}

/**
 * Restrained Swiss Editorial / Forest & Sage category palette.
 */
export const CATEGORY_OPTIONS: Array<{
  value: EventCategory;
  label: string;
  color: string;
  tintLight: string;
}> = [
  { value: 'work', label: 'Công việc', color: '#183D32', tintLight: '#EDF2EE' },
  { value: 'meeting', label: 'Cuộc họp', color: '#3F745B', tintLight: '#EBF2EE' },
  { value: 'travel', label: 'Di chuyển', color: '#597A91', tintLight: '#EEF2F5' },
  { value: 'personal', label: 'Cá nhân', color: '#B69A69', tintLight: '#F7F3EB' },
  { value: 'health', label: 'Sức khỏe', color: '#477A5C', tintLight: '#EDF4EF' },
  { value: 'dining', label: 'Ẩm thực', color: '#B58A48', tintLight: '#F7F2E9' },
  { value: 'other', label: 'Khác', color: '#747D73', tintLight: '#F0F1E9' },
];

export const STATUS_OPTIONS: Array<{
  value: EventStatus;
  label: string;
  badgeClass: string;
}> = [
  {
    value: 'pending',
    label: 'Chưa thực hiện',
    badgeClass:
      'bg-[#F0F1E9] text-[#747D73] border border-[#E4E5DC] dark:bg-[#233029] dark:text-[#A3AEA5] dark:border-[#303C34]',
  },
  {
    value: 'in_progress',
    label: 'Đang thực hiện',
    badgeClass:
      'bg-[#DDE8DC] text-[#183D32] dark:bg-[#78A98C]/20 dark:text-[#78A98C]',
  },
  {
    value: 'completed',
    label: 'Hoàn thành',
    badgeClass:
      'bg-[#EBF2EE] text-[#477A5C] dark:bg-[#477A5C]/25 dark:text-[#78A98C]',
  },
  {
    value: 'cancelled',
    label: 'Đã hủy',
    badgeClass:
      'bg-[#F8EDED] text-[#B85D55] dark:bg-[#B85D55]/20 dark:text-[#E28B83]',
  },
];

export function getCategoryMeta(category: string) {
  return CATEGORY_OPTIONS.find((c) => c.value === category) ?? CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];
}

export function getStatusMeta(status: EventStatus) {
  return STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
}

/**
 * Maps any stored hex color or category to a restrained editorial tint + indicator color.
 */
export function getEventEditorialStyle(colorHex?: string, category?: string) {
  const cat = getCategoryMeta(category || 'work');
  const accent = colorHex || cat.color;
  return {
    accent,
    tintLight: cat.tintLight,
  };
}
