import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Download,
  Feather,
  History,
  Maximize2,
  Minimize2,
  PanelLeft,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import { EditorFormattingToolbar } from '@/src/components/features/editor/EditorFormattingToolbar';
import { Button } from '@/src/components/ui/Button';
import {
  getEditorCssVars,
  isHexColorDark,
  normalizeDraftFormatting,
  serializeDraftFormatting,
} from '@/src/lib/editor/draftFormatting';
import type { DraftRow } from '@/src/lib/supabase/database.types';
import { cn } from '@/src/lib/utils/cn';
import {
  countWords,
  SaveStatus,
} from '@/src/stores/useWritingStore';
import type { ContentType, DraftFormatting } from '@/src/types/muselet';

interface EditorCanvasPaneProps {
  draft: DraftRow | null;
  saveStatus: SaveStatus;
  isFocusMode: boolean;
  versionsCount: number;
  savingVersion: boolean;
  creatingDraft?: boolean;
  onOpenMobileList: () => void;
  onBackToDrafts?: () => void;
  onCreateDraft: () => void;
  onChangeTitle: (title: string) => void;
  onChangeContent: (content: string) => void;
  onChangeType: (type: ContentType) => void;
  onChangeFormatting: (formatting: DraftFormatting) => void;
  onSaveVersion: () => Promise<void>;
  onOpenHistory: () => void;
  onExportTxt: () => void;
  onAnalyzeDraft: () => void;
  onDesignCarousel: () => void;
  onPublishDraft: () => void;
  onToggleFocus: () => void;
}

