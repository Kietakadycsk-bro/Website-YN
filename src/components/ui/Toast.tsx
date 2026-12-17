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
      <div className="fixed bottom-16 right-4 z-[100] flex max-w-sm flex-col gap-2 md:bottom-5">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16 }}
              className={`flex items-start gap-2.5 rounded-[10px] border px-4 py-3 text-[13px] shadow-popover ${
                toast.type === 'success'
                  ? 'border-[#477A5C]/30 bg-white text-[#202720] dark:border-[#78A98C]/40 dark:bg-[#233029] dark:text-[#F0F2ED]'
                  : toast.type === 'error'
                    ? 'border-[#B85D55]/35 bg-white text-[#202720] dark:border-[#B85D55]/50 dark:bg-[#233029] dark:text-[#F0F2ED]'
                    : 'border-[#E4E5DC] bg-white text-[#202720] dark:border-[#303C34] dark:bg-[#233029] dark:text-[#F0F2ED]'
              }`}
            >
              {toast.type === 'success' && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#477A5C] dark:text-[#78A98C]" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B85D55]" />
              )}
              {toast.type === 'info' && (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#597A91]" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="rounded p-0.5 text-[#9A9F97] hover:text-[#202720] dark:hover:text-[#F0F2ED]"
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
