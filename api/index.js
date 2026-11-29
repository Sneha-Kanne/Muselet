// server/app.ts
import "dotenv/config";
import express from "express";
import { z as z4 } from "zod";

// server/lib/gemini.ts
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
var GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  // fastest available
  "gemini-3.1-flash-lite"
  // reliable fallback
];
function getGeminiApiKey() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "MY_GEMINI_API_KEY") {
    throw new Error("Missing GEMINI_API_KEY");
  }
  return key;
}
function createGeminiClient(apiKey) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      },
      timeout: 45e3
    }
  });
}
function sanitizeErrorText(text, apiKey) {
  let sanitized = text.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[redacted]");
  if (apiKey) {
    sanitized = sanitized.split(apiKey).join("[redacted]");
  }
  return sanitized;
}
function extractStatusCode(error) {
  if (typeof error === "object" && error !== null) {
    const record = error;
    if (typeof record.status === "number") return record.status;
    if (typeof record.statusCode === "number") return record.statusCode;
    if (typeof record.code === "number") return record.code;
  }
  if (error instanceof Error) {
    const match = error.message.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
    if (match) return Number(match[1]);
  }
  return void 0;
}
function formatGeminiError(error, apiKey) {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const cleanMessage = sanitizeErrorText(rawMessage, apiKey).slice(0, 400);
  const status = extractStatusCode(error);
  const isInvalidKey = status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED|api[_ ]?key.*invalid|permission/i.test(cleanMessage);
  const isRateLimited = status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(cleanMessage);
  const isModelIssue = status === 404 || /NOT_FOUND|no longer available|not supported|unknown model|invalid model/i.test(cleanMessage);
  const isServerOrNetwork = status !== void 0 && status >= 500 || error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError" || error.name === "TypeError") || /fetch failed|ECONNRESET|ETIMEDOUT|timeout|aborted|network/i.test(cleanMessage);
  let formattedError;
  if (isRateLimited) {
    formattedError = new Error("AI is busy (rate limit). Try again in a moment.");
  } else if (status === 400 || status === 404 || isModelIssue) {
    formattedError = new Error(`Gemini rejected the request: ${cleanMessage}`);
  } else if (status !== void 0) {
    formattedError = new Error(`Gemini request failed (${status}): ${cleanMessage}`);
  } else {
    formattedError = new Error(cleanMessage || "Gemini request failed.");
  }
  const shouldFallback = !isInvalidKey && (isRateLimited || isModelIssue || isServerOrNetwork);
  return {
    err: formattedError,
    status,
    isInvalidKey,
    shouldFallback
  };
}
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function isTransient(status, message) {
  if (status === 429 || status !== void 0 && status >= 500) return true;
  return /RESOURCE_EXHAUSTED|rate limit|quota|overloaded|busy|503|502|504|fetch failed|ECONNRESET|ETIMEDOUT|timeout|aborted|network|UNAVAILABLE|INTERNAL|empty text/i.test(
    message
  );
}
async function callGeminiWithFallback(prompt, options) {
  const key = getGeminiApiKey();
  const ai = createGeminiClient(key);
  let lastError = null;
  const MAX_ATTEMPTS_PER_MODEL = 3;
  const BACKOFF_MS = [350, 900];
  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    const hasMoreModels = i < GEMINI_MODELS.length - 1;
    const config = {};
    if (options.temperature !== void 0) {
      config.temperature = options.temperature;
    }
    if (options.jsonMode) {
      config.responseMimeType = "application/json";
    }
    if (options.fast) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }
    let modelAttempt = 0;
    while (true) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: Object.keys(config).length > 0 ? config : void 0
        });
        const text = response.text ?? "";
        if (!text.trim()) {
          throw new Error(`Gemini returned empty text for model "${model}".`);
        }
        return { text, model };
      } catch (error) {
        const { err, status, shouldFallback } = formatGeminiError(error, key);
        lastError = err;
        modelAttempt += 1;
        const transient = isTransient(status, err.message);
        if (transient && modelAttempt < MAX_ATTEMPTS_PER_MODEL) {
          const waitMs = BACKOFF_MS[Math.min(modelAttempt - 1, BACKOFF_MS.length - 1)];
          console.info(
            `[gemini] Transient error on "${model}" (${status ?? "busy"}); retrying in ${waitMs}ms (attempt ${modelAttempt}/${MAX_ATTEMPTS_PER_MODEL}).`
          );
          await sleep(waitMs);
          continue;
        }
        if (hasMoreModels && (shouldFallback || transient)) {
          console.info(
            `[gemini] Switching from "${model}" to fallback model (${status ?? "busy"}).`
          );
          break;
        }
        throw err;
      }
    }
  }
  throw lastError ?? new Error("All Gemini fallback models failed.");
}
async function checkGeminiHealth() {
  const { text, model } = await callGeminiWithFallback(
    "Reply with the single word: OK",
    { fast: true, jsonMode: false }
  );
  return {
    ok: true,
    model,
    reply: text.trim()
  };
}
function parseGeminiJSON(rawText) {
  const stripped = rawText.replace(/```json|```/gi, "").trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const match = stripped.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
      }
    }
    throw new Error(
      `Failed to parse JSON from Gemini response. Raw text: ${rawText.slice(0, 500)}`
    );
  }
}
async function generateJSON(prompt, options = {}) {
  const { text } = await callGeminiWithFallback(prompt, {
    ...options,
    jsonMode: true
  });
  return parseGeminiJSON(text);
}

