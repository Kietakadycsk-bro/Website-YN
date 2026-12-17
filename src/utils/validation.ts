import type { EventFormValues } from '@/types/calendar';
import { timeToMinutes } from './timezone';

export interface ValidationErrors {
  [key: string]: string;
}

export function validateEventForm(values: EventFormValues): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!values.schedule_id) {
    errors.schedule_id = 'Vui lòng chọn một lịch trình.';
  }
  if (!values.title.trim()) {
    errors.title = 'Tên sự kiện không được để trống.';
  } else if (values.title.trim().length > 140) {
    errors.title = 'Tên sự kiện tối đa 140 ký tự.';
  }

  if (!values.event_date) {
    errors.event_date = 'Vui lòng chọn ngày diễn ra.';
  }

  if (!values.start_time) {
    errors.start_time = 'Vui lòng chọn giờ bắt đầu.';
  }

  if (!values.end_time) {
    errors.end_time = 'Vui lòng chọn giờ kết thúc.';
  }

  if (values.start_time && values.end_time) {
    if (timeToMinutes(values.end_time) <= timeToMinutes(values.start_time)) {
      errors.end_time = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }
  }

  if (values.google_maps_url.trim()) {
    try {
      const parsed = new URL(values.google_maps_url.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.google_maps_url = 'Link Google Maps phải bắt đầu bằng http:// hoặc https://.';
      }
    } catch {
      errors.google_maps_url = 'Link Google Maps không hợp lệ.';
    }
  }

  return errors;
}

export function slugifyTitle(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
}
