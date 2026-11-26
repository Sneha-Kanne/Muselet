import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Highlighter,
  Music2,
  Pause,
  Play,
  Quote,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { QuoteCardModal } from '@/src/components/features/reading/QuoteCardModal';
import { Button } from '@/src/components/ui/Button';
import { LiterarySkeleton } from '@/src/components/ui/Skeleton';
import { useAuth } from '@/src/hooks/useAuth';
import { AMBIENT_TRACKS, createAmbientTrackUrl } from '@/src/lib/audio/ambientTracks';
import {
  extractReadingSpotifyTrack,
  resolveReadingAudioTrackId,
  resolveStoredTheme,
} from '@/src/lib/reading/themes';
import { supabase } from '@/src/lib/supabase/client';
import type { ProfileRow, PublishedWorkRow } from '@/src/lib/supabase/database.types';

interface PublicReadingPageProps {
  isDark?: boolean;
  onToggleTheme?: () => void;
  onNotify?: (message: string) => void;
}

interface SelectionMenuState {
  text: string;
  top: number;
  left: number;
}

interface TextSegment {
  text: string;
  highlighted: boolean;
}

function getLocalHighlightsKey(workId: string): string {
  return `muselet-highlights-${workId}`;
}

function loadLocalHighlights(workId: string): string[] {
  try {
    const raw = window.localStorage.getItem(getLocalHighlightsKey(workId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

function persistLocalHighlights(workId: string, items: string[]): void {
  try {
    window.localStorage.setItem(getLocalHighlightsKey(workId), JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function buildHighlightedSegments(
  content: string,
  highlights: readonly string[]
): TextSegment[] {
  if (!content) return [{ text: '', highlighted: false }];

  const unique = Array.from(
    new Set(highlights.map((h) => h.trim()).filter((h) => h.length >= 2))
  ).sort((a, b) => b.length - a.length);

  if (unique.length === 0) {
    return [{ text: content, highlighted: false }];
  }

  const ranges: Array<{ start: number; end: number }> = [];

  for (const snippet of unique) {
    let searchFrom = 0;
    while (searchFrom < content.length) {
      const idx = content.indexOf(snippet, searchFrom);
      if (idx === -1) break;
      const candidateEnd = idx + snippet.length;
      const overlaps = ranges.some(
        (r) => idx < r.end && candidateEnd > r.start
      );
      if (!overlaps) {
        ranges.push({ start: idx, end: candidateEnd });
      }
      searchFrom = candidateEnd;
    }
  }

  if (ranges.length === 0) {
    return [{ text: content, highlighted: false }];
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start > cursor) {
      segments.push({
        text: content.slice(cursor, range.start),
        highlighted: false,
      });
    }
    segments.push({
      text: content.slice(range.start, range.end),
      highlighted: true,
    });
    cursor = range.end;
  }

  if (cursor < content.length) {
    segments.push({
      text: content.slice(cursor),
      highlighted: false,
    });
  }

  return segments;
}

export function PublicReadingPage({ onNotify }: PublicReadingPageProps) {
  const { username = '', slug = '' } = useParams<{
    username: string;
    slug: string;
  }>();
  const cleanUsername = username.replace(/^@/, '').toLowerCase();
  const { user } = useAuth();

  const [author, setAuthor] = useState<ProfileRow | null>(null);
  const [work, setWork] = useState<PublishedWorkRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Highlights & selection state
  const [highlights, setHighlights] = useState<string[]>([]);
  const [selectionMenu, setSelectionMenu] = useState<SelectionMenuState | null>(null);
  const [quoteModalText, setQuoteModalText] = useState<string | null>(null);
  const [savingHighlight, setSavingHighlight] = useState(false);

  // Ambient audio player state
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);

  // Corner Spotify Soundtrack widget state
  const [spotifyPlaying, setSpotifyPlaying] = useState(false);
  const [showSpotifyEmbed, setShowSpotifyEmbed] = useState(false);
  const spotifyAudioRef = useRef<HTMLAudioElement | null>(null);

  const articleBodyRef = useRef<HTMLDivElement | null>(null);
  const loggedWorkIdRef = useRef<string | null>(null);

  // Load author, published work, and existing highlights
  useEffect(() => {
    const client = supabase;
    if (!client || !cleanUsername || !slug) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const loadWork = async () => {
      setLoading(true);
      setSelectionMenu(null);
      try {
        const { data: profileData } = await client
          .from('profiles')
          .select('*')
          .eq('username', cleanUsername)
          .maybeSingle();

        if (!isMounted || !profileData) {
          setAuthor(null);
          setWork(null);
          return;
        }

        const { data: workData } = await client
          .from('published_works')
          .select('*')
          .eq('user_id', profileData.id)
          .eq('slug', slug)
          .maybeSingle();

        if (!isMounted) return;

        // Guard private works client-side in addition to RLS
        if (!workData || (workData.visibility === 'private' && user?.id !== profileData.id)) {
          setAuthor(profileData);
          setWork(null);
          return;
        }

        setAuthor(profileData);
        setWork(workData);

        const localItems = loadLocalHighlights(workData.id);
        const { data: dbHighlights } = await client
          .from('line_highlights')
          .select('line_text')
          .eq('work_id', workData.id)
          .order('created_at', { ascending: true });

        if (!isMounted) return;
        const dbItems = (dbHighlights ?? []).map((row) => row.line_text);
        const merged = Array.from(new Set([...localItems, ...dbItems]));
        setHighlights(merged);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadWork();

    return () => {
      isMounted = false;
    };
  }, [cleanUsername, slug, user?.id]);

  // Silent view tracking
  useEffect(() => {
    if (!work?.id || loggedWorkIdRef.current === work.id) return;
    loggedWorkIdRef.current = work.id;

    void fetch('/api/log-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        work_id: work.id,
        viewer_id: user?.id ?? null,
        referrer: typeof document !== 'undefined' && document.referrer ? document.referrer : null,
      }),
    }).catch(() => {
      // Silent telemetry never surfaces errors to readers
    });
  }, [work?.id, user?.id]);

  // Reading scroll progress bar
  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setScrollProgress(scrollTop > 0 ? 100 : 0);
        return;
      }
      const pct = Math.min(100, Math.max(0, (scrollTop / scrollable) * 100));
      setScrollProgress(pct);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [work?.id]);

  // Ambient audio lifecycle
  const audioTrackId = useMemo(
    () => resolveReadingAudioTrackId(work?.ambient_audio),
    [work?.ambient_audio]
  );

  const audioTrackMeta = useMemo(
    () => AMBIENT_TRACKS.find((t) => t.id === audioTrackId) ?? null,
    [audioTrackId]
  );

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (audioObjectUrlRef.current) {
        URL.revokeObjectURL(audioObjectUrlRef.current);
        audioObjectUrlRef.current = null;
      }
      setAudioPlaying(false);
    };
  }, [audioTrackId]);

  const handleToggleAmbientAudio = async () => {
    if (!audioTrackId) return;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
      audioRef.current.volume = 0.48;
    }

    if (!audioObjectUrlRef.current) {
      audioObjectUrlRef.current = createAmbientTrackUrl(audioTrackId);
      audioRef.current.src = audioObjectUrlRef.current;
    }

    if (audioPlaying) {
      audioRef.current.pause();
      setAudioPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setAudioPlaying(true);
      } catch {
        setAudioPlaying(false);
      }
    }
  };

  const handleToggleMute = () => {
    if (!audioRef.current) return;
    const nextMuted = !audioMuted;
    audioRef.current.muted = nextMuted;
    setAudioMuted(nextMuted);
  };

  const spotifyTrack = useMemo(
    () => extractReadingSpotifyTrack(work?.theme),
    [work?.theme]
  );

  useEffect(() => {
    const spAudio = spotifyAudioRef.current;
    return () => {
      if (spAudio) {
        spAudio.pause();
        spAudio.removeAttribute('src');
      }
      setSpotifyPlaying(false);
    };
  }, [spotifyTrack?.id]);

  const handleToggleSpotifyPreview = async () => {
    if (!spotifyTrack) return;
    if (!spotifyTrack.preview_url) {
      setShowSpotifyEmbed((prev) => !prev);
      return;
    }

    const spAudio = spotifyAudioRef.current;
    if (!spAudio) return;

    if (spotifyPlaying) {
      spAudio.pause();
      setSpotifyPlaying(false);
      return;
    }

    if (audioPlaying && audioRef.current) {
      audioRef.current.pause();
      setAudioPlaying(false);
    }

    try {
      spAudio.volume = 0.65;
      await spAudio.play();
      setSpotifyPlaying(true);
    } catch {
      setSpotifyPlaying(false);
    }
  };

  // Text selection detection inside the manuscript body
  const handleEvaluateSelection = useCallback(() => {
    const container = articleBodyRef.current;
    if (!container) {
      setSelectionMenu(null);
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setSelectionMenu(null);
      return;
    }

    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setSelectionMenu(null);
      return;
    }

    const selectedText = selection.toString().trim();
    if (selectedText.length < 2) {
      setSelectionMenu(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setSelectionMenu(null);
      return;
    }

    const menuHalfWidth = Math.min(152, Math.floor((window.innerWidth - 24) / 2));
    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.min(
      window.innerWidth - menuHalfWidth - 12,
      Math.max(menuHalfWidth + 12, centerX)
    );
    const top = Math.max(68, Math.min(window.innerHeight - 24, rect.top - 12));

    setSelectionMenu({
      text: selectedText,
      top,
      left: clampedLeft,
    });
  }, []);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-selection-popover="true"]')) {
        return;
      }
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        setSelectionMenu(null);
      }
    };

    const handleScroll = () => {
      setSelectionMenu(null);
    };

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleSaveHighlight = async () => {
    if (!selectionMenu || !work || savingHighlight) return;
    const lineText = selectionMenu.text.slice(0, 1200);
    const previousHighlights = highlights;
    const nextList = Array.from(new Set([...highlights, lineText]));

    setSavingHighlight(true);
    setHighlights(nextList);
    persistLocalHighlights(work.id, nextList);

    try {
      if (supabase) {
        const { error } = await supabase.from('line_highlights').insert({
          work_id: work.id,
          viewer_id: user?.id ?? null,
          line_text: lineText,
        });
        if (error) {
          throw error;
        }
      }

      window.getSelection()?.removeAllRanges();
      setSelectionMenu(null);
      onNotify?.('Passage highlighted');
    } catch (err) {
      console.error('[PublicReadingPage] Failed to save highlight:', err);
      // Roll back optimistic highlight
      setHighlights(previousHighlights);
      persistLocalHighlights(work.id, previousHighlights);
      const msg = err instanceof Error ? err.message : 'Unable to save highlight.';
      onNotify?.(`Highlight failed: ${msg}`);
    } finally {
      setSavingHighlight(false);
    }
  };

  const handleOpenQuoteCard = () => {
    if (!selectionMenu) return;
    setQuoteModalText(selectionMenu.text);
    window.getSelection()?.removeAllRanges();
    setSelectionMenu(null);
  };

  const theme = useMemo(() => resolveStoredTheme(work?.theme), [work?.theme]);

  const bodySegments = useMemo(
    () => buildHighlightedSegments(work?.content ?? '', highlights),
    [work?.content, highlights]
  );

  const authorDisplayName = author?.display_name || `@${cleanUsername}`;

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: theme.background,
        color: theme.textColor,
      }}
    >
      {/* Top Reading Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-40 h-[2.5px] pointer-events-none"
        style={{ backgroundColor: theme.borderColor }}
      >
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{
            width: `${scrollProgress}%`,
            backgroundColor: theme.accentColor,
          }}
        />
      </div>

      {/* Minimal Header */}
      <header className="mx-auto max-w-[780px] px-6 pt-8 pb-6 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs transition-opacity hover:opacity-75"
          style={{ color: theme.secondaryColor }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Muselet</span>
        </Link>

        {author ? (
          <Link
            to={`/${author.username}`}
            className="text-xs transition-opacity hover:opacity-75"
            style={{ color: theme.mutedColor }}
          >
            @{author.username}
          </Link>
        ) : null}
      </header>

      {/* Main Centered Literary Column (max-width 65ch) */}
      <main className="mx-auto max-w-[65ch] px-6 pt-8 pb-28 md:pt-14 md:pb-36">
        {loading ? (
          <LiterarySkeleton lines={10} />
        ) : !work || !author ? (
          <div
            className="border rounded-sm p-8 md:p-12 space-y-4"
            style={{
              borderColor: theme.borderColor,
              backgroundColor: theme.surface,
            }}
          >
            <p className="text-xs" style={{ color: theme.mutedColor }}>
              /read/@{cleanUsername}/{slug}
            </p>
            <h1 className="font-display text-3xl">Reading page not found</h1>
            <p className="font-literary text-sm leading-relaxed" style={{ color: theme.secondaryColor }}>
              This published piece is private or has not been published yet.
            </p>
            <div className="pt-2">
              <Link to="/">
                <Button variant="outline" size="sm">
                  Return to Muselet
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <article className="space-y-10">
            <header
              className="space-y-4 pb-8 border-b"
              style={{ borderColor: theme.borderColor }}
            >
              <div
                className="flex flex-wrap items-center gap-2 text-xs capitalize"
                style={{ color: theme.mutedColor }}
              >
                <span>{work.content_type}</span>
                <span aria-hidden="true">·</span>
                <Link
                  to={`/${author.username}`}
                  className="underline underline-offset-4 transition-opacity hover:opacity-80"
                  style={{ color: theme.secondaryColor }}
                >
                  {authorDisplayName}
                </Link>
              </div>

              <h1 className="font-display text-4xl md:text-5xl leading-[1.15] tracking-tight text-balance">
                {work.title}
              </h1>

              <p className="text-[11px]" style={{ color: theme.mutedColor }}>
                Select any line to highlight or create a shareable quote card
              </p>
            </header>

            <div
              ref={articleBodyRef}
              onMouseUp={handleEvaluateSelection}
              onTouchEnd={handleEvaluateSelection}
              className="whitespace-pre-wrap select-text selection:bg-[#B07D85]/35"
              style={{
                fontFamily: theme.fontFamily,
                fontSize: work.content_type === 'poem' ? '1.22rem' : '1.15rem',
                lineHeight: work.content_type === 'poem' ? 1.95 : 1.85,
              }}
            >
              {bodySegments.map((segment, index) =>
                segment.highlighted ? (
                  <mark
                    key={index}
                    className="rounded-[2px] px-0.5 py-0.5"
                    style={{
                      backgroundColor: theme.highlightBg,
                      color: 'inherit',
                    }}
                  >
                    {segment.text}
                  </mark>
                ) : (
                  <React.Fragment key={index}>{segment.text}</React.Fragment>
                )
              )}
            </div>

            <footer
              className="pt-10 mt-14 border-t flex flex-wrap items-center justify-between gap-4 text-xs"
              style={{
                borderColor: theme.borderColor,
                color: theme.mutedColor,
              }}
            >
              <span>
                Written by{' '}
                <Link
                  to={`/${author.username}`}
                  className="underline underline-offset-4 hover:opacity-80"
                  style={{ color: theme.textColor }}
                >
                  {authorDisplayName}
                </Link>
              </span>
              <span className="font-display tracking-wide">Muselet</span>
            </footer>
          </article>
        )}
      </main>

      {/* Floating Selection Popover (Highlight & Create Quote Card) */}
      {selectionMenu ? (
        <div
          data-selection-popover="true"
          role="toolbar"
          aria-label="Reader text actions"
          style={{
            position: 'fixed',
            top: selectionMenu.top,
            left: selectionMenu.left,
            transform: 'translate(-50%, -100%)',
            backgroundColor: theme.isDark ? '#241D20' : '#1E1719',
            color: '#F6EFF0',
          }}
          className="z-50 flex items-center gap-1 px-2 py-1 rounded-xl shadow-xl border border-white/10 max-w-[calc(100vw-24px)]"
        >
          <button
            type="button"
            disabled={savingHighlight}
            onClick={() => void handleSaveHighlight()}
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Highlighter className="w-3.5 h-3.5 text-[#D6A2AA]" />
            <span>{savingHighlight ? 'Saving...' : 'Highlight'}</span>
          </button>

          <span aria-hidden="true" className="w-px h-4 bg-white/15" />

          <button
            type="button"
            onClick={handleOpenQuoteCard}
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Quote className="w-3.5 h-3.5 text-[#C88F98]" />
            <span>Create Quote Card</span>
          </button>
        </div>
      ) : null}

      {/* Minimal Floating Ambient Audio Player */}
      {work && audioTrackMeta ? (
        <div
          className="fixed bottom-6 right-6 z-30 flex items-center gap-1 px-3 rounded-full border shadow-lg backdrop-blur-sm min-h-[44px] sm:min-h-[38px]"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.borderColor,
            color: theme.textColor,
          }}
        >
          <button
            type="button"
            onClick={() => void handleToggleAmbientAudio()}
            className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-2 px-1 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            {audioPlaying ? (
              <Pause className="w-3.5 h-3.5" style={{ color: theme.accentColor }} />
            ) : (
              <Play className="w-3.5 h-3.5" style={{ color: theme.accentColor }} />
            )}
            <span>
              {audioPlaying ? `Playing · ${audioTrackMeta.title}` : 'Play Ambient Sound'}
            </span>
          </button>

          {audioPlaying ? (
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={audioMuted ? 'Unmute ambient sound' : 'Mute ambient sound'}
              className="min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] inline-flex items-center justify-center rounded-full hover:opacity-75 transition-opacity cursor-pointer"
              style={{ color: theme.mutedColor }}
            >
              {audioMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Corner Spotify Soundtrack Widget for Readers */}
      {work && spotifyTrack ? (
        <aside
          aria-label="Reading Soundtrack"
          className="fixed bottom-6 left-6 z-30 max-w-[300px] rounded-xl border shadow-lg backdrop-blur-sm p-3 space-y-2.5"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.borderColor,
            color: theme.textColor,
          }}
        >
          {spotifyTrack.preview_url ? (
            <audio
              ref={spotifyAudioRef}
              src={spotifyTrack.preview_url}
              preload="none"
              onEnded={() => setSpotifyPlaying(false)}
            />
          ) : null}

          <div className="flex items-center gap-2.5">
            {spotifyTrack.image_url ? (
              <img
                src={spotifyTrack.image_url}
                alt={spotifyTrack.title}
                className="w-10 h-10 rounded-md object-cover shrink-0"
              />
            ) : (
              <div
                className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
                style={{ backgroundColor: theme.background }}
              >
                <Music2 className="w-4 h-4 text-[#1DB954]" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#1DB954]">
                Soundtrack
              </p>
              <p className="text-xs font-medium truncate">{spotifyTrack.title}</p>
              <p className="text-[11px] truncate" style={{ color: theme.secondaryColor }}>
                {spotifyTrack.artist}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleToggleSpotifyPreview()}
              aria-label={
                spotifyTrack.preview_url
                  ? spotifyPlaying
                    ? `Pause ${spotifyTrack.title} preview`
                    : `Play 30-second preview of ${spotifyTrack.title}`
                  : showSpotifyEmbed
                    ? 'Hide Spotify player'
                    : 'Show Spotify player'
              }
              style={{ backgroundColor: '#1DB954' }}
              className="w-8 h-8 rounded-full text-white flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90"
            >
              {spotifyPlaying ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 translate-x-0.5" />
              )}
            </button>
          </div>

          {showSpotifyEmbed && (
            <div className="rounded-lg overflow-hidden border" style={{ borderColor: theme.borderColor }}>
              <iframe
                title={`${spotifyTrack.title} on Spotify`}
                src={spotifyTrack.embed_url}
                width="100%"
                height={spotifyTrack.kind === 'playlist' ? '152' : '80'}
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            </div>
          )}

          <div
            className="flex items-center justify-between gap-2 pt-1.5 border-t text-[11px]"
            style={{ borderColor: theme.borderColor }}
          >
            <span style={{ color: theme.mutedColor }}>
              {spotifyTrack.preview_url ? '30s preview' : 'Spotify player'}
            </span>
            <a
              href={spotifyTrack.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1DB954] hover:underline"
            >
              <span>Open in Spotify</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </aside>
      ) : null}

      {/* Shareable Quote Card Modal */}
      {work && author ? (
        <QuoteCardModal
          isOpen={Boolean(quoteModalText)}
          quoteText={quoteModalText ?? ''}
          workId={work.id}
          workSlug={work.slug}
          workTitle={work.title}
          authorName={authorDisplayName}
          authorHandle={author.username}
          viewerId={user?.id ?? null}
          onClose={() => setQuoteModalText(null)}
          onNotify={onNotify}
        />
      ) : null}
    </div>
  );
}