// server/lib/supabaseServer.ts
import { createClient } from "@supabase/supabase-js";
function isValidHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && !value.includes("your-project-id");
  } catch {
    return false;
  }
}
async function recordPageView(input) {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  const apiKey = serviceKey || anonKey;
  if (!isValidHttpUrl(supabaseUrl) || !apiKey) {
    return { ok: false, skipped: true };
  }
  const client = createClient(supabaseUrl, apiKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    global: !serviceKey && input.authHeader ? { headers: { Authorization: input.authHeader } } : void 0
  });
  const { error } = await client.from("page_views").insert({
    work_id: input.workId,
    viewer_id: input.viewerId,
    user_agent: input.userAgent,
    referrer: input.referrer
  });
  if (error) {
    return { ok: false };
  }
  return { ok: true };
}

// src/lib/ai/inspire.ts
import { z } from "zod";

// server/lib/mediaEnricher.ts
var SPOTIFY_TRACK_ID_REGEX = /^[A-Za-z0-9]{22}$/;
function normalizeWords(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 2);
}
function titlesRoughlyMatch(expectedTitle, candidateTitle) {
  const expected = normalizeWords(expectedTitle);
  const candidate = normalizeWords(candidateTitle);
  if (expected.length === 0 || candidate.length === 0) return false;
  const candidateSet = new Set(candidate);
  const overlap = expected.filter((w) => candidateSet.has(w));
  return overlap.length > 0;
}
async function verifySpotifyTrackId(trackId, expectedTitle) {
  if (!SPOTIFY_TRACK_ID_REGEX.test(trackId)) return false;
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      `https://open.spotify.com/track/${trackId}`
    )}`;
    const res = await fetch(oembedUrl, {
      signal: AbortSignal.timeout(2500),
      headers: { "User-Agent": "aistudio-build" }
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data?.title) return false;
    return titlesRoughlyMatch(expectedTitle, data.title);
  } catch {
    return false;
  }
}
function buildSpotifySearchUrl(title, artist) {
  return `https://open.spotify.com/search/${encodeURIComponent(
    `${title} ${artist}`.trim()
  )}`;
}
async function enrichSongRecommendations(rawSongs) {
  return Promise.all(
    rawSongs.map(async (song) => {
      const candidateId = song.spotify_id?.trim();
      const verifiedSpotifyId = candidateId && await verifySpotifyTrackId(candidateId, song.title) ? candidateId : void 0;
      const spotifySearchUrl = buildSpotifySearchUrl(song.title, song.artist);
      const spotifyUrl = verifiedSpotifyId ? `https://open.spotify.com/track/${verifiedSpotifyId}` : spotifySearchUrl;
      return {
        title: song.title,
        artist: song.artist,
        ...song.genre ? { genre: song.genre } : {},
        spotify_search_url: spotifySearchUrl,
        ...verifiedSpotifyId ? { spotify_id: verifiedSpotifyId } : {},
        spotify_url: spotifyUrl,
        ...song.reason ? { reason: song.reason } : {}
      };
    })
  );
}
function sanitizeGoodreadsUrl(rawUrl, title, author) {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "https:" && (parsed.hostname === "www.goodreads.com" || parsed.hostname === "goodreads.com")) {
        return rawUrl;
      }
    } catch {
    }
  }
  const q = author ? `${title} ${author}` : title;
  return `https://www.goodreads.com/search?q=${encodeURIComponent(q.trim())}`;
}
function sanitizeImdbUrl(rawUrl, title) {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "https:" && (parsed.hostname === "www.imdb.com" || parsed.hostname === "imdb.com")) {
        return rawUrl;
      }
    } catch {
    }
  }
  return `https://www.imdb.com/find?q=${encodeURIComponent(title.trim())}`;
}

