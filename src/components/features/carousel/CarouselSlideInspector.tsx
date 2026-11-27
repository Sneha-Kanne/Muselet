import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  Copy,
  Image as ImageIcon,
  ImagePlus,
  Italic,
  Layers,
  Shapes,
  Sliders,
  Trash2,
  Type,
  Underline,
} from 'lucide-react';
import { SketchPicker } from 'react-color';
import { DIMENSION_CONFIGS, INDIC_FONT_FALLBACK } from '@/src/lib/carousel/presets';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type {
  CarouselDimension,
  SlideRole,
  SlideTransitionType,
} from '@/src/types/carousel';

interface CarouselSlideInspectorProps {
  onNotify?: (message: string) => void;
  onRequestDeleteElement?: (elementId: string) => void;
}

const FONT_FAMILIES = [
  { label: 'Playfair Display', value: `"Playfair Display", Georgia, ${INDIC_FONT_FALLBACK}` },
  { label: 'Cormorant Garamond', value: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}` },
  { label: 'Lora Literary', value: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}` },
  { label: 'Fraunces Display', value: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}` },
  { label: 'Plus Jakarta Sans', value: `"Plus Jakarta Sans", sans-serif, ${INDIC_FONT_FALLBACK}` },
  { label: 'Noto Sans (Indic)', value: INDIC_FONT_FALLBACK },
];

const QUICK_COLORS = [
  '#1E1719',
  '#46373B',
  '#945862',
  '#B07D85',
  '#C88F98',
  '#FBF8F6',
  '#F5EFE6',
  '#D4AF37',
  '#4E7250',
  '#FFFFFF',
];

export function CarouselSlideInspector({
  onNotify,
  onRequestDeleteElement,
}: CarouselSlideInspectorProps) {
  const {
    slides,
    activeSlideIndex,
    selectedElementId,
    settings,
    setDimension,
    updateSettings,
    updateSlide,
    toggleSlideRole,
    setSelectedElementId,
    updateElementInSlide,
    duplicateElementInSlide,
    removeElementFromSlide,
    bringElementToFront,
    sendElementToBack,
  } = useCarouselStore();

  const dimConfig = DIMENSION_CONFIGS[settings.dimension];

  const [showColorPicker, setShowColorPicker] = useState(false);
  const replaceImgRef = useRef<HTMLInputElement | null>(null);

  const slide = slides[activeSlideIndex];
  if (!slide) {
    return (
      <aside className="w-full md:w-[280px] md:h-full bg-[var(--bg-primary)] border-l border-[var(--border)] p-5 text-xs text-[var(--text-muted)]">
        No slide selected.
      </aside>
    );
  }

  const selectedElement = selectedElementId
    ? (slide.elements ?? []).find((el) => el.id === selectedElementId) ?? null
    : null;

  const handleReplaceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedElement) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onNotify?.('Please choose a JPG, PNG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateElementInSlide(activeSlideIndex, selectedElement.id, {
          content: reader.result,
        });
        onNotify?.('Image replaced.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <aside
      aria-label="Context inspector panel"
      className="w-full md:w-[280px] md:h-full bg-[var(--bg-primary)] text-[var(--text-primary)] border-l border-[var(--border)] flex flex-col shrink-0 select-none overflow-hidden"
    >
      {/* Inspector Header */}
      <header className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between shrink-0 bg-[var(--bg-secondary)]/35">
        <div className="flex items-center gap-2 min-w-0">
          {selectedElement?.type === 'text' ? (
            <Type className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
          ) : selectedElement ? (
            <Layers className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
          ) : (
            <Sliders className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
          )}
          <span className="text-xs font-medium text-[var(--text-primary)] truncate">
            {selectedElement?.type === 'text'
              ? 'Text Properties'
              : selectedElement?.type === 'image'
                ? 'Image Properties'
                : selectedElement?.type === 'graphic'
                  ? 'Graphic Properties'
                  : 'Slide Settings'}
          </span>
        </div>

        {selectedElement && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => duplicateElementInSlide(activeSlideIndex, selectedElement.id)}
              title="Duplicate element"
              aria-label="Duplicate element"
              className="p-1.5 rounded-md hover:bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onRequestDeleteElement
                  ? onRequestDeleteElement(selectedElement.id)
                  : removeElementFromSlide(activeSlideIndex, selectedElement.id)
              }
              title="Delete element"
              aria-label="Delete element"
              className="p-1.5 rounded-md hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* CASE 1: NOTHING SELECTED -> GLOBAL SLIDE SETTINGS */}
        {!selectedElement && (
          <>
            <section className="space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                Canvas Dimensions
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {(['1080x1350', '1080x1080', '1080x1920'] as CarouselDimension[]).map(
                  (dim) => {
                    const cfg = DIMENSION_CONFIGS[dim];
                    const active = settings.dimension === dim;
                    return (
                      <button
                        key={dim}
                        type="button"
                        onClick={() => setDimension(dim)}
                        className={`px-3 py-2 rounded-lg border text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/12 text-[var(--text-primary)] font-medium'
                            : 'border-[var(--border)] bg-[var(--bg-secondary)]/30 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span>{cfg.label}</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {dim}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
            </section>

            {/* Slide Duration Slider */}
            <section className="space-y-1.5 pt-3 border-t border-[var(--border)]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Slide Duration</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {slide.durationSeconds ?? settings.slideDurationSeconds ?? 5}s
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="15"
                step="1"
                value={slide.durationSeconds ?? settings.slideDurationSeconds ?? 5}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateSlide(activeSlideIndex, { durationSeconds: val });
                  updateSettings({ slideDurationSeconds: val });
                }}
                className="w-full accent-[var(--accent-primary)] cursor-pointer"
              />
            </section>

            {/* Transition Selector */}
            <section className="space-y-2 pt-3 border-t border-[var(--border)]">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                Slide Transition
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'fade', label: 'Fade' },
                    { id: 'slide', label: 'Slide' },
                    { id: 'dissolve', label: 'Dissolve' },
                    { id: 'none', label: 'Cut' },
                  ] as const
                ).map((item) => {
                  const current =
                    slide.transition ?? settings.slideTransition ?? 'fade';
                  const active = current === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        updateSlide(activeSlideIndex, {
                          transition: item.id as SlideTransitionType,
                        });
                        updateSettings({
                          slideTransition: item.id as SlideTransitionType,
                        });
                      }}
                      className={`py-1.5 px-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)] font-medium'
                          : 'border-[var(--border)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Slide Role */}
            <section className="space-y-2 pt-3 border-t border-[var(--border)]">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                Slide Role
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['cover', 'content', 'closing', 'signature'] as SlideRole[]).map(
                  (role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleSlideRole(activeSlideIndex, role)}
                      className={`py-1.5 rounded-lg border text-xs capitalize transition-colors cursor-pointer ${
                        slide.type === role
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)] font-medium'
                          : 'border-[var(--border)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {role}
                    </button>
                  )
                )}
              </div>
            </section>

            {/* Running Footer Toggle */}
            <section className="pt-3 border-t border-[var(--border)]">
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/25 cursor-pointer">
                <div>
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    Colophon Footer
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Show handle &amp; slide number at bottom
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settings.showWatermarkFooter)}
                  onChange={(e) =>
                    updateSettings({ showWatermarkFooter: e.target.checked })
                  }
                  className="rounded accent-[var(--accent-primary)] cursor-pointer"
                />
              </label>
            </section>

            {/* Slide Layers List */}
            <section className="space-y-2 pt-3 border-t border-[var(--border)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Layers ({(slide.elements ?? []).length})
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Top → Bottom
                </span>
              </div>
              {(slide.elements ?? []).length === 0 ? (
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed py-2">
                  No elements on this slide yet. Add text, photos, or graphics from the left panel.
                </p>
              ) : (
                <div className="space-y-1 max-h-56 overflow-y-auto pr-0.5">
                  {[...(slide.elements ?? [])]
                    .sort((a, b) => (b.styles?.zIndex ?? 1) - (a.styles?.zIndex ?? 1))
                    .map((el) => {
                      const LayerIcon =
                        el.type === 'text'
                          ? Type
                          : el.type === 'image'
                            ? ImageIcon
                            : Shapes;
                      const label =
                        el.type === 'text'
                          ? el.content?.trim() || 'Empty text'
                          : el.type === 'image'
                            ? 'Photo layer'
                            : el.graphicId?.replace(/-/g, ' ') || 'Graphic';
                      return (
                        <div
                          key={el.id}
                          className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/25 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-brand)]/40 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedElementId(el.id)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <LayerIcon className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                            <span className="text-xs text-[var(--text-primary)] truncate">
                              {label}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onRequestDeleteElement
                                ? onRequestDeleteElement(el.id)
                                : removeElementFromSlide(activeSlideIndex, el.id)
                            }
                            aria-label="Delete layer"
                            title="Delete layer"
                            className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>
          </>
        )}

        {/* CASE 2: TEXT ELEMENT SELECTED */}
        {selectedElement && selectedElement.type === 'text' && (
          <>
            {/* Text Content Box */}
            <section className="space-y-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                Text Content
              </span>
              <textarea
                rows={3}
                value={selectedElement.content || ''}
                onChange={(e) =>
                  updateElementInSlide(activeSlideIndex, selectedElement.id, {
                    content: e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/30 text-xs leading-relaxed text-[var(--text-primary)] resize-y"
              />
            </section>

            {/* Font Family */}
            <section className="space-y-1.5 pt-2 border-t border-[var(--border)]">
              <label
                htmlFor="rnd-font-family"
                className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block"
              >
                Font Family
              </label>
              <select
                id="rnd-font-family"
                value={selectedElement.styles.fontFamily || FONT_FAMILIES[1].value}
                onChange={(e) =>
                  updateElementInSlide(activeSlideIndex, selectedElement.id, {
                    styles: { fontFamily: e.target.value },
                  })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/40 text-xs text-[var(--text-primary)]"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f.label} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </section>

            {/* Font Size Slider (12px - 72px) */}
            <section className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Font Size</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {selectedElement.styles.fontSize ?? 20}px
                </span>
              </div>
              <input
                type="range"
                min="12"
                max="72"
                step="1"
                value={selectedElement.styles.fontSize ?? 20}
                onChange={(e) =>
                  updateElementInSlide(activeSlideIndex, selectedElement.id, {
                    styles: { fontSize: Number(e.target.value) },
                  })
                }
                className="w-full accent-[var(--accent-primary)] cursor-pointer"
              />
            </section>

            {/* Bold, Italic, Underline + Alignment */}
            <section className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: {
                        fontWeight:
                          selectedElement.styles.fontWeight === 'bold'
                            ? 'normal'
                            : 'bold',
                      },
                    })
                  }
                  className={`py-1.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    selectedElement.styles.fontWeight === 'bold'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)]'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                  title="Bold"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: {
                        fontStyle:
                          selectedElement.styles.fontStyle === 'italic'
                            ? 'normal'
                            : 'italic',
                      },
                    })
                  }
                  className={`py-1.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    selectedElement.styles.fontStyle === 'italic'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)]'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                  title="Italic"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: {
                        textDecoration:
                          selectedElement.styles.textDecoration === 'underline'
                            ? 'none'
                            : 'underline',
                      },
                    })
                  }
                  className={`py-1.5 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    selectedElement.styles.textDecoration === 'underline'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-brand)]/15 text-[var(--text-primary)]'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                  title="Underline"
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/35">
                {(
                  [
                    { id: 'left', icon: AlignLeft },
                    { id: 'center', icon: AlignCenter },
                    { id: 'right', icon: AlignRight },
                    { id: 'justify', icon: AlignJustify },
                  ] as const
                ).map((a) => {
                  const Icon = a.icon;
                  const active = (selectedElement.styles.textAlign ?? 'center') === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          styles: { textAlign: a.id },
                        })
                      }
                      className={`py-1.5 rounded flex items-center justify-center cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Color Picker (react-color) */}
            <section className="space-y-2 pt-2 border-t border-[var(--border)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Text Color
                </span>
                <button
                  type="button"
                  onClick={() => setShowColorPicker((p) => !p)}
                  className="text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {showColorPicker ? 'Hide Picker' : 'Color Picker'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      updateElementInSlide(activeSlideIndex, selectedElement.id, {
                        styles: { color: hex },
                      })
                    }
                    className={`w-5 h-5 rounded-full border cursor-pointer hover:scale-110 transition-transform ${
                      selectedElement.styles.color === hex
                        ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-brand)]/40'
                        : 'border-black/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
              {showColorPicker && (
                <div className="pt-2 overflow-hidden">
                  <SketchPicker
                    width="225px"
                    color={selectedElement.styles.color || '#1E1719'}
                    onChange={(color) =>
                      updateElementInSlide(activeSlideIndex, selectedElement.id, {
                        styles: { color: color.hex },
                      })
                    }
                  />
                </div>
              )}
            </section>

            {/* Line Height & Letter Spacing */}
            <section className="space-y-3 pt-2 border-t border-[var(--border)]">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Line Height</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {(selectedElement.styles.lineHeight ?? 1.45).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="2.4"
                  step="0.05"
                  value={selectedElement.styles.lineHeight ?? 1.45}
                  onChange={(e) =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: { lineHeight: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[var(--accent-primary)] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Letter Spacing</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {(selectedElement.styles.letterSpacing ?? 0).toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min="-0.04"
                  max="0.2"
                  step="0.01"
                  value={selectedElement.styles.letterSpacing ?? 0}
                  onChange={(e) =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: { letterSpacing: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[var(--accent-primary)] cursor-pointer"
                />
              </div>
            </section>

            {/* Layer Order */}
            <section className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => sendElementToBack(activeSlideIndex, selectedElement.id)}
                className="py-1.5 px-2 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowDownToLine className="w-3 h-3" />
                <span>Send Back</span>
              </button>
              <button
                type="button"
                onClick={() => bringElementToFront(activeSlideIndex, selectedElement.id)}
                className="py-1.5 px-2 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowUpToLine className="w-3 h-3" />
                <span>Bring Front</span>
              </button>
            </section>
          </>
        )}

        {/* CASE 3: IMAGE OR GRAPHIC SELECTED */}
        {selectedElement &&
          (selectedElement.type === 'image' || selectedElement.type === 'graphic') && (
            <>
              {/* Opacity Slider */}
              <section className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Opacity</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {Math.round((selectedElement.styles.opacity ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={selectedElement.styles.opacity ?? 1}
                  onChange={(e) =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: { opacity: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[var(--accent-primary)] cursor-pointer"
                />
              </section>

              {/* Border Radius Slider */}
              <section className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">Border Radius</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {selectedElement.styles.borderRadius ?? 0}px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="2"
                  value={selectedElement.styles.borderRadius ?? 0}
                  onChange={(e) =>
                    updateElementInSlide(activeSlideIndex, selectedElement.id, {
                      styles: { borderRadius: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[var(--accent-primary)] cursor-pointer"
                />
              </section>

              {/* Replace Image Button */}
              {selectedElement.type === 'image' && (
                <section className="pt-2 border-t border-[var(--border)]">
                  <input
                    ref={replaceImgRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleReplaceImage}
                  />
                  <button
                    type="button"
                    onClick={() => replaceImgRef.current?.click()}
                    className="w-full py-2 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/45 hover:bg-[var(--bg-secondary)] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Replace Image</span>
                  </button>
                </section>
              )}

              {/* Color Picker for SVG Graphics */}
              {selectedElement.type === 'graphic' && (
                <section className="space-y-2 pt-2 border-t border-[var(--border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      Graphic Color
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowColorPicker((p) => !p)}
                      className="text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {showColorPicker ? 'Hide Picker' : 'Color Picker'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          updateElementInSlide(activeSlideIndex, selectedElement.id, {
                            styles: { color: hex },
                          })
                        }
                        className="w-5 h-5 rounded-full border border-black/20 cursor-pointer hover:scale-110 transition-transform"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                  {showColorPicker && (
                    <div className="pt-2 overflow-hidden">
                      <SketchPicker
                        width="225px"
                        color={selectedElement.styles.color || '#B07D85'}
                        onChange={(color) =>
                          updateElementInSlide(activeSlideIndex, selectedElement.id, {
                            styles: { color: color.hex },
                          })
                        }
                      />
                    </div>
                  )}

                  {selectedElement.graphicId === 'music-spotify-code' && (
                    <div className="space-y-2.5 pt-2">
                      <label className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                        Track Caption
                      </label>
                      <input
                        type="text"
                        value={selectedElement.content || ''}
                        onChange={(e) =>
                          updateElementInSlide(activeSlideIndex, selectedElement.id, {
                            content: e.target.value,
                          })
                        }
                        placeholder="MUSELET · TRACK NAME"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/30 text-xs font-mono"
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Align to Page (Canva-style 6-way alignment) */}
              <section className="space-y-2 pt-2 border-t border-[var(--border)]">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                  Align to Page
                </span>
                <div className="grid grid-cols-6 gap-1">
                  {[
                    {
                      label: 'Align Left',
                      icon: AlignStartVertical,
                      onClick: () =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          x: 64,
                        }),
                    },
                    {
                      label: 'Center Horizontally',
                      icon: AlignCenterVertical,
                      onClick: () =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          x: Math.round((dimConfig.width - selectedElement.width) / 2),
                        }),
                    },
                    {
                      label: 'Align Right',
                      icon: AlignEndVertical,
                      onClick: () =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          x: Math.round(dimConfig.width - selectedElement.width - 64),
                        }),
                    },
                    {
                      label: 'Align Top',
                      icon: AlignStartHorizontal,
                      onClick: () =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          y: 64,
                        }),
                    },
                    {
                      label: 'Center Vertically',
                      icon: AlignCenterHorizontal,
                      onClick: () =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          y: Math.round((dimConfig.height - selectedElement.height) / 2),
                        }),
                    },
                    {
                      label: 'Align Bottom',
                      icon: AlignEndHorizontal,
                      onClick: () =>
                        updateElementInSlide(activeSlideIndex, selectedElement.id, {
                          y: Math.round(dimConfig.height - selectedElement.height - 64),
                        }),
                    },
                  ].map(({ label, icon: AlignIcon, onClick }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={onClick}
                      title={label}
                      aria-label={label}
                      className="py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-brand)]/50 text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <AlignIcon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              </section>

              {/* Position & Size (X, Y, W, H) */}
              <section className="space-y-2 pt-2 border-t border-[var(--border)]">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                  Position &amp; Size (px)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'x', label: 'X', value: Math.round(selectedElement.x), min: -500 },
                      { key: 'y', label: 'Y', value: Math.round(selectedElement.y), min: -500 },
                      { key: 'width', label: 'W', value: Math.round(selectedElement.width), min: 50 },
                      { key: 'height', label: 'H', value: Math.round(selectedElement.height), min: 36 },
                    ] as const
                  ).map((field) => (
                    <label
                      key={field.key}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/30 text-xs"
                    >
                      <span className="font-mono text-[10px] text-[var(--text-muted)] w-3">
                        {field.label}
                      </span>
                      <input
                        type="number"
                        min={field.min}
                        value={field.value}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          if (Number.isNaN(num)) return;
                          updateElementInSlide(activeSlideIndex, selectedElement.id, {
                            [field.key]: Math.max(field.min, Math.round(num)),
                          });
                        }}
                        className="w-full bg-transparent text-xs font-mono text-[var(--text-primary)] focus:outline-none tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              </section>

              {/* Z-Index Layering Controls */}
              <section className="space-y-2 pt-2 border-t border-[var(--border)]">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                  Layer Order
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      sendElementToBack(activeSlideIndex, selectedElement.id)
                    }
                    className="py-2 px-2 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    <span>Send Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      bringElementToFront(activeSlideIndex, selectedElement.id)
                    }
                    className="py-2 px-2 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-secondary)] text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" />
                    <span>Bring Front</span>
                  </button>
                </div>
              </section>
            </>
          )}
      </div>
    </aside>
  );
}
