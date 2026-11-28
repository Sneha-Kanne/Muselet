import { describe, expect, it } from 'vitest';
import { getFontFamilyCss, isHexColorDark, normalizeDraftFormatting, FONT_FAMILY_OPTIONS } from './draftFormatting';

describe('draftFormatting', () => {
  it('normalizeDraftFormatting falls back to defaults', () => {
    const d = normalizeDraftFormatting({ fontFamily: 'Nope', fontSize: 9999, textColor: 'zzz' });
    expect(d.fontFamily).toBeTruthy();
    expect(FONT_FAMILY_OPTIONS.some((f) => f.value === d.fontFamily)).toBe(true);
  });

  it('getFontFamilyCss returns a CSS stack', () => {
    expect(getFontFamilyCss('Lora')).toContain('Lora');
  });

  it('isHexColorDark detects light vs dark', () => {
    expect(isHexColorDark('#000000')).toBe(true);
    expect(isHexColorDark('#FFFFFF')).toBe(false);
  });

  it('exposes an expanded font list', () => {
    expect(FONT_FAMILY_OPTIONS.length).toBeGreaterThanOrEqual(10);
  });
});
