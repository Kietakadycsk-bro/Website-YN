import { Link } from 'react-router-dom';
import { Globe, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { LANGUAGE_OPTIONS } from '@/i18n/translations';
import { useAuth } from '@/contexts/AuthContext';
import { SecondaryButton } from '@/components/ui/Button';

export function SettingsPage() {
  const { preference, setThemePreference } = useTheme();
  const { lang, setLang, t } = useTranslation();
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
        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[#E4E5DC] pt-4 dark:border-[#303C34] sm:flex-row sm:items-center">
          <div>
            <p className="text-[13px] font-medium text-[#202720] dark:text-[#F0F2ED]">
              {t('timezoneTitle')}
            </p>
            <p className="text-xs text-[#747D73] dark:text-[#A3AEA5]">
              {t('timezoneDesc')}
            </p>
          </div>
          <span className="tabular-nums rounded-[8px] border border-[#E4E5DC] bg-[#F6F5EF] px-3 py-1.5 text-xs font-medium text-[#202720] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]">
            Asia/Ho_Chi_Minh (GMT+7)
          </span>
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
