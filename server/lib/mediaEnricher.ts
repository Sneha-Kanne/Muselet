import type { SongRecommendation } from '../../src/types/muselet';

const SPOTIFY_TRACK_ID_REGEX = /^[A-Za-z0-9]{22}$/;

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function titlesRoughlyMatch(expectedTitle: string, candidateTitle: string): boolean {
  const expected = normalizeWords(expectedTitle);
  const candidate = normalizeWords(candidateTitle);
  if (expected.length === 0 || candidate.length === 0) return false;
  const candidateSet = new Set(candidate);
  const overlap = expected.filter((w) => candidateSet.has(w));
  return overlap.length > 0;
}

async function verifySpotifyTrackId(
  trackId: string,
  expectedTitle: string
): Promise<boolean> {
  if (!SPOTIFY_TRACK_ID_REGEX.test(trackId)) return false;
  try {
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      `https://open.spotify.com/track/${trackId}`
    )}`;
    const res = await fetch(oembedUrl, {
      signal: AbortSignal.timeout(2500),
      headers: { 'User-Agent': 'aistudio-build' },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { title?: string };
    if (!data?.title) return false;
    return titlesRoughlyMatch(expectedTitle, data.title);
  } catch {
    return false;
  }
}

export function buildSpotifySearchUrl(title: string, artist: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(
    `${title} ${artist}`.trim()
  )}`;
}

export async function enrichSongRecommendations(
  rawSongs: Array<{
    title: string;
    artist: string;
    genre?: string | null;
    spotify_id?: string | null;
    spotify_search_url?: string | null;
    reason?: string | null;
  }>
): Promise<SongRecommendation[]> {
  return Promise.all(
    rawSongs.map(async (song) => {
      const candidateId = song.spotify_id?.trim();
      const verifiedSpotifyId =
        candidateId && (await verifySpotifyTrackId(candidateId, song.title))
          ? candidateId
          : undefined;

      const spotifySearchUrl = buildSpotifySearchUrl(song.title, song.artist);
      const spotifyUrl = verifiedSpotifyId
        ? `https://open.spotify.com/track/${verifiedSpotifyId}`
        : spotifySearchUrl;

      return {
        title: song.title,
        artist: song.artist,
        ...(song.genre ? { genre: song.genre } : {}),
        spotify_search_url: spotifySearchUrl,
        ...(verifiedSpotifyId ? { spotify_id: verifiedSpotifyId } : {}),
        spotify_url: spotifyUrl,
        ...(song.reason ? { reason: song.reason } : {}),
      };
    })
  );
}

export function sanitizeGoodreadsUrl(rawUrl: string | undefined, title: string, author?: string): string {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'www.goodreads.com' || parsed.hostname === 'goodreads.com')
      ) {
        return rawUrl;
      }
    } catch {
      // Fall back to search URL
    }
  }
  const q = author ? `${title} ${author}` : title;
  return `https://www.goodreads.com/search?q=${encodeURIComponent(q.trim())}`;
}

export function sanitizeImdbUrl(rawUrl: string | undefined, title: string): string {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'www.imdb.com' || parsed.hostname === 'imdb.com')
      ) {
        return rawUrl;
      }
    } catch {
      // Fall back to search URL
    }
  }
  return `https://www.imdb.com/find?q=${encodeURIComponent(title.trim())}`;
}
