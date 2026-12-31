import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  EventSettings,
  Language,
  ModerationReport,
  ReportReason,
  ReportStatus,
  SkyStats,
  StarColorHex,
  Wish,
  WishStatus,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import { generateSafeId, generateSkyCoordinates, sanitizeText } from './moderation';

export const DEFAULT_EVENT_SETTINGS: EventSettings = {
  targetIso: '2027-01-01T00:00:00+07:00',
  timezone: 'WIB (UTC+7)',
  submissionsEnabled: true,
  autoApprove: true,
  celebrationActive: false,
  updatedAt: null,
};

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate();
  }
  return null;
}

function mapWish(id: string, data: DocumentData): Wish {
  return {
    id,
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    isAnonymous: Boolean(data.isAnonymous),
    country: typeof data.country === 'string' ? data.country : '',
    message: typeof data.message === 'string' ? data.message : '',
    youtubeUrl: typeof data.youtubeUrl === 'string' ? data.youtubeUrl : '',
    youtubeVideoId: typeof data.youtubeVideoId === 'string' ? data.youtubeVideoId : '',
    youtubeTitle: typeof data.youtubeTitle === 'string' ? data.youtubeTitle : '',
    starColor: (typeof data.starColor === 'string' ? data.starColor : '#F7F3E8') as StarColorHex,
    x: typeof data.x === 'number' ? data.x : 0,
    y: typeof data.y === 'number' ? data.y : 0,
    brightness: typeof data.brightness === 'number' ? data.brightness : 1,
    reactionCount: typeof data.reactionCount === 'number' ? data.reactionCount : 0,
    reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
    lastReactionId: typeof data.lastReactionId === 'string' ? data.lastReactionId : '',
    status: (typeof data.status === 'string' ? data.status : 'approved') as WishStatus,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapReport(id: string, data: DocumentData): ModerationReport {
  return {
    id,
    wishId: typeof data.wishId === 'string' ? data.wishId : '',
    reason: (typeof data.reason === 'string' ? data.reason : 'other') as ReportReason,
    details: typeof data.details === 'string' ? data.details : '',
    reporterVisitorId: typeof data.reporterVisitorId === 'string' ? data.reporterVisitorId : '',
    status: (typeof data.status === 'string' ? data.status : 'open') as ReportStatus,
    createdAt: toDate(data.createdAt),
  };
}

export function subscribeApprovedWishes(
  onData: (wishes: Wish[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = 'wishes';
  const q = query(
    collection(db, path),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
    limit(500),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => mapWish(d.id, d.data()));
      onData(rows);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // already logged
      }
    },
  );
}

export function subscribeEventSettings(
  onData: (settings: EventSettings) => void,
): Unsubscribe {
  const ref = doc(db, 'settings', 'event');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_EVENT_SETTINGS);
        return;
      }
      const d = snapshot.data();
      onData({
        targetIso: typeof d.targetIso === 'string' ? d.targetIso : DEFAULT_EVENT_SETTINGS.targetIso,
        timezone: typeof d.timezone === 'string' ? d.timezone : DEFAULT_EVENT_SETTINGS.timezone,
        submissionsEnabled: typeof d.submissionsEnabled === 'boolean' ? d.submissionsEnabled : true,
        autoApprove: typeof d.autoApprove === 'boolean' ? d.autoApprove : true,
        celebrationActive: typeof d.celebrationActive === 'boolean' ? d.celebrationActive : false,
        updatedAt: toDate(d.updatedAt),
      });
    },
    () => {
      onData(DEFAULT_EVENT_SETTINGS);
    },
  );
}

export async function fetchWishById(wishId: string): Promise<Wish | null> {
  const safeId = wishId.trim();
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(safeId)) return null;
  try {
    const snap = await getDoc(doc(db, 'wishes', safeId));
    if (!snap.exists()) return null;
    return mapWish(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `wishes/${safeId}`);
  }
}

export interface CreateWishInput {
  displayName: string;
  isAnonymous: boolean;
  country: string;
  message: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubeTitle: string;
  starColor: StarColorHex;
  flagged: boolean;
  autoApprove: boolean;
  existingCount: number;
}

