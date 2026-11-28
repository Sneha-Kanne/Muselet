import type React from 'react';
import type { Json } from '@/src/lib/supabase/database.types';
import type {
  DraftFontFamily,
  DraftFontSize,
  DraftFontWeight,
  DraftFormatting,
  DraftLetterSpacing,
  DraftLineHeight,
  DraftTextAlign,
} from '@/src/types/muselet';

export const DEFAULT_DRAFT_FORMATTING: DraftFormatting = {
  fontFamily: 'Lora',
  fontSize: 18,
  fontWeight: 400,
  textColor: '#1F1B16',
  backgroundColor: '#FAF7F2',
  textAlign: 'left',
  lineHeight: 1.8,
  letterSpacing: 0,
};

export const FONT_FAMILY_OPTIONS: ReadonlyArray<{
  value: DraftFontFamily;
  label: string;
  cssStack: string;
  note?: string;
}> = [
  {
    value: 'Playfair Display',
    label: 'Playfair Display',
    cssStack: '"Playfair Display", Georgia, serif',
  },
  {
    value: 'Cormorant Garamond',
    label: 'Cormorant Garamond',
    cssStack: '"Cormorant Garamond", Georgia, serif',
  },
  {
    value: 'Lora',
    label: 'Lora',
    cssStack:
      '"Lora", "Noto Sans", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Malayalam", Georgia, serif',
  },
  {
    value: 'Inter',
    label: 'Inter',
    cssStack: '"Inter", system-ui, -apple-system, sans-serif',
  },
  {
    value: 'Noto Sans',
    label: 'Noto Sans (Indic Scripts)',
    cssStack:
      '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Malayalam", sans-serif',
    note: 'Indic & multilingual',
  },
  {
    value: 'Fraunces',
    label: 'Fraunces',
    cssStack: '"Fraunces", Georgia, serif',
  },
  {
    value: 'Merriweather',
    label: 'Merriweather',
    cssStack: '"Merriweather", Georgia, serif',
  },
  {
    value: 'Libre Baskerville',
    label: 'Libre Baskerville',
    cssStack: '"Libre Baskerville", Georgia, serif',
  },
  {
    value: 'EB Garamond',
    label: 'EB Garamond',
    cssStack: '"EB Garamond", Georgia, serif',
  },
  {
    value: 'Crimson Pro',
    label: 'Crimson Pro',
    cssStack: '"Crimson Pro", Georgia, serif',
  },
  {
    value: 'DM Sans',
    label: 'DM Sans',
    cssStack: '"DM Sans", system-ui, sans-serif',
  },
  {
    value: 'Manrope',
    label: 'Manrope',
    cssStack: '"Manrope", system-ui, sans-serif',
  },
  {
    value: 'Space Grotesk',
    label: 'Space Grotesk',
    cssStack: '"Space Grotesk", system-ui, sans-serif',
  },
  {
    value: 'Lexend',
    label: 'Lexend',
    cssStack: '"Lexend", system-ui, sans-serif',
  },
  {
    value: 'JetBrains Mono',
    label: 'JetBrains Mono',
    cssStack: '"JetBrains Mono", ui-monospace, monospace',
  },
];

export const FONT_WEIGHT_OPTIONS: ReadonlyArray<{
  value: DraftFontWeight;
  label: string;
}> = [
  { value: 300, label: 'Light (300)' },
  { value: 400, label: 'Regular (400)' },
  { value: 500, label: 'Medium (500)' },
  { value: 700, label: 'Bold (700)' },
];

export const FONT_SIZE_OPTIONS: readonly DraftFontSize[] = [14, 16, 18, 20, 24, 28, 32];

export const LINE_HEIGHT_OPTIONS: readonly DraftLineHeight[] = [1.4, 1.6, 1.8, 2.0, 2.2];

export const LETTER_SPACING_OPTIONS: ReadonlyArray<{
  value: DraftLetterSpacing;
  label: string;
}> = [
  { value: -0.02, label: '-0.02em' },
  { value: 0, label: '0em' },
  { value: 0.02, label: '0.02em' },
  { value: 0.05, label: '0.05em' },
  { value: 0.1, label: '0.1em' },
];

export const TEXT_COLOR_SWATCHES: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Charcoal', hex: '#1F1B16' },
  { name: 'Dusty Rose', hex: '#B07D85' },
  { name: 'Sage', hex: '#6B7F6E' },
  { name: 'Mauve', hex: '#8D6E7B' },
  { name: 'Terracotta', hex: '#A85D44' },
  { name: 'Ivory Ink', hex: '#F6EFF0' },
];

export const BACKGROUND_COLOR_SWATCHES: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Ivory', hex: '#FAF7F2' },
  { name: 'Parchment', hex: '#F3ECE2' },
  { name: 'Cream', hex: '#FFFDF7' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Dark Charcoal', hex: '#1A1718' },
];

