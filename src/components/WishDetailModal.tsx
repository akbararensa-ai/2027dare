import { useEffect, useState } from 'react';
import {
  Crosshair,
  Flag,
  Music,
  Pause,
  Play,
  Share2,
  Star,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { getYouTubeThumbnail } from '../lib/youtube';
import type { ActiveSong, Language, Wish } from '../types';

interface WishDetailModalProps {
  wish: Wish | null;
  onClose: () => void;
  hasStarred: boolean;
  onSendStar: (wish: Wish) => Promise<void>;
  onShare: (wish: Wish) => void;
  onReport: (wish: Wish) => void;
  onCenterSky: (wish: Wish) => void;
  activeSong: ActiveSong | null;
  isPlayingSong: boolean;
  onToggleSong: (wish: Wish) => void;
  lang: Language;
  t: Translations;
}

export function WishDetailModal({
  wish,
  onClose,
  hasStarred,
  onSendStar,
  onShare,
  onReport,
  onCenterSky,
  activeSong,
  isPlayingSong,
  onToggleSong,
  lang,
  t,
}: WishDetailModalProps) {
  const [starring, setStarring] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
  }, [wish?.id]);

  useEffect(() => {
    if (!wish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [wish, onClose]);

  if (!wish) return null;

  const senderLabel =
    wish.isAnonymous || !wish.displayName.trim() ? t.anonymousName : wish.displayName.trim();

  const dateLabel = wish.createdAt
    ? new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(wish.createdAt)
    : '';

  const isThisSongActive = Boolean(
    wish.youtubeVideoId && activeSong?.wishId === wish.id && activeSong.videoId === wish.youtubeVideoId,
  );
  const isThisSongPlaying = isThisSongActive && isPlayingSong;

  const handleStar = async () => {
    if (hasStarred || starring) return;
    setStarring(true);
    try {
      await onSendStar(wish);
    } finally {
      setStarring(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#02040A]/58 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-rise relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#F4F1EA]/15 bg-[#070B18]/94 shadow-2xl shadow-black/70">
        {/* Subtle star glow aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full opacity-22 blur-3xl"
          style={{ backgroundColor: wish.starColor }}
        />

        <div className="relative px-7 pt-6 pb-7">
          {/* Top row */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: wish.starColor,
                    boxShadow: `0 0 12px ${wish.starColor}`,
                  }}
                />
                <span className="truncate text-sm font-medium text-[#F7F3E8]">{senderLabel}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#9AA5BD]">
                {wish.country && <span>{wish.country}</span>}
                {wish.country && dateLabel && <span aria-hidden="true">·</span>}
                {dateLabel && <span>{dateLabel}</span>}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9AA5BD] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Letter message */}
          <blockquote className="mt-7 max-h-[38vh] overflow-y-auto sky-scroll pr-1 font-serif text-[26px] leading-[1.45] tracking-[0.005em] text-[#F7F3E8] italic break-words">
            “{wish.message}”
          </blockquote>

          {/* Attached YouTube song */}
          {wish.youtubeVideoId && (
            <div className="mt-7 flex items-center gap-3.5 rounded-xl border border-[#F4F1EA]/10 bg-[#0D1328]/78 p-3">
              {!thumbFailed ? (
                <img
                  src={getYouTubeThumbnail(wish.youtubeVideoId)}
                  alt={wish.youtubeTitle || t.attachedSong}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbFailed(true)}
                  className="h-14 w-24 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg bg-[#161F3B] text-[#F4C97A]">
                  <Music className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-[#9AA5BD]">{t.attachedSong}</p>
                <p className="mt-0.5 truncate text-sm font-medium text-[#F7F3E8]">
                  {wish.youtubeTitle || 'YouTube'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleSong(wish)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4C97A] text-[#0A0D16] transition-transform hover:scale-105 hover:bg-[#F8D89A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F3E8]"
                aria-label={isThisSongPlaying ? t.pauseSong : t.playSong}
              >
                {isThisSongPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current pl-0.5" />
                )}
              </button>
            </div>
          )}

          {/* Action bar */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F1EA]/10 pt-5">
            <button
              type="button"
              onClick={handleStar}
              disabled={hasStarred || starring}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                hasStarred
                  ? 'border-[#F4C97A]/40 bg-[#F4C97A]/16 text-[#F4C97A]'
                  : 'border-[#F4F1EA]/20 bg-[#F4F1EA]/6 text-[#F7F3E8] hover:border-[#F4C97A]/50 hover:bg-[#F4C97A]/12'
              }`}
            >
              <Star className={`h-4 w-4 ${hasStarred ? 'fill-current' : ''}`} />
              <span>{hasStarred ? t.starSent : t.sendStar}</span>
              <span className="font-mono text-xs tabular-nums opacity-85">
                {wish.reactionCount}
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onCenterSky(wish)}
                title={t.locateOnSky}
                aria-label={t.locateOnSky}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#9AA5BD] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8]"
              >
                <Crosshair className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onShare(wish)}
                title={t.shareWish}
                aria-label={t.shareWish}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs text-[#C8D0E0] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8] whitespace-nowrap shrink-0"
              >
                <Share2 className="h-4 w-4" />
                <span className="hidden sm:inline">{t.shareWish}</span>
              </button>
              <button
                type="button"
                onClick={() => onReport(wish)}
                title={t.reportWish}
                aria-label={t.reportWish}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#9AA5BD] transition-colors hover:bg-rose-500/15 hover:text-rose-200"
              >
                <Flag className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
