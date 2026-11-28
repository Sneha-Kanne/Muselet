import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Root } from 'react-dom/client';
import { useParams } from 'react-router-dom';
import { AlignCenterHorizontal, AlignCenterVertical, Archive, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpToLine, BookmarkPlus, ChevronDown, Copy, Download, Eye, FileText, Image as ImageIcon, Layers, Loader2, Maximize2, Minimize2, Plus, QrCode, Redo2, Settings, Shield, Sliders, Trash2, Undo2, Upload, Scissors, X } from 'lucide-react';
import { CanvaLeftSidebar } from '@/src/components/features/carousel/CanvaLeftSidebar';
import { CarouselExportModal } from '@/src/components/features/carousel/CarouselExportModal';
import { CarouselFilmstrip } from '@/src/components/features/carousel/CarouselFilmstrip';
import { CarouselGridOverview } from '@/src/components/features/carousel/CarouselGridOverview';
import { CarouselSettingsModal } from '@/src/components/features/carousel/CarouselSettingsModal';
import { CarouselSlideInspector } from '@/src/components/features/carousel/CarouselSlideInspector';
import { CarouselSlideView } from '@/src/components/features/carousel/CarouselSlideView';
import { SaveTemplateModal } from '@/src/components/features/carousel/SaveTemplateModal';
import { SmartSplitModal } from '@/src/components/features/carousel/SmartSplitModal';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { ThemeToggle } from '@/src/components/ui/ThemeToggle';
import { useAuth } from '@/src/hooks/useAuth';
import { processDroppedBackgroundImage } from '@/src/lib/carousel/colorExtractor';
import {
  exportAllSlidesZip,
  exportSingleSlideImage,
  exportSlidesPdf,
} from '@/src/lib/carousel/exportUtils';
import { GRAPHIC_ASSETS } from '@/src/lib/carousel/graphics';
import { DIMENSION_CONFIGS, getDimensionConfig } from '@/src/lib/carousel/presets';
import { supabase } from '@/src/lib/supabase/client';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { GraphicShapeId } from '@/src/types/carousel';

