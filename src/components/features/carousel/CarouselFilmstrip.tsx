import React, { useState } from 'react';
import { Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { CarouselSlideView } from './CarouselSlideView';
import { DIMENSION_CONFIGS, getDimensionConfig } from '@/src/lib/carousel/presets';
import { useCarouselStore } from '@/src/stores/useCarouselStore';

export function CarouselFilmstrip() {
  const {
    slides,
    activeSlideIndex,
    settings,
    setActiveSlideIndex,
    addSlide,
    duplicateSlide,
    deleteSlide,
    reorderSlides,
  } = useCarouselStore();

  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const dimConfig = getDimensionConfig(settings.dimension, settings.customWidth, settings.customHeight);
  const thumbScale = Math.min(54 / dimConfig.width, 68 / dimConfig.height);

  return (
    <nav
      aria-label="Slide filmstrip"
      className="w-full bg-[#140F12] border-t border-white/10 px-3 py-2 flex items-center gap-2.5 overflow-x-auto select-none shrink-0"
    >
      {slides.map((slide, idx) => {
        const isActive = idx === activeSlideIndex;
        const isDragOver = dragOverIndex === idx && dragFromIndex !== idx;

        return (
          <div
            key={slide.id}
            draggable
            onDragStart={(e) => {
              setDragFromIndex(idx);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(idx));
            }}
            onDragOver={(e) => {
              if (!e.dataTransfer.types.includes('text/plain')) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverIndex !== idx) setDragOverIndex(idx);
            }}
            onDragLeave={() => {
              if (dragOverIndex === idx) setDragOverIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const fromRaw = e.dataTransfer.getData('text/plain');
              const fromIdx =
                dragFromIndex !== null ? dragFromIndex : Number.parseInt(fromRaw, 10);
              if (!Number.isNaN(fromIdx) && fromIdx !== idx) {
                reorderSlides(fromIdx, idx);
              }
              setDragFromIndex(null);
              setDragOverIndex(null);
            }}
            onDragEnd={() => {
              setDragFromIndex(null);
              setDragOverIndex(null);
            }}
            onClick={() => setActiveSlideIndex(idx)}
            className={`group shrink-0 flex items-center gap-1.5 p-1.5 rounded-lg border transition-all cursor-pointer ${
              isActive
                ? 'border-[#D98C9E] bg-[#D98C9E]/15 ring-1 ring-[#D98C9E]/40'
                : isDragOver
                  ? 'border-[#D98C9E] border-dashed bg-white/10'
                  : 'border-white/10 bg-[#1C1519] hover:border-white/25'
            }`}
          >
            {/* Thumbnail */}
            <div className="w-[54px] h-[68px] rounded-xs overflow-hidden bg-black/40 flex items-center justify-center pointer-events-none">
              <CarouselSlideView
                slide={slide}
                slideIndex={idx}
                totalSlides={slides.length}
                dimension={settings.dimension}
                settings={settings}
                showSafeZone={false}
                scale={thumbScale}
              />
            </div>

            {/* Compact slide number + controls */}
            <div
              className="flex flex-col items-center justify-between h-[68px] py-0.5 text-white/60"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="font-mono text-[10px] text-white/85">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span title="Drag to reorder" className="cursor-grab active:cursor-grabbing">
                <GripVertical className="w-3 h-3" />
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="Duplicate slide"
                  onClick={() => duplicateSlide(idx)}
                  className="p-0.5 hover:text-white cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                </button>
                {slides.length > 1 && (
                  <button
                    type="button"
                    title="Delete slide"
                    onClick={() => deleteSlide(idx)}
                    className="p-0.5 hover:text-[#E3A2B1] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Add Slide Button */}
      <button
        type="button"
        onClick={() => addSlide(activeSlideIndex)}
        className="shrink-0 h-[82px] px-3.5 rounded-lg border border-dashed border-white/20 hover:border-[#D98C9E] bg-white/5 hover:bg-white/10 text-white/75 hover:text-white flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Plus className="w-4 h-4 text-[#D98C9E]" />
        <span className="text-[10px] font-medium">Add Slide</span>
      </button>
    </nav>
  );
}
