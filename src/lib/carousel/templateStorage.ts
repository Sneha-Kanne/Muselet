import { CAROUSEL_PRESETS } from '@/src/lib/carousel/presets';
import {
  buildElementsFromSlideCopy,
  CAROUSEL_TEMPLATES,
  instantiateTemplateElements,
  normalizeSlideForCanva,
} from '@/src/lib/carousel/templates';
import { supabase } from '@/src/lib/supabase/client';
import type { Json, TemplateRow } from '@/src/lib/supabase/database.types';
import type {
  CarouselDimension,
  CarouselSettings,
  CarouselSlideData,
  CarouselStylePresetId,
  UploadedAsset,
} from '@/src/types/carousel';

export const TEMPLATE_CATEGORY_OPTIONS = [
  { value: 'poetry', label: 'Poetry' },
  { value: 'story', label: 'Story' },
  { value: 'quote', label: 'Quote' },
  { value: 'minimalist', label: 'Minimalist' },
  { value: 'vintage', label: 'Vintage' },
  { value: 'dark-academia', label: 'Dark Academia' },
  { value: 'romantic', label: 'Romantic' },
  { value: 'pastel', label: 'Pastel' },
  { value: 'editorial', label: 'Editorial' },
  { value: 'monochrome', label: 'Monochrome' },
] as const;

export type TemplateCategorySlug = (typeof TEMPLATE_CATEGORY_OPTIONS)[number]['value'];

