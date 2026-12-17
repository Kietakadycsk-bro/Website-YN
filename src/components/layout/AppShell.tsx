import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { CommandPalette } from '@/components/ui/CommandPalette';

interface AppShellProps {
  children: ReactNode;
}

const WORKSPACE_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/schedules', label: 'My Plans', icon: FolderKanban },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
];

function ChronoLuxMark() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#183D32]/15 bg-[#183D32] text-[#F6F5EF] dark:border-[#78A98C]/30 dark:bg-[#78A98C] dark:text-[#121915]">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 4.5V8L10.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const workspaceItems = [
    { to: '/dashboard', label: t('navOverview'), icon: LayoutDashboard },
    { to: '/calendar', label: t('navCalendar'), icon: CalendarDays },
    { to: '/schedules', label: t('navMyPlans'), icon: FolderKanban },
    { to: '/insights', label: t('navInsights'), icon: BarChart3 },
  ];

  const personalItems = user
    ? [
        { to: '/profile', label: t('navProfile'), icon: User },
        { to: '/settings', label: t('navSettings'), icon: Settings },
      ]
    : [{ to: '/settings', label: t('navSettings'), icon: Settings }];

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  const renderNavSection = (
    title: string,
    items: typeof WORKSPACE_ITEMS,
    isCompact: boolean
  ) => (
    <div className="space-y-1">
      {!isCompact && (
        <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9A9F97] dark:text-[#A3AEA5]/70">
          {title}
        </p>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            title={isCompact ? item.label : undefined}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group relative flex items-center rounded-[9px] text-[13.5px] font-medium transition-colors duration-150 ${
                isCompact ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
              } ${
                isActive
                  ? 'bg-[#DDE8DC]/70 text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                  : 'text-[#747D73] hover:bg-[#F0F1E9]/80 hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029]/60 dark:hover:text-[#F0F2ED]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && !isCompact && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#3F745B] dark:bg-[#78A98C]" />
                )}
                <Icon className="h-[17px] w-[17px] shrink-0 stroke-[1.75]" />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  const renderSidebar = (isMobileDrawer = false) => {
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col justify-between">
        <div>
          {/* Brand Area */}
          <div
            className={`flex h-16 items-center border-b border-[#E4E5DC] dark:border-[#303C34] ${
              isCompact ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <ChronoLuxMark />
              {!isCompact && (
                <div className="min-w-0">
                  <span className="font-display block truncate text-[15px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
                    Lịch trình của tôi
                  </span>
                  <span className="block truncate text-[10px] font-medium tracking-wide text-[#9A9F97] dark:text-[#A3AEA5]">
                    {t('brandSlogan')}
                  </span>
                </div>
              )}
            </div>

            {!isMobileDrawer && (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden rounded-lg p-1.5 text-[#9A9F97] transition-colors hover:bg-[#F0F1E9] hover:text-[#202720] dark:text-[#A3AEA5] dark:hover:bg-[#233029] dark:hover:text-[#F0F2ED] md:inline-flex"
              >
                {isCompact ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Quick Search Trigger (Ctrl + K) */}
          <div className="px-3 pt-4">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              title="Ctrl + K"
              className={`flex w-full items-center rounded-[9px] border border-[#E4E5DC] bg-[#F6F5EF]/80 text-xs text-[#747D73] transition-colors hover:border-[#D4D8CE] hover:text-[#202720] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED] ${
                isCompact ? 'justify-center p-2' : 'justify-between px-3 py-1.5'
              }`}
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                {!isCompact && <span>Search</span>}
              </span>
              {!isCompact && (
                <kbd className="rounded border border-[#E4E5DC] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#9A9F97] dark:border-[#303C34] dark:bg-[#1B2520]">
                  Ctrl K
                </kbd>
              )}
            </button>
          </div>

          {/* Navigation Groups */}
          <nav className="mt-4 space-y-6 px-3">
            {renderNavSection(t('navWorkspace'), workspaceItems, isCompact)}
            {renderNavSection(t('navPersonal'), personalItems, isCompact)}
          </nav>
        </div>

        {/* Compact Bottom Account Area */}
        <div className="border-t border-[#E4E5DC] p-3 dark:border-[#303C34]">
          {user ? (
            <>
              <div
                className={`flex items-center rounded-[10px] px-2 py-2 ${
                  isCompact ? 'justify-center' : 'gap-2.5'
                }`}
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-8 w-8 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DDE8DC] text-[11px] font-semibold text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]">
                    {displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}

                {!isCompact && (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[13px] font-medium text-[#202720] dark:text-[#F0F2ED]">
                        {displayName}
                      </p>
                      {isAdmin && (
                        <span className="rounded bg-[#DDE8DC] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-[#9A9F97] dark:text-[#A3AEA5]">
                      {user.email ?? ''}
                    </p>
                  </div>
                )}
              </div>

              <div className={`mt-1.5 flex gap-1.5 ${isCompact ? 'flex-col items-center' : 'items-center'}`}>
                <NotificationBell />
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-[#F6F5EF] px-2.5 py-1.5 text-xs font-medium text-[#747D73] transition-colors hover:border-[#D4D8CE] hover:text-[#202720] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5] dark:hover:text-[#F0F2ED]"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-[#B69A69]" />
                      {!isCompact && <span>{t('lightMode')}</span>}
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-[#183D32]" />
                      {!isCompact && <span>{t('darkMode')}</span>}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  title={t('signOut')}
                  className="flex items-center justify-center rounded-lg border border-[#E4E5DC] bg-[#F6F5EF] p-1.5 text-[#747D73] transition-colors hover:border-[#B85D55]/40 hover:text-[#B85D55] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5] dark:hover:text-[#E28B83]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-center gap-2 rounded-[9px] bg-[#183D32] py-2 text-xs font-medium text-white transition-colors hover:bg-[#244F40] dark:bg-[#78A98C] dark:text-[#121915] ${
                  isCompact ? 'px-2' : 'px-3'
                }`}
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                {!isCompact && <span>{t('signInBtn')}</span>}
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-[#F6F5EF] px-2.5 py-1.5 text-xs font-medium text-[#747D73] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#A3AEA5]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#B69A69]" />
                    {!isCompact && <span>{t('lightMode')}</span>}
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#183D32]" />
                    {!isCompact && <span>{t('darkMode')}</span>}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#F6F5EF] dark:bg-[#121915]">
      {/* Desktop & Tablet Fixed Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E4E5DC] bg-white transition-[width] duration-200 dark:border-[#303C34] dark:bg-[#1B2520] md:block ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#202720]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#E4E5DC] bg-white dark:border-[#303C34] dark:bg-[#1B2520]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[#747D73] hover:bg-[#F0F1E9] dark:text-[#A3AEA5] dark:hover:bg-[#233029]"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        {/* Mobile Topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E4E5DC] bg-white/95 px-4 backdrop-blur-sm dark:border-[#303C34] dark:bg-[#1B2520]/95 md:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-[#202720] hover:bg-[#F0F1E9] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-[15px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
              Lịch trình của tôi
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="rounded-lg p-2 text-[#202720] hover:bg-[#F0F1E9] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-[#202720] hover:bg-[#F0F1E9] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#B69A69]" />
              ) : (
                <Moon className="h-4 w-4 text-[#183D32]" />
              )}
            </button>
          </div>
        </header>

        {!isSupabaseConfigured && (
          <div className="border-b border-[#B58A48]/30 bg-[#F7F2E9] px-4 py-2 text-xs text-[#202720] dark:bg-[#233029] dark:text-[#F0F2ED]">
            <div className="mx-auto flex max-w-[1380px] items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#B58A48]" />
              <span>
                Chưa cấu hình Supabase: Tạo file <code className="rounded bg-white/80 px-1 dark:bg-[#121915]">.env</code> từ <code className="rounded bg-white/80 px-1 dark:bg-[#121915]">.env.example</code>.
              </span>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-[#E4E5DC] bg-white/95 backdrop-blur-sm dark:border-[#303C34] dark:bg-[#1B2520]/95 md:hidden">
        {workspaceItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#183D32] dark:text-[#78A98C]'
                    : 'text-[#9A9F97] dark:text-[#A3AEA5]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <CommandPalette
        open={paletteOpen}
        onOpen={() => setPaletteOpen(true)}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}
