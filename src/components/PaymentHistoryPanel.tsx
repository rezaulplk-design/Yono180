import { useState } from 'react';
import { PaymentRecord } from '../types/arcade';
import { GatewayLogo } from './PaymentLogos';

interface PaymentHistoryPanelProps {
  payments: PaymentRecord[];
  currentPlayerEmail: string;
  currentPlayerAccountId?: string;
  onUploadProof: (paymentId: string) => void;
}

const STATUS_STYLE: Record<PaymentRecord['status'], string> = {
  PENDING: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
  APPROVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
  REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
};

export function PaymentHistoryPanel({
  payments,
  currentPlayerEmail,
  currentPlayerAccountId,
  onUploadProof,
}: PaymentHistoryPanelProps) {
  const [filter, setFilter] = useState<'ALL' | 'DEPOSIT' | 'WITHDRAW' | 'PENDING'>('ALL');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const playerPayments = payments.filter(
    (p) =>
      (Boolean(currentPlayerAccountId) && p.playerAccountId === currentPlayerAccountId) ||
      p.playerEmail === currentPlayerEmail
  );

  const pendingCount = playerPayments.filter((p) => p.status === 'PENDING').length;
  const depositCount = playerPayments.filter((p) => p.type === 'DEPOSIT').length;
  const withdrawCount = playerPayments.filter((p) => p.type === 'WITHDRAW').length;

  const filtered = playerPayments.filter((p) => {
    if (filter === 'DEPOSIT') return p.type === 'DEPOSIT';
    if (filter === 'WITHDRAW') return p.type === 'WITHDRAW';
    if (filter === 'PENDING') return p.status === 'PENDING';
    return true;
  });

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-5 border border-emerald-500/20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
        <div>
          <h3 className="font-display text-base font-bold text-white">
            Payment History (Deposit &amp; Withdrawal)
          </h3>
          <p className="text-xs text-emerald-300/70 mt-0.5">
            Upload UTR number and screenshot on pending deposits for Admin verification
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `All (${playerPayments.length})` },
              { id: 'DEPOSIT', label: `Deposit (${depositCount})` },
              { id: 'WITHDRAW', label: `Withdrawal (${withdrawCount})` },
              { id: 'PENDING', label: `Pending (${pendingCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-[#081b13] text-emerald-200/80 border-emerald-500/20 hover:border-emerald-400/45 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
        {filtered.length === 0 ? (
          <div className="py-6 text-center text-xs text-emerald-300/60 bg-slate-950/45 rounded-xl border border-emerald-500/10">
            No {filter === 'ALL' ? 'deposit or withdrawal' : filter.toLowerCase()} records yet.
          </div>
        ) : (
          filtered.map((p) => {
            const needsProof =
              p.type === 'DEPOSIT' &&
              p.status === 'PENDING' &&
              (!p.referenceId.trim() || !p.screenshotDataUrl);

            return (
              <div
                key={p.id}
                className={`flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs ${
                  needsProof
                    ? 'bg-amber-500/8 border-amber-400/35'
                    : 'bg-slate-950/65 border-emerald-500/15'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GatewayLogo gateway={p.gateway} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white">
                        {p.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} · {p.gateway}
                      </span>
                      {p.playerAccountId && (
                        <span className="font-mono-tabular text-[11px] text-emerald-300/85">
                          {p.playerAccountId}
                        </span>
                      )}
                    </div>
                    {p.type === 'WITHDRAW' ? (
                      <div className="text-[11px] text-amber-200/80 font-mono-tabular mt-0.5 truncate">
                        {p.bankAccountNumber
                          ? `${p.createdAt} · A/C ${p.bankAccountNumber} · IFSC ${p.ifscCode} · Ref: ${p.referenceId}`
                          : `${p.createdAt} · UPI: ${p.upiId} · Ref: ${p.referenceId}`}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-emerald-300/70 font-mono-tabular mt-0.5">
                        <span className="truncate">
                          {p.createdAt} · UTR: {p.referenceId || 'Not Uploaded'}
                        </span>
                        {p.screenshotDataUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewUrl(p.screenshotDataUrl ?? null)}
                            className="px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[10px] font-semibold cursor-pointer"
                          >
                            View Screenshot
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
                  <span
                    className={`font-mono-tabular text-sm font-bold ${
                      p.type === 'DEPOSIT' ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {p.type === 'DEPOSIT' ? '+' : '-'}₹{p.amount.toLocaleString()}
                  </span>

                  {needsProof ? (
                    <button
                      type="button"
                      onClick={() => onUploadProof(p.id)}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      Upload UTR &amp; Screenshot
                    </button>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-wide ${STATUS_STYLE[p.status]}`}
                    >
                      {p.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="glass-panel rounded-2xl max-w-md w-full p-4 border border-emerald-400/35 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Uploaded Payment Screenshot</span>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-500/25 text-xs font-semibold text-emerald-200 cursor-pointer"
              >
                Close
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Payment screenshot"
              className="w-full max-h-[70vh] object-contain rounded-xl bg-slate-950 border border-emerald-500/20"
            />
          </div>
        </div>
      )}
    </section>
  );
}
