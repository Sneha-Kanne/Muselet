import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Feather,
  Film,
  Loader2,
  PenLine,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SongRecommendationCard } from '@/src/components/features/mood/SongRecommendationCard';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';
import type { InspirationSaveRow, Json } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import type {
  InspirationCategory,
  InspirationCharacter,
  InspirationMoodPalette,
  InspirationResponse,
  InspirationSaveItemCategory,
} from '@/src/types/muselet';

const CATEGORIES: readonly InspirationCategory[] = [
  'Emotion',
  'Scene',
  'Phrase',
  'Object',
];

const SURPRISE_SEEDS: ReadonlyArray<{
  seed: string;
  category: InspirationCategory;
}> = [
  {
    seed: 'Late monsoon rain tapping against a shuttered verandah at midnight',
    category: 'Scene',
  },
  {
    seed: 'The quiet relief of recognizing your own handwriting in an old margin',
    category: 'Emotion',
  },
  {
    seed: 'We left the porch light burning for a train that stopped running in 1998',
    category: 'Phrase',
  },
  {
    seed: 'A chipped porcelain teacup mended poorly with gold-tinted glue',
    category: 'Object',
  },
  {
    seed: 'Waiting outside an arrivals gate while snow settles on your collar',
    category: 'Scene',
  },
  {
    seed: 'Homesickness for a neighborhood that only exists in family photographs',
    category: 'Emotion',
  },
  {
    seed: 'Two keys on a brass ring, neither opening the house you live in now',
    category: 'Object',
  },
  {
    seed: 'She folded the telegram into a paper boat before anyone could read it',
    category: 'Phrase',
  },
];

interface InspirationStudioPageProps {
  onNotify: (message: string) => void;
}

function formatSavedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function readStringField(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  return typeof val === 'string' ? val : '';
}

function readStringArrayField(
  obj: Record<string, unknown>,
  key: string
): string[] {
  const val = obj[key];
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === 'string');
}

