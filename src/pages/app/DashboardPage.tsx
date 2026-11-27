import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Feather,
  Layout,
  Lightbulb,
  Music,
  PenTool,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { useAuth } from '@/src/hooks/useAuth';
import { supabase } from '@/src/lib/supabase/client';
import type {
  CarouselDesignRow,
  DraftRow,
  PublishedWorkRow,
} from '@/src/lib/supabase/database.types';

const WRITING_PROMPTS: readonly string[] = [
  'Write about an ordinary object on your desk that remembers a season better than you do.',
  'Begin a short scene in the quiet hour right after rain stops against window glass.',
  'Draft four lines around a single vernacular word that refuses direct translation.',
  'Describe a train platform at dusk using only sounds, shadows, and warmth.',
  'Write a letter addressed to a version of yourself who lived in a different city.',
  'Capture the moment two people realize they have been keeping the same secret.',
  'Observe a street corner at 6:00 a.m. before the first shop shutter rises.',
  'Write a poem structured around three colors you noticed before noon today.',
  'Tell the story of a borrowed book that returned with an unfamiliar margin note.',
  'Imagine a room where every unfinished sentence you ever crossed out still lingers.',
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDateShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

interface DashboardPageProps {
  onNotify: (message: string) => void;
}

export function DashboardPage({ onNotify }: DashboardPageProps) {
  const { profile, user } = useAuth();
  const navigate = useNavigate();

  const [promptIndex, setPromptIndex] = useState<number>(
    () => new Date().getDate() % WRITING_PROMPTS.length
  );
  const [recentDrafts, setRecentDrafts] = useState<DraftRow[]>([]);
  const [recentWorks, setRecentWorks] = useState<PublishedWorkRow[]>([]);
  const [recentCarousels, setRecentCarousels] = useState<CarouselDesignRow[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [creatingType, setCreatingType] = useState<'poem' | 'story' | null>(null);

  const displayName =
    profile?.display_name || profile?.username || user?.email?.split('@')[0] || 'Writer';
  const greeting = getTimeGreeting();

  useEffect(() => {
    const client = supabase;
    if (!client || !user) {
      setLoadingData(false);
      return;
    }

    let isMounted = true;

    const loadDashboardData = async () => {
      setLoadingData(true);
      try {
        const [draftsRes, worksRes, carouselsRes] = await Promise.all([
          client
            .from('drafts')
            .select('*')
            .eq('user_id', user.id)
            .eq('status', 'draft')
            .order('updated_at', { ascending: false })
            .limit(5),
          client
            .from('published_works')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(4),
          client
            .from('carousel_designs')
            .select('*')
            .eq('user_id', user.id)
            .order('updated_at', { ascending: false })
            .limit(4),
        ]);

        if (!isMounted) return;

        if (draftsRes.error) {
          onNotify(`Could not load drafts: ${draftsRes.error.message}`);
        } else {
          setRecentDrafts(draftsRes.data ?? []);
        }

        if (!worksRes.error) {
          setRecentWorks(worksRes.data ?? []);
        }

        if (!carouselsRes.error) {
          setRecentCarousels(carouselsRes.data ?? []);
        }
      } finally {
        if (isMounted) setLoadingData(false);
      }
    };

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, [user, onNotify]);

  const handleCreateDraft = async (contentType: 'poem' | 'story') => {
    if (!supabase || !user) {
      onNotify('Please sign in to create a draft.');
      return;
    }

    setCreatingType(contentType);
    try {
      const { data, error } = await supabase
        .from('drafts')
        .insert({
          user_id: user.id,
          title: contentType === 'poem' ? 'Untitled Poem' : 'Untitled Story',
          content: '',
          content_type: contentType,
          word_count: 0,
          status: 'draft',
        })
        .select('id')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to create draft.');
        return;
      }

      navigate(`/studio/writing/${data.id}`);
    } finally {
      setCreatingType(null);
    }
  };

  return (
    <div className="space-y-12">
      {/* Welcome & Rotating Writing Prompt */}
      <section className="pb-10 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="badge badge-brand">Studio</span>
            <p className="text-xs text-[var(--text-muted)]">
              @{profile?.username || 'writer'} · {profile?.tagline || 'Creative Desk'}
            </p>
          </div>
          <h2 className="font-display text-3xl md:text-4xl tracking-tight text-[var(--text-primary)] text-balance">
            {greeting}, {displayName}.
          </h2>
          <div className="space-y-2 pt-1">
            <p className="font-editorial italic text-xl text-[var(--text-secondary)] leading-relaxed">
              “{WRITING_PROMPTS[promptIndex]}”
            </p>
            <button
              type="button"
              onClick={() =>
                setPromptIndex((prev) => (prev + 1) % WRITING_PROMPTS.length)
              }
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Rotate writing prompt</span>
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button
            variant="primary"
            size="md"
            loading={creatingType === 'poem'}
            disabled={creatingType !== null && creatingType !== 'poem'}
            onClick={() => void handleCreateDraft('poem')}
          >
            {creatingType !== 'poem' ? <Feather className="w-4 h-4" /> : null}
            <span>{creatingType === 'poem' ? 'Opening...' : 'New poem'}</span>
          </Button>
          <Button
            variant="secondary"
            size="md"
            loading={creatingType === 'story'}
            disabled={creatingType !== null && creatingType !== 'story'}
            onClick={() => void handleCreateDraft('story')}
          >
            {creatingType !== 'story' ? <PenTool className="w-4 h-4" /> : null}
            <span>{creatingType === 'story' ? 'Opening...' : 'New story'}</span>
          </Button>
          <Link to="/studio/inspiration">
            <Button variant="outline" size="md">
              <Lightbulb className="w-4 h-4" />
              <span>Generate inspiration</span>
            </Button>
          </Link>
        </div>
      </section>

      {/* Recent Drafts (last 5 from Supabase) */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-2xl text-[var(--text-primary)]">
            Recent Drafts
          </h3>
          <Link
            to="/studio/writing"
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
          >
            Open Writing Studio
          </Link>
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="border border-[var(--border)] p-6 rounded-xl">
              <LiterarySkeleton lines={3} />
            </div>
            <div className="border border-[var(--border)] p-6 rounded-xl">
              <LiterarySkeleton lines={3} />
            </div>
            <div className="hidden lg:block border border-[var(--border)] p-6 rounded-xl">
              <LiterarySkeleton lines={3} />
            </div>
          </div>
        ) : recentDrafts.length === 0 ? (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/45 rounded-xl p-8 md:p-10 shadow-2xs">
            <div className="max-w-lg space-y-3">
              <p className="text-xs text-[var(--accent-primary)] font-medium">Drafts</p>
              <h4 className="font-display text-2xl text-[var(--text-primary)]">
                Your desk is freshly cleared.
              </h4>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                You have no saved drafts yet. Start a new poem or short story above
                and your last five manuscripts will appear here.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleCreateDraft('poem')}
                >
                  Start first poem
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCreateDraft('story')}
                >
                  Start first story
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex gap-5 overflow-x-auto pb-2 snap-x">
            {recentDrafts.map((draft) => (
              <Link
                key={draft.id}
                to={`/studio/writing/${draft.id}`}
                className="group min-w-[260px] max-w-[300px] flex-1 snap-start border border-[var(--border)] bg-[var(--bg-secondary)]/50 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-brand)]/50 p-6 rounded-xl transition-all flex flex-col justify-between gap-6 shadow-2xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span className="capitalize">{draft.content_type}</span>
                    <span className="tabular-nums">
                      {formatDateShort(draft.updated_at)}
                    </span>
                  </div>
                  <h4 className="font-display text-lg text-[var(--text-primary)] truncate">
                    {draft.title || 'Untitled'}
                  </h4>
                  <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                    {draft.content.trim() || 'Empty sheet — ready for your first lines.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="tabular-nums">{draft.word_count} words</span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-primary)] group-hover:translate-x-0.5 transition-transform">
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Studio Quick Links */}
      <section className="space-y-5">
        <h3 className="font-display text-2xl text-[var(--text-primary)]">
          Your Studios
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/studio/inspiration', icon: Lightbulb, label: 'Inspiration', desc: 'AI seeds & prompts' },
            { to: '/studio/analysis', icon: BarChart3, label: 'Analysis', desc: 'Writing insights' },
            { to: '/studio/carousel', icon: Layout, label: 'Carousel', desc: '1080×1350 designs' },
            { to: '/studio/mood', icon: Music, label: 'Mood & Music', desc: 'Ambient curation' },
          ].map(({ to, icon: Icon, label, desc }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-brand)]/40 transition-all shadow-2xs"
            >
              <Icon
                className="w-5 h-5 text-[var(--accent-primary)] group-hover:scale-110 transition-transform"
                strokeWidth={1.75}
              />
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
                <p className="text-xs text-[var(--text-muted)]">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Carousels & Published Works Empty/Live Summaries */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
        <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/45 rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6 shadow-2xs">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Carousel Designs</span>
              <Layout className="w-4 h-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
            </div>
            <h4 className="font-display text-xl text-[var(--text-primary)]">
              {recentCarousels.length > 0
                ? `${recentCarousels.length} saved carousel spread${recentCarousels.length === 1 ? '' : 's'}`
                : 'No carousel designs yet'}
            </h4>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {recentCarousels.length > 0
                ? 'Open the Carousel Design Studio to edit slides or export 1080×1350 PNGs.'
                : 'Turn any draft into a 1080×1350 multi-slide spread with custom paper textures and safe-zone guides.'}
            </p>
          </div>
          <div>
            <Link to="/studio/carousel">
              <Button variant="outline" size="sm">
                Open Carousel Studio
              </Button>
            </Link>
          </div>
        </div>

        <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/45 rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6 shadow-2xs">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Published Works</span>
              <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
            </div>
            <h4 className="font-display text-xl text-[var(--text-primary)]">
              {recentWorks.length > 0
                ? `${recentWorks.length} published reading page${recentWorks.length === 1 ? '' : 's'}`
                : 'Nothing published yet'}
            </h4>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {recentWorks.length > 0
                ? `Latest piece: “${recentWorks[0].title}”`
                : 'Publish a finished poem or story to create a shareable reading page with line highlights.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {recentWorks.length > 0 && profile?.username ? (
              <Link to={`/read/${profile.username}/${recentWorks[0].slug}`}>
                <Button variant="outline" size="sm">
                  View Latest Work
                </Button>
              </Link>
            ) : null}
            {profile?.username ? (
              <Link to={`/${profile.username}`}>
                <Button variant="ghost" size="sm">
                  View Author Profile
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
