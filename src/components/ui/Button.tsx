import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function PrimaryButton({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#183153] px-4 py-2 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#122641] active:bg-[#0E1E33] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#4F83CC] dark:text-white dark:hover:bg-[#3E72BA] ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5E8EF] bg-white px-3.5 py-2 text-[13px] font-medium text-[#202B3C] transition-colors duration-150 hover:border-[#D1D6E0] hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#2B3748] dark:bg-[#172130] dark:text-[#F1F5F9] dark:hover:bg-[#1F2C3F] ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#7B8494] transition-colors duration-150 hover:bg-[#F7F8FA] hover:text-[#202B3C] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-[#1F2C3F] dark:hover:text-[#F1F5F9] ${className}`}
    >
      {children}
    </button>
  );
}
