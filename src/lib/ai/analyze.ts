import { z } from 'zod';
import { generateJSON } from '../../../server/lib/gemini';
import { enrichSongRecommendations } from '../../../server/lib/mediaEnricher';
import type {
  MoodCaptionsResult,
  WritingAnalysisResult,
} from '../../types/muselet';

export const AnalyzeRequestSchema = z.object({
  content: z
    .string()
    .trim()
    .min(10, 'Write at least a few words before analyzing your draft.')
    .max(20000, 'Please keep the excerpt under 20,000 characters.'),
  title: z.string().trim().max(200).optional(),
  content_type: z.string().trim().max(40).optional(),
});

export const WritingAnalysisResponseSchema = z.object({
  emotional_tone: z.string().trim().min(1).catch('Reflective and quietly resonant'),
  primary_themes: z.array(z.string().trim().min(1)).min(1).max(8).catch(['Memory', 'Time']),
  imagery: z.array(z.string().trim().min(1)).min(1).max(8).catch(['Rain', 'Light']),
  memorable_lines: z.array(z.string().trim().min(1)).max(5).catch([]),
  constructive_feedback: z
    .string()
    .trim()
    .min(1)
    .catch('A gentle, evocative piece—consider deepening one image to anchor the emotion.'),
});

export const MoodCaptionsRequestSchema = z
  .object({
    text: z.string().trim().max(20000).optional(),
    tone: z.string().trim().max(240).optional(),
    themes: z.array(z.string().trim().max(80)).max(10).optional(),
    title: z.string().trim().max(200).optional(),
    excerpt: z.string().trim().max(2500).optional(),
  })
  .refine(
    (val) =>
      (val.text && val.text.length >= 2) ||
      (val.tone && val.tone.length >= 2) ||
      (val.excerpt && val.excerpt.length >= 2),
    {
      message:
        'Please enter writing text or an emotional tone to analyze mood and recommend songs.',
    }
  );

const HashtagSchema = z
  .string()
  .trim()
  .min(2)
  .transform((tag) => {
    const cleaned = tag.replace(/[^a-zA-Z0-9_\u0900-\u0d7f]/g, '');
    return cleaned ? `#${cleaned}` : '#muselet';
  });

const RecommendedTrackSchema = z
  .string()
  .trim()
  .optional()
  .default('window-rain')
  .transform((val): 'window-rain' | 'felt-piano' | 'hearth-crackles' | 'distant-tide' => {
    const lower = val.toLowerCase();
    if (lower.includes('piano')) return 'felt-piano';
    if (lower.includes('hearth') || lower.includes('fire') || lower.includes('crackle')) {
      return 'hearth-crackles';
    }
    if (lower.includes('tide') || lower.includes('sea') || lower.includes('ocean')) {
      return 'distant-tide';
    }
    return 'window-rain';
  });

const RawSongSchema = z.object({
  title: z.string().trim().min(1),
  artist: z.string().trim().min(1),
  genre: z.string().trim().optional().nullable(),
  spotify_search_url: z.string().trim().optional().nullable(),
  spotify_id: z.string().trim().optional().nullable(),
  reason: z.string().trim().optional().nullable(),
});

export const MoodCaptionsResponseSchema = z.object({
  mood: z.string().trim().min(1).catch('Quiet & Reflective'),
  mood_tags: z.array(z.string().trim().min(1)).min(1).max(6).catch(['Reflective', 'Quiet']),
  songs: z.array(RawSongSchema).min(1).max(10).catch([]),
  captions: z
    .object({
      short_minimalist: z.string().trim().min(1),
      reflective_long: z.string().trim().min(1),
      aesthetic_abstract: z.string().trim().min(1),
    })
    .optional(),
  hashtags: z.array(HashtagSchema).optional(),
  recommended_track: RecommendedTrackSchema,
});

export async function analyzeWriting(
  content: string,
  title?: string,
  contentType?: string
): Promise<WritingAnalysisResult> {
  const headerParts: string[] = [];
  if (title) headerParts.push(`Title: "${title}"`);
  if (contentType) headerParts.push(`Form: ${contentType}`);

  const prompt = [
    'Analyze this literary text. Return ONLY valid JSON with this structure: { "emotional_tone": string, "primary_themes": string[], "imagery": string[], "memorable_lines": string[], "constructive_feedback": string }.',
    'Guidelines:',
    '- emotional_tone: A nuanced, evocative 3-to-7 word phrase capturing the inner emotional atmosphere (e.g., "Quiet nostalgia under late autumn rain").',
    '- primary_themes: 3 to 5 concise thematic tags (1-3 words each).',
    '- imagery: 3 to 6 concrete sensory motifs or objects found in the piece (1-3 words each).',
    '- memorable_lines: 1 to 3 standout verbatim lines or sentences taken directly from the provided text (do not invent or alter words).',
    '- constructive_feedback: 2 to 3 gentle, supportive craft reflections highlighting what works and one subtle area to deepen, respecting the writer’s voice.',
    headerParts.length > 0 ? headerParts.join(' · ') : null,
    '--- TEXT ---',
    content,
  ]
    .filter(Boolean)
    .join('\n');

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await generateJSON<unknown>(prompt, { temperature: 0.4 });
      return WritingAnalysisResponseSchema.parse(rawJson);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to analyze this draft right now. Please try again.');
}

