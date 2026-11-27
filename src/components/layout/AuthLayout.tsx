import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppIcon } from '@/src/components/brand/AppIcon';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';

interface AuthLayoutProps {
  isDark: boolean;
  onToggleTheme: () => void;
  children: React.ReactNode;
  footerNote?: React.ReactNode;
}

export function AuthLayout({
  isDark,
  onToggleTheme,
  children,
  footerNote,
}: AuthLayoutProps) {
  return (
    <div className="paper-grain min-h-screen flex flex-col justify-between bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-6 sm:px-6 sm:py-8 md:px-10">
      <header className="mx-auto w-full max-w-[1200px] flex items-center justify-between gap-4 sm:gap-6">
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Muselet</span>
        </Link>
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </header>

      <main className="mx-auto w-full max-w-[440px] py-6 sm:py-10">
        <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/55 rounded-xl p-6 sm:p-8 md:p-10 space-y-8 shadow-sm">
          <div className="text-center space-y-2 pb-6 border-b border-[var(--border)]">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--accent-brand)]/10 border border-[var(--accent-brand)]/20 mx-auto mb-3">
              <AppIcon size={28} className="mx-auto" />
            </div>
            <h1 className="font-display text-2xl tracking-tight text-[var(--text-primary)]">
              Muselet
            </h1>
            <p className="font-editorial italic text-base text-[var(--text-secondary)]">
              An endless canvas of imagination.
            </p>
          </div>

          {children}
        </div>

        {footerNote ? (
          <div className="mt-6 text-center text-xs text-[var(--text-muted)]">
            {footerNote}
          </div>
        ) : null}
      </main>

      <footer className="mx-auto w-full max-w-[1200px] text-center text-xs text-[var(--text-muted)]">
        Muselet · Rose Parchment &amp; Velvet Noir · Literary Writing Studio
      </footer>
    </div>
  );
}
