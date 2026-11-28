import React, { useEffect, useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import { GraphicElementSvg } from '@/src/components/features/carousel/GraphicElementSvg';
import { getDimensionConfig, INDIC_FONT_FALLBACK } from '@/src/lib/carousel/presets';
import { normalizeSlideForCanva } from '@/src/lib/carousel/templates';
import type {
  CarouselCanvasElement,
  CarouselDimension,
  CarouselSettings,
  CarouselSlideData,
  CarouselStylePresetId,
  ElementStyles,
} from '@/src/types/carousel';

interface CarouselSlideViewProps {
  slide: CarouselSlideData;
  slideIndex: number;
  totalSlides: number;
  dimension: CarouselDimension;
  presetId?: CarouselStylePresetId;
  settings?: CarouselSettings;
  showSafeZone?: boolean;
  scale?: number;
  isExport?: boolean;
  interactive?: boolean;
  selectedElementId?: string | null;
  editingElementId?: string | null;
  onSelectElement?: (elementId: string | null) => void;
  onStartEdit?: (elementId: string) => void;
  onStopEdit?: () => void;
  onUpdateElement?: (
    elementId: string,
    updates: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      content?: string;
      styles?: Partial<ElementStyles>;
    }
  ) => void;
}

const RESIZE_HANDLE_BOX: React.CSSProperties = {
  width: '22px',
  height: '22px',
  borderRadius: '9999px',
  backgroundColor: '#FFFFFF',
  border: '3px solid #D98C9E',
  boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
};

