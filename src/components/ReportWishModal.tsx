import { useState } from 'react';
import { X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { ReportReason, Wish } from '../types';

interface ReportWishModalProps {
  wish: Wish | null;
  onClose: () => void;
  onSubmit: (wishId: string, reason: ReportReason, details: string) => Promise<void>;
  t: Translations;
}

export function ReportWishModal({ wish, onClose, onSubmit, t }: ReportWishModalProps) {
  const [reason, setReason] = useState<ReportReason>('inappropriate');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!wish) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(wish.id, reason, details);
      setDetails('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040A]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="animate-modal-rise w-full max-w-md rounded-2xl border border-[#F4F1EA]/15 bg-[#070B18]/96 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl font-medium text-[#F7F3E8]">{t.reportTitle}</h3>
            <p className="mt-1 text-xs text-[#9AA5BD]">{t.reportSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#9AA5BD] hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          <label htmlFor="report-reason" className="block text-xs font-medium text-[#C8D0E0]">
            {t.reportReasonLabel}
          </label>
          <select
            id="report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason)}
            className="mt-1.5 w-full rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3 py-2.5 text-sm text-[#F7F3E8] focus:border-[#F4C97A]/70 focus:outline-none"
          >
            <option value="inappropriate">{t.reasonInappropriate}</option>
            <option value="spam">{t.reasonSpam}</option>
            <option value="harassment">{t.reasonHarassment}</option>
            <option value="other">{t.reasonOther}</option>
          </select>
        </div>

        <div className="mt-4">
          <label htmlFor="report-details" className="block text-xs font-medium text-[#C8D0E0]">
            {t.reportDetailsLabel}
          </label>
          <textarea
            id="report-details"
            rows={3}
            maxLength={300}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={t.reportDetailsPlaceholder}
            className="mt-1.5 w-full resize-none rounded-lg border border-[#F4F1EA]/15 bg-[#0B1122] px-3 py-2.5 text-sm text-[#F7F3E8] placeholder-[#6E7A94] focus:border-[#F4C97A]/70 focus:outline-none"
          />
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-full px-4 py-2 text-sm text-[#9AA5BD] hover:bg-[#F4F1EA]/10 hover:text-[#F7F3E8]"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-rose-400/90 px-5 py-2 text-sm font-medium text-[#0A0D16] transition-colors hover:bg-rose-300 disabled:opacity-50"
          >
            {t.submitReport}
          </button>
        </div>
      </form>
    </div>
  );
}
