import React, { useRef } from 'react';
import { Settings2, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { DIMENSION_CONFIGS } from '@/src/lib/carousel/presets';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { CarouselDimension } from '@/src/types/carousel';

interface CarouselSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenExport: () => void;
}

export function CarouselSettingsModal({
  isOpen,
  onClose,
  onOpenExport,
}: CarouselSettingsModalProps) {
  const { settings, setDimension, updateSettings } = useCarouselStore();
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, onClose);

  if (!isOpen) return null;

  const quality = settings.exportQuality ?? 2;
  const format = settings.exportFormat ?? 'png';
  const includeSafeZone = Boolean(settings.exportIncludeSafeZone);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global and Export Settings"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/75 backdrop-blur-sm select-none"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[var(--bg-primary)] text-[var(--text-primary)] border border-[var(--border)] rounded-xl flex flex-col overflow-hidden shadow-2xl focus:outline-none"
      >
        <header className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Settings2 className="w-4 h-4 text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-lg text-[var(--text-primary)]">
                Studio &amp; Export Settings
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Dimensions, colophon metadata, and export defaults
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          {/* Carousel Title & Handle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Spread Title
              </label>
              <input
                type="text"
                value={settings.draftTitle || ''}
                onChange={(e) => updateSettings({ draftTitle: e.target.value })}
                placeholder="Untitled Spread"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/50 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Author Handle
              </label>
              <input
                type="text"
                value={settings.authorHandle || ''}
                onChange={(e) => updateSettings({ authorHandle: e.target.value })}
                placeholder="@muselet"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/50 text-xs font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Dimensions */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Dimensions
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['1080x1350', '1080x1080', '1080x1920'] as CarouselDimension[]).map(
                (dim) => {
                  const cfg = DIMENSION_CONFIGS[dim];
                  const active = settings.dimension === dim;
                  return (
                    <button
                      key={dim}
                      type="button"
                      onClick={() => setDimension(dim)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)] ring-1 ring-[var(--accent-brand)]/30'
                          : 'border-[var(--border)] bg-[var(--bg-secondary)]/30 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <p className="text-xs font-medium">{cfg.label}</p>
                      <p className="text-[10px] font-mono text-[var(--text-muted)]">
                        {dim}
                      </p>
                    </button>
                  );
                }
              )}
            </div>

            {/* Custom canvas size */}
            <div className="mt-2 p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/30 space-y-2">
              <button
                type="button"
                onClick={() => setDimension('custom')}
                className={`w-full p-2 rounded-lg border text-left transition-all cursor-pointer ${
                  settings.dimension === 'custom'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)] ring-1 ring-[var(--accent-brand)]/30'
                    : 'border-[var(--border)] bg-[var(--bg-secondary)]/30 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <p className="text-xs font-medium">Custom size</p>
                <p className="text-[10px] font-mono text-[var(--text-muted)]">
                  {settings.customWidth ?? 1080} × {settings.customHeight ?? 1350} px
                </p>
              </button>

              {settings.dimension === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 block">
                    <span className="text-[10px] text-[var(--text-muted)] block">Width (px)</span>
                    <input
                      type="number"
                      min={240}
                      max={4000}
                      step={10}
                      value={settings.customWidth ?? 1080}
                      onChange={(e) => updateSettings({ customWidth: Math.max(240, Math.min(4000, Number(e.target.value) || 1080)), dimension: 'custom' })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs font-mono text-[var(--text-primary)]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[10px] text-[var(--text-muted)] block">Height (px)</span>
                    <input
                      type="number"
                      min={240}
                      max={4000}
                      step={10}
                      value={settings.customHeight ?? 1350}
                      onChange={(e) => updateSettings({ customHeight: Math.max(240, Math.min(4000, Number(e.target.value) || 1350)), dimension: 'custom' })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs font-mono text-[var(--text-primary)]"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Export Quality */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Export Quality
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ exportQuality: 3 })}
                className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-all cursor-pointer ${
                  quality === 3
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                }`}
              >
                <span className="block">Ultra (3x)</span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Print &amp; 3240px crisp
                </span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ exportQuality: 2 })}
                className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-all cursor-pointer ${
                  quality === 2
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                }`}
              >
                <span className="block">High (2x)</span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Instagram standard
                </span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ exportQuality: 1 })}
                className={`px-3 py-2.5 rounded-lg border text-xs font-medium text-left transition-all cursor-pointer ${
                  quality === 1
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                }`}
              >
                <span className="block">Standard (1x)</span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Fastest export
                </span>
              </button>
            </div>
          </div>

          {/* File Format & Safe Zone Guides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                File Format
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['png', 'jpeg'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => updateSettings({ exportFormat: fmt })}
                    className={`px-3 py-2 rounded-lg border text-xs font-mono uppercase transition-all cursor-pointer ${
                      format === fmt
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)] font-semibold'
                        : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Include Safe Zone Guides
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateSettings({ exportIncludeSafeZone: false })}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                    !includeSafeZone
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)] font-semibold'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                  }`}
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ exportIncludeSafeZone: true })}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                    includeSafeZone
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)] font-semibold'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]/40'
                  }`}
                >
                  Yes
                </button>
              </div>
            </div>
          </div>
        </div>

        <footer className="px-6 py-4 border-t border-[var(--border)] bg-[var(--bg-secondary)]/40 flex items-center justify-end gap-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Done
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onClose();
              onOpenExport();
            }}
          >
            Open Export Options
          </Button>
        </footer>
      </div>
    </div>
  );
}
