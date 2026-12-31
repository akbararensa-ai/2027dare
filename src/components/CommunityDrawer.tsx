import { useMemo, useState } from 'react';
import { Music, Search, Star, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Language, SkyStats, Wish } from '../types';

interface CommunityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wishes: Wish[];
  stats: SkyStats;
  onlineCount: number;
  onSelectWish: (wish: Wish) => void;
  lang: Language;
  t: Translations;
}

type TabKey = 'recent' | 'top' | 'countries';

export function CommunityDrawer({
  isOpen,
  onClose,
  wishes,
  stats,
  onlineCount,
  onSelectWish,
  lang,
  t,
}: CommunityDrawerProps) {
  const [tab, setTab] = useState<TabKey>('recent');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q
      ? wishes
      : wishes.filter(
          (w) =>
            w.message.toLowerCase().includes(q) ||
            (!w.isAnonymous && w.displayName.toLowerCase().includes(q)) ||
            w.country.toLowerCase().includes(q) ||
            w.youtubeTitle.toLowerCase().includes(q),
        );

    if (tab === 'top') {
      return [...base].sort((a, b) => b.reactionCount - a.reactionCount);
    }
    return base;
  }, [wishes, query, tab]);

  if (!isOpen) return null;

  const maxCountryCount = stats.countries[0]?.count || 1;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#02040A]/50 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        aria-label={t.community}
        className="animate-modal-rise flex h-full w-full max-w-md flex-col border-l border-[#F4F1EA]/12 bg-[#070B18]/94 shadow-2xl shadow-black/70"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F4F1EA]/10 px-6 py-5">
          <div>
            <h2 className="font-serif text-3xl font-medium text-[#F7F3E8]">{t.community}</h2>
            <p className="mt-1 flex items-center gap-2 text-xs text-[#9AA5BD] tabular-nums">
              <span>
                {stats.totalWishes.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
                {t.wishesWorldwide}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {onlineCount.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')} {t.onlineNow}
              </span>
            </p>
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

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-[#F4F1EA]/10 px-6 py-3">
          {(
            [
              { key: 'recent', label: t.tabRecent },
              { key: 'top', label: t.tabTop },
              { key: 'countries', label: t.tabCountries },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === item.key
                  ? 'bg-[#F4F1EA]/14 text-[#F7F3E8]'
                  : 'text-[#9AA5BD] hover:text-[#F4F1EA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Search input for wishes tabs */}
        {tab !== 'countries' && (
          <div className="border-b border-[#F4F1EA]/10 px-6 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7A94]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-lg border border-[#F4F1EA]/12 bg-[#0B1122] py-2 pl-9 pr-3 text-sm text-[#F7F3E8] placeholder-[#6E7A94] focus:border-[#F4C97A]/60 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Content */}
        <div className="sky-scroll flex-1 overflow-y-auto px-6 py-4">
          {tab === 'countries' ? (
            stats.countries.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#8C98B2]">{t.noCountriesYet}</p>
            ) : (
              <ul className="divide-y divide-[#F4F1EA]/8">
                {stats.countries.map((row) => (
                  <li key={row.country} className="py-3.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#F4F1EA]">{row.country}</span>
                      <span className="font-mono text-xs tabular-nums text-[#C8D0E0]">
                        {row.count}
                      </span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#F4F1EA]/8">
                      <div
                        className="h-full rounded-full bg-[#F4C97A]/80"
                        style={{ width: `${Math.max(4, (row.count / maxCountryCount) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#8C98B2]">
              {query.trim() ? t.searchEmpty : t.noWishesYet}
            </p>
          ) : (
            <ul className="divide-y divide-[#F4F1EA]/8">
              {filtered.map((wish) => {
                const author =
                  wish.isAnonymous || !wish.displayName.trim()
                    ? t.anonymousName
                    : wish.displayName.trim();
                return (
                  <li key={wish.id}>
                    <button
                      type="button"
                      onClick={() => onSelectWish(wish)}
                      className="group w-full py-4 text-left transition-colors hover:bg-[#F4F1EA]/[0.03] -mx-2 px-2 rounded-lg"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2 text-xs text-[#9AA5BD]">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: wish.starColor }}
                          />
                          <span className="truncate font-medium text-[#C8D0E0]">{author}</span>
                          {wish.country && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{wish.country}</span>
                            </>
                          )}
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-[#9AA5BD]">
                          <Star className="h-3 w-3 text-[#F4C97A]" />
                          {wish.reactionCount}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 font-serif text-lg leading-snug text-[#F7F3E8] italic group-hover:text-white">
                        “{wish.message}”
                      </p>
                      {wish.youtubeTitle && (
                        <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-[#8C98B2]">
                          <Music className="h-3 w-3 shrink-0 text-[#F4C97A]/80" />
                          <span className="truncate">{wish.youtubeTitle}</span>
                        </p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
