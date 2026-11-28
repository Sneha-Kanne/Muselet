import { describe, expect, it } from 'vitest';
import { FONT_LIBRARY, FONT_CATEGORIES, findFontByFamily } from './fonts';

describe('FONT_LIBRARY', () => {
  it('has a large, unique set', () => {
    expect(FONT_LIBRARY.length).toBeGreaterThan(40);
    const ids = FONT_LIBRARY.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every font has a valid category and a CSS family stack', () => {
    const cats = new Set<string>(FONT_CATEGORIES);
    for (const f of FONT_LIBRARY) {
      expect(cats.has(f.category)).toBe(true);
      expect(f.family.length).toBeGreaterThan(0);
    }
  });

  it('findFontByFamily locates by full stack', () => {
    const f = FONT_LIBRARY[0];
    expect(findFontByFamily(f.family)?.id).toBe(f.id);
  });
});
