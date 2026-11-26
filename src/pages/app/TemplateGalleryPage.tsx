import React, { useMemo, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Globe, Heart, Lock, Palette, Plus, Sparkles, User } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { useAuth } from '@/src/hooks/useAuth';
import {
  extractCarouselPayloadFromTemplate,
  formatTemplateCategoryLabel,
  TEMPLATE_CATEGORY_OPTIONS,
} from '@/src/lib/carousel/templateStorage';
import { supabase } from '@/src/lib/supabase/client';
import type { TemplateRow } from '@/src/lib/supabase/database.types';
import { useCarouselStore } from '@/src/stores/useCarouselStore';

interface TemplateGalleryPageProps {
  onNotify: (message: string) => void;
}

type CategoryFilter = 'All' | (typeof TEMPLATE_CATEGORY_OPTIONS)[number]['label'];

interface CreatorSummary {
  display_name: string | null;
  username: string;
}

const FALLBACK_TEMPLATES: TemplateRow[] = [
  {
    id: 'fallback-1',
    creator_id: null,
    name: 'October Glass',
    description: 'Warm archival cream with classic Lora serif and terracotta accents.',
    category: 'poetry',
    preview_url: null,
    config: {
      presetId: 'minimalist-poetry',
      dimension: '1080x1350',
      background: '#FAF7F2',
      textColor: '#1F1B16',
      accentColor: '#B8735A',
    },
    is_public: true,
    likes_count: 24,
    uses_count: 89,
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-2',
    creator_id: null,
    name: 'Evening Ink Folio',
    description: 'Deep nocturnal charcoal with candlelit ivory type and muted rose accents.',
    category: 'dark-academia',
    preview_url: null,
    config: {
      presetId: 'dark-academia',
      dimension: '1080x1350',
      background: '#141110',
      textColor: '#F3EDE4',
      accentColor: '#C9A0A0',
    },
    is_public: true,
    likes_count: 42,
    uses_count: 156,
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-3',
    creator_id: null,
    name: 'Aged Sepia',
    description: 'Sepia folio tones with chestnut ink for unhurried narrative reading.',
    category: 'vintage',
    preview_url: null,
    config: {
      presetId: 'vintage-paper',
      dimension: '1080x1350',
      background: '#F3E9D2',
      textColor: '#3A2E24',
      accentColor: '#8C5332',
    },
    is_public: true,
    likes_count: 31,
    uses_count: 74,
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-4',
    creator_id: null,
    name: 'Minimalist Gallery',
    description: 'Crisp gallery white with ink black typography and quiet proportions.',
    category: 'minimalist',
    preview_url: null,
    config: {
      presetId: 'modern-editorial',
      dimension: '1080x1350',
      background: '#FFFFFF',
      textColor: '#171717',
      accentColor: '#785A4A',
    },
    is_public: true,
    likes_count: 18,
    uses_count: 62,
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-5',
    creator_id: null,
    name: 'Romantic Dream',
    description: 'Soft archival rose and parchment tone for lyrical confessionals.',
    category: 'romantic',
    preview_url: null,
    config: {
      presetId: 'romantic-dreamy',
      dimension: '1080x1350',
      background: '#FAF2EC',
      textColor: '#2E221E',
      accentColor: '#A86B5B',
    },
    is_public: true,
    likes_count: 37,
    uses_count: 112,
    created_at: new Date().toISOString(),
  },
  {
    id: 'fallback-6',
    creator_id: null,
    name: 'Monochrome Monograph',
    description: 'High contrast stark editorial layout for punchy short stories.',
    category: 'monochrome',
    preview_url: null,
    config: {
      presetId: 'monochrome',
      dimension: '1080x1350',
      background: '#181818',
      textColor: '#F5F5F5',
      accentColor: '#D4D4D4',
    },
    is_public: true,
    likes_count: 29,
    uses_count: 94,
    created_at: new Date().toISOString(),
  },
];

const CATEGORIES: readonly CategoryFilter[] = [
  'All',
  ...TEMPLATE_CATEGORY_OPTIONS.map((c) => c.label),
];

