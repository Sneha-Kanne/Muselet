import type { CarouselDimension, CarouselStylePreset, CarouselStylePresetId } from '@/src/types/carousel';

export const INDIC_FONT_FALLBACK =
  '"Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Malayalam", "Noto Sans", sans-serif';

export const CAROUSEL_PRESETS: readonly CarouselStylePreset[] = [
  {
    id: 'minimalist-poetry',
    name: 'Minimalist Poetry',
    subtitle: 'Rose Parchment & Fraunces Serif',
    description: 'Porcelain rose alabaster with generous negative space and signature dusty-rose warmth.',
    background: '#FBF8F6',
    textColor: '#1E1719',
    secondaryTextColor: '#594A4E',
    accentColor: '#945862',
    borderColor: '#E6D9D5',
    fontDisplay: `"Fraunces", "Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'none',
    hasPaperGrain: true,
    hasBorderFrame: false,
    sampleLine: 'The rain leaves silver punctuation upon the windowpane.',
    badge: 'Poetry standard',
  },
  {
    id: 'vintage-paper',
    name: 'Vintage Paper',
    subtitle: 'Warm Parchment & Lora Italic',
    description: 'Aged sepia paper with delicate hairline inner frame and literary craft accents.',
    background: '#F3E9D2',
    textColor: '#3A2E24',
    secondaryTextColor: '#705E4F',
    accentColor: '#8C5332',
    borderColor: '#D8C7A5',
    fontDisplay: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'frame',
    hasPaperGrain: true,
    hasBorderFrame: true,
    sampleLine: 'We kept the lamp burning for a train that stopped running in 1998.',
    badge: 'Classic journal',
  },
  {
    id: 'dark-academia',
    name: 'Dark Academia',
    subtitle: 'Midnight Charcoal & Vintage Gold',
    description: 'Deep nocturnal atmosphere with Playfair Display and gilded ornamental flourishes.',
    background: '#121114',
    textColor: '#F5EFE6',
    secondaryTextColor: '#A89E90',
    accentColor: '#D4AF37',
    borderColor: '#2D2825',
    fontDisplay: `"Playfair Display", Georgia, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Playfair Display", Georgia, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'divider',
    hasPaperGrain: true,
    hasBorderFrame: false,
    sampleLine: 'In the dim library of youth, every book was an unfinished confession.',
    badge: 'Dramatic dark',
  },
  {
    id: 'romantic-dreamy',
    name: 'Romantic Dreamy',
    subtitle: 'Dusty Rose Mist & Starbursts',
    description: 'Luminous blush gradient echoing the Muselet rose mark with soft celestial contrast.',
    background: 'linear-gradient(145deg, #FDF6F7 0%, #F5E6EA 55%, #EDE1EB 100%)',
    textColor: '#2B1D22',
    secondaryTextColor: '#6E555E',
    accentColor: '#B07D85',
    borderColor: '#E7D5DC',
    fontDisplay: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'stars',
    hasPaperGrain: false,
    hasBorderFrame: false,
    sampleLine: 'Tell me about the cities you love when the light turns dusty rose.',
    badge: 'Soft romantic',
  },
  {
    id: 'soft-pastel',
    name: 'Soft Pastel',
    subtitle: 'Lavender-Blush Gradient & Clean Sans',
    description: 'Contemporary airy pastel atmosphere with Plus Jakarta Sans and lilac accents.',
    background: 'linear-gradient(155deg, #F3EDF8 0%, #FBEFE9 100%)',
    textColor: '#2E2738',
    secondaryTextColor: '#6E627C',
    accentColor: '#8E77A8',
    borderColor: '#E6DDEE',
    fontDisplay: `"Plus Jakarta Sans", sans-serif, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Plus Jakarta Sans", sans-serif, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'dots',
    hasPaperGrain: false,
    hasBorderFrame: false,
    sampleLine: 'A gentle rhythm of mornings that ask nothing of you but to breathe.',
    badge: 'Calm modern',
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    subtitle: 'Stark Ebony & High-Contrast Swiss Type',
    description: 'Pure black canvas with high-impact Plus Jakarta Sans typography and razor-sharp rules.',
    background: '#0A0A0A',
    textColor: '#FFFFFF',
    secondaryTextColor: '#A0A0A0',
    accentColor: '#E6E6E6',
    borderColor: '#262626',
    fontDisplay: `"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'none',
    hasPaperGrain: false,
    hasBorderFrame: false,
    sampleLine: 'SILENCE IS NOT AN ABSENCE; IT IS A PRESENCE RECLAIMING SPACE.',
    badge: 'High contrast',
  },
  {
    id: 'modern-editorial',
    name: 'Modern Editorial',
    subtitle: 'Fraunces + Plus Jakarta Sans Asymmetric Rules',
    description: 'High-fashion magazine layout with asymmetric running rules and crisp metadata.',
    background: '#F8F6F5',
    textColor: '#1E1719',
    secondaryTextColor: '#5E5155',
    accentColor: '#945862',
    borderColor: '#E4DCDD',
    fontDisplay: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'none',
    hasPaperGrain: true,
    hasBorderFrame: false,
    sampleLine: 'Issue 04 · On the mechanics of remembering what was never ours.',
    badge: 'Editorial spread',
  },
  {
    id: 'nature-inspired',
    name: 'Nature-Inspired',
    subtitle: 'Sage Moss & Botanical Flourishes',
    description: 'Earth-born tranquility with herbal sage tones and delicate vine leaf motifs.',
    background: '#EAEFE8',
    textColor: '#1C291E',
    secondaryTextColor: '#4E6151',
    accentColor: '#4E7250',
    borderColor: '#D0DDD0',
    fontDisplay: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
    fontBody: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
    defaultDecor: 'botanical',
    hasPaperGrain: true,
    hasBorderFrame: false,
    sampleLine: 'The roots remember the river even when the stones have dried.',
    badge: 'Earthy botanical',
  },
];

