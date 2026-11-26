import React from 'react';
import { Check } from 'lucide-react';
import { CAROUSEL_PRESETS } from '@/src/lib/carousel/presets';
import { useCarouselStore } from '@/src/stores/useCarouselStore';
import type { CarouselStylePresetId } from '@/src/types/carousel';

export function CarouselPresetPicker() {
  const { slides, activeSlideIndex, settings, setPresetId, updateSlide } =
    useCarouselStore();

  const activeSlide = slides[activeSlideIndex];
  const isSlideOverride = Boolean(activeSlide?.overrideGlobalStyle);
  const currentPresetId =
    isSlideOverride && activeSlide?.presetIdOverride
      ? activeSlide.presetIdOverride
      : settings.presetId;

  const handleSelectPreset = (presetId: CarouselStylePresetId) => {
    if (isSlideOverride) {
      updateSlide(activeSlideIndex, {
        presetIdOverride: presetId,
        backgroundColor: undefined,
        textColor: undefined,
        fontFamily: undefined,
      });
    } else {
      setPresetId(presetId);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
          {isSlideOverride ? 'Slide Preset Override' : 'Style Presets'}
        </span>
        <span className="text-[10px] font-mono text-[var(--text-muted)]">
          8 aesthetics
        </span>
      </div>

      {/* Compact 2-per-row cards (~120x150px proportions) */}
      <div className="grid grid-cols-2 gap-2.5">
        {CAROUSEL_PRESETS.map((preset) => {
          const isSelected = currentPresetId === preset.id;
          const swatchBg = preset.background.startsWith('linear-gradient')
            ? preset.accentColor
            : preset.background;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`relative text-left rounded-lg border p-2 transition-all cursor-pointer flex flex-col justify-between min-h-[146px] group ${
                isSelected
                  ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-brand)]/35 bg-[var(--bg-secondary)]/50 shadow-sm'
                  : 'border-[var(--border)] bg-[var(--bg-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {/* Mini style preview applied to sample text */}
              <div
                className="w-full h-[88px] rounded-md p-2 flex flex-col justify-between overflow-hidden shadow-inner"
                style={{
                  background: preset.background,
                  color: preset.textColor,
                  fontFamily: preset.fontBody,
                  border: preset.hasBorderFrame
                    ? `1px solid ${preset.accentColor}65`
                    : '1px solid rgba(128,128,128,0.14)',
                }}
              >
                <div className="flex items-center justify-between text-[8px] font-mono opacity-65">
                  <span>01</span>
                  <span style={{ color: preset.accentColor }}>●</span>
                </div>
                <p
                  className="text-[11px] leading-snug line-clamp-3"
                  style={{ color: preset.textColor }}
                >
                  {preset.sampleLine}
                </p>
              </div>

              {/* Card footer: preset name + 2-3 color dots */}
              <div className="pt-2 flex items-center justify-between gap-1.5">
                <div className="min-w-0 flex items-center gap-1">
                  <span className="text-[11px] font-medium text-[var(--text-primary)] truncate">
                    {preset.name}
                  </span>
                  {isSelected && (
                    <Check className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: swatchBg }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.accentColor }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: preset.textColor }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
