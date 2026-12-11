import { SpinHistoryEntry } from '../types/westernSlot';
import { formatCredits, getPaytableSummary } from '../utils/westernEngine';
import { WesternSymbolTile } from './WesternSymbols';

export type WesternModalType = 'feature_buy' | 'paytable' | 'history' | 'menu' | null;

interface WesternModalsProps {
  activeModal: WesternModalType;
  credits: number;
  bet: number;
  soundEnabled: boolean;
  turboMode: boolean;
  history: SpinHistoryEntry[];
  onClose: () => void;
  onBuyFeature: (type: 'NORMAL' | 'SUPER') => void;
  onOpenDeposit: () => void;
  onExitGame: () => void;
  onToggleSound: () => void;
  onToggleTurbo: () => void;
}

export function WesternModals({
  activeModal,
  credits,
  bet,
  soundEnabled,
  turboMode,
  history,
  onClose,
  onBuyFeature,
  onOpenDeposit,
  onExitGame,
  onToggleSound,
  onToggleTurbo,
}: WesternModalsProps) {
  if (!activeModal) return null;

  const freeSpinsCost = Number((bet * 75).toFixed(2));
  const superFreeSpinsCost = Number((bet * 150).toFixed(2));
  const paytable = getPaytableSummary();

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="western-wood-panel rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-4 sm:p-5 border-2 border-amber-600/70 shadow-2xl text-amber-50 my-auto">
        <div className="flex items-center justify-between pb-3 border-b border-amber-500/30">
          <h2 className="font-display text-lg font-extrabold tracking-wide text-amber-300">
            {activeModal === 'feature_buy' && 'Feature Buy'}
            {activeModal === 'paytable' && '3600 Ways & Paytable'}
            {activeModal === 'history' && 'Spin History'}
            {activeModal === 'menu' && 'Wild Bounty 3600 · Menu'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-lg bg-amber-950/80 hover:bg-amber-900 border border-amber-500/40 text-amber-200 font-bold text-lg flex items-center justify-center cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* FEATURE BUY MODAL */}
        {activeModal === 'feature_buy' && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-amber-100/80">
              Trigger Free Spins immediately with escalating cascade multipliers up to{' '}
              <strong className="text-amber-300">x1024</strong>.
            </p>

            <div className="p-3.5 rounded-xl bg-[#241208]/90 border border-amber-500/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-amber-300">
                    Free Spins Feature
                  </div>
                  <div className="text-[11px] text-amber-100/75">
                    3 Scatters · 10 Free Spins · Starts at x1
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="text-[10px] text-amber-200/70">75× Bet</div>
                  <div className="text-sm font-extrabold text-yellow-300">
                    ₹{formatCredits(freeSpinsCost)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={credits < freeSpinsCost}
                onClick={() => onBuyFeature('NORMAL')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 hover:brightness-110 disabled:opacity-45 text-amber-950 font-display font-extrabold text-xs tracking-wider cursor-pointer border border-yellow-200/70"
              >
                {credits < freeSpinsCost
                  ? 'Insufficient Wallet Balance'
                  : `Buy Free Spins (₹${formatCredits(freeSpinsCost)})`}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#2b1008]/90 border border-orange-400/50 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-orange-300">
                    Super Free Spins
                  </div>
                  <div className="text-[11px] text-amber-100/75">
                    2 Scatters + 1 Super Scatter · Starts at x8!
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="text-[10px] text-amber-200/70">150× Bet</div>
                  <div className="text-sm font-extrabold text-orange-300">
                    ₹{formatCredits(superFreeSpinsCost)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={credits < superFreeSpinsCost}
                onClick={() => onBuyFeature('SUPER')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-b from-yellow-300 via-orange-500 to-red-700 hover:brightness-110 disabled:opacity-45 text-white font-display font-extrabold text-xs tracking-wider cursor-pointer border border-yellow-200/70 shadow-lg"
              >
                {credits < superFreeSpinsCost
                  ? 'Insufficient Wallet Balance'
                  : `Buy Super Spins (₹${formatCredits(superFreeSpinsCost)})`}
              </button>
            </div>

            {credits < freeSpinsCost && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDeposit();
                }}
                className="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer border border-emerald-400/40"
              >
                + Deposit Funds to Wallet
              </button>
            )}
          </div>
        )}

        {/* PAYTABLE & RULES MODAL */}
        {activeModal === 'paytable' && (
          <div className="mt-4 space-y-3">
            <div className="p-3 rounded-xl bg-[#241208]/90 border border-amber-500/35 text-xs space-y-1 text-amber-100/85">
              <div>
                <strong className="text-amber-300">3600 Ways (3-4-5-5-4-3):</strong> Match symbols left-to-right starting on Reel 1 across 3+ consecutive reels.
              </div>
              <div>
                <strong className="text-amber-300">Golden Frame Wilds:</strong> Winning gold-framed symbols on middle reels transform into <strong>WILD</strong> for the next cascade!
              </div>
              <div>
                <strong className="text-amber-300">Multiplier Trail:</strong> Each winning cascade doubles the trail (x1 → x2 → x4 … up to <strong>x1024</strong>).
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {paytable.map((item) => (
                <div
                  key={item.kind}
                  className="flex items-center gap-3 p-2 rounded-xl bg-[#1e0e06]/90 border border-amber-500/25"
                >
                  <div className="w-12 h-12 shrink-0">
                    <WesternSymbolTile
                      cell={{ uid: `pt-${item.kind}`, kind: item.kind, goldFramed: false }}
                      compact
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-200">{item.label}</div>
                    <div className="text-[11px] text-amber-100/75 font-mono-tabular">
                      {item.payouts}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SPIN HISTORY MODAL */}
        {activeModal === 'history' && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-amber-200/80">
              <span>Recent Spins (Wild Bounty 3600)</span>
              <span className="font-mono-tabular">{history.length} recorded</span>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {history.length === 0 ? (
                <div className="py-10 text-center text-xs text-amber-200/65">
                  Press SPIN to record your first cascade round.
                </div>
              ) : (
                history.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e0e06]/90 border border-amber-500/25 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-amber-100">
                        {entry.mode === 'FEATURE_BUY'
                          ? 'Feature Buy'
                          : entry.mode === 'FREE_SPIN'
                          ? 'Free Spin'
                          : 'Base Spin'}
                        <span className="text-amber-300/70 font-normal"> · {entry.timestamp}</span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-amber-200/70">
                        Bet: ₹{formatCredits(entry.bet)} · Cascades: {entry.cascadesCount} · Max x
                        {entry.maxMultiplier}
                      </div>
                    </div>
                    <div
                      className={`font-mono-tabular font-bold shrink-0 ${
                        entry.totalWin > 0 ? 'text-yellow-300' : 'text-amber-200/50'
                      }`}
                    >
                      {entry.totalWin > 0 ? `+₹${formatCredits(entry.totalWin)}` : '₹0.00'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* GAME MENU */}
        {activeModal === 'menu' && (
          <div className="mt-4 space-y-3">
            <div className="p-3 rounded-xl bg-[#241208]/90 border border-amber-500/35 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-amber-200/75">Yono180 Wallet Balance</div>
                <div className="text-lg font-mono-tabular font-extrabold text-yellow-300">
                  ₹{formatCredits(credits)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDeposit();
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer border border-emerald-300/40"
              >
                + Deposit
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onToggleSound}
                className="py-2.5 px-3 rounded-xl bg-[#241208]/90 hover:bg-[#331a0c] border border-amber-500/35 text-xs font-semibold text-amber-100 cursor-pointer"
              >
                Sound: {soundEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={onToggleTurbo}
                className="py-2.5 px-3 rounded-xl bg-[#241208]/90 hover:bg-[#331a0c] border border-amber-500/35 text-xs font-semibold text-amber-100 cursor-pointer"
              >
                Speed: {turboMode ? '2.0X Turbo' : '1.0X Normal'}
              </button>
            </div>

            <button
              type="button"
              onClick={onExitGame}
              className="w-full py-2.5 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-500/35 text-amber-200 text-xs font-semibold cursor-pointer"
            >
              &larr; Return to PG Lobby
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
