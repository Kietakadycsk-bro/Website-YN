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
import { useTranslation } from '@/contexts/LanguageContext';
import { getDateFnsLocale, type TranslationKey } from '@/i18n/translations';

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
  const { lang, t } = useTranslation();
  const locale = getDateFnsLocale(lang);

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.scheduleId !== 'all' ||
    filters.category !== 'all' ||
    filters.status !== 'all';

  const [showFilters, setShowFilters] = useState(hasActiveFilters);

  const viewTabs: Array<{ id: CalendarViewMode; label: string }> = [
    { id: 'month', label: t('month') },
    { id: 'week', label: t('week') },
    { id: 'day', label: t('day') },
  ];

  const getPeriodTitle = () => {
    if (viewMode === 'month') {
      const raw = format(anchorDate, 'MMMM yyyy', { locale });
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
    if (viewMode === 'week') {
      const days = getWeekDays(anchorDate);
      return `${format(days[0], 'MMM d', { locale })} – ${format(days[6], 'MMM d, yyyy', { locale })}`;
    }
    const raw = format(anchorDate, 'EEEE, MMM d, yyyy', { locale });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  return (
    <div className="space-y-3">
      {/* Compact Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight text-[#202720] dark:text-[#F0F2ED]">
            {t('calendarTitle')}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#747D73] dark:text-[#A3AEA5]">
            {t('calendarSubtitle')}
          </p>
        </div>

        {canCreate ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <SecondaryButton type="button" onClick={onCreateSchedule} className="w-full sm:w-auto">
              <FolderPlus className="h-4 w-4 text-[#3F745B] dark:text-[#78A98C]" />
              <span className="truncate">{t('createPlan')}</span>
            </SecondaryButton>

            <PrimaryButton type="button" onClick={onCreateEvent} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              <span className="truncate">{t('createEvent')}</span>
            </PrimaryButton>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#E4E5DC] bg-white px-3 py-1.5 text-xs font-medium text-[#747D73] dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#A3AEA5]">
              {lang === 'vi' ? 'Chế độ chỉ xem' : lang === 'ko' ? '읽기 전용' : 'View Only'}
            </span>
            <Link to="/login">
              <PrimaryButton type="button">
                <LogIn className="h-3.5 w-3.5" />
                <span>{t('signInBtn')}</span>
              </PrimaryButton>
            </Link>
          </div>
        )}
      </div>

      {/* Unified Toolbar */}
      <div className="flex flex-col gap-2.5 rounded-[10px] border border-[#E4E5DC] bg-white px-3 py-2 dark:border-[#303C34] dark:bg-[#1B2520] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF] p-0.5 dark:border-[#303C34] dark:bg-[#121915]">
            <button
              type="button"
              onClick={onPrev}
              className="rounded-[6px] p-1.5 text-[#747D73] transition-colors hover:bg-white hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029] dark:hover:text-[#F0F2ED]"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToday}
              className="rounded-[6px] px-2.5 py-1 text-xs font-medium text-[#202720] transition-colors hover:bg-white dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
            >
              {t('today')}
            </button>
            <button
              type="button"
              onClick={onNext}
              className="rounded-[6px] p-1.5 text-[#747D73] transition-colors hover:bg-white hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029] dark:hover:text-[#F0F2ED]"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="font-display tabular-nums text-[15px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
            {getPeriodTitle()}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`relative inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              showFilters || hasActiveFilters
                ? 'border-[#3F745B]/50 bg-[#DDE8DC]/50 text-[#183D32] dark:border-[#78A98C]/50 dark:bg-[#233029] dark:text-[#78A98C]'
                : 'border-[#E4E5DC] bg-[#F6F5EF] text-[#747D73] hover:text-[#202720] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{lang === 'vi' ? 'Lọc' : lang === 'ko' ? '필터' : 'Filter'}</span>
            {hasActiveFilters && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#3F745B] dark:bg-[#78A98C]" />
            )}
          </button>

          {/* Segmented Control */}
          <div className="grid flex-1 grid-cols-3 rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF] p-0.5 dark:border-[#303C34] dark:bg-[#121915] sm:inline-flex sm:flex-initial">
            {viewTabs.map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onViewModeChange(tab.id)}
                  className={`rounded-[6px] px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-white text-[#183D32] ring-1 ring-[#E4E5DC] dark:bg-[#233029] dark:text-[#78A98C] dark:ring-[#303C34]'
                      : 'text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collapsible Search & Filters (Hidden by default when inactive) */}
      {showFilters && (
        <div className="flex flex-col gap-2 rounded-[10px] border border-[#E4E5DC] bg-white p-2.5 dark:border-[#303C34] dark:bg-[#1B2520] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9F97]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              placeholder={t('searchPlaceholder')}
              className="w-full rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF]/60 py-1.5 pl-8 pr-3 text-xs text-[#202720] placeholder-[#9A9F97] outline-none focus:border-[#3F745B] focus:bg-white dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.scheduleId}
              onChange={(e) => onFiltersChange({ ...filters, scheduleId: e.target.value })}
              className="rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF]/60 px-2.5 py-1.5 text-xs text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
            >
              <option value="all">{t('allPlans')}</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <select
              value={filters.category}
              onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
              className="rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF]/60 px-2.5 py-1.5 text-xs text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
            >
              <option value="all">{t('allCategories')}</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {t(`cat_${c.value}` as TranslationKey)}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
              className="rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF]/60 px-2.5 py-1.5 text-xs text-[#202720] outline-none focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
            >
              <option value="all">{t('allStatuses')}</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {t(`status_${s.value}` as TranslationKey)}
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
                className="inline-flex items-center gap-1 rounded-[8px] px-2 py-1.5 text-xs font-medium text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5]"
              >
                <X className="h-3.5 w-3.5" />
                <span>{t('clearFilters')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
