import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import {
  ensureFontsLoaded,
  getExportPixelRatio,
  sanitizeExportFilename,
  triggerFileDownload,
} from '@/src/lib/carousel/exportUtils';
import { supabase } from '@/src/lib/supabase/client';
import { cn } from '@/src/lib/utils/cn';
import type { QuoteCardStyleId } from '@/src/types/muselet';

interface QuoteCardModalProps {
  isOpen: boolean;
  quoteText: string;
  workId: string;
  workSlug: string;
  workTitle: string;
  authorName: string;
  authorHandle: string;
  viewerId: string | null;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

const INDIC_FONT_FALLBACK =
  '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Malayalam", Georgia, serif';

interface QuoteStyleConfig {
  id: QuoteCardStyleId;
  label: string;
  background: string;
  surfaceBorder: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  fontFamily: string;
  quoteWeight: number;
  italicQuote: boolean;
}

const QUOTE_STYLES: Record<QuoteCardStyleId, QuoteStyleConfig> = {
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    background: '#FBF8F6',
    surfaceBorder: '#E6D9D5',
    textColor: '#1E1719',
    mutedColor: '#726166',
    accentColor: '#6E1F33',
    fontFamily: `"Lora", ${INDIC_FONT_FALLBACK}`,
    quoteWeight: 400,
    italicQuote: false,
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    background: '#F3E9D2',
    surfaceBorder: '#D4C2A0',
    textColor: '#2E241B',
    mutedColor: '#6D5B4B',
    accentColor: '#8C5332',
    fontFamily: `"Cormorant Garamond", ${INDIC_FONT_FALLBACK}`,
    quoteWeight: 500,
    italicQuote: true,
  },
  bold: {
    id: 'bold',
    label: 'Bold',
    background: '#140F12',
    surfaceBorder: '#2B1F24',
    textColor: '#F6EFF1',
    mutedColor: '#C6B5BA',
    accentColor: '#D98C9E',
    fontFamily: `"Fraunces", ${INDIC_FONT_FALLBACK}`,
    quoteWeight: 600,
    italicQuote: false,
  },
};

interface ArtboardProps {
  quoteText: string;
  workTitle: string;
  authorName: string;
  authorHandle: string;
  styleConfig: QuoteStyleConfig;
  scale?: number;
}

function QuoteCardArtboard({
  quoteText,
  workTitle,
  authorName,
  authorHandle,
  styleConfig,
  scale = 1,
}: ArtboardProps) {
  const quoteLength = quoteText.length;
  const fontSizePx =
    quoteLength > 340
      ? 34
      : quoteLength > 220
        ? 40
        : quoteLength > 120
          ? 48
          : 56;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left',
        backgroundColor: styleConfig.background,
        color: styleConfig.textColor,
        fontFamily: styleConfig.fontFamily,
        padding: '108px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        position: 'relative',
      }}
    >
      {/* Inner Editorial Frame */}
      <div
        style={{
          position: 'absolute',
          inset: '44px',
          border: `1px solid ${styleConfig.surfaceBorder}`,
          pointerEvents: 'none',
        }}
      />

      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
        }}
      >
        <span
          style={{
            fontSize: '24px',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: styleConfig.accentColor,
            fontFamily: `"Plus Jakarta Sans", ${INDIC_FONT_FALLBACK}`,
            fontWeight: 500,
          }}
        >
          Excerpt
        </span>
        <span
          style={{
            width: '56px',
            height: '2px',
            backgroundColor: styleConfig.accentColor,
            opacity: 0.7,
          }}
        />
      </div>

      {/* Main Quote Body */}
      <div
        style={{
          marginTop: 'auto',
          marginBottom: 'auto',
          paddingTop: '48px',
          paddingBottom: '48px',
        }}
      >
        <div
          style={{
            fontSize: '84px',
            lineHeight: 0.8,
            color: styleConfig.accentColor,
            marginBottom: '20px',
            fontFamily: `"Fraunces", Georgia, serif`,
          }}
        >
          “
        </div>
        <p
          style={{
            fontSize: `${fontSizePx}px`,
            lineHeight: 1.52,
            fontWeight: styleConfig.quoteWeight,
            fontStyle: styleConfig.italicQuote ? 'italic' : 'normal',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            margin: 0,
          }}
        >
          {quoteText}
        </p>
      </div>

      {/* Attribution & Muselet Watermark */}
      <div
        style={{
          borderTop: `1px solid ${styleConfig.surfaceBorder}`,
          paddingTop: '32px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '24px',
        }}
      >
        <div>
          <p
            style={{
              fontSize: '30px',
              fontWeight: 600,
              margin: 0,
              color: styleConfig.textColor,
              fontFamily: `"Fraunces", ${INDIC_FONT_FALLBACK}`,
            }}
          >
            {authorName}
          </p>
          <p
            style={{
              fontSize: '22px',
              margin: '6px 0 0 0',
              color: styleConfig.mutedColor,
              fontFamily: `"Plus Jakarta Sans", ${INDIC_FONT_FALLBACK}`,
            }}
          >
            {workTitle} · @{authorHandle}
          </p>
        </div>

        <span
          style={{
            fontSize: '22px',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: styleConfig.mutedColor,
            fontFamily: `"Fraunces", Georgia, serif`,
            opacity: 0.85,
          }}
        >
          Muselet
        </span>
      </div>
    </div>
  );
}

