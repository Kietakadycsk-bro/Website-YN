import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Copy,
  CopyPlus,
  Edit3,
  ExternalLink,
  Globe,
  LayoutGrid,
  List,
  Lock,
  Plus,
  QrCode,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { useToast } from '@/components/ui/Toast';
import { useSchedules } from '@/hooks/useSchedules';
import { useEvents } from '@/hooks/useEvents';
import { scheduleService } from '@/services/scheduleService';
import { ScheduleFormModal } from '@/components/schedule/ScheduleFormModal';
import { ShareModal } from '@/components/schedule/ShareModal';
import { PrimaryButton } from '@/components/ui/Button';
import type { Schedule } from '@/types/database';

type SortOption = 'updated' | 'title' | 'events';

export function MySchedulesPage() {
  const { user, profile, isAdmin } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { schedules, loading, refreshSchedules, createSchedule } = useSchedules();
  const { events } = useEvents();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [shareTarget, setShareTarget] = useState<Schedule | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'private'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  const enrichedPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schedules
      .filter((s) => {
        if (visibilityFilter !== 'all' && s.visibility !== visibilityFilter) return false;
        if (q) {
          const hay = `${s.title} ${s.description ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((plan) => {
        const planEvents = events.filter((e) => e.schedule_id === plan.id);
        const completed = planEvents.filter((e) => e.status === 'completed').length;
        const progress = planEvents.length > 0 ? Math.round((completed / planEvents.length) * 100) : 0;
        const dates = planEvents.map((e) => e.event_date).sort();
        const startDate = dates[0] ?? null;
        const endDate = dates[dates.length - 1] ?? null;
        return {
          plan,
          eventCount: planEvents.length,
          completed,
          progress,
          startDate,
          endDate,
        };
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.plan.title.localeCompare(b.plan.title);
        if (sortBy === 'events') return b.eventCount - a.eventCount;
        return b.plan.updated_at.localeCompare(a.plan.updated_at);
      });
  }, [schedules, events, search, visibilityFilter, sortBy]);

  const canEditSchedule = (sched: Schedule) => Boolean(user && (sched.user_id === user.id || isAdmin));

  const handleToggleVisibility = async (sched: Schedule) => {
    if (!user || !canEditSchedule(sched)) {
      showToast('Bạn không có quyền chỉnh sửa lịch trình này.', 'error');
      return;
    }
    const next = sched.visibility === 'public' ? 'private' : 'public';
    try {
      await scheduleService.updateSchedule(sched.id, user.id, { visibility: next }, isAdmin);
      await refreshSchedules();
      showToast(
        next === 'public' ? 'Đã bật chế độ công khai.' : 'Đã chuyển về riêng tư.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật quyền riêng tư.', 'error');
    }
  };

  const handleCopyLink = async (slug: string) => {
    const url = `${window.location.origin}/schedule/${slug}`;
    await navigator.clipboard.writeText(url);
    showToast('Đã sao chép đường link công khai.', 'success');
  };

  const handleDelete = async (sched: Schedule) => {
    if (!user || !canEditSchedule(sched)) {
      showToast('Bạn không có quyền xóa lịch trình này.', 'error');
      return;
    }
    if (!window.confirm(`Xóa kế hoạch "${sched.title}" và toàn bộ sự kiện bên trong?`)) return;
    try {
      await scheduleService.deleteSchedule(sched.id, user.id, isAdmin);
      await refreshSchedules();
      showToast(`Đã xóa kế hoạch "${sched.title}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa kế hoạch.', 'error');
    }
  };

  const handleDuplicate = async (sched: Schedule) => {
    if (!user) return;
    const creatorName =
      profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
    try {
      const cloned = await scheduleService.duplicateSchedule(sched.id, user.id, creatorName);
      await refreshSchedules();
      showToast(`Đã nhân bản thành "${cloned.title}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể nhân bản kế hoạch.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E5DC] pb-5 dark:border-[#303C34] sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-[#202720] dark:text-[#F0F2ED] sm:text-[30px]">
            {t('myPlansTitle')}
          </h1>
          <p className="mt-1 text-[14px] text-[#747D73] dark:text-[#A3AEA5]">
            {t('myPlansSubtitle')}
          </p>
        </div>
        {user && (
          <PrimaryButton
            type="button"
            onClick={() => {
              setEditingSchedule(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>{t('createNewPlan')}</span>
          </PrimaryButton>
        )}
      </header>

      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9F97]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlans')}
            className="w-full rounded-[9px] border border-[#E4E5DC] bg-white py-2 pl-9 pr-3 text-[13px] text-[#202720] placeholder-[#9A9F97] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'public' | 'private')}
            className="rounded-[9px] border border-[#E4E5DC] bg-white px-3 py-2 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#F0F2ED]"
            aria-label="Filter by visibility"
          >
            <option value="all">{t('allVisibility')}</option>
            <option value="public">{t('publicLabel')}</option>
            <option value="private">{t('privateLabel')}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-[9px] border border-[#E4E5DC] bg-white px-3 py-2 text-[13px] text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#F0F2ED]"
            aria-label="Sort plans"
          >
            <option value="updated">{t('recentlyUpdated')}</option>
            <option value="title">{t('nameAZ')}</option>
            <option value="events">{t('mostEvents')}</option>
          </select>

          <div className="inline-flex rounded-[8px] border border-[#E4E5DC] bg-white p-0.5 dark:border-[#303C34] dark:bg-[#1B2520]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-[6px] p-1.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                  : 'text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5]'
              }`}
              aria-label="Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-[6px] p-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                  : 'text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5]'
              }`}
              aria-label="List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520]"
            />
          ))}
        </div>
      ) : enrichedPlans.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#D4D8CE] bg-white p-12 text-center dark:border-[#303C34] dark:bg-[#1B2520]">
          <p className="font-display text-base font-semibold text-[#202720] dark:text-[#F0F2ED]">
            {t('noPlansFound')}
          </p>
          <p className="mt-1 text-xs text-[#747D73] dark:text-[#A3AEA5]">
            Create a new plan or adjust your search filters.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enrichedPlans.map(({ plan, eventCount, progress, startDate, endDate }) => (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-[12px] border border-[#E4E5DC] bg-white p-5 transition-colors hover:border-[#D4D8CE] dark:border-[#303C34] dark:bg-[#1B2520] dark:hover:border-[#78A98C]/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/schedules/${plan.id}`}
                    className="font-display text-[17px] font-semibold text-[#202720] transition-colors hover:text-[#183D32] dark:text-[#F0F2ED] dark:hover:text-[#78A98C]"
                  >
                    {plan.title}
                  </Link>
                  <button
                    type="button"
                    disabled={!canEditSchedule(plan)}
                    onClick={() => handleToggleVisibility(plan)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium disabled:cursor-default ${
                      plan.visibility === 'public'
                        ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#78A98C]/20 dark:text-[#78A98C]'
                        : 'border border-[#E4E5DC] bg-[#F6F5EF] text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
                    }`}
                  >
                    {plan.visibility === 'public' ? (
                      <>
                        <Globe className="h-3 w-3" /> Public
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" /> Private
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#747D73] dark:text-[#A3AEA5]">
                  {plan.description || 'No description provided.'}
                </p>
                {plan.creator_name && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#9A9F97] dark:text-[#A3AEA5]">
                    Người tạo: <span className="text-[#202720] dark:text-[#F0F2ED]">{plan.creator_name}</span>
                  </p>
                )}

                <div className="mt-4 space-y-2">
                  <div className="tabular-nums flex items-center justify-between text-xs text-[#747D73] dark:text-[#A3AEA5]">
                    <span>
                      {startDate
                        ? startDate === endDate
                          ? startDate
                          : `${startDate} – ${endDate}`
                        : 'No events yet'}
                    </span>
                    <span className="font-medium text-[#202720] dark:text-[#F0F2ED]">
                      {eventCount} events · {progress}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0F1E9] dark:bg-[#233029]">
                    <div
                      className="h-full rounded-full bg-[#3F745B] dark:bg-[#78A98C]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E4E5DC] pt-3.5 dark:border-[#303C34]">
                <div className="flex items-center gap-1.5">
                  {plan.visibility === 'public' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopyLink(plan.slug)}
                        className="inline-flex items-center gap-1 rounded-[7px] border border-[#E4E5DC] px-2.5 py-1 text-[11px] font-medium text-[#202720] hover:bg-[#F0F1E9] dark:border-[#303C34] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
                      >
                        <Copy className="h-3 w-3" /> {t('copyLink')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShareTarget(plan)}
                        className="rounded-[7px] p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                        title="QR & Share"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        to={`/schedule/${plan.slug}`}
                        target="_blank"
                        className="rounded-[7px] p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                        title="Open public page"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {canEditSchedule(plan) && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSchedule(plan);
                        setModalOpen(true);
                      }}
                      className="rounded-[7px] p-1.5 text-[#747D73] transition-colors hover:bg-[#F0F1E9] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                      title="Chỉnh sửa lịch trình"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                  {user && (
                    <button
                      type="button"
                      onClick={() => handleDuplicate(plan)}
                      className="rounded-[7px] p-1.5 text-[#747D73] transition-colors hover:bg-[#F0F1E9] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                      title="Duplicate plan"
                    >
                      <CopyPlus className="h-4 w-4" />
                    </button>
                  )}
                  {canEditSchedule(plan) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(plan)}
                      className="rounded-[7px] p-1.5 text-[#9A9F97] transition-colors hover:text-[#B85D55]"
                      title="Delete plan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View (Data Table) */
        <div className="overflow-x-auto rounded-[12px] border border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520]">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E5DC] bg-[#F0F1E9]/60 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#747D73] dark:border-[#303C34] dark:bg-[#233029]/60 dark:text-[#A3AEA5]">
                <th className="px-5 py-3">Plan</th>
                <th className="px-4 py-3">Date Range</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E5DC] text-[13px] dark:divide-[#303C34]">
              {enrichedPlans.map(({ plan, eventCount, progress, startDate, endDate }) => (
                <tr
                  key={plan.id}
                  className="transition-colors hover:bg-[#F6F5EF]/60 dark:hover:bg-[#233029]/40"
                >
                  <td className="px-5 py-3.5">
                    <Link
                      to={`/schedules/${plan.id}`}
                      className="font-semibold text-[#202720] hover:text-[#183D32] dark:text-[#F0F2ED] dark:hover:text-[#78A98C]"
                    >
                      {plan.title}
                    </Link>
                    {plan.description && (
                      <p className="mt-0.5 max-w-xs truncate text-xs text-[#747D73] dark:text-[#A3AEA5]">
                        {plan.description}
                      </p>
                    )}
                  </td>
                  <td className="tabular-nums px-4 py-3.5 text-xs text-[#747D73] dark:text-[#A3AEA5]">
                    {startDate ? (startDate === endDate ? startDate : `${startDate} – ${endDate}`) : '—'}
                  </td>
                  <td className="tabular-nums px-4 py-3.5 font-medium text-[#202720] dark:text-[#F0F2ED]">
                    {eventCount}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#F0F1E9] dark:bg-[#233029]">
                        <div
                          className="h-full rounded-full bg-[#3F745B] dark:bg-[#78A98C]"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-xs text-[#747D73] dark:text-[#A3AEA5]">
                        {progress}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(plan)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        plan.visibility === 'public'
                          ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#78A98C]/20 dark:text-[#78A98C]'
                          : 'border border-[#E4E5DC] bg-[#F6F5EF] text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
                      }`}
                    >
                      {plan.visibility === 'public' ? 'Public' : 'Private'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      {plan.visibility === 'public' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(plan.slug)}
                            className="rounded p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                            title="Copy public link"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShareTarget(plan)}
                            className="rounded p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                            title="QR & Share"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      {canEditSchedule(plan) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSchedule(plan);
                            setModalOpen(true);
                          }}
                          className="rounded p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                          title="Chỉnh sửa lịch trình"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDuplicate(plan)}
                        className="rounded p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
                        title="Duplicate plan"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </button>
                      {canEditSchedule(plan) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(plan)}
                          className="rounded p-1.5 text-[#9A9F97] hover:text-[#B85D55]"
                          title="Delete plan"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ScheduleFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSchedule(null);
        }}
        editingSchedule={editingSchedule}
        onSubmit={async (values) => {
          if (editingSchedule && user) {
            await scheduleService.updateSchedule(editingSchedule.id, user.id, values, isAdmin);
            await refreshSchedules();
            showToast('Đã cập nhật lịch trình.', 'success');
          } else {
            await createSchedule(values);
            showToast('Đã tạo kế hoạch mới.', 'success');
          }
        }}
      />

      <ShareModal
        open={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        schedule={shareTarget}
      />
    </div>
  );
}
