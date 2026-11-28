import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  LayoutGrid,
  Search,
  Shapes,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { SketchPicker } from 'react-color';
import { GraphicElementSvg } from '@/src/components/features/carousel/GraphicElementSvg';
import { GRAPHIC_ASSETS, GRAPHIC_CATEGORIES } from '@/src/lib/carousel/graphics';
import { INDIC_FONT_FALLBACK } from '@/src/lib/carousel/presets';
import { uploadAssetToCarouselBucket } from '@/src/lib/carousel/templateStorage';
import { BACKGROUND_GRADIENTS } from '@/src/lib/carousel/templates';
import { EXPANDED_CAROUSEL_TEMPLATES } from '@/src/data/carouselTemplates';
import { CAROUSEL_TEMPLATES } from '@/src/lib/carousel/templates';
import { FONT_LIBRARY } from '@/src/lib/fonts';
import { supabase } from '@/src/lib/supabase/client';
import { useAuth } from '@/src/hooks/useAuth';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { CarouselCanvasElement, GraphicShapeId } from '@/src/types/carousel';

export type LeftAssetTab = 'templates' | 'elements' | 'uploads' | 'text' | 'background';

interface CanvaLeftSidebarProps {
  onNotify: (message: string) => void;
}

const SOLID_BG_SWATCHES = [
  '#FBF8F6',
  '#F3E9D2',
  '#F8F6F5',
  '#EAEFE8',
  '#FDF6F7',
  '#120F10',
  '#121114',
  '#0A0A0A',
  '#2D1D23',
  '#1C291E',
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}


interface SearchResultsProps {
  query: string;
  onPickFont: (family: string) => void;
  onAddGraphic: (id: GraphicShapeId) => void;
  onAddText: (variant: 'heading' | 'subheading' | 'body' | 'indic') => void;
  onApplyTemplate: (tpl: import('@/src/types/carousel').CarouselTemplateConfig) => void;
}

const SEARCH_TEXT_PRESETS: ReadonlyArray<{ id: 'heading' | 'subheading' | 'body' | 'indic'; label: string; keywords: string }> = [
  { id: 'heading', label: 'Add a Heading', keywords: 'text title heading h1 headline' },
  { id: 'subheading', label: 'Add a Subheading', keywords: 'text subtitle subheading h2' },
  { id: 'body', label: 'Add Body Text', keywords: 'text paragraph body copy' },
  { id: 'indic', label: 'Add Indic Script Text', keywords: 'text indic devanagari telugu tamil malayalam' },
];

