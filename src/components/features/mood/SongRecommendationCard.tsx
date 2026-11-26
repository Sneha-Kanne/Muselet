import React from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Music,
  Play,
} from 'lucide-react';
import type { SongRecommendation } from '@/src/types/muselet';
import { cn } from '@/src/lib/utils/cn';

interface SongRecommendationCardProps {
  song: SongRecommendation;
  isSaved?: boolean;
  isSaving?: boolean;
  onSave?: () => void;
}

export function SongRecommendationCard({
  song,
  isSaved = false,
  isSaving = false,
  onSave,
}: SongRecommendationCardProps) {
  const spotifyHref =
    song.spotify_search_url ||
    (song.spotify_id
      ? `https://open.spotify.com/track/${song.spotify_id}`
      : song.spotify_url ||
        `https://open.spotify.com/search/${encodeURIComponent(
          `${song.title} ${song.artist}`.trim()
        )}`);

  return (
    <article className="border border-[var(--border)] hover:border-[var(--accent-primary)]/60 bg-[var(--bg-secondary)]/35 hover:bg-[var(--bg-secondary)]/55 transition-colors rounded-xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              {song.genre ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-secondary)]">
                  <Music className="w-2.5 h-2.5 text-[var(--accent-primary)] shrink-0" />
                  <span>{song.genre}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  <Music className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                  <span>Track Pairing</span>
                </span>
              )}
            </div>

            <h3 className="font-display font-bold text-lg text-[var(--text-primary)] leading-snug">
              {song.title}
            </h3>
            <p className="text-sm text-[var(--text-muted)]">{song.artist}</p>
          </div>

          {onSave ? (
            <button
              type="button"
              disabled={isSaving}
              onClick={onSave}
              aria-label={`Save song ${song.title}`}
              className={cn(
                'inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md border transition-colors cursor-pointer shrink-0',
                isSaved
                  ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border-[var(--border)]'
                  : 'border-[var(--border)] bg-[var(--bg-primary)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
              )}
            >
              {isSaved ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          ) : null}
        </div>

        {song.reason ? (
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {song.reason}
          </p>
        ) : null}

        {song.spotify_id ? (
          <div className="rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--bg-primary)]">
            <iframe
              title={`${song.title} by ${song.artist} on Spotify`}
              src={`https://open.spotify.com/embed/track/${song.spotify_id}`}
              width="100%"
              height="80"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        ) : null}
      </div>

      <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3">
        <a
          href={spotifyHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1DB954] hover:bg-[#1aa34a] text-white text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Play on Spotify</span>
          <ExternalLink className="w-3 h-3 opacity-85" />
        </a>
        {song.spotify_id ? (
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            Spotify embed
          </span>
        ) : null}
      </div>
    </article>
  );
}
