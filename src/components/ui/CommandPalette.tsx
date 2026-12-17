import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { useEvents } from '@/hooks/useEvents';
import { useSchedules } from '@/hooks/useSchedules';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { normalizeTimeHHMM } from '@/utils/timezone';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: typeof Search;
  action: () => void;
}

export function CommandPalette({ open, onClose, onOpen }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { events } = useEvents();
  const { schedules } = useSchedules();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, t } = useTranslation();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
        else onOpen();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, onOpen]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const labels = {
    vi: {
      placeholder: 'Tìm nhanh sự kiện, kế hoạch hoặc thao tác...',
      noResults: 'Không tìm thấy kết quả phù hợp.',
      eventsGroup: 'Sự kiện',
      plansGroup: 'Kế hoạch',
      navGroup: 'Điều hướng & Thao tác',
      toggleTheme: theme === 'dark' ? 'Chuyển sang Light Mode' : 'Chuyển sang Dark Mode',
      switchVi: 'Ngôn ngữ: Tiếng Việt',
      switchEn: 'Ngôn ngữ: English',
      switchKo: 'Ngôn ngữ: 한국어',
    },
    en: {
      placeholder: 'Search events, plans, or quick actions...',
      noResults: 'No matching results found.',
      eventsGroup: 'Events',
      plansGroup: 'Plans',
      navGroup: 'Navigation & Actions',
      toggleTheme: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      switchVi: 'Language: Tiếng Việt',
      switchEn: 'Language: English',
      switchKo: 'Language: 한국어',
    },
    ko: {
      placeholder: '일정, 계획 또는 빠른 작업 검색...',
      noResults: '일치하는 결과가 없습니다.',
      eventsGroup: '일정',
      plansGroup: '계획',
      navGroup: '이동 및 빠른 작업',
      toggleTheme: theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환',
      switchVi: '언어: Tiếng Việt',
      switchEn: '언어: English',
      switchKo: '언어: 한국어',
    },
  }[lang];

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const navItems: PaletteItem[] = [
      {
        id: 'nav-overview',
        group: labels.navGroup,
        title: t('navOverview'),
        icon: LayoutDashboard,
        action: () => navigate('/dashboard'),
      },
      {
        id: 'nav-calendar',
        group: labels.navGroup,
        title: t('navCalendar'),
        icon: CalendarDays,
        action: () => navigate('/calendar'),
      },
      {
        id: 'nav-plans',
        group: labels.navGroup,
        title: t('navMyPlans'),
        icon: FolderKanban,
        action: () => navigate('/schedules'),
      },
      {
        id: 'nav-insights',
        group: labels.navGroup,
        title: t('navInsights'),
        icon: BarChart3,
        action: () => navigate('/insights'),
      },
      {
        id: 'nav-profile',
        group: labels.navGroup,
        title: t('navProfile'),
        icon: User,
        action: () => navigate('/profile'),
      },
      {
        id: 'nav-settings',
        group: labels.navGroup,
        title: t('navSettings'),
        icon: Settings,
        action: () => navigate('/settings'),
      },
      {
        id: 'act-theme',
        group: labels.navGroup,
        title: labels.toggleTheme,
        icon: theme === 'dark' ? Sun : Moon,
        action: () => toggleTheme(),
      },
      {
        id: 'act-lang-vi',
        group: labels.navGroup,
        title: labels.switchVi,
        icon: Globe,
        action: () => setLang('vi'),
      },
      {
        id: 'act-lang-en',
        group: labels.navGroup,
        title: labels.switchEn,
        icon: Globe,
        action: () => setLang('en'),
      },
      {
        id: 'act-lang-ko',
        group: labels.navGroup,
        title: labels.switchKo,
        icon: Globe,
        action: () => setLang('ko'),
      },
    ];

    const planItems: PaletteItem[] = schedules.map((s) => ({
      id: `plan-${s.id}`,
      group: labels.plansGroup,
      title: s.title,
      subtitle: s.description || undefined,
      icon: FolderKanban,
      action: () => navigate(`/schedules/${s.id}`),
    }));

    const eventItems: PaletteItem[] = events.map((ev) => ({
      id: `ev-${ev.id}`,
      group: labels.eventsGroup,
      title: ev.title,
      subtitle: `${ev.event_date} · ${normalizeTimeHHMM(ev.start_time)}${
        ev.location ? ` · ${ev.location}` : ''
      }`,
      icon: CalendarDays,
      action: () => navigate('/calendar'),
    }));

    const all = [...eventItems, ...planItems, ...navItems];
    if (!q) {
      return [...eventItems.slice(0, 4), ...planItems.slice(0, 3), ...navItems.slice(0, 7)];
    }
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q))
      )
      .slice(0, 12);
  }, [query, events, schedules, labels, t, navigate, theme, toggleTheme, setLang]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const runItem = (item: PaletteItem) => {
    item.action();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]">
      <div
        className="fixed inset-0 bg-[#202720]/35 backdrop-blur-[2px] dark:bg-black/60"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-[14px] border border-[#E4E5DC] bg-white shadow-popover dark:border-[#303C34] dark:bg-[#1B2520]">
        <div className="flex items-center gap-3 border-b border-[#E4E5DC] px-4 py-3 dark:border-[#303C34]">
          <Search className="h-4 w-4 shrink-0 text-[#9A9F97]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && items[selectedIndex]) {
                e.preventDefault();
                runItem(items[selectedIndex]);
              }
            }}
            placeholder={labels.placeholder}
            className="w-full bg-transparent text-[13.5px] text-[#202720] placeholder-[#9A9F97] outline-none dark:text-[#F0F2ED] dark:placeholder-[#A3AEA5]"
          />
          <kbd className="rounded border border-[#E4E5DC] bg-[#F6F5EF] px-1.5 py-0.5 text-[10px] font-medium text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#9A9F97] dark:text-[#A3AEA5]">
              {labels.noResults}
            </p>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => runItem(item)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[9px] px-3 py-2 text-left transition-colors ${
                    active
                      ? 'bg-[#DDE8DC]/60 text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                      : 'text-[#202720] dark:text-[#F0F2ED]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 opacity-75" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{item.title}</p>
                      {item.subtitle && (
                        <p className="tabular-nums truncate text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-medium text-[#9A9F97] dark:text-[#A3AEA5]">
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