function SearchResults({ query, onPickFont, onAddGraphic, onAddText, onApplyTemplate }: SearchResultsProps) {
  const q = query.trim().toLowerCase();

  const fonts = FONT_LIBRARY.filter((f) => !q || f.label.toLowerCase().includes(q) || f.category.toLowerCase().includes(q) || f.id.includes(q)).slice(0, 14);
  const graphics = GRAPHIC_ASSETS.filter((g) => !q || g.label.toLowerCase().includes(q) || g.category.includes(q) || g.id.includes(q)).slice(0, 14);
  const textPresets = SEARCH_TEXT_PRESETS.filter((t) => !q || t.label.toLowerCase().includes(q) || t.keywords.includes(q));
  const templates = [...CAROUSEL_TEMPLATES, ...EXPANDED_CAROUSEL_TEMPLATES]
    .filter((t) => !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q))
    .slice(0, 10);

  const total = fonts.length + graphics.length + textPresets.length + templates.length;
  if (total === 0) {
    return <p className="px-1 py-2 text-[11px] text-[var(--text-muted)]">No matches for “{query}”.</p>;
  }

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="space-y-1">
      <p className="text-[9px] font-mono uppercase tracking-wider text-[var(--accent-primary)] px-1 pt-1.5">{title}</p>
      <div className="max-h-44 overflow-y-auto space-y-0.5">{children}</div>
    </div>
  );

  return (
    <div className="max-h-80 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] p-1.5 space-y-1">
      {fonts.length > 0 && (
        <Section title={'Fonts (' + fonts.length + ')'}>
          {fonts.map((f) => (
            <button key={f.id} type="button" onClick={() => onPickFont(f.family)}
              className="w-full text-left px-2 py-1.5 rounded-md hover:bg-[var(--accent-subtle)] cursor-pointer">
              <span className="block text-[12px] text-[var(--text-primary)] truncate" style={{ fontFamily: f.family }}>{f.label}</span>
              <span className="block text-[9px] text-[var(--text-muted)]">{f.category}</span>
            </button>
          ))}
        </Section>
      )}
      {textPresets.length > 0 && (
        <Section title="Elements">
          {textPresets.map((t) => (
            <button key={t.id} type="button" onClick={() => onAddText(t.id)}
              className="w-full text-left px-2 py-1.5 rounded-md hover:bg-[var(--accent-subtle)] text-[11px] text-[var(--text-primary)] cursor-pointer">{t.label}</button>
          ))}
        </Section>
      )}
      {graphics.length > 0 && (
        <Section title={'Graphics (' + graphics.length + ')'}>
          {graphics.map((g) => (
            <button key={g.id} type="button" onClick={() => onAddGraphic(g.id)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-[var(--accent-subtle)] cursor-pointer">
              <span className="w-7 h-7 shrink-0 rounded border border-[var(--border)] bg-[var(--bg-secondary)] p-0.5"><GraphicElementSvg graphicId={g.id} color={g.defaultColor} /></span>
              <span className="text-[11px] text-[var(--text-primary)] truncate">{g.label}</span>
            </button>
          ))}
        </Section>
      )}
      {templates.length > 0 && (
        <Section title={'Templates (' + templates.length + ')'}>
          {templates.map((t) => (
            <button key={t.id} type="button" onClick={() => onApplyTemplate(t)}
              className="w-full text-left px-2 py-1.5 rounded-md hover:bg-[var(--accent-subtle)] cursor-pointer">
              <span className="block text-[11px] font-medium text-[var(--text-primary)] truncate">{t.name}</span>
              <span className="block text-[9px] text-[var(--text-muted)] truncate">{t.category}</span>
            </button>
          ))}
        </Section>
      )}
    </div>
  );
}

