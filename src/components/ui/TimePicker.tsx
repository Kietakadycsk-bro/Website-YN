import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { normalizeTimeHHMM } from '@/utils/timezone';

interface TimePickerProps {
  value: string; // "HH:mm"
  onChange: (next: string) => void;
  ariaLabel?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

export function TimePicker({ value, onChange, ariaLabel }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const normalized = normalizeTimeHHMM(value || '09:00');
  const [currentHour, currentMin] = normalized.split(':');

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const selectHour = (h: string) => {
    onChange(`${h}:${currentMin}`);
  };

  const selectMinute = (m: string) => {
    onChange(`${currentHour}:${m}`);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={ariaLabel}
        className="tabular-nums flex w-full items-center justify-between rounded-[9px] border border-[#E4E5DC] bg-white px-3 py-2.5 text-sm font-medium text-[#202720] outline-none transition-colors hover:border-[#D4D8CE] focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
      >
        <span>{normalized}</span>
        <Clock className="h-4 w-4 text-[#9A9F97]" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-48 overflow-hidden rounded-[12px] border border-[#E4E5DC] bg-white shadow-popover dark:border-[#303C34] dark:bg-[#1B2520]">
          <div className="grid grid-cols-2 border-b border-[#E4E5DC] bg-[#F0F1E9]/60 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[#747D73] dark:border-[#303C34] dark:bg-[#233029] dark:text-[#A3AEA5]">
            <span>Giờ</span>
            <span>Phút</span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#E4E5DC] dark:divide-[#303C34]">
            {/* Hours Column */}
            <div className="max-h-52 overflow-y-auto p-1">
              {HOURS.map((h) => {
                const active = h === currentHour;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => selectHour(h)}
                    className={`tabular-nums block w-full rounded-[6px] py-1.5 text-center text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]'
                        : 'text-[#202720] hover:bg-[#F0F1E9] dark:text-[#F0F2ED] dark:hover:bg-[#233029]'
                    }`}
                  >
                    {h}
                  </button>
                );
              })}
            </div>

            {/* Minutes Column */}
            <div className="max-h-52 overflow-y-auto p-1">
              {MINUTES.map((m) => {
                const active = m === currentMin;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectMinute(m)}
                    className={`tabular-nums block w-full rounded-[6px] py-1.5 text-center text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#183D32] text-white dark:bg-[#78A98C] dark:text-[#121915]'
                        : 'text-[#202720] hover:bg-[#F0F1E9] dark:text-[#F0F2ED] dark:hover:bg-[#233029]'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
