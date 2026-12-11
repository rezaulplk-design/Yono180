import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReelBoard, SpinHistoryEntry } from '../types/westernSlot';
import { launchConfetti } from '../utils/confetti';
import { soundEngine } from '../utils/soundEngine';
import {
  BET_STEPS,
  cloneBoard,
  createShowcaseBoard,
  formatCredits,
  MULTIPLIER_TRAIL,
  REEL_HEIGHTS,
  resolveSpin,
  roundCredits,
} from '../utils/westernEngine';
import { WesternModals, WesternModalType } from './WesternModals';
import { WesternSymbolTile } from './WesternSymbols';

const IDLE_HINTS = [
  'WINNING GOLD FRAMED SYMBOLS TRANSFORM TO WILD!',
  '3600 WAYS TO WIN · MULTIPLIER TRAIL UP TO X1024!',
  '3+ SCATTERS TRIGGER FREE SPINS · SUPER SCATTER STARTS AT X8!',
];

interface WesternSlotCabinetProps {
  isOpen: boolean;
  accountId: string;
  balance: number;
  soundEnabled: boolean;
  onClose: () => void;
  onOpenDeposit: () => void;
  onToggleSound: () => void;
  onDebitSpin: (amount: number, description: string) => boolean;
  onCreditWin: (amount: number, description: string) => void;
}

