const VISITOR_KEY = 'dear2027_visitor_id';
const MY_WISHES_KEY = 'dear2027_my_wish_ids';
const STARRED_KEY = 'dear2027_starred_ids';
const LAST_SUBMIT_KEY = 'dear2027_last_submit_at';

export const SUBMIT_COOLDOWN_MS = 12_000;

// Basic bilingual moderation word list (case-insensitive whole-word match)
const BLOCKED_PATTERNS: RegExp[] = [
  /\b(fuck|shit|bitch|asshole|cunt|nigger|faggot|kys|kill yourself)\b/i,
  /\b(anjing|bangsat|kontol|memek|ngentot|jancok|goblok|tolol|babi|pepek)\b/i,
  /\b(porn|xxx|viagra|casino|crypto giveaway|free bitcoin|slot gacor|judi online|togel)\b/i,
  /(https?:\/\/(?!(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\b)\S+)/i,
];

export function sanitizeText(value: string, maxLength: number): string {
  // Strip control characters and trim whitespace safely (React handles HTML escaping)
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function checkContentFlagged(text: string): boolean {
  const normalized = text.normalize('NFKC');
  if (BLOCKED_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return true;
  }
  // Excessive single-character spam repetition (e.g. "aaaaaaaaaaaaaaa")
  if (/(.)\1{14,}/.test(normalized)) {
    return true;
  }
  return false;
}

export function generateSafeId(prefix = 'w'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = generateSafeId('v');
    window.localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    return generateSafeId('v');
  }
}

export function getMyWishIds(): string[] {
  try {
    const raw = window.localStorage.getItem(MY_WISHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string').slice(-50)
      : [];
  } catch {
    return [];
  }
}

export function rememberMyWishId(wishId: string): void {
  try {
    const ids = getMyWishIds();
    if (!ids.includes(wishId)) {
      const next = [...ids, wishId].slice(-50);
      window.localStorage.setItem(MY_WISHES_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
}

export function getStarredWishIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STARRED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

export function rememberStarredWishId(wishId: string): void {
  try {
    const set = getStarredWishIds();
    set.add(wishId);
    window.localStorage.setItem(STARRED_KEY, JSON.stringify(Array.from(set).slice(-300)));
  } catch {
    // ignore storage errors
  }
}

export function getRemainingCooldownMs(): number {
  try {
    const last = Number(window.localStorage.getItem(LAST_SUBMIT_KEY) || '0');
    const remaining = SUBMIT_COOLDOWN_MS - (Date.now() - last);
    return remaining > 0 ? remaining : 0;
  } catch {
    return 0;
  }
}

export function markSubmittedNow(): void {
  try {
    window.localStorage.setItem(LAST_SUBMIT_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

// Organic galaxy-band coordinate generator so wishes form a natural luminous sky
export function generateSkyCoordinates(existingCount: number): {
  x: number;
  y: number;
  brightness: number;
} {
  const goldenAngle = 2.399963229728653;
  const idx = existingCount + 1;
  const angle = idx * goldenAngle + (Math.random() - 0.5) * 0.65;
  const spread = Math.min(1, 0.14 + Math.sqrt(idx) * 0.085);
  const rx = 1480 * (0.28 + Math.random() * 0.72 * spread + 0.25);
  const ry = 760 * (0.25 + Math.random() * 0.7 * spread + 0.2);

  // Subtle tilt matching the diagonal Milky Way band
  const rawX = Math.cos(angle) * Math.min(rx, 1750);
  const rawY = Math.sin(angle) * Math.min(ry, 920) - rawX * 0.18;

  const x = Math.round(Math.max(-1850, Math.min(1850, rawX)) * 10) / 10;
  const y = Math.round(Math.max(-980, Math.min(980, rawY)) * 10) / 10;
  const brightness = Math.round((0.8 + Math.random() * 0.55) * 100) / 100;

  return { x, y, brightness };
}
