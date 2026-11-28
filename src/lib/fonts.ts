// Muselet font library — shared app-wide typography + carousel text elements.
// `family` is a ready-to-use CSS font-family stack (always ends with Indic + sans fallbacks).

export const INDIC_FONT_FALLBACK =
  '"Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Malayalam", "Noto Sans", sans-serif';

export type FontCategory =
  | 'Display Serif'
  | 'Literary Serif'
  | 'Sans'
  | 'Mono'
  | 'Handwriting'
  | 'Display';

export interface FontOption {
  id: string;
  label: string;
  category: FontCategory;
  family: string; // full CSS stack
}

const SERIF = `Georgia, serif`;
const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

function serifFont(name: string): string {
  return `"${name}", ${SERIF}, ${INDIC_FONT_FALLBACK}`;
}
function sansFont(name: string): string {
  return `"${name}", ${SANS}, ${INDIC_FONT_FALLBACK}`;
}
function monoFont(name: string): string {
  return `"${name}", ui-monospace, SFMono-Regular, monospace`;
}
function scriptFont(name: string): string {
  return `"${name}", "Segoe Script", cursive, ${INDIC_FONT_FALLBACK}`;
}

export const FONT_CATEGORIES: readonly FontCategory[] = [
  'Display Serif',
  'Literary Serif',
  'Sans',
  'Mono',
  'Handwriting',
  'Display',
];

