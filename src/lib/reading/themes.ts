import type { ReadingThemeConfig, ReadingThemeId } from '@/src/types/muselet';

const INDIC_SERIF_FALLBACK =
  '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Malayalam", Georgia, serif';

export const READING_THEMES: readonly ReadingThemeConfig[] = [
  {
    id: 'ivory-paper',
    name: 'Ivory Paper',
    description: 'Porcelain alabaster with classic Lora serif and rosewood accents.',
    background: '#FBF8F6',
    surface: '#F4ECE9',
    textColor: '#1E1719',
    secondaryColor: '#594A4E',
    mutedColor: '#726166',
    borderColor: '#E6D9D5',
    accentColor: '#945862',
    highlightBg: 'rgba(176, 125, 133, 0.28)',
    fontFamily: `"Lora", ${INDIC_SERIF_FALLBACK}`,
    isDark: false,
  },
  {
    id: 'evening-ink',
    name: 'Evening Ink',
    description: 'Deep rose-obsidian with ivory type and luminous dusty-rose accents.',
    background: '#120F10',
    surface: '#1A1517',
    textColor: '#F6EFF0',
    secondaryColor: '#C6B7BA',
    mutedColor: '#97868A',
    borderColor: '#2B2225',
    accentColor: '#C88F98',
    highlightBg: 'rgba(200, 143, 152, 0.24)',
    fontFamily: `"Cormorant Garamond", ${INDIC_SERIF_FALLBACK}`,
    isDark: true,
  },
  {
    id: 'soft-parchment',
    name: 'Soft Parchment',
    description: 'Aged sepia folio tones with chestnut ink for unhurried reading.',
    background: '#F3E9D2',
    surface: '#EAE0C8',
    textColor: '#3A2E24',
    secondaryColor: '#6D5B4B',
    mutedColor: '#8F7D6C',
    borderColor: '#D8C7A5',
    accentColor: '#8C5332',
    highlightBg: 'rgba(218, 178, 108, 0.35)',
    fontFamily: `"Lora", ${INDIC_SERIF_FALLBACK}`,
    isDark: false,
  },
  {
    id: 'minimalist-white',
    name: 'Minimalist White',
    description: 'Crisp gallery white with ink black Cormorant Garamond typography.',
    background: '#FFFFFF',
    surface: '#F7F7F5',
    textColor: '#171717',
    secondaryColor: '#525252',
    mutedColor: '#737373',
    borderColor: '#E5E5E5',
    accentColor: '#785A4A',
    highlightBg: 'rgba(232, 198, 130, 0.36)',
    fontFamily: `"Cormorant Garamond", ${INDIC_SERIF_FALLBACK}`,
    isDark: false,
  },
  {
    id: 'rose-literary',
    name: 'Rose Literary',
    description: 'Blush linen with dusty-rose flourishes and romantic literary serif.',
    background: '#FAF1EE',
    surface: '#F3E4E0',
    textColor: '#281C1F',
    secondaryColor: '#634950',
    mutedColor: '#856B72',
    borderColor: '#E2CBC6',
    accentColor: '#B07D85',
    highlightBg: 'rgba(176, 125, 133, 0.26)',
    fontFamily: `"Cormorant Garamond", ${INDIC_SERIF_FALLBACK}`,
    isDark: false,
  },
  {
    id: 'dark-academia',
    name: 'Dark Academia',
    description: 'Smoked walnut folio with antique parchment ink and muted brass accents.',
    background: '#161311',
    surface: '#211C19',
    textColor: '#EFE6D8',
    secondaryColor: '#C2B4A1',
    mutedColor: '#918272',
    borderColor: '#342C26',
    accentColor: '#C89E74',
    highlightBg: 'rgba(200, 158, 116, 0.22)',
    fontFamily: `"Lora", ${INDIC_SERIF_FALLBACK}`,
    isDark: true,
  },
];

export function getReadingThemeById(id?: string | null): ReadingThemeConfig {
  return READING_THEMES.find((t) => t.id === id) ?? READING_THEMES[0];
}

