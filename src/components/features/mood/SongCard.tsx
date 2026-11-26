import React from 'react';
import type { SongRecommendation } from '@/src/types/muselet';

export interface SongCardProps {
  song: SongRecommendation;
}

export function SongCard({ song }: SongCardProps) {
  const spotifyHref =
    song.spotify_search_url ||
    (song.spotify_id
      ? `https://open.spotify.com/track/${song.spotify_id}`
      : song.spotify_url ||
        `https://open.spotify.com/search/${encodeURIComponent(
          `${song.title} ${song.artist}`.trim()
        )}`);

  return (
    <div className="bg-[var(--bg-secondary)]/50 dark:bg-[#1a1a1a] border border-[var(--border)] dark:border-[#2a2a2a] rounded-lg p-4 hover:border-[#B07D85] transition-colors flex flex-col justify-between gap-3">
      <div>
        <h3 className="font-serif font-semibold text-lg text-[var(--text-primary)] dark:text-[#F3EDE4] mb-1 leading-snug">
          {song.title}
        </h3>
        <p className="text-sm text-[var(--text-muted)] dark:text-[#8B7E6F] mb-3">
          {song.artist}
        </p>

        {song.spotify_id ? (
          <div className="mb-3 rounded-md overflow-hidden border border-[var(--border)] dark:border-[#2a2a2a] bg-[var(--bg-primary)]">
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

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs px-2 py-1 rounded bg-[var(--bg-tertiary)] dark:bg-[#2a2a2a] text-[var(--accent-primary)] dark:text-[#B07D85] truncate">
          {song.genre || 'Soundtrack'}
        </span>
        <a
          href={spotifyHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#1DB954] text-white text-xs font-medium rounded hover:bg-[#1ed760] transition-colors whitespace-nowrap shrink-0"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
          </svg>
          <span>Play on Spotify</span>
        </a>
      </div>
    </div>
  );
}
