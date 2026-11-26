import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Globe, Image as ImageIcon, Loader2, Lock, RefreshCw, Sparkles, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useAuth } from '@/src/hooks/useAuth';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { generateTemplatePreviewThumbnail } from '@/src/lib/carousel/exportUtils';
import {
  buildTemplateConfigPayload,
  resolveTemplateAssetsWithStorageUrls,
  TEMPLATE_CATEGORY_OPTIONS,
  type TemplateCategorySlug,
  uploadTemplatePreviewToBucket,
} from '@/src/lib/carousel/templateStorage';
import { supabase } from '@/src/lib/supabase/client';
import type { TemplateRow } from '@/src/lib/supabase/database.types';
import { useCarouselStore } from '@/src/stores/useCarouselStore';

interface SaveTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
  renderFullResNode: (index: number, includeSafeZone?: boolean) => Promise<HTMLElement | null>;
  onSaved?: (template: TemplateRow) => void;
}

export function SaveTemplateModal({
  isOpen,
  onClose,
  onNotify,
  renderFullResNode,
  onSaved,
}: SaveTemplateModalProps) {
  const { user } = useAuth();
  const { slides, activeSlideIndex, settings, uploadedAssets } = useCarouselStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TemplateCategorySlug>('poetry');
  const [isPublic, setIsPublic] = useState(true);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, () => {
    if (!saving) onClose();
  });

  const buildPreview = useCallback(async () => {
    setGeneratingPreview(true);
    try {
      const node = await renderFullResNode(activeSlideIndex, false);
      if (!node) {
        throw new Error('Could not capture current slide.');
      }
      const { dataUrl, blob } = await generateTemplatePreviewThumbnail(
        node,
        settings.dimension
      );
      setPreviewDataUrl(dataUrl);
      setPreviewBlob(blob);
    } catch (err) {
      console.warn('[SaveTemplateModal] Preview generation warning:', err);
      setPreviewDataUrl(null);
      setPreviewBlob(null);
    } finally {
      setGeneratingPreview(false);
    }
  }, [activeSlideIndex, renderFullResNode, settings.dimension]);

  useEffect(() => {
    if (!isOpen) {
      setPreviewDataUrl(null);
      setPreviewBlob(null);
      setSaving(false);
      return;
    }

    setName((prev) => prev || settings.draftTitle?.trim() || 'Untitled Carousel Template');
    void buildPreview();
  }, [isOpen, settings.draftTitle, buildPreview]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      onNotify('Please enter a template name.');
      return;
    }

    if (!supabase || !user) {
      onNotify('Sign in to save reusable templates.');
      return;
    }

    setSaving(true);
    try {
      // 1. Ensure any custom images on slides/uploads use persistent Supabase Storage URLs
      const { slides: resolvedSlides, uploadedAssets: resolvedAssets } =
        await resolveTemplateAssetsWithStorageUrls(slides, uploadedAssets, user.id);

      // 2. Upload 300x375 PNG preview thumbnail to template-previews bucket
      let previewUrl: string | null = null;
      if (previewBlob) {
        previewUrl = await uploadTemplatePreviewToBucket(
          previewBlob,
          trimmedName,
          user.id
        );
      }

      // 3. Serialize complete carousel config (all slides, styles, settings, asset references)
      const configPayload = buildTemplateConfigPayload({
        slides: resolvedSlides,
        settings,
        uploadedAssets: resolvedAssets,
      });

      const { data, error } = await supabase
        .from('templates')
        .insert({
          creator_id: user.id,
          name: trimmedName,
          description: description.trim() || null,
          category,
          preview_url: previewUrl,
          config: configPayload,
          is_public: isPublic,
        })
        .select('*')
        .single();

      if (error || !data) {
        throw error ?? new Error('Unable to save template.');
      }

      onSaved?.(data);
      onNotify(
        isPublic
          ? `Saved "${data.name}" to My Templates & Community Gallery!`
          : `Saved "${data.name}" to My Templates!`
      );
      setName('');
      setDescription('');
      setCategory('poetry');
      setIsPublic(true);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save template.';
      console.error('[SaveTemplateModal] Save error:', err);
      onNotify(`Could not save template: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Save Carousel as Template"
      onClick={() => {
        if (!saving) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-sm select-none"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded-xl flex flex-col overflow-hidden shadow-2xl focus:outline-none max-h-[92vh]"
      >
        <header className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg text-[var(--text-primary)]">
              Save as Template
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Preserve all {slides.length} slides, typography, backgrounds, and custom images.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close save template modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-[210px_1fr] gap-6 items-start">
            {/* Auto-generated 300x375 Preview Thumbnail */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Preview (300×375 PNG)
                </span>
                <button
                  type="button"
                  disabled={generatingPreview || saving}
                  onClick={() => void buildPreview()}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${generatingPreview ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="w-full max-w-[210px] mx-auto aspect-[4/5] rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/50 overflow-hidden flex items-center justify-center shadow-sm">
                {generatingPreview ? (
                  <div className="flex flex-col items-center gap-2 text-xs text-[var(--text-muted)]">
                    <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
                    <span>Rendering slide {activeSlideIndex + 1}...</span>
                  </div>
                ) : previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt="Auto-generated template slide thumbnail"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 px-4 text-center text-xs text-[var(--text-muted)]">
                    <ImageIcon className="w-5 h-5" />
                    <span>Thumbnail preview ready on save</span>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-[var(--text-muted)] text-center">
                Captured from Slide {String(activeSlideIndex + 1).padStart(2, '0')}
              </p>
            </div>

            {/* Metadata Fields */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="template-name-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Template Name
                </label>
                <input
                  id="template-name-input"
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Monsoon Notebook Folio"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="template-desc-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Description
                </label>
                <textarea
                  id="template-desc-input"
                  rows={3}
                  maxLength={280}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the mood, typography pairing, or ideal literary form..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] text-xs leading-relaxed text-[var(--text-primary)] resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="template-category-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Category
                </label>
                <select
                  id="template-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TemplateCategorySlug)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] text-sm text-[var(--text-primary)] cursor-pointer"
                >
                  {TEMPLATE_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Make Public Toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPublic}
                  onClick={() => setIsPublic((prev) => !prev)}
                  className="w-full p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)]/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5">
                    {isPublic ? (
                      <Globe className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-[var(--text-primary)]">
                        Make Public
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                        {isPublic
                          ? 'Other writers can browse and use this template in the Community Gallery.'
                          : 'Private to your personal My Templates library.'}
                      </p>
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      isPublic ? 'bg-[var(--accent-primary)] justify-end' : 'bg-[var(--border-strong)] justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              </div>
            </div>
          </div>

          <footer className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!name.trim() || generatingPreview}
            >
              {!saving ? <Sparkles className="w-3.5 h-3.5" /> : null}
              <span>{saving ? 'Saving Template...' : 'Save Template'}</span>
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
