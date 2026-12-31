import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Globe,
  RotateCcw,
  Search,
  Shuffle,
  Users,
} from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { CommunityDrawer } from './components/CommunityDrawer';
import { CountdownClock } from './components/CountdownClock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ReportWishModal } from './components/ReportWishModal';
import {
  SkyCanvas,
  type LaunchAnimationPayload,
  type SkyCanvasHandle,
} from './components/SkyCanvas';
import {
  WishComposerModal,
  type ComposerSubmitData,
} from './components/WishComposerModal';
import { WishDetailModal } from './components/WishDetailModal';
import { YouTubePlayerDock } from './components/YouTubePlayerDock';
import { detectInitialLanguage, TRANSLATIONS } from './i18n/translations';
import { testFirestoreConnection } from './lib/firebase';
import {
  computeSkyStats,
  createWish,
  DEFAULT_EVENT_SETTINGS,
  fetchWishById,
  registerVisitorSession,
  sendStarReaction,
  submitReport,
  subscribeApprovedWishes,
  subscribeEventSettings,
} from './lib/firestoreService';
import {
  getMyWishIds,
  getOrCreateVisitorId,
  getStarredWishIds,
  markSubmittedNow,
  rememberMyWishId,
  rememberStarredWishId,
} from './lib/moderation';
import type {
  ActiveSong,
  CountdownState,
  EventSettings,
  Language,
  ReportReason,
  Wish,
} from './types';

function computeCountdown(targetIso: string): CountdownState {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: false };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    reached: false,
  };
}

