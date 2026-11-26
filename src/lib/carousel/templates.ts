import { INDIC_FONT_FALLBACK } from '@/src/lib/carousel/presets';
import type {
  CarouselCanvasElement,
  CarouselDimension,
  CarouselSlideData,
  CarouselTemplateConfig,
  SlideBackground,
  SlideRole,
} from '@/src/types/carousel';

export const BACKGROUND_GRADIENTS: ReadonlyArray<{
  id: string;
  name: string;
  value: string;
  previewTextColor: string;
}> = [
  {
    id: 'rose-literary',
    name: 'Rose Literary',
    value: 'linear-gradient(145deg, #FBF8F6 0%, #F4E6E8 58%, #EAD6DB 100%)',
    previewTextColor: '#1E1719',
  },
  {
    id: 'celestial-dream',
    name: 'Celestial Dream',
    value: 'linear-gradient(150deg, #FDF6F7 0%, #EFE2EE 52%, #E2D9EE 100%)',
    previewTextColor: '#2B1D22',
  },
  {
    id: 'velvet-noir',
    name: 'Velvet Noir',
    value: 'linear-gradient(155deg, #120F10 0%, #24191D 60%, #161113 100%)',
    previewTextColor: '#F6EFF0',
  },
  {
    id: 'evening-plum',
    name: 'Evening Plum',
    value: 'linear-gradient(145deg, #1E1719 0%, #342129 55%, #191316 100%)',
    previewTextColor: '#F6EFF0',
  },
  {
    id: 'warm-parchment',
    name: 'Warm Parchment',
    value: 'linear-gradient(150deg, #F7F1E4 0%, #EDE0C7 100%)',
    previewTextColor: '#3A2E24',
  },
  {
    id: 'sage-mist',
    name: 'Sage Mist',
    value: 'linear-gradient(150deg, #EEF3EC 0%, #DCE6DA 100%)',
    previewTextColor: '#1C291E',
  },
];

