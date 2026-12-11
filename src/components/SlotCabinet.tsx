import { SCATTER_SYMBOL } from '../data/natureRooms';
import { NatureRoom, ReelPhase, SpinOutcome } from '../types/arcade';
import { AnimatedRupees } from './AnimatedRupees';
import { TaashCard } from './TaashCard';
import { WonderfulSymbolTile } from './WonderfulSymbolTile';

const BET_PRESETS = [1, 10, 50, 100, 500, 2500];

interface SlotCabinetProps {
  isOpen: boolean;
  accountId: string;
  balance: number;
  room: NatureRoom;
  displayGrid: string[][];
  reelPhases: [ReelPhase, ReelPhase, ReelPhase, ReelPhase];
  isSpinning: boolean;
  teaseActive: boolean;
  betAmount: number;
  freeSpins: number;
  autoSpin: boolean;
  soundEnabled: boolean;
  statusMessage: string;
  lastOutcome: SpinOutcome | null;
  floatingPayout: { amount: number; label: string; key: number; isBigWin?: boolean } | null;
  onClose: () => void;
  onSpin: () => void;
  onChangeBet: (nextBet: number) => void;
  onToggleAutoSpin: () => void;
  onToggleSound: () => void;
}

export function SlotCabinet({
  isOpen,
  accountId,
  balance,
  room,
  displayGrid,
  reelPhases,
  isSpinning,
  teaseActive,
  betAmount,
  freeSpins,
  autoSpin,
  soundEnabled,
  statusMessage,
  lastOutcome,
  floatingPayout,
  onClose,
  onSpin,
  onChangeBet,
  onToggleAutoSpin,
  onToggleSound,
}: SlotCabinetProps) {
  if (!isOpen) return null;

  const isFreeMode = freeSpins > 0;
  const isSuperAce = room.id === 31;
  const isWonderfulJili = room.id === 1 || room.id === 2 || room.id === 3;
  const cabinetModelClass = `cabinet-model-${room.modelVariant}`;
  const tileShapeClass = `tile-shape-${room.tileShape}`;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/82 backdrop-blur-md p-2 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSpinning) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${room.name} game window`}
    >
      <section className="glass-panel rounded-2xl w-full max-w-[464px] max-h-[97dvh] overflow-y-auto p-2.5 sm:p-4 border border-emerald-300/25 shadow-2xl my-auto flex flex-col">
        {/* Mobile-Soft Bordered Header: ONLY Game Title, User Account ID, Money (Balance), Sound & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 sm:pb-2.5 border-b border-emerald-300/18">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-sm sm:text-lg font-bold text-emerald-50 truncate">
              {room.name}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 ml-auto shrink-0">
            {/* Account ID Box */}
            <div className="bg-[#081b13]/90 border border-emerald-300/25 rounded-lg sm:rounded-xl px-2 py-0.5 sm:px-2.5 sm:py-1 text-left">
              <div className="text-[8px] sm:text-[9px] uppercase tracking-wider text-emerald-200/65 leading-tight">
                ID
              </div>
              <div className="text-[10px] sm:text-xs font-mono-tabular font-bold text-white whitespace-nowrap">
                {accountId}
              </div>
            </div>

            {/* Money / Balance Box */}
            <div className="bg-[#081b13]/90 border border-amber-300/35 rounded-lg sm:rounded-xl px-2 py-0.5 sm:px-2.5 sm:py-1 text-left">
              <div className="text-[8px] sm:text-[9px] uppercase tracking-wider text-amber-200/75 leading-tight">
                Money
              </div>
              <div className="text-[10px] sm:text-xs font-mono-tabular font-extrabold text-emerald-300 whitespace-nowrap">
                <AnimatedRupees value={balance} durationMs={700} />
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              aria-label={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#081b13]/90 hover:bg-[#0e2a1e] border border-emerald-300/25 text-emerald-200/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {soundEnabled ? (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-none stroke-current" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-none stroke-current" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M23 9l-6 6M17 9l6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={onClose}
              aria-label="Close game"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#081b13]/90 hover:bg-[#0e2a1e] border border-emerald-300/25 text-emerald-200/85 hover:text-white flex items-center justify-center text-base sm:text-lg leading-none transition-colors cursor-pointer disabled:opacity-45 shrink-0"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Soft Compact Status Strip */}
        <div className="my-1.5 sm:my-2.5 flex items-center justify-center">
          <div
            className={`w-full text-center py-1 sm:py-1.5 px-2.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-medium transition-colors truncate ${
              teaseActive
                ? 'bg-amber-500/12 border-amber-300/50 text-amber-200'
                : 'bg-[#081a12]/80 border-emerald-300/22 text-emerald-100/85'
            }`}
          >
            {statusMessage}
          </div>
        </div>

        {/* Mobile-Soft & Distinct Per-Game 4x4 Slot Cabinet */}
        <div
          className={`slot-cabinet ${cabinetModelClass} rounded-2xl p-2 sm:p-3 mx-auto w-full ${
            isSuperAce
              ? 'max-w-[292px] sm:max-w-[356px]'
              : 'max-w-[306px] sm:max-w-[376px]'
          } ${teaseActive ? 'tease-active' : ''}`}
        >
          {floatingPayout && (
            <div key={floatingPayout.key} className="float-payout text-center">
              <div
                className={`px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-[#06150e]/95 shadow-2xl border ${
                  floatingPayout.isBigWin && floatingPayout.amount > 0
                    ? 'border-amber-300 ring-2 ring-amber-400/35'
                    : 'border-amber-300/65'
                }`}
              >
                {floatingPayout.isBigWin && floatingPayout.amount > 0 && (
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.22em] text-amber-300 mb-0.5">
                    BIG WIN
                  </div>
                )}
                <div className="text-[10px] sm:text-[11px] font-semibold text-amber-200 whitespace-nowrap">
                  {floatingPayout.label}
                </div>
                <div className="text-lg sm:text-2xl font-extrabold text-amber-300 font-mono-tabular whitespace-nowrap mt-0.5">
                  {floatingPayout.amount > 0 ? (
                    <AnimatedRupees
                      value={floatingPayout.amount}
                      prefix="+"
                      startFromZero
                      durationMs={floatingPayout.isBigWin ? 1650 : 1000}
                      enableSoundTicks
                    />
                  ) : (
                    '₹0 · +6 Free Spins'
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Soft Bordered Reel Labels */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mb-1.5 sm:mb-2 text-center text-[9px] sm:text-[10px] font-medium tracking-wide text-emerald-100/75">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={`py-0.5 rounded-md sm:rounded-lg border ${
                  num === 4 && teaseActive
                    ? 'border-amber-300/55 bg-amber-500/12 text-amber-200 font-semibold'
                    : isSuperAce
                    ? 'border-amber-300/25 bg-[#091e15]/75'
                    : 'border-emerald-300/20 bg-[#091e15]/75'
                }`}
              >
                Reel {num}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {[0, 1, 2, 3].map((colIdx) => {
              const phase = reelPhases[colIdx];
              const phaseClass =
                phase === 'spinning'
                  ? 'spinning'
                  : phase === 'anticipation'
                  ? 'anticipation'
                  : phase === 'stopped'
                  ? 'stopped'
                  : '';

              return (
                <div key={colIdx} className={`reel-col ${phaseClass}`}>
                  {[0, 1, 2, 3].map((rowIdx) => {
                    const symbol = displayGrid[colIdx]?.[rowIdx] ?? room.symbols[0];
                    const cellKey = `${colIdx}-${rowIdx}`;
                    const isSettled = !isSpinning && (phase === 'stopped' || phase === 'idle');
                    const isScatter =
                      symbol === SCATTER_SYMBOL &&
                      (phase === 'stopped' || (!isSpinning && lastOutcome?.scatterCells.has(cellKey)));
                    const isWin =
                      isSettled && Boolean(lastOutcome?.winningCells.has(cellKey));

                    return (
                      <div
                        key={rowIdx}
                        className={`symbol-cell ${tileShapeClass} ${
                          isSuperAce ? 'is-taash-cell' : isWonderfulJili ? 'is-wonderful-cell' : ''
                        } ${isScatter ? 'is-scatter' : ''} ${isWin ? 'is-win' : ''}`}
                      >
                        {isSuperAce ? (
                          <TaashCard
                            symbol={symbol}
                            isScatter={Boolean(symbol === SCATTER_SYMBOL && phase !== 'spinning')}
                            isWin={Boolean(isWin)}
                          />
                        ) : isWonderfulJili ? (
                          <WonderfulSymbolTile
                            symbol={symbol}
                            isScatter={Boolean(symbol === SCATTER_SYMBOL && phase !== 'spinning')}
                            isWin={Boolean(isWin)}
                          />
                        ) : (
                          <>
                            <span className="symbol-emoji" aria-hidden="true">
                              {symbol}
                            </span>
                            {symbol === SCATTER_SYMBOL && phase !== 'spinning' && (
                              <span className="text-[7px] sm:text-[8px] font-bold tracking-wider text-amber-200/90 mt-0.5">
                                BONUS
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Soft Mobile-Friendly Stake & Thumb Spin Controls */}
        <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-emerald-300/18 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 bg-[#081a12]/80 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border border-emerald-300/22">
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-emerald-200/80 whitespace-nowrap">
                Stake
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={isSpinning || betAmount <= 1}
                  onClick={() =>
                    onChangeBet(
                      Math.max(1, betAmount - (betAmount > 100 ? 50 : betAmount > 10 ? 5 : 1))
                    )
                  }
                  aria-label="Decrease bet"
                  className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-[#0d271c] hover:bg-[#133628] border border-emerald-300/25 text-emerald-100 font-bold text-sm disabled:opacity-45 cursor-pointer"
                >
                  -
                </button>
                <div className="relative flex items-center">
                  <span className="absolute left-2 text-xs font-bold text-amber-300 pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={2500}
                    disabled={isSpinning}
                    value={betAmount}
                    onChange={(e) => {
                      const parsed = Math.floor(Number(e.target.value));
                      if (Number.isFinite(parsed)) {
                        onChangeBet(Math.max(1, Math.min(2500, parsed)));
                      }
                    }}
                    aria-label="Spin bet in Rupees"
                    className="w-[70px] sm:w-[74px] bg-[#0d271c] border border-emerald-300/28 rounded-lg pl-5 pr-1.5 py-1 text-xs font-mono-tabular font-bold text-white focus:outline-none focus:border-emerald-300"
                  />
                </div>
                <button
                  type="button"
                  disabled={isSpinning || betAmount >= 2500}
                  onClick={() =>
                    onChangeBet(
                      Math.min(2500, betAmount + (betAmount >= 100 ? 50 : betAmount >= 10 ? 5 : 1))
                    )
                  }
                  aria-label="Increase bet"
                  className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-[#0d271c] hover:bg-[#133628] border border-emerald-300/25 text-emerald-100 font-bold text-sm disabled:opacity-45 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-6 sm:flex sm:flex-wrap items-center gap-1">
              {BET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => onChangeBet(preset)}
                  className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-mono-tabular font-semibold border transition-colors cursor-pointer disabled:opacity-50 text-center ${
                    betAmount === preset
                      ? 'bg-amber-300 text-slate-950 border-amber-200'
                      : 'bg-[#0d271c]/90 text-emerald-100/85 border-emerald-300/22 hover:border-emerald-300/45'
                  }`}
                >
                  ₹{preset >= 1000 ? `${preset / 1000}k` : preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoSpin}
              className={`min-h-[44px] px-4 py-2 rounded-xl border font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-300 ${
                autoSpin
                  ? 'bg-emerald-500/20 border-emerald-300/70 text-emerald-100'
                  : 'bg-[#0a2117] hover:bg-[#0f2d20] border-emerald-300/28 text-emerald-100/85'
              }`}
            >
              {autoSpin ? 'Auto: On' : 'Auto'}
            </button>
            <button
              type="button"
              onClick={onSpin}
              disabled={isSpinning}
              className={`btn-spin min-h-[44px] flex-1 px-6 py-2 rounded-xl border text-white font-bold text-sm sm:text-base tracking-wide cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isFreeMode
                  ? 'free-mode border-amber-200/45'
                  : 'border-emerald-300/40'
              }`}
            >
              {isSpinning
                ? 'Spinning...'
                : isFreeMode
                ? `Free Spin (${freeSpins})`
                : `Spin · ₹${betAmount.toLocaleString()}`}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