const VALID_FONTS = new Set<DraftFontFamily>(FONT_FAMILY_OPTIONS.map((f) => f.value));
const VALID_WEIGHTS = new Set<DraftFontWeight>([300, 400, 500, 700]);
const VALID_SIZES = new Set<DraftFontSize>(FONT_SIZE_OPTIONS);
const VALID_ALIGNS = new Set<DraftTextAlign>(['left', 'center', 'right', 'justify']);
const VALID_LINE_HEIGHTS = new Set<DraftLineHeight>(LINE_HEIGHT_OPTIONS);
const VALID_LETTER_SPACINGS = new Set<DraftLetterSpacing>([-0.02, 0, 0.02, 0.05, 0.1]);

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function normalizeDraftFormatting(raw: unknown): DraftFormatting {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_DRAFT_FORMATTING };
  }
  const obj = raw as Record<string, unknown>;

  const fontFamily =
    typeof obj.fontFamily === 'string' && VALID_FONTS.has(obj.fontFamily as DraftFontFamily)
      ? (obj.fontFamily as DraftFontFamily)
      : DEFAULT_DRAFT_FORMATTING.fontFamily;

  const fontSizeNum = Number(obj.fontSize);
  const fontSize = VALID_SIZES.has(fontSizeNum as DraftFontSize)
    ? (fontSizeNum as DraftFontSize)
    : DEFAULT_DRAFT_FORMATTING.fontSize;

  const fontWeightNum = Number(obj.fontWeight);
  const fontWeight = VALID_WEIGHTS.has(fontWeightNum as DraftFontWeight)
    ? (fontWeightNum as DraftFontWeight)
    : DEFAULT_DRAFT_FORMATTING.fontWeight;

  const textColor =
    typeof obj.textColor === 'string' && HEX_COLOR_RE.test(obj.textColor.trim())
      ? obj.textColor.trim().toUpperCase()
      : DEFAULT_DRAFT_FORMATTING.textColor;

  const backgroundColor =
    typeof obj.backgroundColor === 'string' && HEX_COLOR_RE.test(obj.backgroundColor.trim())
      ? obj.backgroundColor.trim().toUpperCase()
      : DEFAULT_DRAFT_FORMATTING.backgroundColor;

  const textAlign =
    typeof obj.textAlign === 'string' && VALID_ALIGNS.has(obj.textAlign as DraftTextAlign)
      ? (obj.textAlign as DraftTextAlign)
      : DEFAULT_DRAFT_FORMATTING.textAlign;

  const lineHeightNum = Number(obj.lineHeight);
  const lineHeight = VALID_LINE_HEIGHTS.has(lineHeightNum as DraftLineHeight)
    ? (lineHeightNum as DraftLineHeight)
    : DEFAULT_DRAFT_FORMATTING.lineHeight;

  const letterSpacingNum = Number(obj.letterSpacing);
  const letterSpacing = VALID_LETTER_SPACINGS.has(letterSpacingNum as DraftLetterSpacing)
    ? (letterSpacingNum as DraftLetterSpacing)
    : DEFAULT_DRAFT_FORMATTING.letterSpacing;

  return {
    fontFamily,
    fontSize,
    fontWeight,
    textColor,
    backgroundColor,
    textAlign,
    lineHeight,
    letterSpacing,
  };
}

export function getFontFamilyCss(fontFamily: DraftFontFamily): string {
  return (
    FONT_FAMILY_OPTIONS.find((f) => f.value === fontFamily)?.cssStack ??
    FONT_FAMILY_OPTIONS[2].cssStack
  );
}

export function isHexColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function getEditorCssVars(formatting: DraftFormatting): React.CSSProperties {
  return {
    '--editor-font-family': getFontFamilyCss(formatting.fontFamily),
    '--editor-font-size': `${formatting.fontSize}px`,
    '--editor-font-weight': String(formatting.fontWeight),
    '--editor-text-color': formatting.textColor,
    '--editor-bg-color': formatting.backgroundColor,
    '--editor-text-align': formatting.textAlign,
    '--editor-line-height': String(formatting.lineHeight),
    '--editor-letter-spacing': `${formatting.letterSpacing}em`,
  } as React.CSSProperties;
}

export function serializeDraftFormatting(formatting: DraftFormatting): Json {
  return {
    fontFamily: formatting.fontFamily,
    fontSize: formatting.fontSize,
    fontWeight: formatting.fontWeight,
    textColor: formatting.textColor,
    backgroundColor: formatting.backgroundColor,
    textAlign: formatting.textAlign,
    lineHeight: formatting.lineHeight,
    letterSpacing: formatting.letterSpacing,
  };
}

const STORAGE_PREFIX = 'muselet_draft_formatting_';

export function loadCachedDraftFormatting(draftId: string): DraftFormatting | null {
  if (typeof window === 'undefined' || !draftId) return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${draftId}`);
    if (!raw) return null;
    return normalizeDraftFormatting(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveCachedDraftFormatting(draftId: string, formatting: DraftFormatting): void {
  if (typeof window === 'undefined' || !draftId) return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${draftId}`, JSON.stringify(formatting));
  } catch {
    // Ignore storage quota errors
  }
}