export const CAROUSEL_TEMPLATES: readonly CarouselTemplateConfig[] = [
  {
    id: 'rose-parchment-monograph',
    name: 'Rose Parchment Monograph',
    category: 'Poetry',
    description: 'Porcelain alabaster with Fraunces display type and dusty-rose ornaments.',
    accentColor: '#945862',
    background: { type: 'color', value: '#FBF8F6' },
    hasPaperGrain: true,
    elements: [
      {
        type: 'text',
        content: 'MUSELET SPREAD · ISSUE 04',
        x: 110,
        y: 120,
        width: 860,
        height: 60,
        styles: {
          fontSize: 13,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#945862',
          textAlign: 'center',
          letterSpacing: 0.14,
          zIndex: 2,
        },
      },
      {
        type: 'text',
        content: 'October Glass',
        x: 100,
        y: 360,
        width: 880,
        height: 150,
        styles: {
          fontSize: 42,
          fontFamily: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#1E1719',
          textAlign: 'center',
          lineHeight: 1.15,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'divider-diamond',
        x: 320,
        y: 530,
        width: 440,
        height: 54,
        styles: {
          color: '#B07D85',
          opacity: 0.9,
          zIndex: 2,
        },
      },
      {
        type: 'text',
        content: '“The rain leaves silver punctuation upon the windowpane, waiting for a reader to return.”',
        x: 120,
        y: 640,
        width: 840,
        height: 260,
        styles: {
          fontSize: 22,
          fontFamily: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#46373B',
          textAlign: 'center',
          lineHeight: 1.6,
          fontStyle: 'italic',
          zIndex: 3,
        },
      },
      {
        type: 'text',
        content: '@muselet',
        x: 340,
        y: 1170,
        width: 400,
        height: 60,
        styles: {
          fontSize: 13,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#8C787D',
          textAlign: 'center',
          letterSpacing: 0.12,
          zIndex: 2,
        },
      },
    ],
  },
  {
    id: 'midnight-dark-academia',
    name: 'Midnight Dark Academia',
    category: 'Dark',
    description: 'Deep nocturnal charcoal with antique gold ornaments and Playfair serif.',
    accentColor: '#D4AF37',
    background: { type: 'color', value: '#121114' },
    hasPaperGrain: true,
    elements: [
      {
        type: 'graphic',
        graphicId: 'graphic-star',
        x: 430,
        y: 150,
        width: 220,
        height: 90,
        styles: { color: '#D4AF37', opacity: 0.85, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'Letters from an Unfinished Library',
        x: 110,
        y: 320,
        width: 860,
        height: 200,
        styles: {
          fontSize: 38,
          fontFamily: `"Playfair Display", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#F5EFE6',
          textAlign: 'center',
          lineHeight: 1.2,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'divider-wavy',
        x: 330,
        y: 560,
        width: 420,
        height: 48,
        styles: { color: '#D4AF37', opacity: 0.75, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'Every margin note was a quiet promise that we would still recognize ourselves in winter.',
        x: 130,
        y: 660,
        width: 820,
        height: 260,
        styles: {
          fontSize: 21,
          fontFamily: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#D5CBBF',
          textAlign: 'center',
          lineHeight: 1.65,
          zIndex: 3,
        },
      },
      {
        type: 'text',
        content: 'COLOPHON · 01 / 05',
        x: 340,
        y: 1180,
        width: 400,
        height: 56,
        styles: {
          fontSize: 12,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#A89E90',
          textAlign: 'center',
          letterSpacing: 0.14,
          zIndex: 2,
        },
      },
    ],
  },
  {
    id: 'celestial-dream-gradient',
    name: 'Celestial Dream Gradient',
    category: 'Dreamy',
    description: 'Soft rose-lavender mist gradient framed with crescent moon and quotes.',
    accentColor: '#945862',
    background: {
      type: 'gradient',
      value: 'linear-gradient(145deg, #FDF6F7 0%, #F4E4E8 52%, #EAE0EE 100%)',
    },
    hasPaperGrain: false,
    elements: [
      {
        type: 'graphic',
        graphicId: 'graphic-moon',
        x: 460,
        y: 140,
        width: 160,
        height: 160,
        styles: { color: '#B07D85', opacity: 0.9, zIndex: 2 },
      },
      {
        type: 'graphic',
        graphicId: 'graphic-quotes',
        x: 120,
        y: 350,
        width: 140,
        height: 100,
        styles: { color: '#B07D85', opacity: 0.45, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'Tell me about the cities you still love when the evening light turns dusty rose.',
        x: 120,
        y: 470,
        width: 840,
        height: 320,
        styles: {
          fontSize: 30,
          fontFamily: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#2B1D22',
          textAlign: 'left',
          lineHeight: 1.45,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'hand-underline',
        x: 120,
        y: 820,
        width: 340,
        height: 54,
        styles: { color: '#945862', opacity: 0.85, zIndex: 2 },
      },
      {
        type: 'text',
        content: '— Notes on Staying',
        x: 120,
        y: 910,
        width: 500,
        height: 60,
        styles: {
          fontSize: 16,
          fontFamily: `"Plus Jakarta Sans", sans-serif, ${INDIC_FONT_FALLBACK}`,
          color: '#6E555E',
          textAlign: 'left',
          zIndex: 3,
        },
      },
    ],
  },
  {
    id: 'swiss-monochrome-manifesto',
    name: 'Swiss Monochrome Manifesto',
    category: 'Editorial',
    description: 'High-contrast jet black layout with geometric circle highlight and sans type.',
    accentColor: '#FFFFFF',
    background: { type: 'color', value: '#0A0A0A' },
    hasPaperGrain: false,
    elements: [
      {
        type: 'graphic',
        graphicId: 'shape-circle',
        x: 680,
        y: 120,
        width: 280,
        height: 280,
        styles: { color: '#B07D85', opacity: 0.24, zIndex: 1 },
      },
      {
        type: 'text',
        content: 'NO. 01',
        x: 100,
        y: 130,
        width: 260,
        height: 60,
        styles: {
          fontSize: 14,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#C88F98',
          textAlign: 'left',
          letterSpacing: 0.16,
          zIndex: 2,
        },
      },
      {
        type: 'text',
        content: 'SILENCE IS NOT AN ABSENCE; IT IS SPACE RECLAIMING ITS VOICE.',
        x: 100,
        y: 360,
        width: 880,
        height: 380,
        styles: {
          fontSize: 34,
          fontFamily: `"Plus Jakarta Sans", sans-serif, ${INDIC_FONT_FALLBACK}`,
          color: '#FFFFFF',
          textAlign: 'left',
          fontWeight: 'bold',
          lineHeight: 1.25,
          letterSpacing: 0.02,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'divider-rule',
        x: 100,
        y: 800,
        width: 880,
        height: 36,
        styles: { color: '#3F3A3C', opacity: 1, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'Swipe for the full essay →',
        x: 100,
        y: 880,
        width: 520,
        height: 70,
        styles: {
          fontSize: 16,
          fontFamily: `"Plus Jakarta Sans", sans-serif`,
          color: '#A0A0A0',
          textAlign: 'left',
          zIndex: 3,
        },
      },
    ],
  },
  {
    id: 'vintage-botanical-journal',
    name: 'Vintage Botanical Journal',
    category: 'Vintage',
    description: 'Warm sepia paper texture with pressed botanical sprig and Lora italic prose.',
    accentColor: '#8C5332',
    background: { type: 'color', value: '#F3E9D2' },
    hasPaperGrain: true,
    elements: [
      {
        type: 'graphic',
        graphicId: 'shape-square',
        x: 64,
        y: 64,
        width: 952,
        height: 1222,
        styles: { color: '#8C5332', opacity: 0.1, borderRadius: 12, zIndex: 1 },
      },
      {
        type: 'graphic',
        graphicId: 'graphic-botanical',
        x: 430,
        y: 160,
        width: 220,
        height: 140,
        styles: { color: '#6E5034', opacity: 0.85, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'Field Notes on Autumn',
        x: 130,
        y: 350,
        width: 820,
        height: 130,
        styles: {
          fontSize: 34,
          fontFamily: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#3A2E24',
          textAlign: 'center',
          fontStyle: 'italic',
          lineHeight: 1.25,
          zIndex: 3,
        },
      },
      {
        type: 'text',
        content: 'We kept the porch lamp burning for a coastal train that stopped running in 1998, just in case light still counted as an invitation.',
        x: 140,
        y: 540,
        width: 800,
        height: 360,
        styles: {
          fontSize: 21,
          fontFamily: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#4F4033',
          textAlign: 'center',
          lineHeight: 1.7,
          zIndex: 3,
        },
      },
      {
        type: 'text',
        content: 'ARCHIVE NO. 14 · @muselet',
        x: 290,
        y: 1140,
        width: 500,
        height: 54,
        styles: {
          fontSize: 12,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#8C5332',
          textAlign: 'center',
          letterSpacing: 0.12,
          zIndex: 2,
        },
      },
    ],
  },
  {
    id: 'spotify-verse-card',
    name: 'Soundtrack Verse Card',
    category: 'Music',
    description: 'Evening plum gradient with Spotify waveform badge and moody lyric framing.',
    accentColor: '#C88F98',
    background: {
      type: 'gradient',
      value: 'linear-gradient(155deg, #1E1719 0%, #311F26 60%, #161113 100%)',
    },
    hasPaperGrain: true,
    elements: [
      {
        type: 'graphic',
        graphicId: 'music-note-badge',
        x: 470,
        y: 130,
        width: 140,
        height: 140,
        styles: { color: '#C88F98', opacity: 0.95, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'Written at 2:14 AM while the rain echoed this chorus.',
        x: 120,
        y: 350,
        width: 840,
        height: 220,
        styles: {
          fontSize: 32,
          fontFamily: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#F6EFF0',
          textAlign: 'center',
          lineHeight: 1.3,
          zIndex: 3,
        },
      },
      {
        type: 'text',
        content: 'Listen while reading the poem on slide two — headphones recommended.',
        x: 150,
        y: 620,
        width: 780,
        height: 150,
        styles: {
          fontSize: 18,
          fontFamily: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#D5C3C7',
          textAlign: 'center',
          fontStyle: 'italic',
          lineHeight: 1.55,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'music-spotify-code',
        content: 'MUSELET · NOCTURNE IN ROSE',
        x: 330,
        y: 890,
        width: 420,
        height: 110,
        styles: { color: '#C88F98', opacity: 0.95, zIndex: 3 },
      },
    ],
  },
  {
    id: 'hand-annotated-proof',
    name: 'Hand-Annotated Proof',
    category: 'Editorial',
    description: 'Editorial proof aesthetic with organic highlight blob, sketch circle, and arrow.',
    accentColor: '#945862',
    background: { type: 'color', value: '#F8F6F5' },
    hasPaperGrain: true,
    elements: [
      {
        type: 'graphic',
        graphicId: 'shape-blob',
        x: 560,
        y: 430,
        width: 380,
        height: 220,
        styles: { color: '#C88F98', opacity: 0.25, zIndex: 1 },
      },
      {
        type: 'text',
        content: 'MARGINALIA // PROOF COPY',
        x: 100,
        y: 120,
        width: 520,
        height: 54,
        styles: {
          fontSize: 12,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#945862',
          textAlign: 'left',
          letterSpacing: 0.14,
          zIndex: 2,
        },
      },
      {
        type: 'text',
        content: 'Sometimes the line you crossed out is the truest thing you wrote.',
        x: 100,
        y: 380,
        width: 880,
        height: 300,
        styles: {
          fontSize: 34,
          fontFamily: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#1E1719',
          textAlign: 'left',
          lineHeight: 1.35,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'hand-circle',
        x: 520,
        y: 440,
        width: 300,
        height: 160,
        styles: { color: '#945862', opacity: 0.85, zIndex: 4 },
      },
      {
        type: 'graphic',
        graphicId: 'hand-arrow',
        x: 180,
        y: 740,
        width: 200,
        height: 130,
        styles: { color: '#B07D85', opacity: 0.9, zIndex: 3 },
      },
      {
        type: 'text',
        content: 'Keep the imperfect drafts.',
        x: 400,
        y: 785,
        width: 460,
        height: 70,
        styles: {
          fontSize: 17,
          fontFamily: `"Plus Jakarta Sans", sans-serif`,
          color: '#5E5155',
          textAlign: 'left',
          fontStyle: 'italic',
          zIndex: 3,
        },
      },
    ],
  },
  {
    id: 'sage-garden-stanza',
    name: 'Sage Garden Stanza',
    category: 'Nature',
    description: 'Herbal sage canvas paired with serif stanza framing and botanical leaves.',
    accentColor: '#4E7250',
    background: { type: 'color', value: '#EAEFE8' },
    hasPaperGrain: true,
    elements: [
      {
        type: 'graphic',
        graphicId: 'graphic-botanical',
        x: 110,
        y: 160,
        width: 200,
        height: 120,
        styles: { color: '#4E7250', opacity: 0.85, zIndex: 2 },
      },
      {
        type: 'text',
        content: 'The roots remember the river\neven in seasons when the stones have dried.',
        x: 110,
        y: 420,
        width: 860,
        height: 360,
        styles: {
          fontSize: 28,
          fontFamily: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: '#1C291E',
          textAlign: 'left',
          lineHeight: 1.65,
          zIndex: 3,
        },
      },
      {
        type: 'graphic',
        graphicId: 'hand-underline',
        x: 110,
        y: 830,
        width: 320,
        height: 50,
        styles: { color: '#4E7250', opacity: 0.78, zIndex: 2 },
      },
      {
        type: 'text',
        content: '@muselet · Botanical Folio',
        x: 110,
        y: 1160,
        width: 520,
        height: 54,
        styles: {
          fontSize: 13,
          fontFamily: `"JetBrains Mono", monospace`,
          color: '#4E6151',
          textAlign: 'left',
          letterSpacing: 0.1,
          zIndex: 2,
        },
      },
    ],
  },
];

export function instantiateTemplateElements(
  templateElements: ReadonlyArray<Omit<CarouselCanvasElement, 'id'>>,
  suffix = ''
): CarouselCanvasElement[] {
  const stamp = Date.now();
  return templateElements.map((el, i) => ({
    ...el,
    id: `el-${stamp}-${i}${suffix}`,
    styles: { ...el.styles },
  }));
}

export function buildElementsFromSlideCopy(params: {
  role: SlideRole;
  title?: string;
  text: string;
  authorHandle?: string;
  dimension?: CarouselDimension;
  theme?: 'light' | 'dark';
}): CarouselCanvasElement[] {
  const { role, title, text, authorHandle = '@muselet', theme = 'light' } = params;
  const isDark = theme === 'dark';
  const primaryText = isDark ? '#F5EFE6' : '#1E1719';
  const accentText = isDark ? '#C88F98' : '#945862';
  const mutedText = isDark ? '#A89E90' : '#6A5B5F';

  const stamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 5);
  const elements: CarouselCanvasElement[] = [];

  elements.push({
    id: `el-hdr-${stamp}-${rand}`,
    type: 'text',
    content: role === 'cover' ? 'MUSELET SPREAD' : role === 'signature' ? 'COLOPHON' : 'STANZA',
    x: 120,
    y: 110,
    width: 840,
    height: 54,
    styles: {
      fontSize: 13,
      fontFamily: `"JetBrains Mono", monospace`,
      color: mutedText,
      textAlign: role === 'cover' || role === 'signature' ? 'center' : 'left',
      letterSpacing: 0.14,
      zIndex: 2,
    },
  });

  if (title && title.trim().length > 0) {
    elements.push({
      id: `el-title-${stamp}-${rand}`,
      type: 'text',
      content: title,
      x: 110,
      y: role === 'cover' ? 360 : 250,
      width: 860,
      height: 160,
      styles: {
        fontSize: role === 'cover' ? 38 : 28,
        fontFamily: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}`,
        color: accentText,
        textAlign: role === 'cover' || role === 'signature' ? 'center' : 'left',
        lineHeight: 1.18,
        zIndex: 3,
      },
    });
  }

  elements.push({
    id: `el-body-${stamp}-${rand}`,
    type: 'text',
    content: text,
    x: 110,
    y: title ? (role === 'cover' ? 560 : 440) : 420,
    width: 860,
    height: 460,
    styles: {
      fontSize: role === 'cover' ? 22 : 21,
      fontFamily: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
      color: primaryText,
      textAlign: role === 'cover' || role === 'signature' ? 'center' : 'left',
      lineHeight: 1.65,
      zIndex: 3,
    },
  });

  elements.push({
    id: `el-ftr-${stamp}-${rand}`,
    type: 'text',
    content: authorHandle,
    x: 120,
    y: 1180,
    width: 840,
    height: 54,
    styles: {
      fontSize: 13,
      fontFamily: `"JetBrains Mono", monospace`,
      color: mutedText,
      textAlign: role === 'cover' || role === 'signature' ? 'center' : 'left',
      letterSpacing: 0.1,
      zIndex: 2,
    },
  });

  return elements;
}

export function normalizeSlideForCanva(
  slide: Omit<CarouselSlideData, 'background' | 'elements'> & {
    background?: SlideBackground;
    elements?: CarouselCanvasElement[];
  },
  fallback?: { backgroundValue?: string; theme?: 'light' | 'dark' }
): CarouselSlideData {
  const hasBg = Boolean(slide.background && typeof slide.background.value === 'string');
  const fallbackBg = fallback?.backgroundValue;
  const background: SlideBackground = hasBg && slide.background
    ? slide.background
    : slide.backgroundImage
      ? { type: 'image', value: slide.backgroundImage }
      : slide.backgroundColor
        ? { type: 'color', value: slide.backgroundColor }
        : fallbackBg
          ? {
              type: fallbackBg.startsWith('linear-gradient') ? 'gradient' : 'color',
              value: fallbackBg,
            }
          : { type: 'color', value: '#FBF8F6' };

  const isDarkTheme =
    fallback?.theme === 'dark' ||
    background.value.includes('#12') ||
    background.value.includes('#0A') ||
    background.value.includes('#14');

  const hasValidElements =
    Array.isArray(slide.elements) &&
    slide.elements.length > 0 &&
    typeof (slide.elements[0] as unknown as Record<string, unknown>)?.type === 'string';

  const elements = hasValidElements && slide.elements
    ? slide.elements
    : buildElementsFromSlideCopy({
        role: slide.type || 'content',
        title: slide.title,
        text: slide.text || '',
        authorHandle: slide.authorHandle || '@muselet',
        theme: isDarkTheme ? 'dark' : 'light',
      });

  return {
    ...slide,
    background,
    elements,
    hasPaperGrain: slide.hasPaperGrain ?? true,
    durationSeconds: slide.durationSeconds ?? 5,
    transition: slide.transition ?? 'fade',
  };
}