// src/lib/ai/inspire.ts
var CATEGORY_MAP = {
  emotion: "Emotion",
  scene: "Scene",
  phrase: "Phrase",
  object: "Object"
};
var InspireRequestSchema = z.object({
  seed: z.string().trim().min(1, "Please share a seed, image, or phrase first.").max(500, "Please keep your seed under 500 characters."),
  category: z.string().trim().transform((val) => CATEGORY_MAP[val.toLowerCase()] ?? "Scene")
});
var HexColorSchema = z.string().trim().transform((value) => {
  const cleaned = value.startsWith("#") ? value : `#${value}`;
  return /^#[0-9A-Fa-f]{6}$/.test(cleaned) ? cleaned.toUpperCase() : "#8C624A";
});
var safeOptionalText = (fallback = "") => z.string().trim().nullish().transform((v) => v && v.length > 0 ? v : fallback);
var RawBookSchema = z.object({
  title: z.string().trim().min(1),
  author: safeOptionalText("Selected Author"),
  genre: safeOptionalText("Literary Fiction"),
  reason: z.string().trim().min(1),
  goodreads_url: z.string().trim().nullish().transform((v) => v || void 0)
});
var RawMovieSchema = z.object({
  title: z.string().trim().min(1),
  director: safeOptionalText("Selected Director"),
  year: z.union([z.number(), z.string(), z.null(), z.undefined()]).transform((val) => {
    if (typeof val === "number" && Number.isFinite(val)) {
      const rounded = Math.round(val);
      if (rounded >= 1895 && rounded <= 2035) return rounded;
    }
    if (typeof val === "string") {
      const match = val.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/);
      if (match) return Number(match[1]);
    }
    return 2e3;
  }),
  genre: safeOptionalText("Drama"),
  reason: z.string().trim().min(1),
  imdb_url: z.string().trim().nullish().transform((v) => v || void 0)
});
var RawSongSchema = z.object({
  title: z.string().trim().min(1),
  artist: z.string().trim().min(1),
  spotify_id: z.string().trim().nullish(),
  reason: z.string().trim().min(1)
});
var InspirationResponseSchema = z.object({
  writing_prompts: z.array(z.string().trim().min(1)).min(1).catch(["A quiet image to begin from."]),
  character_ideas: z.array(
    z.object({
      name: z.string().trim().min(1).catch("A young writer"),
      trait: z.string().trim().min(1).catch("observant and quietly brave"),
      conflict: z.string().trim().min(1).catch("wants to speak but fears being heard"),
      backstory: z.string().trim().nullish().transform((v) => v || void 0)
    })
  ).min(1).catch([{ name: "A young writer", trait: "observant and quietly brave", conflict: "wants to speak but fears being heard", backstory: void 0 }]),
  mood_palette: z.object({
    colors: z.array(HexColorSchema).min(1).catch(["#8C624A", "#C9A9A6", "#E8DCC4", "#2A2420"]),
    description: z.string().trim().min(1).catch("Warm, quiet, and a little wistful.")
  }),
  book_recommendations: z.array(RawBookSchema).nullish().transform((v) => v ?? []).catch([]),
  movie_recommendations: z.array(RawMovieSchema).nullish().transform((v) => v ?? []).catch([]),
  song_recommendations: z.array(RawSongSchema).nullish().transform((v) => v ?? []).catch([])
});
async function generateInspiration(seed, category) {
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
  * trait: Specific, nuanced personality traits with behavioral texture (e.g., "recklessly brave, acts before thinking and deflects vulnerability with dry humor" \u2014 never one-word traits like "brave").
  * conflict: Explicitly articulate BOTH their internal conflict and their external conflict in concrete detail.
  * backstory: A 2-3 sentence backstory that clearly explains their motivations and what brought them to this tension.
- mood_palette: 4 cohesive 6-digit hex colors (#RRGGBB) plus a brief sensory description.
- book_recommendations: 2 real, widely published books by real authors (with accurate title, author, literary genre, connection reason, and Goodreads search URL: https://www.goodreads.com/search?q={encoded_title_and_author}).
- movie_recommendations: 2 real, released films by real directors (with accurate title, director, release year as a 4-digit integer, genre, connection reason, and IMDb search URL: https://www.imdb.com/find?q={encoded_title}).
- song_recommendations: 2 real, released songs by real artists that fit the emotional atmosphere.
CRITICAL:
- NEVER invent fake book titles, fake authors, fake movies, or placeholder character names. Every book, film, and song MUST be a real work you are confident exists.
- For songs, include the exact 22-character Spotify track ID only if you are certain it is authentic; otherwise omit spotify_id.`;
  let parsed;
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await generateJSON(prompt, { temperature: 0.75 });
      parsed = InspirationResponseSchema.parse(rawJson);
      break;
    } catch (err) {
      lastError = err;
      if (attempt === 1) {
        throw err instanceof Error ? err : new Error("Unable to generate inspiration right now. Please try again.");
      }
    }
  }
  const resolvedParsed = parsed;
  const book_recommendations = resolvedParsed.book_recommendations.map((book) => ({
    title: book.title,
    author: book.author,
    genre: book.genre,
    reason: book.reason,
    goodreads_url: sanitizeGoodreadsUrl(book.goodreads_url, book.title, book.author)
  }));
  const movie_recommendations = resolvedParsed.movie_recommendations.map((movie) => ({
    title: movie.title,
    director: movie.director,
    year: movie.year,
    genre: movie.genre,
    reason: movie.reason,
    imdb_url: sanitizeImdbUrl(movie.imdb_url, movie.title)
  }));
  const song_recommendations = await enrichSongRecommendations(resolvedParsed.song_recommendations);
  return {
    writing_prompts: resolvedParsed.writing_prompts,
    character_ideas: resolvedParsed.character_ideas,
    mood_palette: resolvedParsed.mood_palette,
    book_recommendations,
    movie_recommendations,
    song_recommendations
  };
}

// src/lib/ai/analyze.ts
import { z as z2 } from "zod";
var AnalyzeRequestSchema = z2.object({
  content: z2.string().trim().min(10, "Write at least a few words before analyzing your draft.").max(2e4, "Please keep the excerpt under 20,000 characters."),
  title: z2.string().trim().max(200).optional(),
  content_type: z2.string().trim().max(40).optional()
});
var WritingAnalysisResponseSchema = z2.object({
  emotional_tone: z2.string().trim().min(1).catch("Reflective and quietly resonant"),
  primary_themes: z2.array(z2.string().trim().min(1)).min(1).max(8).catch(["Memory", "Time"]),
  imagery: z2.array(z2.string().trim().min(1)).min(1).max(8).catch(["Rain", "Light"]),
  memorable_lines: z2.array(z2.string().trim().min(1)).max(5).catch([]),
  constructive_feedback: z2.string().trim().min(1).catch("A gentle, evocative piece\u2014consider deepening one image to anchor the emotion.")
});
var MoodCaptionsRequestSchema = z2.object({
  text: z2.string().trim().max(2e4).optional(),
  tone: z2.string().trim().max(240).optional(),
  themes: z2.array(z2.string().trim().max(80)).max(10).optional(),
  title: z2.string().trim().max(200).optional(),
  excerpt: z2.string().trim().max(2500).optional()
}).refine(
  (val) => val.text && val.text.length >= 2 || val.tone && val.tone.length >= 2 || val.excerpt && val.excerpt.length >= 2,
  {
    message: "Please enter writing text or an emotional tone to analyze mood and recommend songs."
  }
);
var HashtagSchema = z2.string().trim().min(2).transform((tag) => {
  const cleaned = tag.replace(/[^a-zA-Z0-9_\u0900-\u0d7f]/g, "");
  return cleaned ? `#${cleaned}` : "#muselet";
});
var RecommendedTrackSchema = z2.string().trim().optional().default("window-rain").transform((val) => {
  const lower = val.toLowerCase();
  if (lower.includes("piano")) return "felt-piano";
  if (lower.includes("hearth") || lower.includes("fire") || lower.includes("crackle")) {
    return "hearth-crackles";
  }
  if (lower.includes("tide") || lower.includes("sea") || lower.includes("ocean")) {
    return "distant-tide";
  }
  return "window-rain";
});
var RawSongSchema2 = z2.object({
  title: z2.string().trim().min(1),
  artist: z2.string().trim().min(1),
  genre: z2.string().trim().optional().nullable(),
  spotify_search_url: z2.string().trim().optional().nullable(),
  spotify_id: z2.string().trim().optional().nullable(),
  reason: z2.string().trim().optional().nullable()
});
var MoodCaptionsResponseSchema = z2.object({
  mood: z2.string().trim().min(1).catch("Quiet & Reflective"),
  mood_tags: z2.array(z2.string().trim().min(1)).min(1).max(6).catch(["Reflective", "Quiet"]),
  songs: z2.array(RawSongSchema2).min(1).max(10).catch([]),
  captions: z2.object({
    short_minimalist: z2.string().trim().min(1),
    reflective_long: z2.string().trim().min(1),
    aesthetic_abstract: z2.string().trim().min(1)
  }).optional(),
  hashtags: z2.array(HashtagSchema).optional(),
  recommended_track: RecommendedTrackSchema
});
async function analyzeWriting(content, title, contentType) {
  const headerParts = [];
  if (title) headerParts.push(`Title: "${title}"`);
  if (contentType) headerParts.push(`Form: ${contentType}`);
  const prompt = [
    'Analyze this literary text. Return ONLY valid JSON with this structure: { "emotional_tone": string, "primary_themes": string[], "imagery": string[], "memorable_lines": string[], "constructive_feedback": string }.',
    "Guidelines:",
    '- emotional_tone: A nuanced, evocative 3-to-7 word phrase capturing the inner emotional atmosphere (e.g., "Quiet nostalgia under late autumn rain").',
    "- primary_themes: 3 to 5 concise thematic tags (1-3 words each).",
    "- imagery: 3 to 6 concrete sensory motifs or objects found in the piece (1-3 words each).",
    "- memorable_lines: 1 to 3 standout verbatim lines or sentences taken directly from the provided text (do not invent or alter words).",
    "- constructive_feedback: 2 to 3 gentle, supportive craft reflections highlighting what works and one subtle area to deepen, respecting the writer\u2019s voice.",
    headerParts.length > 0 ? headerParts.join(" \xB7 ") : null,
    "--- TEXT ---",
    content
  ].filter(Boolean).join("\n");
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await generateJSON(prompt, { temperature: 0.4 });
      return WritingAnalysisResponseSchema.parse(rawJson);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Unable to analyze this draft right now. Please try again.");
}
async function generateMoodCaptions(params) {
  const userTextParts = [];
  if (params.title) userTextParts.push(`Title: "${params.title}"`);
  if (params.tone) userTextParts.push(`Tone: ${params.tone}`);
  if (params.themes && params.themes.length > 0) {
    userTextParts.push(`Themes: ${params.themes.join(", ")}`);
  }
  const bodyText = params.text?.trim() || params.excerpt?.trim() || "";
  if (bodyText) {
    userTextParts.push(bodyText);
  }
  const userText = userTextParts.join("\n");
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
      "spotify_id": string (optional \u2014 ONLY include the real 22-character Spotify track ID if you know it with 100% certainty; otherwise omit),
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
  let parsed;
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rawJson = await generateJSON(moodPrompt, { temperature: 0.6 });
      parsed = MoodCaptionsResponseSchema.parse(rawJson);
      break;
    } catch (err) {
      lastError = err;
      if (attempt === 1) {
        throw err instanceof Error ? err : new Error("Unable to generate mood recommendations right now. Please try again.");
      }
    }
  }
  const resolvedParsed = parsed;
  const songs = await enrichSongRecommendations(resolvedParsed.songs);
  const fallbackTone = resolvedParsed.mood || params.tone || "Quiet & Reflective";
  const captions = resolvedParsed.captions ?? {
    short_minimalist: `Held in a ${fallbackTone.toLowerCase()} stillness.`,
    reflective_long: `Written inside a ${fallbackTone.toLowerCase()} hour\u2014words meant to be read slowly, with a quiet soundtrack nearby.`,
    aesthetic_abstract: `Ink on paper,
quiet weather outside the glass.`
  };
  const hashtags = resolvedParsed.hashtags && resolvedParsed.hashtags.length > 0 ? resolvedParsed.hashtags : ["#muselet", "#literary", "#poetrycommunity", "#amwriting", "#slowreading"];
  return {
    mood: resolvedParsed.mood,
    mood_tags: resolvedParsed.mood_tags.slice(0, 4),
    captions,
    hashtags,
    recommended_track: resolvedParsed.recommended_track,
    songs
  };
}

