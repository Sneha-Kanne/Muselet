import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ExternalLink,
  Eye,
  Highlighter,
  PenTool,
  Plus,
  Quote,
  Trash2,
  Edit3,
  X,
} from 'lucide-react';
import { PublishFromReadingModal } from '@/src/components/features/publishing/PublishFromReadingModal';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import type { NotifyPayload } from '@/src/components/ui/Toast';
import { useAuth } from '@/src/hooks/useAuth';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { resolveStoredTheme } from '@/src/lib/reading/themes';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow, PublishedWorkRow } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import type { Visibility } from '@/src/types/muselet';

interface ReadingPagesPageProps {
  onNotify: (payload: NotifyPayload) => void;
}

interface WorkMetrics {
  views: number;
  highlights: number;
  quotes: number;
}

function formatVisibilityLabel(visibility: Visibility): string {
  if (visibility === 'public') return 'Public';
  if (visibility === 'unlisted') return 'Unlisted';
  return 'Private';
}

export function ReadingPagesPage({ onNotify }: ReadingPagesPageProps) {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [works, setWorks] = useState<PublishedWorkRow[]>([]);
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [metricsByWork, setMetricsByWork] = useState<Record<string, WorkMetrics>>({});
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | Visibility>('all');

  // Publish / Edit modal state
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<PublishedWorkRow | null>(null);

  // Unpublish confirmation modal state
  const [unpublishTarget, setUnpublishTarget] = useState<PublishedWorkRow | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);
  const confirmModalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(Boolean(unpublishTarget), confirmModalRef, () => {
    if (!unpublishing) setUnpublishTarget(null);
  });

  const cleanHandle = (profile?.username || 'writer').replace(/^@/, '').toLowerCase();

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [worksRes, draftsRes] = await Promise.all([
        supabase
          .from('published_works')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false }),
        supabase
          .from('drafts')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(50),
      ]);

      const fetchedWorks = worksRes.data ?? [];
      setWorks(fetchedWorks);
      setDrafts(draftsRes.data ?? []);

      if (fetchedWorks.length === 0) {
        setMetricsByWork({});
        return;
      }

      const workIds = fetchedWorks.map((w) => w.id);
      const [viewsRes, highlightsRes, quotesRes] = await Promise.all([
        supabase.from('page_views').select('work_id').in('work_id', workIds),
        supabase.from('line_highlights').select('work_id').in('work_id', workIds),
        supabase.from('quote_shares').select('work_id').in('work_id', workIds),
      ]);

      const nextMetrics: Record<string, WorkMetrics> = {};
      for (const id of workIds) {
        nextMetrics[id] = { views: 0, highlights: 0, quotes: 0 };
      }

      for (const row of viewsRes.data ?? []) {
        if (nextMetrics[row.work_id]) nextMetrics[row.work_id].views += 1;
      }
      for (const row of highlightsRes.data ?? []) {
        if (nextMetrics[row.work_id]) nextMetrics[row.work_id].highlights += 1;
      }
      for (const row of quotesRes.data ?? []) {
        if (nextMetrics[row.work_id]) nextMetrics[row.work_id].quotes += 1;
      }

      setMetricsByWork(nextMetrics);
    } catch (err) {
      console.error('[ReadingPagesPage] Failed to load data:', err);
      onNotify('Unable to load your published works right now.');
    } finally {
      setLoading(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totals = useMemo(() => {
    let views = 0;
    let highlights = 0;
    let quotes = 0;
    for (const work of works) {
      const m = metricsByWork[work.id];
      if (m) {
        views += m.views;
        highlights += m.highlights;
        quotes += m.quotes;
      }
    }
    return {
      works: works.length,
      views,
      highlights,
      quotes,
    };
  }, [works, metricsByWork]);

  const filteredWorks = useMemo(() => {
    if (visibilityFilter === 'all') return works;
    return works.filter((w) => w.visibility === visibilityFilter);
  }, [works, visibilityFilter]);

  const handleOpenPublishModal = () => {
    setEditingWork(null);
    setPublishModalOpen(true);
  };

  const handleOpenEditModal = (work: PublishedWorkRow) => {
    setEditingWork(work);
    setPublishModalOpen(true);
  };

  const handleWorkSaved = (savedWork: PublishedWorkRow, isNew: boolean) => {
    setPublishModalOpen(false);
    setEditingWork(null);
    setWorks((prev) => {
      const exists = prev.some((w) => w.id === savedWork.id);
      if (exists) {
        return prev.map((w) => (w.id === savedWork.id ? savedWork : w));
      }
      return [savedWork, ...prev];
    });
    setMetricsByWork((prev) => ({
      ...prev,
      [savedWork.id]: prev[savedWork.id] ?? { views: 0, highlights: 0, quotes: 0 },
    }));
    onNotify({
      text: isNew ? 'Work published to your reading pages.' : 'Reading page updated.',
      action: {
        label: 'View page',
        onClick: () => navigate(`/read/@${cleanHandle}/${savedWork.slug}`),
      },
    });
  };

  const handleConfirmUnpublish = async () => {
    if (!unpublishTarget || !supabase || !user) return;
    setUnpublishing(true);
    try {
      const { error } = await supabase
        .from('published_works')
        .delete()
        .eq('id', unpublishTarget.id)
        .eq('user_id', user.id);

      if (error) {
        onNotify(error.message || 'Could not unpublish work.');
        return;
      }

      setWorks((prev) => prev.filter((w) => w.id !== unpublishTarget.id));
      setMetricsByWork((prev) => {
        const copy = { ...prev };
        delete copy[unpublishTarget.id];
        return copy;
      });
      onNotify(`Unpublished "${unpublishTarget.title}".`);
      setUnpublishTarget(null);
    } finally {
      setUnpublishing(false);
    }
  };

  const statsCards = [
    {
      label: 'Total Published Works',
      value: totals.works,
      icon: BookOpen,
    },
    {
      label: 'Total Page Views',
      value: totals.views,
      icon: Eye,
    },
    {
      label: 'Total Highlights',
      value: totals.highlights,
      icon: Highlighter,
    },
    {
      label: 'Quote Cards Generated',
      value: totals.quotes,
      icon: Quote,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-3xl md:text-4xl text-[var(--text-primary)] tracking-tight">
            Interactive Reading Pages
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Manage your published works, custom reading themes, reader line highlights, and
            shareable quote cards.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleOpenPublishModal}
          className="shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Publish New Work</span>
        </Button>
      </header>

      {/* Stats Row */}
      <section aria-label="Reading page statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/50 p-5 flex items-start justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
                <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums">
                  {loading ? '—' : stat.value.toLocaleString()}
                </p>
              </div>
              <Icon className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-1" strokeWidth={1.75} />
            </div>
          );
        })}
      </section>

      {/* Main Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 p-6"
            >
              <LiterarySkeleton lines={4} />
            </div>
          ))}
        </div>
      ) : works.length === 0 ? (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 p-10 md:p-14 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--accent-primary)]">
            <BookOpen className="w-5 h-5" strokeWidth={1.6} />
          </div>
          <h3 className="font-display text-2xl text-[var(--text-primary)]">
            No published reading pages yet
          </h3>
          <p className="font-literary text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            You haven&apos;t published any works yet. Go to Writing Studio to create and publish
            your first piece.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link to="/studio/writing">
              <Button variant="primary" size="md">
                <PenTool className="w-4 h-4" />
                <span>Go to Writing Studio</span>
              </Button>
            </Link>
            {drafts.length > 0 ? (
              <Button variant="secondary" size="md" onClick={handleOpenPublishModal}>
                <Plus className="w-4 h-4" />
                <span>Publish Existing Draft</span>
              </Button>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="space-y-5">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/45 p-1">
              {(['all', 'public', 'unlisted', 'private'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setVisibilityFilter(filter)}
                  className={cn(
                    'px-3 py-1.5 text-xs rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap',
                    visibilityFilter === filter
                      ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-medium shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {filter}
                </button>
              ))}
            </div>

            <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
              Showing {filteredWorks.length} of {works.length}
            </p>
          </div>

          {filteredWorks.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/30 p-8 text-center text-sm text-[var(--text-secondary)]">
              No {visibilityFilter} reading pages match this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredWorks.map((work) => {
                const metrics = metricsByWork[work.id] ?? { views: 0, highlights: 0, quotes: 0 };
                const theme = resolveStoredTheme(work.theme);
                const snippet = work.content.replace(/\s+/g, ' ').trim().slice(0, 130);

                return (
                  <article
                    key={work.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/40 p-6 flex flex-col justify-between gap-5 hover:border-[var(--accent-primary)]/45 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-[11px] font-mono">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-sm border uppercase tracking-wider',
                              work.visibility === 'public'
                                ? 'border-[var(--accent-primary)]/40 text-[var(--accent-primary)] bg-[var(--accent-primary)]/8'
                                : work.visibility === 'unlisted'
                                  ? 'border-[var(--border)] text-[var(--text-secondary)] bg-[var(--bg-primary)]/70'
                                  : 'border-[var(--border)] text-[var(--text-muted)] bg-[var(--bg-primary)]/40'
                            )}
                          >
                            {formatVisibilityLabel(work.visibility)}
                          </span>
                          <span className="text-[var(--text-muted)] capitalize">
                            {work.content_type}
                          </span>
                        </div>

                        <div
                          className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] shrink-0"
                          title={`Reading theme: ${theme.name}`}
                        >
                          <span
                            className="w-3 h-3 rounded-sm border"
                            style={{
                              backgroundColor: theme.background,
                              borderColor: theme.borderColor,
                            }}
                            aria-hidden="true"
                          />
                          <span>{theme.name}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="font-display text-2xl text-[var(--text-primary)] leading-snug">
                          {work.title}
                        </h3>
                        <p className="text-xs font-mono text-[var(--text-muted)] truncate">
                          /read/@{cleanHandle}/{work.slug}
                        </p>
                      </div>

                      {snippet ? (
                        <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                          {snippet}
                          {work.content.length > 130 ? '…' : ''}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-4 pt-3 border-t border-[var(--border)]">
                      {/* Clean inline metrics */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span>{metrics.views.toLocaleString()} views</span>
                        </span>
                        <span aria-hidden="true" className="text-[var(--border)]">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Highlighter className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span>{metrics.highlights.toLocaleString()} highlights</span>
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenEditModal(work)}
                          className="whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Button>

                        <Link to={`/read/@${cleanHandle}/${work.slug}`}>
                          <Button type="button" variant="secondary" size="sm" className="whitespace-nowrap">
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View Page</span>
                          </Button>
                        </Link>

                        <Link to="/analytics">
                          <Button type="button" variant="ghost" size="sm" className="whitespace-nowrap">
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>Analytics</span>
                          </Button>
                        </Link>

                        <button
                          type="button"
                          onClick={() => setUnpublishTarget(work)}
                          className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-terracotta)] rounded-md hover:bg-[var(--bg-primary)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Unpublish</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Publish / Edit Modal */}
      {user ? (
        <PublishFromReadingModal
          isOpen={publishModalOpen}
          userId={user.id}
          authorUsername={cleanHandle}
          drafts={drafts}
          editingWork={editingWork}
          onClose={() => {
            setPublishModalOpen(false);
            setEditingWork(null);
          }}
          onSaved={handleWorkSaved}
        />
      ) : null}

      {/* Unpublish Confirmation Modal */}
      {unpublishTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unpublish-confirm-title"
          onClick={() => {
            if (!unpublishing) setUnpublishTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <div
            ref={confirmModalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] p-6 shadow-2xl space-y-4 focus:outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="unpublish-confirm-title" className="font-display text-xl">
                  Unpublish Reading Page?
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  This removes &ldquo;{unpublishTarget.title}&rdquo; from public reading URLs. Your
                  original draft in Writing Studio remains untouched.
                </p>
              </div>
              <button
                type="button"
                disabled={unpublishing}
                onClick={() => setUnpublishTarget(null)}
                aria-label="Cancel unpublish"
                className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={unpublishing}
                onClick={() => setUnpublishTarget(null)}
              >
                Keep Published
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={unpublishing}
                onClick={() => void handleConfirmUnpublish()}
              >
                Unpublish Work
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