export function resolveStoredTheme(rawTheme: unknown): ReadingThemeConfig {
  if (!rawTheme || typeof rawTheme !== 'object' || Array.isArray(rawTheme)) {
    return READING_THEMES[0];
  }
  const obj = rawTheme as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? (obj.id as ReadingThemeId) : undefined;
  const preset = getReadingThemeById(id);

  return {
    ...preset,
    background:
      typeof obj.background === 'string' && obj.background.trim()
        ? obj.background
        : preset.background,
    textColor:
      typeof obj.textColor === 'string' && obj.textColor.trim()
        ? obj.textColor
        : preset.textColor,
    accentColor:
      typeof obj.accentColor === 'string' && obj.accentColor.trim()
        ? obj.accentColor
        : preset.accentColor,
    fontFamily:
      typeof obj.fontFamily === 'string' && obj.fontFamily.trim()
        ? `${obj.fontFamily}, ${INDIC_SERIF_FALLBACK}`
        : preset.fontFamily,
  };
}

export function isWorkFeatured(rawTheme: unknown): boolean {
  if (!rawTheme || typeof rawTheme !== 'object' || Array.isArray(rawTheme)) {
    return false;
  }
  return (rawTheme as Record<string, unknown>).featured === true;
}

export function slugifyTitle(title: string, fallbackId?: string): string {
  const ascii = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  if (ascii.length >= 2) {
    return ascii;
  }

  const suffix = fallbackId ? fallbackId.slice(0, 6) : Math.random().toString(36).slice(2, 8);
  return `piece-${suffix}`;
}

export function normalizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, 72);
}

export function resolveReadingAudioTrackId(
  value?: string | null
): 'window-rain' | 'felt-piano' | 'hearth-crackles' | 'distant-tide' | 'forest' | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized === 'none') return null;
  if (normalized === 'rain' || normalized === 'window-rain') return 'window-rain';
  if (normalized === 'piano' || normalized === 'felt-piano') return 'felt-piano';
  if (normalized === 'forest') return 'forest';
  if (normalized === 'fireplace' || normalized === 'hearth-crackles') return 'hearth-crackles';
  if (normalized === 'ocean' || normalized === 'distant-tide') return 'distant-tide';
  return null;
}

export interface ReadingSpotifyTrack {
  id: string;
  kind: 'track' | 'playlist';
  title: string;
  artist: string;
  image_url: string | null;
  preview_url: string | null;
  external_url: string;
  embed_url: string;
}

const SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{22}$/;

export function extractReadingSpotifyTrack(rawTheme: unknown): ReadingSpotifyTrack | null {
  if (!rawTheme || typeof rawTheme !== 'object' || Array.isArray(rawTheme)) {
    return null;
  }
  const obj = rawTheme as Record<string, unknown>;
  const rawTrack = obj.spotify_track;
  if (!rawTrack || typeof rawTrack !== 'object' || Array.isArray(rawTrack)) {
    return null;
  }
  const t = rawTrack as Record<string, unknown>;
  const id = typeof t.id === 'string' ? t.id.trim() : '';
  if (!SPOTIFY_ID_REGEX.test(id)) return null;

  const kind: 'track' | 'playlist' = t.kind === 'playlist' ? 'playlist' : 'track';
  const title = typeof t.title === 'string' && t.title.trim() ? t.title.trim() : 'Spotify Soundtrack';
  const artist = typeof t.artist === 'string' ? t.artist.trim() : '';
  const imageUrl =
    typeof t.image_url === 'string' && /^https:\/\//i.test(t.image_url) ? t.image_url : null;
  const previewUrl =
    typeof t.preview_url === 'string' && /^https:\/\//i.test(t.preview_url) ? t.preview_url : null;
  const externalUrl = `https://open.spotify.com/${kind}/${id}`;
  const embedUrl = `https://open.spotify.com/embed/${kind}/${id}`;

  return {
    id,
    kind,
    title,
    artist,
    image_url: imageUrl,
    preview_url: previewUrl,
    external_url: externalUrl,
    embed_url: embedUrl,
  };
}

