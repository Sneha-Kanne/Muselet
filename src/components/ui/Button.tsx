import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-primary)] text-[#FAF6F5] dark:text-[#120F10] hover:bg-[var(--accent-primary-hover)] border border-transparent shadow-sm shadow-[var(--accent-primary)]/20 active:shadow-none',
  secondary:
    'bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border)] hover:border-[var(--border-strong)] shadow-2xs active:shadow-none',
  outline:
    'bg-transparent text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/85 border border-[var(--border-strong)] hover:border-[var(--accent-primary)]/50',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/75 border border-transparent',
  destructive:
    'bg-transparent text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900/50 hover:border-red-400 dark:hover:border-red-700',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-7 py-3.5 text-sm',
  icon: 'min-h-[36px] min-w-[36px] p-2 text-xs',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium tracking-tight rounded-lg transition-all duration-150 ease-out active:scale-95 disabled:active:scale-100 whitespace-nowrap shrink-0 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
}
