import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#202B3C]/40 backdrop-blur-[1px] dark:bg-black/65"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className={`relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#E5E8EF] bg-white shadow-popover dark:border-[#2B3748] dark:bg-[#172130] sm:rounded-2xl ${maxWidthClass}`}
          >
            <div className="flex items-start justify-between border-b border-[#E5E8EF] px-6 py-4 dark:border-[#2B3748]">
              <div>
                <h2 className="font-display text-[17px] font-semibold tracking-tight text-[#202B3C] dark:text-[#F1F5F9]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#7B8494] dark:text-[#94A3B8]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#7B8494] transition-colors hover:bg-[#F7F8FA] hover:text-[#202B3C] dark:text-[#94A3B8] dark:hover:bg-[#1F2C3F] dark:hover:text-[#F1F5F9]"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
