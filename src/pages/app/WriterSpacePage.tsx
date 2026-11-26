import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Edit3,
  ExternalLink,
  FolderPlus,
  Globe,
  Instagram,
  Layers,
  Layout,
  Link2,
  Lock,
  Palette,
  PenTool,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Twitter,
  Upload,
  User,
  X,
} from 'lucide-react';
import { PublishFromReadingModal } from '@/src/components/features/publishing/PublishFromReadingModal';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import type { NotifyPayload } from '@/src/components/ui/Toast';
import { useAuth } from '@/src/hooks/useAuth';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { isWorkFeatured, resolveStoredTheme } from '@/src/lib/reading/themes';
import { supabase } from '@/src/lib/supabase/client';
import type {
  CollectionItemRow,
  CollectionRow,
  DraftRow,
  Json,
  PublishedWorkRow,
  TemplateRow,
} from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import { extractCarouselPayloadFromTemplate } from '@/src/lib/carousel/templateStorage';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { CarouselSlideData, CarouselStylePresetId } from '@/src/types/carousel';

interface WriterSpacePageProps {
  onNotify: (payload: NotifyPayload) => void;
}

type SpaceTab = 'works' | 'collections' | 'templates' | 'settings';

function getSafeAvatarSrc(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^data:image\/(png|jpe?g|webp);base64,/i.test(url)) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return url;
    return null;
  } catch {
    return null;
  }
}

function normalizeUrlHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function normalizeTwitterHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@/, '');
  return `https://x.com/${handle}`;
}

function normalizeInstagramHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@/, '');
  return `https://instagram.com/${handle}`;
}

async function compressAvatarToDataUrl(file: File): Promise<string> {
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not load image file.'));
      el.src = rawUrl;
    });
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const minDim = Math.min(img.width, img.height);
    const sx = (img.width - minDim) / 2;
    const sy = (img.height - minDim) / 2;
    ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.86);
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