export function QuoteCardModal({
  isOpen,
  quoteText,
  workId,
  workSlug,
  workTitle,
  authorName,
  authorHandle,
  viewerId,
  onClose,
  onNotify,
}: QuoteCardModalProps) {
  const [selectedStyle, setSelectedStyle] = useState<QuoteCardStyleId>('minimal');
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const exportNodeRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, () => {
    if (!downloading) onClose();
  });

  const styleConfig = useMemo(() => QUOTE_STYLES[selectedStyle], [selectedStyle]);

  if (!isOpen) return null;

  const previewWidth = 312;
  const previewScale = previewWidth / 1080;
  const previewHeight = Math.round(1350 * previewScale);

  const handleDownloadPng = async () => {
    if (!exportNodeRef.current || downloading) return;
    setDownloading(true);
    setErrorMsg(null);

    try {
      await ensureFontsLoaded();
      const dataUrl = await toPng(exportNodeRef.current, {
        width: 1080,
        height: 1350,
        pixelRatio: getExportPixelRatio(),
        cacheBust: true,
        skipFonts: false,
      });

      const blob = await (await fetch(dataUrl)).blob();
      const cleanSlug = sanitizeExportFilename(workSlug || 'quote', 'quote');
      triggerFileDownload(blob, `muselet-quote-${cleanSlug}.png`);

      // Best-effort silent record in quote_shares
      if (supabase) {
        void supabase
          .from('quote_shares')
          .insert({
            work_id: workId,
            viewer_id: viewerId,
            quote_text: quoteText.slice(0, 1200),
          })
          .then(({ error }) => {
            if (error) {
              console.error('[QuoteCardModal] Failed to record quote share:', error);
            }
          });
      }

      onNotify?.('Quote card PNG downloaded');
    } catch (err) {
      console.error('[QuoteCardModal] Export error:', err);
      const msg =
        err instanceof Error ? err.message : 'Unable to export quote card image.';
      setErrorMsg(msg);
      onNotify?.(`Export failed: ${msg}`);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyText = async () => {
    const formatted = `“${quoteText}”\n— ${authorName} (${workTitle})`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      onNotify?.('Quote copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('[QuoteCardModal] Clipboard copy error:', err);
      setErrorMsg('Clipboard access is unavailable in this browser.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-card-modal-title"
      onClick={() => {
        if (!downloading) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-2xl overflow-hidden focus:outline-none"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--border)]">
          <div>
            <h2 id="quote-card-modal-title" className="font-display text-xl">
              Create Quote Card
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              1080 × 1350 · Ready to share as a literary card
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={downloading}
            aria-label="Close quote card modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_240px] gap-6 items-start max-h-[82vh] overflow-y-auto">
          {/* Scaled 1080x1350 Preview */}
          <div className="flex justify-center">
            <div
              className="rounded-sm overflow-hidden shadow-lg border border-[var(--border)]"
              style={{ width: previewWidth, height: previewHeight }}
            >
              <QuoteCardArtboard
                quoteText={quoteText}
                workTitle={workTitle}
                authorName={authorName}
                authorHandle={authorHandle}
                styleConfig={styleConfig}
                scale={previewScale}
              />
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-5">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Card Style
              </span>
              <div className="grid grid-cols-3 md:grid-cols-1 gap-2">
                {(['minimal', 'classic', 'bold'] as QuoteCardStyleId[]).map((id) => {
                  const styleItem = QUOTE_STYLES[id];
                  const active = selectedStyle === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedStyle(id)}
                      className={cn(
                        'flex items-center justify-between gap-3 px-3 py-2.5 rounded-sm border text-xs transition-colors cursor-pointer',
                        active
                          ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/10 text-[var(--text-primary)] font-medium'
                          : 'border-[var(--border)] bg-[var(--bg-secondary)]/35 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <span>{styleItem.label}</span>
                      <span
                        className="w-4 h-4 rounded-full border shrink-0"
                        style={{
                          backgroundColor: styleItem.background,
                          borderColor: styleItem.surfaceBorder,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMsg ? (
              <p role="alert" className="text-xs text-[var(--accent-terracotta)]">
                {errorMsg}
              </p>
            ) : null}

            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="w-full justify-center"
                loading={downloading}
                onClick={() => void handleDownloadPng()}
              >
                {!downloading ? <Download className="w-3.5 h-3.5" /> : null}
                <span>{downloading ? 'Rendering PNG...' : 'Download PNG'}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full justify-center"
                onClick={() => void handleCopyText()}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Offscreen full-resolution 1080x1350 render target */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          width: 1080,
          height: 1350,
          pointerEvents: 'none',
        }}
      >
        <div ref={exportNodeRef} style={{ width: 1080, height: 1350 }}>
          <QuoteCardArtboard
            quoteText={quoteText}
            workTitle={workTitle}
            authorName={authorName}
            authorHandle={authorHandle}
            styleConfig={styleConfig}
          />
        </div>
      </div>
    </div>
  );
}
