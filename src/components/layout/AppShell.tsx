import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Share2,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { isSupabaseConfigured } from '@/services/supabase';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { CommandPalette } from '@/components/ui/CommandPalette';

interface AppShellProps {
  children: ReactNode;
}

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/calendar', label: 'Lịch trình', icon: CalendarDays },
  { to: '/tasks', label: 'Công việc', icon: CheckSquare },
  { to: '/categories', label: 'Danh mục', icon: Tag },
  { to: '/shared', label: 'Chia sẻ lịch', icon: Share2 },
  { to: '/settings', label: 'Cài đặt', icon: Settings },
];

const MOBILE_BOTTOM_ITEMS = [
  { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/calendar', label: 'Lịch', icon: CalendarDays },
  { to: '/tasks', label: 'Công việc', icon: CheckSquare },
  { to: '/shared', label: 'Chia sẻ', icon: Share2 },
];

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/dashboard')) return 'Tổng quan';
  if (pathname.startsWith('/calendar')) return 'Lịch trình';
  if (pathname.startsWith('/tasks')) return 'Công việc';
  if (pathname.startsWith('/categories')) return 'Danh mục';
  if (pathname.startsWith('/shared') || pathname.startsWith('/schedules')) return 'Chia sẻ lịch trình';
  if (pathname.startsWith('/insights')) return 'Thống kê';
  if (pathname.startsWith('/settings')) return 'Cài đặt';
  if (pathname.startsWith('/profile')) return 'Hồ sơ cá nhân';
  return 'Lịch trình của tôi';
}

