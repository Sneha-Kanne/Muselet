import React from 'react';
import { Link } from 'react-router-dom';
import { AppIcon } from '@/src/components/brand/AppIcon';
import { Button } from '@/src/components/ui/Button';

interface NavbarProps {
  onOpenAuth: () => void;
  primaryLabel?: string;
  showSignIn?: boolean;
}

export function Navbar({
  onOpenAuth,
  primaryLabel = 'Begin Writing',
  showSignIn = true,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-primary)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-6 py-3.5 md:px-10">
        {/* Zone 1: Brand mark + wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          <AppIcon size={24} className="shrink-0" />
          <span>Muselet</span>
        </a>

        {/* Zone 2: Nav links — hidden on small screens */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm text-[var(--text-secondary)]"
        >
          {[
            { href: '#journey', label: 'Journey' },
            { href: '#studios', label: 'Studios' },
            { href: '#gallery', label: 'Gallery' },
            { href: '#reading', label: 'Reading' },
          ].map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="hover:text-[var(--text-primary)] underline-offset-4 decoration-[var(--accent-brand)] hover:underline transition-colors duration-200 whitespace-nowrap shrink-0"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {showSignIn && (
            <Link
              to="/auth/signin"
              className="hidden sm:inline text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              Sign in
            </Link>
          )}
          <Button variant="primary" size="sm" onClick={onOpenAuth}>
            {primaryLabel}
          </Button>
        </div>
      </div>
    </header>
  );
}
