import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Music2, Trash2, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import {
  READING_THEMES,
  extractReadingSpotifyTrack,
  getReadingThemeById,
  isWorkFeatured,
  normalizeSlugInput,
  resolveReadingAudioTrackId,
  slugifyTitle,
  type ReadingSpotifyTrack,
} from '@/src/lib/reading/themes';
import { supabase } from '@/src/lib/supabase/client';
import type { DraftRow, Json, PublishedWorkRow } from '@/src/lib/supabase/database.types';
import type { PublishedContentType, ReadingThemeId, Visibility } from '@/src/types/muselet';

export interface PublishFromReadingModalProps {
  isOpen: boolean;
  userId: string;
  authorUsername: string;
  drafts: DraftRow[];
  editingWork?: PublishedWorkRow | null;
  onClose: () => void;
  onSaved: (work: PublishedWorkRow, isNew: boolean) => void;
}

const AUDIO_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'None' },
  { value: 'window-rain', label: 'Rain' },
  { value: 'felt-piano', label: 'Piano' },
  { value: 'forest', label: 'Forest' },
  { value: 'distant-tide', label: 'Ocean' },
  { value: 'hearth-crackles', label: 'Fireplace' },
];

export function PublishFromReadingModal({
  isOpen,
  userId,
  authorUsername,
  drafts,
  editingWork = null,
  onClose,
  onSaved,
}: PublishFromReadingModalProps) {
  const [selectedDraftId, setSelectedDraftId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [content, setContent] = useState('');
  const [contentType, setContentType] = useState<PublishedContentType>('poem');
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [themeId, setThemeId] = useState<ReadingThemeId>('ivory-paper');
  const [ambientAudio, setAmbientAudio] = useState<string>('');
  const [spotifyTrack, setSpotifyTrack] = useState<ReadingSpotifyTrack | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, () => {
    if (!submitting) onClose();
  });

  const cleanHandle = (authorUsername || 'writer').replace(/^@/, '').toLowerCase();

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);

    if (editingWork) {
      setSelectedDraftId(editingWork.draft_id ?? '');
      setTitle(editingWork.title);
      setSlug(editingWork.slug);
      setSlugManuallyEdited(true);
      setContent(editingWork.content);
      setContentType(editingWork.content_type);
      setVisibility(editingWork.visibility);
      const rawTheme = editingWork.theme as Record<string, unknown> | null;
      const matched = getReadingThemeById(
        rawTheme && typeof rawTheme.id === 'string' ? rawTheme.id : 'ivory-paper'
      );
      setThemeId(matched.id);
      setAmbientAudio(resolveReadingAudioTrackId(editingWork.ambient_audio) ?? '');
      setSpotifyTrack(extractReadingSpotifyTrack(editingWork.theme));
      return;
    }

    // Default to most recent non-empty draft if available
    const firstDraft = drafts.find((d) => d.content.trim().length > 0) ?? drafts[0] ?? null;
    if (firstDraft) {
      const initialTitle = firstDraft.title?.trim() || 'Untitled';
      setSelectedDraftId(firstDraft.id);
      setTitle(initialTitle);
      setSlug(slugifyTitle(initialTitle, firstDraft.id));
      setSlugManuallyEdited(false);
      setContent(firstDraft.content);
      setContentType(firstDraft.content_type === 'note' ? 'quote' : firstDraft.content_type);
    } else {
      setSelectedDraftId('');
      setTitle('');
      setSlug('');
      setSlugManuallyEdited(false);
      setContent('');
      setContentType('poem');
    }
    setVisibility('public');
    setThemeId('ivory-paper');
    setAmbientAudio('');
    setSpotifyTrack(null);
  }, [isOpen, editingWork, drafts]);

  const selectedTheme = useMemo(() => getReadingThemeById(themeId), [themeId]);

  if (!isOpen) return null;

  const handleSelectDraft = (draftId: string) => {
    setSelectedDraftId(draftId);
    const chosen = drafts.find((d) => d.id === draftId);
    if (!chosen) return;
    const nextTitle = chosen.title?.trim() || 'Untitled';
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(slugifyTitle(nextTitle, chosen.id));
    }
    setContent(chosen.content);
    setContentType(chosen.content_type === 'note' ? 'quote' : chosen.content_type);
  };

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(slugifyTitle(nextTitle || 'untitled', selectedDraftId || undefined));
    }
  };

  const handleSlugChange = (nextSlug: string) => {
    setSlugManuallyEdited(true);
    setSlug(normalizeSlugInput(nextSlug));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setErrorMsg('Database connection is not configured.');
      return;
    }

    const cleanTitle = title.trim() || 'Untitled';
    const cleanSlug =
      slug.replace(/^-+|-+$/g, '') || slugifyTitle(cleanTitle, selectedDraftId || undefined);

    if (cleanSlug.length < 2) {
      setErrorMsg('Please enter a slug with at least 2 characters.');
      return;
    }
    if (!content.trim()) {
      setErrorMsg('Please provide text or select a non-empty draft before publishing.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const { data: conflict } = await supabase
        .from('published_works')
        .select('id')
        .eq('slug', cleanSlug)
        .maybeSingle();

      if (conflict && conflict.id !== editingWork?.id) {
        setErrorMsg(`The slug "${cleanSlug}" is already in use. Choose another variation.`);
        setSubmitting(false);
        return;
      }

      const preserveFeatured = editingWork ? isWorkFeatured(editingWork.theme) : false;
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
        ...(preserveFeatured ? { featured: true } : {}),
        ...(spotifyTrack
          ? {
              spotify_track: {
                id: spotifyTrack.id,
                kind: spotifyTrack.kind,
                title: spotifyTrack.title,
                artist: spotifyTrack.artist,
                image_url: spotifyTrack.image_url,
                preview_url: spotifyTrack.preview_url,
                external_url: spotifyTrack.external_url,
                embed_url: spotifyTrack.embed_url,
              },
            }
          : {}),
      };

      const nowIso = new Date().toISOString();
      const audioValue = ambientAudio.trim() ? ambientAudio.trim() : null;

      if (editingWork) {
        const { data, error } = await supabase
          .from('published_works')
          .update({
            title: cleanTitle,
            slug: cleanSlug,
            content,
            content_type: contentType,
            theme: themePayload,
            ambient_audio: audioValue,
            visibility,
            updated_at: nowIso,
          })
          .eq('id', editingWork.id)
          .eq('user_id', userId)
          .select('*')
          .single();

        if (error || !data) {
          setErrorMsg(error?.message || 'Unable to update published work.');
          setSubmitting(false);
          return;
        }
        onSaved(data, false);
      } else {
        const { data, error } = await supabase
          .from('published_works')
          .insert({
            user_id: userId,
            draft_id: selectedDraftId || null,
            title: cleanTitle,
            slug: cleanSlug,
            content,
            content_type: contentType,
            theme: themePayload,
            ambient_audio: audioValue,
            visibility,
            updated_at: nowIso,
          })
          .select('*')
          .single();

        if (error || !data) {
          setErrorMsg(
            error?.code === '23505'
              ? 'That slug is already taken. Try a unique variation.'
              : error?.message || 'Unable to publish work.'
          );
          setSubmitting(false);
          return;
        }
        onSaved(data, true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-reading-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-2xl overflow-hidden focus:outline-none"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--border)]">
          <div>
            <h2 id="publish-reading-modal-title" className="font-display text-xl">
              {editingWork ? 'Edit Reading Page' : 'Publish New Work'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Configure your reading page typography, visibility, and ambient soundscape
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {!editingWork && drafts.length > 0 ? (
            <div className="space-y-1.5">
              <label
                htmlFor="publish-source-draft"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Pre-fill from Draft
              </label>
              <select
                id="publish-source-draft"
                value={selectedDraftId}
                onChange={(e) => handleSelectDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              >
                <option value="">Write / paste manually</option>
                {drafts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title || 'Untitled'} ({d.word_count} words)
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="publish-modal-title"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Title
              </label>
              <input
                id="publish-modal-title"
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Autumn Nocturne"
                className="w-full px-3.5 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-sm font-display text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="publish-modal-type"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Format
              </label>
              <select
                id="publish-modal-type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value as PublishedContentType)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              >
                <option value="poem">Poem</option>
                <option value="story">Story</option>
                <option value="quote">Quote</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="publish-modal-slug"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Slug
            </label>
            <input
              id="publish-modal-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              placeholder="autumn-nocturne"
              className="w-full px-3.5 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Reading page URL: <span className="text-[var(--text-secondary)]">/read/@{cleanHandle}/{slug || 'piece'}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="publish-modal-visibility"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Visibility
              </label>
              <select
                id="publish-modal-visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as Visibility)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              >
                <option value="public">Public</option>
                <option value="unlisted">Unlisted</option>
                <option value="private">Private</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="publish-modal-theme"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Reading Theme
              </label>
              <select
                id="publish-modal-theme"
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as ReadingThemeId)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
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
                htmlFor="publish-modal-audio"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Ambient Audio
              </label>
              <select
                id="publish-modal-audio"
                value={ambientAudio}
                onChange={(e) => setAmbientAudio(e.target.value)}
                className="w-full px-3 py-2 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              >
                {AUDIO_OPTIONS.map((opt) => (
                  <option key={opt.value || 'none'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="publish-modal-content"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Text Preview & Content
            </label>
            <textarea
              id="publish-modal-content"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write or paste your poem, story, or prose..."
              className="w-full resize-y px-3.5 py-2.5 rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/45 font-literary text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          {/* Attached Reading Soundtrack (shown only if previously saved) */}
          {spotifyTrack && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[#1DB954]/40 bg-[var(--bg-secondary)]/40">
                <div className="flex items-center gap-2.5 min-w-0">
                  {spotifyTrack.image_url ? (
                    <img
                      src={spotifyTrack.image_url}
                      alt={spotifyTrack.title}
                      className="w-9 h-9 rounded object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded bg-[var(--bg-primary)] flex items-center justify-center shrink-0">
                      <Music2 className="w-4 h-4 text-[#1DB954]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {spotifyTrack.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {spotifyTrack.artist} · {spotifyTrack.kind}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSpotifyTrack(null)}
                  aria-label="Remove attached soundtrack"
                  className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--accent-hover)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Swatch preview */}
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
              <p className="text-sm font-medium truncate">{title.trim() || 'Untitled'}</p>
              <p className="text-[11px] truncate" style={{ color: selectedTheme.secondaryColor }}>
                {selectedTheme.name} — {selectedTheme.description}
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
            <Button type="submit" variant="primary" size="sm" loading={submitting}>
              {submitting ? 'Saving...' : editingWork ? 'Save Changes' : 'Publish'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
