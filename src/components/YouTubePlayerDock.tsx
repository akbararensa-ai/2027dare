import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Music, Pause, Play, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { ActiveSong } from '../types';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          height: string | number;
          width: string | number;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}

interface YouTubePlayerDockProps {
  song: ActiveSong | null;
  playSignal: number;
  isPlaying: boolean;
  onPlayingChange: (playing: boolean) => void;
  onStop: () => void;
  t: Translations;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.appendChild(script);
  });

  return ytApiPromise;
}

export function YouTubePlayerDock({
  song,
  playSignal,
  isPlaying,
  onPlayingChange,
  onStop,
  t,
}: YouTubePlayerDockProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [embedBlocked, setEmbedBlocked] = useState(false);

  useEffect(() => {
    if (!song) {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
      setEmbedBlocked(false);
      return;
    }

    let cancelled = false;
    setEmbedBlocked(false);

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      if (playerRef.current) {
        try {
          playerRef.current.loadVideoById(song.videoId);
          playerRef.current.playVideo();
        } catch {
          setEmbedBlocked(true);
        }
        return;
      }

      playerRef.current = new window.YT.Player(containerRef.current, {
        height: 90,
        width: 160,
        videoId: song.videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (event) => {
            if (!cancelled) {
              event.target.playVideo();
              onPlayingChange(true);
            }
          },
          onStateChange: (event) => {
            if (event.data === 1) onPlayingChange(true);
            else if (event.data === 2 || event.data === 0) onPlayingChange(false);
          },
          onError: () => {
            setEmbedBlocked(true);
            onPlayingChange(false);
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [song?.videoId, song?.wishId, playSignal]);

  useEffect(() => {
    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, []);

  if (!song) return null;

  const handleToggle = () => {
    if (!playerRef.current || embedBlocked) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
      onPlayingChange(false);
    } else {
      playerRef.current.playVideo();
      onPlayingChange(true);
    }
  };

  return (
    <div className="fixed bottom-20 left-4 z-30 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full border border-[#F4F1EA]/15 bg-[#070B18]/90 py-2 pl-2.5 pr-3 shadow-xl shadow-black/50 backdrop-blur-md sm:bottom-5 sm:left-5">
      {/* Hidden/tiny iframe host for YouTube IFrame Player API */}
      <div className="pointer-events-none fixed -left-[9999px] h-[90px] w-[160px] overflow-hidden opacity-0" aria-hidden="true">
        <div ref={containerRef} />
      </div>

      <button
        type="button"
        onClick={handleToggle}
        disabled={embedBlocked}
        aria-label={isPlaying ? t.pauseSong : t.playSong}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4C97A] text-[#0A0D16] transition-transform hover:scale-105 disabled:opacity-45"
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Play className="h-3.5 w-3.5 fill-current pl-0.5" />
        )}
      </button>

      <div className="min-w-0 max-w-[180px] sm:max-w-[230px]">
        <p className="flex items-center gap-1.5 truncate text-xs font-medium text-[#F7F3E8]">
          <Music className="h-3 w-3 shrink-0 text-[#F4C97A]" />
          <span className="truncate">{song.title || 'YouTube'}</span>
        </p>
        <p className="truncate text-[11px] text-[#9AA5BD]">
          {embedBlocked ? 'Open on YouTube' : song.senderLabel}
        </p>
      </div>

      {embedBlocked && (
        <a
          href={`https://www.youtube.com/watch?v=${encodeURIComponent(song.videoId)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open on YouTube"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#F4C97A] hover:bg-[#F4F1EA]/10"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}

      <button
        type="button"
        onClick={onStop}
        aria-label={t.stopSong}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#9AA5BD] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
