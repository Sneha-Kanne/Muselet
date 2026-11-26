import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Hash,
  Music,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SongCard } from '@/src/components/features/mood/SongCard';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import {
  TRENDING_AUDIO,
  TRENDING_SUBSTACK_HOOKS,
} from '@/src/data/trending';
import { useAuth } from '@/src/hooks/useAuth';
import {
  AMBIENT_TRACKS,
  createAmbientTrackUrl,
} from '@/src/lib/audio/ambientTracks';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import { useAnalysisStore } from '@/src/stores/useAnalysisStore';
import { useWritingStore } from '@/src/stores/useWritingStore';
import type {
  AmbientTrackId,
  MoodCaptionsResult,
  WritingAnalysisResult,
} from '@/src/types/muselet';

interface MoodMusicStudioPageProps {
  onNotify: (message: string) => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function MoodMusicStudioPage({ onNotify }: MoodMusicStudioPageProps) {
  const { user } = useAuth();
  const {
    activeContext,
    analysesByDraftId,
    moodCaptionsByTone,
    setDraftAnalysis,
    setActiveContext,
    setMoodCaptions,
  } = useAnalysisStore();

  // Ambient Audio player refs & state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackUrlRef = useRef<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] =
    useState<AmbientTrackId>('window-rain');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.55);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const currentDraft = useWritingStore((s) => s.currentDraft);

  // Draft, writing excerpt & mood recommendation state
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [loadingDrafts, setLoadingDrafts] = useState<boolean>(true);
  const initialWritingText =
    (currentDraft?.content.trim().length ?? 0) >= 5
      ? currentDraft!.content.trim().slice(0, 2000)
      : activeContext?.excerpt || activeContext?.analysis.emotional_tone || '';
  const [writingInput, setWritingInput] = useState<string>(initialWritingText);
  const [generating, setGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selectedDraftId, setSelectedDraftId] = useState<string>(
    currentDraft?.id ?? activeContext?.draftId ?? 'custom'
  );

  // Keep input synced when arriving from Writing Analysis or Writing Studio
  useEffect(() => {
    if (activeContext && activeContext.draftId !== currentDraft?.id) {
      setSelectedDraftId(activeContext.draftId);
      setWritingInput(
        activeContext.excerpt || activeContext.analysis.emotional_tone || ''
      );
    } else if (currentDraft && currentDraft.content.trim().length >= 5) {
      setSelectedDraftId(currentDraft.id);
      setWritingInput(currentDraft.content.trim().slice(0, 2000));
    } else if (activeContext) {
      setSelectedDraftId(activeContext.draftId);
      setWritingInput(
        activeContext.excerpt || activeContext.analysis.emotional_tone || ''
      );
    }
  }, [activeContext, currentDraft?.id, currentDraft?.content]);

  // Load user's drafts for direct pairing
  useEffect(() => {
    const client = supabase;
    if (!client || !user) {
      setLoadingDrafts(false);
      return;
    }

    let isMounted = true;
    const loadDrafts = async () => {
      setLoadingDrafts(true);
      try {
        const { data, error } = await client
          .from('drafts')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false });

        if (!isMounted) return;
        if (!error) {
          setDrafts(data ?? []);
        }
      } finally {
        if (isMounted) setLoadingDrafts(false);
      }
    };

    void loadDrafts();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Build / refresh HTML5 <audio> blob URL when selected ambient track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const wasPlaying = isPlaying;
    audio.pause();

    if (trackUrlRef.current) {
      URL.revokeObjectURL(trackUrlRef.current);
      trackUrlRef.current = null;
    }

    const nextUrl = createAmbientTrackUrl(selectedTrackId);
    trackUrlRef.current = nextUrl;
    audio.src = nextUrl;
    audio.loop = true;
    audio.volume = isMuted ? 0 : volume;