export function InspirationStudioPage({
  onNotify,
}: InspirationStudioPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [seedInput, setSeedInput] = useState<string>('');
  const [category, setCategory] = useState<InspirationCategory>('Scene');
  const [activeSeed, setActiveSeed] = useState<string>('');
  const [activeCategory, setActiveCategory] =
    useState<InspirationCategory>('Scene');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<InspirationResponse | null>(null);

  const [savedItems, setSavedItems] = useState<InspirationSaveRow[]>([]);
  const [loadingSaved, setLoadingSaved] = useState<boolean>(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [collectionFilter, setCollectionFilter] = useState<
    'all' | InspirationSaveItemCategory
  >('all');
  const [creatingDraftKey, setCreatingDraftKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onNotify(label);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      onNotify('Copy unavailable in this browser context.');
    }
  };

  const fetchSavedCollection = useCallback(async () => {
    const client = supabase;
    if (!client || !user) {
      setLoadingSaved(false);
      return;
    }

    setLoadingSaved(true);
    try {
      const { data, error } = await client
        .from('inspiration_saves')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        onNotify('Could not load saved inspiration notes.');
        return;
      }

      setSavedItems(data ?? []);
    } finally {
      setLoadingSaved(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    void fetchSavedCollection();
  }, [fetchSavedCollection]);

  const requestInspiration = useCallback(
    async (nextSeed: string, nextCategory: InspirationCategory) => {
      const trimmed = nextSeed.trim();
      if (!trimmed) {
        onNotify('Write a few words or choose Surprise Me to begin.');
        return;
      }

      setIsGenerating(true);
      setErrorMessage(null);
      setSavedKeys({});
      setActiveSeed(trimmed);
      setActiveCategory(nextCategory);

      try {
        const res = await fetch('/api/inspire', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            seed: trimmed,
            category: nextCategory,
          }),
        });

        const rawBody = await res.text();
        let payload: (InspirationResponse | { error?: string; message?: string }) | null = null;
        try {
          payload = rawBody
            ? (JSON.parse(rawBody) as InspirationResponse | { error?: string; message?: string })
            : null;
        } catch (parseErr) {
          console.error(
            '[InspirationStudio] Non-JSON response from /api/inspire:',
            res.status,
            parseErr,
            rawBody.slice(0, 200)
          );
        }

        if (!res.ok || !payload || !('writing_prompts' in payload)) {
          const serverError =
            payload && 'message' in payload && typeof payload.message === 'string'
              ? payload.message
              : payload && 'error' in payload && typeof payload.error === 'string'
                ? payload.error
                : rawBody.trim().slice(0, 200) ||
                  `Request failed with status ${res.status}`;
          console.error('[InspirationStudio] /api/inspire error:', {
            status: res.status,
            error: serverError,
            payload,
          });
          setErrorMessage(serverError);
          onNotify(serverError);
          return;
        }

        setResult(payload);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Network error calling /api/inspire';
        console.error('[InspirationStudio] Request error calling /api/inspire:', err);
        setErrorMessage(message);
        onNotify(message);
      } finally {
        setIsGenerating(false);
      }
    },
    [onNotify]
  );

  const handleGenerateClick = () => {
    void requestInspiration(seedInput, category);
  };

  const handleSurpriseMe = () => {
    const candidates = SURPRISE_SEEDS.filter(
      (item) => item.seed !== seedInput.trim()
    );
    const pool = candidates.length > 0 ? candidates : SURPRISE_SEEDS;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setSeedInput(chosen.seed);
    setCategory(chosen.category);
    void requestInspiration(chosen.seed, chosen.category);
  };

  const handleSaveItem = async (
    key: string,
    itemType: InspirationSaveItemCategory,
    itemTitle: string,
    itemData: Json
  ) => {
    if (!supabase || !user) {
      onNotify('Sign in to save items to your collection.');
      return;
    }

    if (savedKeys[key]) {
      onNotify('Already saved to your collection.');
      return;
    }

    setSavingKey(key);
    try {
      const { data, error } = await supabase
        .from('inspiration_saves')
        .insert({
          user_id: user.id,
          category: itemType,
          title: itemTitle,
          content: itemData,
          source_input: activeSeed || seedInput.trim() || null,
        })
        .select('*')
        .single();

      if (error || !data) {
        onNotify('Could not save item right now.');
        return;
      }

      setSavedKeys((prev) => ({ ...prev, [key]: true }));
      setSavedItems((prev) => [data, ...prev]);
      onNotify('Saved to your collection.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!supabase || !user) return;
    setDeletingId(id);
    try {
      const { error } = await supabase
        .from('inspiration_saves')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        onNotify('Could not remove saved note.');
        return;
      }

      setSavedItems((prev) => prev.filter((row) => row.id !== id));
      onNotify('Removed from collection.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleWriteFromPrompt = async (key: string, promptText: string) => {
    if (!supabase || !user) {
      onNotify('Sign in to open a new draft.');
      return;
    }

    setCreatingDraftKey(key);
    try {
      const { data, error } = await supabase
        .from('drafts')
        .insert({
          user_id: user.id,
          title: 'Untitled',
          content: `${promptText}\n\n`,
          content_type: 'poem',
          word_count: promptText.trim().split(/\s+/).filter(Boolean).length,
          status: 'draft',
        })
        .select('id')
        .single();

      if (error || !data) {
        onNotify('Could not create draft from prompt.');
        return;
      }

      navigate(`/studio/writing/${data.id}`);
    } finally {
      setCreatingDraftKey(null);
    }
  };

  const filteredSavedItems = useMemo(() => {
    if (collectionFilter === 'all') return savedItems;
    return savedItems.filter((item) => item.category === collectionFilter);
  }, [savedItems, collectionFilter]);

  return (
    <div className="max-w-5xl mx-auto space-y-14 pb-16">
      {/* Notebook Header & Input Section */}
      <section className="space-y-8 pb-10 border-b border-[var(--border)]">
        <header className="space-y-2.5 max-w-2xl">
          <p className="text-xs text-[var(--text-muted)]">
            Inspiration Studio · Literary Mood Board
          </p>
          <h1 className="font-display text-3xl md:text-4xl tracking-tight text-[var(--text-primary)]">
            Consult the muse.
          </h1>
          <p className="font-editorial italic text-xl text-[var(--text-secondary)] leading-relaxed">
            Pin a stray image, a half-remembered line, or a quiet weather of
            feeling onto the page.
          </p>
        </header>

        <div className="surface-paper border border-[var(--border)] rounded-sm p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <label
              htmlFor="muse-seed-input"
              className="block text-xs text-[var(--text-muted)]"
            >
              Creative Seed
            </label>
            <textarea
              id="muse-seed-input"
              rows={3}
              maxLength={500}
              value={seedInput}
              onChange={(event) => setSeedInput(event.target.value)}
              placeholder="What is on your mind? (A scene, an emotion, a half-remembered phrase...)"
              className="w-full resize-none bg-transparent border-0 border-b border-[var(--border)] focus:border-[var(--text-primary)] focus:outline-none py-2 font-literary text-base md:text-lg leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors"
            />
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            {/* Category Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--text-muted)] mr-1">
                Seed form:
              </span>
              {CATEGORIES.map((item) => {
                const selected = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={cn(
                      'px-3.5 py-1.5 text-xs rounded-sm border transition-colors cursor-pointer',
                      selected
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] border-[var(--text-primary)] font-medium'
                        : 'bg-transparent text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="md"
                loading={isGenerating}
                onClick={handleSurpriseMe}
              >
                {!isGenerating ? <Sparkles className="w-4 h-4" /> : null}
                <span>Surprise Me</span>
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={isGenerating}
                disabled={!seedInput.trim()}
                onClick={handleGenerateClick}
              >
                {!isGenerating ? <Feather className="w-4 h-4" /> : null}
                <span>
                  {isGenerating ? 'Consulting...' : 'Generate Inspiration'}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Loading State: Subtle literary ink & cursor breathing */}
      {isGenerating && (
        <section
          aria-live="polite"
          className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-10 md:p-14 text-center space-y-5"
        >
          <div className="flex items-center justify-center gap-3">
            <motion.span
              className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--accent-terracotta)]"
              animate={{ opacity: [0.25, 1, 0.25], scale: [0.9, 1.15, 0.9] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span className="font-editorial italic text-2xl text-[var(--text-primary)]">
              Consulting the muse...
            </span>
            <motion.span
              className="inline-block w-px h-6 bg-[var(--text-primary)]"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 1.0, repeat: Infinity, ease: 'linear' }}
            />
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
            Gathering imagery, character tensions, and sensory atmosphere around{' '}
            <span className="italic">“{activeSeed}”</span>.
          </p>
        </section>
      )}

      {/* Error State */}
      {!isGenerating && errorMessage && (
        <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/40 rounded-sm p-8 md:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl text-[var(--text-primary)]">
              Could not generate inspiration
            </h2>
            <p className="text-xs text-[var(--accent-terracotta)]">
              {errorMessage}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void requestInspiration(activeSeed || seedInput, activeCategory)}
          >
            Try again
          </Button>
        </section>
      )}

      {/* Output Mood Board */}
      {!isGenerating && !errorMessage && result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-14"
        >
          {/* Seed Attribution Strip */}
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="space-y-1">
              <p className="text-xs text-[var(--text-muted)]">
                Mood Board · {activeCategory}
              </p>
              <p className="font-editorial italic text-2xl text-[var(--text-primary)]">
                “{activeSeed}”
              </p>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Bookmark any fragment below to keep it in your collection.
            </p>
          </div>

          {/* 1. Writing Prompts */}
          <section className="space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Writing Prompts
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                {result.writing_prompts.length} starting lines
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {result.writing_prompts.map((promptText, idx) => {
                const key = `prompt-${idx}-${promptText.slice(0, 24)}`;
                const isSaved = Boolean(savedKeys[key]);
                const isSaving = savingKey === key;

                return (
                  <article
                    key={key}
                    className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-6 md:p-7 flex flex-col md:flex-row md:items-start justify-between gap-6"
                  >
                    <div className="space-y-2 max-w-2xl">
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        Prompt 0{idx + 1}
                      </p>
                      <p className="font-literary text-base md:text-[17px] leading-[1.85] text-[var(--text-primary)]">
                        {promptText}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          void handleCopyText(
                            `copy-${key}`,
                            promptText,
                            'Prompt copied to clipboard.'
                          )
                        }
                      >
                        {copiedKey === `copy-${key}` ? (
                          <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `copy-${key}` ? 'Copied' : 'Copy'}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={creatingDraftKey === key}
                        onClick={() => void handleWriteFromPrompt(key, promptText)}
                      >
                        {creatingDraftKey !== key ? <PenLine className="w-3.5 h-3.5" /> : null}
                        <span>
                          {creatingDraftKey === key
                            ? 'Opening...'
                            : 'Write from prompt'}
                        </span>
                      </Button>
                      <Button
                        variant={isSaved ? 'secondary' : 'outline'}
                        size="sm"
                        loading={isSaving}
                        onClick={() =>
                          void handleSaveItem(
                            key,
                            'prompt',
                            `Prompt · ${activeCategory}`,
                            { text: promptText }
                          )
                        }
                      >
                        {!isSaving ? (
                          isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" />
                          )
                        ) : null}
                        <span>{isSaved ? 'Saved' : isSaving ? 'Saving...' : 'Save'}</span>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 2. Character Studies */}
          <section className="space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Character Studies
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                Portraits in tension
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {result.character_ideas.map((char: InspirationCharacter, idx) => {
                const key = `char-${idx}-${char.name}`;
                const isSaved = Boolean(savedKeys[key]);
                const isSaving = savingKey === key;

                return (
                  <article
                    key={key}
                    className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-6 md:p-7 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl text-[var(--text-primary)]">
                          {char.name}
                        </h3>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() =>
                            void handleSaveItem(key, 'character', char.name, {
                              name: char.name,
                              trait: char.trait,
                              conflict: char.conflict,
                              ...(char.backstory ? { backstory: char.backstory } : {}),
                            })
                          }
                          aria-label={`Save character ${char.name}`}
                          className={cn(
                            'inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-sm border transition-colors cursor-pointer shrink-0',
                            isSaved
                              ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-[var(--border)]'
                              : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
                          )}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" />
                          )}
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-[var(--text-muted)] mb-1">
                            Distinguishing Trait
                          </p>
                          <p className="font-literary text-sm leading-relaxed text-[var(--text-primary)]">
                            {char.trait}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[var(--border)]">
                          <p className="text-xs text-[var(--text-muted)] mb-1">
                            Internal &amp; External Conflict
                          </p>
                          <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)]">
                            {char.conflict}
                          </p>
                        </div>
                        {char.backstory ? (
                          <div className="pt-2 border-t border-[var(--border)]">
                            <p className="text-xs text-[var(--text-muted)] mb-1">
                              Backstory
                            </p>
                            <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)]">
                              {char.backstory}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3. Mood Palette */}
          <section className="space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Mood Palette
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                Sensory atmosphere
              </span>
            </div>

            {(() => {
              const palette: InspirationMoodPalette = result.mood_palette;
              const paletteKey = `palette-${palette.colors.join('-')}`;
              const isSaved = Boolean(savedKeys[paletteKey]);
              const isSaving = savingKey === paletteKey;

              return (
                <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-6 md:p-8 space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex flex-wrap items-center gap-6">
                      {palette.colors.map((hex, idx) => {
                        const hexKey = `hex-${idx}-${hex}`;
                        const isCopied = copiedKey === hexKey;
                        return (
                          <button
                            key={`${hex}-${idx}`}
                            type="button"
                            onClick={() =>
                              void handleCopyText(hexKey, hex, `Copied color ${hex}`)
                            }
                            title={`Click to copy ${hex}`}
                            className="group flex flex-col items-center gap-2 cursor-pointer"
                          >
                            <span
                              className="w-12 h-12 rounded-full border border-[var(--border)] shadow-xs transition-transform group-hover:scale-105"
                              style={{ backgroundColor: hex }}
                            />
                            <span className="font-mono text-xs text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
                              {isCopied ? 'Copied!' : hex}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <Button
                      variant={isSaved ? 'secondary' : 'outline'}
                      size="sm"
                      loading={isSaving}
                      onClick={() =>
                        void handleSaveItem(
                          paletteKey,
                          'palette',
                          `Palette · ${activeSeed.slice(0, 36)}`,
                          {
                            colors: palette.colors,
                            description: palette.description,
                          }
                        )
                      }
                    >
                      {!isSaving ? (
                        isSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )
                      ) : null}
                      <span>
                        {isSaved ? 'Saved' : isSaving ? 'Saving...' : 'Save Palette'}
                      </span>
                    </Button>
                  </div>

                  <p className="font-literary text-base leading-relaxed text-[var(--text-secondary)] border-t border-[var(--border)] pt-5">
                    {palette.description}
                  </p>
                </div>
              );
            })()}
          </section>

          {/* 4. Real Literary, Cinema & Music Recommendations */}
          <section className="space-y-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Curated Touchstones
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                Real books, cinema &amp; music
              </span>
            </div>

            {/* Books */}
            {(result.book_recommendations ?? []).length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Literature &amp; Books
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {result.book_recommendations.map((book, idx) => {
                    const key = `book-${idx}-${book.title}`;
                    const isSaved = Boolean(savedKeys[key]);
                    const isSaving = savingKey === key;

                    return (
                      <article
                        key={key}
                        className="relative border border-[var(--border)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)]/55 transition-colors rounded-xl p-6 flex flex-col justify-between gap-4 group"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                                <span className="truncate">{book.genre}</span>
                              </div>
                              <h4 className="font-display text-xl text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                                {book.title}
                              </h4>
                              <p className="text-xs text-[var(--text-secondary)]">
                                by {book.author}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() =>
                                void handleSaveItem(key, 'recommendation', book.title, {
                                  type: 'book',
                                  title: book.title,
                                  author: book.author,
                                  genre: book.genre,
                                  reason: book.reason,
                                  url: book.goodreads_url,
                                })
                              }
                              aria-label={`Save book ${book.title}`}
                              className="relative z-10 inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>
                          </div>

                          <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)]">
                            {book.reason}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[var(--border)]">
                          <a
                            href={book.goodreads_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] group-hover:underline after:absolute after:inset-0 after:content-['']"
                          >
                            <span>View on Goodreads</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Movies */}
            {(result.movie_recommendations ?? []).length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Cinema &amp; Visual Mood
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {result.movie_recommendations.map((movie, idx) => {
                    const key = `movie-${idx}-${movie.title}`;
                    const isSaved = Boolean(savedKeys[key]);
                    const isSaving = savingKey === key;

                    return (
                      <article
                        key={key}
                        className="relative border border-[var(--border)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)]/55 transition-colors rounded-xl p-6 flex flex-col justify-between gap-4 group"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                                <Film className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                                <span className="truncate">
                                  {movie.genre} · {movie.year}
                                </span>
                              </div>
                              <h4 className="font-display text-xl text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                                {movie.title}
                              </h4>
                              <p className="text-xs text-[var(--text-secondary)]">
                                Directed by {movie.director}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() =>
                                void handleSaveItem(key, 'recommendation', movie.title, {
                                  type: 'movie',
                                  title: movie.title,
                                  director: movie.director,
                                  year: movie.year,
                                  genre: movie.genre,
                                  reason: movie.reason,
                                  url: movie.imdb_url,
                                })
                              }
                              aria-label={`Save film ${movie.title}`}
                              className="relative z-10 inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>
                          </div>

                          <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)]">
                            {movie.reason}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[var(--border)]">
                          <a
                            href={movie.imdb_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] group-hover:underline after:absolute after:inset-0 after:content-['']"
                          >
                            <span>View on IMDb</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Songs */}
            {(result.song_recommendations ?? []).length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Soundtrack &amp; Music
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {result.song_recommendations.map((song, idx) => {
                    const key = `song-${idx}-${song.title}`;
                    const isSaved = Boolean(savedKeys[key]);
                    const isSaving = savingKey === key;

                    return (
                      <SongRecommendationCard
                        key={key}
                        song={song}
                        isSaved={isSaved}
                        isSaving={isSaving}
                        onSave={() =>
                          void handleSaveItem(key, 'recommendation', `${song.title} — ${song.artist}`, {
                            type: 'song',
                            title: song.title,
                            artist: song.artist,
                            ...(song.spotify_id ? { spotify_id: song.spotify_id } : {}),
                            ...(song.spotify_url ? { url: song.spotify_url } : {}),
                            reason: song.reason,
                          })
                        }
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </motion.div>
      )}

      {/* Saved Collection Section */}
      <section className="pt-8 border-t border-[var(--border)] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">
              Saved Collection
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Prompts, character notes, palettes, and touchstones kept from
              earlier sessions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'prompt', label: 'Prompts' },
                { id: 'character', label: 'Characters' },
                { id: 'palette', label: 'Palettes' },
                { id: 'song', label: 'Songs' },
                { id: 'recommendation', label: 'Touchstones' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCollectionFilter(tab.id)}
                className={cn(
                  'px-3 py-1 text-xs rounded-sm border transition-colors cursor-pointer',
                  collectionFilter === tab.id
                    ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-[var(--border)] font-medium'
                    : 'bg-transparent text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadingSaved ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-[var(--border)] p-6 rounded-sm">
              <LiterarySkeleton lines={3} />
            </div>
            <div className="border border-[var(--border)] p-6 rounded-sm">
              <LiterarySkeleton lines={3} />
            </div>
          </div>
        ) : filteredSavedItems.length === 0 ? (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/25 rounded-sm p-8 text-center space-y-2">
            <p className="font-editorial italic text-xl text-[var(--text-primary)]">
              Nothing pinned to your collection yet.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Generate an inspiration mood board above and bookmark any line or
              palette you want to revisit later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredSavedItems.map((item) => {
              const contentObj =
                item.content &&
                typeof item.content === 'object' &&
                !Array.isArray(item.content)
                  ? (item.content as Record<string, unknown>)
                  : {};

              const colors = readStringArrayField(contentObj, 'colors');
              const text = readStringField(contentObj, 'text');
              const trait = readStringField(contentObj, 'trait');
              const conflict = readStringField(contentObj, 'conflict');
              const backstory = readStringField(contentObj, 'backstory');
              const description = readStringField(contentObj, 'description');
              const reason = readStringField(contentObj, 'reason');
              const recType = readStringField(contentObj, 'type');
              const author = readStringField(contentObj, 'author');
              const director = readStringField(contentObj, 'director');
              const artist = readStringField(contentObj, 'artist');
              const savedUrl =
                readStringField(contentObj, 'external_url') ||
                readStringField(contentObj, 'url');
              const savedPreviewUrl = readStringField(contentObj, 'preview_url');

              return (
                <article
                  key={item.id}
                  className="border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-sm p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                      <span className="capitalize">
                        {item.category}
                        {recType ? ` · ${recType}` : ''}
                        {' · '}
                        {formatSavedDate(item.created_at)}
                      </span>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDeleteSaved(item.id)}
                        aria-label="Remove saved inspiration item"
                        className="min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {item.title && item.category !== 'prompt' && (
                      <div className="space-y-0.5">
                        <h3 className="font-display text-lg text-[var(--text-primary)]">
                          {item.title}
                        </h3>
                        {author ? (
                          <p className="text-xs text-[var(--text-muted)]">by {author}</p>
                        ) : director ? (
                          <p className="text-xs text-[var(--text-muted)]">Directed by {director}</p>
                        ) : artist ? (
                          <p className="text-xs text-[var(--text-muted)]">{artist}</p>
                        ) : null}
                      </div>
                    )}

                    {text && (
                      <p className="font-literary text-sm leading-relaxed text-[var(--text-primary)]">
                        {text}
                      </p>
                    )}

                    {(trait || conflict || backstory) && (
                      <div className="space-y-1.5 font-literary text-sm text-[var(--text-secondary)]">
                        {trait && (
                          <p>
                            <span className="text-[var(--text-primary)]">
                              Trait:{' '}
                            </span>
                            {trait}
                          </p>
                        )}
                        {conflict && (
                          <p>
                            <span className="text-[var(--text-primary)]">
                              Conflict:{' '}
                            </span>
                            {conflict}
                          </p>
                        )}
                        {backstory && (
                          <p>
                            <span className="text-[var(--text-primary)]">
                              Backstory:{' '}
                            </span>
                            {backstory}
                          </p>
                        )}
                      </div>
                    )}

                    {colors.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          {colors.map((hex, i) => (
                            <div
                              key={`${item.id}-${hex}-${i}`}
                              className="flex items-center gap-1.5"
                            >
                              <span
                                className="w-5 h-5 rounded-full border border-[var(--border)]"
                                style={{ backgroundColor: hex }}
                              />
                              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                {hex}
                              </span>
                            </div>
                          ))}
                        </div>
                        {description && (
                          <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)]">
                            {description}
                          </p>
                        )}
                      </div>
                    )}

                    {reason && (
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {reason}
                      </p>
                    )}

                    {savedPreviewUrl && /^https:\/\//i.test(savedPreviewUrl) && (
                      <audio
                        controls
                        preload="none"
                        src={savedPreviewUrl}
                        className="w-full h-8"
                      />
                    )}

                    {savedUrl && /^https:\/\//i.test(savedUrl) && (
                      <a
                        href={savedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        <span>
                          {recType === 'book'
                            ? 'View on Goodreads'
                            : recType === 'movie'
                              ? 'View on IMDb'
                              : 'Open in Spotify'}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {item.source_input && (
                    <p className="pt-3 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] truncate">
                      From seed: “{item.source_input}”
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
