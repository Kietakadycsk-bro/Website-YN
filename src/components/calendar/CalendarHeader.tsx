import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  LogIn,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  CATEGORY_OPTIONS,
  STATUS_OPTIONS,
  type CalendarFilterState,
  type CalendarViewMode,
} from '@/types/calendar';
import type { Schedule } from '@/types/database';
import { getWeekDays } from '@/utils/timezone';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';
import { usePreferences } from '@/contexts/PreferencesContext';
import { vi } from 'date-fns/locale';

interface CalendarHeaderProps {
  anchorDate: Date;
  viewMode: CalendarViewMode;
  onViewModeChange: (mode: CalendarViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onCreateEvent: () => void;
  onCreateSchedule: () => void;
  canCreate?: boolean;
  filters: CalendarFilterState;
  onFiltersChange: (next: CalendarFilterState) => void;
  schedules: Schedule[];
}

const VIEW_TABS: Array<{ id: CalendarViewMode; label: string }> = [
  { id: 'day', label: 'Ngày' },
  { id: 'week', label: 'Tuần' },
  { id: 'month', label: 'Tháng' },
  { id: 'year', label: 'Năm' },
  { id: 'agenda', label: 'Danh sách' },
];

export function CalendarHeader({
  anchorDate,
  viewMode,
  onViewModeChange,
  onPrev,
  onNext,
  onToday,
  onCreateEvent,
  onCreateSchedule,
  canCreate = true,
  filters,
  onFiltersChange,
  schedules,
}: CalendarHeaderProps) {
  const { weekStartsOn } = usePreferences();

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.scheduleId !== 'all' ||
    filters.category !== 'all' ||
    filters.status !== 'all';

  const [showFilters, setShowFilters] = useState(hasActiveFilters);

  const getPeriodTitle = () => {
    if (viewMode === 'year') {
      return `Năm ${anchorDate.getFullYear()}`;
    }
    if (viewMode === 'month') {
      const raw = format(anchorDate, 'MMMM yyyy', { locale: vi });
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
    if (viewMode === 'week' || viewMode === 'agenda') {
      const days = getWeekDays(anchorDate, weekStartsOn);
      return `${format(days[0], 'dd/MM')} – ${format(days[6], 'dd/MM/yyyy')}`;
    }
    const raw = format(anchorDate, 'EEEE, dd/MM/yyyy', { locale: vi });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-[24px] font-semibold leading-tight tracking-tight text-[#202B3C] dark:text-[#F1F5F9]">
            Lịch trình
          </h1>
          <p className="mt-0.5 text-[13px] text-[#7B8494] dark:text-[#94A3B8]">
            Theo dõi thời gian, sự kiện và tiến độ công việc.
          </p>
        </div>

        {canCreate ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <SecondaryButton type="button" onClick={onCreateSchedule} className="w-full sm:w-auto">
              <FolderPlus className="h-4 w-4 text-[#4F83CC]" />
              <span className="truncate">Tạo kế hoạch</span>
            </SecondaryButton>

            <PrimaryButton type="button" onClick={onCreateEvent} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              <span className="truncate">Tạo sự kiện</span>
            </PrimaryButton>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#E5E8EF] bg-white px-3 py-1.5 text-xs font-medium text-[#7B8494] dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#94A3B8]">
              Chế độ chỉ xem
            </span>
            <Link to="/login">
              <PrimaryButton type="button">
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </PrimaryButton>
            </Link>
          </div>
        )}
      </div>

      {/* Unified Toolbar */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[#E5E8EF] bg-white px-3 py-2 dark:border-[#2B3748] dark:bg-[#172130] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] p-0.5 dark:border-[#2B3748] dark:bg-[#0F1722]">
            <button
              type="button"
              onClick={onPrev}
              className="rounded-md p-1.5 text-[#7B8494] transition-colors hover:bg-white hover:text-[#202B3C] dark:text-[#94A3B8] dark:hover:bg-[#1F2C3F]"
              aria-label="Trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToday}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-[#202B3C] transition-colors hover:bg-white dark:text-[#F1F5F9] dark:hover:bg-[#1F2C3F]"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={onNext}
              className="rounded-md p-1.5 text-[#7B8494] transition-colors hover:bg-white hover:text-[#202B3C] dark:text-[#94A3B8] dark:hover:bg-[#1F2C3F]"
              aria-label="Sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="font-display tabular-nums text-[15px] font-semibold text-[#202B3C] dark:text-[#F1F5F9]">
            {getPeriodTitle()}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              showFilters || hasActiveFilters
                ? 'border-[#4F83CC] bg-[#EBF2FC] text-[#183153] dark:bg-[#4F83CC]/20 dark:text-[#93C5FD]'
                : 'border-[#E5E8EF] bg-[#F7F8FA] text-[#7B8494] hover:text-[#202B3C] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#94A3B8]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Lọc</span>
            {hasActiveFilters && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#183153] dark:bg-[#4F83CC]" />
            )}
          </button>

          {/* 5-Mode Segmented Control: Ngày | Tuần | Tháng | Năm | Danh sách */}
          <div className="grid flex-1 grid-cols-5 rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] p-0.5 dark:border-[#2B3748] dark:bg-[#0F1722] sm:inline-flex sm:flex-initial">
            {VIEW_TABS.map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onViewModeChange(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[#183153] text-white dark:bg-[#4F83CC]'
                      : 'text-[#7B8494] hover:text-[#202B3C] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collapsible Search & Filters */}
      {showFilters && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#E5E8EF] bg-white p-2.5 dark:border-[#2B3748] dark:bg-[#172130] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7B8494]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              placeholder="Tìm kiếm theo tên, địa điểm, mô tả..."
              className="w-full rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] py-1.5 pl-8 pr-3 text-xs text-[#202B3C] placeholder-[#7B8494] outline-none focus:border-[#4F83CC] focus:bg-white dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.scheduleId}
              onChange={(e) => onFiltersChange({ ...filters, scheduleId: e.target.value })}
              className="rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            >
              <option value="all">Tất cả kế hoạch</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <select
              value={filters.category}
              onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
              className="rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            >
              <option value="all">Mọi danh mục</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
              className="rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-[#202B3C] outline-none focus:border-[#4F83CC] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#F1F5F9]"
            >
              <option value="all">Mọi trạng thái</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() =>
                  onFiltersChange({
                    search: '',
                    scheduleId: 'all',
                    category: 'all',
                    status: 'all',
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[#7B8494] hover:text-[#202B3C] dark:text-[#94A3B8]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Xóa lọc</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
