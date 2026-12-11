import { LedgerEntry } from '../types/arcade';

interface ActivityLedgerProps {
  entries: LedgerEntry[];
}

const CATEGORY_LABEL: Record<LedgerEntry['category'], string> = {
  SPIN: 'SPIN',
  WIN: 'WIN',
  FREE_SPINS: 'FREE SPINS',
  DEPOSIT: 'DEPOSIT',
  WITHDRAW: 'WITHDRAW',
  ADMIN: 'ADMIN',
  ACCOUNT: 'LOGIN',
};

const CATEGORY_CLASS: Record<LedgerEntry['category'], string> = {
  SPIN: 'text-emerald-300/80',
  WIN: 'text-emerald-300 font-bold',
  FREE_SPINS: 'text-amber-300 font-bold',
  DEPOSIT: 'text-teal-300 font-bold',
  WITHDRAW: 'text-rose-300 font-bold',
  ADMIN: 'text-amber-200 font-semibold',
  ACCOUNT: 'text-sky-300 font-semibold',
};

export function ActivityLedger({ entries }: ActivityLedgerProps) {
  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span aria-hidden="true">📜</span>
          <h3 className="font-display text-base font-bold text-white">
            Live Wallet & Spin Ledger
          </h3>
        </div>
        <span className="text-xs text-emerald-300/65">Auto-saved locally in browser</span>
      </div>

      <div className="max-h-48 overflow-y-auto space-y-1.5 font-mono-tabular text-xs pr-1">
        {entries.length === 0 ? (
          <div className="py-6 text-center text-emerald-300/60">
            No spins or wallet transactions recorded yet. Press Spin to begin.
          </div>
        ) : (
          entries.map((entry) => {
            const deltaStr =
              entry.delta > 0
                ? `+₹${entry.delta.toLocaleString()}`
                : entry.delta < 0
                ? `-₹${Math.abs(entry.delta).toLocaleString()}`
                : '₹0';

            return (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-3 py-2 rounded-xl bg-slate-950/60 border border-emerald-500/15"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-emerald-400/60 shrink-0">{entry.timestamp}</span>
                  <span className={`shrink-0 ${CATEGORY_CLASS[entry.category]}`}>
                    [{CATEGORY_LABEL[entry.category]}]
                  </span>
                  <span className="text-emerald-50/90 truncate">{entry.description}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                  <span
                    className={
                      entry.delta > 0
                        ? 'text-emerald-300 font-bold'
                        : entry.delta < 0
                        ? 'text-rose-300'
                        : 'text-amber-300'
                    }
                  >
                    {deltaStr}
                  </span>
                  <span className="text-emerald-400/50" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-emerald-200/80">
                    Bal: ₹{entry.balanceAfter.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