export function CanvaLeftSidebar({ onNotify }: CanvaLeftSidebarProps) {
  const { user } = useAuth();
  const {
    slides,
    activeSlideIndex,
    uploadedAssets,
    applyTemplateToSlide,
    applyTemplateToDeck,
    addElementToSlide,
    addUploadedAsset,
    removeUploadedAsset,
    updateSlideBackground,
    updateSlide,
    selectedElementId,
    updateElementInSlide,
  } = useCarouselStore();

  const [activeTab, setActiveTab] = useState<LeftAssetTab>('templates');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);

  const assetUploadInputRef = useRef<HTMLInputElement | null>(null);
  const bgUploadInputRef = useRef<HTMLInputElement | null>(null);

  const activeSlide = slides[activeSlideIndex];

  // Hydrate previously uploaded images from Supabase Storage carousel-assets bucket
  useEffect(() => {
    const client = supabase;
    if (!client || !user) return;
    let mounted = true;

    const loadExistingAssets = async () => {
      try {
        const { data, error } = await client.storage
          .from('carousel-assets')
          .list(user.id, { limit: 40, sortBy: { column: 'created_at', order: 'desc' } });

        if (error || !data || !mounted) return;

        const existingUrls = new Set(
          useCarouselStore.getState().uploadedAssets.map((a) => a.url)
        );
        for (const item of data) {
          if (!item.name || item.name.startsWith('.')) continue;
          const fullPath = `${user.id}/${item.name}`;
          const { data: pubData } = client.storage
            .from('carousel-assets')
            .getPublicUrl(fullPath);
          if (pubData?.publicUrl && !existingUrls.has(pubData.publicUrl)) {
            existingUrls.add(pubData.publicUrl);
            addUploadedAsset({
              id: `storage-${item.id || item.name}`,
              name: item.name,
              url: pubData.publicUrl,
              createdAt: item.created_at || new Date().toISOString(),
            });
          }
        }
      } catch {
        // Ignore if bucket has not been provisioned yet
      }
    };

    void loadExistingAssets();
    return () => {
      mounted = false;
    };
  }, [user, addUploadedAsset]);

  const handleUploadAssetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onNotify('Please choose a JPG, PNG, or WebP image.');
      return;
    }

    setUploadingImage(true);
    try {
      let resolvedUrl: string | null = null;
      if (supabase && user) {
        resolvedUrl = await uploadAssetToCarouselBucket(file, file.name, user.id);
      }

      if (!resolvedUrl) {
        resolvedUrl = await fileToDataUrl(file);
      }

      const assetId = `asset-${Date.now()}`;
      addUploadedAsset({
        id: assetId,
        name: file.name,
        url: resolvedUrl,
        createdAt: new Date().toISOString(),
      });

      onNotify('Image uploaded to gallery. Drag onto canvas or click to insert.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeSlide) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onNotify('Please choose a JPG, PNG, or WebP image.');
      return;
    }

    setUploadingBg(true);
    try {
      let resolvedUrl: string | null = null;
      if (supabase && user) {
        resolvedUrl = await uploadAssetToCarouselBucket(file, `bg-${file.name}`, user.id);
      }
      if (!resolvedUrl) {
        resolvedUrl = await fileToDataUrl(file);
      }
      updateSlideBackground(activeSlideIndex, { type: 'image', value: resolvedUrl });
      onNotify('Background image applied to slide.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not set background image.');
    } finally {
      setUploadingBg(false);
    }
  };

  const handleAddGraphic = (graphicId: GraphicShapeId) => {
    const def = GRAPHIC_ASSETS.find((g) => g.id === graphicId);
    if (!def || !activeSlide) return;

    const el: CarouselCanvasElement = {
      id: `el-graphic-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type: 'graphic',
      graphicId: def.id,
      content: def.id === 'music-spotify-code' ? 'MUSELET · SOUNDTRACK' : undefined,
      x: Math.round((1080 - def.defaultWidth) / 2),
      y: Math.round((1350 - def.defaultHeight) / 2),
      width: def.defaultWidth,
      height: def.defaultHeight,
      styles: {
        color: def.defaultColor,
        opacity: def.defaultOpacity ?? 1,
      },
    };
    addElementToSlide(activeSlideIndex, el);
  };

  const handleAddUploadedImageToCanvas = (url: string) => {
    if (!activeSlide) return;
    addElementToSlide(activeSlideIndex, {
      id: `el-img-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type: 'image',
      content: url,
      x: 290,
      y: 425,
      width: 500,
      height: 500,
      styles: {
        opacity: 1,
        borderRadius: 12,
      },
    });
  };

  const handleAddTextPreset = (variant: 'heading' | 'subheading' | 'body' | 'indic') => {
    if (!activeSlide) return;
    const isDarkBg =
      activeSlide.background.value.includes('#1') ||
      activeSlide.background.value.includes('#0A') ||
      activeSlide.background.value.includes('#2D') ||
      activeSlide.background.value.includes('#31');
    const textColor = isDarkBg ? '#F5EFE6' : '#1E1719';

    if (variant === 'heading') {
      addElementToSlide(activeSlideIndex, {
        id: `el-txt-${Date.now()}`,
        type: 'text',
        content: 'Add a Literary Heading',
        x: 110,
        y: 380,
        width: 860,
        height: 150,
        styles: {
          fontSize: 38,
          fontFamily: `"Fraunces", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: textColor,
          textAlign: 'center',
          fontWeight: 'bold',
          lineHeight: 1.2,
        },
      });
    } else if (variant === 'subheading') {
      addElementToSlide(activeSlideIndex, {
        id: `el-txt-${Date.now()}`,
        type: 'text',
        content: 'Add a quiet subheading or epigraph',
        x: 140,
        y: 560,
        width: 800,
        height: 110,
        styles: {
          fontSize: 24,
          fontFamily: `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: isDarkBg ? '#C88F98' : '#945862',
          textAlign: 'center',
          fontStyle: 'italic',
          lineHeight: 1.4,
        },
      });
    } else if (variant === 'indic') {
      addElementToSlide(activeSlideIndex, {
        id: `el-txt-${Date.now()}`,
        type: 'text',
        content: 'नए शब्द, पुरानी यादें — कविता की एक पंक्ति।',
        x: 120,
        y: 620,
        width: 840,
        height: 180,
        styles: {
          fontSize: 22,
          fontFamily: INDIC_FONT_FALLBACK,
          color: textColor,
          textAlign: 'center',
          lineHeight: 1.7,
        },
      });
    } else {
      addElementToSlide(activeSlideIndex, {
        id: `el-txt-${Date.now()}`,
        type: 'text',
        content: 'Write your stanza, reflection, or prose excerpt here. Double-click to edit directly.',
        x: 130,
        y: 620,
        width: 820,
        height: 240,
        styles: {
          fontSize: 19,
          fontFamily: `"Lora", Georgia, ${INDIC_FONT_FALLBACK}`,
          color: textColor,
          textAlign: 'center',
          lineHeight: 1.65,
        },
      });
    }
  };

  const tabs: ReadonlyArray<{
    id: LeftAssetTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'templates', label: 'Templates', icon: LayoutGrid },
    { id: 'elements', label: 'Elements', icon: Shapes },
    { id: 'uploads', label: 'Uploads', icon: Upload },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'background', label: 'Background', icon: ImageIcon },
  ];

  const applyFontToSelection = (fontFamily: string) => {
    if (!activeSlide) return;
    const targetId = selectedElementId ?? activeSlide.elements.find((el) => el.type === 'text')?.id;
    if (!targetId) {
      onNotify('Add a text element first, then choose a font.');
      return;
    }
    const el = activeSlide.elements.find((e) => e.id === targetId);
    updateElementInSlide(activeSlideIndex, targetId, {
      styles: { ...(el?.styles ?? {}), fontFamily },
    });
  };

  const solidBgValue =
    activeSlide?.background.type === 'color' ? activeSlide.background.value : '#FBF8F6';

  return (
    <aside
      aria-label="Asset library"
      className="w-full md:w-[280px] md:h-full bg-[var(--bg-primary)] text-[var(--text-primary)] border-r border-[var(--border)] flex flex-col shrink-0 select-none overflow-hidden"
    >
      {/* 5-Icon Top Tab Strip */}
      <div
        role="tablist"
        aria-label="Asset categories"
        className="grid grid-cols-5 border-b border-[var(--border)] shrink-0 bg-[var(--bg-secondary)]/35"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              title={tab.label}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[10px] border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--accent-primary)] text-[var(--text-primary)] bg-[var(--bg-primary)] font-semibold'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="px-3.5 pt-2 pb-1 shrink-0">
        {searchOpen ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-secondary)]/50 px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') { setSearchOpen(false); setSearchQuery(''); } }}
                placeholder="Search fonts, elements, graphics, templates…"
                className="flex-1 min-w-0 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button type="button" onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer" aria-label="Close search">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <SearchResults
              query={searchQuery}
              onPickFont={applyFontToSelection}
              onAddGraphic={handleAddGraphic}
              onAddText={handleAddTextPreset}
              onApplyTemplate={(tpl) => { applyTemplateToSlide(activeSlideIndex, tpl); onNotify('Applied template: ' + tpl.name); }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/40 hover:border-[var(--accent-border)] hover:bg-[var(--accent-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" /> Search fonts, elements &amp; templates
          </button>
        )}
      </div>

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* 1. TEMPLATES TAB */}
        {activeTab === 'templates' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xs font-medium text-[var(--text-primary)]">
                Pro Creator Templates
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Optimized for Instagram, Substack, YouTube &amp; Aesthetic Moods.
              </p>
            </div>

            <div className="space-y-6">
              {(['poetry', 'dark-academia', 'pastel', 'editorial', 'romantic', 'monochrome', 'vintage'] as const).map((catKey) => {
                const catTemplates = EXPANDED_CAROUSEL_TEMPLATES.filter((t) => t.category === catKey);
                if (catTemplates.length === 0) return null;
                const catLabel =
                  catKey === 'poetry'
                    ? 'Instagram & Poetry'
                    : catKey === 'editorial'
                    ? 'Substack & Editorial'
                    : catKey === 'vintage'
                    ? 'Vintage & Journal'
                    : catKey === 'romantic'
                    ? 'Romantic & Celestial'
                    : catKey === 'dark-academia'
                    ? 'Dark Academia'
                    : catKey === 'pastel'
                    ? 'Minimalist Pastel'
                    : 'Monochrome';

                return (
                  <div key={catKey} className="space-y-2.5">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-primary)] px-0.5">
                      {catLabel}
                    </p>
                    <div className="space-y-3">
                      {catTemplates.map((tpl) => {
                        const bgVal = tpl.background.value;
                        const isDarkCard =
                          bgVal.includes('#1') ||
                          bgVal.includes('#0A') ||
                          bgVal.includes('#0D');

                        return (
                          <div
                            key={tpl.id}
                            className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/25 overflow-hidden hover:border-[var(--accent-primary)] transition-colors group"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                applyTemplateToSlide(activeSlideIndex, tpl);
                                onNotify(`Applied template: ${tpl.name}`);
                              }}
                              className="w-full text-left cursor-pointer"
                            >
                              <div
                                className="h-28 p-3 flex flex-col justify-between relative overflow-hidden"
                                style={{
                                  background: bgVal,
                                  color: isDarkCard ? '#F5EFE6' : '#1E1719',
                                }}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="text-[9px] font-mono uppercase tracking-wider opacity-80"
                                    style={{ color: tpl.accentColor }}
                                  >
                                    {tpl.category}
                                  </span>
                                  <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 px-2 py-0.5 rounded-full bg-black/65 text-white text-[9px] font-medium backdrop-blur-xs">
                                    Apply
                                  </span>
                                </div>
                                <div className="space-y-0.5">
                                  <p className="font-display text-sm font-medium leading-tight line-clamp-1">
                                    {tpl.name}
                                  </p>
                                  <p className="text-[10px] opacity-75 line-clamp-1">
                                    {tpl.description}
                                  </p>
                                </div>
                              </div>
                            </button>

                            <div className="px-3 py-2 flex items-center justify-between gap-2 bg-[var(--bg-primary)] border-t border-[var(--border)]">
                              <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                                {tpl.creatorHandle}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  applyTemplateToDeck(tpl);
                                  onNotify(`Applied “${tpl.name}” across entire slide deck.`);
                                }}
                                className="text-[10px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                Apply All
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. ELEMENTS TAB */}
        {activeTab === 'elements' && (
          <div className="space-y-4">

            {GRAPHIC_CATEGORIES.map((cat) => {
              const items = GRAPHIC_ASSETS.filter((g) => g.category === cat.id);
              return (
                <div key={cat.id} className="space-y-2">
                  <h3 className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    {cat.label}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/muselet-asset',
                            JSON.stringify({
                              type: 'graphic',
                              graphicId: item.id,
                            })
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() => handleAddGraphic(item.id)}
                        className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/30 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-grab active:cursor-grabbing"
                      >
                        <div className="w-full h-11 flex items-center justify-center p-1">
                          <GraphicElementSvg
                            graphicId={item.id}
                            color={item.defaultColor}
                          />
                        </div>
                        <span className="text-[10px] text-[var(--text-secondary)] truncate max-w-full">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 3. UPLOADS TAB */}
        {activeTab === 'uploads' && (
          <div className="space-y-4">
            <input
              ref={assetUploadInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleUploadAssetFile(e)}
            />

            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => assetUploadInputRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-lg bg-[var(--accent-brand)] hover:bg-[var(--accent-primary)] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
            </button>

            <p className="text-[11px] text-[var(--text-muted)]">
              Accepts JPG, PNG, WebP. Drag onto canvas or click to insert.
            </p>

            {uploadedAssets.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-[var(--border)] text-center space-y-1.5">
                <p className="text-xs text-[var(--text-secondary)]">
                  No uploaded images yet
                </p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  Photos uploaded here stay ready for drag-and-drop placement.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {uploadedAssets.map((asset) => (
                  <div
                    key={asset.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/muselet-asset',
                        JSON.stringify({ type: 'image', url: asset.url })
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    className="relative group rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--bg-secondary)]/30 aspect-square cursor-grab active:cursor-grabbing"
                  >
                    <button
                      type="button"
                      onClick={() => handleAddUploadedImageToCanvas(asset.url)}
                      className="w-full h-full cursor-pointer"
                      title={`Place ${asset.name}`}
                    >
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeUploadedAsset(asset.id);
                      }}
                      title="Remove from uploads"
                      aria-label={`Delete ${asset.name}`}
                      className="absolute top-1 right-1 p-1 rounded bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. TEXT TAB */}
        {activeTab === 'text' && (
          <div className="space-y-3">
            <p className="text-[11px] text-[var(--text-muted)]">
              Click to place a draggable &amp; resizable text box on the canvas.
            </p>

            <button
              type="button"
              onClick={() => handleAddTextPreset('heading')}
              className="w-full p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-left transition-colors cursor-pointer"
            >
              <span className="font-display text-lg font-bold text-[var(--text-primary)] block">
                Add a heading
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                Fraunces Display · Bold
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleAddTextPreset('subheading')}
              className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-left transition-colors cursor-pointer"
            >
              <span className="font-literary italic text-base text-[var(--text-primary)] block">
                Add a subheading
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                Cormorant Garamond · Italic
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleAddTextPreset('body')}
              className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-left transition-colors cursor-pointer"
            >
              <span className="text-xs text-[var(--text-primary)] block">
                Add a body text
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                Lora Literary · Balanced stanza spacing
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleAddTextPreset('indic')}
              className="w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-left transition-colors cursor-pointer"
            >
              <span className="text-xs text-[var(--text-primary)] block">
                Add Indic / Multilingual Verse
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                Noto Sans Devanagari / Telugu / Tamil / Malayalam
              </span>
            </button>
          </div>
        )}

        {/* 5. BACKGROUND TAB */}
        {activeTab === 'background' && activeSlide && (
          <div className="space-y-4">
            {/* Solid Color Picker */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Solid Color
                </span>
                <button
                  type="button"
                  onClick={() => setShowBgPicker((p) => !p)}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {showBgPicker ? 'Hide Picker' : 'Custom Color'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {SOLID_BG_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      updateSlideBackground(activeSlideIndex, {
                        type: 'color',
                        value: hex,
                      })
                    }
                    className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                      activeSlide.background.value === hex
                        ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-brand)]/40'
                        : 'border-black/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>

              {showBgPicker && (
                <div className="pt-2 overflow-hidden">
                  <SketchPicker
                    width="225px"
                    color={solidBgValue}
                    onChange={(color) =>
                      updateSlideBackground(activeSlideIndex, {
                        type: 'color',
                        value: color.hex,
                      })
                    }
                  />
                </div>
              )}
            </section>

            {/* Gradient Presets */}
            <section className="space-y-2 pt-3 border-t border-[var(--border)]">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                Gradient Presets
              </span>
              <div className="grid grid-cols-2 gap-2">
                {BACKGROUND_GRADIENTS.map((grad) => (
                  <button
                    key={grad.id}
                    type="button"
                    onClick={() =>
                      updateSlideBackground(activeSlideIndex, {
                        type: 'gradient',
                        value: grad.value,
                      })
                    }
                    className={`h-14 rounded-lg border p-2 flex items-end text-left transition-all cursor-pointer ${
                      activeSlide.background.value === grad.value
                        ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-brand)]/40'
                        : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                    }`}
                    style={{ background: grad.value, color: grad.previewTextColor }}
                  >
                    <span className="text-[10px] font-medium truncate">
                      {grad.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Background Image Upload */}
            <section className="space-y-2 pt-3 border-t border-[var(--border)]">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                Background Image
              </span>
              <input
                ref={bgUploadInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleUploadBgFile(e)}
              />
              <button
                type="button"
                disabled={uploadingBg}
                onClick={() => bgUploadInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-lg border border-dashed border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-secondary)]/35 text-xs text-[var(--text-primary)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>
                  {uploadingBg ? 'Applying...' : 'Upload Background Image'}
                </span>
              </button>

              {activeSlide.background.type === 'image' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-secondary)]">Backdrop Dim</span>
                    <span className="font-mono text-[var(--text-muted)]">
                      {Math.round((activeSlide.backgroundOverlayOpacity ?? 0.28) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="0.8"
                    step="0.02"
                    value={activeSlide.backgroundOverlayOpacity ?? 0.28}
                    onChange={(e) =>
                      updateSlide(activeSlideIndex, {
                        backgroundOverlayOpacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[var(--accent-primary)] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateSlideBackground(activeSlideIndex, {
                        type: 'color',
                        value: '#FBF8F6',
                      })
                    }
                    className="text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Clear Background Image
                  </button>
                </div>
              )}
            </section>

            {/* Texture Overlay Toggle */}
            <section className="pt-3 border-t border-[var(--border)]">
              <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-secondary)]/25 cursor-pointer">
                <div>
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    Paper Grain Texture
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Subtle archival grain at 10% opacity
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(activeSlide.hasPaperGrain)}
                  onChange={(e) =>
                    updateSlide(activeSlideIndex, { hasPaperGrain: e.target.checked })
                  }
                  className="rounded accent-[var(--accent-primary)] cursor-pointer"
                />
              </label>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}