export function formatTemplateCategoryLabel(rawCategory: string): string {
  const normalized = rawCategory.trim().toLowerCase();
  const found = TEMPLATE_CATEGORY_OPTIONS.find(
    (c) => c.value === normalized || c.label.toLowerCase() === normalized
  );
  if (found) return found.label;
  return rawCategory
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function sanitizeStorageFileName(filename: string): string {
  const cleaned = filename.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || `asset-${Date.now()}.png`;
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string; mime: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const base64 = match[2];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  return { blob: new Blob([bytes], { type: mime }), ext, mime };
}

export async function uploadAssetToCarouselBucket(
  file: File | Blob,
  filename: string,
  userId: string
): Promise<string | null> {
  if (!supabase || !userId) return null;
  const cleanName = sanitizeStorageFileName(filename);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${cleanName}`;

  const { error } = await supabase.storage
    .from('carousel-assets')
    .upload(path, file, {
      upsert: false,
      contentType: file.type || 'image/png',
    });

  if (error) {
    console.warn('[templateStorage] carousel-assets upload failed:', error.message);
    return null;
  }

  const { data: pubData } = supabase.storage.from('carousel-assets').getPublicUrl(path);
  return pubData?.publicUrl || null;
}

export async function uploadTemplatePreviewToBucket(
  blob: Blob,
  templateName: string,
  userId: string
): Promise<string | null> {
  if (!supabase || !userId) return null;
  const slug = sanitizeStorageFileName(
    templateName.toLowerCase().replace(/\s+/g, '-') || 'template'
  );
  const path = `${userId}/${Date.now()}-${slug}.png`;

  const { error } = await supabase.storage
    .from('template-previews')
    .upload(path, blob, {
      upsert: false,
      contentType: 'image/png',
    });

  if (error) {
    console.warn('[templateStorage] template-previews upload failed:', error.message);
    return null;
  }

  const { data: pubData } = supabase.storage.from('template-previews').getPublicUrl(path);
  return pubData?.publicUrl || null;
}

/**
 * Ensures any custom images inside slides or uploadedAssets (e.g. data URLs)
 * are uploaded to `carousel-assets` so the saved template config stores durable
 * Supabase Storage URLs.
 */
export async function resolveTemplateAssetsWithStorageUrls(
  slides: CarouselSlideData[],
  uploadedAssets: UploadedAsset[],
  userId: string
): Promise<{
  slides: CarouselSlideData[];
  uploadedAssets: UploadedAsset[];
}> {
  const urlMap = new Map<string, string>();

  const ensureStorageUrl = async (rawUrl: string, label: string): Promise<string> => {
    if (!rawUrl || !rawUrl.startsWith('data:image/')) {
      return rawUrl;
    }
    const existing = urlMap.get(rawUrl);
    if (existing) return existing;

    const decoded = dataUrlToBlob(rawUrl);
    if (!decoded) return rawUrl;

    const uploadedUrl = await uploadAssetToCarouselBucket(
      decoded.blob,
      `${label}.${decoded.ext}`,
      userId
    );
    const resolved = uploadedUrl || rawUrl;
    urlMap.set(rawUrl, resolved);
    return resolved;
  };

  const resolvedSlides: CarouselSlideData[] = [];
  for (let sIdx = 0; sIdx < slides.length; sIdx++) {
    const slide = JSON.parse(JSON.stringify(slides[sIdx])) as CarouselSlideData;

    if (slide.background?.type === 'image' && slide.background.value) {
      slide.background.value = await ensureStorageUrl(
        slide.background.value,
        `slide-${sIdx + 1}-bg`
      );
    }

    if (Array.isArray(slide.elements)) {
      for (let eIdx = 0; eIdx < slide.elements.length; eIdx++) {
        const el = slide.elements[eIdx];
        if (el.type === 'image' && el.content) {
          el.content = await ensureStorageUrl(
            el.content,
            `slide-${sIdx + 1}-el-${eIdx + 1}`
          );
        }
      }
    }

    resolvedSlides.push(slide);
  }

  const resolvedAssets: UploadedAsset[] = [];
  for (const asset of uploadedAssets) {
    const url = await ensureStorageUrl(asset.url, asset.name || 'carousel-image');
    resolvedAssets.push({ ...asset, url });
  }

  return { slides: resolvedSlides, uploadedAssets: resolvedAssets };
}

export function buildTemplateConfigPayload(params: {
  slides: CarouselSlideData[];
  settings: CarouselSettings;
  uploadedAssets: UploadedAsset[];
}): Json {
  const { slides, settings, uploadedAssets } = params;
  const coverSlide = slides[0];
  const bg = coverSlide?.background?.value ?? '#FAF7F2';
  const firstTextEl = coverSlide?.elements?.find((el) => el.type === 'text');
  const textColor = firstTextEl?.styles?.color ?? '#1E1719';
  const preset = CAROUSEL_PRESETS.find((p) => p.id === settings.presetId);

  return {
    presetId: settings.presetId,
    dimension: settings.dimension,
    background: bg,
    textColor,
    accentColor: preset?.accentColor ?? '#B07D85',
    slides: JSON.parse(JSON.stringify(slides)) as Json,
    settings: JSON.parse(JSON.stringify(settings)) as Json,
    uploadedAssets: JSON.parse(JSON.stringify(uploadedAssets)) as Json,
  };
}

export function extractCarouselPayloadFromTemplate(template: TemplateRow): {
  slides: CarouselSlideData[];
  settings: Partial<CarouselSettings>;
  uploadedAssets: UploadedAsset[];
} {
  const cfg = (template.config ?? {}) as Record<string, unknown>;
  const savedSettings =
    cfg.settings && typeof cfg.settings === 'object' && !Array.isArray(cfg.settings)
      ? (cfg.settings as Partial<CarouselSettings>)
      : {};

  const presetId = (
    typeof savedSettings.presetId === 'string'
      ? savedSettings.presetId
      : typeof cfg.presetId === 'string'
        ? cfg.presetId
        : 'minimalist-poetry'
  ) as CarouselStylePresetId;

  const rawDim = savedSettings.dimension ?? cfg.dimension;
  const dimension: CarouselDimension =
    rawDim === '1080x1080' || rawDim === '1080x1920' || rawDim === '1080x1350'
      ? rawDim
      : '1080x1350';

  const uploadedAssets = Array.isArray(cfg.uploadedAssets)
    ? (cfg.uploadedAssets as UploadedAsset[]).filter(
        (a) => a && typeof a.url === 'string' && typeof a.id === 'string'
      )
    : [];

  if (Array.isArray(cfg.slides) && cfg.slides.length > 0) {
    const clonedSlides = (cfg.slides as CarouselSlideData[]).map((rawSlide, sIdx) => {
      const normalized = normalizeSlideForCanva(rawSlide);
      return {
        ...normalized,
        id: `slide-tpl-${Date.now()}-${sIdx}`,
        elements: (normalized.elements ?? []).map((el, eIdx) => ({
          ...el,
          id: `el-tpl-${Date.now()}-${sIdx}-${eIdx}`,
        })),
      };
    });

    return {
      slides: clonedSlides,
      settings: {
        ...savedSettings,
        presetId,
        dimension,
        draftTitle: template.name,
        draftId: null,
      },
      uploadedAssets,
    };
  }

  // Fallback for seeded preset-only community templates without full slides array
  const matchingTemplate = CAROUSEL_TEMPLATES.find((t) => t.id === presetId) ?? CAROUSEL_TEMPLATES[0];
  const bgValue =
    typeof cfg.background === 'string' ? cfg.background : matchingTemplate.background.value;
  const isDark = bgValue.includes('#1') || bgValue.includes('#0A') || bgValue.includes('#2');
  const txtColor =
    typeof cfg.textColor === 'string' ? cfg.textColor : isDark ? '#F5EFE6' : '#1E1719';

  const fallbackSlides: CarouselSlideData[] = [
    {
      id: `slide-cover-${Date.now()}`,
      type: 'cover',
      title: template.name,
      text: template.description || 'Begin your story here.',
      layout: 'centered',
      background: { type: 'color', value: bgValue },
      hasPaperGrain: true,
      elements: instantiateTemplateElements(matchingTemplate.elements, `-${Date.now()}`),
    },
    {
      id: `slide-content-${Date.now()}`,
      type: 'content',
      text: 'Edit this slide with your own poetry or narrative stanza.\nEvery template preserves exact rhythm and whitespace.',
      layout: 'poetry-stanza',
      background: { type: 'color', value: bgValue },
      hasPaperGrain: true,
      elements: buildElementsFromSlideCopy({
        role: 'content',
        text: 'Edit this slide with your own poetry or narrative stanza.\nEvery template preserves exact rhythm and whitespace.',
        authorHandle: '@muselet',
        theme: isDark ? 'dark' : 'light',
      }).map((el) => ({
        ...el,
        styles: { ...el.styles, color: txtColor },
      })),
    },
    {
      id: `slide-sig-${Date.now()}`,
      type: 'signature',
      title: template.name,
      text: `Designed with ${template.name}\n@muselet`,
      layout: 'centered',
      background: { type: 'color', value: bgValue },
      hasPaperGrain: true,
      elements: buildElementsFromSlideCopy({
        role: 'signature',
        title: template.name,
        text: `Designed with ${template.name}\n@muselet`,
        authorHandle: '@muselet',
        theme: isDark ? 'dark' : 'light',
      }).map((el) => ({
        ...el,
        styles: { ...el.styles, color: txtColor },
      })),
    },
  ];

  return {
    slides: fallbackSlides,
    settings: {
      ...savedSettings,
      presetId,
      dimension,
      draftTitle: template.name,
      draftId: null,
    },
    uploadedAssets,
  };
}
