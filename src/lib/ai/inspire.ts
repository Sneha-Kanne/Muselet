import { z } from 'zod';
import { generateJSON } from '../../../server/lib/gemini';
import {
  enrichSongRecommendations,
  sanitizeGoodreadsUrl,
  sanitizeImdbUrl,
} from '../../../server/lib/mediaEnricher';
import type { InspirationCategory, InspirationResponse } from '../../types/muselet';

const CATEGORY_MAP: Record<string, InspirationCategory> = {
  emotion: 'Emotion',
  scene: 'Scene',
  phrase: 'Phrase',
  object: 'Object',
};

export const InspireRequestSchema = z.object({
  seed: z
    .string()
    .trim()
    .min(1, 'Please share a seed, image, or phrase first.')
    .max(500, 'Please keep your seed under 500 characters.'),
  category: z
    .string()
    .trim()
    .transform((val) => CATEGORY_MAP[val.toLowerCase()] ?? 'Scene'),
});

const HexColorSchema = z
  .string()
  .trim()
  .transform((value) => {
    const cleaned = value.startsWith('#') ? value : `#${value}`;
    return /^#[0-9A-Fa-f]{6}$/.test(cleaned) ? cleaned.toUpperCase() : '#8C624A';
  });

const safeOptionalText = (fallback = '') =>
  z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v && v.length > 0 ? v : fallback));

const RawBookSchema = z.object({
  title: z.string().trim().min(1),
  author: safeOptionalText('Selected Author'),
  genre: safeOptionalText('Literary Fiction'),
  reason: z.string().trim().min(1),
  goodreads_url: z.string().trim().nullish().transform((v) => v || undefined),
});

const RawMovieSchema = z.object({
  title: z.string().trim().min(1),
  director: safeOptionalText('Selected Director'),
  year: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (typeof val === 'number' && Number.isFinite(val)) {
        const rounded = Math.round(val);
        if (rounded >= 1895 && rounded <= 2035) return rounded;
      }
      if (typeof val === 'string') {
        const match = val.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/);
        if (match) return Number(match[1]);
      }
      return 2000;
    }),
  genre: safeOptionalText('Drama'),
  reason: z.string().trim().min(1),
  imdb_url: z.string().trim().nullish().transform((v) => v || undefined),
});

const RawSongSchema = z.object({
  title: z.string().trim().min(1),
  artist: z.string().trim().min(1),
  spotify_id: z.string().trim().nullish(),
  reason: z.string().trim().min(1),
});

export const InspirationResponseSchema = z.object({
  writing_prompts: z.array(z.string().trim().min(1)).min(1).catch(['A quiet image to begin from.']),
  character_ideas: z
    .array(
      z.object({
        name: z.string().trim().min(1).catch('A young writer'),
        trait: z.string().trim().min(1).catch('observant and quietly brave'),
        conflict: z.string().trim().min(1).catch('wants to speak but fears being heard'),
        backstory: z.string().trim().nullish().transform((v) => v || undefined),
      })
    )
    .min(1)
    .catch([{ name: 'A young writer', trait: 'observant and quietly brave', conflict: 'wants to speak but fears being heard', backstory: undefined }]),
  mood_palette: z.object({
    colors: z.array(HexColorSchema).min(1).catch(['#8C624A', '#C9A9A6', '#E8DCC4', '#2A2420']),
    description: z.string().trim().min(1).catch('Warm, quiet, and a little wistful.'),
  }),
  book_recommendations: z.array(RawBookSchema).nullish().transform((v) => v ?? []).catch([]),
  movie_recommendations: z.array(RawMovieSchema).nullish().transform((v) => v ?? []).catch([]),
  song_recommendations: z.array(RawSongSchema).nullish().transform((v) => v ?? []).catch([]),
});

