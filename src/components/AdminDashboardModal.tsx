import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Check, EyeOff, LogOut, Shield, Trash2, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { auth, logOut, signInWithGoogle } from '../lib/firebase';
import {
  checkIsAdminUser,
  deleteWishAdmin,
  saveEventSettingsAdmin,
  subscribeAllWishesAdmin,
  subscribeReportsAdmin,
  updateReportStatusAdmin,
  updateWishStatusAdmin,
} from '../lib/firestoreService';
import type { EventSettings, ModerationReport, Wish } from '../types';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventSettings: EventSettings;
  onlineCount: number;
  onTriggerFireworks: () => void;
  t: Translations;
}

type AdminTab = 'wishes' | 'pending' | 'reports' | 'settings';

export function AdminDashboardModal({
  isOpen,
  onClose,
  eventSettings,
  onlineCount,
  onTriggerFireworks,
  t,
}: AdminDashboardModalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('wishes');
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [targetIso, setTargetIso] = useState(eventSettings.targetIso);
  const [timezone, setTimezone] = useState(eventSettings.timezone);
  const [submissionsEnabled, setSubmissionsEnabled] = useState(eventSettings.submissionsEnabled);
  const [autoApprove, setAutoApprove] = useState(eventSettings.autoApprove);
  const [celebrationActive, setCelebrationActive] = useState(eventSettings.celebrationActive);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  useEffect(() => {
    setTargetIso(eventSettings.targetIso);
    setTimezone(eventSettings.timezone);
    setSubmissionsEnabled(eventSettings.submissionsEnabled);
    setAutoApprove(eventSettings.autoApprove);
    setCelebrationActive(eventSettings.celebrationActive);
  }, [eventSettings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);
      if (!nextUser) {
        setIsAdmin(false);
        return;
      }
      setCheckingRole(true);
      const allowed = await checkIsAdminUser(
        nextUser.uid,
        nextUser.email,
        nextUser.emailVerified,
      );
      setIsAdmin(allowed);
      setCheckingRole(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!isOpen || !authReady || !isAdmin) return;
    const unsubWishes = subscribeAllWishesAdmin(setWishes, (err) => {
      console.error('Admin wishes subscription error:', err);
    });
    const unsubReports = subscribeReportsAdmin(setReports, (err) => {
      console.error('Admin reports subscription error:', err);
    });
    return () => {
      unsubWishes();
      unsubReports();
    };
  }, [isOpen, authReady, isAdmin]);

  if (!isOpen) return null;

  const pendingWishes = wishes.filter((w) => w.status === 'pending');
  const openReports = reports.filter((r) => r.status === 'open');
  const displayedWishes = tab === 'pending' ? pendingWishes : wishes;

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError(t.connectionError);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMessage(null);
    try {
      await saveEventSettingsAdmin({
        targetIso,
        timezone,
        submissionsEnabled,
        autoApprove,
        celebrationActive,
      });
      setSettingsMessage(t.settingsSaved);
    } catch {
      setSettingsMessage(t.connectionError);
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040A]/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-rise flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#F4F1EA]/15 bg-[#070B18]/96 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#F4F1EA]/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-[#F4C97A]" />
            <h2
              id="admin-console-title"
              className="font-serif text-2xl font-medium text-[#F7F3E8]"
            >
              {t.adminTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => logOut()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F4F1EA]/15 px-3 py-1.5 text-xs text-[#C8D0E0] hover:bg-[#F4F1EA]/10 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.signOut}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#9AA5BD] hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Auth gate */}
        {!authReady || checkingRole ? (
          <div className="px-6 py-16 text-center text-sm text-[#9AA5BD]">{t.loadingSky}</div>
        ) : !user ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <p className="max-w-md text-sm leading-relaxed text-[#C8D0E0]">
              {t.adminSignInPrompt}
            </p>
            {authError && <p className="mt-3 text-xs text-rose-300">{authError}</p>}
            <button
              type="button"
              onClick={handleSignIn}
              className="mt-6 rounded-full bg-[#F4C97A] px-6 py-2.5 text-sm font-semibold text-[#0A0D16] transition-colors hover:bg-[#F8D89A]"
            >
              {t.signInGoogle}
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <p className="text-sm text-rose-200">{t.notAuthorized}</p>
            <p className="mt-2 text-xs text-[#9AA5BD]">{user.email}</p>
          </div>
        ) : (
          <>
            {/* Real summary strip */}
            <div className="grid grid-cols-2 gap-4 border-b border-[#F4F1EA]/10 px-6 py-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[#9AA5BD]">{t.totalSubmitted}</p>
                <p className="mt-1 font-mono text-2xl tabular-nums text-[#F7F3E8]">
                  {wishes.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9AA5BD]">{t.pendingReview}</p>
                <p className="mt-1 font-mono text-2xl tabular-nums text-[#F4C97A]">
                  {pendingWishes.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9AA5BD]">{t.openReports}</p>
                <p className="mt-1 font-mono text-2xl tabular-nums text-rose-300">
                  {openReports.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9AA5BD]">{t.onlineNow}</p>
                <p className="mt-1 font-mono text-2xl tabular-nums text-[#9CE5D0]">
                  {onlineCount}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#F4F1EA]/10 px-6 py-3">
              {(
                [
                  { key: 'wishes', label: t.adminTabWishes },
                  { key: 'pending', label: `${t.adminTabPending} (${pendingWishes.length})` },
                  { key: 'reports', label: `${t.adminTabReports} (${openReports.length})` },
                  { key: 'settings', label: t.adminTabSettings },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    tab === item.key
                      ? 'bg-[#F4F1EA]/16 text-[#F7F3E8]'
                      : 'text-[#9AA5BD] hover:text-[#F4F1EA]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="sky-scroll flex-1 overflow-y-auto px-6 py-4">
              {(tab === 'wishes' || tab === 'pending') && (
                displayedWishes.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#8C98B2]">
                    {tab === 'pending' ? t.noPendingWishes : t.noWishesYet}
                  </p>
                ) : (
                  <div className="divide-y divide-[#F4F1EA]/10">
                    {displayedWishes.map((w) => {
                      const statusLabel =
                        w.status === 'approved'
                          ? t.statusApproved
                          : w.status === 'pending'
                            ? t.statusPending
                            : w.status === 'hidden'
                              ? t.statusHidden
                              : t.statusRejected;
                      const author =
                        w.isAnonymous || !w.displayName ? t.anonymousName : w.displayName;
                      return (
                        <div key={w.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA5BD]">
                              <span className="font-medium text-[#F4F1EA]">{author}</span>
                              {w.country && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{w.country}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  w.status === 'approved'
                                    ? 'text-[#9CE5D0]'
                                    : w.status === 'pending'
                                      ? 'text-[#F4C97A]'
                                      : 'text-rose-300'
                                }
                              >
                                {statusLabel}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#E4E0D5] break-words">
                              {w.message}
                            </p>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {w.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => updateWishStatusAdmin(w.id, 'approved')}
                                className="inline-flex items-center gap-1 rounded-full border border-[#9CE5D0]/30 px-3 py-1.5 text-xs text-[#9CE5D0] hover:bg-[#9CE5D0]/12"
                              >
                                <Check className="h-3.5 w-3.5" />
                                {t.actionApprove}
                              </button>
                            )}
                            {w.status !== 'hidden' && (
                              <button
                                type="button"
                                onClick={() => updateWishStatusAdmin(w.id, 'hidden')}
                                className="inline-flex items-center gap-1 rounded-full border border-[#F4F1EA]/15 px-3 py-1.5 text-xs text-[#C8D0E0] hover:bg-[#F4F1EA]/10"
                              >
                                <EyeOff className="h-3.5 w-3.5" />
                                {t.actionHide}
                              </button>
                            )}
                            {confirmDeleteId === w.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteWishAdmin(w.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-full bg-rose-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-400"
                              >
                                {t.confirm}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(w.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-rose-400/25 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/12"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {t.actionDelete}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {tab === 'reports' && (
                reports.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#8C98B2]">{t.noOpenReports}</p>
                ) : (
                  <div className="divide-y divide-[#F4F1EA]/10">
                    {reports.map((rep) => {
                      const linkedWish = wishes.find((w) => w.id === rep.wishId);
                      return (
                        <div key={rep.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA5BD]">
                              <span className="font-medium text-rose-300">{rep.reason}</span>
                              <span aria-hidden="true">·</span>
                              <span>{rep.status}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{rep.wishId.slice(0, 14)}</span>
                            </div>
                            {rep.details && (
                              <p className="mt-1 text-sm text-[#E4E0D5]">{rep.details}</p>
                            )}
                            {linkedWish && (
                              <p className="mt-1.5 truncate font-serif text-base italic text-[#9AA5BD]">
                                “{linkedWish.message}”
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {linkedWish && linkedWish.status !== 'hidden' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateWishStatusAdmin(linkedWish.id, 'hidden');
                                  await updateReportStatusAdmin(rep.id, 'resolved');
                                }}
                                className="rounded-full border border-rose-400/30 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-500/12"
                              >
                                {t.actionHide}
                              </button>
                            )}
                            {rep.status === 'open' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateReportStatusAdmin(rep.id, 'resolved')}
                                  className="rounded-full border border-[#9CE5D0]/30 px-3 py-1.5 text-xs text-[#9CE5D0] hover:bg-[#9CE5D0]/12"
                                >
                                  {t.actionResolve}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateReportStatusAdmin(rep.id, 'dismissed')}
                                  className="rounded-full border border-[#F4F1EA]/15 px-3 py-1.5 text-xs text-[#C8D0E0] hover:bg-[#F4F1EA]/10"
                                >
                                  {t.actionDismiss}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {tab === 'settings' && (
                <form onSubmit={handleSaveSettings} className="max-w-xl space-y-5 py-2">
                  <h3 className="font-serif text-2xl text-[#F7F3E8]">{t.settingsHeading}</h3>

                  <div>
                    <label htmlFor="set-iso" className="block text-xs font-medium text-[#C8D0E0]">
                      {t.targetIsoLabel}
                    </label>
                    <input
                      id="set-iso"
                      type="text"
                      value={targetIso}
                      onChange={(e) => setTargetIso(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3.5 py-2.5 font-mono text-sm text-[#F7F3E8] focus:border-[#F4C97A]/70 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-tz" className="block text-xs font-medium text-[#C8D0E0]">
                      {t.timezoneLabel}
                    </label>
                    <input
                      id="set-tz"
                      type="text"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3.5 py-2.5 text-sm text-[#F7F3E8] focus:border-[#F4C97A]/70 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-3 pt-1">
                    <label className="flex cursor-pointer items-center gap-3 text-sm text-[#E4E0D5]">
                      <input
                        type="checkbox"
                        checked={submissionsEnabled}
                        onChange={(e) => setSubmissionsEnabled(e.target.checked)}
                        className="h-4 w-4 accent-[#F4C97A]"
                      />
                      <span>{t.submissionsEnabledLabel}</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-3 text-sm text-[#E4E0D5]">
                      <input
                        type="checkbox"
                        checked={autoApprove}
                        onChange={(e) => setAutoApprove(e.target.checked)}
                        className="h-4 w-4 accent-[#F4C97A]"
                      />
                      <span>{t.autoApproveLabel}</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-3 text-sm text-[#E4E0D5]">
                      <input
                        type="checkbox"
                        checked={celebrationActive}
                        onChange={(e) => setCelebrationActive(e.target.checked)}
                        className="h-4 w-4 accent-[#F4C97A]"
                      />
                      <span>{t.celebrationActiveLabel}</span>
                    </label>
                  </div>

                  {settingsMessage && (
                    <p className="text-xs text-[#9CE5D0]">{settingsMessage}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="rounded-full bg-[#F4C97A] px-6 py-2.5 text-sm font-semibold text-[#0A0D16] hover:bg-[#F8D89A] disabled:opacity-50"
                    >
                      {t.saveSettings}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerFireworks();
                        onClose();
                      }}
                      className="rounded-full border border-[#F4F1EA]/20 px-5 py-2.5 text-sm text-[#F4F1EA] hover:bg-[#F4F1EA]/10"
                    >
                      {t.previewFireworks}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
