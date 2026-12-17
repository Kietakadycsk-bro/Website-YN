import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function PrimaryButton({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-[9px] bg-[#183D32] px-4 py-2 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#244F40] active:bg-[#133027] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#78A98C] dark:text-[#121915] dark:hover:bg-[#8AB89D] ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2 text-[13px] font-medium text-[#202720] transition-colors duration-150 hover:border-[#D4D8CE] hover:bg-[#F0F1E9]/60 disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#303C34] dark:bg-[#1B2520] dark:text-[#F0F2ED] dark:hover:bg-[#233029] ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[13px] font-medium text-[#747D73] transition-colors duration-150 hover:bg-[#F0F1E9] hover:text-[#202720] disabled:opacity-50 dark:text-[#A3AEA5] dark:hover:bg-[#233029] dark:hover:text-[#F0F2ED] ${className}`}
    >
      {children}
    </button>
  );
}