export function EditorCanvasPane({
  draft,
  saveStatus,
  isFocusMode,
  versionsCount,
  savingVersion,
  creatingDraft = false,
  onOpenMobileList,
  onBackToDrafts,
  onCreateDraft,
  onChangeTitle,
  onChangeContent,
  onChangeType,
  onChangeFormatting,
  onSaveVersion,
  onOpenHistory,
  onExportTxt,
  onAnalyzeDraft,
  onDesignCarousel,
  onPublishDraft,
  onToggleFocus,
}: EditorCanvasPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-expand textarea height seamlessly to prevent internal scrollbars
  const formattingKey = draft?.formatting ? JSON.stringify(draft.formatting) : '';
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(360, el.scrollHeight)}px`;
  }, [draft?.content, draft?.id, draft?.content_type, formattingKey, isFocusMode]);

  const metrics = useMemo(() => {
    const text = draft?.content ?? '';
    const words = countWords(text);
    const chars = text.length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return { words, chars, minutes };
  }, [draft?.content]);

  if (!draft) {
    return (
      <div className="h-full min-h-[70vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md space-y-5">
          <div className="mx-auto w-12 h-12 rounded-full border border-[var(--border)] bg-[var(--bg-secondary)]/60 flex items-center justify-center text-[var(--text-muted)]">
            <Feather className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div className="space-y-2">
            <p className="font-editorial italic text-2xl text-[var(--text-primary)]">
              Select a draft to begin, or create a new one.
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Your words autosave quietly to your desk across English, हिन्दी,
              తెలుగు, தமிழ், and മലയാളം.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button variant="primary" size="sm" loading={creatingDraft} onClick={onCreateDraft}>
              {creatingDraft ? 'Creating...' : 'Create a New Draft'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenMobileList}
              className="lg:hidden"
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span>Browse Drafts</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const activeFormatting = normalizeDraftFormatting(draft.formatting);
  const editorCssVars = getEditorCssVars(activeFormatting);
  const isPaperDark = isHexColorDark(activeFormatting.backgroundColor);
  void serializeDraftFormatting;

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const value = el.value;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    const applyEdit = (nextText: string, nextCursorStart: number, nextCursorEnd = nextCursorStart) => {
      onChangeContent(nextText);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = nextCursorStart;
          textareaRef.current.selectionEnd = nextCursorEnd;
        }
      });
    };

    // Tab -> insert 2 spaces instead of losing focus
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (value.slice(lineStart, lineStart + 2) === '  ') {
          const next = value.slice(0, lineStart) + value.slice(lineStart + 2);
          applyEdit(next, Math.max(lineStart, start - 2), Math.max(lineStart, end - 2));
        }
        return;
      }
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      applyEdit(next, start + 2);
      return;
    }

    // Enter -> preserve leading indentation / stanza spacing cleanly
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const indentMatch = currentLine.match(/^(\s+)/);
      if (indentMatch) {
        e.preventDefault();
        const indent = indentMatch[1];
        const next = `${value.slice(0, start)}\n${indent}${value.slice(end)}`;
        applyEdit(next, start + 1 + indent.length);
      }
      return;
    }

    // Markdown wrapping shortcuts: Cmd/Ctrl + B (**bold**) and Cmd/Ctrl + I (*italic*)
    if ((e.metaKey || e.ctrlKey) && !e.altKey) {
      const lower = e.key.toLowerCase();
      if (lower === 'b' || lower === 'i') {
        e.preventDefault();
        const marker = lower === 'b' ? '**' : '*';
        const selected = value.slice(start, end);
        const next = `${value.slice(0, start)}${marker}${selected}${marker}${value.slice(end)}`;
        if (selected.length > 0) {
          applyEdit(next, start + marker.length, end + marker.length);
        } else {
          applyEdit(next, start + marker.length);
        }
        return;
      }
    }

    // Backspace inside empty pair deletes both characters
    if (e.key === 'Backspace' && start === end && start > 0) {
      const prevChar = value[start - 1];
      const nextChar = value[start];
      if (
        (prevChar === '(' && nextChar === ')') ||
        (prevChar === '"' && nextChar === '"') ||
        (prevChar === "'" && nextChar === "'")
      ) {
        e.preventDefault();
        const next = `${value.slice(0, start - 1)}${value.slice(start + 1)}`;
        applyEdit(next, start - 1);
        return;
      }
    }

    // Skip over already-inserted closing quote/paren
    if ((e.key === ')' || e.key === '"' || e.key === "'") && start === end && value[start] === e.key) {
      e.preventDefault();
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 1;
          textareaRef.current.selectionEnd = start + 1;
        }
      });
      return;
    }

    // Auto-pairing for (, ", and opening '
    const pairs: Record<string, string> = {
      '(': ')',
      '"': '"',
      "'": "'",
    };
    const closing = pairs[e.key];
    if (closing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Avoid auto-pairing apostrophe mid-word (e.g., don't, it's) when nothing is selected
      if (e.key === "'" && start === end && start > 0) {
        const charBefore = value[start - 1];
        if (!/[\s(\n\r[]/.test(charBefore)) {
          return;
        }
      }
      e.preventDefault();
      const selected = value.slice(start, end);
      const next = `${value.slice(0, start)}${e.key}${selected}${closing}${value.slice(end)}`;
      if (selected.length > 0) {
        applyEdit(next, start + 1, end + 1);
      } else {
        applyEdit(next, start + 1);
      }
    }
  };

  return (
    <div
      className={cn(
        'relative min-h-full flex flex-col justify-between',
        isFocusMode ? 'min-h-screen px-6 py-8 md:px-12 md:py-12' : 'p-5 md:p-10'
      )}
    >
      {/* Top Toolbar (or minimal Focus exit button) */}
      {isFocusMode ? (
        <div className="flex items-center justify-between gap-4 pb-8 max-w-[65ch] w-full mx-auto">
          <span className="text-xs text-[var(--text-muted)]">
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'saved'
                ? 'Saved'
                : saveStatus === 'unsaved'
                  ? 'Editing...'
                  : ''}
          </span>
          <button
            type="button"
            onClick={onToggleFocus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] rounded-sm bg-[var(--bg-secondary)]/50 transition-colors cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit Focus (Esc)</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[var(--border)]">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBackToDrafts ?? onOpenMobileList}
              aria-label="Back to drafts"
              className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to drafts</span>
            </button>

            {/* Content Type Toggle */}
            <div
              role="group"
              aria-label="Content type"
              className="inline-flex items-center gap-0.5 p-1 rounded-sm bg-[var(--bg-secondary)] border border-[var(--border)]"
            >
              {(['poem', 'story', 'quote', 'note'] as ContentType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => onChangeType(type)}
                  className={cn(
                    'px-2.5 py-1 text-xs capitalize rounded-xs transition-colors cursor-pointer whitespace-nowrap',
                    draft.content_type === type
                      ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] font-medium shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              loading={savingVersion}
              onClick={() => void onSaveVersion()}
            >
              {!savingVersion ? <Save className="w-3.5 h-3.5" /> : null}
              <span>{savingVersion ? 'Saving...' : 'Save Version'}</span>
            </Button>

            <Button variant="ghost" size="sm" onClick={onOpenHistory}>
              <History className="w-3.5 h-3.5" />
              <span>History ({versionsCount})</span>
            </Button>

            <Button variant="ghost" size="sm" onClick={onExportTxt}>
              <Download className="w-3.5 h-3.5" />
              <span>Export .txt</span>
            </Button>

            <Button variant="ghost" size="sm" onClick={onAnalyzeDraft}>
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Analyze</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={onDesignCarousel}
              className="border-[var(--accent-terracotta)]/40 text-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta)]/10"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Design as Carousel</span>
            </Button>

            <Button variant="primary" size="sm" onClick={onPublishDraft}>
              <Send className="w-3.5 h-3.5" />
              <span>Publish</span>
            </Button>

            <Button variant="outline" size="sm" onClick={onToggleFocus}>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Focus</span>
            </Button>
          </div>
        </div>
      )}

      {/* Centered Paper Canvas (max-width 65ch) */}
      <div className="flex-1 w-full max-w-[70ch] mx-auto py-8 md:py-10 space-y-5">
        {/* Rich Text Formatting Toolbar */}
        <EditorFormattingToolbar
          formatting={activeFormatting}
          onChange={onChangeFormatting}
        />

        <div
          style={{
            ...editorCssVars,
            backgroundColor: 'var(--editor-bg-color)',
            color: 'var(--editor-text-color)',
          }}
          className={cn(
            'rounded-xl border px-6 py-8 md:px-10 md:py-10 space-y-6 transition-colors duration-200',
            isPaperDark
              ? 'border-[#342C2F] shadow-lg'
              : 'border-[var(--border)] shadow-xs'
          )}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4 min-h-[20px]">
              <span
                className={cn(
                  'text-[11px] capitalize',
                  isPaperDark ? 'text-white/55' : 'text-[var(--text-muted)]'
                )}
              >
                {draft.content_type}
              </span>
              <span
                aria-live="polite"
                className={cn(
                  'inline-flex items-center gap-1 text-[11px] transition-opacity duration-300',
                  saveStatus === 'idle' ? 'opacity-0' : 'opacity-100',
                  saveStatus === 'error'
                    ? 'text-[var(--accent-terracotta)]'
                    : isPaperDark
                      ? 'text-white/60'
                      : 'text-[var(--text-muted)]'
                )}
              >
                {saveStatus === 'saved' ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Saved</span>
                  </>
                ) : saveStatus === 'saving' ? (
                  <span>Saving...</span>
                ) : saveStatus === 'unsaved' ? (
                  <span>Unsaved changes</span>
                ) : saveStatus === 'error' ? (
                  <span>Save failed</span>
                ) : null}
              </span>
            </div>

            <input
              type="text"
              data-editor-bare="true"
              aria-label="Draft title"
              value={draft.title}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder="Untitled"
              style={{
                color: 'var(--editor-text-color)',
              }}
              className={cn(
                'w-full bg-transparent border-0 p-0 font-display text-3xl md:text-4xl leading-tight tracking-tight focus:outline-none',
                isPaperDark
                  ? 'placeholder:text-white/35'
                  : 'placeholder:text-black/30',
                activeFormatting.textAlign === 'center' && 'text-center',
                activeFormatting.textAlign === 'right' && 'text-right'
              )}
            />
          </div>

          <textarea
            ref={textareaRef}
            data-editor-bare="true"
            aria-label="Manuscript editor"
            value={draft.content}
            onChange={(e) => onChangeContent(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder="Begin writing..."
            spellCheck={true}
            style={{
              fontFamily: 'var(--editor-font-family)',
              fontSize: 'var(--editor-font-size)',
              fontWeight: 'var(--editor-font-weight)',
              color: 'var(--editor-text-color)',
              textAlign: 'var(--editor-text-align)' as React.CSSProperties['textAlign'],
              lineHeight: 'var(--editor-line-height)',
              letterSpacing: 'var(--editor-letter-spacing)',
            }}
            className={cn(
              'w-full bg-transparent border-0 p-0 resize-none overflow-hidden focus:outline-none whitespace-pre-wrap',
              isPaperDark
                ? 'placeholder:text-white/35'
                : 'placeholder:text-black/30'
            )}
          />
        </div>
      </div>

      {/* Bottom: Live Counters + Keyboard Shortcut Hints */}
      <div className="w-full max-w-[65ch] mx-auto pt-6 border-t border-[var(--border)]/60 flex flex-col gap-3">
        <div className="flex items-center justify-end gap-4 text-xs text-[var(--text-muted)] tabular-nums">
          <span>{metrics.words} words</span>
          <span aria-hidden="true">·</span>
          <span>{metrics.chars} characters</span>
          <span aria-hidden="true">·</span>
          <span>{metrics.minutes} min read</span>
        </div>
        {!isFocusMode && (
          <div className="flex items-center justify-center gap-3 pb-1 text-[10px] text-[var(--text-muted)]/60 font-mono">
            <span><kbd className="opacity-70">Ctrl+S</kbd> save</span>
            <span aria-hidden="true">·</span>
            <span><kbd className="opacity-70">Ctrl+Shift+F</kbd> focus mode</span>
            <span aria-hidden="true">·</span>
            <span><kbd className="opacity-70">Ctrl+E</kbd> export</span>
            <span aria-hidden="true">·</span>
            <span><kbd className="opacity-70">Tab</kbd> indent</span>
          </div>
        )}
      </div>
    </div>
  );
}
