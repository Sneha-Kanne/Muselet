import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Highlighter } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { EditorialImage } from '@/src/components/ui/EditorialImage';
import {
  CAROUSEL_TEMPLATES,
  LANDING_ASSETS,
  READING_PAGE_STANZAS,
} from '@/src/data/landingSpecimens';
import { cn } from '@/src/lib/utils/cn';

interface GalleryReadingSectionProps {
  onOpenAuth: () => void;
  onNotify: (message: string) => void;
}

type GalleryFilter = 'all' | 'minimalist' | 'dark-academia' | 'vintage' | 'editorial' | 'romantic' | 'monochrome';

export function GalleryReadingSection({
  onOpenAuth,
  onNotify,
}: GalleryReadingSectionProps) {
  // 07. Template Gallery state
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [likedIds, setLikedIds] = useState<string[]>(['minimalist-poetry']);

  const filteredTemplates = useMemo(() => {
    if (filter === 'all') return CAROUSEL_TEMPLATES;
    return CAROUSEL_TEMPLATES.filter((t) => t.category === filter);
  }, [filter]);

  const toggleLike = (id: string, name: string) => {
    setLikedIds((prev) => {
      const exists = prev.includes(id);
      onNotify(exists ? `Removed ${name} from favorites` : `Saved ${name} to favorites`);
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  // 08. Interactive Reading Page state
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const selectedQuote = READING_PAGE_STANZAS[highlightedIndex];

  return (
    <div className="bg-[var(--bg-primary)]">
      {/* 07. TEMPLATE GALLERY PREVIEW */}
      <section id="gallery" className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--border)]">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-wide text-[var(--text-muted)]">
                05. Template Gallery
              </p>
              <h2 className="font-display text-3xl md:text-4xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                Personal styles and community-crafted literary layouts.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'minimalist', label: 'Minimalist' },
                  { id: 'dark-academia', label: 'Dark Academia' },
                  { id: 'vintage', label: 'Vintage' },
                  { id: 'editorial', label: 'Editorial' },
                  { id: 'romantic', label: 'Romantic' },
                  { id: 'monochrome', label: 'Monochrome' },
                ] as Array<{ id: GalleryFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0',
                    filter === tab.id
                      ? 'bg-[var(--accent-primary)] text-[#FAF6F5] dark:text-[#120F10] shadow-xs'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-10">
            {filteredTemplates.map((tpl) => {
              const isLiked = likedIds.includes(tpl.id);
              return (
                <article
                  key={tpl.id}
                  className="border border-[var(--border)] bg-[var(--bg-secondary)]/50 hover:border-[var(--accent-brand)]/45 rounded-xl flex flex-col justify-between transition-colors shadow-2xs"
                >
                  <div className="p-5">
                    <div
                      className="aspect-[4/3] w-full p-6 rounded-lg border flex flex-col justify-between relative overflow-hidden"
                      style={{
                        backgroundColor: tpl.background,
                        color: tpl.textColor,
                        borderColor: tpl.borderColor,
                      }}
                    >
                      {tpl.usesImageBackdrop ? (
                        <img
                          src={tpl.usesImageBackdrop}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                        />
                      ) : null}
                      <span
                        className="relative z-10 text-[11px]"
                        style={{ color: tpl.mutedColor }}
                      >
                        {tpl.creatorHandle}
                      </span>
                      <p
                        className="relative z-10 text-xl leading-snug"
                        style={{ fontFamily: tpl.fontDisplay }}
                      >
                        {tpl.name}
                      </p>
                      <p
                        className="relative z-10 text-xs italic line-clamp-2"
                        style={{ fontFamily: tpl.fontBody, color: tpl.mutedColor }}
                      >
                        “Words held gently inside wide margins.”
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg text-[var(--text-primary)]">
                          {tpl.name}
                        </h3>
                        <span className="text-xs text-[var(--text-muted)]">
                          {tpl.creatorHandle}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleLike(tpl.id, tpl.name)}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isLiked ? (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-terracotta)]" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        <span>{isLiked ? 'Saved' : 'Save Template'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="text-xs font-medium text-[var(--text-primary)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Use in Studio →
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 08. INTERACTIVE READING PAGES PREVIEW */}
      <section
        id="reading"
        className="border-b border-[var(--border)] bg-[var(--bg-secondary)]/45"
      >
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Reading Page Specimen */}
            <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--bg-primary)] rounded-sm">
              {/* Reading progress bar */}
              <div className="h-1 w-full bg-[var(--bg-tertiary)]">
                <div
                  className="h-full bg-[var(--accent-terracotta)] transition-all duration-300"
                  style={{ width: `${((highlightedIndex + 1) / READING_PAGE_STANZAS.length) * 100}%` }}
                />
              </div>

              <div className="p-8 md:p-12 space-y-8">
                <div className="space-y-2 border-b border-[var(--border)] pb-6">
                  <p className="text-xs text-[var(--text-muted)]">
                    /read/@ananya/inventory-of-small-mercies · Public Reading Room
                  </p>
                  <h3 className="font-display text-2xl md:text-3xl text-[var(--text-primary)]">
                    Inventory of Small Mercies
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    By Ananya Rao · Poem · 2 min read
                  </p>
                </div>

                <div className="space-y-4">
                  <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <Highlighter className="w-3.5 h-3.5" />
                    <span>Click any line below to highlight &amp; generate a quote card</span>
                  </p>
                  <div className="space-y-3">
                    {READING_PAGE_STANZAS.map((line, idx) => {
                      const isSelected = idx === highlightedIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setHighlightedIndex(idx)}
                          className={cn(
                            'w-full text-left font-literary text-base md:text-[17px] leading-[1.85] px-3 py-2 rounded-sm transition-colors duration-200 cursor-pointer',
                            isSelected
                              ? 'bg-[var(--accent-rose)]/25 text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]'
                          )}
                        >
                          {line}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Generated Quote Card */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs tracking-wide text-[var(--text-muted)]">
                  06. Interactive Reading Pages
                </p>
                <h2 className="font-display text-3xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                  Every published work becomes a living room for readers.
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Readers highlight memorable lines and turn them into attributable
                  quote cards in a single tap—never losing your voice or name.
                </p>
              </div>

              <div className="border border-[var(--border)] bg-[var(--bg-primary)] p-7 rounded-sm space-y-6 shadow-sm">
                <p className="text-[11px] text-[var(--text-muted)]">
                  Auto-generated Quote Card Preview
                </p>
                <blockquote className="font-editorial italic text-xl md:text-2xl leading-relaxed text-[var(--text-primary)]">
                  “{selectedQuote}”
                </blockquote>
                <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>Ananya Rao · Inventory of Small Mercies</span>
                  <span className="font-display text-[var(--text-primary)]">Muselet</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 09. WRITER PORTFOLIOS PREVIEW */}
      <section className="border-b border-[var(--border)] bg-[var(--bg-primary)]">
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-3 rounded-sm">
                <EditorialImage
                  src={LANDING_ASSETS.writerPortrait}
                  alt="Editorial portrait of a poet at a wooden desk beside bookshelves holding a stoneware mug"
                  className="aspect-square"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <p className="text-xs tracking-wide text-[var(--text-muted)]">
                  07. Writer Portfolios &amp; Anthologies
                </p>
                <h2 className="font-display text-3xl md:text-4xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                  A permanent literary home at your own handle.
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-xl">
                  Gather published poems, short stories, and collaborative
                  community collections under your own portfolio page—with honest,
                  real-time reader engagement insights.
                </p>
              </div>

              <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/45 rounded-sm divide-y divide-[var(--border)]">
                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-xl text-[var(--text-primary)]">
                      Ananya Rao
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      /@ananya · Hyderabad &amp; Lisbon
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={onOpenAuth}>
                    Claim Your Handle
                  </Button>
                </div>

                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-xs text-[var(--text-muted)]">
                      Featured Anthology
                    </p>
                    <p className="font-display text-base text-[var(--text-primary)]">
                      Monsoon Letters &amp; Late Trams
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Public Collection · Poems &amp; Field Notes
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-[var(--text-muted)]">
                      Selected Work
                    </p>
                    <p className="font-display text-base text-[var(--text-primary)]">
                      Inventory of Small Mercies
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      English &amp; Telugu · Reading Page Live
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
