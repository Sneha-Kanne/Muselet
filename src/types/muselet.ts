export type ContentType = 'poem' | 'story' | 'quote' | 'note';
export type PublishedContentType = 'poem' | 'story' | 'quote';
export type Visibility = 'public' | 'unlisted' | 'private';

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  tagline: string | null;
  social_links: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export type DraftFontFamily =
  | 'Playfair Display'
  | 'Cormorant Garamond'
  | 'Lora'
  | 'Inter'
  | 'Noto Sans'
  | 'Fraunces'
  | 'Merriweather'
  | 'Libre Baskerville'
  | 'EB Garamond'
  | 'Crimson Pro'
  | 'DM Sans'
  | 'Manrope'
  | 'Space Grotesk'
  | 'Lexend'
  | 'JetBrains Mono';

export type DraftFontWeight = 300 | 400 | 500 | 700;
export type DraftFontSize = 14 | 16 | 18 | 20 | 24 | 28 | 32;
export type DraftTextAlign = 'left' | 'center' | 'right' | 'justify';
export type DraftLineHeight = 1.4 | 1.6 | 1.8 | 2.0 | 2.2;
export type DraftLetterSpacing = -0.02 | 0 | 0.02 | 0.05 | 0.1;

export interface DraftFormatting {
  fontFamily: DraftFontFamily;
  fontSize: DraftFontSize;
  fontWeight: DraftFontWeight;
  textColor: string;
  backgroundColor: string;
  textAlign: DraftTextAlign;
  lineHeight: DraftLineHeight;
  letterSpacing: DraftLetterSpacing;
}

export interface Draft {
  id: string;
  user_id: string;
  title: string;
  content: string;
  content_type: ContentType;
  folder_id: string | null;
  word_count: number;
  status: 'draft' | 'archived';
  formatting?: DraftFormatting | null;
  created_at: string;
  updated_at: string;
}

export interface PublishedWork {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  content: string;
  content_type: PublishedContentType;
  theme: {
    background: string;
    textColor: string;
    fontFamily: string;
    accentColor: string;
  } | null;
  ambient_audio: string | null;
  visibility: Visibility;
  draft_id: string | null;
  created_at: string;
  updated_at: string;
}

export type CarouselDimension = '1080x1350' | '1080x1080' | '1080x1920';

export type CarouselStylePresetId =
  | 'minimalist-poetry'
  | 'vintage-paper'
  | 'literary-magazine'
  | 'dark-academia'
  | 'romantic-dreamy'
  | 'soft-pastel'
  | 'monochrome'
  | 'modern-editorial';

export interface CarouselSlide {
  id: string;
  role: 'cover' | 'content' | 'closing' | 'signature';
  heading?: string;
  body: string;
  alignment: 'left' | 'center';
  layoutVariant: 'classic' | 'editorial-offset' | 'centered-verse';
}

export interface CarouselTemplateConfig {
  id: CarouselStylePresetId;
  name: string;
  category:
    | 'poetry'
    | 'story'
    | 'quote'
    | 'minimalist'
    | 'vintage'
    | 'dark-academia'
    | 'romantic'
    | 'pastel'
    | 'editorial'
    | 'monochrome';
  creatorHandle: string;
  description: string;
  background: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  borderColor: string;
  fontDisplay: string;
  fontBody: string;
  usesPaperTexture: boolean;
  usesImageBackdrop?: string;
}

export interface InspirationSeed {
  id: string;
  inputLabel: string;
  inputCategory: 'Scene' | 'Emotion' | 'Phrase';
  imageUrl: string;
  imageAlt: string;
  prompt: string;
  characterIdea: string;
  palette: Array<{ name: string; hex: string }>;
  moodNotes: {
    filmMood: string;
    bookMood: string;
    songMood: string;
  };
}

export type InspirationCategory = 'Emotion' | 'Scene' | 'Phrase' | 'Object';

export interface InspirationCharacter {
  name: string;
  trait: string;
  conflict: string;
  backstory?: string;
}

export interface InspirationMoodPalette {
  colors: string[];
  description: string;
}

export interface BookRecommendation {
  title: string;
  author: string;
  genre: string;
  reason: string;
  goodreads_url: string;
}

export interface MovieRecommendation {
  title: string;
  director: string;
  year: number;
  genre: string;
  reason: string;
  imdb_url: string;
}

export interface SongRecommendation {
  title: string;
  artist: string;
  genre?: string;
  spotify_search_url?: string;
  spotify_id?: string;
  spotify_url?: string;
  preview_url?: string;
  reason?: string;
}

export interface InspirationRecommendation {
  type: 'book' | 'movie' | 'song';
  title: string;
  reason: string;
}

export interface InspirationResponse {
  writing_prompts: string[];
  character_ideas: InspirationCharacter[];
  mood_palette: InspirationMoodPalette;
  book_recommendations: BookRecommendation[];
  movie_recommendations: MovieRecommendation[];
  song_recommendations: SongRecommendation[];
  recommendations?: InspirationRecommendation[];
}

export type InspirationSaveItemCategory =
  | 'prompt'
  | 'character'
  | 'palette'
  | 'recommendation'
  | 'song';

export interface WritingAnalysisResult {
  emotional_tone: string;
  primary_themes: string[];
  imagery: string[];
  memorable_lines: string[];
  constructive_feedback: string;
}

export type AmbientTrackId =
  | 'window-rain'
  | 'felt-piano'
  | 'hearth-crackles'
  | 'distant-tide'
  | 'forest';

export interface AmbientTrack {
  id: AmbientTrackId;
  title: string;
  subtitle: string;
  durationLabel: string;
}

export interface MoodCaptionsResult {
  mood: string;
  mood_tags: string[];
  captions: {
    short_minimalist: string;
    reflective_long: string;
    aesthetic_abstract: string;
  };
  hashtags: string[];
  recommended_track: 'window-rain' | 'felt-piano' | 'hearth-crackles' | 'distant-tide';
  songs: SongRecommendation[];
}

export type ReadingThemeId =
  | 'ivory-paper'
  | 'evening-ink'
  | 'soft-parchment'
  | 'minimalist-white'
  | 'rose-literary'
  | 'dark-academia';

export interface ReadingThemeConfig {
  id: ReadingThemeId;
  name: string;
  description: string;
  background: string;
  surface: string;
  textColor: string;
  secondaryColor: string;
  mutedColor: string;
  borderColor: string;
  accentColor: string;
  highlightBg: string;
  fontFamily: string;
  isDark: boolean;
}

export type QuoteCardStyleId = 'minimal' | 'classic' | 'bold';