export async function generateMoodCaptions(params: {
  text?: string;
  tone?: string;
  themes?: string[];
  title?: string;
  excerpt?: string;
}): Promise<MoodCaptionsResult> {
  const userTextParts: string[] = [];
  if (params.title) userTextParts.push(`Title: "${params.title}"`);
  if (params.tone) userTextParts.push(`Tone: ${params.tone}`);
  if (params.themes && params.themes.length > 0) {
    userTextParts.push(`Themes: ${params.themes.join(', ')}`);
  }
  const bodyText = params.text?.trim() || params.excerpt?.trim() || '';
  if (bodyText) {
    userTextParts.push(bodyText);
  }
  const userText = userTextParts.join('\n');

  const moodPrompt = `Analyze this text and recommend 6-8 real songs that match its mood and tone. Recommend songs that are currently trending or have viral potential on TikTok/Reels. Specifically look for 'sped up', 'slowed + reverb', or 'lo-fi' versions of popular tracks. Format the Spotify search URLs to specifically find these viral versions.
Text: "${userText}"
Return ONLY valid JSON:
{
  "mood": string (e.g. "Melancholic & Reflective"),
  "mood_tags": string[] (3 to 4 concise mood pills, e.g. ["Sad", "Introspective", "Rainy", "Nostalgic"]),
  "songs": [
    {
      "title": string (REAL song title, including 'Sped Up' or 'Slowed + Reverb' if viral vibe fits),
      "artist": string (REAL artist name),
      "genre": string (e.g. "Indie Folk", "Ambient Piano", "Sped Up Pop"),
      "spotify_search_url": string (format: "https://open.spotify.com/search/{url_encoded_title_and_artist}"),
      "spotify_id": string (optional — ONLY include the real 22-character Spotify track ID if you know it with 100% certainty; otherwise omit),
      "reason": string (brief 1-sentence note on why this song fits the mood and social video vibe)
    }
  ],
  "captions": {
    "short_minimalist": string (1 brief understated line under 15 words, no hashtags),
    "reflective_long": string (2-3 sentence editorial reflection inviting readers into the piece, no hashtags),
    "aesthetic_abstract": string (poetic 1-2 line atmospheric fragment, no hashtags)
  },
  "hashtags": string[] (6 concise literary and creator hashtags starting with #, e.g. #BookTok, #ReelsAudio),
  "recommended_track": "window-rain" | "felt-piano" | "hearth-crackles" | "distant-tide"
}
CRITICAL:
- Only recommend REAL, existing songs by REAL artists. Do NOT invent fake song titles. If unsure about a song, pick a well-known real song or instrumental piece instead of inventing a title.
- Recommend 6 to 8 songs total.
- Choose songs that genuinely match the mood and have high viral potential on TikTok/Reels.
- The spotify_search_url must be properly URL-encoded.`;

  let parsed: z.infer<typeof MoodCaptionsResponseSchema>;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await generateJSON<unknown>(moodPrompt, { temperature: 0.6 });
      parsed = MoodCaptionsResponseSchema.parse(rawJson);
      break;
    } catch (err) {
      lastError = err;
      if (attempt === 1) {
        throw err instanceof Error
          ? err
          : new Error('Unable to generate mood recommendations right now. Please try again.');
      }
    }
  }
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const resolvedParsed = parsed!;
  const songs = await enrichSongRecommendations(resolvedParsed.songs);

  const fallbackTone = resolvedParsed.mood || params.tone || 'Quiet & Reflective';
  const captions = resolvedParsed.captions ?? {
    short_minimalist: `Held in a ${fallbackTone.toLowerCase()} stillness.`,
    reflective_long: `Written inside a ${fallbackTone.toLowerCase()} hour—words meant to be read slowly, with a quiet soundtrack nearby.`,
    aesthetic_abstract: `Ink on paper,\nquiet weather outside the glass.`,
  };
  const hashtags =
    resolvedParsed.hashtags && resolvedParsed.hashtags.length > 0
      ? resolvedParsed.hashtags
      : ['#muselet', '#literary', '#poetrycommunity', '#amwriting', '#slowreading'];

  return {
    mood: resolvedParsed.mood,
    mood_tags: resolvedParsed.mood_tags.slice(0, 4),
    captions,
    hashtags,
    recommended_track: resolvedParsed.recommended_track,
    songs,
  };
}
