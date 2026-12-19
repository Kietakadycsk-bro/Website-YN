import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Lock,
  MapPin,
  Repeat,
  Trash2,
  Upload,
  User as UserIcon,
  History,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { TimePicker } from '@/components/ui/TimePicker';
import type { ActivityLog, CalendarEvent, EventStatus, PriorityLevel, Schedule } from '@/types/database';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  getCategoryMeta,
  type EventFormValues,
} from '@/types/calendar';
import { getTodayHoChiMinh, normalizeTimeHHMM, timeToMinutes } from '@/utils/timezone';
import { findConflictingEvents } from '@/utils/conflict';
import type { RecurrenceEditScope, RecurrenceFrequency } from '@/hooks/useEvents';
import { validateEventForm, type ValidationErrors } from '@/utils/validation';
import { storageService } from '@/services/storageService';
import { auditService } from '@/services/auditService';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import { useToast } from '@/components/ui/Toast';

interface EventModalProps {
  open: boolean;
  onClose: () => void;
  schedules: Schedule[];
  existingEvents?: CalendarEvent[];
  selectedEvent: CalendarEvent | null;
  canEdit?: boolean;
  initialDate?: string;
  initialStartTime?: string;
  initialEndTime?: string;
  defaultScheduleId?: string;
  onSave: (
    values: EventFormValues,
    editingEventId?: string,
    recurrence?: { frequency: RecurrenceFrequency; occurrences: number },
    editScope?: RecurrenceEditScope
  ) => Promise<void>;
  onQuickStatusChange?: (eventId: string, status: EventStatus) => Promise<void>;
  onDelete: (eventId: string, deleteScope?: RecurrenceEditScope) => Promise<void>;
  onRequestCreateSchedule: () => void;
}

function formatDurationLabel(start: string, end: string): string {
  const diff = Math.max(0, timeToMinutes(end) - timeToMinutes(start));
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
  if (hours > 0) return `${hours} giờ`;
  return `${mins} phút`;
}

function formatVietnameseDate(dateISO: string): string {
  try {
    const raw = format(parseISO(dateISO), 'EEEE, dd/MM/yyyy', { locale: vi });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return dateISO;
  }
}

const EVENT_DRAFT_KEY = 'chronolux-event-draft';

const COLOR_SWATCHES = [
  { hex: '#183153', label: 'Xanh Navy' },
  { hex: '#2563EB', label: 'Xanh Dương' },
  { hex: '#10B981', label: 'Xanh Ngọc' },
  { hex: '#D97706', label: 'Vàng Cam' },
  { hex: '#E11D48', label: 'Đỏ Hồng' },
];