export async function generateInspiration(
  seed: string,
  category: InspirationCategory
): Promise<InspirationResponse> {
  const prompt = `Act as a literary and cinema expert. The user provided the seed: '${seed}' in the category: '${category}'.
Generate ideas optimized for modern creators. Include specific hooks for Substack newsletters (e.g., 'The counter-intuitive truth about...'), viral Instagram Reels concepts (visual transitions, trending audio styles), and YouTube Shorts pacing. When suggesting books/movies, prioritize current bestsellers and critically acclaimed recent releases.
Generate a JSON response with:
{
  "writing_prompts": string[],
  "character_ideas": [{ "name": string, "trait": string, "conflict": string, "backstory": string }],
  "mood_palette": { "colors": string[], "description": string },
  "book_recommendations": [{ "title": string, "author": string, "genre": string, "reason": string, "goodreads_url": string }],
  "movie_recommendations": [{ "title": string, "director": string, "year": number, "genre": string, "reason": string, "imdb_url": string }],
  "song_recommendations": [{ "title": string, "artist": string, "spotify_id": string, "reason": string }]
}
Requirements:
- writing_prompts: 3 evocative literary writing prompts grounded in the seed, including hooks for Substack, IG Reels, and Shorts.
- character_ideas: 2 deeply realized character profiles:
  * name: Real-sounding, culturally grounded full names (never generic placeholders like "John Doe" or "Jane Smith").
  * trait: Specific, nuanced personality traits with behavioral texture (e.g., "recklessly brave, acts before thinking and deflects vulnerability with dry humor" — never one-word traits like "brave").
  * conflict: Explicitly articulate BOTH their internal conflict and their external conflict in concrete detail.
  * backstory: A 2-3 sentence backstory that clearly explains their motivations and what brought them to this tension.
- mood_palette: 4 cohesive 6-digit hex colors (#RRGGBB) plus a brief sensory description.
- book_recommendations: 2 real, widely published books by real authors (with accurate title, author, literary genre, connection reason, and Goodreads search URL: https://www.goodreads.com/search?q={encoded_title_and_author}).
- movie_recommendations: 2 real, released films by real directors (with accurate title, director, release year as a 4-digit integer, genre, connection reason, and IMDb search URL: https://www.imdb.com/find?q={encoded_title}).
- song_recommendations: 2 real, released songs by real artists that fit the emotional atmosphere.
CRITICAL:
- NEVER invent fake book titles, fake authors, fake movies, or placeholder character names. Every book, film, and song MUST be a real work you are confident exists.
- For songs, include the exact 22-character Spotify track ID only if you are certain it is authentic; otherwise omit spotify_id.`;

  let parsed: z.infer<typeof InspirationResponseSchema>;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await generateJSON<unknown>(prompt, { temperature: 0.75 });
      parsed = InspirationResponseSchema.parse(rawJson);
      break;
    } catch (err) {
      lastError = err;
      if (attempt === 1) {
        throw err instanceof Error
          ? err
          : new Error('Unable to generate inspiration right now. Please try again.');
      }
    }
  }
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const resolvedParsed = parsed!;

  const book_recommendations = resolvedParsed.book_recommendations.map((book) => ({
    title: book.title,
    author: book.author,
    genre: book.genre,
    reason: book.reason,
    goodreads_url: sanitizeGoodreadsUrl(book.goodreads_url, book.title, book.author),
  }));

  const movie_recommendations = resolvedParsed.movie_recommendations.map((movie) => ({
    title: movie.title,
    director: movie.director,
    year: movie.year,
    genre: movie.genre,
    reason: movie.reason,
    imdb_url: sanitizeImdbUrl(movie.imdb_url, movie.title),
  }));

  const song_recommendations = await enrichSongRecommendations(resolvedParsed.song_recommendations);

  return {
    writing_prompts: resolvedParsed.writing_prompts,
    character_ideas: resolvedParsed.character_ideas,
    mood_palette: resolvedParsed.mood_palette,
    book_recommendations,
    movie_recommendations,
    song_recommendations,
  };
}
