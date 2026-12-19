import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => removeToast(id), 3800);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-20 right-4 z-[100] flex max-w-sm flex-col gap-2 md:bottom-5">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] shadow-popover ${
                toast.type === 'success'
                  ? 'border-[#A8DCC8] bg-white text-[#202B3C] dark:border-[#2E7D60] dark:bg-[#172130] dark:text-[#F1F5F9]'
                  : toast.type === 'error'
                    ? 'border-[#E77979]/50 bg-white text-[#202B3C] dark:border-[#E77979]/60 dark:bg-[#172130] dark:text-[#F1F5F9]'
                    : 'border-[#E5E8EF] bg-white text-[#202B3C] dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#F1F5F9]'
              }`}
            >
              {toast.type === 'success' && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D60] dark:text-[#A8DCC8]" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E77979]" />
              )}
              {toast.type === 'info' && (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F83CC]" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="rounded p-0.5 text-[#7B8494] hover:text-[#202B3C] dark:hover:text-[#F1F5F9]"
                aria-label="Đóng thông báo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
