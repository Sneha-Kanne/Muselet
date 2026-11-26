import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/src/lib/utils/cn';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
  className?: string;
}

export function ThemeToggle({ isDark, onToggle, className }: ThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={
        isDark
          ? 'Switch to Rose Parchment light mode'
          : 'Switch to Velvet Noir dark mode'
      }
      className={cn(
        'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--bg-secondary)]/85 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-brand)]/45 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer',
        className
      )}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-[var(--accent-brand)]" strokeWidth={1.75} />
          <span>Rose Parchment</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <span>Velvet Noir</span>
        </>
      )}
    </button>
  );
}
