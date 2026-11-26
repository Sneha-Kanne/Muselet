import { create } from 'zustand';
import { CAROUSEL_PRESETS } from '@/src/lib/carousel/presets';
import {
  buildElementsFromSlideCopy,
  CAROUSEL_TEMPLATES,
  instantiateTemplateElements,
  normalizeSlideForCanva,
} from '@/src/lib/carousel/templates';
import { supabase } from '@/src/lib/supabase/client';
import type { Json } from '@/src/lib/supabase/database.types';
import type {
  CarouselCanvasElement,
  CarouselDimension,
  CarouselSettings,
  CarouselSlideData,
  CarouselStylePresetId,
  CarouselTemplateConfig,
  ElementStyles,
  SlideBackground,
  SlideRole,
  UploadedAsset,
} from '@/src/types/carousel';

interface CarouselSnapshot {
  slides: CarouselSlideData[];
  settings: CarouselSettings;
}

interface ElementUpdatePayload {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  content?: string;
  graphicId?: CarouselCanvasElement['graphicId'];
  styles?: Partial<ElementStyles>;
}

interface CarouselState {
  slides: CarouselSlideData[];
  activeSlideIndex: number;
  selectedElementId: string | null;
  uploadedAssets: UploadedAsset[];
  settings: CarouselSettings;
  viewMode: 'canvas' | 'grid';
  showSafeZone: boolean;
  historyPast: CarouselSnapshot[];
  historyFuture: CarouselSnapshot[];
  designId: string | null;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  lastSavedAt: string | null;

  // Actions
  setCarouselState: (data: {
    slides: Array<
      Omit<CarouselSlideData, 'background' | 'elements'> & {
        background?: SlideBackground;
        elements?: CarouselCanvasElement[];
      }
    >;
    settings?: Partial<CarouselSettings>;
    designId?: string | null;
  }) => void;
  setActiveSlideIndex: (index: number) => void;
  setSelectedElementId: (elementId: string | null) => void;
  setDimension: (dimension: CarouselDimension) => void;
  setPresetId: (presetId: CarouselStylePresetId) => void;
  updateSettings: (updates: Partial<CarouselSettings>) => void;
  setShowSafeZone: (show: boolean) => void;
  toggleSafeZone: () => void;
  setViewMode: (mode: 'canvas' | 'grid') => void;

  // Canva-Lite Actions
  applyTemplateToSlide: (index: number, template: CarouselTemplateConfig) => void;
  applyTemplateToDeck: (template: CarouselTemplateConfig) => void;
  updateSlideBackground: (index: number, background: SlideBackground) => void;
  addUploadedAsset: (asset: UploadedAsset) => void;
  removeUploadedAsset: (assetId: string) => void;

  // Slide & Element CRUD with 20-step undo history
  updateSlide: (index: number, updates: Partial<CarouselSlideData>) => void;
  addElementToSlide: (index: number, element: CarouselCanvasElement) => void;
  updateElementInSlide: (
    index: number,
    elementId: string,
    updates: ElementUpdatePayload
  ) => void;
  duplicateElementInSlide: (index: number, elementId: string) => void;
  removeElementFromSlide: (index: number, elementId: string) => void;
  bringElementToFront: (index: number, elementId: string) => void;
  sendElementToBack: (index: number, elementId: string) => void;

  addSlide: (insertAfterIndex?: number, initialData?: Partial<CarouselSlideData>) => void;
  duplicateSlide: (index: number) => void;
  deleteSlide: (index: number) => void;
  reorderSlides: (fromIndex: number, toIndex: number) => void;
  toggleSlideRole: (index: number, role: SlideRole) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Remote persistence
  saveDesignToSupabase: (userId?: string) => Promise<boolean>;
  loadDesignForDraft: (draftId: string, userId: string) => Promise<boolean>;
}

const DEFAULT_SETTINGS: CarouselSettings = {
  dimension: '1080x1350',
  presetId: 'minimalist-poetry',
  showSafeZone: false,
  draftTitle: 'October Glass',
  draftId: null,
  authorName: 'Muselet Writer',
  authorHandle: '@muselet',
  slideDurationSeconds: 5,
  slideTransition: 'fade',
  showWatermarkFooter: false,
  exportQuality: 2,
  exportIncludeSafeZone: false,
  exportFormat: 'png',
};

