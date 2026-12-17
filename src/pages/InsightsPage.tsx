import { useMemo, useState } from 'react';
import { endOfMonth, endOfWeek, endOfYear, format, parseISO, startOfMonth, startOfWeek, startOfYear } from 'date-fns';
import { useEvents } from '@/hooks/useEvents';
import { useTranslation } from '@/contexts/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import { formatDateISO, getTodayDateObject } from '@/utils/timezone';

type RangeFilter = 'week' | 'month' | 'year' | 'all';

const CHART_PALETTE = ['#183D32', '#3F745B', '#B69A69', '#597A91', '#747D73', '#B58A48', '#B85D55'];

export function InsightsPage() {
  const { events, loading } = useEvents();
  const { t } = useTranslation();
  const [range, setRange] = useState<RangeFilter>('month');
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const todayObj = getTodayDateObject();

  const filteredEvents = useMemo(() => {
    if (range === 'all') return events;
    let start: Date;
    let end: Date;
    if (range === 'week') {
      start = startOfWeek(todayObj, { weekStartsOn: 1 });
      end = endOfWeek(todayObj, { weekStartsOn: 1 });
    } else if (range === 'month') {
      start = startOfMonth(todayObj);
      end = endOfMonth(todayObj);
    } else {
      start = startOfYear(todayObj);
      end = endOfYear(todayObj);
    }
    const startISO = formatDateISO(start);
    const endISO = formatDateISO(end);
    return events.filter((e) => e.event_date >= startISO && e.event_date <= endISO);
  }, [events, range, todayObj]);

  const analytics = useMemo(() => {
    const total = filteredEvents.length;
    const completed = filteredEvents.filter((e) => e.status === 'completed').length;
    const inProgress = filteredEvents.filter((e) => e.status === 'in_progress').length;
    const pending = filteredEvents.filter((e) => e.status === 'pending').length;
    const cancelled = filteredEvents.filter((e) => e.status === 'cancelled').length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Category distribution
    const catMap = new Map<string, number>();
    for (const ev of filteredEvents) {
      catMap.set(ev.category, (catMap.get(ev.category) ?? 0) + 1);
    }
    const categories = Array.from(catMap.entries())
      .map(([key, count], idx) => ({
        key,
        label: t(`cat_${key}` as TranslationKey),
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
      }))
      .sort((a, b) => b.count - a.count);

    const mostActiveCategory = categories[0]?.label ?? '—';

    // Activity over time buckets (by date or month)
    const bucketMap = new Map<string, number>();
    for (const ev of filteredEvents) {
      const key =
        range === 'year' || range === 'all'
          ? ev.event_date.slice(0, 7)
          : ev.event_date;
      bucketMap.set(key, (bucketMap.get(key) ?? 0) + 1);
    }
    const activity = Array.from(bucketMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([key, count]) => ({
        key,
        label:
          range === 'year' || range === 'all'
            ? format(parseISO(`${key}-01`), 'MMM yy')
            : format(parseISO(key), 'dd/MM'),
        count,
      }));

    const maxActivity = Math.max(1, ...activity.map((a) => a.count));

    return {
      total,
      completed,
      inProgress,
      pending,
      cancelled,
      rate,
      mostActiveCategory,
      categories,
      activity,
      maxActivity,
    };
  }, [filteredEvents, range]);

  // Donut SVG math
  const donutSegments = useMemo(() => {
    const total = analytics.total || 1;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return analytics.categories.map((cat) => {
      const dash = (cat.count / total) * circumference;
      const seg = { ...cat, dash, offset, circumference };
      offset += dash;
      return seg;
    });
  }, [analytics]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E5DC] pb-5 dark:border-[#303C34] sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-[#202720] dark:text-[#F0F2ED] sm:text-[30px]">
            {t('insightsTitle')}
          </h1>
          <p className="mt-1 text-[14px] text-[#747D73] dark:text-[#A3AEA5]">
            {t('insightsSubtitle')}
          </p>
        </div>

        <div className="inline-flex self-start rounded-[8px] border border-[#E4E5DC] bg-white p-0.5 dark:border-[#303C34] dark:bg-[#1B2520] sm:self-auto">
          {[
            { id: 'week', label: t('thisWeek') },
            { id: 'month', label: t('thisMonth') },
            { id: 'year', label: t('thisYear') },
            { id: 'all', label: t('allTime') },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRange(tab.id as RangeFilter)}
              className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors ${
                range === tab.id
                  ? 'bg-[#DDE8DC] text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                  : 'text-[#747D73] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* 4 Key Metrics */}
      <section className="grid grid-cols-2 divide-y divide-[#E4E5DC] rounded-[12px] border border-[#E4E5DC] bg-white dark:divide-[#303C34] dark:border-[#303C34] dark:bg-[#1B2520] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: t('totalEvents'), value: analytics.total },
          { label: t('completed'), value: analytics.completed },
          { label: t('completionRate'), value: `${analytics.rate}%` },
          { label: t('mostActiveCategory'), value: analytics.mostActiveCategory },
        ].map((metric) => (
          <div key={metric.label} className="px-6 py-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]">
              {metric.label}
            </p>
            <p className="tabular-nums font-display mt-2 truncate text-[24px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
              {loading ? '—' : metric.value}
            </p>
          </div>
        ))}
      </section>

      {analytics.total === 0 ? (
        <div className="rounded-[12px] border border-[#E4E5DC] bg-white p-12 text-center dark:border-[#303C34] dark:bg-[#1B2520]">
          <p className="font-display text-base font-semibold text-[#202720] dark:text-[#F0F2ED]">
            {t('noAnalyticsData')}
          </p>
          <p className="mt-1 text-xs text-[#747D73] dark:text-[#A3AEA5]">
            Add events to your Calendar or switch to a wider time range.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 1. Activity Overview */}
          <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
            <div className="mb-5">
              <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                {t('activityOverview')}
              </h2>
              <p className="text-xs text-[#747D73] dark:text-[#A3AEA5]">
                {t('activityOverviewDesc')}
              </p>
            </div>

            <div className="flex h-48 items-end gap-2 border-b border-l border-[#E4E5DC] px-3 pb-2 pt-4 dark:border-[#303C34]">
              {analytics.activity.map((item) => {
                const heightPct = Math.round((item.count / analytics.maxActivity) * 100);
                return (
                  <div
                    key={item.key}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1"
                  >
                    <span className="tabular-nums text-[10px] font-semibold text-[#747D73] opacity-0 transition-opacity group-hover:opacity-100 dark:text-[#A3AEA5]">
                      {item.count}
                    </span>
                    <div
                      className="w-full max-w-[28px] rounded-t-[4px] bg-[#183D32] transition-colors group-hover:bg-[#3F745B] dark:bg-[#78A98C] dark:group-hover:bg-[#8AB89D]"
                      style={{ height: `${Math.max(8, heightPct)}%` }}
                      title={`${item.label}: ${item.count} events`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between px-3">
              {analytics.activity.map((item) => (
                <span
                  key={item.key}
                  className="tabular-nums flex-1 truncate text-center text-[10px] text-[#9A9F97] dark:text-[#A3AEA5]"
                >
                  {item.label}
                </span>
              ))}
            </div>
          </section>

          {/* 2. Category Distribution Donut */}
          <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
            <div className="mb-5">
              <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                {t('categoryDistribution')}
              </h2>
              <p className="text-xs text-[#747D73] dark:text-[#A3AEA5]">
                {t('categoryDistributionDesc')}
              </p>
            </div>

            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.key}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={hoveredCat === seg.key ? 18 : 14}
                      strokeDasharray={`${seg.dash} ${seg.circumference}`}
                      strokeDashoffset={-seg.offset}
                      onMouseEnter={() => setHoveredCat(seg.key)}
                      onMouseLeave={() => setHoveredCat(null)}
                      className="cursor-pointer transition-all duration-150"
                    />
                  ))}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="tabular-nums font-display text-lg font-semibold text-[#202720] dark:text-[#F0F2ED]">
                    {analytics.total}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#9A9F97]">
                    Events
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2">
                {analytics.categories.map((cat) => (
                  <div
                    key={cat.key}
                    onMouseEnter={() => setHoveredCat(cat.key)}
                    onMouseLeave={() => setHoveredCat(null)}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-[#202720] dark:text-[#F0F2ED]">
                        {cat.label}
                      </span>
                    </div>
                    <span className="tabular-nums text-[#747D73] dark:text-[#A3AEA5]">
                      {cat.count} ({cat.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Completion Overview */}
          <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520] lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                  {t('completionOverview')}
                </h2>
                <p className="text-xs text-[#747D73] dark:text-[#A3AEA5]">
                  {t('completionOverviewDesc')}
                </p>
              </div>
              <span className="tabular-nums font-display text-sm font-semibold text-[#3F745B] dark:text-[#78A98C]">
                {analytics.rate}% Completed
              </span>
            </div>

            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F0F1E9] dark:bg-[#233029]">
              <div
                style={{ width: `${(analytics.completed / analytics.total) * 100}%` }}
                className="bg-[#477A5C]"
                title={`Completed: ${analytics.completed}`}
              />
              <div
                style={{ width: `${(analytics.inProgress / analytics.total) * 100}%` }}
                className="bg-[#3F745B]"
                title={`In Progress: ${analytics.inProgress}`}
              />
              <div
                style={{ width: `${(analytics.pending / analytics.total) * 100}%` }}
                className="bg-[#B69A69]"
                title={`Pending: ${analytics.pending}`}
              />
              <div
                style={{ width: `${(analytics.cancelled / analytics.total) * 100}%` }}
                className="bg-[#B85D55]"
                title={`Cancelled: ${analytics.cancelled}`}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              {[
                { label: 'Completed', count: analytics.completed, color: '#477A5C' },
                { label: 'In Progress', count: analytics.inProgress, color: '#3F745B' },
                { label: 'Pending', count: analytics.pending, color: '#B69A69' },
                { label: 'Cancelled', count: analytics.cancelled, color: '#B85D55' },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-[#747D73] dark:text-[#A3AEA5]">{s.label}:</span>
                  <span className="tabular-nums font-semibold text-[#202720] dark:text-[#F0F2ED]">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
