import type { GraphicShapeId } from '@/src/types/carousel';

export interface GraphicAssetDefinition {
  id: GraphicShapeId;
  label: string;
  category: 'lines' | 'shapes' | 'graphics' | 'hand-drawn' | 'stickers' | 'frames' | 'music';
  defaultWidth: number;
  defaultHeight: number;
  defaultColor: string;
  defaultOpacity?: number;
}

export const GRAPHIC_CATEGORIES: ReadonlyArray<{
  id: GraphicAssetDefinition['category'];
  label: string;
}> = [
  { id: 'lines', label: 'Lines & Dividers' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'graphics', label: 'Graphics' },
  { id: 'hand-drawn', label: 'Hand-Drawn' },
  { id: 'stickers', label: 'Stickers & Badges' },
  { id: 'frames', label: 'Frames & Borders' },
  { id: 'music', label: 'Music & Audio' },
];

export const GRAPHIC_ASSETS: readonly GraphicAssetDefinition[] = [
  // Lines & Dividers
  {
    id: 'divider-rule',
    label: 'Editorial Rule',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 40,
    defaultColor: '#B07D85',
  },
  {
    id: 'divider-diamond',
    label: 'Diamond Divider',
    category: 'lines',
    defaultWidth: 440,
    defaultHeight: 56,
    defaultColor: '#B07D85',
  },
  {
    id: 'divider-wavy',
    label: 'Wavy Line',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 52,
    defaultColor: '#B07D85',
  },

  // Shapes
  {
    id: 'shape-circle',
    label: 'Soft Circle',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 240,
    defaultColor: '#B07D85',
    defaultOpacity: 0.25,
  },
  {
    id: 'shape-square',
    label: 'Editorial Frame',
    category: 'shapes',
    defaultWidth: 360,
    defaultHeight: 240,
    defaultColor: '#B07D85',
    defaultOpacity: 0.22,
  },
  {
    id: 'shape-blob',
    label: 'Organic Blob',
    category: 'shapes',
    defaultWidth: 320,
    defaultHeight: 240,
    defaultColor: '#C88F98',
    defaultOpacity: 0.28,
  },

  // Graphics
  {
    id: 'graphic-star',
    label: 'Celestial Stars',
    category: 'graphics',
    defaultWidth: 220,
    defaultHeight: 90,
    defaultColor: '#B07D85',
  },
  {
    id: 'graphic-moon',
    label: 'Crescent Moon',
    category: 'graphics',
    defaultWidth: 160,
    defaultHeight: 160,
    defaultColor: '#B07D85',
  },
  {
    id: 'graphic-botanical',
    label: 'Botanical Sprig',
    category: 'graphics',
    defaultWidth: 220,
    defaultHeight: 140,
    defaultColor: '#4E7250',
  },
  {
    id: 'graphic-quotes',
    label: 'Quotation Marks',
    category: 'graphics',
    defaultWidth: 180,
    defaultHeight: 140,
    defaultColor: '#B07D85',
  },

  // Hand-Drawn (reliable SVG alternatives to freehand drawing)
  {
    id: 'hand-scribble',
    label: 'Pen Scribble',
    category: 'hand-drawn',
    defaultWidth: 260,
    defaultHeight: 100,
    defaultColor: '#945862',
  },
  {
    id: 'hand-circle',
    label: 'Sketch Circle',
    category: 'hand-drawn',
    defaultWidth: 280,
    defaultHeight: 180,
    defaultColor: '#945862',
  },
  {
    id: 'hand-arrow',
    label: 'Curved Arrow',
    category: 'hand-drawn',
    defaultWidth: 200,
    defaultHeight: 140,
    defaultColor: '#945862',
  },
  {
    id: 'hand-underline',
    label: 'Brush Underline',
    category: 'hand-drawn',
    defaultWidth: 340,
    defaultHeight: 60,
    defaultColor: '#945862',
  },

  // Music / Audio Cues
  {
    id: 'music-spotify-code',
    label: 'Spotify Code Card',
    category: 'music',
    defaultWidth: 420,
    defaultHeight: 110,
    defaultColor: '#1E1719',
  },
  {
    id: 'music-note-badge',
    label: 'Music Note Badge',
    category: 'music',
    defaultWidth: 140,
    defaultHeight: 140,
    defaultColor: '#B07D85',
  },

  {
    id: 'divider-dots',
    label: 'Dotted Divider',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 40,
    defaultColor: '#6E1F33'
  },
  {
    id: 'divider-double',
    label: 'Double Rule',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 44,
    defaultColor: '#6E1F33'
  },
  {
    id: 'divider-ornament',
    label: 'Ornament Rule',
    category: 'lines',
    defaultWidth: 440,
    defaultHeight: 56,
    defaultColor: '#6E1F33'
  },
  {
    id: 'divider-zigzag',
    label: 'Zigzag Divider',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 44,
    defaultColor: '#6E1F33'
  },
  {
    id: 'divider-line-arrow',
    label: 'Arrow Rule',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 48,
    defaultColor: '#6E1F33'
  },
  {
    id: 'divider-brush',
    label: 'Brush Stroke',
    category: 'lines',
    defaultWidth: 420,
    defaultHeight: 48,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-ring',
    label: 'Ring',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 240,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.9
  },
  {
    id: 'shape-pill',
    label: 'Pill',
    category: 'shapes',
    defaultWidth: 320,
    defaultHeight: 160,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.25
  },
  {
    id: 'shape-triangle',
    label: 'Triangle',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 220,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.25
  },
  {
    id: 'shape-hexagon',
    label: 'Hexagon',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 220,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.25
  },
  {
    id: 'shape-diamond',
    label: 'Diamond',
    category: 'shapes',
    defaultWidth: 220,
    defaultHeight: 220,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.25
  },
  {
    id: 'shape-heart',
    label: 'Heart',
    category: 'shapes',
    defaultWidth: 220,
    defaultHeight: 200,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.3
  },
  {
    id: 'shape-plus',
    label: 'Plus / Cross',
    category: 'shapes',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.3
  },
  {
    id: 'shape-burst',
    label: 'Starburst',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 240,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.3
  },
  {
    id: 'shape-arch',
    label: 'Arch',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 260,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.25
  },
  {
    id: 'graphic-sparkle',
    label: 'Sparkle',
    category: 'graphics',
    defaultWidth: 160,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-asterism',
    label: 'Asterism',
    category: 'graphics',
    defaultWidth: 200,
    defaultHeight: 120,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-flourish',
    label: 'Flourish',
    category: 'graphics',
    defaultWidth: 260,
    defaultHeight: 80,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-sunburst',
    label: 'Sunburst',
    category: 'graphics',
    defaultWidth: 240,
    defaultHeight: 240,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.3
  },
  {
    id: 'graphic-ink-splatter',
    label: 'Ink Splatter',
    category: 'graphics',
    defaultWidth: 220,
    defaultHeight: 180,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.5
  },
  {
    id: 'graphic-page-mark',
    label: 'Page Mark',
    category: 'graphics',
    defaultWidth: 160,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-section-break',
    label: 'Section Break',
    category: 'graphics',
    defaultWidth: 240,
    defaultHeight: 80,
    defaultColor: '#6E1F33'
  },
  {
    id: 'sticker-tag',
    label: 'Price Tag',
    category: 'stickers',
    defaultWidth: 220,
    defaultHeight: 140,
    defaultColor: '#6E1F33'
  },
  {
    id: 'sticker-pin',
    label: 'Pin',
    category: 'stickers',
    defaultWidth: 140,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'sticker-tape',
    label: 'Washi Tape',
    category: 'stickers',
    defaultWidth: 300,
    defaultHeight: 90,
    defaultColor: '#D98C9E',
    defaultOpacity: 0.85
  },
  {
    id: 'sticker-ribbon',
    label: 'Ribbon',
    category: 'stickers',
    defaultWidth: 240,
    defaultHeight: 120,
    defaultColor: '#6E1F33'
  },
  {
    id: 'sticker-new',
    label: 'New Badge',
    category: 'stickers',
    defaultWidth: 160,
    defaultHeight: 100,
    defaultColor: '#6E1F33'
  },
  {
    id: 'frame-simple',
    label: 'Simple Frame',
    category: 'frames',
    defaultWidth: 480,
    defaultHeight: 480,
    defaultColor: '#6E1F33'
  },
  {
    id: 'frame-double',
    label: 'Double Frame',
    category: 'frames',
    defaultWidth: 480,
    defaultHeight: 480,
    defaultColor: '#6E1F33'
  },
  {
    id: 'frame-ornate',
    label: 'Ornate Frame',
    category: 'frames',
    defaultWidth: 480,
    defaultHeight: 480,
    defaultColor: '#6E1F33'
  },
  {
    id: 'frame-rounded',
    label: 'Rounded Frame',
    category: 'frames',
    defaultWidth: 480,
    defaultHeight: 480,
    defaultColor: '#6E1F33'
  },
  {
    id: 'frame-corners',
    label: 'Corner Marks',
    category: 'frames',
    defaultWidth: 480,
    defaultHeight: 480,
    defaultColor: '#6E1F33'
  }
,

  {
    id: 'shape-star',
    label: 'Star',
    category: 'shapes',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-seal',
    label: 'Seal',
    category: 'shapes',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-bookmark',
    label: 'Bookmark',
    category: 'shapes',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-ticket',
    label: 'Ticket',
    category: 'shapes',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-arrow-left',
    label: 'Arrow Left',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-arrow-right',
    label: 'Arrow Right',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-arrow-up',
    label: 'Arrow Up',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-arrow-down',
    label: 'Arrow Down',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-chevron',
    label: 'Chevron',
    category: 'shapes',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'shape-chat',
    label: 'Chat',
    category: 'shapes',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-laurel',
    label: 'Laurel',
    category: 'graphics',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-corner-flourish',
    label: 'Corner Flourish',
    category: 'graphics',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-double-rule',
    label: 'Double Rule',
    category: 'graphics',
    defaultWidth: 240,
    defaultHeight: 160,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-quote-dots',
    label: 'Quote Dots',
    category: 'graphics',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-line-heart',
    label: 'Line Heart',
    category: 'graphics',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-dotted-grid',
    label: 'Dotted Grid',
    category: 'graphics',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33',
    defaultOpacity: 0.5
  },
  {
    id: 'graphic-check',
    label: 'Check',
    category: 'graphics',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  },
  {
    id: 'graphic-cross',
    label: 'Cross',
    category: 'graphics',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#6E1F33'
  }

];
