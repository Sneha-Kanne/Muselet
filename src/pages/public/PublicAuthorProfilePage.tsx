import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Layers, Sparkles, User, Users } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';
import { isWorkFeatured, resolveStoredTheme } from '@/src/lib/reading/themes';
import { supabase } from '@/src/lib/supabase/client';
import type { ProfileRow, PublishedWorkRow } from '@/src/lib/supabase/database.types';

interface PublicAuthorProfilePageProps {
  isDark?: boolean;
  onToggleTheme?: () => void;
}

interface CollectionItem {
  id: string;
  title: string;
  description: string | null;
  visibility: string;
}

export function PublicAuthorProfilePage({
  isDark = false,
  onToggleTheme,
}: PublicAuthorProfilePageProps) {
  const { username = '' } = useParams<{ username: string }>();
  const cleanUsername = username.replace(/^@/, '').toLowerCase();

  const [author, setAuthor] = useState<ProfileRow | null>(null);
  const [works, setWorks] = useState<PublishedWorkRow[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [totalReads, setTotalReads] = useState(0);
  const [templatesCount, setTemplatesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client || !cleanUsername) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const loadAuthorProfile = async () => {
      setLoading(true);
      try {
        const { data: profileData } = await client
          .from('profiles')
          .select('*')
          .eq('username', cleanUsername)
          .maybeSingle();

        if (!isMounted || !profileData) {
          setAuthor(null);
          setWorks([]);
          setCollections([]);
          return;
        }

        setAuthor(profileData);

        const [worksRes, collectionsRes, templatesRes] = await Promise.all([
          client
            .from('published_works')
            .select('*')
            .eq('user_id', profileData.id)
            .eq('visibility', 'public')
            .order('created_at', { ascending: false }),
          client
            .from('collections')
            .select('*')
            .eq('owner_id', profileData.id)
            .eq('visibility', 'public')
            .order('created_at', { ascending: false }),
          client
            .from('templates')
            .select('id', { count: 'exact', head: true })
            .eq('creator_id', profileData.id),
        ]);

        if (!isMounted) return;

        const pubWorks = (worksRes.data ?? []).sort((a, b) => {
          const af = isWorkFeatured(a.theme) ? 1 : 0;
          const bf = isWorkFeatured(b.theme) ? 1 : 0;
          return bf - af;
        });
        setWorks(pubWorks);
        setCollections(collectionsRes.data ?? []);
        setTemplatesCount(templatesRes.count ?? 0);

        // Fetch total page views across author's published works
        if (pubWorks.length > 0) {
          const workIds = pubWorks.map((w) => w.id);
          const { count } = await client
            .from('page_views')
            .select('id', { count: 'exact', head: true })
            .in('work_id', workIds);

          if (isMounted) {
            setTotalReads(count ?? 0);
          }
        } else {
          setTotalReads(0);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadAuthorProfile();

    return () => {
      isMounted = false;
    };
  }, [cleanUsername]);

  return (
    <div className="paper-grain min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] px-6 py-8 md:px-10">
      {/* Header */}
      <header className="mx-auto max-w-[960px] flex items-center justify-between gap-4 pb-8 border-b border-[var(--border)]">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="font-display text-lg text-[var(--text-primary)]">
            Muselet
          </span>
        </Link>
        {onToggleTheme ? (
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
        ) : null}
      </header>

      <main className="mx-auto max-w-[960px] py-14">
        {loading ? (
          <LiterarySkeleton lines={6} />
        ) : !author ? (
          <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/45 rounded-sm p-8 md:p-12 max-w-xl space-y-4">
            <p className="text-xs text-[var(--text-muted)]">@{cleanUsername}</p>
            <h1 className="font-display text-3xl text-[var(--text-primary)]">
              Writer profile not found
            </h1>
            <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)]">
              No author has claimed @{cleanUsername} yet.
            </p>
            <div className="pt-2">
              <Link to="/auth/signup">
                <Button variant="primary" size="sm">
                  Claim a handle
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-16">
            {/* Author Profile Hero */}
            <section className="flex flex-col sm:flex-row sm:items-center gap-8 pb-12 border-b border-[var(--border)]">
              <div className="w-24 h-24 rounded-full border border-[var(--border)] bg-[var(--bg-secondary)] overflow-hidden flex items-center justify-center shrink-0">
                {author.avatar_url &&
                (/^https?:\/\//i.test(author.avatar_url) ||
                  /^data:image\/(png|jpe?g|webp);base64,/i.test(author.avatar_url)) ? (
                  <img
                    src={author.avatar_url}
                    alt={author.display_name || author.username}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-[var(--text-muted)]" strokeWidth={1.5} />
                )}
              </div>

              <div className="space-y-3 flex-1">
                <div className="space-y-1">
                  <p className="text-xs text-[var(--text-muted)] font-mono">
                    @{author.username}
                  </p>
                  <h1 className="font-display text-3xl md:text-5xl text-[var(--text-primary)]">
                    {author.display_name || author.username}
                  </h1>
                </div>

                {author.tagline ? (
                  <p className="font-editorial italic text-xl text-[var(--text-secondary)]">
                    {author.tagline}
                  </p>
                ) : null}

                {author.bio ? (
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-2xl font-literary">
                    {author.bio}
                  </p>
                ) : null}

                {/* Stats Row */}
                <div className="flex flex-wrap items-center gap-6 pt-4 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-[var(--text-primary)] tabular-nums">
                      {works.length}
                    </span>
                    <span className="text-[var(--text-muted)]">Works Published</span>
                  </div>
                  <span aria-hidden="true" className="text-[var(--border)]">·</span>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-[var(--text-primary)] tabular-nums">
                      {totalReads}
                    </span>
                    <span className="text-[var(--text-muted)]">Total Reads</span>
                  </div>
                  <span aria-hidden="true" className="text-[var(--border)]">·</span>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-[var(--text-primary)] tabular-nums">
                      {templatesCount}
                    </span>
                    <span className="text-[var(--text-muted)]">Templates Created</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Published Works Grid */}
            <section className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  Published Works
                </h2>
                <span className="text-xs text-[var(--text-muted)] font-mono">
                  {works.length} {works.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>

              {works.length === 0 ? (
                <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/30 rounded-sm p-12 text-center space-y-4">
                  <div className="mx-auto w-12 h-12 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--text-muted)]">
                    <Sparkles className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display text-xl text-[var(--text-primary)]">
                    This writer is currently in their cocoon
                  </h3>
                  <p className="font-literary text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                    No public works have been published yet. Check back soon for new poetry and prose.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {works.map((work) => {
                    const theme = resolveStoredTheme(work.theme);
                    const snippet = work.content.slice(0, 140).trim() + (work.content.length > 140 ? '...' : '');

                    return (
                      <Link
                        key={work.id}
                        to={`/read/${author.username}/${work.slug}`}
                        className="border border-[var(--border)] rounded-sm overflow-hidden flex flex-col justify-between hover:border-[var(--text-muted)] transition-all group"
                        style={{
                          backgroundColor: theme.background,
                          color: theme.textColor,
                        }}
                      >
                        <div className="p-6 md:p-8 space-y-3">
                          <div className="flex items-center justify-between text-xs opacity-75 capitalize font-mono">
                            <span>{work.content_type}</span>
                            <span>Read folio →</span>
                          </div>
                          <h3 className="font-display text-2xl leading-snug group-hover:underline">
                            {work.title}
                          </h3>
                          <p className="font-literary text-sm leading-relaxed opacity-85 line-clamp-3">
                            {snippet}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Collections Section (if any) */}
            {collections.length > 0 ? (
              <section className="space-y-6 pt-6 border-t border-[var(--border)]">
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  Curated Collections
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {collections.map((col) => (
                    <div
                      key={col.id}
                      className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-sm p-6 space-y-2"
                    >
                      <Layers className="w-4 h-4 text-[var(--accent-terracotta)]" />
                      <h3 className="font-display text-xl text-[var(--text-primary)]">
                        {col.title}
                      </h3>
                      {col.description ? (
                        <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)]">
                          {col.description}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