export interface DimensionConfig {
  label: string;
  aspectRatio: string;
  ratioNum: number;
  width: number;
  height: number;
  tag: string;
}

export const DIMENSION_CONFIGS: Record<CarouselDimension, DimensionConfig> = {
  '1080x1350': {
    label: '4:5 Portrait',
    aspectRatio: '4/5',
    ratioNum: 1080 / 1350,
    width: 1080,
    height: 1350,
    tag: 'Instagram Feed Gold Standard',
  },
  '1080x1080': {
    label: '1:1 Square',
    aspectRatio: '1/1',
    ratioNum: 1,
    width: 1080,
    height: 1080,
    tag: 'Classic Square Post',
  },
  '1080x1920': {
    label: '9:16 Vertical',
    aspectRatio: '9/16',
    ratioNum: 1080 / 1920,
    width: 1080,
    height: 1920,
    tag: 'Stories & Reels',
  },
  custom: {
    label: 'Custom',
    aspectRatio: '1/1',
    ratioNum: 1,
    width: 1080,
    height: 1350,
    tag: 'Custom canvas size',
  },
};

export const MIN_CANVAS_PX = 240;
export const MAX_CANVAS_PX = 4000;

function clampPx(n: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.max(MIN_CANVAS_PX, Math.min(MAX_CANVAS_PX, Math.round(n)));
}

export function getDimensionConfig(
  dimension: CarouselDimension,
  customWidth?: number,
  customHeight?: number
): DimensionConfig {
  if (dimension === 'custom') {
    const width = clampPx(customWidth ?? 1080, 1080);
    const height = clampPx(customHeight ?? 1350, 1350);
    return {
      label: 'Custom',
      aspectRatio: width + '/' + height,
      ratioNum: width / height,
      width,
      height,
      tag: width + ' × ' + height + ' px',
    };
  }
  return DIMENSION_CONFIGS[dimension];
}
