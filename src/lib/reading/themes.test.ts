import { describe, expect, it } from 'vitest';
import { READING_THEMES, getReadingThemeById, slugifyTitle, normalizeSlugInput } from './themes';

describe('reading themes', () => {
  it('has unique ids and required colors', () => {
    const ids = READING_THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of READING_THEMES) {
      expect(t.background).toBeTruthy();
      expect(t.textColor).toBeTruthy();
      expect(t.accentColor).toBeTruthy();
    }
  });

  it('getReadingThemeById falls back', () => {
    expect(getReadingThemeById('nope').id).toBe(READING_THEMES[0].id);
  });
});

describe('slugs', () => {
  it('slugifyTitle ascii-folds and slugs', () => {
    expect(slugifyTitle('Héllo, World!')).toBe('hello-world');
    expect(slugifyTitle('   ', 'abc12345')).toMatch(/piece-/);
  });

  it('normalizeSlugInput cleans input', () => {
    expect(normalizeSlugInput('Hello World')).toBe('hello-world');
    expect(normalizeSlugInput('a--b')).toBe('a-b');
  });
});

