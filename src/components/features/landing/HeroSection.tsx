import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { EditorialImage } from '@/src/components/ui/EditorialImage';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';
import { LANDING_ASSETS } from '@/src/data/landingSpecimens';

interface HeroSectionProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
  primaryLabel?: string;
  secondaryAuthLink?: string;
}

export function HeroSection({
  isDark,
  onToggleTheme,
  onOpenAuth,
  primaryLabel = 'Open Your Desk',
  secondaryAuthLink,
}: HeroSectionProps) {
  return (
    <section
      id="top"
      className="border-b border-[var(--border)] bg-[var(--bg-primary)]"
    >
      <div className="mx-auto max-w-[1200px] px-6 py-14 md:px-10 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left editorial hierarchy */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between py-2"
          >
            <div className="space-y-6">
              <p className="text-xs tracking-wide text-[var(--text-muted)]">
                Muselet · An endless canvas of imagination
              </p>

              <h1 className="font-display text-[clamp(2.35rem,4.1vw,3.75rem)] leading-[1.08] tracking-[-0.02em] text-[var(--text-primary)] text-balance">
                Somewhere between a thought and a feeling, a story begins.
              </h1>

              <p className="font-literary text-base md:text-lg leading-relaxed text-[var(--text-secondary)] max-w-xl">
                A literary journal, carousel design studio, and interactive reading
                room built for poets, short-story writers, and bookstagrammers—across
                English and Indic scripts.
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <Button variant="primary" size="lg" onClick={onOpenAuth}>
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
                {secondaryAuthLink ? (
                  <Link
                    to={secondaryAuthLink}
                    className="inline-flex items-center px-2 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] underline underline-offset-4 decoration-[var(--accent-brand)]/50 hover:decoration-[var(--accent-primary)] transition-colors duration-200 whitespace-nowrap shrink-0"
                  >
                    Sign in
                  </Link>
                ) : null}
                <a
                  href="#studios"
                  className="inline-flex items-center px-2 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 decoration-[var(--border-strong)] hover:decoration-[var(--accent-brand)] transition-colors duration-200 whitespace-nowrap shrink-0"
                >
                  Explore the studios
                </a>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[var(--text-muted)]">
                Inspiration · Writing · 1080×1350 Carousels · Reading Pages
              </p>
              <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            </div>
          </motion.div>

          {/* Right matching-height editorial image */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex"
          >
            <div className="w-full flex flex-col border border-[var(--border)] bg-[var(--bg-secondary)]/85 p-3 rounded-xl shadow-sm">
              <EditorialImage
                src={LANDING_ASSETS.heroDesk}
                alt="An open linen notebook with a brass fountain pen and dried botanical stem in soft morning window light"
                className="flex-1 min-h-[300px] lg:min-h-[460px] rounded-lg overflow-hidden"
                imgClassName="lg:h-full object-cover"
              />
              <div className="pt-3 px-1 flex items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
                <span>Morning Desk · Folio 01</span>
                <span>Rose Parchment &amp; Velvet Noir</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