export const CarouselSlideView = React.forwardRef<HTMLDivElement, CarouselSlideViewProps>(
  (
    {
      slide: rawSlide,
      slideIndex,
      totalSlides,
      dimension,
      settings,
      showSafeZone = false,
      scale = 0.35,
      isExport = false,
      interactive = false,
      selectedElementId = null,
      editingElementId = null,
      onSelectElement,
      onStartEdit,
      onStopEdit,
      onUpdateElement,
    },
    ref
  ) => {
    const slide = normalizeSlideForCanva(rawSlide);
    const dimConfig = getDimensionConfig(dimension, settings?.customWidth, settings?.customHeight);
    const width = dimConfig.width;
    const height = dimConfig.height;

    const editableRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({
      x: false,
      y: false,
    });

    useEffect(() => {
      if (!interactive || !editingElementId) return;
      const node = editableRefs.current[editingElementId];
      if (!node) return;
      node.focus();
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }, [interactive, editingElementId]);

    const bgStyle: React.CSSProperties =
      slide.background.type === 'image'
        ? { backgroundColor: '#181415' }
        : { background: slide.background.value };

    const overlayOpacity = slide.backgroundOverlayOpacity ?? 0.28;

    const renderElementInner = (el: CarouselCanvasElement, isEditing: boolean) => {
      const styles = el.styles ?? {};
      const opacity = styles.opacity ?? 1;
      const borderRadius = styles.borderRadius ?? 0;

      if (el.type === 'text') {
        const fontPx = Math.round((styles.fontSize ?? 20) * 2.25);
        return (
          <div
            ref={(node) => {
              editableRefs.current[el.id] = node;
            }}
            contentEditable={interactive && isEditing}
            suppressContentEditableWarning
            onBlur={(e) => {
              if (!interactive || !isEditing) return;
              onUpdateElement?.(el.id, { content: e.currentTarget.innerText });
              onStopEdit?.();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).blur();
              }
            }}
            className={`w-full h-full whitespace-pre-wrap break-words focus:outline-none px-3 py-2 flex items-center ${
              isEditing ? 'select-text cursor-text' : 'select-none'
            }`}
            style={{
              fontFamily:
                styles.fontFamily ||
                `"Cormorant Garamond", Georgia, ${INDIC_FONT_FALLBACK}`,
              fontSize: `${fontPx}px`,
              color: styles.color || '#1E1719',
              backgroundColor: styles.backgroundColor,
              textAlign: styles.textAlign || 'center',
              justifyContent:
                styles.textAlign === 'left'
                  ? 'flex-start'
                  : styles.textAlign === 'right'
                    ? 'flex-end'
                    : 'center',
              lineHeight: styles.lineHeight ?? 1.45,
              letterSpacing:
                styles.letterSpacing !== undefined
                  ? `${styles.letterSpacing}em`
                  : undefined,
              fontWeight: styles.fontWeight === 'bold' ? 700 : 400,
              fontStyle: styles.fontStyle === 'italic' ? 'italic' : 'normal',
              textDecoration:
                styles.textDecoration === 'underline' ? 'underline' : 'none',
              opacity,
              borderRadius: `${borderRadius}px`,
            }}
          >
            <span className="w-full">{el.content ?? ''}</span>
          </div>
        );
      }

      if (el.type === 'image') {
        return (
          <div
            className="w-full h-full overflow-hidden"
            style={{
              opacity,
              borderRadius: `${borderRadius}px`,
            }}
          >
            {el.content ? (
              <img
                src={el.content}
                alt="Slide graphic"
                draggable={false}
                crossOrigin={/^https?:\/\//i.test(el.content) ? 'anonymous' : undefined}
                className="w-full h-full object-cover pointer-events-none"
              />
            ) : (
              <div className="w-full h-full bg-black/15 flex items-center justify-center text-xl text-white/60">
                Image
              </div>
            )}
          </div>
        );
      }

      if (el.type === 'graphic' && el.graphicId) {
        return (
          <div
            className="w-full h-full overflow-hidden pointer-events-none"
            style={{
              opacity,
              borderRadius: `${borderRadius}px`,
            }}
          >
            <GraphicElementSvg
              graphicId={el.graphicId}
              color={styles.color || '#B07D85'}
              label={el.content}
            />
          </div>
        );
      }

      return null;
    };

    const sortedElements = [...(slide.elements ?? [])].sort(
      (a, b) => (a.styles?.zIndex ?? 1) - (b.styles?.zIndex ?? 1)
    );

    return (
      <div
        className="relative overflow-hidden select-none shrink-0"
        style={{
          width: width * scale,
          height: height * scale,
        }}
      >
        <div
          ref={ref}
          data-slide-index={slideIndex}
          onMouseDown={(e) => {
            if (!interactive) return;
            if (e.target === e.currentTarget) {
              onSelectElement?.(null);
              onStopEdit?.();
            }
          }}
          className="absolute top-0 left-0 overflow-hidden"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            ...bgStyle,
          }}
        >
          {/* Background Image Layer if type === 'image' */}
          {slide.background.type === 'image' && slide.background.value && (
            <>
              <img
                src={slide.background.value}
                alt=""
                aria-hidden="true"
                crossOrigin={
                  /^https?:\/\//i.test(slide.background.value) ? 'anonymous' : undefined
                }
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundColor: `rgba(18, 15, 16, ${overlayOpacity})` }}
              />
            </>
          )}

          {/* Subtle Paper Grain Texture Toggle (10% opacity) */}
          {slide.hasPaperGrain && (
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none opacity-10"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(30,23,25,0.6) 1px, transparent 0)',
                backgroundSize: '18px 18px',
              }}
            />
          )}

          {/* Optional Running Watermark Footer */}
          {settings?.showWatermarkFooter && (
            <div className="absolute bottom-6 left-12 right-12 flex items-center justify-between text-lg font-mono opacity-45 pointer-events-none z-10">
              <span>{settings.authorHandle || '@muselet'}</span>
              <span>
                {String(slideIndex + 1).padStart(2, '0')} /{' '}
                {String(totalSlides).padStart(2, '0')}
              </span>
            </div>
          )}

          {/* Safe Zone Guide Overlay */}
          {showSafeZone && (
            <div
              data-export-ignore="true"
              className="safe-zone-overlay no-export absolute pointer-events-none z-40"
              style={{
                top: '10%',
                left: '10%',
                right: '10%',
                bottom: '10%',
                border: '2px dashed rgba(217, 140, 158, 0.55)',
                borderRadius: '8px',
              }}
            >
              <span className="absolute top-2 left-3 text-[16px] tracking-wider font-mono text-[#D98C9E] uppercase">
                Safe Zone
              </span>
            </div>
          )}

          {/* Canva-style Center Snap Alignment Hairlines */}
          {interactive && !isExport && snapGuides.x && (
            <div
              data-export-ignore="true"
              aria-hidden="true"
              className="no-export absolute top-0 bottom-0 pointer-events-none z-50"
              style={{
                left: `${width / 2}px`,
                width: '2px',
                backgroundColor: '#D98C9E',
                boxShadow: '0 0 8px rgba(217, 140, 158, 0.45)',
              }}
            />
          )}
          {interactive && !isExport && snapGuides.y && (
            <div
              data-export-ignore="true"
              aria-hidden="true"
              className="no-export absolute left-0 right-0 pointer-events-none z-50"
              style={{
                top: `${height / 2}px`,
                height: '2px',
                backgroundColor: '#D98C9E',
                boxShadow: '0 0 8px rgba(217, 140, 158, 0.45)',
              }}
            />
          )}

          {/* Elements Layer: Interactive react-rnd on main stage, static positioned divs on thumbnails/export */}
          {sortedElements.map((el) => {
            const isSelected = interactive && selectedElementId === el.id;
            const isEditing = interactive && editingElementId === el.id;

            if (!interactive || isExport) {
              return (
                <div
                  key={el.id}
                  style={{
                    position: 'absolute',
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: `${el.width}px`,
                    height: `${el.height}px`,
                    zIndex: el.styles?.zIndex ?? 1,
                  }}
                >
                  {renderElementInner(el, false)}
                </div>
              );
            }

            return (
              <Rnd
                key={el.id}
                scale={scale}
                size={{ width: el.width, height: el.height }}
                position={{ x: el.x, y: el.y }}
                minWidth={50}
                minHeight={36}
                disableDragging={isEditing}
                enableResizing={isSelected && !isEditing}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onSelectElement?.(el.id);
                }}
                onDragStart={() => {
                  onSelectElement?.(el.id);
                }}
                onDrag={(_e, d) => {
                  const centerX = d.x + el.width / 2;
                  const centerY = d.y + el.height / 2;
                  const nearX = Math.abs(centerX - width / 2) <= 14;
                  const nearY = Math.abs(centerY - height / 2) <= 14;
                  setSnapGuides((prev) =>
                    prev.x === nearX && prev.y === nearY
                      ? prev
                      : { x: nearX, y: nearY }
                  );
                }}
                onDragStop={(_e, d) => {
                  const centerX = d.x + el.width / 2;
                  const centerY = d.y + el.height / 2;
                  const snappedX =
                    Math.abs(centerX - width / 2) <= 14
                      ? Math.round(width / 2 - el.width / 2)
                      : Math.round(d.x);
                  const snappedY =
                    Math.abs(centerY - height / 2) <= 14
                      ? Math.round(height / 2 - el.height / 2)
                      : Math.round(d.y);
                  setSnapGuides({ x: false, y: false });
                  onUpdateElement?.(el.id, {
                    x: snappedX,
                    y: snappedY,
                  });
                }}
                onResizeStop={(_e, _direction, refEl, _delta, position) => {
                  onUpdateElement?.(el.id, {
                    width: Math.max(50, Math.round(parseFloat(refEl.style.width))),
                    height: Math.max(36, Math.round(parseFloat(refEl.style.height))),
                    x: Math.round(position.x),
                    y: Math.round(position.y),
                  });
                }}
                resizeHandleStyles={
                  isSelected && !isEditing
                    ? {
                        topLeft: { ...RESIZE_HANDLE_BOX, top: '-11px', left: '-11px' },
                        topRight: { ...RESIZE_HANDLE_BOX, top: '-11px', right: '-11px' },
                        bottomLeft: { ...RESIZE_HANDLE_BOX, bottom: '-11px', left: '-11px' },
                        bottomRight: {
                          ...RESIZE_HANDLE_BOX,
                          bottom: '-11px',
                          right: '-11px',
                        },
                      }
                    : undefined
                }
                resizeHandleClasses={{
                  top: 'no-export',
                  right: 'no-export',
                  bottom: 'no-export',
                  left: 'no-export',
                  topLeft: 'no-export',
                  topRight: 'no-export',
                  bottomLeft: 'no-export',
                  bottomRight: 'no-export',
                }}
                style={{
                  zIndex: el.styles?.zIndex ?? 1,
                  cursor: isEditing ? 'text' : 'move',
                }}
                className="group"
              >
                <div
                  onDoubleClick={(e) => {
                    if (el.type === 'text') {
                      e.stopPropagation();
                      onSelectElement?.(el.id);
                      onStartEdit?.(el.id);
                    }
                  }}
                  className="w-full h-full relative"
                >
                  {renderElementInner(el, isEditing)}

                  {/* Selection border (hidden in exports via .no-export) */}
                  <div
                    aria-hidden="true"
                    data-export-ignore="true"
                    className={`no-export absolute inset-0 pointer-events-none transition-opacity ${
                      isSelected
                        ? 'border-[3px] border-[#D98C9E] opacity-100'
                        : 'border-2 border-dashed border-[#D98C9E]/45 opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </div>
              </Rnd>
            );
          })}
        </div>
      </div>
    );
  }
);

CarouselSlideView.displayName = 'CarouselSlideView';
