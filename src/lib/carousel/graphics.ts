import type { GraphicShapeId } from '@/src/types/carousel';

export interface GraphicAssetDefinition {
  id: GraphicShapeId;
  label: string;
  category: 'lines' | 'shapes' | 'graphics' | 'hand-drawn' | 'music';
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
];
