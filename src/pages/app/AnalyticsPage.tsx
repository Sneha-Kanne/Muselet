import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BarChart3, BookOpen, Eye, Highlighter, Quote, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';

interface AnalyticsPageProps {
  onNotify: (message: string) => void;
}

interface WorkAnalyticItem {
  id: string;
  title: string;
  slug: string;
  content_type: string;
  view_count: number;
}

interface HighlightItem {
  id: string;
  line_text: string;
  work_title: string;
}

export function AnalyticsPage({ onNotify }: AnalyticsPageProps) {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [totalViews, setTotalViews] = useState(0);
  const [uniqueReaders, setUniqueReaders] = useState(0);
  const [totalHighlights, setTotalHighlights] = useState(0);
  const [quoteCardsCount, setQuoteCardsCount] = useState(0);
  const [topWorks, setTopWorks] = useState<WorkAnalyticItem[]>([]);
  const [topHighlights, setTopHighlights] = useState<HighlightItem[]>([]);

  useEffect(() => {
    const client = supabase;
    if (!client || !user) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const loadAnalytics = async () => {
      setLoading(true);
      try {
        const { data: worksData } = await client
          .from('published_works')
          .select('id, title, slug, content_type')
          .eq('user_id', user.id);

        if (!isMounted) return;
        const works = worksData ?? [];
        const workIds = works.map((w) => w.id);

        if (workIds.length === 0) {
          setTotalViews(0);
          setUniqueReaders(0);
          setTotalHighlights(0);
          setQuoteCardsCount(0);
          setTopWorks([]);
          setTopHighlights([]);
          setLoading(false);
          return;
        }

        const [viewsRes, highlightsRes, sharesRes] = await Promise.all([
          client.from('page_views').select('id, work_id, viewer_id').in('work_id', workIds),
          client.from('line_highlights').select('id, work_id, line_text').in('work_id', workIds),
          client.from('quote_shares').select('id, work_id').in('work_id', workIds),
        ]);

        if (!isMounted) return;

        const views = viewsRes.data ?? [];
        const highlights = highlightsRes.data ?? [];
        const shares = sharesRes.data ?? [];

        setTotalViews(views.length);

        const uniqueViewers = new Set(
          views.map((v) => v.viewer_id).filter((vid): vid is string => Boolean(vid))
        );
        setUniqueReaders(uniqueViewers.size);
        setTotalHighlights(highlights.length);
        setQuoteCardsCount(shares.length);

        const viewCountMap = new Map<string, number>();
        for (const v of views) {
          viewCountMap.set(v.work_id, (viewCountMap.get(v.work_id) ?? 0) + 1);
        }

        const worksWithViews: WorkAnalyticItem[] = works
          .map((w) => ({
            ...w,
            view_count: viewCountMap.get(w.id) ?? 0,
          }))
          .sort((a, b) => b.view_count - a.view_count);

        setTopWorks(worksWithViews);

        const workTitleMap = new Map(works.map((w) => [w.id, w.title]));
        const formattedHighlights: HighlightItem[] = highlights.slice(0, 5).map((h) => ({
          id: h.id,
          line_text: h.line_text,
          work_title: workTitleMap.get(h.work_id) ?? 'Untitled work',
        }));

        setTopHighlights(formattedHighlights);
      } catch (err) {
        console.error('[AnalyticsPage] Error loading metrics:', err);
        onNotify('Could not load analytics metrics.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadAnalytics();

    return () => {
      isMounted = false;
    };
  }, [user, onNotify]);

  const maxWorkViews = Math.max(1, ...topWorks.map((w) => w.view_count));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="space-y-10"
    >
      {/* Header */}
      <div className="space-y-3 pb-6 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <TrendingUp className="w-3.5 h-3.5 text-[var(--accent-terracotta)]" />
          <span>Reader Engagement</span>
        </div>
        <h1 className="font-display text-3xl md:text-4xl text-[var(--text-primary)] text-balance">
          Creator Analytics
        </h1>
        <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Real-time insights across your published folios, reader line highlights, and quote card distributions.
        </p>
      </div>

      {loading ? (
        <LiterarySkeleton lines={6} />
      ) : (
        <>
          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-xl p-6 space-y-2 shadow-sm">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-xs font-mono uppercase tracking-wider">Total Page Views</span>
                <Eye className="w-4 h-4 text-[var(--accent-terracotta)]" />
              </div>
              <p className="font-display text-4xl tabular-nums text-[var(--text-primary)]">
                {totalViews}
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-xl p-6 space-y-2 shadow-sm">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-xs font-mono uppercase tracking-wider">Unique Readers</span>
                <Users className="w-4 h-4 text-[var(--accent-terracotta)]" />
              </div>
              <p className="font-display text-4xl tabular-nums text-[var(--text-primary)]">
                {uniqueReaders}
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-xl p-6 space-y-2 shadow-sm">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-xs font-mono uppercase tracking-wider">Line Highlights</span>
                <Highlighter className="w-4 h-4 text-[var(--accent-terracotta)]" />
              </div>
              <p className="font-display text-4xl tabular-nums text-[var(--text-primary)]">
                {totalHighlights}
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-xl p-6 space-y-2 shadow-sm">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-xs font-mono uppercase tracking-wider">Quote Cards</span>
                <Quote className="w-4 h-4 text-[var(--accent-terracotta)]" />
              </div>
              <p className="font-display text-4xl tabular-nums text-[var(--text-primary)]">
                {quoteCardsCount}
              </p>
            </div>
          </div>

          {/* Two-Column Grid: Top Works & Most Highlighted Lines */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Top Works */}
            <div className="border border-[var(--border)] rounded-xl p-6 md:p-8 space-y-6 bg-[var(--bg-secondary)]/20 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-[var(--text-primary)]">
                  Top Published Works
                </h3>
                <span className="text-xs text-[var(--text-muted)] font-mono">Sorted by views</span>
              </div>

              {topWorks.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <BookOpen className="w-8 h-8 mx-auto text-[var(--text-muted)]" strokeWidth={1.5} />
                  <p className="font-literary text-sm text-[var(--text-secondary)]">
                    No published works yet. Publish a draft to track readership.
                  </p>
                  <div className="pt-2">
                    <Link to="/studio/writing">
                      <Button variant="outline" size="sm">
                        Go to Writing Studio
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {topWorks.map((work) => {
                    const pct = Math.round((work.view_count / maxWorkViews) * 100);
                    const handle = profile?.username || 'writer';
                    return (
                      <div key={work.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-4 text-xs">
                          <Link
                            to={`/read/@${handle}/${work.slug}`}
                            className="font-medium text-[var(--text-primary)] hover:underline truncate"
                          >
                            {work.title}
                          </Link>
                          <span className="font-mono text-[var(--text-muted)] shrink-0">
                            {work.view_count} views
                          </span>
                        </div>
                        <div
                          className="h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full bg-[var(--accent-terracotta)] transition-all duration-500"
                            style={{ width: `${Math.max(6, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Most Highlighted Lines */}
            <div className="border border-[var(--border)] rounded-xl p-6 md:p-8 space-y-6 bg-[var(--bg-secondary)]/20 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-[var(--text-primary)]">
                  Most Highlighted Lines
                </h3>
                <span className="text-xs text-[var(--text-muted)] font-mono">Reader Resonance</span>
              </div>

              {topHighlights.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <BarChart3 className="w-8 h-8 mx-auto text-[var(--text-muted)]" strokeWidth={1.5} />
                  <p className="font-literary text-sm text-[var(--text-secondary)]">
                    No highlights recorded yet. Reader highlights appear here as readers engage with your texts.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topHighlights.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] space-y-2 shadow-2xs"
                    >
                      <p className="font-literary italic text-sm text-[var(--text-primary)] leading-relaxed">
                        “{item.line_text}”
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] font-mono">
                        From: {item.work_title}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