const firstTemplate = CAROUSEL_TEMPLATES[0];

const DEFAULT_SLIDES: CarouselSlideData[] = [
  {
    id: 'slide-cover-default',
    type: 'cover',
    title: 'October Glass',
    text: '“The rain leaves silver punctuation upon the windowpane.”',
    layout: 'centered',
    background: { ...firstTemplate.background },
    hasPaperGrain: true,
    durationSeconds: 5,
    transition: 'fade',
    elements: instantiateTemplateElements(firstTemplate.elements, '-0'),
  },
  {
    id: 'slide-stanza-1',
    type: 'content',
    text: 'A cup of amber tea goes cold beside an open page.\nThe clock measures the quiet distance between your departure and the dark.',
    layout: 'poetry-stanza',
    background: { type: 'color', value: '#FBF8F6' },
    hasPaperGrain: true,
    durationSeconds: 5,
    transition: 'fade',
    elements: buildElementsFromSlideCopy({
      role: 'content',
      text: 'A cup of amber tea goes cold beside an open page.\nThe clock measures the quiet distance between your departure and the dark.',
      authorHandle: '@muselet',
    }),
  },
  {
    id: 'slide-stanza-2',
    type: 'content',
    text: 'We thought that silence was an absence,\nuntil we heard it fill every empty corner of the hall.',
    layout: 'poetry-stanza',
    background: { type: 'color', value: '#FBF8F6' },
    hasPaperGrain: true,
    durationSeconds: 5,
    transition: 'fade',
    elements: buildElementsFromSlideCopy({
      role: 'content',
      text: 'We thought that silence was an absence,\nuntil we heard it fill every empty corner of the hall.',
      authorHandle: '@muselet',
    }),
  },
  {
    id: 'slide-signature-default',
    type: 'signature',
    title: 'October Glass',
    text: 'Written by Elena Vance\n@muselet',
    layout: 'centered',
    background: { type: 'color', value: '#FBF8F6' },
    hasPaperGrain: true,
    durationSeconds: 5,
    transition: 'fade',
    elements: buildElementsFromSlideCopy({
      role: 'signature',
      title: 'October Glass',
      text: 'Written by Elena Vance\nSave for your evening reading',
      authorHandle: '@muselet',
    }),
  },
];

function createSnapshot(state: {
  slides: CarouselSlideData[];
  settings: CarouselSettings;
}): CarouselSnapshot {
  return {
    slides: JSON.parse(JSON.stringify(state.slides)) as CarouselSlideData[],
    settings: { ...state.settings },
  };
}

