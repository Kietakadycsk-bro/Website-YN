import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type WeekStartDay = 1 | 0; // 1 = Monday, 0 = Sunday
export type TimeFormat = '24h' | '12h';

interface PreferencesContextValue {
  weekStartsOn: WeekStartDay;
  setWeekStartsOn: (day: WeekStartDay) => void;
  timeFormat: TimeFormat;
  setTimeFormat: (fmt: TimeFormat) => void;
  timezone: string;
  setTimezone: (tz: string) => void;
  formatTimeDisplay: (timeStr: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

const STORAGE_KEY = 'chronolux-prefs';

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartDay>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.weekStartsOn === 0 ? 0 : 1;
    } catch {
      return 1;
    }
  });

  const [timeFormat, setTimeFormat] = useState<TimeFormat>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.timeFormat === '12h' ? '12h' : '24h';
    } catch {
      return '24h';
    }
  });

  const [timezone, setTimezone] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.timezone || 'Asia/Ho_Chi_Minh';
    } catch {
      return 'Asia/Ho_Chi_Minh';
    }
  });

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ weekStartsOn, timeFormat, timezone })
    );
  }, [weekStartsOn, timeFormat, timezone]);

  const formatTimeDisplay = (timeStr: string): string => {
    const [hStr = '00', mStr = '00'] = timeStr.split(':');
    const h = Number(hStr) || 0;
    const m = mStr.padStart(2, '0');
    if (timeFormat === '24h') {
      return `${String(h).padStart(2, '0')}:${m}`;
    }
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m} ${suffix}`;
  };

  return (
    <PreferencesContext.Provider
      value={{
        weekStartsOn,
        setWeekStartsOn,
        timeFormat,
        setTimeFormat,
        timezone,
        setTimezone,
        formatTimeDisplay,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