export function AppShell({ children }: AppShellProps) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  const pageTitle = getPageTitle(location.pathname);

  const renderSidebar = (isMobileDrawer = false) => {
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col justify-between">
        <div>
          {/* Logo & Product Name */}
          <div
            className={`flex h-16 items-center border-b border-[#E5E8EF] dark:border-[#2B3748] ${
              isCompact ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            <Link to="/calendar" className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#183153] text-white dark:bg-[#4F83CC]">
                <CalendarDays className="h-4 w-4" />
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <span className="font-display block truncate text-[15px] font-semibold tracking-tight text-[#202B3C] dark:text-[#F1F5F9]">
                    Lịch trình của tôi
                  </span>
                  <span className="block truncate text-[10px] font-medium text-[#7B8494] dark:text-[#94A3B8]">
                    Personal Schedule
                  </span>
                </div>
              )}
            </Link>

            {!isMobileDrawer && (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                title={isCompact ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
                className="hidden rounded-lg p-1.5 text-[#7B8494] transition-colors hover:bg-[#F7F8FA] hover:text-[#202B3C] dark:text-[#94A3B8] dark:hover:bg-[#1F2C3F] dark:hover:text-[#F1F5F9] md:inline-flex"
              >
                {isCompact ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav className="mt-4 space-y-1 px-3">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={isCompact ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `relative flex items-center rounded-lg text-[13.5px] font-medium transition-colors duration-150 ${
                      isCompact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                    } ${
                      isActive
                        ? 'bg-[#EBF2FC] text-[#183153] dark:bg-[#4F83CC]/20 dark:text-[#93C5FD]'
                        : 'text-[#7B8494] hover:bg-[#F7F8FA] hover:text-[#202B3C] dark:text-[#94A3B8] dark:hover:bg-[#1F2C3F] dark:hover:text-[#F1F5F9]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && !isCompact && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#183153] dark:bg-[#4F83CC]" />
                      )}
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Area */}
        <div className="border-t border-[#E5E8EF] p-3 dark:border-[#2B3748]">
          {user ? (
            <div className="space-y-2">
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center rounded-lg p-1.5 transition-colors hover:bg-[#F7F8FA] dark:hover:bg-[#1F2C3F] ${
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
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#183153] text-[11px] font-semibold text-white dark:bg-[#4F83CC]">
                    {displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}

                {!isCompact && (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[13px] font-medium text-[#202B3C] dark:text-[#F1F5F9]">
                        {displayName}
                      </p>
                      {isAdmin && (
                        <span className="rounded bg-[#EBF2FC] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#183153] dark:bg-[#4F83CC]/20 dark:text-[#93C5FD]">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] text-[#7B8494] dark:text-[#94A3B8]">
                      {user.email ?? ''}
                    </p>
                  </div>
                )}
              </Link>

              <div className={`flex gap-1.5 ${isCompact ? 'flex-col items-center' : 'items-center'}`}>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] px-2.5 py-1.5 text-xs font-medium text-[#7B8494] transition-colors hover:text-[#202B3C] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-[#F3B66D]" />
                      {!isCompact && <span>Light</span>}
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-[#183153]" />
                      {!isCompact && <span>Dark</span>}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Đăng xuất"
                  className="flex items-center justify-center rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] p-1.5 text-[#7B8494] transition-colors hover:text-[#E77979] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#94A3B8]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-center gap-2 rounded-lg bg-[#183153] py-2 text-xs font-medium text-white transition-colors hover:bg-[#122641] dark:bg-[#4F83CC] ${
                isCompact ? 'px-2' : 'px-3'
              }`}
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" />
              {!isCompact && <span>Đăng nhập</span>}
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#F7F8FA] dark:bg-[#0F1722]">
      {/* Desktop & Tablet Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E5E8EF] bg-white transition-[width] duration-200 dark:border-[#2B3748] dark:bg-[#172130] md:block ${
          collapsed ? 'w-[72px]' : 'w-[240px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#202B3C]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#E5E8EF] bg-white dark:border-[#2B3748] dark:bg-[#172130]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[#7B8494] hover:bg-[#F7F8FA] dark:text-[#94A3B8]"
              aria-label="Đóng menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Column: Topbar + Content */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        {/* Global Topbar (Desktop & Mobile) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E8EF] bg-white px-4 dark:border-[#2B3748] dark:bg-[#172130] sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-[#202B3C] hover:bg-[#F7F8FA] dark:text-[#F1F5F9] dark:hover:bg-[#1F2C3F] md:hidden"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-[17px] font-semibold tracking-tight text-[#202B3C] dark:text-[#F1F5F9]">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Search Button (Ctrl + K) */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E5E8EF] bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-[#7B8494] transition-colors hover:border-[#D1D6E0] hover:text-[#202B3C] dark:border-[#2B3748] dark:bg-[#0F1722] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tìm kiếm...</span>
              <kbd className="hidden rounded border border-[#E5E8EF] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#7B8494] dark:border-[#2B3748] dark:bg-[#172130] lg:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Quick Create Event Button */}
            {user && (
              <Link
                to="/calendar?new=1"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#183153] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#122641] dark:bg-[#4F83CC] dark:hover:bg-[#3E72BA]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tạo sự kiện</span>
              </Link>
            )}

            {/* Notifications */}
            {user && <NotificationBell />}

            {/* Account Avatar */}
            {user ? (
              <Link
                to="/profile"
                title={displayName}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#183153] text-[11px] font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#4F83CC]"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  displayName.slice(0, 2).toUpperCase()
                )}
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-lg border border-[#E5E8EF] px-3 py-1.5 text-xs font-medium text-[#183153] hover:bg-[#F7F8FA] dark:border-[#2B3748] dark:text-[#93C5FD]"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </header>

        {!isSupabaseConfigured && (
          <div className="border-b border-[#F3B66D]/40 bg-[#FEF7EC] px-4 py-2 text-xs text-[#202B3C] dark:bg-[#23201A] dark:text-[#F1F5F9]">
            <div className="mx-auto flex max-w-[1380px] items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                Chưa cấu hình Supabase: Tạo file <code className="rounded bg-white/80 px-1 dark:bg-[#0F1722]">.env</code> từ <code className="rounded bg-white/80 px-1 dark:bg-[#0F1722]">.env.example</code>.
              </span>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-[#E5E8EF] bg-white/95 backdrop-blur-sm dark:border-[#2B3748] dark:bg-[#172130]/95 md:hidden">
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#183153] dark:text-[#4F83CC]'
                    : 'text-[#7B8494] dark:text-[#94A3B8]'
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