export function EventModal({
  open,
  onClose,
  schedules,
  existingEvents = [],
  selectedEvent,
  canEdit = true,
  initialDate,
  initialStartTime,
  initialEndTime,
  defaultScheduleId,
  onSave,
  onQuickStatusChange,
  onDelete,
  onRequestCreateSchedule,
}: EventModalProps) {
  const { user } = useAuth();
  const { lang, t } = useTranslation();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'view' | 'edit' | 'create'>('create');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<EventStatus>('pending');
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>('none');
  const [occurrences, setOccurrences] = useState<number>(4);
  const [editScope, setEditScope] = useState<RecurrenceEditScope>('single');
  const [deleteScope, setDeleteScope] = useState<RecurrenceEditScope>('single');
  const [hasDraft, setHasDraft] = useState(false);
  const [eventLogs, setEventLogs] = useState<ActivityLog[]>([]);
  const wasOpenRef = useRef(false);

  const [form, setForm] = useState<EventFormValues>({
    schedule_id: '',
    title: '',
    description: '',
    event_date: getTodayHoChiMinh(),
    start_time: '09:00',
    end_time: '10:00',
    location: '',
    google_maps_url: '',
    category: 'work',
    color: '#183153',
    image_url: '',
    status: 'pending',
    visibility: 'public',
    priority: 'medium',
    is_all_day: false,
  });

  // Only initialize form when modal transitions from closed -> open (prevents wiping input on tab focus/re-fetch)
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    setErrors({});
    setConfirmDelete(false);
    setEditScope('single');
    setDeleteScope('single');

    if (selectedEvent) {
      setMode('view');
      setHasDraft(false);
      setCurrentStatus(selectedEvent.status);
      auditService.listLogsForEvent(selectedEvent.id).then(setEventLogs);
      setForm({
        schedule_id: selectedEvent.schedule_id,
        title: selectedEvent.title,
        description: selectedEvent.description ?? '',
        event_date: selectedEvent.event_date,
        start_time: normalizeTimeHHMM(selectedEvent.start_time),
        end_time: normalizeTimeHHMM(selectedEvent.end_time),
        location: selectedEvent.location ?? '',
        google_maps_url: selectedEvent.google_maps_url ?? '',
        category: selectedEvent.category,
        color: selectedEvent.color,
        image_url: selectedEvent.image_url ?? '',
        status: selectedEvent.status,
        visibility: selectedEvent.visibility ?? 'public',
        priority: selectedEvent.priority ?? 'medium',
        is_all_day: selectedEvent.is_all_day ?? false,
      });
    } else {
      setMode('create');
      try {
        const rawDraft = localStorage.getItem(EVENT_DRAFT_KEY);
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft) as {
            form?: Partial<EventFormValues>;
            recurrenceFreq?: RecurrenceFrequency;
            occurrences?: number;
          };
          if (parsed.form && (parsed.form.title || parsed.form.location || parsed.form.description || parsed.form.google_maps_url)) {
            setForm({
              schedule_id: parsed.form.schedule_id || defaultScheduleId || schedules[0]?.id || '',
              title: parsed.form.title ?? '',
              description: parsed.form.description ?? '',
              event_date: parsed.form.event_date || initialDate || getTodayHoChiMinh(),
              start_time: parsed.form.start_time || initialStartTime || '09:00',
              end_time: parsed.form.end_time || initialEndTime || '10:00',
              location: parsed.form.location ?? '',
              google_maps_url: parsed.form.google_maps_url ?? '',
              category: parsed.form.category || 'work',
              color: parsed.form.color || '#183153',
              image_url: parsed.form.image_url ?? '',
              status: parsed.form.status || 'pending',
              visibility: parsed.form.visibility || 'public',
              priority: parsed.form.priority || 'medium',
              is_all_day: parsed.form.is_all_day ?? false,
            });
            setRecurrenceFreq(parsed.recurrenceFreq ?? 'none');
            setOccurrences(parsed.occurrences ?? 4);
            setHasDraft(true);
            return;
          }
        }
      } catch {
        // Ignore malformed draft
      }

      setHasDraft(false);
      setRecurrenceFreq('none');
      setOccurrences(4);
      setForm({
        schedule_id: defaultScheduleId || schedules[0]?.id || '',
        title: '',
        description: '',
        event_date: initialDate || getTodayHoChiMinh(),
        start_time: initialStartTime || '09:00',
        end_time: initialEndTime || '10:00',
        location: '',
        google_maps_url: '',
        category: 'work',
        color: '#183153',
        image_url: '',
        status: 'pending',
        visibility: 'public',
        priority: 'medium',
        is_all_day: false,
      });
    }
  }, [open, selectedEvent, initialDate, initialStartTime, initialEndTime, defaultScheduleId, schedules]);

  // Auto-save draft while typing in Create mode
  useEffect(() => {
    if (!open || mode !== 'create' || selectedEvent) return;
    try {
      localStorage.setItem(
        EVENT_DRAFT_KEY,
        JSON.stringify({ form, recurrenceFreq, occurrences })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [open, mode, selectedEvent, form, recurrenceFreq, occurrences]);

  const clearDraft = () => {
    localStorage.removeItem(EVENT_DRAFT_KEY);
    setHasDraft(false);
    setRecurrenceFreq('none');
    setOccurrences(4);
    setForm({
      schedule_id: defaultScheduleId || schedules[0]?.id || '',
      title: '',
      description: '',
      event_date: initialDate || getTodayHoChiMinh(),
      start_time: initialStartTime || '09:00',
      end_time: initialEndTime || '10:00',
      location: '',
      google_maps_url: '',
      category: 'work',
      color: '#183153',
      image_url: '',
      status: 'pending',
      visibility: 'public',
      priority: 'medium',
      is_all_day: false,
    });
  };

  const handleCategoryChange = (catValue: string) => {
    const meta = getCategoryMeta(catValue);
    setForm((prev) => ({
      ...prev,
      category: catValue,
      color: meta.color,
    }));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const publicUrl = await storageService.uploadEventImage(user.id, file);
      setForm((prev) => ({ ...prev, image_url: publicUrl }));
      showToast('Tải ảnh minh họa thành công.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải ảnh lên Supabase Storage.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateEventForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        form,
        selectedEvent?.id,
        !selectedEvent && recurrenceFreq !== 'none'
          ? { frequency: recurrenceFreq, occurrences }
          : undefined,
        selectedEvent?.recurrence_group_id ? editScope : undefined
      );
      if (!selectedEvent) {
        localStorage.removeItem(EVENT_DRAFT_KEY);
        setHasDraft(false);
      }
      onClose();
    } catch {
      // Toast handled in caller
    } finally {
      setSubmitting(false);
    }
  };

  const conflicts =
    mode !== 'view'
      ? findConflictingEvents(
          existingEvents,
          form.event_date,
          form.start_time,
          form.end_time,
          selectedEvent?.id
        )
      : [];

  const handleDelete = async () => {
    if (!selectedEvent) return;
    setSubmitting(true);
    try {
      await onDelete(
        selectedEvent.id,
        selectedEvent.recurrence_group_id ? deleteScope : undefined
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatus = async (nextStatus: EventStatus) => {
    if (!selectedEvent || !onQuickStatusChange || nextStatus === currentStatus) return;
    const prev = currentStatus;
    setCurrentStatus(nextStatus);
    setStatusUpdating(true);
    try {
      await onQuickStatusChange(selectedEvent.id, nextStatus);
    } catch {
      setCurrentStatus(prev);
    } finally {
      setStatusUpdating(false);
    }
  };

  const scheduleName =
    schedules.find((s) => s.id === (selectedEvent?.schedule_id || form.schedule_id))?.title ??
    'Lịch trình';

  const modalTitle =
    mode === 'view'
      ? t('eventDetail')
      : mode === 'edit'
        ? t('editEvent')
        : t('newEvent');

  return (
    <Modal open={open} onClose={onClose} title={modalTitle} subtitle={scheduleName} maxWidthClass="max-w-2xl">
      {mode === 'view' && selectedEvent ? (
        <div className="space-y-5">
          {/* Cover Image or Colored Accent Banner */}
          {selectedEvent.image_url ? (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <img
                src={selectedEvent.image_url}
                alt={selectedEvent.title}
                className="h-52 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm dark:bg-slate-900/95"
                  style={{ color: selectedEvent.color }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: selectedEvent.color }}
                  />
                  {t(`cat_${selectedEvent.category}` as TranslationKey)}
                </span>
              </div>
            </div>
          ) : (
            <div
              className="h-1.5 w-full rounded-full"
              style={{
                background: `linear-gradient(90deg, ${selectedEvent.color}, ${selectedEvent.color}55)`,
              }}
            />
          )}

          {/* Title & Metadata Badges */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {!selectedEvent.image_url && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: `${selectedEvent.color}16`,
                    color: selectedEvent.color,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: selectedEvent.color }}
                  />
                  {t(`cat_${selectedEvent.category}` as TranslationKey)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <FolderKanban className="h-3.5 w-3.5 text-slate-400" />
                {scheduleName}
              </span>
              {selectedEvent.creator_name && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E5DC] bg-[#F6F5EF] px-2.5 py-1 text-xs font-medium text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]">
                  <UserIcon className="h-3 w-3" />
                  {selectedEvent.creator_name}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                  (selectedEvent.visibility ?? 'public') === 'public'
                    ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                    : 'border border-[#E4E5DC] bg-[#F6F5EF] text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
                }`}
              >
                {(selectedEvent.visibility ?? 'public') === 'public' ? (
                  <>
                    <Globe className="h-3 w-3" />
                    {lang === 'vi' ? 'Mọi người' : lang === 'ko' ? '전체 공개' : 'Public'}
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" />
                    {lang === 'vi' ? 'Cá nhân' : lang === 'ko' ? '개인 전용' : 'Private'}
                  </>
                )}
              </span>
            </div>

            <h3
              className={`text-2xl font-bold tracking-tight text-slate-900 dark:text-white ${
                currentStatus === 'cancelled' ? 'line-through opacity-60' : ''
              }`}
            >
              {selectedEvent.title}
            </h3>
          </div>

          {/* Quick Status Switcher */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t('statusSection')}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((opt) => {
                const isActive = currentStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={statusUpdating || !canEdit}
                    onClick={() => handleQuickStatus(opt.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-[9px] border px-2.5 py-2 text-xs font-medium transition-colors disabled:cursor-default ${
                      isActive
                        ? 'border-[#183D32] bg-[#183D32] text-white dark:border-[#78A98C] dark:bg-[#78A98C] dark:text-[#121915]'
                        : 'border-[#E4E5DC] bg-white text-[#747D73] hover:border-[#D4D8CE] hover:bg-[#F6F5EF] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5] dark:hover:bg-[#233029]'
                    }`}
                  >
                    {isActive && <Check className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{t(`status_${opt.value}` as TranslationKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time & Location Card */}
          <div className="divide-y divide-slate-200/70 rounded-2xl border border-slate-200/80 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-start gap-3.5 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-navy-600 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-navy-400">
                <Calendar className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatVietnameseDate(selectedEvent.event_date)}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {normalizeTimeHHMM(selectedEvent.start_time)} –{' '}
                    {normalizeTimeHHMM(selectedEvent.end_time)}
                  </span>
                  <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {formatDurationLabel(selectedEvent.start_time, selectedEvent.end_time)}
                  </span>
                  <span className="text-[11px]">(GMT+7)</span>
                </div>
              </div>
            </div>

            {selectedEvent.location && (
              <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-navy-600 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-navy-400">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t('locationLabel')}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                      {selectedEvent.location}
                    </p>
                  </div>
                </div>

                {selectedEvent.google_maps_url && (
                  <a
                    href={selectedEvent.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-700 shadow-xs transition hover:border-navy-300 hover:bg-navy-50/40 dark:border-slate-700 dark:bg-slate-900 dark:text-navy-300 dark:hover:bg-slate-800"
                  >
                    <span>{t('openGoogleMaps')}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t('notesLabel')}
            </p>
            {selectedEvent.description ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedEvent.description}
              </p>
            ) : (
              <p className="text-xs italic text-slate-400 dark:text-slate-500">
                {t('noDescription')}
              </p>
            )}
          </div>

          {/* Activity History */}
          {eventLogs.length > 0 && (
            <div className="rounded-2xl border border-[#E4E5DC] bg-[#F6F5EF]/60 p-4 dark:border-[#303C34] dark:bg-[#121915]/50">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9A9F97]">
                <History className="h-3.5 w-3.5" />
                <span>Lịch sử thay đổi</span>
              </p>
              <div className="max-h-32 space-y-1.5 overflow-y-auto text-xs">
                {eventLogs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-2 text-[#747D73] dark:text-[#A3AEA5]">
                    <span>
                      <strong className="font-medium text-[#202720] dark:text-[#F0F2ED]">{log.actor_name}:</strong>{' '}
                      {log.summary}
                    </span>
                    <span className="tabular-nums shrink-0 text-[10px]">
                      {new Date(log.created_at).toLocaleString('vi-VN', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          {canEdit && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              {confirmDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {t('confirmDeleteEvent')}
                  </span>
                  {selectedEvent?.recurrence_group_id && (
                    <select
                      value={deleteScope}
                      onChange={(e) => setDeleteScope(e.target.value as RecurrenceEditScope)}
                      className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs text-slate-700 dark:border-rose-900/50 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <option value="single">Chỉ sự kiện này</option>
                      <option value="following">Sự kiện này & các lần sau</option>
                      <option value="all">Toàn bộ chuỗi lặp</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={submitting}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {submitting ? '...' : t('deleteNow')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    {t('cancel')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t('deleteEvent')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMode('edit')}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#183D32] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#244F40] dark:bg-[#78A98C] dark:text-[#121915] dark:hover:bg-[#8AB89D]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{t('editEvent')}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {hasDraft && !selectedEvent && (
            <div className="flex items-center justify-between rounded-[9px] border border-[#E4E5DC] bg-[#F6F5EF] px-3.5 py-2 text-xs text-[#202720] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]">
              <span>Đã tự động giữ lại nội dung bạn đang nhập dở.</span>
              <button
                type="button"
                onClick={clearDraft}
                className="font-semibold text-[#B85D55] hover:underline"
              >
                Xóa nháp
              </button>
            </div>
          )}

          {schedules.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-semibold">Bạn chưa có lịch trình nào.</p>
              <p className="mt-1">Hãy tạo một lịch trình trước để lưu sự kiện vào đó.</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestCreateSchedule();
                }}
                className="mt-2.5 rounded-lg bg-navy-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                + Tạo lịch trình ngay
              </button>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Thuộc lịch trình <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.schedule_id}
                onChange={(e) => setForm({ ...form, schedule_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">-- Chọn lịch trình --</option>
                {schedules.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              {errors.schedule_id && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.schedule_id}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tên sự kiện <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ví dụ: Họp thiết kế sản phẩm, Check-in khách sạn..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.title && <p className="mt-1 text-[11px] text-rose-500">{errors.title}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Ngày diễn ra <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.event_date && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.event_date}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Khung giờ
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#183153] dark:text-[#7FA8DF]">
                  <input
                    type="checkbox"
                    checked={form.is_all_day}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm((prev) => ({
                        ...prev,
                        is_all_day: checked,
                        start_time: checked ? '00:00' : prev.start_time === '00:00' ? '09:00' : prev.start_time,
                        end_time: checked ? '23:59' : prev.end_time === '23:59' ? '10:00' : prev.end_time,
                      }));
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#183153]"
                  />
                  <span>Cả ngày</span>
                </label>
              </div>
              {!form.is_all_day && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {t('startTime')}
                    </label>
                    <TimePicker
                      value={form.start_time}
                      onChange={(val) => setForm({ ...form, start_time: val })}
                      ariaLabel={t('startTime')}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {t('endTime')}
                    </label>
                    <TimePicker
                      value={form.end_time}
                      onChange={(val) => setForm({ ...form, end_time: val })}
                      ariaLabel={t('endTime')}
                    />
                  </div>
                </div>
              )}
              {errors.end_time && (
                <p className="text-[11px] text-rose-500">{errors.end_time}</p>
              )}
            </div>

            {/* Conflict Warning */}
            {conflicts.length > 0 && (
              <div className="flex items-start gap-2 rounded-[9px] border border-[#B58A48]/40 bg-[#F7F2E9] px-3.5 py-2.5 text-xs text-[#202720] dark:bg-[#233029] dark:text-[#F0F2ED] sm:col-span-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B58A48]" />
                <div>
                  <p className="font-semibold">
                    Trùng giờ với {conflicts.length} sự kiện khác:
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                    {conflicts
                      .slice(0, 2)
                      .map((c) => `${c.title} (${normalizeTimeHHMM(c.start_time)}–${normalizeTimeHHMM(c.end_time)})`)
                      .join(', ')}
                  </p>
                </div>
              </div>
            )}

            {/* Recurring Event Controls (Create Mode) or Scope Selector (Edit Series) */}
            {selectedEvent?.recurrence_group_id && mode === 'edit' && (
              <div className="rounded-[10px] border border-[#E2E6EE] bg-[#F7F8FA] p-3 dark:border-[#243247] dark:bg-[#0D1521]/60 sm:col-span-2">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#202B3C] dark:text-[#EEF2F7]">
                  <Repeat className="h-3.5 w-3.5 text-[#4F83CC]" />
                  <span>Phạm vi áp dụng thay đổi chuỗi sự kiện</span>
                </label>
                <select
                  value={editScope}
                  onChange={(e) => setEditScope(e.target.value as RecurrenceEditScope)}
                  className="w-full rounded-[8px] border border-[#E2E6EE] bg-white px-3 py-2 text-xs text-[#202B3C] outline-none dark:border-[#243247] dark:bg-[#162030] dark:text-[#EEF2F7]"
                >
                  <option value="single">Chỉ sự kiện này</option>
                  <option value="following">Sự kiện này và các lần tiếp theo</option>
                  <option value="all">Toàn bộ chuỗi sự kiện</option>
                </select>
              </div>
            )}

            {!selectedEvent && (
              <div className="grid gap-3 rounded-[10px] border border-[#E4E5DC] bg-[#F6F5EF]/60 p-3 dark:border-[#303C34] dark:bg-[#121915]/50 sm:col-span-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                    <Repeat className="h-3.5 w-3.5 text-[#3F745B] dark:text-[#78A98C]" />
                    <span>Lặp lại</span>
                  </label>
                  <select
                    value={recurrenceFreq}
                    onChange={(e) => setRecurrenceFreq(e.target.value as RecurrenceFrequency)}
                    className="w-full rounded-[8px] border border-[#E4E5DC] bg-white px-3 py-2 text-xs text-[#202720] outline-none dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#F0F2ED]"
                  >
                    <option value="none">Không lặp lại</option>
                    <option value="daily">Hằng ngày</option>
                    <option value="weekly">Hằng tuần</option>
                    <option value="monthly">Hằng tháng</option>
                  </select>
                </div>
                {recurrenceFreq !== 'none' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
                      Số lần lặp (2–12)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={occurrences}
                      onChange={(e) =>
                        setOccurrences(Math.max(2, Math.min(12, Number(e.target.value) || 2)))
                      }
                      className="w-full rounded-[8px] border border-[#E4E5DC] bg-white px-3 py-2 text-xs text-[#202720] outline-none dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#F0F2ED]"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Danh mục
              </label>
              <select
                value={form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {t(`cat_${c.value}` as TranslationKey)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Độ ưu tiên
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Trạng thái
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as EventFormValues['status'] })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {t(`status_${s.value}` as TranslationKey)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Độ ưu tiên
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Visibility Selector (Public vs Personal) */}
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {lang === 'vi'
                  ? 'Hiển thị khung giờ này'
                  : lang === 'ko'
                    ? '일정 공개 범위'
                    : 'Time Slot Visibility'}
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, visibility: 'public' })}
                  className={`flex items-center gap-2.5 rounded-[9px] border p-3 text-left transition-colors ${
                    form.visibility === 'public'
                      ? 'border-[#3F745B] bg-[#DDE8DC]/40 text-[#183D32] dark:border-[#78A98C] dark:bg-[#233029] dark:text-[#78A98C]'
                      : 'border-[#E4E5DC] bg-white text-[#747D73] hover:bg-[#F6F5EF] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
                  }`}
                >
                  <Globe className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold">
                      {lang === 'vi'
                        ? 'Hiện cho mọi người'
                        : lang === 'ko'
                          ? '전체 공개'
                          : 'Visible to everyone'}
                    </p>
                    <p className="text-[11px] opacity-80">
                      {lang === 'vi'
                        ? 'Hiện trên link chia sẻ công khai'
                        : lang === 'ko'
                          ? '공개 링크에서 모두 볼 수 있음'
                          : 'Shown on public schedule link'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setForm({ ...form, visibility: 'private' })}
                  className={`flex items-center gap-2.5 rounded-[9px] border p-3 text-left transition-colors ${
                    form.visibility === 'private'
                      ? 'border-[#3F745B] bg-[#DDE8DC]/40 text-[#183D32] dark:border-[#78A98C] dark:bg-[#233029] dark:text-[#78A98C]'
                      : 'border-[#E4E5DC] bg-white text-[#747D73] hover:bg-[#F6F5EF] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
                  }`}
                >
                  <Lock className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold">
                      {lang === 'vi'
                        ? 'Chỉ hiển thị cá nhân'
                        : lang === 'ko'
                          ? '개인 전용'
                          : 'Personal only'}
                    </p>
                    <p className="text-[11px] opacity-80">
                      {lang === 'vi'
                        ? 'Ẩn hoàn toàn với người xem link'
                        : lang === 'ko'
                          ? '공개 링크에서 완전히 숨김'
                          : 'Hidden from public viewers'}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Màu sắc ô lịch (5 màu lựa chọn theo việc)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((swatch) => {
                  const active = form.color.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setForm({ ...form, color: swatch.hex })}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-[#183153] bg-[#183153]/10 text-[#183153] ring-1 ring-[#183153] dark:border-white dark:bg-white/10 dark:text-white dark:ring-white'
                          : 'border-[#E2E6EE] bg-white text-[#202B3C] hover:bg-[#F7F8FA] dark:border-[#243247] dark:bg-[#162030] dark:text-[#EEF2F7]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span>{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Địa điểm
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Quận 1, TP. Hồ Chí Minh"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Link Google Maps
              </label>
              <input
                type="url"
                value={form.google_maps_url}
                onChange={(e) => setForm({ ...form, google_maps_url: e.target.value })}
                placeholder="https://maps.google.com/..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.google_maps_url && (
                <p className="mt-1 text-[11px] text-rose-500">{errors.google_maps_url}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hình ảnh minh họa (URL hoặc tải lên)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Đang tải...' : 'Tải ảnh'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Mô tả chi tiết
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Ghi chú nội dung, chuẩn bị tài liệu, người tham gia..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-navy-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={selectedEvent ? () => setMode('view') : onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting || schedules.length === 0}
              className="rounded-[9px] bg-[#183D32] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#244F40] disabled:opacity-60 dark:bg-[#78A98C] dark:text-[#121915] dark:hover:bg-[#8AB89D]"
            >
              {submitting ? t('saving') : selectedEvent ? t('saveChanges') : t('createEvent')}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
