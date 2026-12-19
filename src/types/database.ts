export type ScheduleVisibility = 'private' | 'public';
export type EventVisibility = 'private' | 'public';
export type PriorityLevel = 'low' | 'medium' | 'high';

export type EventStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'overdue';

export type EventCategory =
  | 'study'
  | 'work'
  | 'personal'
  | 'family'
  | 'health'
  | 'entertainment'
  | 'appointment'
  | 'deadline'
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
  priority?: PriorityLevel;
  is_all_day?: boolean;
  recurrence_group_id?: string | null;
  recurrence_rule?: string | null;
  sort_order: number;
  created_at: string;
}

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  deadline: string | null;
  priority: PriorityLevel;
  category: string;
  status: TaskStatus;
  estimated_minutes: number;
  subtasks: TaskSubtask[];
  linked_event_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryItem {
  id: string;
  owner_id: string;
  name: string;
  icon: string;
  color: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export type ShareScope = 'all' | 'range' | 'categories';

export interface ShareLink {
  id: string;
  owner_id: string;
  schedule_id: string | null;
  title: string;
  token: string;
  scope: ShareScope;
  start_date: string | null;
  end_date: string | null;
  categories: string[];
  expires_at: string | null;
  revoked_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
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
