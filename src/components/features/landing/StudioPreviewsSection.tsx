import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  LayoutGrid,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from '@/src/components/ui/Button';
import { EditorialImage } from '@/src/components/ui/EditorialImage';
import {
  CAPTION_VARIANTS,
  CAROUSEL_TEMPLATES,
  INSPIRATION_SEEDS,
  SAMPLE_CAROUSEL_SLIDES,
  WRITING_LANGUAGE_SAMPLES,
} from '@/src/data/landingSpecimens';
import { ambientEngine, AmbientPresetId } from '@/src/lib/audio/ambientEngine';
import { cn } from '@/src/lib/utils/cn';
import { CarouselStylePresetId, ContentType } from '@/src/types/muselet';

interface StudioPreviewsSectionProps {
  onNotify: (message: string) => void;
}

type LanguageKey = keyof typeof WRITING_LANGUAGE_SAMPLES;

export function StudioPreviewsSection({ onNotify }: StudioPreviewsSectionProps) {
  // 03. Inspiration Studio state
  const [seedIndex, setSeedIndex] = useState(0);
  const currentSeed = INSPIRATION_SEEDS[seedIndex];

  // 04. Writing Studio state
  const [contentType, setContentType] = useState<ContentType>('poem');
  const [languageKey, setLanguageKey] = useState<LanguageKey>('english');
  const [draftTitle, setDraftTitle] = useState(WRITING_LANGUAGE_SAMPLES.english.title);
  const [draftBody, setDraftBody] = useState(WRITING_LANGUAGE_SAMPLES.english.body);

  const handleLanguageSwitch = (key: LanguageKey) => {
    setLanguageKey(key);
    setDraftTitle(WRITING_LANGUAGE_SAMPLES[key].title);
    setDraftBody(WRITING_LANGUAGE_SAMPLES[key].body);
  };

  const writingStats = useMemo(() => {
    const trimmed = draftBody.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = draftBody.length;
    const readingMins = Math.max(1, Math.ceil(words / 180));
    return { words, chars, readingMins };
  }, [draftBody]);

  // 05. Carousel Design Studio state
  const [presetId, setPresetId] = useState<CarouselStylePresetId>('minimalist-poetry');
  const [slideIndex, setSlideIndex] = useState(0);
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [showGridView, setShowGridView] = useState(false);
  const [useEditorText, setUseEditorText] = useState(false);

  const activePreset = useMemo(
    () => CAROUSEL_TEMPLATES.find((t) => t.id === presetId) ?? CAROUSEL_TEMPLATES[0],
    [presetId]
  );

  const slides = useMemo(() => {
    if (!useEditorText) return SAMPLE_CAROUSEL_SLIDES;
    const stanzas = draftBody
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    return [
      {
        id: 'live-cover',
        role: 'cover' as const,
        heading: draftTitle || 'Untitled',
        body: `${contentType.charAt(0).toUpperCase() + contentType.slice(1)} · Drafted in Muselet`,
        alignment: 'left' as const,
        layoutVariant: 'editorial-offset' as const,
      },
      ...(stanzas.length > 0
        ? stanzas.slice(0, 2).map((stanza, idx) => ({
            id: `live-stanza-${idx}`,
            role: 'content' as const,
            heading: idx === 0 ? 'I.' : 'II.',
            body: stanza,
            alignment: idx === 1 ? ('center' as const) : ('left' as const),
            layoutVariant: idx === 1 ? ('centered-verse' as const) : ('classic' as const),
          }))
        : [
            {
              id: 'live-empty',
              role: 'content' as const,
              heading: 'I.',
              body: 'Begin typing in the Writing Studio above to see your lines rendered here.',
              alignment: 'left' as const,
              layoutVariant: 'classic' as const,
            },
          ]),
      {
        id: 'live-sig',
        role: 'signature' as const,
        heading: 'Muselet Studio',
        body: '1080 × 1350 · Safe-zone calibrated',
        alignment: 'center' as const,
        layoutVariant: 'centered-verse' as const,
      },
    ];
  }, [useEditorText, draftBody, draftTitle, contentType]);

  const currentSlide = slides[Math.min(slideIndex, slides.length - 1)];

  // 06. Mood & Music Studio state
  const [playingPreset, setPlayingPreset] = useState<AmbientPresetId | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      ambientEngine.stop();
    };
  }, []);

  const toggleAmbient = (preset: AmbientPresetId) => {
    if (playingPreset === preset) {
      ambientEngine.stop();
      setPlayingPreset(null);
    } else {
      ambientEngine.start(preset);
      setPlayingPreset(preset);
    }
  };

  const handleCopyCaption = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify('Caption copied to clipboard');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('Copy unavailable in this browser context');
    }
  };

  return (
    <div id="studios" className="bg-[var(--bg-primary)]">
      {/* 03. INSPIRATION STUDIO PREVIEW */}
      <motion.section
        className="border-b border-[var(--border)]"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-wide text-[var(--text-muted)]">
                01. Inspiration Studio
              </p>
              <h2 className="font-display text-3xl md:text-4xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                Turn a rainy window or half-heard phrase into structured creative fuel.
              </h2>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSeedIndex((prev) => (prev + 1) % INSPIRATION_SEEDS.length)}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Surprise Me</span>
            </Button>
          </div>

          {/* Seed selector tabs */}
          <div className="flex flex-wrap items-center gap-2 pb-8 border-b border-[var(--border)]">
            {INSPIRATION_SEEDS.map((seed, idx) => (
              <button
                key={seed.id}
                type="button"
                onClick={() => setSeedIndex(idx)}
                className={cn(
                  'px-3.5 py-2 text-xs font-medium rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer border',
                  idx === seedIndex
                    ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] border-transparent'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                )}
              >
                {seed.inputCategory}: {seed.inputLabel}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between border border-[var(--border)] bg-[var(--bg-secondary)] p-3 rounded-sm">
              <EditorialImage
                src={currentSeed.imageUrl}
                alt={currentSeed.imageAlt}
                className="flex-1 min-h-[260px]"
                imgClassName="lg:h-full object-cover"
              />
              <div className="pt-4 px-1">
                <p className="text-xs text-[var(--text-muted)] mb-2.5">
                  Sensory Color Palette
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {currentSeed.palette.map((swatch) => (
                    <div key={swatch.hex} className="space-y-1.5">
                      <div
                        className="h-8 w-full rounded-sm border border-[var(--border)]"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <p className="text-[11px] text-[var(--text-secondary)] truncate">
                        {swatch.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
              <div className="py-5 space-y-2">
                <p className="text-xs text-[var(--text-muted)]">Writing Prompt</p>
                <p className="font-literary text-lg leading-relaxed text-[var(--text-primary)]">
                  {currentSeed.prompt}
                </p>
              </div>
              <div className="py-5 space-y-2">
                <p className="text-xs text-[var(--text-muted)]">Character Study</p>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {currentSeed.characterIdea}
                </p>
              </div>
              <div className="py-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--text-muted)]">Cinema Tone</p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentSeed.moodNotes.filmMood}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--text-muted)]">Literary Feel</p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentSeed.moodNotes.bookMood}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--text-muted)]">Sound Mood</p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {currentSeed.moodNotes.songMood}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 04. WRITING STUDIO PREVIEW */}
      <motion.section
        className="border-b border-[var(--border)] bg-[var(--bg-secondary)]/45"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-5">
              <p className="text-xs tracking-wide text-[var(--text-muted)]">
                02. Writing Studio
              </p>
              <h2 className="font-display text-3xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                Quiet margins, faithful line breaks, and native Indic script support.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Switch scripts below or type directly into the manuscript sheet.
                Unicode ligatures and stanza breaks are preserved cleanly across the
                editor, carousel canvas, and public reading room.
              </p>

              <div className="space-y-2 pt-2">
                <p className="text-xs text-[var(--text-muted)]">
                  Test Multilingual Rendering
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(WRITING_LANGUAGE_SAMPLES) as LanguageKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleLanguageSwitch(key)}
                      className={cn(
                        'px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0',
                        languageKey === key
                          ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] border-transparent'
                          : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      {WRITING_LANGUAGE_SAMPLES[key].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="border border-[var(--border)] bg-[var(--bg-primary)] rounded-sm shadow-sm">
                {/* Editor toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 border-b border-[var(--border)] bg-[var(--bg-secondary)]/60">
                  <div className="flex items-center gap-1 p-0.5 rounded-md bg-[var(--bg-tertiary)]/70">
                    {(['poem', 'story', 'quote'] as ContentType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setContentType(type)}
                        className={cn(
                          'px-3 py-1 text-xs font-medium rounded-sm capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0',
                          contentType === type
                            ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-[var(--text-muted)] tabular-nums">
                    <span>{WRITING_LANGUAGE_SAMPLES[languageKey].scriptName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{writingStats.words} words</span>
                    <span aria-hidden="true">·</span>
                    <span>{writingStats.readingMins} min read</span>
                  </div>
                </div>

                {/* Live editable sheet */}
                <div className="p-6 md:p-10 space-y-5">
                  <input
                    type="text"
                    aria-label="Draft title"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full bg-transparent font-display text-2xl md:text-3xl text-[var(--text-primary)] border-0 focus:outline-none placeholder:text-[var(--text-muted)]"
                    placeholder="Untitled piece"
                  />
                  <textarea
                    aria-label="Draft manuscript content"
                    rows={7}
                    value={draftBody}
                    onChange={(e) => setDraftBody(e.target.value)}
                    className="w-full resize-none bg-transparent font-literary text-base md:text-[17px] leading-[1.85] text-[var(--text-primary)] border-0 focus:outline-none placeholder:text-[var(--text-muted)]"
                    placeholder="Begin writing..."
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
                  <span>{writingStats.chars} characters · Unicode preserved</span>
                  <button
                    type="button"
                    onClick={() => {
                      setUseEditorText(true);
                      setSlideIndex(0);
                      onNotify('Draft sent to the Carousel Studio preview below');
                    }}
                    className="font-medium text-[var(--accent-terracotta)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Send this draft to Carousel Preview →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 05. CAROUSEL DESIGN STUDIO PREVIEW (CORE FEATURE) */}
      <motion.section
        className="border-b border-[var(--border)] bg-[var(--bg-primary)]"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[var(--border)]">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-wide text-[var(--text-muted)]">
                03. Carousel Design Studio
              </p>
              <h2 className="font-display text-3xl md:text-4xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                Every stanza typeset for 1080×1350 spreads—with safe-zone precision.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSafeZones((prev) => !prev)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0',
                  showSafeZones
                    ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--text-muted)]'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)]'
                )}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showSafeZones ? 'Hide 10% Safe Zone' : 'Show 10% Safe Zone'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGridView((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[var(--border)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{showGridView ? 'Single Slide' : 'Grid Overview'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 items-start">
            {/* Left controls: Presets + Slide list */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-3">
                <p className="text-xs text-[var(--text-muted)]">Style Presets</p>
                <div className="grid grid-cols-2 gap-2">
                  {CAROUSEL_TEMPLATES.slice(0, 6).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPresetId(preset.id)}
                      className={cn(
                        'text-left p-3 rounded-sm border transition-all duration-150 cursor-pointer',
                        presetId === preset.id
                          ? 'border-[var(--text-primary)] bg-[var(--bg-secondary)]'
                          : 'border-[var(--border)] bg-transparent hover:bg-[var(--bg-secondary)]/50'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {preset.name}
                        </span>
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-xs border border-[var(--border)] shrink-0"
                          style={{ backgroundColor: preset.background }}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {preset.creatorHandle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[var(--border)]">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>Slide Sequence</span>
                  <span className="tabular-nums">1080 × 1350 px</span>
                </div>
                <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-sm">
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => {
                        setSlideIndex(idx);
                        setShowGridView(false);
                      }}
                      className={cn(
                        'w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer',
                        idx === slideIndex && !showGridView
                          ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)]'
                          : 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          0{idx + 1}. {slide.heading || 'Stanza'}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {slide.body.replace(/\n/g, ' ')}
                        </p>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] capitalize shrink-0">
                        {slide.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 4:5 Instagram Canvas Preview */}
            <div className="lg:col-span-7 flex flex-col items-center">
              {!showGridView ? (
                <div className="w-full max-w-[400px] space-y-4">
                  <div
                    className={cn(
                      'relative aspect-[4/5] w-full overflow-hidden rounded-sm shadow-sm border transition-colors duration-200',
                      activePreset.usesPaperTexture && 'surface-paper'
                    )}
                    style={{
                      backgroundColor: activePreset.background,
                      color: activePreset.textColor,
                      borderColor: activePreset.borderColor,
                    }}
                  >
                    {activePreset.usesImageBackdrop ? (
                      <img
                        src={activePreset.usesImageBackdrop}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                      />
                    ) : null}

                    {/* 10% Safe-zone guides */}
                    {showSafeZones ? (
                      <div
                        aria-hidden="true"
                        className="absolute inset-[10%] border border-dashed pointer-events-none z-10"
                        style={{ borderColor: activePreset.accentColor, opacity: 0.55 }}
                      />
                    ) : null}

                    {/* Slide content inside safe zone */}
                    <div
                      className={cn(
                        'relative z-20 h-full w-full p-[12%] flex flex-col justify-between',
                        currentSlide.alignment === 'center' ? 'text-center items-center' : 'text-left items-start'
                      )}
                    >
                      <div
                        className="w-full flex items-center justify-between text-[11px] tracking-wide"
                        style={{ color: activePreset.mutedColor }}
                      >
                        <span>Muselet</span>
                        <span className="tabular-nums">
                          {slideIndex + 1} / {slides.length}
                        </span>
                      </div>

                      <div className="my-auto space-y-4 max-w-full">
                        {currentSlide.heading ? (
                          <h3
                            className={cn(
                              'leading-tight text-balance',
                              currentSlide.role === 'cover' ? 'text-2xl md:text-3xl' : 'text-lg italic'
                            )}
                            style={{
                              fontFamily: activePreset.fontDisplay,
                              color:
                                currentSlide.role === 'content'
                                  ? activePreset.accentColor
                                  : activePreset.textColor,
                            }}
                          >
                            {currentSlide.heading}
                          </h3>
                        ) : null}

                        <p
                          className="whitespace-pre-line text-sm md:text-[15px] leading-[1.8]"
                          style={{ fontFamily: activePreset.fontBody }}
                        >
                          {currentSlide.body}
                        </p>
                      </div>

                      <div
                        className="w-full pt-3 border-t flex items-center justify-between text-[11px]"
                        style={{
                          borderColor: activePreset.borderColor,
                          color: activePreset.mutedColor,
                        }}
                      >
                        <span>{activePreset.name}</span>
                        <span>@ananya</span>
                      </div>
                    </div>
                  </div>

                  {/* Slide stepper */}
                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={slideIndex === 0}
                      onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </Button>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      Slide {slideIndex + 1} of {slides.length}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={slideIndex >= slides.length - 1}
                      onClick={() => setSlideIndex((i) => Math.min(slides.length - 1, i + 1))}
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => {
                        setSlideIndex(idx);
                        setShowGridView(false);
                      }}
                      className="aspect-[4/5] p-3.5 text-left rounded-sm border flex flex-col justify-between transition-transform hover:-translate-y-0.5 cursor-pointer"
                      style={{
                        backgroundColor: activePreset.background,
                        color: activePreset.textColor,
                        borderColor: activePreset.borderColor,
                      }}
                    >
                      <span
                        className="text-[10px] tabular-nums"
                        style={{ color: activePreset.mutedColor }}
                      >
                        0{idx + 1}
                      </span>
                      <p
                        className="text-xs line-clamp-4 leading-relaxed"
                        style={{ fontFamily: activePreset.fontBody }}
                      >
                        {slide.heading ? `${slide.heading} — ` : ''}
                        {slide.body}
                      </p>
                      <span
                        className="text-[10px] capitalize"
                        style={{ color: activePreset.accentColor }}
                      >
                        {slide.role}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 06. MOOD & MUSIC STUDIO PREVIEW */}
      <motion.section
        className="border-b border-[var(--border)] bg-[var(--bg-secondary)]/55"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto max-w-[1200px] px-6 py-20 md:px-10 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs tracking-wide text-[var(--text-muted)]">
                04. Mood &amp; Music Studio
              </p>
              <h2 className="font-display text-3xl leading-tight tracking-tight text-[var(--text-primary)] text-balance">
                Pair every piece with ambient soundscapes and ready-to-share captions.
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Listen to live browser-synthesized ambient rooms while drafting, or
                attach a soundscape to your published reading page. Copy short,
                minimalist, or editorial captions in one click.
              </p>

              {/* Ambient Soundscape Controls */}
              <div className="pt-2 space-y-2.5">
                <p className="text-xs text-[var(--text-muted)]">
                  Ambient Soundscapes (click to listen)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'rain', label: 'Window Rain' },
                      { id: 'piano', label: 'Felt Piano' },
                      { id: 'fireplace', label: 'Hearth Crackles' },
                      { id: 'ocean', label: 'Distant Tide' },
                    ] as Array<{ id: AmbientPresetId; label: string }>
                  ).map((sound) => {
                    const isPlaying = playingPreset === sound.id;
                    return (
                      <button
                        key={sound.id}
                        type="button"
                        onClick={() => toggleAmbient(sound.id)}
                        className={cn(
                          'flex items-center justify-between px-4 py-3 rounded-sm border text-xs font-medium transition-colors cursor-pointer',
                          isPlaying
                            ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] border-transparent'
                            : 'bg-[var(--bg-primary)] text-[var(--text-primary)] border-[var(--border)] hover:bg-[var(--bg-tertiary)]'
                        )}
                      >
                        <span>{sound.label}</span>
                        {isPlaying ? (
                          <Volume2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5 opacity-60 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Caption Variants */}
            <div className="lg:col-span-7 divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--bg-primary)] rounded-sm">
              <div className="px-6 py-4 bg-[var(--bg-secondary)]/60 flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  Caption Variants · Quiet Melancholy
                </span>
                <span className="text-[var(--text-muted)]">
                  Tone: Reflective · Autumnal
                </span>
              </div>
              {CAPTION_VARIANTS.map((variant) => (
                <div
                  key={variant.id}
                  className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      {variant.label}
                    </p>
                    <p className="font-literary text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                      {variant.text}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCopyCaption(variant.id, variant.text)}
                  >
                    {copiedId === variant.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
