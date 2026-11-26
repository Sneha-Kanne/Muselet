import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Feather,
  Music,
  PenTool,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import { useAnalysisStore } from '@/src/stores/useAnalysisStore';
import type { WritingAnalysisResult } from '@/src/types/muselet';

interface WritingAnalysisPageProps {
  onNotify: (message: string) => void;
}

function formatUpdatedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function WritingAnalysisPage({ onNotify }: WritingAnalysisPageProps) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    analysesByDraftId,
    setDraftAnalysis,
    setActiveContext,
  } = useAnalysisStore();

  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [loadingDrafts, setLoadingDrafts] = useState<boolean>(true);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        if (error) {
          onNotify(`Could not load drafts: ${error.message}`);
          return;
        }
        setDrafts(data ?? []);
      } finally {
        if (isMounted) setLoadingDrafts(false);
      }
    };

    void loadDrafts();
    return () => {
      isMounted = false;
    };
  }, [user, onNotify]);

  const selectedDraft = useMemo(() => {
    if (drafts.length === 0) return null;
    if (id) {
      return drafts.find((d) => d.id === id) ?? null;
    }
    const nonEmpty = drafts.find((d) => d.content.trim().length >= 10);
    return nonEmpty ?? drafts[0];
  }, [drafts, id]);

  const activeSavedContext = selectedDraft
    ? analysesByDraftId[selectedDraft.id] ?? null
    : null;

  useEffect(() => {
    if (activeSavedContext) {
      setActiveContext(activeSavedContext);
    }
  }, [activeSavedContext, setActiveContext]);

  const handleSelectDraft = (draftId: string) => {
    setErrorMessage(null);
    navigate(`/studio/analysis/${draftId}`);
  };

  const handleAnalyze = useCallback(async () => {
    if (!selectedDraft) {
      onNotify('Select a draft to analyze.');
      return;
    }

    const trimmedContent = selectedDraft.content.trim();
    if (trimmedContent.length < 10) {
      onNotify('Write at least a few words in this draft before analyzing.');
      return;
    }

    setAnalyzing(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: trimmedContent,
          title: selectedDraft.title,
          content_type: selectedDraft.content_type,
        }),
      });

      const rawBody = await res.text();
      let payload: (WritingAnalysisResult | { error?: string; message?: string }) | null = null;
      try {
        payload = rawBody
          ? (JSON.parse(rawBody) as WritingAnalysisResult | { error?: string; message?: string })
          : null;
      } catch (parseErr) {
        console.error(
          '[WritingAnalysis] Non-JSON response from /api/analyze:',
          res.status,
          parseErr,
          rawBody.slice(0, 200)
        );
      }

      if (!res.ok || !payload || !('emotional_tone' in payload)) {
        const serverError =
          payload && 'message' in payload && typeof payload.message === 'string'
            ? payload.message
            : payload && 'error' in payload && typeof payload.error === 'string'
              ? payload.error
              : rawBody.trim().slice(0, 200) ||
                `Request failed with status ${res.status}`;
        console.error('[WritingAnalysis] /api/analyze error:', {
          status: res.status,
          error: serverError,
          payload,
        });
        setErrorMessage(serverError);
        onNotify(serverError);
        return;
      }

      setDraftAnalysis({
        draftId: selectedDraft.id,
        title: selectedDraft.title || 'Untitled',
        excerpt: trimmedContent.slice(0, 600),
        contentType: selectedDraft.content_type,
        analysis: payload,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error calling /api/analyze';
      console.error('[WritingAnalysis] Request error calling /api/analyze:', err);
      setErrorMessage(message);
      onNotify(message);
    } finally {
      setAnalyzing(false);
    }
  }, [selectedDraft, onNotify, setDraftAnalysis]);

  const analysis = activeSavedContext?.analysis ?? null;

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-16">
      {/* Header */}
      <section className="space-y-4 pb-8 border-b border-[var(--border)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs text-[var(--text-muted)]">
              Writing Analysis · Literary Tone & Imagery
            </p>
            <h1 className="font-display text-3xl md:text-4xl tracking-tight text-[var(--text-primary)]">
              Listen to what your draft holds.
            </h1>
            <p className="font-editorial italic text-xl text-[var(--text-secondary)] leading-relaxed">
              Trace the emotional weather, recurring motifs, and resonant lines inside your manuscript.
            </p>
          </div>

          {analysis && (
            <Link to="/studio/mood">
              <Button variant="outline" size="md">
                <Music className="w-4 h-4" />
                <span>Pair in Mood & Music</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </section>

      {/* Draft Selector & Manuscript Preview */}
      {loadingDrafts ? (
        <div className="border border-[var(--border)] p-8 rounded-sm">
          <LiterarySkeleton lines={4} />
        </div>
      ) : drafts.length === 0 ? (
        <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-8 md:p-12 text-center space-y-4">
          <div className="mx-auto w-11 h-11 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--text-muted)]">
            <Feather className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">
              No drafts on your desk yet.
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Write a poem, story, or fragment in the Writing Studio first, then return here to study its tone and imagery.
            </p>
          </div>
          <div className="pt-2">
            <Link to="/studio/writing">
              <Button variant="primary" size="md">
                <PenTool className="w-4 h-4" />
                <span>Open Writing Studio</span>
              </Button>
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Draft Picker */}
            <aside className="lg:col-span-4 border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg text-[var(--text-primary)]">
                  Select a Draft
                </h2>
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {drafts.length}
                </span>
              </div>

              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                {drafts.map((draft) => {
                  const isSelected = selectedDraft?.id === draft.id;
                  const isAnalyzed = Boolean(analysesByDraftId[draft.id]);
                  return (
                    <button
                      key={draft.id}
                      type="button"
                      onClick={() => handleSelectDraft(draft.id)}
                      className={cn(
                        'w-full text-left px-3.5 py-2.5 rounded-sm border transition-colors cursor-pointer space-y-1',
                        isSelected
                          ? 'bg-[var(--bg-primary)] border-[var(--text-primary)]/40 text-[var(--text-primary)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--bg-secondary)]/60 text-[var(--text-secondary)]'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm truncate">
                          {draft.title || 'Untitled'}
                        </span>
                        {isAnalyzed && (
                          <span className="text-[11px] text-[var(--accent-terracotta)] shrink-0">
                            Analyzed
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] capitalize tabular-nums">
                        {draft.content_type} · {draft.word_count} words ·{' '}
                        {formatUpdatedDate(draft.updated_at)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Selected Draft Card + Analyze CTA */}
            <div className="lg:col-span-8 surface-paper border border-[var(--border)] rounded-sm p-6 md:p-8 space-y-6">
              {selectedDraft ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs text-[var(--text-muted)] capitalize tabular-nums">
                        {selectedDraft.content_type} · {selectedDraft.word_count} words
                      </p>
                      <h2 className="font-display text-2xl md:text-3xl text-[var(--text-primary)]">
                        {selectedDraft.title || 'Untitled'}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <Link to={`/studio/writing/${selectedDraft.id}`}>
                        <Button variant="ghost" size="sm">
                          <PenTool className="w-3.5 h-3.5" />
                          <span>Edit Draft</span>
                        </Button>
                      </Link>
                      <Button
                        variant="primary"
                        size="md"
                        loading={analyzing}
                        disabled={selectedDraft.content.trim().length < 10}
                        onClick={() => void handleAnalyze()}
                      >
                        {!analyzing ? <BarChart3 className="w-4 h-4" /> : null}
                        <span>{analyzing ? 'Analyzing...' : analysis ? 'Re-analyze' : 'Analyze'}</span>
                      </Button>
                    </div>
                  </div>

                  {selectedDraft.content.trim().length === 0 ? (
                    <p className="font-editorial italic text-lg text-[var(--text-muted)] py-4">
                      This sheet is still blank. Add a few lines in the Writing Studio before analyzing.
                    </p>
                  ) : (
                    <div className="max-h-56 overflow-y-auto pr-2">
                      <p className="font-literary text-sm md:text-[15px] leading-[1.85] text-[var(--text-secondary)] whitespace-pre-wrap">
                        {selectedDraft.content}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <p className="font-editorial italic text-xl text-[var(--text-secondary)]">
                  Draft not found. Select another manuscript on the left.
                </p>
              )}
            </div>
          </section>

          {/* Loading State */}
          {analyzing && (
            <section
              aria-live="polite"
              className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-10 md:p-14 text-center space-y-4"
            >
              <div className="flex items-center justify-center gap-3">
                <motion.span
                  className="inline-block w-2 h-2 rounded-full bg-[var(--accent-terracotta)]"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                />
                <span className="font-editorial italic text-2xl text-[var(--text-primary)]">
                  Reading between the lines...
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Tracing emotional tone, recurring imagery, and memorable lines.
              </p>
            </section>
          )}

          {/* Error State */}
          {!analyzing && errorMessage && (
            <section className="border border-[var(--border)] bg-[var(--bg-secondary)]/40 rounded-sm p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-xl text-[var(--text-primary)]">
                  Analysis could not be completed
                </h3>
                <p className="text-xs text-[var(--accent-terracotta)]">
                  {errorMessage}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void handleAnalyze()}>
                Try again
              </Button>
            </section>
          )}

          {/* Editorial Breakdown */}
          {!analyzing && !errorMessage && analysis && (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-10 pt-4 border-t border-[var(--border)]"
            >
              {/* Emotional Tone (Large italicized Cormorant Garamond heading) */}
              <div className="space-y-2">
                <p className="text-xs text-[var(--text-muted)]">Emotional Tone</p>
                <h2 className="font-editorial italic text-3xl md:text-5xl leading-tight text-[var(--text-primary)] text-balance">
                  {analysis.emotional_tone}
                </h2>
              </div>

              {/* Themes & Imagery Tag Pills */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-sm p-6 space-y-4">
                  <h3 className="font-display text-lg text-[var(--text-primary)]">
                    Themes
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.primary_themes.map((theme, idx) => (
                      <span
                        key={`${theme}-${idx}`}
                        className="inline-flex items-center px-3.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] text-xs text-[var(--text-secondary)]"
                      >
                        {theme}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-sm p-6 space-y-4">
                  <h3 className="font-display text-lg text-[var(--text-primary)]">
                    Imagery
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.imagery.map((motif, idx) => (
                      <span
                        key={`${motif}-${idx}`}
                        className="inline-flex items-center px-3.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] text-xs text-[var(--text-secondary)]"
                      >
                        {motif}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Memorable Lines */}
              <div className="space-y-5">
                <h3 className="font-display text-2xl text-[var(--text-primary)]">
                  Memorable Lines
                </h3>
                <div className="space-y-4">
                  {analysis.memorable_lines.map((line, idx) => (
                    <blockquote
                      key={`${idx}-${line.slice(0, 20)}`}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/40 px-6 py-4 font-editorial italic text-xl md:text-2xl leading-relaxed text-[var(--text-primary)]"
                    >
                      <span className="text-[var(--accent-primary)] mr-1.5">“</span>
                      {line}
                      <span className="text-[var(--accent-primary)] ml-1">”</span>
                    </blockquote>
                  ))}
                </div>
              </div>

              {/* Constructive Feedback (Muted, supportive tone) */}
              <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/40 rounded-xl p-6 md:p-8 space-y-3">
                <h3 className="font-display text-xl text-[var(--text-primary)]">
                  Constructive Feedback
                </h3>
                <p className="font-literary text-sm md:text-base leading-[1.85] text-[var(--text-secondary)]">
                  {analysis.constructive_feedback}
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)]">
                  <span className="text-xs text-[var(--text-muted)]">
                    Ready to match this piece with sound and social captions?
                  </span>
                  <Link to="/studio/mood">
                    <Button variant="primary" size="sm">
                      <Music className="w-3.5 h-3.5" />
                      <span>Open Mood & Music Studio</span>
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.section>
          )}
        </>
      )}
    </div>
  );
}
