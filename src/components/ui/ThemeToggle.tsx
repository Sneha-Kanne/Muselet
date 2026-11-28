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
          ? 'Switch to Oxblood & Parchment light mode'
          : 'Switch to Oxblood Noir dark mode'
      }
      className={cn(
        'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--bg-secondary)]/85 text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent-border)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer',
        className
      )}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.75} />
          <span>Parchment</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.75} />
          <span>Noir</span>
        </>
      )}
    </button>
  );
}
