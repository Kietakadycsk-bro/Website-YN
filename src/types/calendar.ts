import type { EventStatus, EventVisibility, PriorityLevel } from './database';

export type CalendarViewMode = 'day' | 'week' | 'month' | 'year' | 'agenda';

export interface EventFormValues {
  schedule_id: string;
  title: string;
  description: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  google_maps_url: string;
  category: string;
  color: string;
  image_url: string;
  status: EventStatus;
  visibility: EventVisibility;
  priority: PriorityLevel;
  is_all_day: boolean;
}

export interface CalendarFilterState {
  search: string;
  scheduleId: string;
  category: string;
  status: string;
}

export const DEFAULT_CATEGORIES: Array<{
  value: string;
  label: string;
  color: string;
  icon: string;
  description: string;
}> = [
  { value: 'study', label: 'Học tập', color: '#4F83CC', icon: 'book', description: 'Học tập, nghiên cứu và khóa học' },
  { value: 'work', label: 'Công việc', color: '#183153', icon: 'briefcase', description: 'Dự án, công việc và nhiệm vụ' },
  { value: 'personal', label: 'Cá nhân', color: '#2E7D60', icon: 'user', description: 'Kế hoạch và thói quen cá nhân' },
  { value: 'family', label: 'Gia đình', color: '#D97706', icon: 'home', description: 'Sự kiện và thời gian cho gia đình' },
  { value: 'health', label: 'Sức khỏe', color: '#10B981', icon: 'heart', description: 'Thể dục, khám sức khỏe và nghỉ ngơi' },
  { value: 'entertainment', label: 'Giải trí', color: '#7C3AED', icon: 'sparkles', description: 'Du lịch, phim ảnh và sở thích' },
  { value: 'appointment', label: 'Cuộc hẹn', color: '#0EA5E9', icon: 'calendar', description: 'Gặp gỡ, họp mặt và đối tác' },
  { value: 'deadline', label: 'Deadline', color: '#E77979', icon: 'flag', description: 'Mốc thời gian quan trọng cần hoàn thành' },
  { value: 'other', label: 'Khác', color: '#7B8494', icon: 'tag', description: 'Các hoạt động khác' },
];

export const CATEGORY_OPTIONS = DEFAULT_CATEGORIES;

export const PRIORITY_OPTIONS: Array<{
  value: PriorityLevel;
  label: string;
  badgeClass: string;
}> = [
  {
    value: 'low',
    label: 'Thấp',
    badgeClass: 'bg-[#F7F8FA] text-[#7B8494] border border-[#E5E8EF] dark:bg-[#172130] dark:text-[#94A3B8] dark:border-[#2B3748]',
  },
  {
    value: 'medium',
    label: 'Trung bình',
    badgeClass: 'bg-[#EBF2FC] text-[#183153] dark:bg-[#4F83CC]/20 dark:text-[#93C5FD]',
  },
  {
    value: 'high',
    label: 'Cao',
    badgeClass: 'bg-[#FDF2F2] text-[#C53030] dark:bg-[#E77979]/20 dark:text-[#FCA5A5]',
  },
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
      'bg-[#F7F8FA] text-[#7B8494] border border-[#E5E8EF] dark:bg-[#172130] dark:text-[#94A3B8] dark:border-[#2B3748]',
  },
  {
    value: 'in_progress',
    label: 'Đang thực hiện',
    badgeClass:
      'bg-[#EBF2FC] text-[#183153] dark:bg-[#4F83CC]/20 dark:text-[#93C5FD]',
  },
  {
    value: 'completed',
    label: 'Hoàn thành',
    badgeClass:
      'bg-[#EDF8F3] text-[#2E7D60] dark:bg-[#A8DCC8]/20 dark:text-[#A8DCC8]',
  },
  {
    value: 'cancelled',
    label: 'Đã hủy',
    badgeClass:
      'bg-[#FDF2F2] text-[#C53030] dark:bg-[#E77979]/20 dark:text-[#FCA5A5]',
  },
];

export function getCategoryMeta(category: string) {
  return (
    DEFAULT_CATEGORIES.find((c) => c.value === category || c.label.toLowerCase() === category.toLowerCase()) ??
    DEFAULT_CATEGORIES[DEFAULT_CATEGORIES.length - 1]
  );
}

export function getStatusMeta(status: EventStatus) {
  return STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
}

export function getPriorityMeta(priority: PriorityLevel = 'medium') {
  return PRIORITY_OPTIONS.find((p) => p.value === priority) ?? PRIORITY_OPTIONS[1];
}

export function getEventEditorialStyle(colorHex?: string, category?: string) {
  const cat = getCategoryMeta(category || 'work');
  const accent = colorHex || cat.color;
  return {
    accent,
  };
}
