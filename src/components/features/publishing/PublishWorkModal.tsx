import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Lock, Link2, Sparkles, Volume2, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { AMBIENT_TRACKS } from '@/src/lib/audio/ambientTracks';
import {
  READING_THEMES,
  getReadingThemeById,
  normalizeSlugInput,
  resolveReadingAudioTrackId,
  slugifyTitle,
} from '@/src/lib/reading/themes';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow, Json } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import type { PublishedContentType, ReadingThemeId, Visibility } from '@/src/types/muselet';

interface PublishWorkModalProps {
  isOpen: boolean;
  draft: DraftRow | null;
  authorUsername: string;
  onClose: () => void;
  onPublished: (result: {
    slug: string;
    urlPath: string;
    updated: boolean;
  }) => void;
}

const VISIBILITY_OPTIONS: Array<{
  value: Visibility;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: 'public',
    label: 'Public',
    description: 'Visible on your author page & searchable',
    icon: Globe,
  },
  {
    value: 'unlisted',
    label: 'Unlisted',
    description: 'Accessible only to readers with the link',
    icon: Link2,
  },
  {
    value: 'private',
    label: 'Private',
    description: 'Saved privately; visible only to you',
    icon: Lock,
  },
];

export function PublishWorkModal({
  isOpen,
  draft,
  authorUsername,
  onClose,
  onPublished,
}: PublishWorkModalProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [themeId, setThemeId] = useState<ReadingThemeId>('ivory-paper');
  const [ambientAudio, setAmbientAudio] = useState<string>('');
  const [existingWorkId, setExistingWorkId] = useState<string | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen && Boolean(draft), modalRef, () => {
    if (!submitting) onClose();
  });

  const cleanHandle = (authorUsername || 'writer').replace(/^@/, '').toLowerCase();

  useEffect(() => {
    if (!isOpen || !draft) return;

    const initialTitle = draft.title?.trim() || 'Untitled';
    setTitle(initialTitle);
    setSlug(slugifyTitle(initialTitle, draft.id));
    setSlugEditedManually(false);
    setVisibility('public');
    setThemeId('ivory-paper');
    setAmbientAudio('');
    setExistingWorkId(null);
    setErrorMsg(null);

    if (!supabase) return;

    let isMounted = true;
    setLoadingExisting(true);

    void supabase
      .from('published_works')
      .select('*')
      .eq('draft_id', draft.id)
      .eq('user_id', draft.user_id)
      .maybeSingle()
      .then(({ data }) => {
        if (!isMounted) return;
        setLoadingExisting(false);
        if (data) {
          setExistingWorkId(data.id);
          setSlug(data.slug);
          setSlugEditedManually(true);
          setVisibility(data.visibility);
          if (
            data.theme &&
            typeof data.theme === 'object' &&
            !Array.isArray(data.theme) &&
            typeof (data.theme as Record<string, unknown>).id === 'string'
          ) {
            const matched = getReadingThemeById(
              (data.theme as Record<string, unknown>).id as string
            );
            setThemeId(matched.id);
          }
          const resolvedAudio = resolveReadingAudioTrackId(data.ambient_audio);
          setAmbientAudio(resolvedAudio ?? '');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, draft]);

  const selectedTheme = useMemo(() => getReadingThemeById(themeId), [themeId]);

  if (!isOpen || !draft) return null;

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugEditedManually) {
      setSlug(slugifyTitle(nextTitle || 'untitled', draft.id));
    }
  };

  const handleSlugChange = (nextSlug: string) => {
    setSlugEditedManually(true);
    setSlug(normalizeSlugInput(nextSlug));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMsg('Database connection is not configured.');
      return;
    }

    const cleanTitle = title.trim() || 'Untitled';
    const cleanSlug = slug.replace(/^-+|-+$/g, '') || slugifyTitle(cleanTitle, draft.id);
    if (cleanSlug.length < 2) {
      setErrorMsg('Please choose a slug with at least 2 characters.');
      return;
    }
    if (!draft.content.trim()) {
      setErrorMsg('Your draft is empty. Write a few lines before publishing.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // Pre-check slug uniqueness across other works
      const { data: conflict } = await supabase
        .from('published_works')
        .select('id')
        .eq('slug', cleanSlug)
        .maybeSingle();

      if (conflict && conflict.id !== existingWorkId) {
        setErrorMsg(
          `The slug “${cleanSlug}” is already in use. Please try a slightly more specific slug.`
        );
        setSubmitting(false);
        return;
      }

      const publishedContentType: PublishedContentType =
        draft.content_type === 'note' ? 'quote' : draft.content_type;

      const themePayload: Json = {
        id: selectedTheme.id,
        name: selectedTheme.name,
        background: selectedTheme.background,
        surface: selectedTheme.surface,
        textColor: selectedTheme.textColor,
        secondaryColor: selectedTheme.secondaryColor,
        mutedColor: selectedTheme.mutedColor,
        borderColor: selectedTheme.borderColor,
        accentColor: selectedTheme.accentColor,
        highlightBg: selectedTheme.highlightBg,
        fontFamily: selectedTheme.fontFamily,
        isDark: selectedTheme.isDark,
      };

      const nowIso = new Date().toISOString();
      const audioValue = ambientAudio.trim() ? ambientAudio.trim() : null;

      if (existingWorkId) {
        const { error } = await supabase
          .from('published_works')
          .update({
            title: cleanTitle,
            slug: cleanSlug,
            content: draft.content,
            content_type: publishedContentType,
            theme: themePayload,
            ambient_audio: audioValue,
            visibility,
            updated_at: nowIso,
          })
          .eq('id', existingWorkId)
          .eq('user_id', draft.user_id);

        if (error) {
          setErrorMsg(
            error.code === '23505'
              ? 'That slug is already taken. Try a unique variation.'
              : error.message
          );
          setSubmitting(false);
          return;
        }
      } else {
        const { error } = await supabase.from('published_works').insert({
          user_id: draft.user_id,
          draft_id: draft.id,
          title: cleanTitle,
          slug: cleanSlug,
          content: draft.content,
          content_type: publishedContentType,
          theme: themePayload,
          ambient_audio: audioValue,
          visibility,
          updated_at: nowIso,
        });

        if (error) {
          setErrorMsg(
            error.code === '23505'
              ? 'That slug is already taken. Try a unique variation.'
              : error.message
          );
          setSubmitting(false);
          return;
        }
      }

      onPublished({
        slug: cleanSlug,
        urlPath: `/read/@${cleanHandle}/${cleanSlug}`,
        updated: Boolean(existingWorkId),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-work-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-2xl overflow-hidden focus:outline-none"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--border)]">
          <div>
            <h2 id="publish-work-title" className="font-display text-xl">
              {existingWorkId ? 'Update Published Work' : 'Publish Work'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Create a distraction-free reading folio for readers
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close publish modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {existingWorkId && !loadingExisting ? (
            <div className="px-3.5 py-2.5 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/60 text-xs text-[var(--text-secondary)]">
              This draft is already published. Saving changes updates your live reading page.
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="publish-title"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Title
            </label>
            <input
              id="publish-title"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Untitled"
              className="w-full px-3.5 py-2.5 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-sm font-display text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-terracotta)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="publish-slug"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Reading URL Slug
            </label>
            <input
              id="publish-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              placeholder="the-quiet-storm"
              className="w-full px-3.5 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-terracotta)]"
            />
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Live URL: <span className="text-[var(--text-secondary)]">/read/@{cleanHandle}/{slug || 'piece'}</span>
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Visibility
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {VISIBILITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = visibility === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVisibility(opt.value)}
                    className={cn(
                      'text-left p-3 rounded-sm border transition-colors cursor-pointer space-y-1',
                      active
                        ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/10'
                        : 'border-[var(--border)] bg-[var(--bg-secondary)]/30 hover:border-[var(--text-muted)]'
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                      <Icon className="w-3.5 h-3.5 text-[var(--accent-terracotta)]" />
                      <span>{opt.label}</span>
                    </div>
                    <p className="text-[11px] leading-snug text-[var(--text-muted)]">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="publish-theme"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-terracotta)]" />
                <span>Reading Theme</span>
              </label>
              <select
                id="publish-theme"
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as ReadingThemeId)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-terracotta)]"
              >
                {READING_THEMES.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="publish-audio"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]"
              >
                <Volume2 className="w-3.5 h-3.5 text-[var(--accent-terracotta)]" />
                <span>Ambient Audio (Optional)</span>
              </label>
              <select
                id="publish-audio"
                value={ambientAudio}
                onChange={(e) => setAmbientAudio(e.target.value)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-terracotta)]"
              >
                <option value="">None (Silent)</option>
                {AMBIENT_TRACKS.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Theme Swatch Preview */}
          <div
            className="rounded-sm border p-3.5 flex items-center justify-between gap-4"
            style={{
              backgroundColor: selectedTheme.background,
              color: selectedTheme.textColor,
              borderColor: selectedTheme.borderColor,
              fontFamily: selectedTheme.fontFamily,
            }}
          >
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {title.trim() || 'Untitled'}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: selectedTheme.secondaryColor }}
              >
                {selectedTheme.description}
              </p>
            </div>
            <span
              className="w-4 h-4 rounded-full shrink-0 border"
              style={{
                backgroundColor: selectedTheme.accentColor,
                borderColor: selectedTheme.borderColor,
              }}
              aria-hidden="true"
            />
          </div>

          {errorMsg ? (
            <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
              {errorMsg}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
              disabled={loadingExisting}
            >
              {submitting
                ? existingWorkId
                  ? 'Updating...'
                  : 'Publishing...'
                : existingWorkId
                  ? 'Update Reading Page'
                  : 'Publish Reading Page'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