export const useCarouselStore = create<CarouselState>((set, get) => ({
  slides: DEFAULT_SLIDES,
  activeSlideIndex: 0,
  selectedElementId: null,
  uploadedAssets: [],
  settings: DEFAULT_SETTINGS,
  viewMode: 'canvas',
  showSafeZone: false,
  historyPast: [],
  historyFuture: [],
  designId: null,
  saveStatus: 'idle',
  lastSavedAt: null,

  setCarouselState: (data) => {
    const presetId = data.settings?.presetId ?? get().settings.presetId;
    const preset = CAROUSEL_PRESETS.find((p) => p.id === presetId);
    const isDarkPreset = presetId === 'dark-academia' || presetId === 'monochrome';
    const normalizedSlides = data.slides.map((s) =>
      normalizeSlideForCanva(s, {
        backgroundValue: preset?.background,
        theme: isDarkPreset ? 'dark' : 'light',
      })
    );
    set((state) => ({
      slides: normalizedSlides,
      activeSlideIndex: 0,
      selectedElementId: null,
      settings: {
        ...state.settings,
        ...(data.settings ?? {}),
      },
      designId: data.designId !== undefined ? data.designId : state.designId,
      historyPast: [],
      historyFuture: [],
    }));
  },

  setActiveSlideIndex: (index) => {
    const { slides } = get();
    if (index >= 0 && index < slides.length) {
      set({ activeSlideIndex: index, selectedElementId: null });
    }
  },

  setSelectedElementId: (elementId) => {
    set({ selectedElementId: elementId });
  },

  setDimension: (dimension) => {
    const current = get();
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    set({
      settings: { ...current.settings, dimension },
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  setPresetId: (presetId) => {
    const current = get();
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    set({
      settings: { ...current.settings, presetId },
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  updateSettings: (updates) => {
    const current = get();
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    set({
      settings: { ...current.settings, ...updates },
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  setShowSafeZone: (show) => set({ showSafeZone: show }),

  toggleSafeZone: () => set((state) => ({ showSafeZone: !state.showSafeZone })),

  setViewMode: (mode) => set({ viewMode: mode }),

  applyTemplateToSlide: (index, template) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const nextSlides = current.slides.map((s, i) => {
      if (i !== index) return s;
      return {
        ...s,
        background: { ...template.background },
        hasPaperGrain: Boolean(template.hasPaperGrain),
        elements: instantiateTemplateElements(template.elements, `-${i}`),
      };
    });

    set({
      slides: nextSlides,
      selectedElementId: null,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  applyTemplateToDeck: (template) => {
    const current = get();
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const nextSlides = current.slides.map((s, i) => ({
      ...s,
      background: { ...template.background },
      hasPaperGrain: Boolean(template.hasPaperGrain),
      elements:
        i === 0
          ? instantiateTemplateElements(template.elements, '-0')
          : s.elements.map((el) => ({
              ...el,
              styles: {
                ...el.styles,
                color:
                  template.background.value.includes('#1') ||
                  template.background.value.includes('#0A')
                    ? '#F5EFE6'
                    : '#1E1719',
              },
            })),
    }));

    set({
      slides: nextSlides,
      selectedElementId: null,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  updateSlideBackground: (index, background) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const nextSlides = current.slides.map((s, i) =>
      i === index ? { ...s, background: { ...background } } : s
    );

    set({
      slides: nextSlides,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  addUploadedAsset: (asset) => {
    set((state) => ({
      uploadedAssets: [asset, ...state.uploadedAssets],
    }));
  },

  removeUploadedAsset: (assetId) => {
    set((state) => ({
      uploadedAssets: state.uploadedAssets.filter((a) => a.id !== assetId),
    }));
  },

  updateSlide: (index, updates) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;

    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    const nextSlides = current.slides.map((s, i) =>
      i === index ? { ...s, ...updates } : s
    );

    set({
      slides: nextSlides,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  addElementToSlide: (index, element) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const maxZ = (current.slides[index].elements ?? []).reduce(
      (max, el) => Math.max(max, el.styles.zIndex ?? 1),
      1
    );

    const elementWithZ: CarouselCanvasElement = {
      ...element,
      styles: {
        ...element.styles,
        zIndex: element.styles.zIndex ?? maxZ + 1,
      },
    };

    const nextSlides = current.slides.map((s, i) => {
      if (i !== index) return s;
      return {
        ...s,
        elements: [...(s.elements ?? []), elementWithZ],
      };
    });

    set({
      slides: nextSlides,
      selectedElementId: elementWithZ.id,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  updateElementInSlide: (index, elementId, updates) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const nextSlides = current.slides.map((s, i) => {
      if (i !== index) return s;
      return {
        ...s,
        elements: (s.elements ?? []).map((el) => {
          if (el.id !== elementId) return el;
          return {
            ...el,
            ...updates,
            styles: updates.styles ? { ...el.styles, ...updates.styles } : el.styles,
          };
        }),
      };
    });

    set({
      slides: nextSlides,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  duplicateElementInSlide: (index, elementId) => {
    const current = get();
    const slide = current.slides[index];
    if (!slide) return;
    const target = (slide.elements ?? []).find((el) => el.id === elementId);
    if (!target) return;

    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    const maxZ = slide.elements.reduce(
      (max, el) => Math.max(max, el.styles.zIndex ?? 1),
      1
    );

    const cloned: CarouselCanvasElement = {
      ...JSON.parse(JSON.stringify(target)),
      id: `el-copy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      x: Math.min(820, target.x + 36),
      y: Math.min(1150, target.y + 36),
      styles: {
        ...target.styles,
        zIndex: maxZ + 1,
      },
    };

    const nextSlides = current.slides.map((s, i) =>
      i === index ? { ...s, elements: [...s.elements, cloned] } : s
    );

    set({
      slides: nextSlides,
      selectedElementId: cloned.id,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  removeElementFromSlide: (index, elementId) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const nextSlides = current.slides.map((s, i) => {
      if (i !== index) return s;
      return {
        ...s,
        elements: (s.elements ?? []).filter((el) => el.id !== elementId),
      };
    });

    set({
      slides: nextSlides,
      selectedElementId:
        current.selectedElementId === elementId ? null : current.selectedElementId,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  bringElementToFront: (index, elementId) => {
    const current = get();
    const slide = current.slides[index];
    if (!slide) return;
    const maxZ = slide.elements.reduce(
      (max, el) => Math.max(max, el.styles.zIndex ?? 1),
      1
    );
    get().updateElementInSlide(index, elementId, {
      styles: { zIndex: maxZ + 1 },
    });
  },

  sendElementToBack: (index, elementId) => {
    const current = get();
    const slide = current.slides[index];
    if (!slide) return;
    const minZ = slide.elements.reduce(
      (min, el) => Math.min(min, el.styles.zIndex ?? 1),
      1
    );
    get().updateElementInSlide(index, elementId, {
      styles: { zIndex: Math.max(0, minZ - 1) },
    });
  },

  addSlide: (insertAfterIndex, initialData) => {
    const current = get();
    const past = [...current.historyPast, createSnapshot(current)].slice(-20);

    const refSlide = current.slides[insertAfterIndex ?? current.activeSlideIndex];
    const bg = refSlide?.background
      ? { ...refSlide.background }
      : { type: 'color' as const, value: '#FBF8F6' };

    const defaultText =
      initialData?.text || 'Double-click to write a stanza, quote, or headline...';

    const newSlide = normalizeSlideForCanva({
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'content',
      text: defaultText,
      layout: 'poetry-stanza',
      background: bg,
      hasPaperGrain: refSlide?.hasPaperGrain ?? true,
      elements:
        initialData?.elements ??
        buildElementsFromSlideCopy({
          role: initialData?.type || 'content',
          title: initialData?.title,
          text: defaultText,
          authorHandle: current.settings.authorHandle || '@muselet',
          theme:
            bg.value.includes('#1') || bg.value.includes('#0A') ? 'dark' : 'light',
        }),
      ...initialData,
    });

    const targetIdx =
      insertAfterIndex !== undefined
        ? Math.min(current.slides.length, insertAfterIndex + 1)
        : current.slides.length;
    const nextSlides = [...current.slides];
    nextSlides.splice(targetIdx, 0, newSlide);

    set({
      slides: nextSlides,
      activeSlideIndex: targetIdx,
      selectedElementId: null,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  duplicateSlide: (index) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;

    const source = current.slides[index];
    const cloned = JSON.parse(JSON.stringify(source)) as CarouselSlideData;
    const duplicated: CarouselSlideData = {
      ...cloned,
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      elements: (cloned.elements ?? []).map((el, i) => ({
        ...el,
        id: `el-${Date.now()}-${i}`,
      })),
    };

    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    const nextSlides = [...current.slides];
    nextSlides.splice(index + 1, 0, duplicated);

    set({
      slides: nextSlides,
      activeSlideIndex: index + 1,
      selectedElementId: null,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  deleteSlide: (index) => {
    const current = get();
    if (current.slides.length <= 1) return;
    if (index < 0 || index >= current.slides.length) return;

    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    const nextSlides = current.slides.filter((_, i) => i !== index);
    const nextActive = Math.min(index, nextSlides.length - 1);

    set({
      slides: nextSlides,
      activeSlideIndex: nextActive,
      selectedElementId: null,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  reorderSlides: (fromIndex, toIndex) => {
    const current = get();
    if (
      fromIndex < 0 ||
      fromIndex >= current.slides.length ||
      toIndex < 0 ||
      toIndex >= current.slides.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    const nextSlides = [...current.slides];
    const [moved] = nextSlides.splice(fromIndex, 1);
    nextSlides.splice(toIndex, 0, moved);

    set({
      slides: nextSlides,
      activeSlideIndex: toIndex,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  toggleSlideRole: (index, role) => {
    const current = get();
    if (index < 0 || index >= current.slides.length) return;

    const past = [...current.historyPast, createSnapshot(current)].slice(-20);
    const nextSlides = current.slides.map((s, i) =>
      i === index ? { ...s, type: role } : s
    );

    set({
      slides: nextSlides,
      historyPast: past,
      historyFuture: [],
      saveStatus: 'idle',
    });
  },

  undo: () => {
    const { historyPast, historyFuture, slides, settings } = get();
    if (historyPast.length === 0) return;

    const previous = historyPast[historyPast.length - 1];
    const newPast = historyPast.slice(0, -1);
    const currentSnapshot = createSnapshot({ slides, settings });

    set({
      slides: previous.slides,
      settings: previous.settings,
      historyPast: newPast,
      historyFuture: [currentSnapshot, ...historyFuture],
      activeSlideIndex: Math.min(get().activeSlideIndex, previous.slides.length - 1),
      selectedElementId: null,
      saveStatus: 'idle',
    });
  },

  redo: () => {
    const { historyPast, historyFuture, slides, settings } = get();
    if (historyFuture.length === 0) return;

    const next = historyFuture[0];
    const newFuture = historyFuture.slice(1);
    const currentSnapshot = createSnapshot({ slides, settings });

    set({
      slides: next.slides,
      settings: next.settings,
      historyPast: [...historyPast, currentSnapshot],
      historyFuture: newFuture,
      activeSlideIndex: Math.min(get().activeSlideIndex, next.slides.length - 1),
      selectedElementId: null,
      saveStatus: 'idle',
    });
  },

  canUndo: () => get().historyPast.length > 0,
  canRedo: () => get().historyFuture.length > 0,

  saveDesignToSupabase: async (userId) => {
    const client = supabase;
    if (!client || !userId) return false;

    const { slides, settings, designId } = get();
    set({ saveStatus: 'saving' });

    try {
      const payload = {
        user_id: userId,
        draft_id: settings.draftId || null,
        slides: slides as unknown as Json,
        settings: settings as unknown as Json,
        updated_at: new Date().toISOString(),
      };

      if (designId) {
        const { error } = await client
          .from('carousel_designs')
          .update(payload)
          .eq('id', designId)
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        const { data, error } = await client
          .from('carousel_designs')
          .insert(payload)
          .select('id')
          .single();

        if (error || !data) throw error;
        set({ designId: data.id });
      }

      set({
        saveStatus: 'saved',
        lastSavedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      return true;
    } catch (err) {
      console.error('[useCarouselStore] Failed to save carousel design:', err);
      set({ saveStatus: 'error' });
      return false;
    }
  },

  loadDesignForDraft: async (draftId, userId) => {
    const client = supabase;
    if (!client || !draftId || !userId) return false;

    try {
      const { data, error } = await client
        .from('carousel_designs')
        .select('*')
        .eq('draft_id', draftId)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !data) return false;

      const loadedSlides = Array.isArray(data.slides)
        ? (data.slides as unknown as CarouselSlideData[]).map((s) =>
            normalizeSlideForCanva(s)
          )
        : null;

      const loadedSettings =
        data.settings && typeof data.settings === 'object'
          ? (data.settings as unknown as Partial<CarouselSettings>)
          : {};

      if (loadedSlides && loadedSlides.length > 0) {
        set((state) => ({
          slides: loadedSlides,
          settings: {
            ...state.settings,
            ...loadedSettings,
            draftId,
          },
          designId: data.id,
          activeSlideIndex: 0,
          selectedElementId: null,
          historyPast: [],
          historyFuture: [],
          saveStatus: 'saved',
        }));
        return true;
      }

      return false;
    } catch (err) {
      console.error('[useCarouselStore] Error loading design for draft:', err);
      return false;
    }
  },
}));