export function TemplateGalleryPage({ onNotify }: TemplateGalleryPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const setCarouselState = useCarouselStore((s) => s.setCarouselState);
  const addUploadedAsset = useCarouselStore((s) => s.addUploadedAsset);

  const [myTemplates, setMyTemplates] = useState<TemplateRow[]>([]);
  const [communityTemplates, setCommunityTemplates] = useState<TemplateRow[]>([]);
  const [creatorMap, setCreatorMap] = useState<Record<string, CreatorSummary>>({});
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [likedTemplateIds, setLikedTemplateIds] = useState<Set<string>>(new Set());
  const [pendingLikeIds, setPendingLikeIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const client = supabase;
    let isMounted = true;

    const loadTemplates = async () => {
      setLoading(true);
      try {
        if (!client) {
          if (isMounted) {
            setMyTemplates([]);
            setCommunityTemplates(FALLBACK_TEMPLATES);
          }
          return;
        }

        const [publicRes, personalRes, likesRes] = await Promise.all([
          client
            .from('templates')
            .select('*')
            .eq('is_public', true)
            .order('uses_count', { ascending: false }),
          user
            ? client
                .from('templates')
                .select('*')
                .eq('creator_id', user.id)
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [] as TemplateRow[] }),
          user
            ? client.from('template_likes').select('template_id').eq('user_id', user.id)
            : Promise.resolve({ data: [] as Array<{ template_id: string }> }),
        ]);

        if (!isMounted) return;

        const personalRows = (personalRes.data ?? []) as TemplateRow[];
        const publicRows = (publicRes.data ?? []) as TemplateRow[];
        const communityList = publicRows.length > 0 ? publicRows : FALLBACK_TEMPLATES;

        setMyTemplates(personalRows);
        setCommunityTemplates(communityList);

        if (likesRes.data) {
          setLikedTemplateIds(
            new Set((likesRes.data as Array<{ template_id: string }>).map((r) => r.template_id))
          );
        }

        // Load creator display names / usernames for attribution
        const creatorIds = Array.from(
          new Set(
            [...personalRows, ...communityList]
              .map((t) => t.creator_id)
              .filter((id): id is string => Boolean(id))
          )
        );

        if (creatorIds.length > 0) {
          const { data: profilesData } = await client
            .from('profiles')
            .select('id, username, display_name')
            .in('id', creatorIds);

          if (profilesData && isMounted) {
            const nextMap: Record<string, CreatorSummary> = {};
            for (const p of profilesData) {
              nextMap[p.id] = {
                display_name: p.display_name,
                username: p.username,
              };
            }
            setCreatorMap(nextMap);
          }
        }
      } catch {
        if (isMounted) {
          setMyTemplates([]);
          setCommunityTemplates(FALLBACK_TEMPLATES);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadTemplates();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const matchesCategory = (template: TemplateRow): boolean => {
    if (activeCategory === 'All') return true;
    const label = formatTemplateCategoryLabel(template.category).toLowerCase();
    const raw = template.category.toLowerCase();
    const target = activeCategory.toLowerCase();
    return label === target || raw === target.replace(/\s+/g, '-');
  };

  const filteredMyTemplates = useMemo(
    () => myTemplates.filter(matchesCategory),
    [myTemplates, activeCategory]
  );

  const filteredCommunityTemplates = useMemo(
    () => communityTemplates.filter(matchesCategory),
    [communityTemplates, activeCategory]
  );

  const getCreatorName = (template: TemplateRow): string => {
    if (!template.creator_id) return 'Muselet Atelier';
    if (user && template.creator_id === user.id) {
      const profile = creatorMap[template.creator_id];
      return profile?.display_name || (profile?.username ? `@${profile.username}` : 'You');
    }
    const profile = creatorMap[template.creator_id];
    if (!profile) return 'Community Writer';
    return profile.display_name || `@${profile.username}`;
  };

  const updateTemplateInLists = (
    templateId: string,
    updater: (row: TemplateRow) => TemplateRow
  ) => {
    setMyTemplates((prev) => prev.map((t) => (t.id === templateId ? updater(t) : t)));
    setCommunityTemplates((prev) => prev.map((t) => (t.id === templateId ? updater(t) : t)));
  };

  const handleLikeTemplate = async (template: TemplateRow) => {
    const client = supabase;
    if (!client || !user) {
      onNotify('Sign in to like templates');
      return;
    }

    if (template.id.startsWith('fallback-')) {
      onNotify('Save your own custom templates to like and collect them!');
      return;
    }

    if (pendingLikeIds.has(template.id)) return;

    const isLiked = likedTemplateIds.has(template.id);
    const prevLiked = new Set(likedTemplateIds);
    const nextLiked = new Set(likedTemplateIds);
    const nextCount = Math.max(0, template.likes_count + (isLiked ? -1 : 1));

    setPendingLikeIds((prev) => new Set(prev).add(template.id));

    if (isLiked) nextLiked.delete(template.id);
    else nextLiked.add(template.id);

    setLikedTemplateIds(nextLiked);
    updateTemplateInLists(template.id, (t) => ({ ...t, likes_count: nextCount }));

    try {
      const { error } = isLiked
        ? await client
            .from('template_likes')
            .delete()
            .eq('user_id', user.id)
            .eq('template_id', template.id)
        : await client
            .from('template_likes')
            .insert({ user_id: user.id, template_id: template.id });

      if (error) throw error;

      // Sync denormalized likes_count on templates table best-effort
      await client
        .from('templates')
        .update({ likes_count: nextCount })
        .eq('id', template.id);
    } catch (err) {
      console.error('[TemplateGalleryPage] Failed to update template like:', err);
      setLikedTemplateIds(prevLiked);
      updateTemplateInLists(template.id, (t) => ({
        ...t,
        likes_count: template.likes_count,
      }));
      const reason = err instanceof Error ? err.message : 'Unable to save like right now.';
      onNotify(`Could not update template like: ${reason}`);
    } finally {
      setPendingLikeIds((prev) => {
        const next = new Set(prev);
        next.delete(template.id);
        return next;
      });
    }
  };

  const handleUseTemplate = async (template: TemplateRow) => {
    const payload = extractCarouselPayloadFromTemplate(template);

    setCarouselState({
      slides: payload.slides,
      settings: payload.settings,
      designId: null,
    });

    if (payload.uploadedAssets.length > 0) {
      const existingUrls = new Set(
        useCarouselStore.getState().uploadedAssets.map((a) => a.url)
      );
      for (const asset of payload.uploadedAssets) {
        if (!existingUrls.has(asset.url)) {
          addUploadedAsset(asset);
        }
      }
    }

    // Increment uses_count in database for saved DB templates
    if (supabase && !template.id.startsWith('fallback-')) {
      const nextUses = (template.uses_count ?? 0) + 1;
      updateTemplateInLists(template.id, (t) => ({ ...t, uses_count: nextUses }));
      void supabase
        .from('templates')
        .update({ uses_count: nextUses })
        .eq('id', template.id)
        .then(({ error }) => {
          if (error) {
            console.warn('[TemplateGalleryPage] Could not increment uses_count:', error.message);
          }
        });
    }

    onNotify('Template applied! Customize it to make it yours.');
    navigate('/studio/carousel');
  };

  const renderTemplateCard = (template: TemplateRow, showVisibilityBadge = false) => {
    const config = (template.config as Record<string, unknown>) || {};
    const bg = (config.background as string) || '#FAF7F2';
    const txt = (config.textColor as string) || '#1F1B16';
    const accent = (config.accentColor as string) || '#B07D85';
    const isLiked = likedTemplateIds.has(template.id);
    const categoryLabel = formatTemplateCategoryLabel(template.category);
    const creatorName = getCreatorName(template);

    return (
      <motion.div
        key={`${showVisibilityBadge ? 'my' : 'comm'}-${template.id}`}
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
        className="border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--bg-secondary)]/30 hover:border-[var(--accent-primary)] transition-all flex flex-col justify-between shadow-sm group"
      >
        {/* Preview Thumbnail (300x375 PNG or Styled Slide Miniature) */}
        <div
          className="relative aspect-[4/5] w-full overflow-hidden flex flex-col justify-between"
          style={template.preview_url ? undefined : { backgroundColor: bg, color: txt }}
        >
          {template.preview_url ? (
            <img
              src={template.preview_url}
              alt={`${template.name} template preview`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="p-6 flex flex-col justify-between h-full">
              <div className="space-y-1.5 pr-12">
                <span
                  className="inline-block text-[10px] uppercase tracking-wider font-mono px-2 py-0.5 rounded-sm bg-black/10"
                  style={{ color: accent }}
                >
                  {categoryLabel}
                </span>
                <h3 className="font-display text-2xl leading-tight text-balance">
                  {template.name}
                </h3>
              </div>
              <p className="font-literary text-xs line-clamp-3 opacity-85">
                {template.description || 'Editorial carousel spread ready to customize.'}
              </p>
            </div>
          )}

          {/* Category + Visibility Overlay Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-68px)]">
            {template.preview_url && (
              <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-white text-[10px] font-mono uppercase tracking-wider">
                {categoryLabel}
              </span>
            )}
            {showVisibilityBadge && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-white text-[10px] font-mono">
                {template.is_public ? (
                  <>
                    <Globe className="w-2.5 h-2.5" />
                    <span>Public</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-2.5 h-2.5" />
                    <span>Private</span>
                  </>
                )}
              </span>
            )}
          </div>

          {/* Like Button */}
          <div className="absolute top-3 right-3">
            <button
              type="button"
              disabled={pendingLikeIds.has(template.id)}
              onClick={() => void handleLikeTemplate(template)}
              aria-label={`Like template ${template.name}`}
              aria-pressed={isLiked}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/35 hover:bg-black/55 text-white backdrop-blur-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Heart
                className={`w-4 h-4 ${
                  isLiked ? 'fill-[var(--accent-brand)] text-[var(--accent-brand)]' : 'text-white'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Card Footer: Name, Creator, Category Badge, Counts, Use Template CTA */}
        <div className="p-4 border-t border-[var(--border)] bg-[var(--bg-primary)] space-y-3">
          <div className="space-y-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg text-[var(--text-primary)] leading-snug line-clamp-1">
                {template.name}
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--bg-secondary)]/60 text-[var(--text-secondary)] shrink-0">
                {categoryLabel}
              </span>
            </div>
            <p className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <User className="w-3 h-3 shrink-0" />
              <span className="truncate">{creatorName}</span>
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)]/70">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
              <span>{template.likes_count} likes</span>
              <span aria-hidden="true">·</span>
              <span>{template.uses_count} uses</span>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleUseTemplate(template)}
              className="shrink-0"
            >
              <span>Use Template</span>
            </Button>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="space-y-10 pb-14"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Palette className="w-3.5 h-3.5 text-[var(--accent-terracotta)]" />
            <span>Curated Market</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl text-[var(--text-primary)] text-balance">
            Template Gallery
          </h1>
          <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            Browse personal and community carousel templates. Apply any design to load all slides, typography, and custom assets into Carousel Studio.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/studio/carousel')}
          className="shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Design New Template</span>
        </Button>
      </div>

      {/* Category Filter Bar */}
      <div
        role="group"
        aria-label="Template categories"
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] w-fit max-w-full shadow-xs"
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`min-h-[36px] px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-medium shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LiterarySkeleton lines={8} />
      ) : (
        <div className="space-y-12">
          {/* 1. MY TEMPLATES SECTION */}
          {user && (
            <section className="space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-[var(--text-primary)]">
                    My Templates
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Your personal and published carousel designs.
                  </p>
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  {filteredMyTemplates.length} templates
                </span>
              </div>

              {filteredMyTemplates.length === 0 ? (
                <div className="border border-dashed border-[var(--border)] bg-[var(--bg-secondary)]/20 rounded-xl p-8 text-center space-y-3">
                  <p className="font-editorial italic text-lg text-[var(--text-primary)]">
                    {activeCategory === 'All'
                      ? 'You have not saved any custom templates yet.'
                      : `No personal templates in ${activeCategory}.`}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                    Open Carousel Studio and click “Save as Template” to capture your slide deck, typography, and custom images.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/studio/carousel')}
                  >
                    Open Carousel Studio
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMyTemplates.map((tpl) => renderTemplateCard(tpl, true))}
                </div>
              )}
            </section>
          )}

          {/* 2. COMMUNITY TEMPLATES SECTION */}
          <section className="space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl text-[var(--text-primary)]">
                  Community Templates
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Public literary carousel designs shared by Muselet writers.
                </p>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {filteredCommunityTemplates.length} templates
              </span>
            </div>

            {filteredCommunityTemplates.length === 0 ? (
              <div className="border border-[var(--border)] bg-[var(--bg-secondary)]/35 rounded-xl p-12 text-center space-y-4 shadow-sm">
                <div className="mx-auto w-12 h-12 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--text-muted)]">
                  <Sparkles className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <h3 className="font-display text-xl text-[var(--text-primary)]">
                  No community templates found in {activeCategory}
                </h3>
                <p className="font-literary text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Try switching to another category or explore all available templates.
                </p>
                <div className="pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveCategory('All')}
                  >
                    Show All Templates
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCommunityTemplates.map((tpl) => renderTemplateCard(tpl, false))}
              </div>
            )}
          </section>
        </div>
      )}
    </motion.div>
  );
}
