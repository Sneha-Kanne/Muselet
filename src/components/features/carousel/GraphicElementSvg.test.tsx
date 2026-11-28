import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GraphicElementSvg } from './GraphicElementSvg';
import { GRAPHIC_ASSETS, GRAPHIC_CATEGORIES } from '@/src/lib/carousel/graphics';
import React from 'react';

describe('GraphicElementSvg', () => {
  it('renders valid svg for every graphic asset', () => {
    for (const asset of GRAPHIC_ASSETS) {
      const html = renderToStaticMarkup(
        <GraphicElementSvg graphicId={asset.id} color={asset.defaultColor} label="X" />
      );
      expect(html, `asset ${asset.id}`).toContain('<svg');
    }
  });

  it('every asset belongs to a declared category', () => {
    const cats = new Set(GRAPHIC_CATEGORIES.map((c) => c.id));
    for (const asset of GRAPHIC_ASSETS) expect(cats.has(asset.category)).toBe(true);
  });

  it('has unique asset ids', () => {
    const ids = GRAPHIC_ASSETS.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
