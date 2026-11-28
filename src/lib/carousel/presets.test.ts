import { describe, expect, it } from 'vitest';
import { DIMENSION_CONFIGS, getDimensionConfig, MIN_CANVAS_PX, MAX_CANVAS_PX } from './presets';
import { GRAPHIC_CATEGORIES } from './graphics';

describe('dimensions', () => {
  it('standard presets are intact', () => {
    expect(DIMENSION_CONFIGS['1080x1350'].width).toBe(1080);
    expect(DIMENSION_CONFIGS['1080x1080'].ratioNum).toBe(1);
    expect(DIMENSION_CONFIGS['1080x1920'].height).toBe(1920);
  });

  it('custom dimension clamps and uses provided px', () => {
    const c = getDimensionConfig('custom', 1200, 1500);
    expect(c.width).toBe(1200);
    expect(c.height).toBe(1500);
    expect(c.ratioNum).toBeCloseTo(1200 / 1500, 5);
    expect(c.aspectRatio).toBe('1200/1500');
  });

  it('custom dimension clamps to bounds + defaults', () => {
    expect(getDimensionConfig('custom', 10, 99999).width).toBe(MIN_CANVAS_PX);
    expect(getDimensionConfig('custom', 10, 99999).height).toBe(MAX_CANVAS_PX);
    expect(getDimensionConfig('custom').width).toBe(1080);
    expect(getDimensionConfig('custom').height).toBe(1350);
    expect(getDimensionConfig('custom', NaN, NaN).width).toBe(1080);
  });

  it('non-custom ignores custom args', () => {
    expect(getDimensionConfig('1080x1080', 5, 5).width).toBe(1080);
  });
});

describe('GRAPHIC_CATEGORIES', () => {
  it('includes all categories incl. stickers + frames', () => {
    const ids = GRAPHIC_CATEGORIES.map((c) => c.id);
    for (const id of ['lines', 'shapes', 'graphics', 'hand-drawn', 'stickers', 'frames', 'music']) {
      expect(ids).toContain(id);
    }
  });
});
