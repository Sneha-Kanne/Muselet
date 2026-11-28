import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  QrCode,
  X,
} from 'lucide-react';
import {
  exportAllSlidesZip,
  exportSingleSlideImage,
  exportSlidesPdf,
  generateQrTransferUrl,
} from '@/src/lib/carousel/exportUtils';
import { DIMENSION_CONFIGS } from '@/src/lib/carousel/presets';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { CarouselDimension } from '@/src/types/carousel';

interface CarouselExportModalProps {
  isOpen: boolean;
  initialView?: 'options' | 'qr';
  onClose: () => void;
  onNotify: (message: string) => void;
  renderFullResNode: (index: number, includeSafeZone?: boolean) => Promise<HTMLElement | null>;
}

export function CarouselExportModal({
  isOpen,
  initialView = 'options',
  onClose,
  onNotify,
  renderFullResNode,
}: CarouselExportModalProps) {
  const { slides, activeSlideIndex, settings, setDimension, updateSettings } =
    useCarouselStore();

  const [exportingType, setExportingType] = useState<string | null>(null);
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showQrView, setShowQrView] = useState(initialView === 'qr');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, () => {
    if (!exportingType) onClose();
  });

  useEffect(() => {
    if (!isOpen) {
      setShowQrView(false);
      setQrDataUrl(null);
      setExportingType(null);
      setProgressMsg('');
      setCopiedUrl(false);
      return;
    }
    if (initialView === 'qr') {
      setShowQrView(true);
      void generateQrTransferUrl(window.location.href)
        .then((qr) => setQrDataUrl(qr))
        .catch(() => onNotify('Could not generate QR code.'));
    }
  }, [isOpen, initialView, onNotify]);

  if (!isOpen) return null;

  const quality = settings.exportQuality ?? 2;
  const format = settings.exportFormat ?? 'png';
  const includeSafeZone = Boolean(settings.exportIncludeSafeZone);
  const exportOpts = { quality, format, includeSafeZone, customWidth: settings.customWidth, customHeight: settings.customHeight };

  const handleExportSingle = async () => {
    setExportingType('single');
    setProgressMsg(`Rendering ${quality}x ${format.toUpperCase()} slide...`);
    try {
      const node = await renderFullResNode(activeSlideIndex, includeSafeZone);
      if (!node) throw new Error('Could not render slide artboard.');

      await exportSingleSlideImage(
        node,
        activeSlideIndex,
        settings.dimension,
        settings.draftTitle || 'slide',
        exportOpts
      );
      onNotify(
        `Exported slide ${String(activeSlideIndex + 1).padStart(2, '0')} (${format.toUpperCase()}).`
      );
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed';
      console.error('[ExportModal] Single slide export error:', err);
      onNotify(`Export failed: ${msg}`);
    } finally {
      setExportingType(null);
      setProgressMsg('');
    }
  };

  const handleExportZip = async () => {
    setExportingType('zip');
    try {
      await exportAllSlidesZip(
        (idx) => renderFullResNode(idx, includeSafeZone),
        slides.length,
        settings.dimension,
        settings.draftTitle || 'carousel',
        (p) => setProgressMsg(p.stage),
        exportOpts
      );
      onNotify(`Downloaded ZIP bundle with ${slides.length} slides.`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ZIP export failed';
      console.error('[ExportModal] ZIP export error:', err);
      onNotify(`Export failed: ${msg}`);
    } finally {
      setExportingType(null);
      setProgressMsg('');
    }
  };

  const handleExportPdf = async () => {
    setExportingType('pdf');
    try {
      await exportSlidesPdf(
        (idx) => renderFullResNode(idx, includeSafeZone),
        slides.length,
        settings.dimension,
        settings.draftTitle || 'carousel',
        (p) => setProgressMsg(p.stage),
        exportOpts
      );
      onNotify(`Exported PDF manuscript with ${slides.length} pages.`);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'PDF export failed';
      console.error('[ExportModal] PDF export error:', err);
      onNotify(`Export failed: ${msg}`);
    } finally {
      setExportingType(null);
      setProgressMsg('');
    }
  };

  const handleGenerateQr = async () => {
    setExportingType('qr');
    setProgressMsg('Generating mobile transfer QR code...');
    try {
      const qr = await generateQrTransferUrl(window.location.href);
      setQrDataUrl(qr);
      setShowQrView(true);
    } catch (err) {
      console.error('[ExportModal] QR error:', err);
      onNotify('Could not generate QR code.');
    } finally {
      setExportingType(null);
      setProgressMsg('');
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      onNotify('Studio link copied');
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify('Could not copy link');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Carousel Spreads"
      onClick={() => {
        if (!exportingType) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-sm select-none"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded-xl flex flex-col overflow-hidden shadow-2xl focus:outline-none max-h-[90vh]"
      >
        {/* Header */}
        <header className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg text-[var(--text-primary)]">
              {showQrView ? 'Mobile QR Transfer' : 'Export Settings & Downloads'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-mono">
              {settings.dimension} · {slides.length} slides · {quality}x{' '}
              {format.toUpperCase()}
            </p>
          </div>

          <button
            type="button"
            disabled={Boolean(exportingType)}
            onClick={onClose}
            aria-label="Close export modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {showQrView ? (
            <div className="space-y-5 text-center">
              <div className="w-60 h-60 mx-auto p-3 bg-white rounded-xl border border-[var(--border)] flex items-center justify-center shadow-md">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Transfer Code"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
                )}
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="font-display text-base text-[var(--text-primary)]">
                  Scan to Open &amp; Download on Mobile
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Point your phone camera at this QR code to open this carousel spread
                  and save high-resolution slides straight to your camera roll.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button variant="secondary" size="sm" onClick={() => void handleCopyUrl()}>
                  {copiedUrl ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedUrl ? 'Copied Link' : 'Copy Link'}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowQrView(false)}
                >
                  Back to Export Options
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Export Configuration Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/40">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-muted)] block">
                    Dimensions
                  </label>
                  <select
                    value={settings.dimension}
                    onChange={(e) => setDimension(e.target.value as CarouselDimension)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] text-xs font-mono text-[var(--text-primary)]"
                  >
                    {(['1080x1350', '1080x1080', '1080x1920'] as CarouselDimension[]).map(
                      (dim) => (
                        <option key={dim} value={dim}>
                          {dim} ({DIMENSION_CONFIGS[dim].label})
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-muted)] block">
                    Quality
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {([3, 2, 1] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => updateSettings({ exportQuality: q })}
                        className={`py-1.5 rounded-lg border text-xs font-mono cursor-pointer transition-colors ${
                          quality === q
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)] font-semibold'
                            : 'border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {q}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-muted)] block">
                    Format
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {(['png', 'jpeg'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => updateSettings({ exportFormat: fmt })}
                        className={`py-1.5 rounded-lg border text-xs font-mono uppercase cursor-pointer transition-colors ${
                          format === fmt
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)] font-semibold'
                            : 'border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-muted)] block">
                    Safe Zone Guides
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { label: 'No', val: false },
                      { label: 'Yes', val: true },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => updateSettings({ exportIncludeSafeZone: opt.val })}
                        className={`py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          includeSafeZone === opt.val
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)] font-semibold'
                            : 'border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  disabled={Boolean(exportingType)}
                  onClick={() => void handleExportSingle()}
                  className="text-left p-4 rounded-xl border border-[var(--border)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/30 hover:bg-[var(--bg-secondary)]/70 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] group-hover:border-[var(--accent-primary)]">
                      {exportingType === 'single' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Slide {String(activeSlideIndex + 1).padStart(2, '0')} · {format.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="font-display text-base text-[var(--text-primary)]">
                    Download Current Slide
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Render active slide at full {settings.dimension} resolution ({quality}x).
                  </p>
                </button>

                <button
                  type="button"
                  disabled={Boolean(exportingType)}
                  onClick={() => void handleExportZip()}
                  className="text-left p-4 rounded-xl border border-[var(--border)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/30 hover:bg-[var(--bg-secondary)]/70 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] group-hover:border-[var(--accent-primary)]">
                      {exportingType === 'zip' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      ) : (
                        <Archive className="w-4 h-4" />
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      {slides.length} files · ZIP
                    </span>
                  </div>
                  <h3 className="font-display text-base text-[var(--text-primary)]">
                    Download All (ZIP)
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Sequenced slides packaged into a clean swipe-ready ZIP archive.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={Boolean(exportingType)}
                  onClick={() => void handleExportPdf()}
                  className="text-left p-4 rounded-xl border border-[var(--border)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/30 hover:bg-[var(--bg-secondary)]/70 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] group-hover:border-[var(--accent-primary)]">
                      {exportingType === 'pdf' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      {Math.max(2, quality)}x PNG · PDF
                    </span>
                  </div>
                  <h3 className="font-display text-base text-[var(--text-primary)]">
                    Download as PDF
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Multi-page high-resolution PDF with crisp lossless typography for reading proofs and print.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={Boolean(exportingType)}
                  onClick={() => void handleGenerateQr()}
                  className="text-left p-4 rounded-xl border border-[var(--border)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/30 hover:bg-[var(--bg-secondary)]/70 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border)] flex items-center justify-center text-[var(--text-primary)] group-hover:border-[var(--accent-primary)]">
                      {exportingType === 'qr' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Mobile transfer
                    </span>
                  </div>
                  <h3 className="font-display text-base text-[var(--text-primary)]">
                    QR Code for Mobile
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Scan to open this spread on your phone for instant camera-roll saves.
                  </p>
                </button>
              </div>
            </>
          )}

          {exportingType && (
            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/60 flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)] shrink-0" />
              <p className="text-xs text-[var(--text-primary)] font-mono">
                {progressMsg || 'Processing export...'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
