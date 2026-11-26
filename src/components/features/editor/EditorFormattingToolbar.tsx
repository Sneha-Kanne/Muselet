import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  RotateCcw,
} from 'lucide-react';
import {
  BACKGROUND_COLOR_SWATCHES,
  DEFAULT_DRAFT_FORMATTING,
  FONT_FAMILY_OPTIONS,
  FONT_SIZE_OPTIONS,
  FONT_WEIGHT_OPTIONS,
  isHexColorDark,
  LETTER_SPACING_OPTIONS,
  LINE_HEIGHT_OPTIONS,
  TEXT_COLOR_SWATCHES,
} from '@/src/lib/editor/draftFormatting';
import { cn } from '@/src/lib/utils/cn';
import type {
  DraftFontFamily,
  DraftFontSize,
  DraftFontWeight,
  DraftFormatting,
  DraftLetterSpacing,
  DraftLineHeight,
  DraftTextAlign,
} from '@/src/types/muselet';

interface EditorFormattingToolbarProps {
  formatting: DraftFormatting;
  onChange: (next: DraftFormatting) => void;
}

export function EditorFormattingToolbar({
  formatting,
  onChange,
}: EditorFormattingToolbarProps) {
  const [openMenu, setOpenMenu] = useState<'text' | 'bg' | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const updateField = <K extends keyof DraftFormatting>(
    key: K,
    value: DraftFormatting[K]
  ) => {
    onChange({
      ...formatting,
      [key]: value,
    });
  };

  const handleBackgroundChange = (nextBg: string) => {
    const normalizedBg = nextBg.toUpperCase();
    const darkBg = isHexColorDark(normalizedBg);
    let nextTextColor = formatting.textColor;

    // Auto-preserve readability when toggling between default dark/light ink and paper
    if (darkBg && formatting.textColor.toUpperCase() === '#1F1B16') {
      nextTextColor = '#F6EFF0';
    } else if (!darkBg && formatting.textColor.toUpperCase() === '#F6EFF0') {
      nextTextColor = '#1F1B16';
    }

    onChange({
      ...formatting,
      backgroundColor: normalizedBg,
      textColor: nextTextColor,
    });
  };

  const alignButtons: ReadonlyArray<{
    value: DraftTextAlign;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { value: 'left', label: 'Align left', Icon: AlignLeft },
    { value: 'center', label: 'Align center', Icon: AlignCenter },
    { value: 'right', label: 'Align right', Icon: AlignRight },
    { value: 'justify', label: 'Justify', Icon: AlignJustify },
  ];

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Manuscript formatting controls"
      className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/55 px-3 py-2 flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs"
    >
      {/* Font Family */}
      <div className="flex items-center gap-1.5">
        <label htmlFor="editor-font-family" className="sr-only">
          Font family
        </label>
        <select
          id="editor-font-family"
          title="Font Family"
          value={formatting.fontFamily}
          onChange={(e) => updateField('fontFamily', e.target.value as DraftFontFamily)}
          className="h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)] cursor-pointer max-w-[165px]"
        >
          {FONT_FAMILY_OPTIONS.map((font) => (
            <option key={font.value} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>
      </div>

      {/* Font Weight */}
      <div className="flex items-center gap-1.5">
        <label htmlFor="editor-font-weight" className="sr-only">
          Font weight
        </label>
        <select
          id="editor-font-weight"
          title="Font Weight"
          value={formatting.fontWeight}
          onChange={(e) =>
            updateField('fontWeight', Number(e.target.value) as DraftFontWeight)
          }
          className="h-8 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs text-[var(--text-primary)] cursor-pointer"
        >
          {FONT_WEIGHT_OPTIONS.map((w) => (
            <option key={w.value} value={w.value}>
              {w.label}
            </option>
          ))}
        </select>
      </div>

      {/* Font Size */}
      <div className="flex items-center gap-1.5">
        <label htmlFor="editor-font-size" className="sr-only">
          Font size
        </label>
        <select
          id="editor-font-size"
          title="Font Size"
          value={formatting.fontSize}
          onChange={(e) =>
            updateField('fontSize', Number(e.target.value) as DraftFontSize)
          }
          className="h-8 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs font-mono text-[var(--text-primary)] cursor-pointer"
        >
          {FONT_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}px
            </option>
          ))}
        </select>
      </div>

      <span aria-hidden="true" className="h-5 w-px bg-[var(--border)] hidden sm:inline-block" />

      {/* Text Color Picker + Swatches */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenMenu((prev) => (prev === 'text' ? null : 'text'))}
          aria-expanded={openMenu === 'text'}
          aria-label="Text color"
          title="Text Color"
          className="h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-muted)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="font-serif font-semibold underline decoration-2" style={{ textDecorationColor: formatting.textColor }}>
            A
          </span>
          <span
            className="w-3.5 h-3.5 rounded-full border border-[var(--border-strong)] shrink-0"
            style={{ backgroundColor: formatting.textColor }}
          />
        </button>

        {openMenu === 'text' && (
          <div className="absolute left-0 mt-2 w-56 rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-xl p-3 space-y-3 z-40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Text Color
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {formatting.textColor}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {TEXT_COLOR_SWATCHES.map((swatch) => {
                const active =
                  formatting.textColor.toUpperCase() === swatch.hex.toUpperCase();
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => {
                      updateField('textColor', swatch.hex);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      'px-2 py-1.5 rounded-md border text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors',
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-secondary)] font-medium'
                        : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]/60'
                    )}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="truncate">{swatch.name}</span>
                  </button>
                );
              })}
            </div>

            <label className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)] cursor-pointer">
              <span className="text-[11px] text-[var(--text-secondary)]">
                Custom ink
              </span>
              <input
                type="color"
                aria-label="Custom text color"
                value={formatting.textColor}
                onChange={(e) => updateField('textColor', e.target.value.toUpperCase())}
                className="w-8 h-6 rounded border border-[var(--border)] bg-transparent cursor-pointer p-0"
              />
            </label>
          </div>
        )}
      </div>

      {/* Background Color Picker + Swatches */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenMenu((prev) => (prev === 'bg' ? null : 'bg'))}
          aria-expanded={openMenu === 'bg'}
          aria-label="Editor background color"
          title="Background Color"
          className="h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--text-muted)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span
            className="w-3.5 h-3.5 rounded-xs border border-[var(--border-strong)] shrink-0"
            style={{ backgroundColor: formatting.backgroundColor }}
          />
          <span className="text-[11px] text-[var(--text-secondary)]">Paper</span>
        </button>

        {openMenu === 'bg' && (
          <div className="absolute left-0 mt-2 w-60 rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-xl p-3 space-y-3 z-40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Paper Background
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {formatting.backgroundColor}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {BACKGROUND_COLOR_SWATCHES.map((swatch) => {
                const active =
                  formatting.backgroundColor.toUpperCase() ===
                  swatch.hex.toUpperCase();
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => {
                      handleBackgroundChange(swatch.hex);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      'px-2 py-1.5 rounded-md border text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors',
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-secondary)] font-medium'
                        : 'border-[var(--border)] hover:bg-[var(--bg-secondary)]/60'
                    )}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-xs border border-black/15 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="truncate">{swatch.name}</span>
                  </button>
                );
              })}
            </div>

            <label className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)] cursor-pointer">
              <span className="text-[11px] text-[var(--text-secondary)]">
                Custom paper
              </span>
              <input
                type="color"
                aria-label="Custom background color"
                value={formatting.backgroundColor}
                onChange={(e) => handleBackgroundChange(e.target.value)}
                className="w-8 h-6 rounded border border-[var(--border)] bg-transparent cursor-pointer p-0"
              />
            </label>
          </div>
        )}
      </div>

      <span aria-hidden="true" className="h-5 w-px bg-[var(--border)] hidden sm:inline-block" />

      {/* Text Alignment */}
      <div
        role="group"
        aria-label="Text alignment"
        className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-primary)] p-0.5"
      >
        {alignButtons.map(({ value, label, Icon }) => {
          const active = formatting.textAlign === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => updateField('textAlign', value)}
              aria-label={label}
              aria-pressed={active}
              title={label}
              className={cn(
                'p-1.5 rounded-xs transition-colors cursor-pointer',
                active
                  ? 'bg-[var(--accent-brand)]/20 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          );
        })}
      </div>

      {/* Line Height */}
      <div className="flex items-center gap-1">
        <label
          htmlFor="editor-line-height"
          className="text-[11px] text-[var(--text-muted)] hidden md:inline"
        >
          LH
        </label>
        <select
          id="editor-line-height"
          title="Line Height"
          value={formatting.lineHeight}
          onChange={(e) =>
            updateField('lineHeight', Number(e.target.value) as DraftLineHeight)
          }
          className="h-8 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs font-mono text-[var(--text-primary)] cursor-pointer"
        >
          {LINE_HEIGHT_OPTIONS.map((lh) => (
            <option key={lh} value={lh}>
              {lh.toFixed(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Letter Spacing */}
      <div className="flex items-center gap-1">
        <label
          htmlFor="editor-letter-spacing"
          className="text-[11px] text-[var(--text-muted)] hidden md:inline"
        >
          Track
        </label>
        <select
          id="editor-letter-spacing"
          title="Letter Spacing"
          value={formatting.letterSpacing}
          onChange={(e) =>
            updateField(
              'letterSpacing',
              Number(e.target.value) as DraftLetterSpacing
            )
          }
          className="h-8 px-2 rounded-md border border-[var(--border)] bg-[var(--bg-primary)] text-xs font-mono text-[var(--text-primary)] cursor-pointer"
        >
          {LETTER_SPACING_OPTIONS.map((ls) => (
            <option key={ls.label} value={ls.value}>
              {ls.label}
            </option>
          ))}
        </select>
      </div>

      {/* Reset Formatting */}
      <button
        type="button"
        onClick={() => onChange({ ...DEFAULT_DRAFT_FORMATTING })}
        title="Reset formatting to default"
        aria-label="Reset formatting"
        className="ml-auto h-8 px-2 rounded-md border border-transparent hover:border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
      >
        <RotateCcw className="w-3 h-3" />
        <span className="hidden xl:inline text-[11px]">Reset</span>
      </button>
    </div>
  );
}
