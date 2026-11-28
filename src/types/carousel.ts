export type CarouselDimension = '1080x1350' | '1080x1080' | '1080x1920' | 'custom';

export type CarouselStylePresetId =
  | 'minimalist-poetry'
  | 'vintage-paper'
  | 'dark-academia'
  | 'romantic-dreamy'
  | 'soft-pastel'
  | 'monochrome'
  | 'modern-editorial'
  | 'nature-inspired';

export type SlideRole = 'cover' | 'content' | 'closing' | 'signature';

export type SlideLayout = 'centered' | 'left' | 'justified' | 'poetry-stanza';

export type DecorElementType =
  | 'none'
  | 'divider'
  | 'quotes'
  | 'stars'
  | 'botanical'
  | 'frame'
  | 'dots';

export type CanvasElementKind = 'text' | 'image' | 'graphic';

export type GraphicShapeId =
  | 'divider-rule'
  | 'divider-diamond'
  | 'divider-wavy'
  | 'shape-circle'
  | 'shape-square'
  | 'shape-blob'
  | 'graphic-star'
  | 'graphic-moon'
  | 'graphic-botanical'
  | 'graphic-quotes'
  | 'hand-scribble'
  | 'hand-circle'
  | 'hand-arrow'
  | 'hand-underline'
  | 'music-spotify-code'
  | 'music-note-badge'
  | 'divider-dots'
  | 'divider-double'
  | 'divider-ornament'
  | 'divider-zigzag'
  | 'divider-line-arrow'
  | 'divider-brush'
  | 'shape-ring'
  | 'shape-pill'
  | 'shape-triangle'
  | 'shape-hexagon'
  | 'shape-diamond'
  | 'shape-heart'
  | 'shape-plus'
  | 'shape-burst'
  | 'shape-arch'
  | 'graphic-sparkle'
  | 'graphic-asterism'
  | 'graphic-flourish'
  | 'graphic-sunburst'
  | 'graphic-ink-splatter'
  | 'graphic-page-mark'
  | 'graphic-section-break'
  | 'sticker-tag'
  | 'sticker-pin'
  | 'sticker-tape'
  | 'sticker-ribbon'
  | 'sticker-new'
  | 'frame-simple'
  | 'frame-double'
  | 'frame-ornate'
  | 'frame-rounded'
  | 'frame-corners'
  | 'shape-star'
  | 'shape-seal'
  | 'shape-bookmark'
  | 'shape-ticket'
  | 'shape-arrow-left'
  | 'shape-arrow-right'
  | 'shape-arrow-up'
  | 'shape-arrow-down'
  | 'shape-chevron'
  | 'shape-chat'
  | 'graphic-laurel'
  | 'graphic-corner-flourish'
  | 'graphic-double-rule'
  | 'graphic-quote-dots'
  | 'graphic-line-heart'
  | 'graphic-dotted-grid'
  | 'graphic-check'
  | 'graphic-cross';

export interface ElementStyles {
  fontSize?: number; // 12..72 UI scale (mapped smoothly to artboard)
  fontFamily?: string;
  color?: string;
  backgroundColor?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: number;
  letterSpacing?: number;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  opacity?: number; // 0..1
  borderRadius?: number; // px
  zIndex?: number;
}

export interface CarouselCanvasElement {
  id: string;
  type: CanvasElementKind;
  content?: string; // text content or image URL
  graphicId?: GraphicShapeId;
  x: number; // artboard px (e.g. 0..1080)
  y: number; // artboard px (e.g. 0..1350)
  width: number; // artboard px
  height: number; // artboard px
  styles: ElementStyles;
}

export interface SlideBackground {
  type: 'color' | 'gradient' | 'image';
  value: string;
}

export type SlideTransitionType = 'fade' | 'slide' | 'dissolve' | 'none';

export interface CarouselSlideData {
  id: string;
  type: SlideRole;
  title?: string;
  text: string;
  authorName?: string;
  authorHandle?: string;
  layout?: SlideLayout;
  background: SlideBackground;
  elements: CarouselCanvasElement[];
  hasPaperGrain?: boolean;
  backgroundOverlayOpacity?: number;
  extractedDominantColor?: string;
  suggestedTextColor?: string;
  durationSeconds?: number;
  transition?: SlideTransitionType;
  highlightedWords?: string[];
  // Legacy preset compatibility fields
  overrideGlobalStyle?: boolean;
  presetIdOverride?: CarouselStylePresetId;
  backgroundColor?: string;
  backgroundImage?: string;
  fontFamily?: string;
  fontSizePx?: number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textColor?: string;
  fontSizeModifier?: number;
  lineHeightModifier?: number;
  letterSpacingModifier?: number;
  verticalAlign?: 'top' | 'center' | 'bottom';
  paddingPx?: number;
  decorElement?: DecorElementType;
  showBorderDecor?: boolean;
  showOrnamentDecor?: boolean;
  showWatermark?: boolean;
}

// Alias matching Canva-Lite store shape
export type Slide = CarouselSlideData;

export interface CarouselStylePreset {
  id: CarouselStylePresetId;
  name: string;
  subtitle: string;
  description: string;
  background: string;
  cardBgClass?: string;
  textColor: string;
  secondaryTextColor: string;
  accentColor: string;
  borderColor: string;
  fontDisplay: string;
  fontBody: string;
  defaultDecor: DecorElementType;
  hasPaperGrain: boolean;
  hasBorderFrame?: boolean;
  sampleLine: string;
  badge: string;
}

export interface CarouselTemplateConfig {
  id: string;
  name: string;
  category: string;
  description: string;
  accentColor: string;
  background: SlideBackground;
  hasPaperGrain?: boolean;
  elements: Omit<CarouselCanvasElement, 'id'>[];
  deckSlides?: Array<{
    type: SlideRole;
    background: SlideBackground;
    hasPaperGrain?: boolean;
    elements: Omit<CarouselCanvasElement, 'id'>[];
  }>;
}

export interface UploadedAsset {
  id: string;
  name: string;
  url: string; // data URL or Supabase Storage URL
  createdAt: string;
}

export interface CarouselSettings {
  dimension: CarouselDimension;
  customWidth?: number; // used when dimension === 'custom'
  customHeight?: number;
  presetId: CarouselStylePresetId;
  showSafeZone: boolean;
  draftTitle?: string;
  draftId?: string | null;
  authorName?: string;
  authorHandle?: string;
  slideDurationSeconds?: number;
  slideTransition?: SlideTransitionType;
  showWatermarkFooter?: boolean;
  exportQuality?: 1 | 2 | 3;
  exportIncludeSafeZone?: boolean;
  exportFormat?: 'png' | 'jpeg';
}

export interface SplitSlidesRequest {
  text: string;
  title?: string;
  contentType?: 'poem' | 'story' | 'quote' | 'note';
  authorName?: string;
  authorHandle?: string;
}

export interface SplitSlideItem {
  type: SlideRole;
  text: string;
  title?: string;
  layout: SlideLayout;
}

export interface SplitSlidesResponse {
  slides: SplitSlideItem[];
}
