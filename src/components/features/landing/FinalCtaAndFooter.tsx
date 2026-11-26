import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppIcon } from '@/src/components/brand/AppIcon';
import { Button } from '@/src/components/ui/Button';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';

interface FinalCtaAndFooterProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  ctaLabel?: string;
}

export function FinalCtaAndFooter({
  isDark,
  onToggleTheme,
  onOpenAuth,
  ctaLabel = 'Start Your Creative Desk',
}: FinalCtaAndFooterProps) {
  return (
    <>
      {/* 10. FINAL CTA */}
      <section className="border-b border-[var(--border)] bg-[var(--bg-secondary)]/65">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:px-10 md:py-28">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs tracking-wide text-[var(--text-muted)]">
              Muselet · Early Studio Edition
            </p>
            <h2 className="font-display text-4xl md:text-5xl leading-[1.1] tracking-tight text-[var(--text-primary)] text-balance">
              Your words deserve a room of their own.
            </h2>
            <p className="font-literary text-base md:text-lg leading-relaxed text-[var(--text-secondary)]">
              Bring a half-finished stanza, a notebook full of fragments, or an idea
              waiting for its cover slide. Muselet holds the whole craft together.
            </p>
            <div className="pt-2">
              <Button variant="primary" size="lg" onClick={onOpenAuth}>
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 11. QUIET EDITORIAL FOOTER */}
      <footer className="bg-[var(--bg-primary)]">
        <div className="mx-auto max-w-[1200px] px-6 py-12 md:px-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[var(--border)]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2">
                <AppIcon size={24} className="shrink-0" />
                <p className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  Muselet
                </p>
              </div>
              <p className="font-editorial italic text-base text-[var(--text-secondary)]">
                An endless canvas of imagination.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--text-secondary)]">
              <a href="#journey" className="hover:text-[var(--accent-primary)] transition-colors">
                Journey
              </a>
              <a href="#studios" className="hover:text-[var(--accent-primary)] transition-colors">
                Studios
              </a>
              <a href="#gallery" className="hover:text-[var(--accent-primary)] transition-colors">
                Gallery
              </a>
              <a href="#reading" className="hover:text-[var(--accent-primary)] transition-colors">
                Reading Pages
              </a>
              <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
            <p>© {new Date().getFullYear()} Muselet. Crafted for literary creators.</p>
            <p>Rose Parchment &amp; Velvet Noir · Fraunces · Lora · Plus Jakarta Sans · Indic Ready</p>
          </div>
        </div>
      </footer>
    </>
  );
}
