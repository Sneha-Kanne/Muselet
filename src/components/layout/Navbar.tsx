import React from 'react';
import { AppIcon } from '@/src/components/brand/AppIcon';
import { Button } from '@/src/components/ui/Button';

interface NavbarProps {
  onOpenAuth: () => void;
  primaryLabel?: string;
}

export function Navbar({
  onOpenAuth,
  primaryLabel = 'Begin Writing',
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-primary)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4 md:px-10">
        {/* Zone 1: Brand mark + wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          <AppIcon size={26} className="shrink-0" />
          <span>Muselet</span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
        >
          <a
            href="#journey"
            className="hover:text-[var(--text-primary)] underline-offset-4 decoration-[var(--accent-brand)] hover:underline transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            Journey
          </a>
          <a
            href="#studios"
            className="hover:text-[var(--text-primary)] underline-offset-4 decoration-[var(--accent-brand)] hover:underline transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            Studios
          </a>
          <a
            href="#gallery"
            className="hover:text-[var(--text-primary)] underline-offset-4 decoration-[var(--accent-brand)] hover:underline transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            Gallery
          </a>
          <a
            href="#reading"
            className="hover:text-[var(--text-primary)] underline-offset-4 decoration-[var(--accent-brand)] hover:underline transition-colors duration-200 whitespace-nowrap shrink-0"
          >
            Reading
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <Button variant="primary" size="sm" onClick={onOpenAuth}>
            {primaryLabel}
          </Button>
        </div>
      </div>
    </header>
  );
}
