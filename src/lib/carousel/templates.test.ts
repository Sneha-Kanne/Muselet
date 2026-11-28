import { describe, expect, it } from 'vitest';
import {
  CAROUSEL_TEMPLATES,
  buildElementsFromSlideCopy,
  instantiateTemplateElements,
  normalizeSlideForCanva,
} from './templates';
import { GRAPHIC_ASSETS } from './graphics';
import { EXPANDED_CAROUSEL_TEMPLATES } from '@/src/data/carouselTemplates';

const GRAPHIC_IDS = new Set<string>(GRAPHIC_ASSETS.map((g) => g.id));

describe('CAROUSEL_TEMPLATES', () => {
  it('has unique ids', () => {
    const ids = CAROUSEL_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every template references only known graphic ids', () => {
    const all = [...CAROUSEL_TEMPLATES, ...EXPANDED_CAROUSEL_TEMPLATES];
    for (const tpl of all) {
      for (const el of tpl.elements) {
        if (el.type === 'graphic') {
          expect(GRAPHIC_IDS.has(el.graphicId as string)).toBe(true);
        }
      }
    }
  });

  it('instantiateTemplateElements assigns ids and deep-copies styles', () => {
    const tpl = CAROUSEL_TEMPLATES[0];
    const a = instantiateTemplateElements(tpl.elements, '-x');
    const b = instantiateTemplateElements(tpl.elements, '-y');
    expect(a[0].id).not.toBe(b[0].id);
    expect(a[0].styles).not.toBe(tpl.elements[0].styles);
    expect(a.every((e) => typeof e.id === 'string' && e.id.length > 0)).toBe(true);
  });
});

describe('buildElementsFromSlideCopy', () => {
  it('produces header + body + footer and optional title', () => {
    const els = buildElementsFromSlideCopy({ role: 'cover', title: 'T', text: 'body', theme: 'dark' });
    expect(els.some((e) => e.content === 'body')).toBe(true);
    expect(els.some((e) => e.content === 'T')).toBe(true);
  });
});

describe('normalizeSlideForCanva', () => {
  it('fills safe defaults', () => {
    const s = normalizeSlideForCanva({ id: 's', type: 'content', text: '', elements: [] });
    expect(s.background.type).toBe('color');
    expect(Array.isArray(s.elements)).toBe(true);
  });
});
