import React, { useRef } from 'react';
import { Copy, Plus, Trash2, X } from 'lucide-react';
import { CarouselSlideView } from './CarouselSlideView';
import { Button } from '@/src/components/ui/Button';
import { useModalFocusTrap } from '@/src/hooks/useModalFocusTrap';
import { useCarouselStore } from '@/src/stores/useCarouselStore';

interface CarouselGridOverviewProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CarouselGridOverview({
  isOpen,
  onClose,
}: CarouselGridOverviewProps) {
  const {
    slides,
    activeSlideIndex,
    settings,
    setActiveSlideIndex,
    addSlide,
    duplicateSlide,
    deleteSlide,
  } = useCarouselStore();
  const modalRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(isOpen, modalRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Grid overview of carousel slides"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-xs select-none"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[90vh] bg-[#140F12] border border-[#2B1F24] rounded-xl flex flex-col overflow-hidden shadow-2xl focus:outline-none"
      >
        {/* Modal Header */}
        <header className="px-6 py-4 border-b border-[#2B1F24] flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg text-[#F6EFF1]">
              Carousel Grid Overview
            </h2>
            <p className="text-xs text-[#98868C] font-mono">
              {slides.length} slides · Review editorial pacing and transitions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => addSlide(slides.length - 1)}
              className="border-[#3C2C32] text-[#C6B5BA] hover:bg-[#1C1519]"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              <span>Add Slide</span>
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close grid overview"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#98868C] hover:text-[#F6EFF1] hover:bg-[#1C1519] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 3-Column Grid View of Slides */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {slides.map((slide, idx) => {
              const isActive = idx === activeSlideIndex;
              return (
                <div
                  key={slide.id}
                  onClick={() => {
                    setActiveSlideIndex(idx);
                    onClose();
                  }}
                  className={`relative group rounded-lg p-2 transition-all cursor-pointer bg-[#1C1519] border ${
                    isActive
                      ? 'border-[#D98C9E] ring-2 ring-[#D98C9E]/40 shadow-xl'
                      : 'border-[#2B1F24] hover:border-[#3C2C32]'
                  }`}
                >
                  {/* Slide top badge strip */}
                  <div className="flex items-center justify-between pb-2 px-1 text-xs text-[#98868C] font-mono">
                    <span className="font-semibold text-[#C6B5BA]">
                      Slide 0{idx + 1}
                    </span>
                    <span className="capitalize text-[10px] bg-[#261C21] px-1.5 py-0.5 rounded-xs">
                      {slide.type}
                    </span>
                  </div>

                  {/* Rendered slide container */}
                  <div className="rounded-xs overflow-hidden flex justify-center bg-black/40 p-1">
                    <CarouselSlideView
                      slide={slide}
                      slideIndex={idx}
                      totalSlides={slides.length}
                      dimension={settings.dimension}
                      presetId={settings.presetId}
                      settings={settings}
                      showSafeZone={false}
                      scale={0.22}
                    />
                  </div>

                  {/* Quick Card Controls */}
                  <div className="pt-2.5 px-1 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSlideIndex(idx);
                        onClose();
                      }}
                      className="text-[#98868C] hover:text-white transition-colors"
                    >
                      {isActive ? 'Current Slide' : 'Jump to Slide'}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateSlide(idx);
                        }}
                        className="p-1 text-[#98868C] hover:text-[#F6EFF1] transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          title="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSlide(idx);
                          }}
                          className="p-1 text-[#98868C] hover:text-[#E3A2B1] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