interface CarouselStudioPageProps {
  onNotify: (message: string) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

type ZoomLevel = 'fit' | 0.5 | 0.75 | 1;

export function CarouselStudioPage({
  onNotify,
  isDark = false,
  onToggleTheme,
}: CarouselStudioPageProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const { draftId } = useParams<{ draftId?: string }>();
  const { user } = useAuth();

  const {
    slides,
    activeSlideIndex,
    selectedElementId,
    settings,
    showSafeZone,
    saveStatus,
    lastSavedAt,
    setActiveSlideIndex,
    setSelectedElementId,
    toggleSafeZone,
    undo,
    redo,
    canUndo,
    canRedo,
    saveDesignToSupabase,
    loadDesignForDraft,
    setCarouselState,
    updateSlide,
    updateSlideBackground,
    addSlide,
    duplicateSlide,
    addElementToSlide,
    updateElementInSlide,
    duplicateElementInSlide,
    removeElementFromSlide,
    bringElementToFront,
    sendElementToBack,
  } = useCarouselStore();

  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('fit');
  const [gridOpen, setGridOpen] = useState(false);
  const [splitModalOpen, setSplitModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportModalView, setExportModalView] = useState<'options' | 'qr'>('options');
  const [saveTemplateModalOpen, setSaveTemplateModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);
  const [confirmDeleteElementId, setConfirmDeleteElementId] = useState<string | null>(null);

  const [loadingInitialDraft, setLoadingInitialDraft] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [quickExportBusy, setQuickExportBusy] = useState(false);

  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const exportMountContainerRef = useRef<HTMLDivElement | null>(null);
  const exportRootRef = useRef<Root | null>(null);

  const [stageBounds, setStageBounds] = useState<{ w: number; h: number }>({
    w: 580,
    h: 540,
  });

  // Measure center stage bounds for Fit zoom calculation
  useEffect(() => {
    const el = stageViewportRef.current;
    if (!el) return;
    const measure = () => {
      setStageBounds({
        w: Math.max(240, el.clientWidth - 96),
        h: Math.max(240, el.clientHeight - 64),
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close export menu on outside click
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node | null)
      ) {
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [exportMenuOpen]);

  // Load draft when draftId is supplied
  useEffect(() => {
    const client = supabase;
    if (!draftId || !user || !client) return;

    let isMounted = true;
    const fetchDraft = async () => {
      setLoadingInitialDraft(true);
      try {
        const loaded = await loadDesignForDraft(draftId, user.id);
        if (loaded && isMounted) {
          onNotify('Loaded saved carousel spread.');
          return;
        }

        const { data: draftData, error } = await client
          .from('drafts')
          .select('*')
          .eq('id', draftId)
          .eq('user_id', user.id)
          .single();

        if (error || !draftData || !isMounted) return;

        const splitRes = await fetch('/api/split-slides', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: draftData.content,
            title: draftData.title || 'Untitled',
            contentType: draftData.content_type,
            authorName: user.user_metadata?.display_name || 'Writer',
          }),
        });

        const rawText = await splitRes.text();
        type SplitSlidesResponse = {
          error?: string;
          message?: string;
          slides?: Array<{
            type: 'cover' | 'content' | 'closing' | 'signature';
            text: string;
            title?: string;
            layout: 'centered' | 'left' | 'justified' | 'poetry-stanza';
          }>;
        };
        let payload: SplitSlidesResponse | null = null;
        try {
          payload = rawText ? (JSON.parse(rawText) as SplitSlidesResponse) : null;
        } catch (parseErr) {
          console.error('[CarouselStudioPage] Non-JSON /api/split-slides:', parseErr);
        }

        if (!splitRes.ok || !payload?.slides || !Array.isArray(payload.slides)) {
          if (isMounted) {
            onNotify(
              payload?.message || payload?.error || 'Could not auto-split draft.'
            );
          }
          return;
        }

        if (!isMounted) return;
        setCarouselState({
          slides: payload.slides.map((s, idx) => ({
            id: `slide-${idx}-${Date.now()}`,
            type: s.type,
            title: s.title,
            text: s.text,
            layout: s.layout,
            background: { type: 'color', value: '#FBF8F6' },
            elements: [],
          })),
          settings: {
            draftTitle: draftData.title,
            draftId: draftData.id,
          },
        });
        onNotify(
          `Created ${payload.slides.length} slides from “${draftData.title || 'Untitled'}”.`
        );
      } catch (err) {
        console.error('[CarouselStudioPage] Error loading draft:', err);
        if (isMounted) onNotify('Could not load draft for carousel studio.');
      } finally {
        if (isMounted) setLoadingInitialDraft(false);
      }
    };

    void fetchDraft();
    return () => {
      isMounted = false;
    };
  }, [draftId, user, onNotify, loadDesignForDraft, setCarouselState]);

  // Autosave to Supabase every 10 seconds
  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      void saveDesignToSupabase(user.id);
    }, 10_000);
    return () => window.clearInterval(interval);
  }, [user, saveDesignToSupabase]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const isTyping =
        targetEl instanceof HTMLInputElement ||
        targetEl instanceof HTMLTextAreaElement ||
        targetEl instanceof HTMLSelectElement ||
        Boolean(targetEl?.isContentEditable);

      if (e.key === 'Escape') {
        if (confirmDeleteElementId) {
          setConfirmDeleteElementId(null);
          return;
        }
        if (exportMenuOpen) {
          setExportMenuOpen(false);
          return;
        }
        setEditingElementId(null);
        setSelectedElementId(null);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (user) {
          void saveDesignToSupabase(user.id).then((ok) =>
            onNotify(ok ? 'Carousel spread saved.' : 'Could not save spread.')
          );
        } else {
          onNotify('Spread saved in session.');
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setExportMenuOpen((prev) => !prev);
        return;
      }

      if (isTyping) return;

      const currentSlide = slides[activeSlideIndex];
      const activeEl = selectedElementId
        ? (currentSlide?.elements ?? []).find((el) => el.id === selectedElementId) ?? null
        : null;

      if (activeEl && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const step = e.shiftKey ? 20 : 2;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateElementInSlide(activeSlideIndex, activeEl.id, {
          x: Math.round(activeEl.x + dx),
          y: Math.round(activeEl.y + dy),
        });
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveSlideIndex(Math.min(slides.length - 1, activeSlideIndex + 1));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (activeEl) {
          duplicateElementInSlide(activeSlideIndex, activeEl.id);
          onNotify('Element duplicated.');
        } else if (slides[activeSlideIndex]) {
          duplicateSlide(activeSlideIndex);
          onNotify('Slide duplicated.');
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (canRedo()) redo();
        } else {
          if (canUndo()) undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (canRedo()) redo();
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedElementId
      ) {
        e.preventDefault();
        setConfirmDeleteElementId(selectedElementId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeSlideIndex,
    slides,
    selectedElementId,
    exportMenuOpen,
    confirmDeleteElementId,
    user,
    undo,
    redo,
    canUndo,
    canRedo,
    duplicateSlide,
    duplicateElementInSlide,
    updateElementInSlide,
    saveDesignToSupabase,
    setActiveSlideIndex,
    setSelectedElementId,
    onNotify,
  ]);

  // Clean up offscreen export React root on unmount
  useEffect(() => {
    return () => {
      exportRootRef.current?.unmount();
      exportRootRef.current = null;
    };
  }, []);

  // Offscreen full-resolution render callback for html-to-image
  const renderFullResNode = useCallback(
    async (index: number, includeSafeZone = false): Promise<HTMLElement | null> => {
      const container = exportMountContainerRef.current;
      if (!container) return null;

      const targetSlide = slides[index];
      if (!targetSlide) return null;

      if (exportRootRef.current) {
        exportRootRef.current.unmount();
        exportRootRef.current = null;
      }

      container.innerHTML = '';
      const mountWrapper = document.createElement('div');
      mountWrapper.id = 'full-res-export-target';
      container.appendChild(mountWrapper);

      const { createRoot } = await import('react-dom/client');
      const root = createRoot(mountWrapper);
      exportRootRef.current = root;

      root.render(
        <CarouselSlideView
          slide={targetSlide}
          slideIndex={index}
          totalSlides={slides.length}
          dimension={settings.dimension}
          settings={settings}
          showSafeZone={includeSafeZone}
          scale={1.0}
          isExport={true}
        />
      );

      if (typeof document !== 'undefined' && 'fonts' in document) {
        try {
          await document.fonts.ready;
        } catch {
          // Ignore font readiness errors
        }
      }

      return new Promise((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const artboard = mountWrapper.querySelector(
              `[data-slide-index="${index}"]`
            ) as HTMLElement | null;
            resolve(
              artboard || (mountWrapper.firstElementChild as HTMLElement | null)
            );
          });
        });
      });
    },
    [slides, settings]
  );

  const activeSlide = slides[activeSlideIndex];
  const dimConfig = getDimensionConfig(settings.dimension, settings.customWidth, settings.customHeight);

  const fitScale = Math.max(
    0.2,
    Math.min(0.65, stageBounds.w / dimConfig.width, stageBounds.h / dimConfig.height)
  );
  const canvasScale = zoomLevel === 'fit' ? fitScale : zoomLevel;

  const exportOpts = {
    quality: settings.exportQuality ?? 2,
    format: settings.exportFormat ?? 'png',
    includeSafeZone: Boolean(settings.exportIncludeSafeZone),
  };

  const handleQuickExportCurrent = async () => {
    setExportMenuOpen(false);
    setQuickExportBusy(true);
    try {
      const node = await renderFullResNode(
        activeSlideIndex,
        exportOpts.includeSafeZone
      );
      if (!node) throw new Error('Could not render active slide.');
      await exportSingleSlideImage(
        node,
        activeSlideIndex,
        settings.dimension,
        settings.draftTitle || 'slide',
        exportOpts
      );
      onNotify(`Downloaded Slide ${String(activeSlideIndex + 1).padStart(2, '0')}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setQuickExportBusy(false);
    }
  };

  const handleQuickExportZip = async () => {
    setExportMenuOpen(false);
    setQuickExportBusy(true);
    try {
      await exportAllSlidesZip(
        (idx) => renderFullResNode(idx, exportOpts.includeSafeZone),
        slides.length,
        settings.dimension,
        settings.draftTitle || 'carousel',
        undefined,
        exportOpts
      );
      onNotify(`Downloaded ZIP bundle (${slides.length} slides).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setQuickExportBusy(false);
    }
  };

  const handleQuickExportPdf = async () => {
    setExportMenuOpen(false);
    setQuickExportBusy(true);
    try {
      await exportSlidesPdf(
        (idx) => renderFullResNode(idx, exportOpts.includeSafeZone),
        slides.length,
        settings.dimension,
        settings.draftTitle || 'carousel',
        undefined,
        exportOpts
      );
      onNotify(`Downloaded PDF (${slides.length} pages).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setQuickExportBusy(false);
    }
  };

  // Drag & Drop from Left Sidebar OR Desktop image files
  const handleStageDragOver = (e: React.DragEvent) => {
    if (
      e.dataTransfer.types.includes('application/muselet-asset') ||
      e.dataTransfer.types.includes('Files')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (e.dataTransfer.types.includes('Files') && !isDraggingImage) {
        setIsDraggingImage(true);
      }
    }
  };

  const handleStageDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDraggingImage(false);
    }
  };

  const handleStageDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingImage(false);
    if (!activeSlide) return;

    // 1. Check for Canva asset dragged from Left Sidebar (Uploads or Elements)
    const assetJson = e.dataTransfer.getData('application/muselet-asset');
    if (assetJson) {
      try {
        const parsed = JSON.parse(assetJson) as
          | { type: 'image'; url: string }
          | { type: 'graphic'; graphicId: GraphicShapeId };

        const rect = canvasBoxRef.current?.getBoundingClientRect();
        const dropX = rect
          ? Math.max(0, Math.min(dimConfig.width - 140, (e.clientX - rect.left) / canvasScale - 150))
          : 290;
        const dropY = rect
          ? Math.max(0, Math.min(dimConfig.height - 140, (e.clientY - rect.top) / canvasScale - 150))
          : 420;

        if (parsed.type === 'image') {
          addElementToSlide(activeSlideIndex, {
            id: `el-img-${Date.now()}`,
            type: 'image',
            content: parsed.url,
            x: Math.round(dropX),
            y: Math.round(dropY),
            width: 420,
            height: 420,
            styles: { opacity: 1, borderRadius: 12 },
          });
          onNotify('Dropped image onto canvas.');
        } else if (parsed.type === 'graphic') {
          const def = GRAPHIC_ASSETS.find((g) => g.id === parsed.graphicId);
          if (def) {
            addElementToSlide(activeSlideIndex, {
              id: `el-gfx-${Date.now()}`,
              type: 'graphic',
              graphicId: def.id,
              content:
                def.id === 'music-spotify-code' ? 'MUSELET · SOUNDTRACK' : undefined,
              x: Math.round(dropX),
              y: Math.round(dropY),
              width: def.defaultWidth,
              height: def.defaultHeight,
              styles: {
                color: def.defaultColor,
                opacity: def.defaultOpacity ?? 1,
              },
            });
            onNotify(`Placed ${def.label}.`);
          }
        }
      } catch {
        // ignore invalid payload
      }
      return;
    }

    // 2. Desktop image file drop -> set slide background
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setProcessingImage(true);
    try {
      const extracted = await processDroppedBackgroundImage(file);
      updateSlideBackground(activeSlideIndex, {
        type: 'image',
        value: extracted.dataUrl,
      });
      updateSlide(activeSlideIndex, {
        backgroundOverlayOpacity: extracted.recommendedOverlayOpacity,
      });
      onNotify('Background image applied to slide.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setProcessingImage(false);
    }
  };

  return (
    <div className={`${fullscreen ? 'fixed inset-0 z-[100] mx-0 my-0 h-screen min-h-0 w-screen' : '-mx-5 -my-8 md:-mx-10 md:-my-10 h-[calc(100vh-4rem)] min-h-[600px]'} flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] overflow-hidden`}>
      {/* 1. CLEAN GLOBAL TOP BAR */}
      <header className="h-14 bg-[var(--bg-primary)] border-b border-[var(--border)] px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0 z-30 select-none">
        {/* Left: Title + Smart Split + Undo/Redo */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <h1 className="font-display text-sm sm:text-base font-medium text-[var(--text-primary)] truncate">
            Carousel Design Studio
          </h1>

          <button
            type="button"
            onClick={() => setSplitModalOpen(true)}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--bg-secondary)]/45 hover:bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Scissors className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Smart Split</span>
          </button>

          <div className="hidden sm:flex items-center gap-0.5 border-l border-[var(--border)] pl-2">
            <button
              type="button"
              disabled={!canUndo()}
              onClick={undo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo()}
              onClick={redo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Slide navigation (← 01 / 04 →) */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-secondary)]/50">
          <button
            type="button"
            disabled={activeSlideIndex <= 0}
            onClick={() => setActiveSlideIndex(Math.max(0, activeSlideIndex - 1))}
            aria-label="Previous slide"
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs px-1.5 text-[var(--text-primary)] whitespace-nowrap">
            {slides.length > 0
              ? `${String(activeSlideIndex + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`
              : '00 / 00'}
          </span>
          <button
            type="button"
            disabled={activeSlideIndex >= slides.length - 1}
            onClick={() =>
              setActiveSlideIndex(Math.min(slides.length - 1, activeSlideIndex + 1))
            }
            aria-label="Next slide"
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Preview, Export Dropdown, Theme Toggle, Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {saveStatus === 'saved' && lastSavedAt && (
            <span className="hidden xl:inline text-[11px] font-mono text-[var(--text-muted)] mr-1">
              Saved {lastSavedAt}
            </span>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setGridOpen(true)}
            className="whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={slides.length === 0}
            onClick={() => setSaveTemplateModalOpen(true)}
            className="whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span className="hidden md:inline">Save as Template</span>
            <span className="md:hidden">Template</span>
          </Button>

          <div className="relative" ref={exportMenuRef}>
            <Button
              variant="primary"
              size="sm"
              disabled={quickExportBusy || slides.length === 0}
              onClick={() => setExportMenuOpen((prev) => !prev)}
              className="whitespace-nowrap shrink-0"
            >
              {quickExportBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{quickExportBusy ? 'Exporting...' : 'Export'}</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </Button>

            {exportMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] shadow-2xl py-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleQuickExportCurrent()}
                  className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] flex items-center gap-2.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>
                    Download Current Slide ({exportOpts.format.toUpperCase()})
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleQuickExportZip()}
                  className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] flex items-center gap-2.5 cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Download All (ZIP)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleQuickExportPdf()}
                  className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] flex items-center gap-2.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Download High-Res PDF</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setExportModalView('qr');
                    setExportModalOpen(true);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] flex items-center gap-2.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>QR Code for Mobile</span>
                </button>
                <div className="my-1 border-t border-[var(--border)]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setExportModalView('options');
                    setExportModalOpen(true);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2.5 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Export Options &amp; Quality...</span>
                </button>
              </div>
            )}
          </div>

          {onToggleTheme && (
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          )}
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen editing'}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen editing'}
            aria-pressed={fullscreen}
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--bg-secondary)]/50 hover:bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSettingsModalOpen(true)}
            title="Global & Export Settings"
            aria-label="Global and export settings"
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--bg-secondary)]/50 hover:bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. CANVA-STYLE 3-PANE WORKSPACE: 280px Left Asset Library · Center #140F12 Canvas · 280px Right Inspector */}
      <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR (280px desktop) */}
        <div className="hidden lg:flex h-full shrink-0">
          <CanvaLeftSidebar onNotify={onNotify} />
        </div>

        {/* CENTER AREA — #140F12 Canvas + Bottom Slide Filmstrip */}
        <main
          aria-label="Carousel visual canvas editor"
          onDragOver={handleStageDragOver}
          onDragLeave={handleStageDragLeave}
          onDrop={(e) => void handleStageDrop(e)}
          className="flex-1 min-w-0 min-h-0 bg-[#140F12] text-[#F6EFF1] relative flex flex-col overflow-hidden"
        >
          {/* Canvas Top Utility Strip */}
          <div className="px-4 py-2 border-b border-white/10 bg-[#140F12]/90 flex items-center justify-between gap-2 shrink-0 z-20">
            <div className="flex items-center gap-2.5 text-[11px] font-mono text-white/75">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D98C9E]/15 border border-[#D98C9E]/35 text-[#F6EFF1] text-[10px] font-medium tracking-wide whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D98C9E]" />
                {dimConfig.width}×{dimConfig.height} · {dimConfig.label}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleSafeZone}
                className={`px-2 py-1 rounded-md border text-[11px] font-mono flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  showSafeZone
                    ? 'border-[#D98C9E]/70 bg-[#D98C9E]/20 text-[#F6EFF1]'
                    : 'border-white/12 bg-white/5 text-white/60 hover:text-white'
                }`}
              >
                <Shield className="w-3 h-3" />
                <span>Safe Zone</span>
              </button>

              <div className="inline-flex items-center rounded-md border border-white/12 bg-white/5 p-0.5 text-[11px] font-mono">
                {(
                  [
                    { label: 'Fit', value: 'fit' },
                    { label: '50%', value: 0.5 },
                    { label: '75%', value: 0.75 },
                    { label: '100%', value: 1 },
                  ] as const
                ).map((z) => (
                  <button
                    key={z.label}
                    type="button"
                    onClick={() => setZoomLevel(z.value)}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                      zoomLevel === z.value
                        ? 'bg-[#D98C9E] text-[#1A0B10] font-semibold'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Drag-and-drop desktop photo backdrop hint */}
          {(isDraggingImage || processingImage) && (
            <div className="absolute inset-4 z-40 rounded-xl border-2 border-dashed border-[#D98C9E] bg-[#140F12]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-center p-6 pointer-events-none">
              <Upload className="w-8 h-8 text-[#D98C9E]" />
              <p className="font-display text-xl text-[#F6EFF1]">
                {processingImage
                  ? 'Applying background image...'
                  : 'Drop image to set slide background'}
              </p>
            </div>
          )}

          {/* Canva-style Floating Context Quick-Toolbar when an element is selected */}
          {(() => {
            const activeSlide = slides[activeSlideIndex];
            const selectedEl =
              selectedElementId && activeSlide
                ? (activeSlide.elements ?? []).find((el) => el.id === selectedElementId) ?? null
                : null;
            if (!selectedEl) return null;
            return (
              <div
                aria-label="Selected element quick actions"
                className="absolute top-12 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1 rounded-full border border-white/15 bg-[#140F12]/92 backdrop-blur-md shadow-xl text-[11px] font-mono text-white/85"
              >
                <span className="hidden sm:inline px-2 text-white/55 tabular-nums">
                  {Math.round(selectedEl.x)},{Math.round(selectedEl.y)} · {Math.round(selectedEl.width)}×{Math.round(selectedEl.height)}
                </span>
                <span className="hidden sm:inline h-3.5 w-px bg-white/15" />
                <button
                  type="button"
                  onClick={() =>
                    updateElementInSlide(activeSlideIndex, selectedEl.id, {
                      x: Math.round((dimConfig.width - selectedEl.width) / 2),
                    })
                  }
                  title="Center horizontally"
                  aria-label="Center horizontally"
                  className="p-1.5 rounded-full hover:bg-white/10 hover:text-[#D98C9E] transition-colors cursor-pointer"
                >
                  <AlignCenterVertical className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElementInSlide(activeSlideIndex, selectedEl.id, {
                      y: Math.round((dimConfig.height - selectedEl.height) / 2),
                    })
                  }
                  title="Center vertically"
                  aria-label="Center vertically"
                  className="p-1.5 rounded-full hover:bg-white/10 hover:text-[#D98C9E] transition-colors cursor-pointer"
                >
                  <AlignCenterHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => bringElementToFront(activeSlideIndex, selectedEl.id)}
                  title="Bring to front"
                  aria-label="Bring to front"
                  className="p-1.5 rounded-full hover:bg-white/10 hover:text-[#D98C9E] transition-colors cursor-pointer"
                >
                  <ArrowUpToLine className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => sendElementToBack(activeSlideIndex, selectedEl.id)}
                  title="Send to back"
                  aria-label="Send to back"
                  className="p-1.5 rounded-full hover:bg-white/10 hover:text-[#D98C9E] transition-colors cursor-pointer"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                </button>
                <span className="h-3.5 w-px bg-white/15" />
                <button
                  type="button"
                  onClick={() => {
                    duplicateElementInSlide(activeSlideIndex, selectedEl.id);
                    onNotify('Element duplicated.');
                  }}
                  title="Duplicate element (Ctrl+D)"
                  aria-label="Duplicate element"
                  className="p-1.5 rounded-full hover:bg-white/10 hover:text-[#D98C9E] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteElementId(selectedEl.id)}
                  title="Delete element (Del)"
                  aria-label="Delete element"
                  className="p-1.5 rounded-full hover:bg-[#D98C9E]/15 text-white/75 hover:text-[#D98C9E] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })()}

          {/* Left/Right Slide Stage Arrows */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                disabled={activeSlideIndex === 0}
                onClick={() => setActiveSlideIndex(Math.max(0, activeSlideIndex - 1))}
                aria-label="Previous slide"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#140F12]/85 text-white/80 hover:text-white border border-white/15 hover:border-[#D98C9E] flex items-center justify-center shadow-lg disabled:opacity-20 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={activeSlideIndex === slides.length - 1}
                onClick={() =>
                  setActiveSlideIndex(Math.min(slides.length - 1, activeSlideIndex + 1))
                }
                aria-label="Next slide"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#140F12]/85 text-white/80 hover:text-white border border-white/15 hover:border-[#D98C9E] flex items-center justify-center shadow-lg disabled:opacity-20 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Center Scrollable Artboard Stage */}
          <div
            ref={stageViewportRef}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedElementId(null);
                setEditingElementId(null);
              }
            }}
            className="flex-1 overflow-auto flex items-center justify-center p-6 sm:p-10"
          >
            {loadingInitialDraft ? (
              <div className="w-72 p-6 rounded-xl bg-[#261C21] border border-[#3C2C32] space-y-3">
                <LiterarySkeleton lines={6} />
              </div>
            ) : slides.length === 0 ? (
              <div className="max-w-sm text-center space-y-4 p-8 rounded-xl border border-white/10 bg-[#140F12]">
                <p className="font-display text-lg text-[#F6EFF1]">
                  No slides yet. Add your first slide to begin.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => addSlide(0, { type: 'cover', title: 'New Spread' })}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Slide</span>
                </Button>
              </div>
            ) : activeSlide ? (
              <div
                ref={canvasBoxRef}
                className="shadow-[0_24px_80px_rgba(0,0,0,0.7)] rounded-xs"
              >
                <CarouselSlideView
                  slide={activeSlide}
                  slideIndex={activeSlideIndex}
                  totalSlides={slides.length}
                  dimension={settings.dimension}
                  settings={settings}
                  showSafeZone={showSafeZone}
                  scale={canvasScale}
                  interactive={true}
                  selectedElementId={selectedElementId}
                  editingElementId={editingElementId}
                  onSelectElement={setSelectedElementId}
                  onStartEdit={setEditingElementId}
                  onStopEdit={() => setEditingElementId(null)}
                  onUpdateElement={(elId, updates) =>
                    updateElementInSlide(activeSlideIndex, elId, updates)
                  }
                />
              </div>
            ) : null}
          </div>

          {/* Mobile Drawer Triggers (<1024px) */}
          <div className="lg:hidden fixed bottom-24 left-4 right-4 z-30 flex items-center justify-between pointer-events-none">
            <button
              type="button"
              onClick={() => setMobileLeftOpen(true)}
              className="pointer-events-auto px-3.5 py-2 rounded-full bg-[#140F12]/95 border border-white/15 text-white shadow-xl flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#D98C9E]" />
              <span>Assets</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileRightOpen(true)}
              className="pointer-events-auto px-3.5 py-2 rounded-full bg-[#D98C9E] text-[#1A0B10] shadow-xl flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          </div>

          {/* Keyboard shortcut hint strip */}
          <div className="hidden lg:flex items-center justify-center gap-4 px-4 py-1.5 bg-[#140F12]/80 border-t border-white/[0.06] shrink-0">
            <span className="font-mono text-[10px] text-white/30 tracking-tight whitespace-nowrap">
              <span className="text-white/50">↑↓←→</span> nudge &nbsp;·&nbsp; <span className="text-white/50">Shift+↑↓←→</span> ×10 &nbsp;·&nbsp; <span className="text-white/50">Ctrl+D</span> duplicate &nbsp;·&nbsp; <span className="text-white/50">Del</span> delete &nbsp;·&nbsp; <span className="text-white/50">Esc</span> deselect
            </span>
          </div>

          {/* Bottom Slide Filmstrip */}
          <CarouselFilmstrip />
        </main>

        {/* RIGHT SIDEBAR (280px desktop) */}
        <div className="hidden lg:flex h-full shrink-0">
          <CarouselSlideInspector
            onNotify={onNotify}
            onRequestDeleteElement={(elId) => setConfirmDeleteElementId(elId)}
          />
        </div>
      </div>

      {/* Mobile Assets Drawer (<1024px) */}
      {mobileLeftOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Asset library drawer"
          onClick={() => setMobileLeftOpen(false)}
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[290px] max-w-[85vw] h-full bg-[var(--bg-primary)] border-r border-[var(--border)] flex flex-col shadow-2xl"
          >
            <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between">
              <span className="font-display text-sm">Asset Library</span>
              <button
                type="button"
                onClick={() => setMobileLeftOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <CanvaLeftSidebar onNotify={onNotify} />
            </div>
          </div>
        </div>
      )}

      {/* Mobile Inspector Drawer (<1024px) */}
      {mobileRightOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Element inspector drawer"
          onClick={() => setMobileRightOpen(false)}
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[76vh] rounded-t-2xl bg-[var(--bg-primary)] border-t border-[var(--border)] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between">
              <span className="font-display text-sm">Properties</span>
              <button
                type="button"
                onClick={() => setMobileRightOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <CarouselSlideInspector
                onNotify={onNotify}
                onRequestDeleteElement={(elId) => setConfirmDeleteElementId(elId)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Element Modal */}
      {confirmDeleteElementId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm remove element"
          onClick={() => setConfirmDeleteElementId(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--bg-primary)] p-5 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-base text-[var(--text-primary)]">
              Remove element from slide?
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              You can undo this anytime with Ctrl+Z / Cmd+Z.
            </p>
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDeleteElementId(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  removeElementFromSlide(activeSlideIndex, confirmDeleteElementId);
                  setConfirmDeleteElementId(null);
                  onNotify('Element removed.');
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CarouselGridOverview
        isOpen={gridOpen}
        onClose={() => setGridOpen(false)}
      />

      <SmartSplitModal
        isOpen={splitModalOpen}
        onClose={() => setSplitModalOpen(false)}
        onNotify={onNotify}
        initialTitle={settings.draftTitle}
      />

      <CarouselSettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        onOpenExport={() => {
          setExportModalView('options');
          setExportModalOpen(true);
        }}
      />

      <CarouselExportModal
        isOpen={exportModalOpen}
        initialView={exportModalView}
        onClose={() => setExportModalOpen(false)}
        onNotify={onNotify}
        renderFullResNode={renderFullResNode}
      />

      <SaveTemplateModal
        isOpen={saveTemplateModalOpen}
        onClose={() => setSaveTemplateModalOpen(false)}
        onNotify={onNotify}
        renderFullResNode={renderFullResNode}
      />

      {/* Hidden offscreen mount for full-resolution export rendering */}
      <div
        ref={exportMountContainerRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: -99999,
          left: -99999,
          width: '1080px',
          height: '1920px',
          overflow: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      />
    </div>
  );
}