    if (wasPlaying) {
      void audio.play().catch(() => {
        setIsPlaying(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTrackId]);

  // Keep HTML5 <audio> volume synced
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // Stop & cleanup audio on unmount
  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      if (trackUrlRef.current) {
        URL.revokeObjectURL(trackUrlRef.current);
        trackUrlRef.current = null;
      }
    };
  }, []);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      if (!audio.src) {
        const nextUrl = createAmbientTrackUrl(selectedTrackId);
        trackUrlRef.current = nextUrl;
        audio.src = nextUrl;
        audio.loop = true;
      }
      audio.volume = isMuted ? 0 : volume;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      onNotify('Click play again to start browser audio playback.');
    }
  };

  const handleSelectTrack = async (trackId: AmbientTrackId) => {
    if (trackId === selectedTrackId) {
      await handleTogglePlay();
      return;
    }
    setSelectedTrackId(trackId);
    setIsPlaying(true);
  };

  const activeDraftId = selectedDraftId || 'custom';

  const normalizedCacheKey = useMemo(
    () =>
      `${activeDraftId}::${writingInput.trim().slice(0, 120).toLowerCase()}`,
    [activeDraftId, writingInput]
  );

  const currentMoodResult = moodCaptionsByTone[normalizedCacheKey] ?? null;

  const generateMoodRecommendations = useCallback(
    async (params: {
      text?: string;
      tone?: string;
      themes?: string[];
      title?: string;
      excerpt?: string;
      cacheKey: string;
    }) => {
      const inputText = (params.text || params.excerpt || params.tone || '').trim();
      if (inputText.length < 2) {
        onNotify('Paste an excerpt, describe a mood, or pick a draft first.');
        return;
      }

      setGenerating(true);
      setErrorMessage(null);

      try {
        const res = await fetch('/api/mood', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: params.text?.trim() || undefined,
            tone: params.tone?.trim() || undefined,
            themes: params.themes,
            title: params.title,
            excerpt: params.excerpt?.trim() || undefined,
          }),
        });

        const rawBody = await res.text();
        let payload: (MoodCaptionsResult | { error?: string; message?: string }) | null = null;
        try {
          payload = rawBody
            ? (JSON.parse(rawBody) as MoodCaptionsResult | { error?: string; message?: string })
            : null;
        } catch (parseErr) {
          console.error(
            '[MoodMusicStudio] Non-JSON response from /api/mood:',
            res.status,
            parseErr,
            rawBody.slice(0, 200)
          );
        }

        if (!res.ok || !payload || !('songs' in payload)) {
          const serverError =
            payload && 'message' in payload && typeof payload.message === 'string'
              ? payload.message
              : payload && 'error' in payload && typeof payload.error === 'string'
                ? payload.error
                : rawBody.trim().slice(0, 200) ||
                  `Request failed with status ${res.status}`;
          setErrorMessage(serverError);
          onNotify(serverError);
          return;
        }

        setMoodCaptions(params.cacheKey, payload);
        if (!isPlaying && payload.recommended_track) {
          setSelectedTrackId(payload.recommended_track);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Network error calling /api/mood';
        setErrorMessage(message);
        onNotify(message);
      } finally {
        setGenerating(false);
      }
    },
    [isPlaying, onNotify, setMoodCaptions]
  );

  // Auto-analyze once on arrival from Writing Studio (currentDraft) or Writing Analysis (activeContext)
  useEffect(() => {
    if (currentMoodResult || generating || errorMessage) return;

    if (currentDraft && currentDraft.content.trim().length >= 5) {
      const text = currentDraft.content.trim().slice(0, 2000);
      const cacheKey = `${currentDraft.id}::${text.slice(0, 120).toLowerCase()}`;
      if (moodCaptionsByTone[cacheKey]) return;

      void generateMoodRecommendations({
        text,
        title: currentDraft.title || undefined,
        tone:
          activeContext?.draftId === currentDraft.id
            ? activeContext.analysis.emotional_tone
            : undefined,
        themes:
          activeContext?.draftId === currentDraft.id
            ? activeContext.analysis.primary_themes
            : undefined,
        cacheKey,
      });
      return;
    }

    if (!activeContext) return;
    const textForCache = activeContext.excerpt || activeContext.analysis.emotional_tone;
    const cacheKey = `${activeContext.draftId}::${textForCache.trim().slice(0, 120).toLowerCase()}`;
    if (moodCaptionsByTone[cacheKey]) return;

    void generateMoodRecommendations({
      text: activeContext.excerpt,
      tone: activeContext.analysis.emotional_tone,
      themes: activeContext.analysis.primary_themes,
      title: activeContext.title,
      excerpt: activeContext.excerpt,
      cacheKey,
    });
    // Triggered deliberately on arrival with currentDraft or activeContext
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeContext?.draftId, currentDraft?.id]);

  const handleSelectDraftForMood = async (draftId: string) => {
    const draft = drafts.find((d) => d.id === draftId);
    if (!draft) return;

    setSelectedDraftId(draft.id);
    const existing = analysesByDraftId[draft.id];
    if (existing) {
      setActiveContext(existing);
      setWritingInput(existing.excerpt || existing.analysis.emotional_tone);
      return;
    }

    if (draft.content.trim().length < 10) {
      onNotify('This draft needs a few more words before deriving a mood.');
      return;
    }

    setGenerating(true);
    setErrorMessage(null);
    try {
      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: draft.content.trim(),
          title: draft.title,
          content_type: draft.content_type,
        }),
      });
      const rawAnalyzeBody = await analyzeRes.text();
      let analyzePayload: (WritingAnalysisResult | { error?: string; message?: string }) | null = null;
      try {
        analyzePayload = rawAnalyzeBody
          ? (JSON.parse(rawAnalyzeBody) as WritingAnalysisResult | { error?: string; message?: string })
          : null;
      } catch {
        analyzePayload = null;
      }

      if (!analyzeRes.ok || !analyzePayload || !('emotional_tone' in analyzePayload)) {
        const serverError =
          analyzePayload &&
          'message' in analyzePayload &&
          typeof analyzePayload.message === 'string'
            ? analyzePayload.message
            : analyzePayload &&
                'error' in analyzePayload &&
                typeof analyzePayload.error === 'string'
              ? analyzePayload.error
              : rawAnalyzeBody.trim().slice(0, 200) ||
                `Request failed with status ${analyzeRes.status}`;
        setErrorMessage(serverError);
        onNotify(serverError);
        return;
      }

      const excerpt = draft.content.trim().slice(0, 1200);
      const nextContext = {
        draftId: draft.id,
        title: draft.title || 'Untitled',
        excerpt,
        contentType: draft.content_type,
        analysis: analyzePayload,
        analyzedAt: new Date().toISOString(),
      };
      setDraftAnalysis(nextContext);
      setWritingInput(excerpt);

      const cacheKey = `${draft.id}::${excerpt.trim().slice(0, 120).toLowerCase()}`;
      await generateMoodRecommendations({
        text: excerpt,
        tone: analyzePayload.emotional_tone,
        themes: analyzePayload.primary_themes,
        title: nextContext.title,
        excerpt,
        cacheKey,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error calling /api/analyze';
      setErrorMessage(message);
      onNotify(message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (!ok) {
      onNotify('Could not access clipboard. Please copy manually.');
      return;
    }
    setCopiedId(key);
    onNotify(label);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const activeTrack =
    AMBIENT_TRACKS.find((t) => t.id === selectedTrackId) ?? AMBIENT_TRACKS[0];

  const displayedMood =
    currentMoodResult?.mood || activeContext?.analysis.emotional_tone || null;
  const displayedMoodTags =
    currentMoodResult?.mood_tags && currentMoodResult.mood_tags.length > 0
      ? currentMoodResult.mood_tags
      : (activeContext?.analysis.primary_themes ?? []).slice(0, 4);

  const captionCards: ReadonlyArray<{
    id: string;
    label: string;
    description: string;
    text: string;
  }> = currentMoodResult
    ? [
        {
          id: 'short_minimalist',
          label: 'Short & Minimalist',
          description: 'Clean single-line editorial note',
          text: currentMoodResult.captions.short_minimalist,
        },
        {
          id: 'reflective_long',
          label: 'Reflective & Long',
          description: 'Unhurried prose invitation for readers',
          text: currentMoodResult.captions.reflective_long,
        },
        {
          id: 'aesthetic_abstract',
          label: 'Aesthetic & Abstract',
          description: 'Poetic atmosphere and lingering fragment',
          text: currentMoodResult.captions.aesthetic_abstract,
        },
      ]
    : [];

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-16">
      {/* Hidden standard HTML5 <audio> element */}
      <audio ref={audioRef} preload="auto" />

      {/* Page Header */}
      <header className="space-y-2 pb-6 border-b border-[var(--border)]">
        <p className="text-xs text-[var(--text-muted)]">
          Mood &amp; Music Studio · AI Soundtrack Pairing &amp; Ambient Audio
        </p>
        <h1 className="font-display text-3xl md:text-4xl tracking-tight text-[var(--text-primary)]">
          Set the room before you share.
        </h1>
        <p className="font-editorial italic text-xl text-[var(--text-secondary)]">
          Pair your manuscript’s mood with real AI song recommendations, editorial captions, and ambient soundscapes.
        </p>
      </header>

      {/* TOP SECTION: Mood Analysis & Text / Draft Input */}
      <section
        aria-label="Mood Analysis"
        className="border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-xl p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">
              Mood Analysis
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {activeContext
                ? `Analyzing “${activeContext.title}” · ${activeContext.contentType}`
                : 'Paste a verse, excerpt, or mood below—or load one of your saved drafts.'}
            </p>
          </div>

          {!loadingDrafts && drafts.length > 0 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="mood-draft-select"
                className="text-xs text-[var(--text-muted)] whitespace-nowrap"
              >
                Load from draft:
              </label>
              <select
                id="mood-draft-select"
                value={activeContext?.draftId ?? ''}
                onChange={(e) => {
                  if (e.target.value) {
                    void handleSelectDraftForMood(e.target.value);
                  }
                }}
                className="bg-[var(--bg-primary)] border border-[var(--border)] rounded-sm px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none max-w-[220px]"
              >
                <option value="">Choose a manuscript...</option>
                {drafts.map((draft) => (
                  <option key={draft.id} value={draft.id}>
                    {draft.title || 'Untitled'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <textarea
            rows={3}
            aria-label="Writing excerpt or emotional mood"
            value={writingInput}
            onChange={(e) => setWritingInput(e.target.value)}
            placeholder="Paste a poem, story excerpt, or describe the mood (e.g., Melancholic & reflective evening by a rainy window)..."
            className="w-full resize-y bg-[var(--bg-primary)] border border-[var(--border)] rounded-lg px-4 py-3 font-literary text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-primary)]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {!activeContext && drafts.length > 0 && !currentMoodResult ? (
              <p className="text-xs text-[var(--text-muted)]">
                Tip: You can also run a full breakdown in{' '}
                <Link
                  to="/studio/analysis"
                  className="underline underline-offset-4 hover:text-[var(--text-primary)]"
                >
                  Writing Analysis
                </Link>{' '}
                and carry that tone straight here.
              </p>
            ) : (
              <span />
            )}

            <Button
              variant="primary"
              size="md"
              loading={generating}
              disabled={writingInput.trim().length < 2}
              onClick={() =>
                void generateMoodRecommendations({
                  text: writingInput,
                  tone: activeContext?.analysis.emotional_tone,
                  themes: activeContext?.analysis.primary_themes,
                  title: activeContext?.title,
                  cacheKey: normalizedCacheKey,
                })
              }
            >
              {!generating ? <Sparkles className="w-4 h-4" /> : null}
              <span>
                {generating ? 'Analyzing Mood...' : 'Recommend Songs & Captions'}
              </span>
            </Button>
          </div>
        </div>

        {/* Analyzed Mood & Mood Tag Pills */}
        {displayedMood && (
          <div className="pt-5 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Analyzed Mood &amp; Emotion
              </span>
              <p className="font-display text-2xl text-[var(--text-primary)]">
                {displayedMood}
              </p>
            </div>

            {displayedMoodTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {displayedMoodTags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-secondary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Instant Trending Now Fallback (loads immediately before AI analysis finishes) */}
      {!currentMoodResult && !generating && (
        <section className="space-y-5 border border-[var(--border)] bg-[var(--bg-secondary)]/20 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-primary)]">
                Trending Creator Audio &amp; Hooks
              </span>
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Trending Now on TikTok &amp; Substack
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)] font-mono">
              Instant Selection
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TRENDING_AUDIO.map((audio, idx) => (
              <div
                key={`trend-audio-${idx}`}
                className="bg-[var(--bg-secondary)]/60 border border-[var(--border)] rounded-lg p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-primary)] text-[var(--accent-primary)]">
                    {audio.platform}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">{audio.genre}</span>
                </div>
                <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
                  {audio.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">{audio.artist}</p>
                <a
                  href={`https://open.spotify.com/search/${encodeURIComponent(
                    `${audio.title} ${audio.artist}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#1DB954] font-medium hover:underline pt-1"
                >
                  <span>Search on Spotify</span>
                </a>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Trending Substack Hooks
            </p>
            <div className="flex flex-wrap gap-2">
              {TRENDING_SUBSTACK_HOOKS.map((hook, i) => (
                <button
                  key={`hook-${i}`}
                  type="button"
                  onClick={() => setWritingInput(hook)}
                  className="text-xs text-left px-3 py-2 rounded-md bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  “{hook}”
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Loading / Error States */}
      {generating && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((slot) => (
            <div key={slot} className="border border-[var(--border)] p-6 rounded-xl">
              <LiterarySkeleton lines={3} />
            </div>
          ))}
        </section>
      )}

      {!generating && errorMessage && (
        <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/40 rounded-xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-xl text-[var(--text-primary)]">
              Could not generate mood recommendations
            </h3>
            <p className="text-xs text-[var(--accent-terracotta)]">{errorMessage}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              void generateMoodRecommendations({
                text: writingInput,
                tone: activeContext?.analysis.emotional_tone,
                themes: activeContext?.analysis.primary_themes,
                title: activeContext?.title,
                cacheKey: normalizedCacheKey,
              })
            }
          >
            Try again
          </Button>
        </section>
      )}

      {/* MIDDLE SECTION: AI Song Recommendations (2-column grid of 6-8 songs) */}
      {!generating && !errorMessage && currentMoodResult && (
        <div className="space-y-12">
          <section className="space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#1DB954]" />
                  <h2 className="font-display text-2xl text-[var(--text-primary)]">
                    Songs That Match Your Mood
                  </h2>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Curated real tracks paired to your writing’s emotional atmosphere—click Play on Spotify to listen.
                </p>
              </div>
              <span className="text-xs text-[var(--text-muted)] font-mono shrink-0">
                {(currentMoodResult.songs ?? []).length} songs
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(currentMoodResult.songs ?? []).map((song, idx) => (
                <SongCard
                  key={`${song.title}-${song.artist}-${idx}`}
                  song={song}
                />
              ))}
            </div>
          </section>

          {/* Captions & Aesthetic Hashtags */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Captions
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                3 editorial voices
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {captionCards.map((card) => {
                const isCopied = copiedId === card.id;
                return (
                  <article
                    key={card.id}
                    className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-6 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <h3 className="font-display text-lg text-[var(--text-primary)]">
                            {card.label}
                          </h3>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {card.description}
                          </p>
                        </div>
                        <Button
                          variant={isCopied ? 'secondary' : 'outline'}
                          size="sm"
                          onClick={() =>
                            void handleCopy(
                              card.id,
                              card.text,
                              `Copied ${card.label} caption.`
                            )
                          }
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{isCopied ? 'Copied' : 'Copy'}</span>
                        </Button>
                      </div>

                      <p className="font-literary text-sm md:text-[15px] leading-[1.8] text-[var(--text-primary)] pt-2 border-t border-[var(--border)]">
                        {card.text}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-sm p-6 md:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  Aesthetic Hashtags
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Click any tag to copy individually, or copy the full set.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void handleCopy(
                    'all-hashtags',
                    currentMoodResult.hashtags.join(' '),
                    'Copied all hashtags to clipboard.'
                  )
                }
              >
                {copiedId === 'all-hashtags' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Hash className="w-3.5 h-3.5" />
                )}
                <span>
                  {copiedId === 'all-hashtags' ? 'Copied All' : 'Copy All'}
                </span>
              </Button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {currentMoodResult.hashtags.map((tag, idx) => {
                const tagKey = `tag-${idx}-${tag}`;
                const tagCopied = copiedId === tagKey;
                return (
                  <button
                    key={tagKey}
                    type="button"
                    onClick={() => void handleCopy(tagKey, tag, `Copied ${tag}`)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs transition-colors cursor-pointer',
                      tagCopied
                        ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] border-[var(--text-primary)]'
                        : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)]'
                    )}
                  >
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* BOTTOM SECTION: Ambient Audio Player (separate from song recommendations) */}
      <section
        aria-label="Ambient Audio Player"
        className="surface-paper border border-[var(--border)] rounded-xl p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
              className="w-12 h-12 rounded-full bg-[var(--text-primary)] text-[var(--bg-primary)] flex items-center justify-center hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 translate-x-0.5" />
              )}
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-[var(--text-muted)]">
                  {isPlaying ? 'Now Playing' : 'Ambient Audio'}
                </span>
                {currentMoodResult?.recommended_track === activeTrack.id && (
                  <>
                    <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">
                      ·
                    </span>
                    <span className="text-xs text-[var(--accent-terracotta)]">
                      Matched to mood
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl text-[var(--text-primary)] truncate">
                {activeTrack.title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {activeTrack.subtitle}
              </p>
            </div>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-3 shrink-0 self-start md:self-center">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted ? 'Unmute ambient audio' : 'Mute ambient audio'}
              className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Ambient audio volume"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && isMuted) setIsMuted(false);
              }}
              className="w-28 accent-[var(--accent-terracotta)] cursor-pointer"
            />
            <span className="text-xs text-[var(--text-muted)] tabular-nums w-9 text-right">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>

        {/* Royalty-Free Ambient Track Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[var(--border)]">
          {AMBIENT_TRACKS.map((track) => {
            const isSelected = track.id === selectedTrackId;
            const isRecommended = currentMoodResult?.recommended_track === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => void handleSelectTrack(track.id)}
                className={cn(
                  'text-left p-4 rounded-sm border transition-colors cursor-pointer space-y-2',
                  isSelected
                    ? 'bg-[var(--bg-primary)] border-[var(--text-primary)]/45'
                    : 'bg-transparent border-[var(--border)] hover:bg-[var(--bg-secondary)]/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base text-[var(--text-primary)] truncate">
                    {track.title}
                  </span>
                  {isSelected && isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-[var(--accent-terracotta)] shrink-0" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                  {track.subtitle}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {isRecommended ? 'Suggested pairing' : track.durationLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