// src/lib/ai/splitSlides.ts
import { z as z3 } from "zod";
var SplitSlidesRequestSchema = z3.object({
  text: z3.string().trim().min(5, "Please provide text to split into carousel slides.").max(25e3, "Text excerpt is too long to split."),
  title: z3.string().trim().max(200).optional(),
  contentType: z3.enum(["poem", "story", "quote", "note"]).optional(),
  authorName: z3.string().trim().max(100).optional(),
  authorHandle: z3.string().trim().max(60).optional()
});
var SlideItemSchema = z3.object({
  type: z3.enum(["cover", "content", "closing", "signature"]).catch("content"),
  text: z3.string().trim().min(1).catch(""),
  title: z3.string().trim().optional(),
  layout: z3.enum(["centered", "left", "justified", "poetry-stanza"]).default("poetry-stanza").catch("poetry-stanza")
});
var SplitSlidesResponseSchema = z3.object({
  slides: z3.array(SlideItemSchema).min(1).max(20)
});
function localHeuristicSplit(params) {
  const title = params.title?.trim() || "Untitled";
  const authorName = params.authorName?.trim() || "Muselet Writer";
  const authorHandle = params.authorHandle?.trim() || "@muselet";
  const rawText = params.text.trim();
  const blocks = rawText.split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean);
  const slides = [];
  const firstBlock = blocks[0] || "";
  const firstLine = firstBlock.split("\n")[0] || "";
  slides.push({
    type: "cover",
    title,
    text: firstLine ? `\u201C${firstLine.slice(0, 90)}\u201D` : title,
    layout: "centered"
  });
  if (blocks.length <= 1) {
    const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
    const chunkSize = Math.max(2, Math.ceil(lines.length / 4));
    for (let i = 0; i < lines.length; i += chunkSize) {
      const slice = lines.slice(i, i + chunkSize).join("\n");
      slides.push({
        type: "content",
        text: slice,
        layout: "poetry-stanza"
      });
    }
  } else {
    for (const block of blocks) {
      slides.push({
        type: "content",
        text: block,
        layout: params.contentType === "story" ? "left" : "poetry-stanza"
      });
    }
  }
  slides.push({
    type: "signature",
    title,
    text: `Written by ${authorName}
${authorHandle}`,
    layout: "centered"
  });
  return { slides };
}
async function splitTextIntoSlides(params) {
  const isPoem = params.contentType === "poem" || !params.contentType;
  const targetCountRange = isPoem ? "5-8 slides" : "6-10 slides";
  const prompt = [
    "Act as an expert literary editor formatting a manuscript into an Instagram carousel spread.",
    `Text title: "${params.title || "Untitled"}"`,
    `Form: ${params.contentType || "poem"}`,
    `Author: ${params.authorName || "Writer"}`,
    `Aim for ${targetCountRange}.`,
    "CRITICAL GUIDELINES:",
    "- Respect stanza and paragraph breaks.",
    "- NEVER cut a sentence or poetic line awkwardly across slides.",
    "- Preserve exact Indian language scripts (Devanagari, Telugu, Tamil, Malayalam) verbatim without altering vowel signs, conjuncts, or words.",
    '- First slide should be of type "cover" with the piece title or opening hook.',
    '- Middle slides should be of type "content" containing natural stanzas or readable paragraphs.',
    '- Final slide should be of type "signature" or "closing" crediting the piece.',
    "Return ONLY valid JSON matching this exact structure:",
    '{ "slides": [{ "type": "cover" | "content" | "closing" | "signature", "text": string, "title": string (optional), "layout": "centered" | "left" | "justified" | "poetry-stanza" }] }',
    "--- TEXT TO SPLIT ---",
    params.text
  ].join("\n");
  try {
    const rawJson = await generateJSON(prompt, { temperature: 0.2 });
    return SplitSlidesResponseSchema.parse(rawJson);
  } catch (error) {
    console.warn("[splitSlides] Gemini split failed, using smart local heuristic splitter:", error);
    return localHeuristicSplit(params);
  }
}