function formatCountdown(secondsLeft: number): string {
  const s = Math.max(0, Math.floor(secondsLeft));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function LonghornSkullSvg() {
  return (
    <svg
      viewBox="0 0 240 120"
      className="w-[clamp(96px,15.5dvh,152px)] h-auto drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)] pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hornGradCab" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d6c5ad" />
          <stop offset="55%" stopColor="#8c7559" />
          <stop offset="100%" stopColor="#3a2818" />
        </linearGradient>
        <linearGradient id="skullBoneCab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5e6cf" />
          <stop offset="50%" stopColor="#cbb291" />
          <stop offset="100%" stopColor="#846848" />
        </linearGradient>
      </defs>
      <path
        d="M90 36 C60 40 28 24 10 4 C16 32 42 56 84 52 Z"
        fill="url(#hornGradCab)"
        stroke="#27190e"
        strokeWidth="2.5"
      />
      <path
        d="M150 36 C180 40 212 24 230 4 C224 32 198 56 156 52 Z"
        fill="url(#hornGradCab)"
        stroke="#27190e"
        strokeWidth="2.5"
      />
      <path
        d="M84 30 Q120 14 156 30 L161 52 Q152 65 142 66 L133 108 L124 114 L120 96 L116 114 L107 108 L98 66 Q88 65 79 52 Z"
        fill="url(#skullBoneCab)"
        stroke="#2a1a0d"
        strokeWidth="2.5"
      />
      <ellipse cx="97" cy="54" rx="9" ry="7" fill="#231208" />
      <ellipse cx="143" cy="54" rx="9" ry="7" fill="#231208" />
      <path d="M115 80 L120 72 L125 80 L123 94 L117 94 Z" fill="#2a1609" />
      <path d="M120 26 L118 44 L123 52" stroke="#573d26" strokeWidth="1.6" fill="none" />
      <circle cx="111" cy="67" r="3" fill="#1c0d04" stroke="#6f5339" strokeWidth="1" />
    </svg>
  );
}

function PlayerPortraitSvg() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="avatarBgCab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill="url(#avatarBgCab)" />
      <path d="M10 64 C14 48 50 48 54 64 Z" fill="#78350f" />
      <path d="M22 50 L32 60 L42 50" fill="#dc2626" />
      <circle cx="32" cy="31" r="13" fill="#e2a878" />
      <path d="M19 27 C19 18 45 18 45 27 Z" fill="#29170b" />
      <path d="M8 23 Q32 29 56 23 Q50 18 32 20 Q14 18 8 23 Z" fill="#5c2d14" stroke="#fbbf24" strokeWidth="1" />
      <path d="M20 20 L23 9 Q32 6 41 9 L44 20 Z" fill="#451a03" />
      <circle cx="27.5" cy="31" r="1.6" fill="#1c0f06" />
      <circle cx="36.5" cy="31" r="1.6" fill="#1c0f06" />
      <path d="M27 37 Q32 41 37 37" stroke="#5c2610" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function WesternSlotCabinet({
  isOpen,
  accountId,
  balance,
  soundEnabled,
  onClose,
  onOpenDeposit,
  onToggleSound,
  onDebitSpin,
  onCreditWin,
}: WesternSlotCabinetProps) {
  const [betIndex, setBetIndex] = useState<number>(2); // 1
  const [turboMode, setTurboMode] = useState<boolean>(false);
  const [history, setHistory] = useState<SpinHistoryEntry[]>([]);
  const [board, setBoard] = useState<ReelBoard>(() => createShowcaseBoard());
  const [spinningCols, setSpinningCols] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [isBusy, setIsBusy] = useState(false);

  const [activeMultiplier, setActiveMultiplier] = useState<number>(1);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [freeSpinStartMult, setFreeSpinStartMult] = useState<number>(1);
  const [currentSpinWin, setCurrentSpinWin] = useState<number>(0);
  const [bannerText, setBannerText] = useState<string>(IDLE_HINTS[0]);
  const [winPopup, setWinPopup] = useState<{ key: number; amount: number; label: string } | null>(
    null
  );

  const [autoSpinsLeft, setAutoSpinsLeft] = useState<number>(0);
  const [showAutoMenu, setShowAutoMenu] = useState(false);
  const [activeModal, setActiveModal] = useState<WesternModalType>(null);

  const [vaultSeconds, setVaultSeconds] = useState<number>(429); // 00:07:09
  const [vaultExpanded, setVaultExpanded] = useState<boolean>(true);
  const [bgFailed, setBgFailed] = useState(false);

  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const freeSpinsRef = useRef(freeSpinsLeft);
  freeSpinsRef.current = freeSpinsLeft;

  const bet = BET_STEPS[betIndex];

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => {
      setVaultSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isBusy) return;
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % IDLE_HINTS.length;
      setBannerText(IDLE_HINTS[idx]);
    }, 4500);
    return () => window.clearInterval(id);
  }, [isOpen, isBusy]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const multiplierWindow = useMemo(() => {
    const idx = Math.max(
      0,
      MULTIPLIER_TRAIL.findIndex((m) => m === activeMultiplier)
    );
    const len = MULTIPLIER_TRAIL.length;
    return [-2, -1, 0, 1, 2].map((off) => {
      const wrapped = (idx + off + len) % len;
      return {
        value: MULTIPLIER_TRAIL[wrapped],
        isCenter: off === 0,
        offset: off,
      };
    });
  }, [activeMultiplier]);

  const executeSpin = useCallback(
    (featureBuyMode: 'NORMAL' | 'SUPER' | null = null) => {
      if (isBusy) return;

      const isUsingFreeSpin = featureBuyMode === null && freeSpinsRef.current > 0;
      const buyCost =
        featureBuyMode === 'SUPER'
          ? roundCredits(bet * 150)
          : featureBuyMode === 'NORMAL'
          ? roundCredits(bet * 75)
          : 0;
      const spinCost = featureBuyMode ? buyCost : isUsingFreeSpin ? 0 : bet;

      if (spinCost > 0) {
        const ok = onDebitSpin(
          spinCost,
          featureBuyMode
            ? `Wild Bounty 3600 Feature Buy (${featureBuyMode})`
            : 'Wild Bounty 3600 Spin'
        );
        if (!ok) {
          setAutoSpinsLeft(0);
          setBannerText('INSUFFICIENT WALLET BALANCE — TAP + TO DEPOSIT!');
          return;
        }
      }

      clearScheduledTimers();
      setIsBusy(true);
      setShowAutoMenu(false);
      setCurrentSpinWin(0);
      setWinPopup(null);

      if (isUsingFreeSpin) {
        setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
      }

      const startMult = isUsingFreeSpin ? freeSpinStartMult : 1;
      setActiveMultiplier(startMult);
      setBannerText(
        featureBuyMode
          ? featureBuyMode === 'SUPER'
            ? 'SUPER FEATURE BUY — INCOMING SUPER SCATTER!'
            : 'FEATURE BUY — INCOMING SCATTERS!'
          : isUsingFreeSpin
          ? `FREE SPIN ACTIVE (${Math.max(0, freeSpinsRef.current - 1)} LEFT)`
          : '3600 WAYS SPINNING...'
      );

      soundEngine.playSpinStart();
      setSpinningCols([true, true, true, true, true, true]);

      const evaluation = resolveSpin({
        bet,
        startMultiplier: startMult,
        isFreeSpin: isUsingFreeSpin,
        featureBuyMode,
      });

      const speedFactor = turboMode ? 0.52 : 1;
      const colStopBase = Math.round(360 * speedFactor);
      const colStopStep = Math.round(135 * speedFactor);

      REEL_HEIGHTS.forEach((_, colIdx) => {
        const tCol = window.setTimeout(() => {
          setBoard((prev) => {
            const next = cloneBoard(prev);
            next[colIdx] = evaluation.initialBoard[colIdx].map((c) => ({
              ...c,
              isEntering: true,
            }));
            return next;
          });
          setSpinningCols((prev) => prev.map((v, idx) => (idx === colIdx ? false : v)));

          const hasScatterInCol = evaluation.initialBoard[colIdx].some(
            (c) => c.kind === 'SCATTER' || c.kind === 'SUPER_SCATTER'
          );
          soundEngine.playReelStop(colIdx, hasScatterInCol);
        }, colStopBase + colIdx * colStopStep);
        timersRef.current.push(tCol);
      });

      const allStoppedTime =
        colStopBase + (REEL_HEIGHTS.length - 1) * colStopStep + Math.round(180 * speedFactor);

      const runCascadeStep = (stepIndex: number, cumulativeWin: number) => {
        if (stepIndex >= evaluation.cascades.length) {
          const totalWon = evaluation.totalWin;
          if (totalWon > 0) {
            onCreditWin(
              totalWon,
              `Wild Bounty 3600 (${evaluation.cascades.length} Cascades · Max x${evaluation.maxMultiplierReached})`
            );
            if (totalWon >= bet * 10) {
              launchConfetti(fxCanvasRef.current);
            }
          }

          if (evaluation.freeSpinsAwarded > 0) {
            setFreeSpinsLeft((prev) => prev + evaluation.freeSpinsAwarded);
            setFreeSpinStartMult((prev) =>
              Math.max(prev, evaluation.startingFreeSpinMultiplier)
            );
            setBannerText(
              `+${evaluation.freeSpinsAwarded} FREE SPINS! (START x${evaluation.startingFreeSpinMultiplier})`
            );
            setWinPopup({
              key: Date.now(),
              amount: totalWon,
              label: `+${evaluation.freeSpinsAwarded} FREE SPINS!`,
            });
            soundEngine.playBigWinFanfare();
          } else if (totalWon > 0) {
            setBannerText(
              `TOTAL WIN +₹${formatCredits(totalWon)} (MAX x${evaluation.maxMultiplierReached})`
            );
          } else {
            setBannerText('WINNING GOLD FRAMED SYMBOLS TRANSFORM TO WILD!');
          }

          const historyEntry: SpinHistoryEntry = {
            id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            bet,
            totalWin: totalWon,
            maxMultiplier: evaluation.maxMultiplierReached,
            cascadesCount: evaluation.cascades.length,
            mode: featureBuyMode ? 'FEATURE_BUY' : isUsingFreeSpin ? 'FREE_SPIN' : 'BASE',
          };
          setHistory((prev) => [historyEntry, ...prev].slice(0, 40));

          const finishDelay =
            evaluation.freeSpinsAwarded > 0 ? 1100 : Math.round(320 * speedFactor);
          const tDone = window.setTimeout(() => {
            setIsBusy(false);
          }, finishDelay);
          timersRef.current.push(tDone);
          return;
        }

        const step = evaluation.cascades[stepIndex];
        setActiveMultiplier(step.stepMultiplier);

        const highlightedBoard = cloneBoard(step.boardBeforeClear).map((col, cIdx) =>
          col.map((cell, rIdx) => ({
            ...cell,
            isWinning: step.winningCoords.has(`${cIdx}-${rIdx}`),
            isEntering: false,
            isTransforming: false,
          }))
        );
        setBoard(highlightedBoard);

        const nextCumulative = roundCredits(cumulativeWin + step.stepWin);
        setCurrentSpinWin(nextCumulative);
        setBannerText(
          `CASCADE x${step.stepMultiplier} · +₹${formatCredits(step.stepWin)}${
            step.transformingCoords.size > 0
              ? ` · ${step.transformingCoords.size} GOLD → WILD!`
              : '!'
          }`
        );

        const isBigStep = step.stepMultiplier >= 8 || step.stepWin >= bet * 6;
        soundEngine.playWinChime(isBigStep);
        setWinPopup({
          key: Date.now() + stepIndex,
          amount: step.stepWin,
          label: `x${step.stepMultiplier} CASCADE`,
        });

        const highlightDuration = Math.round(560 * speedFactor);
        const tDrop = window.setTimeout(() => {
          setBoard(cloneBoard(step.boardAfterCascade));
          const dropSettle = Math.round(460 * speedFactor);
          const tNext = window.setTimeout(() => {
            runCascadeStep(stepIndex + 1, nextCumulative);
          }, dropSettle);
          timersRef.current.push(tNext);
        }, highlightDuration);
        timersRef.current.push(tDrop);
      };

      const tCascadeStart = window.setTimeout(() => {
        runCascadeStep(0, 0);
      }, allStoppedTime);
      timersRef.current.push(tCascadeStart);
    },
    [bet, freeSpinStartMult, isBusy, onCreditWin, onDebitSpin, turboMode]
  );

  useEffect(() => {
    if (!isOpen || isBusy) return;
    if (freeSpinsLeft > 0) {
      const t = window.setTimeout(() => {
        executeSpin(null);
      }, turboMode ? 450 : 780);
      return () => window.clearTimeout(t);
    }
    if (autoSpinsLeft > 0) {
      const t = window.setTimeout(() => {
        setAutoSpinsLeft((prev) => Math.max(0, prev - 1));
        executeSpin(null);
      }, turboMode ? 420 : 750);
      return () => window.clearTimeout(t);
    }
  }, [isOpen, isBusy, freeSpinsLeft, autoSpinsLeft, turboMode, executeSpin]);

  if (!isOpen) return null;

  const isAutoOrFreeActive = freeSpinsLeft > 0 || autoSpinsLeft > 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-x-hidden overflow-y-auto bg-[#1e0e05]"
      role="dialog"
      aria-modal="true"
      aria-label="Wild Bounty 3600 Western Slot Game"
    >
      {/* Full-Bleed Desert Canyon Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {!bgFailed ? (
          <img
            src="/assets/western/western_canyon_bg_1796921956621.jpg"
            alt="Wild West desert canyon backdrop"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-sky-600 via-amber-700 to-[#2b1307]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/55" />
      </div>

      {/* Confetti FX Layer */}
      <canvas
        ref={fxCanvasRef}
        className="fixed inset-0 pointer-events-none z-40"
        aria-hidden="true"
      />

      {/* Centered Western Arcade Cabinet Column — Width & Height Clamped for Perfect 100dvh Fit */}
      <div className="relative z-10 w-full max-w-[min(98vw,56dvh,456px)] min-h-[min(100dvh,560px)] h-[100dvh] max-h-[100dvh] flex flex-col justify-between px-1.5 pt-1.5 pb-1.5 sm:px-2.5 sm:py-2 mx-auto">
        {/* TOP HUD BAR */}
        <header className="relative z-30 flex items-center justify-between gap-1 px-0.5 shrink-0">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal('menu')}
              title={`Account ${accountId}`}
              aria-label="Account Menu"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-amber-400 shadow-[0_3px_10px_rgba(0,0,0,0.7)] cursor-pointer shrink-0"
            >
              <PlayerPortraitSvg />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('paytable')}
              title="Paytable & 3600 Ways"
              aria-label="Paytable and 3600 Ways"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-700 border-2 border-emerald-200/80 shadow-lg flex items-center justify-center cursor-pointer hover:brightness-110 shrink-0"
            >
              <div className="grid grid-cols-2 gap-[3px]">
                <span className="w-1.5 h-1.5 rounded-[1.5px] bg-white" />
                <span className="w-1.5 h-1.5 rounded-[1.5px] bg-white" />
                <span className="w-1.5 h-1.5 rounded-[1.5px] bg-white" />
                <span className="w-1.5 h-1.5 rounded-[1.5px] bg-white" />
              </div>
            </button>
          </div>

          {/* Center: Live Yono180 Balance + Deposit Button */}
          <div className="flex items-center justify-between gap-1 flex-1 min-w-0 max-w-[205px] h-8 sm:h-9 px-1 rounded-full bg-gradient-to-b from-[#4a0b0b] via-[#2b0606] to-[#1a0303] border-2 border-amber-500/75 shadow-[0_4px_12px_rgba(0,0,0,0.7)]">
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-700 border border-yellow-100 flex items-center justify-center shrink-0 shadow">
              <span className="font-display font-black text-amber-950 text-[10px] sm:text-xs">₹</span>
            </div>
            <span className="font-mono-tabular font-extrabold text-xs sm:text-sm text-yellow-300 tracking-tight truncate">
              {formatCredits(balance)}
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={onOpenDeposit}
              title="Deposit Funds"
              aria-label="Deposit Funds"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-700 border border-emerald-200 text-white font-black text-sm leading-none flex items-center justify-center shrink-0 cursor-pointer hover:brightness-110 disabled:opacity-45"
            >
              +
            </button>
          </div>

          {/* Right: Spin History + Menu + Exit to PG Lobby */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal('history')}
              title="Spin History"
              aria-label="Spin History"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-700 border-2 border-emerald-200/80 shadow-lg flex items-center justify-center cursor-pointer hover:brightness-110 shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-white fill-none" strokeWidth="2.4">
                <circle cx="12" cy="12" r="8" />
                <polyline points="12 7.5 12 12 15.5 13.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('menu')}
              title="Game Menu"
              aria-label="Game Menu"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-700 border-2 border-emerald-200/80 shadow-lg flex flex-col items-center justify-center gap-[3px] cursor-pointer hover:brightness-110 shrink-0"
            >
              <span className="w-3.5 h-[2px] rounded bg-white" />
              <span className="w-3.5 h-[2px] rounded bg-white" />
              <span className="w-3.5 h-[2px] rounded bg-white" />
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setAutoSpinsLeft(0);
                onClose();
              }}
              title="Back to PG Lobby"
              aria-label="Back to PG Lobby"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-b from-rose-500 to-rose-800 border-2 border-rose-200/70 shadow-lg text-white font-black text-base leading-none flex items-center justify-center cursor-pointer hover:brightness-110 disabled:opacity-45 shrink-0"
            >
              &times;
            </button>
          </div>
        </header>

        {/* HANGING BULL SKULL + MULTIPLIER SIGNBOARD + 3600 WAYS REELS */}
        <main className="relative flex-1 min-h-0 flex flex-col items-center justify-center">
          <div className="relative flex flex-col items-center -mb-4 sm:-mb-5 z-20 pointer-events-none shrink-0">
            <div className="flex items-center justify-between w-[200px] sm:w-[236px] px-2 -mb-9 sm:-mb-11">
              <div className="w-2 h-10 sm:h-12 bg-gradient-to-b from-stone-500 via-amber-900 to-amber-700 border-x border-black/50 opacity-85" />
              <div className="w-2 h-10 sm:h-12 bg-gradient-to-b from-stone-500 via-amber-900 to-amber-700 border-x border-black/50 opacity-85" />
            </div>
            <LonghornSkullSvg />
          </div>

          {/* Curved Wooden Multiplier Signboard */}
          <div className="relative z-20 w-[94%] -mb-2.5 shrink-0">
            <div className="western-wood-panel rounded-[22px] sm:rounded-[26px] border-[2.5px] sm:border-[3px] border-amber-800 px-3 sm:px-5 py-1.5 sm:py-2 shadow-[0_8px_18px_rgba(0,0,0,0.75)] flex items-center justify-between relative">
              <span className="absolute left-2 top-1.5 w-1.5 h-1.5 rounded-full bg-stone-400 border border-stone-900" />
              <span className="absolute right-2 top-1.5 w-1.5 h-1.5 rounded-full bg-stone-400 border border-stone-900" />
              <span className="absolute left-2 bottom-1.5 w-1.5 h-1.5 rounded-full bg-stone-400 border border-stone-900" />
              <span className="absolute right-2 bottom-1.5 w-1.5 h-1.5 rounded-full bg-stone-400 border border-stone-900" />

              {multiplierWindow.map((item) => {
                const isHigh = item.value >= 512;
                return (
                  <div
                    key={`${item.value}-${item.offset}`}
                    className={`font-display font-black tracking-tight transition-all duration-200 select-none ${
                      item.isCenter
                        ? 'text-xl sm:text-2xl text-yellow-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)] scale-110 px-1.5'
                        : isHigh
                        ? 'text-[11px] sm:text-xs text-orange-400/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                        : 'text-[11px] sm:text-xs text-amber-200/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                    }`}
                  >
                    {item.isCenter ? `X${item.value}` : `x${item.value}`}
                  </div>
                );
              })}

              <div
                className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-gradient-to-b from-stone-500 to-stone-800 border-2 border-amber-700 flex items-center justify-center text-[9px] text-amber-300 shadow"
                aria-hidden="true"
              >
                ★
              </div>
            </div>
          </div>

          {/* Arched Wooden Reel Frame (3600 WAYS · 3-4-5-5-4-3) */}
          <section className="relative w-full z-10 shrink-0">
            <div className="western-reel-cabinet rounded-[30px] sm:rounded-[38px] pt-4 sm:pt-5 pb-3 sm:pb-3.5 px-1.5 sm:px-2.5 relative overflow-visible">
              <div className="absolute top-2.5 left-2.5 sm:left-4 -rotate-[16deg] z-20 pointer-events-none">
                <div className="px-2 py-0.5 rounded bg-gradient-to-b from-[#6f3b1d] to-[#3a1c0b] border border-amber-500/45 shadow-md">
                  <span className="font-display text-[9px] sm:text-[10px] font-extrabold tracking-wider text-amber-200 drop-shadow">
                    3600 WAYS
                  </span>
                </div>
              </div>
              <div className="absolute top-2.5 right-2.5 sm:right-4 rotate-[16deg] z-20 pointer-events-none">
                <div className="px-2 py-0.5 rounded bg-gradient-to-b from-[#6f3b1d] to-[#3a1c0b] border border-amber-500/45 shadow-md">
                  <span className="font-display text-[9px] sm:text-[10px] font-extrabold tracking-wider text-amber-200 drop-shadow">
                    3600 WAYS
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-1 items-center pt-0.5">
                {board.map((colCells, colIdx) => {
                  const isMiddleBig = colIdx === 2 || colIdx === 3;
                  const isEdge = colIdx === 0 || colIdx === 5;
                  return (
                    <div
                      key={`col-${colIdx}`}
                      className={`western-reel-lane rounded-lg sm:rounded-xl p-0.5 flex flex-col gap-0.5 sm:gap-1 ${
                        isMiddleBig ? 'py-0.5 sm:py-1 border-amber-500/40' : isEdge ? 'py-1' : 'py-0.5 sm:py-1'
                      }`}
                    >
                      {colCells.map((cell) => (
                        <div
                          key={cell.uid}
                          className="w-full aspect-square flex items-center justify-center"
                        >
                          <WesternSymbolTile
                            cell={cell}
                            compact={isEdge}
                            spinning={spinningCols[colIdx]}
                          />
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>

              {winPopup && (
                <div
                  key={winPopup.key}
                  className="western-win-popup absolute left-1/2 top-1/2 z-40 pointer-events-none px-4 py-2 rounded-2xl bg-gradient-to-b from-[#5b1708]/95 to-[#2b0903]/95 border-2 border-yellow-300 shadow-[0_0_28px_rgba(250,204,21,0.75)] text-center whitespace-nowrap"
                >
                  <div className="font-display text-xs font-extrabold tracking-widest text-amber-200">
                    {winPopup.label}
                  </div>
                  {winPopup.amount > 0 && (
                    <div className="font-mono-tabular text-xl sm:text-2xl font-black text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                      +₹{formatCredits(winPopup.amount)}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Horseshoe Info Banner */}
            <div className="relative z-20 -mt-2 mx-auto w-[94%]">
              <div
                className="w-6 h-5 mx-auto -mb-2.5 relative z-30 flex items-center justify-center"
                aria-hidden="true"
              >
                <svg viewBox="0 0 40 36" className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  <path
                    d="M11 6 C5 12 6 28 20 31 C34 28 35 12 29 6"
                    fill="none"
                    stroke="#facc15"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M11 6 C5 12 6 28 20 31 C34 28 35 12 29 6"
                    fill="none"
                    stroke="#78350f"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div className="western-wood-panel rounded-xl border-2 border-amber-700/80 px-2.5 pt-2.5 pb-1.5 text-center shadow-lg">
                <p className="font-display text-[10px] sm:text-[11px] font-extrabold tracking-wide text-amber-100 truncate">
                  {bannerText}
                </p>
              </div>
            </div>
          </section>

          {/* Feature Buy (Left) + Bonus Vault Widget (Right) */}
          <div className="w-full flex items-end justify-between gap-2 mt-1.5 px-0.5 relative z-20 shrink-0">
            <button
              type="button"
              disabled={isBusy || freeSpinsLeft > 0}
              onClick={() => setActiveModal('feature_buy')}
              className="western-wood-panel rounded-xl border-2 border-amber-300/75 px-3 sm:px-4 py-1.5 text-center shadow-[0_6px_14px_rgba(0,0,0,0.65)] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <span className="block font-display text-[11px] sm:text-xs font-black tracking-wider text-yellow-300 leading-tight drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
                FEATURE
              </span>
              <span className="block font-display text-[11px] sm:text-xs font-black tracking-wider text-yellow-300 leading-tight drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
                BUY
              </span>
            </button>

            <div className="text-center pb-1 min-w-0">
              <div className="text-[10px] font-semibold text-amber-200/85 drop-shadow truncate">
                {freeSpinsLeft > 0
                  ? `Free Spins Left: ${freeSpinsLeft}`
                  : `PG Lobby · ${accountId}`}
              </div>
            </div>

            <div className="rounded-xl bg-gradient-to-b from-fuchsia-600 via-purple-700 to-purple-950 border-2 border-amber-300/80 shadow-xl overflow-hidden w-[58px] sm:w-[64px] shrink-0">
              {vaultExpanded && (
                <button
                  type="button"
                  onClick={() => setActiveModal('paytable')}
                  title="3600 Ways Bonus Info"
                  className="w-full pt-1 pb-0.5 px-1 flex flex-col items-center gap-0.5 cursor-pointer hover:brightness-110"
                >
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-b from-yellow-300 via-amber-400 to-red-600 border border-yellow-100 flex items-center justify-center shadow text-[10px] font-black text-amber-950">
                    ★
                  </div>
                  <span className="font-mono-tabular text-[9px] font-bold text-white leading-none">
                    {formatCountdown(vaultSeconds)}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setVaultExpanded((p) => !p)}
                aria-label={vaultExpanded ? 'Collapse timer' : 'Expand timer'}
                className="w-full py-0.5 bg-black/30 text-white/90 text-[10px] font-bold flex items-center justify-center cursor-pointer hover:bg-black/45"
              >
                {vaultExpanded ? '⌄' : '⌃'}
              </button>
            </div>
          </div>
        </main>

        {/* BOTTOM CONTROL DECK */}
        <footer className="relative z-20 w-full space-y-1 pt-0.5 shrink-0">
          <div className="mx-auto w-[70%] rounded-xl bg-gradient-to-b from-[#2b1408] to-[#120703] border-2 border-amber-700/80 py-1 px-3 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] relative overflow-hidden">
            <div className="text-[9px] font-display font-bold tracking-widest text-amber-300/75 uppercase leading-tight">
              WIN
            </div>
            <div
              className={`font-mono-tabular text-xs sm:text-sm font-extrabold leading-tight ${
                currentSpinWin > 0 ? 'text-yellow-300' : 'text-amber-100/70'
              }`}
            >
              ₹{formatCredits(currentSpinWin)}
            </div>
          </div>

          <div className="relative flex items-center justify-between gap-1 px-0.5">
            {showAutoMenu && (
              <div className="absolute bottom-14 left-0 z-40 western-wood-panel rounded-xl p-2 border-2 border-amber-500/70 shadow-2xl flex items-center gap-1.5">
                {[10, 25, 50].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      setAutoSpinsLeft(count);
                      setShowAutoMenu(false);
                      if (!isBusy) executeSpin(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-amber-950 font-mono-tabular font-extrabold text-xs cursor-pointer"
                  >
                    {count}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={freeSpinsLeft > 0}
              onClick={() => {
                if (autoSpinsLeft > 0) {
                  setAutoSpinsLeft(0);
                } else {
                  setShowAutoMenu((prev) => !prev);
                }
              }}
              title={autoSpinsLeft > 0 ? 'Stop Auto-Spin' : 'Auto-Spin'}
              aria-label={autoSpinsLeft > 0 ? 'Stop Auto-Spin' : 'Auto-Spin'}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center shrink-0 shadow-lg cursor-pointer transition-all disabled:opacity-50 ${
                autoSpinsLeft > 0
                  ? 'bg-amber-500 border-yellow-200 text-amber-950'
                  : 'western-wood-panel border-amber-600/80 text-yellow-300 hover:brightness-110'
              }`}
            >
              {autoSpinsLeft > 0 ? (
                <>
                  <span className="font-mono-tabular text-[11px] font-black leading-none">
                    {autoSpinsLeft}
                  </span>
                  <span className="text-[8px] font-bold leading-tight">STOP</span>
                </>
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-current fill-none" strokeWidth="2.4">
                  <path d="M21 12a9 9 0 0 0-15.5-6.3L3 8" strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points="3 3 3 8 8 8" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M3 12a9 9 0 0 0 15.5 6.3L21 16" strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points="21 21 21 16 16 16" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>

            <div className="flex flex-col items-center gap-0.5 flex-1 min-w-0">
              <span className="font-display text-[9px] font-extrabold tracking-widest text-amber-100 drop-shadow leading-none">
                TOTAL BET
              </span>
              <div className="flex items-center justify-center gap-1 w-full">
                <button
                  type="button"
                  disabled={isBusy || isAutoOrFreeActive || betIndex === 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Decrease Total Bet"
                  className="western-iron-btn w-8 h-8 sm:w-9 sm:h-9 rounded-lg text-stone-950 font-black text-base flex items-center justify-center cursor-pointer disabled:opacity-45 shrink-0"
                >
                  &minus;
                </button>

                <div className="min-w-[46px] sm:min-w-[56px] h-8 sm:h-9 px-1.5 rounded-lg bg-black/65 border border-amber-700/60 flex items-center justify-center font-mono-tabular text-xs sm:text-sm font-extrabold text-white">
                  {bet < 1 ? bet.toFixed(2) : bet}
                </div>

                <button
                  type="button"
                  disabled={isBusy || isAutoOrFreeActive || betIndex === BET_STEPS.length - 1}
                  onClick={() => setBetIndex((i) => Math.min(BET_STEPS.length - 1, i + 1))}
                  aria-label="Increase Total Bet"
                  className="western-iron-btn w-8 h-8 sm:w-9 sm:h-9 rounded-lg text-stone-950 font-black text-base flex items-center justify-center cursor-pointer disabled:opacity-45 shrink-0"
                >
                  +
                </button>

                <button
                  type="button"
                  onClick={() => setTurboMode((prev) => !prev)}
                  title="Toggle Turbo Speed"
                  aria-label="Toggle Turbo Speed"
                  className={`western-iron-btn w-9 h-8 sm:w-10 sm:h-9 rounded-lg flex flex-col items-center justify-center cursor-pointer shrink-0 ${
                    turboMode ? '!border-yellow-300 text-yellow-300' : 'text-stone-950'
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current">
                    <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
                  </svg>
                  <span className="font-mono-tabular text-[8px] font-black leading-none">
                    {turboMode ? '2.0X' : '1.0X'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => executeSpin(null)}
              aria-label="Spin Reels"
              className="western-spin-coin w-14 h-14 sm:w-16 sm:h-16 rounded-full flex flex-col items-center justify-center shrink-0 cursor-pointer disabled:opacity-75"
            >
              <span className="font-display text-sm sm:text-base font-black tracking-wide text-yellow-200 drop-shadow-[0_2px_3px_rgba(69,26,3,0.95)] leading-none">
                {freeSpinsLeft > 0 ? freeSpinsLeft : 'SPIN'}
              </span>
              {freeSpinsLeft > 0 && (
                <span className="font-display text-[8px] font-extrabold text-amber-950 leading-none mt-0.5">
                  FREE
                </span>
              )}
            </button>
          </div>
        </footer>
      </div>

      <WesternModals
        activeModal={activeModal}
        credits={balance}
        bet={bet}
        soundEnabled={soundEnabled}
        turboMode={turboMode}
        history={history}
        onClose={() => setActiveModal(null)}
        onBuyFeature={(type) => {
          setActiveModal(null);
          executeSpin(type);
        }}
        onOpenDeposit={() => {
          onClose();
          onOpenDeposit();
        }}
        onExitGame={() => {
          setActiveModal(null);
          setAutoSpinsLeft(0);
          onClose();
        }}
        onToggleSound={onToggleSound}
        onToggleTurbo={() => setTurboMode((prev) => !prev)}
      />
    </div>
  );
}