export function WriterSpacePage({ onNotify }: WriterSpacePageProps) {
  const { user, profile, setProfileState } = useAuth();
  const navigate = useNavigate();

  const carouselSlides = useCarouselStore((s) => s.slides);
  const carouselSettings = useCarouselStore((s) => s.settings);
  const setCarouselState = useCarouselStore((s) => s.setCarouselState);

  const [activeTab, setActiveTab] = useState<SpaceTab>('works');
  const [loading, setLoading] = useState(true);

  const [works, setWorks] = useState<PublishedWorkRow[]>([]);
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [totalReads, setTotalReads] = useState(0);
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [collectionItems, setCollectionItems] = useState<CollectionItemRow[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);

  // Works modals / actions
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<PublishedWorkRow | null>(null);
  const [unpublishTarget, setUnpublishTarget] = useState<PublishedWorkRow | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);
  const [featuringId, setFeaturingId] = useState<string | null>(null);

  // Collections modals
  const [createCollectionOpen, setCreateCollectionOpen] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColVisibility, setNewColVisibility] = useState<'public' | 'private'>('public');
  const [savingCollection, setSavingCollection] = useState(false);

  const [activeCollection, setActiveCollection] = useState<CollectionRow | null>(null);
  const [editColTitle, setEditColTitle] = useState('');
  const [editColDesc, setEditColDesc] = useState('');
  const [editColVisibility, setEditColVisibility] = useState<'public' | 'private'>('public');
  const [updatingCollection, setUpdatingCollection] = useState(false);
  const [confirmDeleteCol, setConfirmDeleteCol] = useState(false);

  // Templates modals
  const [createTemplateOpen, setCreateTemplateOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplCategory, setTplCategory] = useState('poetry');
  const [tplPublic, setTplPublic] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [confirmDeleteTemplateId, setConfirmDeleteTemplateId] = useState<string | null>(null);

  // Settings form state
  const existingSocial = useMemo(() => {
    if (!profile?.social_links || typeof profile.social_links !== 'object' || Array.isArray(profile.social_links)) {
      return { twitter: '', instagram: '', website: '' };
    }
    const raw = profile.social_links as Record<string, unknown>;
    return {
      twitter: typeof raw.twitter === 'string' ? raw.twitter : '',
      instagram: typeof raw.instagram === 'string' ? raw.instagram : '',
      website: typeof raw.website === 'string' ? raw.website : '',
    };
  }, [profile]);

  const [displayNameInput, setDisplayNameInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [taglineInput, setTaglineInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [twitterInput, setTwitterInput] = useState('');
  const [instagramInput, setInstagramInput] = useState('');
  const [websiteInput, setWebsiteInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const unpublishRef = useRef<HTMLDivElement | null>(null);
  const createColRef = useRef<HTMLDivElement | null>(null);
  const editColRef = useRef<HTMLDivElement | null>(null);
  const createTplRef = useRef<HTMLDivElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  useModalFocusTrap(Boolean(unpublishTarget), unpublishRef, () => {
    if (!unpublishing) setUnpublishTarget(null);
  });
  useModalFocusTrap(createCollectionOpen, createColRef, () => {
    if (!savingCollection) setCreateCollectionOpen(false);
  });
  useModalFocusTrap(Boolean(activeCollection), editColRef, () => {
    if (!updatingCollection) setActiveCollection(null);
  });
  useModalFocusTrap(createTemplateOpen, createTplRef, () => {
    if (!savingTemplate) setCreateTemplateOpen(false);
  });

  useEffect(() => {
    if (!profile) return;
    setDisplayNameInput(profile.display_name ?? '');
    setUsernameInput(profile.username ?? '');
    setTaglineInput(profile.tagline ?? '');
    setBioInput(profile.bio ?? '');
    setAvatarUrlInput(profile.avatar_url ?? '');
    setTwitterInput(existingSocial.twitter);
    setInstagramInput(existingSocial.instagram);
    setWebsiteInput(existingSocial.website);
  }, [profile, existingSocial]);

  const loadWorkspaceData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [worksRes, draftsRes, colsRes, tplsRes] = await Promise.all([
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
        supabase
          .from('collections')
          .select('*')
          .eq('owner_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('templates')
          .select('*')
          .eq('creator_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      const fetchedWorks = worksRes.data ?? [];
      const fetchedCols = colsRes.data ?? [];
      setWorks(fetchedWorks);
      setDrafts(draftsRes.data ?? []);
      setCollections(fetchedCols);
      setTemplates(tplsRes.data ?? []);

      if (fetchedWorks.length > 0) {
        const workIds = fetchedWorks.map((w) => w.id);
        const { count } = await supabase
          .from('page_views')
          .select('id', { count: 'exact', head: true })
          .in('work_id', workIds);
        setTotalReads(count ?? 0);
      } else {
        setTotalReads(0);
      }

      if (fetchedCols.length > 0) {
        const colIds = fetchedCols.map((c) => c.id);
        const { data: itemsData } = await supabase
          .from('collection_items')
          .select('*')
          .in('collection_id', colIds)
          .order('order_index', { ascending: true });
        setCollectionItems(itemsData ?? []);
      } else {
        setCollectionItems([]);
      }
    } catch (err) {
      console.error('[WriterSpacePage] Failed to load:', err);
      onNotify('Unable to load Writer Space data.');
    } finally {
      setLoading(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Sort works so featured items appear first, preserving recent order within groups
  const sortedWorks = useMemo(() => {
    return [...works].sort((a, b) => {
      const aFeat = isWorkFeatured(a.theme) ? 1 : 0;
      const bFeat = isWorkFeatured(b.theme) ? 1 : 0;
      if (aFeat !== bFeat) return bFeat - aFeat;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [works]);

  const cleanHandle = (profile?.username || user?.email?.split('@')[0] || 'writer')
    .replace(/^@/, '')
    .toLowerCase();
  const displayName = profile?.display_name || cleanHandle;
  const safeAvatar = getSafeAvatarSrc(profile?.avatar_url);

  // Toggle "Feature Work" persisted inside published_works.theme JSON
  const handleToggleFeatured = async (work: PublishedWorkRow) => {
    if (!supabase || !user || featuringId) return;
    setFeaturingId(work.id);
    const nextFeatured = !isWorkFeatured(work.theme);
    const resolvedTheme = resolveStoredTheme(work.theme);
    const currentRaw =
      work.theme && typeof work.theme === 'object' && !Array.isArray(work.theme)
        ? (work.theme as Record<string, unknown>)
        : {};

    const nextThemePayload: Json = {
      id: resolvedTheme.id,
      name: resolvedTheme.name,
      background: resolvedTheme.background,
      surface: resolvedTheme.surface,
      textColor: resolvedTheme.textColor,
      secondaryColor: resolvedTheme.secondaryColor,
      mutedColor: resolvedTheme.mutedColor,
      borderColor: resolvedTheme.borderColor,
      accentColor: resolvedTheme.accentColor,
      highlightBg: resolvedTheme.highlightBg,
      fontFamily: resolvedTheme.fontFamily,
      isDark: resolvedTheme.isDark,
      ...currentRaw,
      featured: nextFeatured,
    };

    try {
      const { data, error } = await supabase
        .from('published_works')
        .update({ theme: nextThemePayload })
        .eq('id', work.id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to update featured status.');
        return;
      }

      setWorks((prev) => prev.map((w) => (w.id === data.id ? data : w)));
      onNotify(
        nextFeatured
          ? `Pinned "${work.title}" to top of Writer's Space.`
          : `Unpinned "${work.title}".`
      );
    } finally {
      setFeaturingId(null);
    }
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
      setCollectionItems((prev) => prev.filter((ci) => ci.work_id !== unpublishTarget.id));
      onNotify(`Unpublished "${unpublishTarget.title}".`);
      setUnpublishTarget(null);
    } finally {
      setUnpublishing(false);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const title = newColTitle.trim();
    if (!title) {
      onNotify('Please enter a collection title.');
      return;
    }

    setSavingCollection(true);
    try {
      const { data, error } = await supabase
        .from('collections')
        .insert({
          owner_id: user.id,
          title,
          description: newColDesc.trim() || null,
          visibility: newColVisibility,
        })
        .select('*')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to create collection.');
        return;
      }

      setCollections((prev) => [data, ...prev]);
      setCreateCollectionOpen(false);
      setNewColTitle('');
      setNewColDesc('');
      setNewColVisibility('public');
      onNotify(`Collection "${data.title}" created.`);
    } finally {
      setSavingCollection(false);
    }
  };

  const openCollectionEditor = (col: CollectionRow) => {
    setActiveCollection(col);
    setEditColTitle(col.title);
    setEditColDesc(col.description ?? '');
    setEditColVisibility(col.visibility);
    setConfirmDeleteCol(false);
  };

  const handleSaveCollectionMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection || !supabase || !user) return;
    const title = editColTitle.trim();
    if (!title) {
      onNotify('Collection title cannot be empty.');
      return;
    }
    setUpdatingCollection(true);
    try {
      const { data, error } = await supabase
        .from('collections')
        .update({
          title,
          description: editColDesc.trim() || null,
          visibility: editColVisibility,
        })
        .eq('id', activeCollection.id)
        .eq('owner_id', user.id)
        .select('*')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to save collection.');
        return;
      }

      setCollections((prev) => prev.map((c) => (c.id === data.id ? data : c)));
      setActiveCollection(data);
      onNotify('Collection details updated.');
    } finally {
      setUpdatingCollection(false);
    }
  };

  const handleToggleWorkInCollection = async (work: PublishedWorkRow) => {
    if (!activeCollection || !supabase || !user) return;
    const existing = collectionItems.find(
      (ci) => ci.collection_id === activeCollection.id && ci.work_id === work.id
    );

    if (existing) {
      const { error } = await supabase.from('collection_items').delete().eq('id', existing.id);
      if (error) {
        onNotify(error.message || 'Unable to remove work from collection.');
        return;
      }
      setCollectionItems((prev) => prev.filter((ci) => ci.id !== existing.id));
    } else {
      const orderIndex = collectionItems.filter(
        (ci) => ci.collection_id === activeCollection.id
      ).length;
      const { data, error } = await supabase
        .from('collection_items')
        .insert({
          collection_id: activeCollection.id,
          work_id: work.id,
          contributor_id: user.id,
          order_index: orderIndex,
        })
        .select('*')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to add work to collection.');
        return;
      }
      setCollectionItems((prev) => [...prev, data]);
    }
  };

  const handleDeleteCollection = async () => {
    if (!activeCollection || !supabase || !user) return;
    setUpdatingCollection(true);
    try {
      const { error } = await supabase
        .from('collections')
        .delete()
        .eq('id', activeCollection.id)
        .eq('owner_id', user.id);

      if (error) {
        onNotify(error.message || 'Unable to delete collection.');
        return;
      }

      setCollections((prev) => prev.filter((c) => c.id !== activeCollection.id));
      setCollectionItems((prev) => prev.filter((ci) => ci.collection_id !== activeCollection.id));
      onNotify(`Deleted collection "${activeCollection.title}".`);
      setActiveCollection(null);
    } finally {
      setUpdatingCollection(false);
    }
  };

  const handleCreateTemplateFromCarousel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const name = tplName.trim();
    if (!name) {
      onNotify('Please give your template a name.');
      return;
    }

    setSavingTemplate(true);
    try {
      const firstSlide = carouselSlides[0];
      const bg =
        firstSlide?.background?.value ?? '#FBF8F6';
      const firstTextEl = firstSlide?.elements?.find((el) => el.type === 'text');
      const textColor = firstTextEl?.styles?.color ?? '#1E1719';

      const configPayload: Json = {
        presetId: carouselSettings.presetId,
        dimension: carouselSettings.dimension,
        background: bg,
        textColor,
        accentColor: '#B07D85',
        slides: JSON.parse(JSON.stringify(carouselSlides)) as Json,
        settings: JSON.parse(JSON.stringify(carouselSettings)) as Json,
      };

      const { data, error } = await supabase
        .from('templates')
        .insert({
          creator_id: user.id,
          name,
          description: tplDesc.trim() || null,
          category: tplCategory,
          config: configPayload,
          is_public: tplPublic,
        })
        .select('*')
        .single();

      if (error || !data) {
        onNotify(error?.message || 'Unable to save template.');
        return;
      }

      setTemplates((prev) => [data, ...prev]);
      setCreateTemplateOpen(false);
      setTplName('');
      setTplDesc('');
      setTplCategory('poetry');
      setTplPublic(false);
      onNotify(`Saved template "${data.name}".`);
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleLoadTemplateIntoStudio = (tpl: TemplateRow) => {
    const payload = extractCarouselPayloadFromTemplate(tpl);
    setCarouselState({
      slides: payload.slides,
      settings: payload.settings,
      designId: null,
    });

    if (supabase && !tpl.id.startsWith('fallback-')) {
      const nextUses = (tpl.uses_count ?? 0) + 1;
      setTemplates((prev) =>
        prev.map((row) => (row.id === tpl.id ? { ...row, uses_count: nextUses } : row))
      );
      void supabase
        .from('templates')
        .update({ uses_count: nextUses })
        .eq('id', tpl.id);
    }

    onNotify('Template applied! Customize it to make it yours.');
    navigate('/studio/carousel');
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('templates')
      .delete()
      .eq('id', templateId)
      .eq('creator_id', user.id);

    if (error) {
      onNotify(error.message || 'Could not delete template.');
      return;
    }

    setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    setConfirmDeleteTemplateId(null);
    onNotify('Template deleted.');
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingAvatar(true);
    try {
      const compressedDataUrl = await compressAvatarToDataUrl(file);
      if (supabase) {
        const ext = 'jpg';
        const filePath = `avatars/${user.id}-${Date.now()}.${ext}`;
        const res = await fetch(compressedDataUrl);
        const blob = await res.blob();
        const { error: uploadError } = await supabase.storage
          .from('carousel-assets')
          .upload(filePath, blob, { upsert: true, contentType: 'image/jpeg' });

        if (!uploadError) {
          const { data: publicUrlData } = supabase.storage
            .from('carousel-assets')
            .getPublicUrl(filePath);
          if (publicUrlData?.publicUrl) {
            setAvatarUrlInput(publicUrlData.publicUrl);
            onNotify('Avatar uploaded. Click Save Changes to update your profile.');
            return;
          }
        }
      }

      setAvatarUrlInput(compressedDataUrl);
      onNotify('Avatar preview ready. Click Save Changes to persist.');
    } catch {
      onNotify('Unable to process selected image.');
    } finally {
      setUploadingAvatar(false);
      if (avatarFileInputRef.current) avatarFileInputRef.current.value = '';
    }
  };

  const handleSaveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) {
      onNotify('Sign in required to save profile settings.');
      return;
    }

    const sanitizedUsername = usernameInput
      .trim()
      .replace(/^@/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');

    if (sanitizedUsername.length < 2) {
      onNotify('Username must be at least 2 characters (letters, numbers, underscores).');
      return;
    }

    setSavingProfile(true);
    try {
      const socialLinksPayload: Record<string, string> = {};
      if (twitterInput.trim()) socialLinksPayload.twitter = twitterInput.trim();
      if (instagramInput.trim()) socialLinksPayload.instagram = instagramInput.trim();
      if (websiteInput.trim()) socialLinksPayload.website = websiteInput.trim();

      const { data, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            username: sanitizedUsername,
            display_name: displayNameInput.trim() || sanitizedUsername,
            tagline: taglineInput.trim() || null,
            bio: bioInput.trim() || null,
            avatar_url: avatarUrlInput.trim() || null,
            social_links: socialLinksPayload as Json,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        onNotify(
          error?.code === '23505'
            ? `Username @${sanitizedUsername} is already taken.`
            : error?.message || 'Unable to save profile.'
        );
        return;
      }

      setProfileState(data);
      onNotify("Writer's Space profile saved.");
    } finally {
      setSavingProfile(false);
    }
  };

  const tabs: Array<{ id: SpaceTab; label: string; count?: number }> = [
    { id: 'works', label: 'Published Works', count: works.length },
    { id: 'collections', label: 'Collections', count: collections.length },
    { id: 'templates', label: 'Templates', count: templates.length },
    { id: 'settings', label: 'Settings' },
  ];

  const twitterHref = normalizeTwitterHref(existingSocial.twitter);
  const instagramHref = normalizeInstagramHref(existingSocial.instagram);
  const websiteHref = normalizeUrlHref(existingSocial.website);

  return (
    <div className="space-y-8">
      {/* Author Header Section */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/45 p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] overflow-hidden flex items-center justify-center shrink-0">
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-8 h-8 text-[var(--text-muted)]" strokeWidth={1.5} />
              )}
            </div>

            <div className="space-y-2 min-w-0">
              <div className="space-y-0.5">
                <p className="text-xs font-mono text-[var(--text-muted)]">@{cleanHandle}</p>
                <h2 className="font-display text-3xl md:text-4xl text-[var(--text-primary)] tracking-tight truncate">
                  {displayName}
                </h2>
              </div>

              {profile?.tagline ? (
                <p className="font-editorial italic text-lg text-[var(--accent-primary)]">
                  {profile.tagline}
                </p>
              ) : null}

              {profile?.bio ? (
                <p className="font-literary text-sm leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                  {profile.bio}
                </p>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Add a literary bio and tagline in Settings to personalize your author folio.
                </p>
              )}

              {/* Social Links Row */}
              {twitterHref || instagramHref || websiteHref ? (
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-secondary)]">
                  {twitterHref ? (
                    <a
                      href={twitterHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 hover:text-[var(--accent-primary)] transition-colors"
                    >
                      <Twitter className="w-3.5 h-3.5" />
                      <span>{existingSocial.twitter}</span>
                    </a>
                  ) : null}
                  {instagramHref ? (
                    <a
                      href={instagramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 hover:text-[var(--accent-primary)] transition-colors"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>{existingSocial.instagram}</span>
                    </a>
                  ) : null}
                  {websiteHref ? (
                    <a
                      href={websiteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 hover:text-[var(--accent-primary)] transition-colors"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{existingSocial.website.replace(/^https?:\/\//i, '')}</span>
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setActiveTab('settings')}
              className="whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </Button>
            <Link to={`/@${cleanHandle}`}>
              <Button type="button" variant="primary" size="sm" className="whitespace-nowrap">
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Public Profile</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[var(--border)]">
          <div className="space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Works Published</p>
            <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
              {loading ? '—' : works.length.toLocaleString()}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Total Reads</p>
            <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">
              {loading ? '—' : totalReads.toLocaleString()}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Followers</p>
            <div className="flex items-baseline gap-2">
              <p className="font-display text-2xl text-[var(--text-primary)] tabular-nums">0</p>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">Coming soon</span>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs Navigation */}
      <nav
        aria-label="Writer space sections"
        className="flex items-center gap-1 border-b border-[var(--border)] overflow-x-auto"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'px-4 py-3 text-sm border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2',
                active
                  ? 'border-[var(--accent-primary)] text-[var(--text-primary)] font-medium'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' ? (
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Tab Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 p-6"
            >
              <LiterarySkeleton lines={4} />
            </div>
          ))}
        </div>
      ) : activeTab === 'works' ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl text-[var(--text-primary)]">Published Works</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Pin standout pieces with &ldquo;Feature Work&rdquo; to highlight them at the top
                of your portfolio.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingWork(null);
                setPublishModalOpen(true);
              }}
              className="whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publish Work</span>
            </Button>
          </div>

          {sortedWorks.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/30 p-10 text-center space-y-4">
              <Sparkles className="w-6 h-6 text-[var(--accent-primary)] mx-auto" />
              <div className="space-y-1">
                <h4 className="font-display text-xl text-[var(--text-primary)]">
                  No published works yet
                </h4>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Publish a draft from Writing Studio to showcase it in your Writer&apos;s Space.
                </p>
              </div>
              <Link to="/studio/writing">
                <Button variant="primary" size="sm">
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Open Writing Studio</span>
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {sortedWorks.map((work) => {
                const featured = isWorkFeatured(work.theme);
                const theme = resolveStoredTheme(work.theme);
                return (
                  <article
                    key={work.id}
                    className={cn(
                      'rounded-xl border p-6 flex flex-col justify-between gap-4 transition-colors',
                      featured
                        ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-primary)]/5'
                        : 'border-[var(--border)] bg-[var(--bg-secondary)]/35'
                    )}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="uppercase tracking-wider text-[var(--text-muted)]">
                          {work.visibility} · {work.content_type}
                        </span>
                        {featured ? (
                          <span className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-medium">
                            <Star className="w-3 h-3 fill-current" />
                            <span>Featured</span>
                          </span>
                        ) : null}
                      </div>

                      <h4 className="font-display text-2xl text-[var(--text-primary)]">
                        {work.title}
                      </h4>

                      <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                        {work.content.replace(/\s+/g, ' ').trim().slice(0, 140)}
                        {work.content.length > 140 ? '…' : ''}
                      </p>

                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        Theme: {theme.name}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border)]">
                      <Button
                        type="button"
                        variant={featured ? 'primary' : 'secondary'}
                        size="sm"
                        disabled={featuringId === work.id}
                        onClick={() => void handleToggleFeatured(work)}
                        className="whitespace-nowrap"
                      >
                        <Star className={cn('w-3.5 h-3.5', featured && 'fill-current')} />
                        <span>{featured ? 'Featured' : 'Feature Work'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingWork(work);
                          setPublishModalOpen(true);
                        }}
                        className="whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </Button>

                      <Link to={`/read/@${cleanHandle}/${work.slug}`}>
                        <Button type="button" variant="ghost" size="sm" className="whitespace-nowrap">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>View</span>
                        </Button>
                      </Link>

                      <button
                        type="button"
                        onClick={() => setUnpublishTarget(work)}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-terracotta)] cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Unpublish</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : activeTab === 'collections' ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl text-[var(--text-primary)]">Collections</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Group related poems, chapters, or essays into curated anthologies.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setCreateCollectionOpen(true)}
              className="whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Create New Collection</span>
            </Button>
          </div>

          {collections.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/30 p-10 text-center space-y-4">
              <Layers className="w-6 h-6 text-[var(--accent-primary)] mx-auto" />
              <div className="space-y-1">
                <h4 className="font-display text-xl text-[var(--text-primary)]">
                  No collections curated yet
                </h4>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Bundle your published works into themed folios or seasonal chapbooks.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setCreateCollectionOpen(true)}
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Create First Collection</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {collections.map((col) => {
                const count = collectionItems.filter((ci) => ci.collection_id === col.id).length;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => openCollectionEditor(col)}
                    className="text-left rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/40 p-6 space-y-3 hover:border-[var(--accent-primary)]/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5 uppercase">
                        {col.visibility === 'public' ? (
                          <Globe className="w-3 h-3 text-[var(--accent-primary)]" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        {col.visibility}
                      </span>
                      <span className="tabular-nums">
                        {count} {count === 1 ? 'work' : 'works'}
                      </span>
                    </div>

                    <h4 className="font-display text-2xl text-[var(--text-primary)]">{col.title}</h4>

                    {col.description ? (
                      <p className="font-literary text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                        {col.description}
                      </p>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">Click to add or manage works</p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : activeTab === 'templates' ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl text-[var(--text-primary)]">
                Saved Carousel Templates
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Save your current Carousel Studio layout as a reusable template for future pieces.
              </p>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                setTplName(carouselSettings.draftTitle || 'My Literary Template');
                setCreateTemplateOpen(true);
              }}
              className="whitespace-nowrap shrink-0"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Create New Template</span>
            </Button>
          </div>

          {templates.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/30 p-10 text-center space-y-4">
              <Palette className="w-6 h-6 text-[var(--accent-primary)] mx-auto" />
              <div className="space-y-1">
                <h4 className="font-display text-xl text-[var(--text-primary)]">
                  No saved templates yet
                </h4>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Save your active Carousel Studio typography, colors, and slide geometry right
                  here.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setTplName(carouselSettings.draftTitle || 'My Literary Template');
                  setCreateTemplateOpen(true);
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Current Carousel Config</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {templates.map((tpl) => {
                const cfg = (tpl.config ?? {}) as Record<string, unknown>;
                const bg = typeof cfg.background === 'string' ? cfg.background : '#FBF8F6';
                const textColor = typeof cfg.textColor === 'string' ? cfg.textColor : '#1E1719';
                const accentColor =
                  typeof cfg.accentColor === 'string' ? cfg.accentColor : '#B07D85';
                const confirmingDelete = confirmDeleteTemplateId === tpl.id;

                return (
                  <article
                    key={tpl.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/40 overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      className="p-5 border-b border-[var(--border)] space-y-2"
                      style={{ backgroundColor: bg, color: textColor }}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase opacity-75">
                        <span>{tpl.category}</span>
                        <span>{tpl.is_public ? 'Public' : 'Private'}</span>
                      </div>
                      <h4 className="font-display text-xl">{tpl.name}</h4>
                      <span
                        className="block w-8 h-0.5 rounded-full"
                        style={{ backgroundColor: accentColor }}
                      />
                    </div>

                    <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {tpl.description || 'Custom carousel design preset.'}
                      </p>

                      {confirmingDelete ? (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                          <span className="text-xs text-[var(--text-muted)]">Delete template?</span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteTemplateId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => void handleDeleteTemplate(tpl.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => handleLoadTemplateIntoStudio(tpl)}
                            className="whitespace-nowrap"
                          >
                            <Layout className="w-3.5 h-3.5" />
                            <span>Open in Studio</span>
                          </Button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTemplateId(tpl.id)}
                            aria-label={`Delete template ${tpl.name}`}
                            className="p-2 text-[var(--text-muted)] hover:text-[var(--accent-terracotta)] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* Settings Tab */
        <section className="max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/45 p-6 md:p-8">
          <form onSubmit={(e) => void handleSaveProfileSettings(e)} className="space-y-6">
            <div className="pb-4 border-b border-[var(--border)]">
              <h3 className="font-display text-2xl text-[var(--text-primary)]">
                Public Profile Settings
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Update how readers see you across your Writer&apos;s Space and reading pages.
              </p>
            </div>

            {/* Avatar Upload */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-16 h-16 rounded-full border border-[var(--border)] bg-[var(--bg-primary)] overflow-hidden flex items-center justify-center shrink-0">
                {getSafeAvatarSrc(avatarUrlInput) ? (
                  <img
                    src={getSafeAvatarSrc(avatarUrlInput) || ''}
                    alt="Avatar preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-[var(--text-muted)]" />
                )}
              </div>

              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <input
                  ref={avatarFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleAvatarFileChange(e)}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={uploadingAvatar}
                    onClick={() => avatarFileInputRef.current?.click()}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Avatar</span>
                  </Button>
                  {avatarUrlInput ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAvatarUrlInput('')}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  JPG, PNG, or WebP. Automatically cropped square.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="space-display-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Display Name
                </label>
                <input
                  id="space-display-name"
                  type="text"
                  required
                  maxLength={60}
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="space-username"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Username
                </label>
                <div className="flex items-center rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] focus-within:border-[var(--accent-primary)]">
                  <span className="pl-3 text-xs font-mono text-[var(--text-muted)]">@</span>
                  <input
                    id="space-username"
                    type="text"
                    required
                    maxLength={40}
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    className="w-full px-2 py-2.5 text-sm font-mono bg-transparent text-[var(--text-primary)] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="space-tagline"
                  className="font-medium text-[var(--text-secondary)]"
                >
                  Tagline
                </label>
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {taglineInput.length} / 100
                </span>
              </div>
              <input
                id="space-tagline"
                type="text"
                maxLength={100}
                value={taglineInput}
                onChange={(e) => setTaglineInput(e.target.value)}
                placeholder="Poet & nocturnal essayist"
                className="w-full px-3.5 py-2.5 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="space-bio" className="font-medium text-[var(--text-secondary)]">
                  Bio
                </label>
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {bioInput.length} / 280
                </span>
              </div>
              <textarea
                id="space-bio"
                rows={4}
                maxLength={280}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Tell readers about the themes, rhythms, and stories you return to."
                className="w-full resize-none px-3.5 py-2.5 text-sm leading-relaxed rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {/* Social Links */}
            <div className="space-y-3 pt-2 border-t border-[var(--border)]">
              <h4 className="text-xs font-medium text-[var(--text-secondary)]">Social Links</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="space-twitter"
                    className="block text-[11px] text-[var(--text-muted)]"
                  >
                    Twitter / X
                  </label>
                  <input
                    id="space-twitter"
                    type="text"
                    value={twitterInput}
                    onChange={(e) => setTwitterInput(e.target.value)}
                    placeholder="@handle"
                    className="w-full px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="space-instagram"
                    className="block text-[11px] text-[var(--text-muted)]"
                  >
                    Instagram
                  </label>
                  <input
                    id="space-instagram"
                    type="text"
                    value={instagramInput}
                    onChange={(e) => setInstagramInput(e.target.value)}
                    placeholder="@handle"
                    className="w-full px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="space-website"
                    className="block text-[11px] text-[var(--text-muted)]"
                  >
                    Website
                  </label>
                  <input
                    id="space-website"
                    type="text"
                    value={websiteInput}
                    onChange={(e) => setWebsiteInput(e.target.value)}
                    placeholder="https://yoursite.com"
                    className="w-full px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Button type="submit" variant="primary" loading={savingProfile}>
                {savingProfile ? 'Saving Changes...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Publish / Edit Work Modal */}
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
          onSaved={(savedWork, isNew) => {
            setPublishModalOpen(false);
            setEditingWork(null);
            setWorks((prev) =>
              prev.some((w) => w.id === savedWork.id)
                ? prev.map((w) => (w.id === savedWork.id ? savedWork : w))
                : [savedWork, ...prev]
            );
            onNotify(isNew ? 'Work published.' : 'Published work updated.');
          }}
        />
      ) : null}

      {/* Unpublish Confirmation Modal */}
      {unpublishTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!unpublishing) setUnpublishTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <div
            ref={unpublishRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] p-6 shadow-2xl space-y-4 focus:outline-none"
          >
            <h3 className="font-display text-xl text-[var(--text-primary)]">
              Unpublish &ldquo;{unpublishTarget.title}&rdquo;?
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              This removes the live reading page. Any saved drafts in Writing Studio remain intact.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={unpublishing}
                onClick={() => setUnpublishTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={unpublishing}
                onClick={() => void handleConfirmUnpublish()}
              >
                Unpublish
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Create Collection Modal */}
      {createCollectionOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!savingCollection) setCreateCollectionOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <div
            ref={createColRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden focus:outline-none"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="font-display text-xl text-[var(--text-primary)]">
                Create New Collection
              </h3>
              <button
                type="button"
                disabled={savingCollection}
                onClick={() => setCreateCollectionOpen(false)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateCollection(e)} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Collection Title
                </label>
                <input
                  type="text"
                  required
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  placeholder="Letters to Autumn"
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="A short note introducing this anthology..."
                  className="w-full resize-none px-3.5 py-2 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Visibility
                </label>
                <select
                  value={newColVisibility}
                  onChange={(e) => setNewColVisibility(e.target.value as 'public' | 'private')}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={savingCollection}
                  onClick={() => setCreateCollectionOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingCollection}>
                  Create Collection
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Collection Editor Modal */}
      {activeCollection ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!updatingCollection) setActiveCollection(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <div
            ref={editColRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden focus:outline-none"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="font-display text-xl text-[var(--text-primary)]">
                Edit Collection
              </h3>
              <button
                type="button"
                disabled={updatingCollection}
                onClick={() => setActiveCollection(null)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
              <form onSubmit={(e) => void handleSaveCollectionMetadata(e)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      value={editColTitle}
                      onChange={(e) => setEditColTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      Visibility
                    </label>
                    <select
                      value={editColVisibility}
                      onChange={(e) =>
                        setEditColVisibility(e.target.value as 'public' | 'private')
                      }
                      className="w-full px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={editColDesc}
                    onChange={(e) => setEditColDesc(e.target.value)}
                    className="w-full resize-none px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {confirmDeleteCol ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--accent-terracotta)]">
                        Confirm delete?
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteCol(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        loading={updatingCollection}
                        onClick={() => void handleDeleteCollection()}
                      >
                        Delete
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCol(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-terracotta)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Collection</span>
                    </button>
                  )}

                  <Button type="submit" variant="secondary" size="sm" loading={updatingCollection}>
                    Save Details
                  </Button>
                </div>
              </form>

              <div className="space-y-3 pt-4 border-t border-[var(--border)]">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    Works in this Collection
                  </h4>
                  <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                    {
                      collectionItems.filter((ci) => ci.collection_id === activeCollection.id)
                        .length
                    }{' '}
                    selected
                  </span>
                </div>

                {works.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Publish a work first to include it in this collection.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {works.map((work) => {
                      const included = collectionItems.some(
                        (ci) =>
                          ci.collection_id === activeCollection.id && ci.work_id === work.id
                      );
                      return (
                        <button
                          key={work.id}
                          type="button"
                          onClick={() => void handleToggleWorkInCollection(work)}
                          className={cn(
                            'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer',
                            included
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                              : 'border-[var(--border)] bg-[var(--bg-secondary)]/30 hover:border-[var(--text-muted)]'
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                              {work.title}
                            </p>
                            <p className="text-[11px] font-mono text-[var(--text-muted)] capitalize">
                              {work.content_type} · {work.visibility}
                            </p>
                          </div>
                          <span
                            className={cn(
                              'w-5 h-5 rounded-sm border flex items-center justify-center shrink-0',
                              included
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                                : 'border-[var(--border)] bg-[var(--bg-primary)]'
                            )}
                          >
                            {included ? <Check className="w-3.5 h-3.5" /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Create Template from Carousel Config Modal */}
      {createTemplateOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!savingTemplate) setCreateTemplateOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
        >
          <div
            ref={createTplRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-2xl overflow-hidden focus:outline-none"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="font-display text-xl text-[var(--text-primary)]">
                Save Carousel Template
              </h3>
              <button
                type="button"
                disabled={savingTemplate}
                onClick={() => setCreateTemplateOpen(false)}
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleCreateTemplateFromCarousel(e)}
              className="p-6 space-y-4"
            >
              <p className="text-xs text-[var(--text-muted)]">
                Captures your active Carousel Studio slides ({carouselSlides.length} slides ·{' '}
                {carouselSettings.dimension}).
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Template Name
                </label>
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder="Rose Parchment Stanza"
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <select
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                >
                  <option value="poetry">Poetry</option>
                  <option value="story">Story</option>
                  <option value="minimalist">Minimalist</option>
                  <option value="vintage">Vintage</option>
                  <option value="dark-academia">Dark Academia</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Describe the mood and ideal writing format..."
                  className="w-full resize-none px-3.5 py-2 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-[var(--text-primary)]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={tplPublic}
                  onChange={(e) => setTplPublic(e.target.checked)}
                />
                <span>Share in community Template Gallery</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={savingTemplate}
                  onClick={() => setCreateTemplateOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingTemplate}>
                  Save Template
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
