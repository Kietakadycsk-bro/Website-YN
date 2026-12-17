export type ScheduleVisibility = 'private' | 'public';
export type EventVisibility = 'private' | 'public';

export type EventStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export type EventCategory =
  | 'work'
  | 'travel'
  | 'personal'
  | 'meeting'
  | 'health'
  | 'dining'
  | 'other';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role?: UserRole;
  created_at: string;
}

export interface Schedule {
  id: string;
  user_id: string;
  creator_name?: string | null;
  title: string;
  description: string | null;
  slug: string;
  cover_image: string | null;
  visibility: ScheduleVisibility;
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  id: string;
  schedule_id: string;
  creator_name?: string | null;
  title: string;
  description: string | null;
  event_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm:ss or HH:mm
  end_time: string;   // HH:mm:ss or HH:mm
  location: string | null;
  google_maps_url: string | null;
  category: EventCategory | string;
  color: string;
  image_url: string | null;
  status: EventStatus;
  visibility?: EventVisibility;
  sort_order: number;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  schedule_id: string;
  event_id: string | null;
  action: string;
  actor_id: string | null;
  actor_name: string;
  summary: string;
  created_at: string;
}