function Dear2027App() {
  const skyRef = useRef<SkyCanvasHandle | null>(null);
  const visitorIdRef = useRef<string>(getOrCreateVisitorId());

  const [lang, setLang] = useState<Language>(() => detectInitialLanguage());
  const t = TRANSLATIONS[lang];

  const [mode, setMode] = useState<'intro' | 'explore'>('intro');
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loadingWishes, setLoadingWishes] = useState(true);
  const [connectionError, setConnectionError] = useState(false);

  const [eventSettings, setEventSettings] = useState<EventSettings>(DEFAULT_EVENT_SETTINGS);
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    computeCountdown(DEFAULT_EVENT_SETTINGS.targetIso),
  );
  const [onlineCount, setOnlineCount] = useState<number>(1);

  const [myWishIds, setMyWishIds] = useState<string[]>(() => getMyWishIds());
  const [starredIds, setStarredIds] = useState<Set<string>>(() => getStarredWishIds());

  const [composerOpen, setComposerOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [selectedWish, setSelectedWish] = useState<Wish | null>(null);
  const [reportingWish, setReportingWish] = useState<Wish | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  const [launchPayload, setLaunchPayload] = useState<LaunchAnimationPayload | null>(null);
  const [celebrationDismissed, setCelebrationDismissed] = useState(false);
  const [manualCelebration, setManualCelebration] = useState(false);

  const [activeSong, setActiveSong] = useState<ActiveSong | null>(null);
  const [playSignal, setPlaySignal] = useState(0);
  const [isPlayingSong, setIsPlayingSong] = useState(false);

  const [toast, setToast] = useState<{ text: string; actionLabel?: string; onAction?: () => void } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, actionLabel?: string, onAction?: () => void, duration = 4500) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ text, actionLabel, onAction });
      toastTimerRef.current = window.setTimeout(() => setToast(null), duration);
    },
    [],
  );

  // Sync document language preference
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('dear2027_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Real-time countdown ticker
  useEffect(() => {
    setCountdown(computeCountdown(eventSettings.targetIso));
    const id = window.setInterval(() => {
      setCountdown(computeCountdown(eventSettings.targetIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [eventSettings.targetIso]);

  // Boot Firestore connection check + realtime listeners
  useEffect(() => {
    testFirestoreConnection().then((ok) => {
      if (!ok) setConnectionError(true);
    });
    registerVisitorSession(visitorIdRef.current, lang);

    const unsubSettings = subscribeEventSettings((settings) => {
      setEventSettings(settings);
    });

    const unsubWishes = subscribeApprovedWishes(
      (rows) => {
        setWishes(rows);
        setLoadingWishes(false);
        setConnectionError(false);
      },
      () => {
        setLoadingWishes(false);
        setConnectionError(true);
      },
    );

    return () => {
      unsubSettings();
      unsubWishes();
    };
  }, []);

  // Keep selectedWish live-synced when reactionCount updates from Firestore
  useEffect(() => {
    if (!selectedWish) return;
    const latest = wishes.find((w) => w.id === selectedWish.id);
    if (latest && latest.reactionCount !== selectedWish.reactionCount) {
      setSelectedWish(latest);
    }
  }, [wishes, selectedWish]);

  // Real-time online visitor count via Server-Sent Events
  useEffect(() => {
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      try {
        source = new EventSource(
          `/api/presence?clientId=${encodeURIComponent(visitorIdRef.current)}`,
        );
        source.addEventListener('presence', (evt) => {
          try {
            const payload = JSON.parse((evt as MessageEvent).data) as { onlineCount?: number };
            if (typeof payload.onlineCount === 'number' && payload.onlineCount >= 1) {
              setOnlineCount(payload.onlineCount);
            }
          } catch {
            // ignore malformed event
          }
        });
        source.onerror = () => {
          source?.close();
          if (!closed) {
            reconnectTimer = window.setTimeout(connect, 6000);
          }
        };
      } catch {
        // Fallback silently to 1 if SSE unsupported
      }
    };

    connect();
    return () => {
      closed = true;
      source?.close();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, []);

  // Handle shareable URL query parameter (?wish=<id>)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wishParam = params.get('wish');
    if (!wishParam) return;
    setMode('explore');
    fetchWishById(wishParam)
      .then((found) => {
        if (found && found.status === 'approved') {
          setSelectedWish(found);
          skyRef.current?.focusOn(found.x, found.y, 1.45);
        }
      })
      .catch(() => {
        // ignore missing wish
      });
  }, []);

  const stats = useMemo(() => computeSkyStats(wishes), [wishes]);

  const searchMatches = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return wishes
      .filter(
        (w) =>
          w.message.toLowerCase().includes(q) ||
          (!w.isAnonymous && w.displayName.toLowerCase().includes(q)) ||
          w.country.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [wishes, searchText]);

  const isCelebrationLive =
    manualCelebration || eventSettings.celebrationActive || countdown.reached;
  const showCelebrationOverlay = isCelebrationLive && !celebrationDismissed;

  const handleToggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'id' : 'en'));
  };

  const handleWishSubmit = async (data: ComposerSubmitData) => {
    const created = await createWish({
      ...data,
      autoApprove: eventSettings.autoApprove,
      existingCount: wishes.length,
    });
    markSubmittedNow();
    rememberMyWishId(created.id);
    setMyWishIds(getMyWishIds());
    setComposerOpen(false);
    setMode('explore');

    if (created.status === 'pending') {
      showToast(data.flagged ? t.messageFlagged : t.launchPending, undefined, undefined, 6000);
      return;
    }

    skyRef.current?.focusOn(created.x, created.y, 1.25);
    setLaunchPayload({
      wishId: created.id,
      targetX: created.x,
      targetY: created.y,
      starColor: created.starColor,
      startedAt: performance.now(),
    });
  };

  const handleLaunchComplete = useCallback(
    (wishId: string) => {
      setLaunchPayload(null);
      const found = wishes.find((w) => w.id === wishId);
      showToast(
        t.launchTitle,
        t.viewMyStar,
        () => {
          const target = found || wishes.find((w) => w.id === wishId);
          if (target) {
            setSelectedWish(target);
            skyRef.current?.focusOn(target.x, target.y, 1.5);
          }
        },
        6000,
      );
    },
    [wishes, showToast, t.launchTitle, t.viewMyStar],
  );

  const handleSendStar = async (wish: Wish) => {
    if (starredIds.has(wish.id)) return;
    await sendStarReaction(wish.id, visitorIdRef.current);
    rememberStarredWishId(wish.id);
    setStarredIds(getStarredWishIds());
    setSelectedWish((prev) =>
      prev && prev.id === wish.id ? { ...prev, reactionCount: prev.reactionCount + 1 } : prev,
    );
  };

  const handleShareWish = async (wish: Wish) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?wish=${encodeURIComponent(wish.id)}`;
    const shareText = `“${wish.message.slice(0, 140)}” — Dear 2027`;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Dear 2027', text: shareText, url: shareUrl });
        return;
      } catch {
        // user canceled or unsupported, fall through to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t.linkCopied);
    } catch {
      showToast(shareUrl);
    }
  };

  const handleReportSubmit = async (wishId: string, reason: ReportReason, details: string) => {
    await submitReport(wishId, reason, details, visitorIdRef.current);
    showToast(t.reportSubmitted);
  };

  const handleRandomWish = () => {
    if (wishes.length === 0) {
      showToast(t.noWishesYet);
      return;
    }
    const candidates =
      wishes.length > 1 && selectedWish
        ? wishes.filter((w) => w.id !== selectedWish.id)
        : wishes;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    skyRef.current?.focusOn(pick.x, pick.y, 1.48);
    setSelectedWish(pick);
  };

  const handleLocateMyWish = () => {
    const mine = wishes.filter((w) => myWishIds.includes(w.id));
    if (mine.length === 0) {
      showToast(t.myWishNotFound);
      return;
    }
    const latestMine = mine[0];
    skyRef.current?.focusOn(latestMine.x, latestMine.y, 1.52);
    setSelectedWish(latestMine);
  };

  const handleToggleSong = (wish: Wish) => {
    if (!wish.youtubeVideoId) return;
    const senderLabel =
      wish.isAnonymous || !wish.displayName ? t.anonymousName : wish.displayName;
    if (activeSong?.wishId === wish.id && activeSong.videoId === wish.youtubeVideoId) {
      setPlaySignal((n) => n + 1);
      return;
    }
    setActiveSong({
      videoId: wish.youtubeVideoId,
      title: wish.youtubeTitle || 'YouTube',
      senderLabel,
      wishId: wish.id,
    });
    setPlaySignal((n) => n + 1);
    setIsPlayingSong(true);
  };

  const handleFocusFromList = (wish: Wish) => {
    setCommunityOpen(false);
    setSearchOpen(false);
    setSearchText('');
    setMode('explore');
    skyRef.current?.focusOn(wish.x, wish.y, 1.5);
    setSelectedWish(wish);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#04060E] text-[#F4F1EA]">
      {/* Fullscreen interactive sky canvas */}
      <SkyCanvas
        ref={skyRef}
        wishes={wishes}
        myWishIds={myWishIds}
        selectedWishId={selectedWish?.id ?? null}
        celebrationActive={isCelebrationLive}
        launchPayload={launchPayload}
        onLaunchComplete={handleLaunchComplete}
        onSelectWish={(wish) => {
          setSelectedWish(wish);
          skyRef.current?.focusOn(wish.x, wish.y, Math.max(1.25, 1.38));
        }}
        interactive={mode === 'explore' && !composerOpen && !communityOpen && !adminOpen && !showCelebrationOverlay}
        anonymousLabel={t.anonymousName}
      />

      {/* OPENING EXPERIENCE OVERLAY */}
      {mode === 'intro' && !showCelebrationOverlay && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8">
          {/* Subtle top right language switch */}
          <div className="flex items-center justify-between">
            <span className="font-serif text-lg tracking-wide text-[#F7F3E8]/90 whitespace-nowrap shrink-0">
              {t.brand}
            </span>
            <div className="pointer-events-auto flex items-center gap-4 text-xs text-[#C8D0E0]">
              <button
                type="button"
                onClick={handleToggleLanguage}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F4F1EA]/15 bg-[#070B18]/45 px-3 py-1.5 backdrop-blur-sm transition-colors hover:border-[#F4F1EA]/35 hover:text-white whitespace-nowrap shrink-0"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'ID' : 'EN'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="hidden text-[#9AA5BD] transition-colors hover:text-[#F7F3E8] sm:inline whitespace-nowrap shrink-0"
              >
                {t.admin}
              </button>
            </div>
          </div>

          {/* Center poetic hero */}
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <h1 className="animate-sky-fade font-serif text-[clamp(3.25rem,8vw,6.25rem)] leading-[0.98] font-normal tracking-[0.02em] text-[#F7F3E8] drop-shadow-[0_0_40px_rgba(244,201,122,0.18)]">
              {t.brand}
            </h1>
            <p className="animate-sky-fade-delay mt-5 max-w-lg font-serif text-xl leading-relaxed text-[#E3DED2]/88 italic sm:text-2xl">
              {t.subtitle}
            </p>

            <div className="animate-sky-fade-delay mt-10">
              <CountdownClock
                countdown={countdown}
                timezone={eventSettings.timezone}
                t={t}
              />
            </div>

            <div className="pointer-events-auto animate-sky-fade-delay-2 mt-11 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="rounded-full bg-[#F4C97A] px-8 py-3.5 text-sm font-semibold text-[#0A0D16] shadow-[0_0_32px_rgba(244,201,122,0.34)] transition-all hover:scale-[1.02] hover:bg-[#F8D89A] hover:shadow-[0_0_44px_rgba(244,201,122,0.5)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F3E8]"
              >
                {t.sendWish}
              </button>
              <button
                type="button"
                onClick={() => setMode('explore')}
                className="rounded-full border border-[#F4F1EA]/25 bg-[#070B18]/45 px-7 py-3.5 text-sm font-medium text-[#F7F3E8] backdrop-blur-sm transition-all hover:border-[#F4F1EA]/50 hover:bg-[#F4F1EA]/10 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C97A]"
              >
                {t.exploreSky}
              </button>
            </div>
          </div>

          {/* Quiet real bottom metadata */}
          <div className="flex items-center justify-center gap-2 text-xs text-[#9AA5BD] tabular-nums">
            <span>
              {stats.totalWishes.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
              {t.wishesWorldwide}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {onlineCount.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')} {t.onlineNow}
            </span>
          </div>
        </div>
      )}

      {/* EXPLORE MODE TOP BAR (Minimal, 1 row, airy over the sky) */}
      {mode === 'explore' && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-4 sm:px-7">
          <div className="pointer-events-auto flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                setMode('intro');
                skyRef.current?.resetView();
              }}
              className="font-serif text-xl tracking-wide text-[#F7F3E8] hover:text-[#F4C97A] transition-colors whitespace-nowrap shrink-0"
            >
              {t.brand}
            </button>
            <div className="hidden items-center gap-2 text-xs text-[#9AA5BD] tabular-nums lg:flex">
              <span>
                {stats.totalWishes.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
                {t.wishesWorldwide}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {onlineCount.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')} {t.onlineNow}
              </span>
              <span aria-hidden="true">·</span>
              <CountdownClock
                countdown={countdown}
                timezone={eventSettings.timezone}
                compact
                t={t}
              />
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setCommunityOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8D0E0] transition-colors hover:text-[#F7F3E8] whitespace-nowrap shrink-0"
            >
              <Users className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">{t.community}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="text-xs font-medium text-[#9AA5BD] transition-colors hover:text-[#F7F3E8] whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'ID' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="hidden text-xs font-medium text-[#9AA5BD] transition-colors hover:text-[#F7F3E8] sm:inline whitespace-nowrap shrink-0"
            >
              {t.admin}
            </button>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="rounded-full bg-[#F4C97A] px-4 py-2 text-xs font-semibold text-[#0A0D16] shadow-[0_0_20px_rgba(244,201,122,0.28)] transition-all hover:bg-[#F8D89A] whitespace-nowrap shrink-0"
            >
              {t.sendWish}
            </button>
          </div>
        </header>
      )}

      {/* Gentle empty sky message when 0 real wishes exist yet */}
      {mode === 'explore' && !loadingWishes && !connectionError && wishes.length === 0 && !composerOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center px-6 text-center">
          <p className="font-serif text-2xl text-[#F7F3E8]/90 italic sm:text-3xl">
            {t.firstWishTitle}
          </p>
          <p className="mt-2 max-w-md text-sm text-[#9AA5BD]">{t.firstWishBody}</p>
        </div>
      )}

      {/* Connection error state */}
      {connectionError && (
        <div className="fixed left-1/2 top-20 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-rose-400/30 bg-[#070B18]/92 px-5 py-2.5 text-xs text-rose-200 backdrop-blur-md">
          <span>{t.connectionError}</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="underline hover:text-white whitespace-nowrap shrink-0"
          >
            {t.retry}
          </button>
        </div>
      )}

      {/* EXPLORE MODE FLOATING BOTTOM TOOLBAR */}
      {mode === 'explore' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2.5 px-4">
          {searchOpen && (
            <div className="pointer-events-auto animate-modal-rise w-full max-w-md rounded-2xl border border-[#F4F1EA]/15 bg-[#070B18]/94 p-3 shadow-2xl backdrop-blur-md">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7A94]" />
                <input
                  type="search"
                  autoFocus
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-lg border border-[#F4F1EA]/12 bg-[#0B1122] py-2 pl-9 pr-3 text-sm text-[#F7F3E8] placeholder-[#6E7A94] focus:border-[#F4C97A]/60 focus:outline-none"
                />
              </div>
              {searchText.trim() && (
                <div className="mt-2 max-h-60 overflow-y-auto sky-scroll">
                  {searchMatches.length === 0 ? (
                    <p className="py-3 text-center text-xs text-[#8C98B2]">{t.searchEmpty}</p>
                  ) : (
                    <ul className="divide-y divide-[#F4F1EA]/8">
                      {searchMatches.map((w) => (
                        <li key={w.id}>
                          <button
                            type="button"
                            onClick={() => handleFocusFromList(w)}
                            className="w-full px-2 py-2.5 text-left transition-colors hover:bg-[#F4F1EA]/6 rounded"
                          >
                            <p className="truncate font-serif text-base text-[#F7F3E8] italic">
                              “{w.message}”
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#9AA5BD]">
                              {w.isAnonymous || !w.displayName ? t.anonymousName : w.displayName}
                              {w.country ? ` · ${w.country}` : ''}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#F4F1EA]/14 bg-[#070B18]/78 p-1.5 backdrop-blur-md shadow-xl shadow-black/40">
            <button
              type="button"
              onClick={handleRandomWish}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#E4E0D5] transition-colors hover:bg-[#F4F1EA]/10 hover:text-white whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#F4C97A]" />
              <span>{t.randomWish}</span>
            </button>
            <button
              type="button"
              onClick={handleLocateMyWish}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#E4E0D5] transition-colors hover:bg-[#F4F1EA]/10 hover:text-white whitespace-nowrap shrink-0"
            >
              <Compass className="h-3.5 w-3.5 text-[#A7D8FF]" />
              <span>{t.locateMyWish}</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={t.searchPlaceholder}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                searchOpen
                  ? 'bg-[#F4F1EA]/16 text-[#F7F3E8]'
                  : 'text-[#C8D0E0] hover:bg-[#F4F1EA]/10 hover:text-white'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => skyRef.current?.resetView()}
              title="Reset view"
              aria-label="Reset sky view"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#C8D0E0] transition-colors hover:bg-[#F4F1EA]/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="hidden text-[11px] text-[#8C98B2]/80 sm:block">{t.panZoomHint}</p>
        </div>
      )}

      {/* Global New Year 2027 Celebration Overlay */}
      {showCelebrationOverlay && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#04060E]/45 px-6 text-center backdrop-blur-[2px]">
          <h2 className="animate-sky-fade font-serif text-[clamp(2.8rem,7.5vw,5.75rem)] font-normal tracking-wide text-[#F7F3E8] drop-shadow-[0_0_50px_rgba(244,201,122,0.45)]">
            {t.welcome2027}
          </h2>
          <p className="animate-sky-fade-delay mt-4 max-w-lg font-serif text-xl italic text-[#E4E0D5] sm:text-2xl">
            {t.celebrationSubtitle}
          </p>
          <p className="animate-sky-fade-delay mt-8 font-mono text-sm tabular-nums text-[#F4C97A]">
            {stats.totalWishes.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
            {t.wishesWorldwide}
          </p>
          <div className="animate-sky-fade-delay-2 mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                setCelebrationDismissed(true);
                setManualCelebration(false);
                setMode('explore');
              }}
              className="rounded-full bg-[#F4C97A] px-7 py-3 text-sm font-semibold text-[#0A0D16] hover:bg-[#F8D89A]"
            >
              {t.celebrationContinue}
            </button>
            <button
              type="button"
              onClick={() => {
                setCelebrationDismissed(true);
                setManualCelebration(false);
                setMode('explore');
                setComposerOpen(true);
              }}
              className="rounded-full border border-[#F4F1EA]/25 bg-[#070B18]/50 px-6 py-3 text-sm text-[#F7F3E8] hover:bg-[#F4F1EA]/12"
            >
              {t.sendWish}
            </button>
          </div>
        </div>
      )}

      {/* Subtle Toast notification */}
      {toast && (
        <div
          role="status"
          className="animate-modal-rise fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[#F4F1EA]/18 bg-[#070B18]/94 px-5 py-2.5 text-sm text-[#F7F3E8] shadow-2xl backdrop-blur-md"
        >
          <span>{toast.text}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                setToast(null);
              }}
              className="font-medium text-[#F4C97A] underline underline-offset-2 hover:text-[#F8D89A] whitespace-nowrap shrink-0"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* Persistent floating YouTube music player */}
      <YouTubePlayerDock
        song={activeSong}
        playSignal={playSignal}
        isPlaying={isPlayingSong}
        onPlayingChange={setIsPlayingSong}
        onStop={() => {
          setActiveSong(null);
          setIsPlayingSong(false);
        }}
        t={t}
      />

      {/* Modals & Drawers */}
      <WishComposerModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        onSubmit={handleWishSubmit}
        submissionsEnabled={eventSettings.submissionsEnabled}
        lang={lang}
        t={t}
      />

      <WishDetailModal
        wish={selectedWish}
        onClose={() => setSelectedWish(null)}
        hasStarred={selectedWish ? starredIds.has(selectedWish.id) : false}
        onSendStar={handleSendStar}
        onShare={handleShareWish}
        onReport={(wish) => setReportingWish(wish)}
        onCenterSky={(wish) => skyRef.current?.focusOn(wish.x, wish.y, 1.6)}
        activeSong={activeSong}
        isPlayingSong={isPlayingSong}
        onToggleSong={handleToggleSong}
        lang={lang}
        t={t}
      />

      <ReportWishModal
        wish={reportingWish}
        onClose={() => setReportingWish(null)}
        onSubmit={handleReportSubmit}
        t={t}
      />

      <CommunityDrawer
        isOpen={communityOpen}
        onClose={() => setCommunityOpen(false)}
        wishes={wishes}
        stats={stats}
        onlineCount={onlineCount}
        onSelectWish={handleFocusFromList}
        lang={lang}
        t={t}
      />

      <AdminDashboardModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        eventSettings={eventSettings}
        onlineCount={onlineCount}
        onTriggerFireworks={() => {
          setCelebrationDismissed(false);
          setManualCelebration(true);
          skyRef.current?.triggerFireworkBurst();
        }}
        t={t}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Dear2027App />
    </ErrorBoundary>
  );
}
