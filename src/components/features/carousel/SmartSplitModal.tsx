import React, { useEffect, useRef, useState } from 'react';
import { Feather, Scissors, X } from 'lucide-react';
import { SAMPLE_POEMS } from '@/src/lib/carousel/samplePoems';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { SplitSlidesResponse } from '@/src/types/carousel';

interface SmartSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
  initialText?: string;
  initialTitle?: string;
}

export function SmartSplitModal({
  isOpen,
  onClose,
  onNotify,
  initialText = '',
  initialTitle = 'Untitled',
}: SmartSplitModalProps) {
  const { setCarouselState, settings } = useCarouselStore();

  const [textInput, setTextInput] = useState(initialText);
  const [titleInput, setTitleInput] = useState(initialTitle);
  const [contentType, setContentType] = useState<'poem' | 'story' | 'quote'>('poem');
  const [isSplitting, setIsSplitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, () => {
    if (!isSplitting) onClose();
  });

  useEffect(() => {
    if (isOpen) {
      setTitleInput(initialTitle || 'Untitled');
      if (initialText) setTextInput(initialText);
      setErrorMsg(null);
    }
  }, [isOpen, initialTitle, initialText]);

  if (!isOpen) return null;

  const handleSelectSample = (sampleId: string) => {
    const found = SAMPLE_POEMS.find((p) => p.id === sampleId);
    if (!found) return;
    setTitleInput(found.title);
    setTextInput(found.content);
    setErrorMsg(null);
  };

  const handleRunSplit = async () => {
    const trimmed = textInput.trim();
    if (trimmed.length < 5) {
      setErrorMsg('Please enter or paste at least a few poetic lines.');
      return;
    }

    setIsSplitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/split-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          title: titleInput.trim() || 'Untitled',
          contentType,
          authorName: settings.authorName,
          authorHandle: settings.authorHandle,
        }),
      });

      const raw = await res.text();
      let payload: (SplitSlidesResponse | { error?: string }) | null = null;
      try {
        payload = raw ? (JSON.parse(raw) as SplitSlidesResponse | { error?: string }) : null;
      } catch (err) {
        console.error('[SmartSplitModal] Non-JSON response:', err, raw);
      }

      if (!res.ok || !payload || !('slides' in payload) || !Array.isArray(payload.slides)) {
        const rawErr =
          payload && 'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'Could not split manuscript into slides.';
        const errMessage =
          payload && 'message' in payload && typeof payload.message === 'string'
            ? payload.message
            : rawErr;
        setErrorMsg(errMessage);
        onNotify(errMessage);
        return;
      }

      const generatedSlides = payload.slides.map((item, idx) => ({
        id: `slide-split-${Date.now()}-${idx}`,
        type: item.type,
        title: item.title || (item.type === 'cover' ? titleInput : undefined),
        text: item.text,
        layout: item.layout || (item.type === 'cover' ? 'centered' : 'poetry-stanza'),
      }));

      setCarouselState({
        slides: generatedSlides,
        settings: {
          draftTitle: titleInput.trim() || 'Untitled',
        },
      });

      onNotify(`Generated ${generatedSlides.length} carousel slides.`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to call /api/split-slides';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setIsSplitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Smart Carousel Slide Splitter"
      onClick={() => {
        if (!isSplitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-xs select-none"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--bg-primary)] border border-[var(--border)] rounded-xl flex flex-col overflow-hidden shadow-2xl focus:outline-none"
      >
        {/* Header */}
        <header className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)] flex items-center justify-center">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg text-[var(--text-primary)]">
                Smart Carousel Splitting
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Splits your manuscript into 5–8 slides respecting stanzas and Indic scripts.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSplitting}
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Indic / Multilingual Test Samples */}
          <div className="space-y-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Quick Test Samples (English & Indic Scripts)
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_POEMS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample.id)}
                  className="px-2.5 py-1 text-xs rounded-sm border border-[var(--border)] bg-[var(--bg-secondary)]/50 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] transition-colors cursor-pointer"
                >
                  <span>{sample.language}</span>
                  <span className="text-[10px] text-[var(--text-muted)] ml-1">
                    ({sample.scriptLabel})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Title Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="split-title-input"
              className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]"
            >
              Piece Title
            </label>
            <input
              id="split-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="e.g. October Glass"
              className="w-full px-3.5 py-2 text-sm rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)] font-display"
            />
          </div>

          {/* Form / Content Type */}
          <div className="space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Form Type
            </span>
            <div className="inline-flex gap-2">
              {(['poem', 'story', 'quote'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setContentType(t)}
                  className={`px-3 py-1 text-xs capitalize rounded-sm border transition-colors cursor-pointer ${
                    contentType === t
                      ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Raw Text Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="split-text-input"
              className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]"
            >
              Manuscript Text to Split
            </label>
            <textarea
              id="split-text-input"
              rows={8}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste stanzas, poem lines, or story paragraphs here..."
              className="w-full px-3.5 py-2.5 text-xs leading-relaxed rounded-sm border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)] font-literary whitespace-pre-wrap"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-[var(--accent-terracotta)] p-3 rounded-sm border border-[var(--accent-terracotta)]/40 bg-[var(--bg-secondary)]/50">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <footer className="px-6 py-4 border-t border-[var(--border)] bg-[var(--bg-secondary)]/30 flex items-center justify-end gap-3">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isSplitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            loading={isSplitting}
            onClick={() => void handleRunSplit()}
            disabled={textInput.trim().length < 5}
          >
            {!isSplitting ? <Feather className="w-4 h-4 mr-1" /> : null}
            <span>{isSplitting ? 'Splitting Slides...' : 'Generate Carousel Slides'}</span>
          </Button>
        </footer>
      </div>
    </div>
  );
}