export const FONT_LIBRARY: readonly FontOption[] = [
  // ---- Display Serif (headlines) ----
  { id: 'fraunces', label: 'Fraunces', category: 'Display Serif', family: serifFont('Fraunces') },
  { id: 'playfair-display', label: 'Playfair Display', category: 'Display Serif', family: serifFont('Playfair Display') },
  { id: 'cormorant-garamond', label: 'Cormorant Garamond', category: 'Display Serif', family: serifFont('Cormorant Garamond') },
  { id: 'dm-serif-display', label: 'DM Serif Display', category: 'Display Serif', family: serifFont('DM Serif Display') },
  { id: 'bodoni-moda', label: 'Bodoni Moda', category: 'Display Serif', family: serifFont('Bodoni Moda') },
  { id: 'abril-fatface', label: 'Abril Fatface', category: 'Display Serif', family: serifFont('Abril Fatface') },
  { id: 'prata', label: 'Prata', category: 'Display Serif', family: serifFont('Prata') },
  { id: 'rozha-one', label: 'Rozha One', category: 'Display Serif', family: serifFont('Rozha One') },
  { id: 'tenor-sans', label: 'Tenor Sans', category: 'Display Serif', family: serifFont('Tenor Sans') },
  { id: 'gilda-display', label: 'Gilda Display', category: 'Display Serif', family: serifFont('Gilda Display') },

  // ---- Literary Serif (body / reading) ----
  { id: 'lora', label: 'Lora', category: 'Literary Serif', family: serifFont('Lora') },
  { id: 'crimson-pro', label: 'Crimson Pro', category: 'Literary Serif', family: serifFont('Crimson Pro') },
  { id: 'eb-garamond', label: 'EB Garamond', category: 'Literary Serif', family: serifFont('EB Garamond') },
  { id: 'merriweather', label: 'Merriweather', category: 'Literary Serif', family: serifFont('Merriweather') },
  { id: 'libre-baskerville', label: 'Libre Baskerville', category: 'Literary Serif', family: serifFont('Libre Baskerville') },
  { id: 'spectral', label: 'Spectral', category: 'Literary Serif', family: serifFont('Spectral') },
  { id: 'bitter', label: 'Bitter', category: 'Literary Serif', family: serifFont('Bitter') },
  { id: 'alegreya', label: 'Alegreya', category: 'Literary Serif', family: serifFont('Alegreya') },
  { id: 'cardo', label: 'Cardo', category: 'Literary Serif', family: serifFont('Cardo') },
  { id: 'libre-caslon-text', label: 'Libre Caslon Text', category: 'Literary Serif', family: serifFont('Libre Caslon Text') },
  { id: 'domine', label: 'Domine', category: 'Literary Serif', family: serifFont('Domine') },
  { id: 'noto-serif', label: 'Noto Serif', category: 'Literary Serif', family: serifFont('Noto Serif') },

  // ---- Sans ----
  { id: 'plus-jakarta-sans', label: 'Plus Jakarta Sans', category: 'Sans', family: sansFont('Plus Jakarta Sans') },
  { id: 'inter', label: 'Inter', category: 'Sans', family: sansFont('Inter') },
  { id: 'manrope', label: 'Manrope', category: 'Sans', family: sansFont('Manrope') },
  { id: 'dm-sans', label: 'DM Sans', category: 'Sans', family: sansFont('DM Sans') },
  { id: 'sora', label: 'Sora', category: 'Sans', family: sansFont('Sora') },
  { id: 'space-grotesk', label: 'Space Grotesk', category: 'Sans', family: sansFont('Space Grotesk') },
  { id: 'work-sans', label: 'Work Sans', category: 'Sans', family: sansFont('Work Sans') },
  { id: 'karla', label: 'Karla', category: 'Sans', family: sansFont('Karla') },
  { id: 'rubik', label: 'Rubik', category: 'Sans', family: sansFont('Rubik') },
  { id: 'nunito', label: 'Nunito', category: 'Sans', family: sansFont('Nunito') },
  { id: 'figtree', label: 'Figtree', category: 'Sans', family: sansFont('Figtree') },
  { id: 'outfit', label: 'Outfit', category: 'Sans', family: sansFont('Outfit') },
  { id: 'urbanist', label: 'Urbanist', category: 'Sans', family: sansFont('Urbanist') },
  { id: 'lexend', label: 'Lexend', category: 'Sans', family: sansFont('Lexend') },
  { id: 'public-sans', label: 'Public Sans', category: 'Sans', family: sansFont('Public Sans') },
  { id: 'ibm-plex-sans', label: 'IBM Plex Sans', category: 'Sans', family: sansFont('IBM Plex Sans') },
  { id: 'open-sans', label: 'Open Sans', category: 'Sans', family: sansFont('Open Sans') },
  { id: 'lato', label: 'Lato', category: 'Sans', family: sansFont('Lato') },
  { id: 'montserrat', label: 'Montserrat', category: 'Sans', family: sansFont('Montserrat') },
  { id: 'roboto', label: 'Roboto', category: 'Sans', family: sansFont('Roboto') },
  { id: 'noto-sans', label: 'Noto Sans (Indic)', category: 'Sans', family: sansFont('Noto Sans') },

  // ---- Mono ----
  { id: 'jetbrains-mono', label: 'JetBrains Mono', category: 'Mono', family: monoFont('JetBrains Mono') },
  { id: 'ibm-plex-mono', label: 'IBM Plex Mono', category: 'Mono', family: monoFont('IBM Plex Mono') },
  { id: 'space-mono', label: 'Space Mono', category: 'Mono', family: monoFont('Space Mono') },
  { id: 'fira-code', label: 'Fira Code', category: 'Mono', family: monoFont('Fira Code') },
  { id: 'source-code-pro', label: 'Source Code Pro', category: 'Mono', family: monoFont('Source Code Pro') },
  { id: 'roboto-mono', label: 'Roboto Mono', category: 'Mono', family: monoFont('Roboto Mono') },
  { id: 'courier-prime', label: 'Courier Prime', category: 'Mono', family: monoFont('Courier Prime') },

  // ---- Handwriting / Script ----
  { id: 'caveat', label: 'Caveat', category: 'Handwriting', family: scriptFont('Caveat') },
  { id: 'dancing-script', label: 'Dancing Script', category: 'Handwriting', family: scriptFont('Dancing Script') },
  { id: 'sacramento', label: 'Sacramento', category: 'Handwriting', family: scriptFont('Sacramento') },
  { id: 'great-vibes', label: 'Great Vibes', category: 'Handwriting', family: scriptFont('Great Vibes') },
  { id: 'allura', label: 'Allura', category: 'Handwriting', family: scriptFont('Allura') },
  { id: 'satisfy', label: 'Satisfy', category: 'Handwriting', family: scriptFont('Satisfy') },
  { id: 'pacifico', label: 'Pacifico', category: 'Handwriting', family: scriptFont('Pacifico') },
  { id: 'kalam', label: 'Kalam', category: 'Handwriting', family: scriptFont('Kalam') },
  { id: 'patrick-hand', label: 'Patrick Hand', category: 'Handwriting', family: scriptFont('Patrick Hand') },
  { id: 'indie-flower', label: 'Indie Flower', category: 'Handwriting', family: scriptFont('Indie Flower') },
  { id: 'shadows-into-light', label: 'Shadows Into Light', category: 'Handwriting', family: scriptFont('Shadows Into Light') },
  { id: 'gochi-hand', label: 'Gochi Hand', category: 'Handwriting', family: scriptFont('Gochi Hand') },
  { id: 'courgette', label: 'Courgette', category: 'Handwriting', family: scriptFont('Courgette') },

  // ---- Display (statement) ----
  { id: 'amatic-sc', label: 'Amatic SC', category: 'Display', family: sansFont('Amatic SC') },
  { id: 'lobster', label: 'Lobster', category: 'Display', family: scriptFont('Lobster') },
  { id: 'righteous', label: 'Righteous', category: 'Display', family: sansFont('Righteous') },
  { id: 'bungee', label: 'Bungee', category: 'Display', family: sansFont('Bungee') },
  { id: 'anton', label: 'Anton', category: 'Display', family: sansFont('Anton') },
  { id: 'bebas-neue', label: 'Bebas Neue', category: 'Display', family: sansFont('Bebas Neue') },
  { id: 'archivo-black', label: 'Archivo Black', category: 'Display', family: sansFont('Archivo Black') },
];

export const FONT_FAMILY_OPTIONS = FONT_LIBRARY.map((f) => ({ label: f.label, value: f.family, id: f.id, category: f.category }));

export function findFontByFamily(family?: string): FontOption | undefined {
  if (!family) return undefined;
  return FONT_LIBRARY.find((f) => f.family === family);
}