// server/app.ts
var LogViewSchema = z4.object({
  work_id: z4.string().uuid("Invalid work_id"),
  viewer_id: z4.string().uuid().nullable().optional(),
  referrer: z4.string().max(1024).nullable().optional()
});
var cache = /* @__PURE__ */ new Map();
function getCachedOrCompute(key, computeFn) {
  if (cache.has(key)) {
    return Promise.resolve(cache.get(key));
  }
  return computeFn().then((result) => {
    cache.set(key, result);
    setTimeout(() => {
      cache.delete(key);
    }, 6e5);
    return result;
  });
}
function createRateLimiter(maxRequests, windowMs = 6e4, message = "Too many requests. Please slow down.") {
  const hits = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    if (!hits.has(ip)) hits.set(ip, []);
    const requests = hits.get(ip).filter((time) => now - time < windowMs);
    if (requests.length >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }
    requests.push(now);
    hits.set(ip, requests);
    next();
  };
}
var rateLimiter = createRateLimiter(25, 6e4);
function extractErrorMessage(err) {
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}
function handleAiRouteError(err, res) {
  const msg = extractErrorMessage(err);
  console.error("[AI Route Error]", err);
  if (/429|rate limit|busy|overwhelmed|quota|RESOURCE_EXHAUSTED|502|503|504/i.test(msg)) {
    res.status(503).json({
      error: "AI_BUSY",
      message: "Our muse is currently overwhelmed. Please try again in 30 seconds."
    });
  } else {
    res.status(500).json({ error: msg, message: msg });
  }
}
function createApiApp() {
  const app2 = express();
  app2.use(express.json({ limit: "100kb" }));
  app2.get("/api/ai-health", async (_req, res) => {
    try {
      const health = await checkGeminiHealth();
      res.status(200).json({ ok: true, model: health.model });
    } catch (err) {
      console.error("[/api/ai-health]", err);
      res.status(500).json({
        ok: false,
        error: extractErrorMessage(err)
      });
    }
  });
  app2.post("/api/inspire", rateLimiter, async (req, res) => {
    try {
      const validation = InspireRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error: validation.error.issues[0]?.message || "Invalid inspiration request payload."
        });
        return;
      }
      const cacheKey = `inspire:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(
        cacheKey,
        () => generateInspiration(validation.data.seed, validation.data.category)
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  });
  app2.post("/api/analyze", rateLimiter, async (req, res) => {
    try {
      const validation = AnalyzeRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error: validation.error.issues[0]?.message || "Please provide draft text to analyze."
        });
        return;
      }
      const cacheKey = `analyze:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(
        cacheKey,
        () => analyzeWriting(
          validation.data.content,
          validation.data.title,
          validation.data.content_type
        )
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  });
  const handleMoodRequest = async (req, res) => {
    try {
      const validation = MoodCaptionsRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error: validation.error.issues[0]?.message || "Please provide a tone to generate mood recommendations."
        });
        return;
      }
      const cacheKey = `mood:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(
        cacheKey,
        () => generateMoodCaptions(validation.data)
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  };
  app2.post("/api/mood", rateLimiter, handleMoodRequest);
  app2.post("/api/mood-captions", rateLimiter, handleMoodRequest);
  app2.post("/api/split-slides", rateLimiter, async (req, res) => {
    try {
      const validation = SplitSlidesRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error: validation.error.issues[0]?.message || "Please provide valid manuscript text to split."
        });
        return;
      }
      const cacheKey = `split:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(
        cacheKey,
        () => splitTextIntoSlides(validation.data)
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  });
  app2.post("/api/log-view", async (req, res) => {
    try {
      const validation = LogViewSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({ ok: false });
        return;
      }
      const result = await recordPageView({
        workId: validation.data.work_id,
        viewerId: validation.data.viewer_id ?? null,
        userAgent: (req.get("user-agent") ?? "").slice(0, 512) || null,
        referrer: (validation.data.referrer ?? req.get("referer") ?? "").slice(0, 1024) || null,
        authHeader: req.get("authorization")
      });
      res.status(200).json({ ok: result.ok });
    } catch {
      res.status(200).json({ ok: false });
    }
  });
  return app2;
}
var app = createApiApp();
var app_default = app;
export {
  createApiApp,
  app_default as default
};