export async function createWish(input: CreateWishInput): Promise<Wish> {
  const id = generateSafeId('w');
  const { x, y, brightness } = generateSkyCoordinates(input.existingCount);
  const status: WishStatus = !input.autoApprove || input.flagged ? 'pending' : 'approved';
  const cleanName = input.isAnonymous ? '' : sanitizeText(input.displayName, 60);
  const cleanCountry = sanitizeText(input.country, 60);
  const cleanMessage = sanitizeText(input.message, 500);
  const cleanYoutubeUrl = sanitizeText(input.youtubeUrl, 200);
  const cleanYoutubeTitle = sanitizeText(input.youtubeTitle, 160);

  const payload = {
    id,
    displayName: cleanName,
    isAnonymous: input.isAnonymous,
    country: cleanCountry,
    message: cleanMessage,
    youtubeUrl: cleanYoutubeUrl,
    youtubeVideoId: input.youtubeVideoId,
    youtubeTitle: cleanYoutubeTitle,
    starColor: input.starColor,
    x,
    y,
    brightness,
    reactionCount: 0,
    reportCount: 0,
    lastReactionId: '',
    status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'wishes', id), payload);
    return {
      ...payload,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `wishes/${id}`);
  }
}

export async function sendStarReaction(wishId: string, visitorId: string): Promise<void> {
  const wishRef = doc(db, 'wishes', wishId);
  const reactionRef = doc(db, 'wishes', wishId, 'reactions', visitorId);

  try {
    const batch = writeBatch(db);
    batch.set(reactionRef, {
      wishId,
      visitorId,
      createdAt: serverTimestamp(),
    });
    batch.update(wishRef, {
      reactionCount: increment(1),
      lastReactionId: visitorId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `wishes/${wishId}`);
  }
}

export async function submitReport(
  wishId: string,
  reason: ReportReason,
  details: string,
  reporterVisitorId: string,
): Promise<void> {
  const id = generateSafeId('r');
  try {
    await setDoc(doc(db, 'reports', id), {
      id,
      wishId,
      reason,
      details: sanitizeText(details, 300),
      reporterVisitorId,
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
  }
}

export async function registerVisitorSession(sessionId: string, language: Language): Promise<void> {
  try {
    const ref = doc(db, 'visitor_sessions', sessionId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        sessionId,
        language,
        createdAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        language,
        lastSeenAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking background analytics; SSE provides real-time online count
  }
}

// --- Admin operations (protected by Firestore Security Rules) ---

export function subscribeAllWishesAdmin(
  onData: (wishes: Wish[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = 'wishes';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapWish(d.id, d.data())));
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // already logged
      }
    },
  );
}

export function subscribeReportsAdmin(
  onData: (reports: ModerationReport[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const path = 'reports';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapReport(d.id, d.data())));
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // already logged
      }
    },
  );
}

export async function updateWishStatusAdmin(wishId: string, status: WishStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'wishes', wishId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `wishes/${wishId}`);
  }
}

export async function deleteWishAdmin(wishId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'wishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `wishes/${wishId}`);
  }
}

export async function updateReportStatusAdmin(
  reportId: string,
  status: ReportStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function saveEventSettingsAdmin(
  settings: Omit<EventSettings, 'updatedAt'>,
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'event'), {
      targetIso: sanitizeText(settings.targetIso, 40),
      timezone: sanitizeText(settings.timezone, 60),
      submissionsEnabled: settings.submissionsEnabled,
      autoApprove: settings.autoApprove,
      celebrationActive: settings.celebrationActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/event');
  }
}

export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === 'akbararensa@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function computeSkyStats(wishes: Wish[]): SkyStats {
  const countryMap = new Map<string, number>();
  let totalReactions = 0;

  for (const wish of wishes) {
    totalReactions += wish.reactionCount;
    const country = wish.country.trim();
    if (country) {
      const normalized = country.slice(0, 60);
      countryMap.set(normalized, (countryMap.get(normalized) ?? 0) + 1);
    }
  }

  const countries = Array.from(countryMap.entries())
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return {
    totalWishes: wishes.length,
    totalReactions,
    countries,
  };
}
