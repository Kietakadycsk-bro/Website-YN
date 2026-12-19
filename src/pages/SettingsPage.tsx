import { Link } from 'react-router-dom';
import { Calendar, Clock, Globe, Link2, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePreferences, type TimeFormat, type WeekStartDay } from '@/contexts/PreferencesContext';
import { LANGUAGE_OPTIONS } from '@/i18n/translations';
import { useAuth } from '@/contexts/AuthContext';
import { SecondaryButton } from '@/components/ui/Button';

export function SettingsPage() {
  const { preference, setThemePreference } = useTheme();
  const { lang, setLang, t } = useTranslation();
  const { weekStartsOn, setWeekStartsOn, timeFormat, setTimeFormat, timezone, setTimezone } =
    usePreferences();
  const { signOut } = useAuth();

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    desc: string;
    icon: typeof Sun;
  }> = [
    { id: 'light', label: t('lightModeTitle'), desc: t('lightModeDesc'), icon: Sun },
    { id: 'dark', label: t('darkModeTitle'), desc: t('darkModeDesc'), icon: Moon },
    { id: 'system', label: t('systemPrefTitle'), desc: t('systemPrefDesc'), icon: Monitor },
  ];

  return (
    <div className="max-w-3xl space-y-8">
      <header className="border-b border-[#E4E5DC] pb-5 dark:border-[#303C34]">
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-[#202720] dark:text-[#F0F2ED]">
          {t('settingsTitle')}
        </h1>
        <p className="mt-1 text-[14px] text-[#747D73] dark:text-[#A3AEA5]">
          {t('settingsSubtitle')}
        </p>
      </header>

      {/* Appearance */}
      <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
        <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
          {t('appearanceTitle')}
        </h2>
        <p className="mt-0.5 text-xs text-[#747D73] dark:text-[#A3AEA5]">
          {t('appearanceDesc')}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemePreference(opt.id)}
                className={`flex flex-col items-start rounded-[10px] border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#3F745B] bg-[#DDE8DC]/35 dark:border-[#78A98C] dark:bg-[#233029]'
                    : 'border-[#E4E5DC] bg-[#F6F5EF]/50 hover:border-[#D4D8CE] dark:border-[#303C34] dark:bg-[#121915]/50'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? 'text-[#183D32] dark:text-[#78A98C]' : 'text-[#747D73] dark:text-[#A3AEA5]'
                  }`}
                />
                <span className="mt-2.5 text-[13px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                  {opt.label}
                </span>
                <span className="mt-0.5 text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Regional & Language */}
      <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
        <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
          {t('regionalTitle')}
        </h2>

        {/* 3-Language Selector */}
        <div className="mt-4 border-t border-[#E4E5DC] pt-4 dark:border-[#303C34]">
          <div className="mb-3">
            <p className="text-[13px] font-medium text-[#202720] dark:text-[#F0F2ED]">
              {t('languageTitle')}
            </p>
            <p className="text-xs text-[#747D73] dark:text-[#A3AEA5]">
              {t('languageDesc')}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {LANGUAGE_OPTIONS.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  className={`flex items-center justify-between rounded-[10px] border px-4 py-3 text-left transition-colors ${
                    active
                      ? 'border-[#3F745B] bg-[#DDE8DC]/35 dark:border-[#78A98C] dark:bg-[#233029]'
                      : 'border-[#E4E5DC] bg-[#F6F5EF]/50 hover:border-[#D4D8CE] dark:border-[#303C34] dark:bg-[#121915]/50'
                  }`}
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
                      {item.nativeLabel}
                    </p>
                    <p className="text-[11px] text-[#747D73] dark:text-[#A3AEA5]">
                      {item.label}
                    </p>
                  </div>
                  <Globe
                    className={`h-4 w-4 ${
                      active ? 'text-[#183D32] dark:text-[#78A98C]' : 'text-[#9A9F97]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Zone */}
        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[#E2E6EE] pt-4 dark:border-[#243247] sm:flex-row sm:items-center">
          <div>
            <p className="text-[13px] font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              {t('timezoneTitle')}
            </p>
            <p className="text-xs text-[#7B8494] dark:text-[#94A3B8]">
              {t('timezoneDesc')}
            </p>
          </div>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="rounded-[8px] border border-[#E2E6EE] bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#202B3C] outline-none dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]"
          >
            <option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</option>
            <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
            <option value="Asia/Seoul">Asia/Seoul (GMT+9)</option>
            <option value="UTC">UTC (GMT+0)</option>
            <option value="America/New_York">America/New_York (EST)</option>
          </select>
        </div>

        {/* Week Start Day & Time Format */}
        <div className="mt-5 grid gap-4 border-t border-[#E2E6EE] pt-4 dark:border-[#243247] sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              <Calendar className="h-3.5 w-3.5 text-[#4F83CC]" />
              <span>Ngày bắt đầu tuần</span>
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { val: 1, label: 'Thứ Hai' },
                  { val: 0, label: 'Chủ Nhật' },
                ] as { val: WeekStartDay; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setWeekStartsOn(opt.val)}
                  className={`rounded-[8px] border px-3 py-2 text-xs font-medium transition ${
                    weekStartsOn === opt.val
                      ? 'border-[#183153] bg-[#183153] text-white dark:border-[#4F83CC] dark:bg-[#4F83CC]'
                      : 'border-[#E2E6EE] bg-[#F7F8FA] text-[#202B3C] dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#202B3C] dark:text-[#EEF2F7]">
              <Clock className="h-3.5 w-3.5 text-[#4F83CC]" />
              <span>Định dạng giờ</span>
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { val: '24h', label: '24 giờ (14:30)' },
                  { val: '12h', label: '12 giờ (2:30 PM)' },
                ] as { val: TimeFormat; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setTimeFormat(opt.val)}
                  className={`rounded-[8px] border px-3 py-2 text-xs font-medium transition ${
                    timeFormat === opt.val
                      ? 'border-[#183153] bg-[#183153] text-white dark:border-[#4F83CC] dark:bg-[#4F83CC]'
                      : 'border-[#E2E6EE] bg-[#F7F8FA] text-[#202B3C] dark:border-[#243247] dark:bg-[#0D1521] dark:text-[#EEF2F7]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Shared Links */}
      <section className="rounded-[12px] border border-[#E2E6EE] bg-white p-6 dark:border-[#243247] dark:bg-[#162030]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-[#202B3C] dark:text-[#EEF2F7]">
              Quyền riêng tư & Chia sẻ
            </h2>
            <p className="mt-0.5 text-xs text-[#7B8494] dark:text-[#94A3B8]">
              Quản lý các liên kết công khai, thiết lập ngày hết hạn hoặc thu hồi quyền truy cập bất kỳ lúc nào.
            </p>
          </div>
          <Link to="/shared">
            <SecondaryButton type="button">
              <Link2 className="h-3.5 w-3.5" />
              <span>Quản lý liên kết chia sẻ</span>
            </SecondaryButton>
          </Link>
        </div>
      </section>

      {/* Account */}
      <section className="rounded-[12px] border border-[#E4E5DC] bg-white p-6 dark:border-[#303C34] dark:bg-[#1B2520]">
        <h2 className="font-display text-[17px] font-semibold text-[#202720] dark:text-[#F0F2ED]">
          {t('accountSecurityTitle')}
        </h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E5DC] pt-4 dark:border-[#303C34]">
          <p className="text-xs text-[#747D73] dark:text-[#A3AEA5]">
            {t('accountSecurityDesc')}
          </p>
          <div className="flex items-center gap-2">
            <Link to="/profile">
              <SecondaryButton type="button">{t('manageProfile')}</SecondaryButton>
            </Link>
            <SecondaryButton
              type="button"
              onClick={() => signOut()}
              className="text-[#B85D55] hover:border-[#B85D55]/40"
            >
              {t('signOut')}
            </SecondaryButton>
          </div>
        </div>
      </section>
    </div>
  );
}
