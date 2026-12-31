import { useEffect, useState } from 'react';
import { Check, Music, Send, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  checkContentFlagged,
  getRemainingCooldownMs,
  sanitizeText,
} from '../lib/moderation';
import { fetchYouTubeMetadata, parseYouTubeUrl } from '../lib/youtube';
import {
  STAR_COLORS,
  type Language,
  type StarColorHex,
} from '../types';

export interface ComposerSubmitData {
  displayName: string;
  isAnonymous: boolean;
  country: string;
  message: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubeTitle: string;
  starColor: StarColorHex;
  flagged: boolean;
}

interface WishComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ComposerSubmitData) => Promise<void>;
  submissionsEnabled: boolean;
  lang: Language;
  t: Translations;
}

export function WishComposerModal({
  isOpen,
  onClose,
  onSubmit,
  submissionsEnabled,
  lang,
  t,
}: WishComposerModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [country, setCountry] = useState('');
  const [message, setMessage] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [starColor, setStarColor] = useState<StarColorHex>('#F4C97A');

  const [ytVideoId, setYtVideoId] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytThumb, setYtThumb] = useState('');
  const [ytStatus, setYtStatus] = useState<'idle' | 'loading' | 'valid' | 'invalid'>('idle');
  const [thumbFailed, setThumbFailed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  useEffect(() => {
    const trimmed = youtubeInput.trim();
    if (!trimmed) {
      setYtVideoId('');
      setYtUrl('');
      setYtTitle('');
      setYtThumb('');
      setYtStatus('idle');
      setThumbFailed(false);
      return;
    }

    const parsed = parseYouTubeUrl(trimmed);
    if (!parsed) {
      setYtVideoId('');
      setYtUrl('');
      setYtTitle('');
      setYtThumb('');
      setYtStatus('invalid');
      return;
    }

    setYtVideoId(parsed.videoId);
    setYtUrl(parsed.normalizedUrl);
    setYtThumb(parsed.thumbnailUrl);
    setThumbFailed(false);
    setYtStatus('loading');

    let cancelled = false;
    const timer = setTimeout(async () => {
      const meta = await fetchYouTubeMetadata(parsed.videoId);
      if (cancelled) return;
      setYtTitle(meta.title);
      setYtStatus('valid');
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [youtubeInput]);

  if (!isOpen) return null;

  const selectedColorObj = STAR_COLORS.find((c) => c.hex === starColor) ?? STAR_COLORS[1];
  const previewName = isAnonymous || !displayName.trim() ? t.anonymousName : displayName.trim();
  const remainingChars = 500 - message.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!submissionsEnabled) {
      setError(t.submissionsPaused);
      return;
    }

    const cooldown = getRemainingCooldownMs();
    if (cooldown > 0) {
      setError(t.cooldownActive);
      return;
    }

    const cleanMessage = sanitizeText(message, 500);
    if (cleanMessage.length < 2) {
      setError(t.messageTooShort);
      return;
    }
    if (cleanMessage.length > 500) {
      setError(t.messageTooLong);
      return;
    }

    if (youtubeInput.trim() && !ytVideoId) {
      setError(t.youtubeInvalid);
      return;
    }

    const flagged =
      checkContentFlagged(cleanMessage) ||
      checkContentFlagged(displayName) ||
      checkContentFlagged(country);

    setSubmitting(true);
    try {
      await onSubmit({
        displayName: isAnonymous ? '' : sanitizeText(displayName, 60),
        isAnonymous,
        country: sanitizeText(country, 60),
        message: cleanMessage,
        youtubeUrl: ytUrl,
        youtubeVideoId: ytVideoId,
        youtubeTitle: sanitizeText(ytTitle, 160),
        starColor,
        flagged,
      });

      // Reset form cleanly after release
      setMessage('');
      setYoutubeInput('');
      setYtTitle('');
      setYtVideoId('');
      setYtUrl('');
      setYtThumb('');
      setYtStatus('idle');
    } catch {
      setError(t.connectionError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040A]/72 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compose-wish-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-modal-rise relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#F4F1EA]/12 bg-[#070B18]/92 shadow-2xl shadow-black/60">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F4F1EA]/10 px-6 py-5">
          <div>
            <h2
              id="compose-wish-title"
              className="font-serif text-3xl font-medium tracking-wide text-[#F7F3E8]"
            >
              {t.composeTitle}
            </h2>
            <p className="mt-1 text-sm text-[#9AA5BD]">{t.composeSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#9AA5BD] transition-colors hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C97A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="sky-scroll overflow-y-auto px-6 py-5">
          {!submissionsEnabled && (
            <div className="mb-5 rounded-xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
              {t.submissionsPaused}
            </div>
          )}

          {/* Live Letter Preview */}
          <div className="mb-6 rounded-xl border border-[#F4F1EA]/10 bg-[#0C1226]/70 px-5 py-4">
            <div className="flex items-center justify-between text-xs text-[#9AA5BD]">
              <span>{t.livePreviewLabel}</span>
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: starColor,
                    boxShadow: `0 0 12px ${selectedColorObj.glow}`,
                  }}
                />
                <span>{lang === 'id' ? selectedColorObj.labelId : selectedColorObj.labelEn}</span>
              </span>
            </div>
            <p className="mt-3 break-words font-serif text-xl leading-relaxed text-[#F7F3E8] italic">
              “{message.trim() || t.previewPlaceholder}”
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#9AA5BD]">
              <span className="font-medium text-[#F4F1EA]/85">{previewName}</span>
              {country.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{country.trim()}</span>
                </>
              )}
              {ytTitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[240px]">{ytTitle}</span>
                </>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wish-name"
                className="block text-xs font-medium text-[#C8D0E0]"
              >
                {t.displayNameLabel}
              </label>
              <input
                id="wish-name"
                type="text"
                maxLength={60}
                disabled={isAnonymous || submitting}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.displayNamePlaceholder}
                className="mt-1.5 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3.5 py-2.5 text-sm text-[#F7F3E8] placeholder-[#6E7A94] transition-colors focus:border-[#F4C97A]/70 focus:outline-none disabled:opacity-45"
              />
              <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs text-[#9AA5BD]">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  disabled={submitting}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-[#F4F1EA]/25 bg-[#0B1122] accent-[#F4C97A]"
                />
                <span>{t.anonymousLabel}</span>
              </label>
            </div>

            <div>
              <label
                htmlFor="wish-country"
                className="block text-xs font-medium text-[#C8D0E0]"
              >
                {t.countryLabel}
              </label>
              <input
                id="wish-country"
                type="text"
                maxLength={60}
                disabled={submitting}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder={t.countryPlaceholder}
                className="mt-1.5 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3.5 py-2.5 text-sm text-[#F7F3E8] placeholder-[#6E7A94] transition-colors focus:border-[#F4C97A]/70 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="wish-message"
                className="block text-xs font-medium text-[#C8D0E0]"
              >
                {t.messageLabel}
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  remainingChars < 40 ? 'text-amber-300' : 'text-[#8C98B2]'
                }`}
              >
                {message.length} / 500
              </span>
            </div>
            <textarea
              id="wish-message"
              required
              rows={4}
              maxLength={500}
              disabled={submitting}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.messagePlaceholder}
              className="mt-1.5 w-full resize-none rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3.5 py-3 text-sm leading-relaxed text-[#F7F3E8] placeholder-[#6E7A94] transition-colors focus:border-[#F4C97A]/70 focus:outline-none"
            />
          </div>

          {/* YouTube song attachment */}
          <div className="mt-5">
            <label
              htmlFor="wish-youtube"
              className="flex items-center gap-1.5 text-xs font-medium text-[#C8D0E0]"
            >
              <Music className="h-3.5 w-3.5 text-[#F4C97A]" />
              <span>{t.youtubeLabel}</span>
            </label>
            <input
              id="wish-youtube"
              type="url"
              maxLength={200}
              disabled={submitting}
              value={youtubeInput}
              onChange={(e) => setYoutubeInput(e.target.value)}
              placeholder={t.youtubePlaceholder}
              className="mt-1.5 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3.5 py-2.5 text-sm text-[#F7F3E8] placeholder-[#6E7A94] transition-colors focus:border-[#F4C97A]/70 focus:outline-none"
            />
            {ytStatus === 'invalid' && (
              <p className="mt-1.5 text-xs text-rose-300">{t.youtubeInvalid}</p>
            )}
            {ytStatus === 'loading' && (
              <p className="mt-1.5 text-xs text-[#9AA5BD]">{t.youtubeLoading}</p>
            )}
            {ytStatus === 'valid' && ytVideoId && (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#F4F1EA]/10 bg-[#0B1122]/80 p-2.5">
                {!thumbFailed ? (
                  <img
                    src={ytThumb}
                    alt={ytTitle || t.attachedSong}
                    referrerPolicy="no-referrer"
                    onError={() => setThumbFailed(true)}
                    className="h-12 w-20 shrink-0 rounded object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded bg-[#141C33] text-[#F4C97A]">
                    <Music className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#F7F3E8]">
                    {ytTitle || t.youtubeValid}
                  </p>
                  <p className="truncate text-xs text-[#9AA5BD]">YouTube · {ytVideoId}</p>
                </div>
                <Check className="h-4 w-4 shrink-0 text-[#9CE5D0]" />
              </div>
            )}
          </div>

          {/* Star color picker */}
          <div className="mt-5">
            <span className="block text-xs font-medium text-[#C8D0E0]">{t.starColorLabel}</span>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {STAR_COLORS.map((color) => {
                const active = starColor === color.hex;
                return (
                  <button
                    key={color.hex}
                    type="button"
                    disabled={submitting}
                    onClick={() => setStarColor(color.hex)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C97A] ${
                      active
                        ? 'border-[#F4F1EA]/65 bg-[#F4F1EA]/12 text-[#F7F3E8]'
                        : 'border-[#F4F1EA]/12 bg-transparent text-[#9AA5BD] hover:border-[#F4F1EA]/30 hover:text-[#F4F1EA]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full"
                      style={{
                        backgroundColor: color.hex,
                        boxShadow: active ? `0 0 10px ${color.glow}` : 'none',
                      }}
                    />
                    <span>{lang === 'id' ? color.labelId : color.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#F4F1EA]/10 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full px-5 py-2.5 text-sm text-[#9AA5BD] transition-colors hover:bg-[#F4F1EA]/8 hover:text-[#F7F3E8] whitespace-nowrap shrink-0"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || !submissionsEnabled || ytStatus === 'invalid'}
              className="inline-flex items-center gap-2 rounded-full bg-[#F4C97A] px-6 py-2.5 text-sm font-semibold text-[#0A0D16] shadow-[0_0_24px_rgba(244,201,122,0.28)] transition-all hover:bg-[#F8D89A] hover:shadow-[0_0_32px_rgba(244,201,122,0.42)] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F3E8]"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? t.submitting : t.submitWish}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
