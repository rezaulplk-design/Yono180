import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedRupees } from './components/AnimatedRupees';
import { CustomerServiceBot } from './components/CustomerServiceBot';
import { LoginGate } from './components/LoginGate';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PaymentHistoryPanel } from './components/PaymentHistoryPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RoomsDirectory } from './components/RoomsDirectory';
import { SlotCabinet } from './components/SlotCabinet';
import { ModalType, PlayerHistoryFilter, WalletModals } from './components/WalletModals';
import { WesternSlotCabinet } from './components/WesternSlotCabinet';
import {
  GOLD_WILD_SYMBOL,
  NATURE_ROOMS,
  SCATTER_SYMBOL,
  SUPER_ACE_DECK,
  WILD_SYMBOL,
} from './data/natureRooms';
import {
  GamePatternRates,
  GatewayUpiConfig,
  LedgerCategory,
  LedgerEntry,
  PaymentGateway,
  PaymentRecord,
  ReelPhase,
  SpinOutcome,
  ToastItem,
  UpiGatewayKey,
  WalletState,
  WithdrawMethod,
} from './types/arcade';
import { launchConfetti } from './utils/confetti';
import { formatRupees, roundRupees } from './utils/formatCurrency';
import {
  createInitialGrid,
  DEFAULT_PATTERN_RATES,
  generateSpinOutcome,
} from './utils/slotEngine';
import { soundEngine } from './utils/soundEngine';

const STORAGE_KEY = 'verdant30_arcade_state_v1';
const WINRATE_MIGRATION_KEY = 'yono180_winrate_1_migrated';
const LEGACY_DEFAULT_UPIS = new Set(['yono180.arcade@demoupi', 'verdant30.arcade@demoupi']);

const DEFAULT_GATEWAY_UPIS: Record<UpiGatewayKey, GatewayUpiConfig> = {
  Paytm: { enabled: false, upiId: '' },
  PhonePe: { enabled: false, upiId: '' },
  'Google Pay': { enabled: false, upiId: '' },
};

function buildDefaultGamePatternRates(): Record<number, GamePatternRates> {
  const map: Record<number, GamePatternRates> = {};
  for (const room of NATURE_ROOMS) {
    map[room.id] = { ...DEFAULT_PATTERN_RATES };
  }
  return map;
}

function deriveAccountId(email: string, mobile: string): string {
  const seed = `${email.toLowerCase().trim()}:${mobile.trim()}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash) % 900000) + 100000;
  return `YN180-${num}`;
}

const DEFAULT_WALLET: WalletState = {
  account: null,
  balance: 1000,
  bonusBalance: 1000,
  playerBalances: {},
  playerBonusBalances: {},
  gameIdBalances: {},
  gameIdBonusBalances: {},
  knownPlayers: {},
  betAmount: 20,
  freeSpins: 0,
  vipLevel: 1,
  winRate: 1,
  gamePatternRates: buildDefaultGamePatternRates(),
  totalSpins: 0,
  totalWins: 0,
  adminUpiId: '',
  savedUpiIds: [],
  gatewayUpis: DEFAULT_GATEWAY_UPIS,
  adminPasscode: '180180',
  adminAuthenticated: false,
  selectedRoomId: 31,
  soundEnabled: true,
  ledger: [],
  payments: [],
};

function sanitizePatternRates(
  raw: Record<string, unknown> | undefined
): Record<number, GamePatternRates> {
  const defaults = buildDefaultGamePatternRates();
  if (!raw || typeof raw !== 'object') return defaults;

  for (const room of NATURE_ROOMS) {
    const item = raw[String(room.id)] as Partial<GamePatternRates> | undefined;
    if (item && typeof item === 'object') {
      const clamp = (v: unknown, fb: number) =>
        typeof v === 'number' && Number.isFinite(v)
          ? Math.max(0, Math.min(100, Math.round(v * 10) / 10))
          : fb;
      defaults[room.id] = {
        horizontal: clamp(item.horizontal, DEFAULT_PATTERN_RATES.horizontal),
        vertical: 0,
        diagonal: clamp(item.diagonal, DEFAULT_PATTERN_RATES.diagonal),
        cluster: 0,
        scatter: clamp(item.scatter, DEFAULT_PATTERN_RATES.scatter),
      };
    }
  }
  return defaults;
}

function loadWalletState(): WalletState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WALLET;
    const parsed = JSON.parse(raw) as Partial<WalletState>;

    const cleanUpi = (val: unknown): string => {
      if (typeof val !== 'string') return '';
      const trimmed = val.trim();
      if (!trimmed || LEGACY_DEFAULT_UPIS.has(trimmed.toLowerCase())) return '';
      return trimmed;
    };

    const rawGatewayUpis = (parsed.gatewayUpis ?? {}) as Partial<
      Record<UpiGatewayKey, Partial<GatewayUpiConfig>>
    >;
    const parsedGatewayUpis: Record<UpiGatewayKey, GatewayUpiConfig> = {
      Paytm: {
        enabled: Boolean(rawGatewayUpis.Paytm?.enabled && cleanUpi(rawGatewayUpis.Paytm?.upiId)),
        upiId: cleanUpi(rawGatewayUpis.Paytm?.upiId),
      },
      PhonePe: {
        enabled: Boolean(rawGatewayUpis.PhonePe?.enabled && cleanUpi(rawGatewayUpis.PhonePe?.upiId)),
        upiId: cleanUpi(rawGatewayUpis.PhonePe?.upiId),
      },
      'Google Pay': {
        enabled: Boolean(
          rawGatewayUpis['Google Pay']?.enabled && cleanUpi(rawGatewayUpis['Google Pay']?.upiId)
        ),
        upiId: cleanUpi(rawGatewayUpis['Google Pay']?.upiId),
      },
    };

    const activeUpi =
      cleanUpi(parsed.adminUpiId) ||
      parsedGatewayUpis.Paytm.upiId ||
      parsedGatewayUpis.PhonePe.upiId ||
      parsedGatewayUpis['Google Pay'].upiId ||
      '';

    const savedList = Array.isArray(parsed.savedUpiIds)
      ? parsed.savedUpiIds.map((u) => cleanUpi(u)).filter((u) => u.length > 0)
      : [];

    const migrated = localStorage.getItem(WINRATE_MIGRATION_KEY) === '1';
    if (!migrated) {
      localStorage.setItem(WINRATE_MIGRATION_KEY, '1');
    }

    const parsedBet =
      typeof parsed.betAmount === 'number' && Number.isFinite(parsed.betAmount)
        ? Math.max(1, Math.min(2500, Math.floor(parsed.betAmount)))
        : 20;

    const rawAccount = parsed.account as Partial<{
      accountId: string;
      email: string;
      mobile: string;
      loggedInAt: string;
    }> | null;
    const parsedAccount =
      rawAccount && typeof rawAccount.email === 'string' && typeof rawAccount.mobile === 'string'
        ? {
            accountId:
              typeof rawAccount.accountId === 'string' && rawAccount.accountId.trim().length > 0
                ? rawAccount.accountId
                : deriveAccountId(rawAccount.email, rawAccount.mobile),
            email: rawAccount.email,
            mobile: rawAccount.mobile,
            loggedInAt: rawAccount.loggedInAt ?? new Date().toISOString(),
          }
        : null;

    const balancesMap =
      parsed.playerBalances && typeof parsed.playerBalances === 'object'
        ? { ...parsed.playerBalances }
        : {};
    const bonusBalancesMap =
      parsed.playerBonusBalances && typeof parsed.playerBonusBalances === 'object'
        ? { ...parsed.playerBonusBalances }
        : {};
    const gameIdBalancesMap =
      parsed.gameIdBalances && typeof parsed.gameIdBalances === 'object'
        ? { ...parsed.gameIdBalances }
        : {};
    const gameIdBonusBalancesMap =
      parsed.gameIdBonusBalances && typeof parsed.gameIdBonusBalances === 'object'
        ? { ...parsed.gameIdBonusBalances }
        : {};
    const knownPlayersMap =
      parsed.knownPlayers && typeof parsed.knownPlayers === 'object'
        ? { ...parsed.knownPlayers }
        : {};

    const safeBalance =
      typeof parsed.balance === 'number' && Number.isFinite(parsed.balance)
        ? Math.max(0, roundRupees(parsed.balance))
        : 1000;
    const safeBonusBalance =
      typeof parsed.bonusBalance === 'number' && Number.isFinite(parsed.bonusBalance)
        ? Math.min(safeBalance, Math.max(0, roundRupees(parsed.bonusBalance)))
        : Math.min(safeBalance, 1000);

    if (parsedAccount) {
      knownPlayersMap[parsedAccount.accountId] = {
        accountId: parsedAccount.accountId,
        email: parsedAccount.email,
        mobile: parsedAccount.mobile,
      };
      if (typeof gameIdBalancesMap[parsedAccount.accountId] !== 'number') {
        gameIdBalancesMap[parsedAccount.accountId] = safeBalance;
      }
      if (typeof gameIdBonusBalancesMap[parsedAccount.accountId] !== 'number') {
        gameIdBonusBalancesMap[parsedAccount.accountId] = safeBonusBalance;
      }
    }
    const parsedPatternRates = sanitizePatternRates(
      parsed.gamePatternRates as Record<string, unknown> | undefined
    );

    return {
      ...DEFAULT_WALLET,
      ...parsed,
      account: parsedAccount,
      balance: safeBalance,
      bonusBalance: safeBonusBalance,
      playerBalances: balancesMap,
      playerBonusBalances: bonusBalancesMap,
      gameIdBalances: gameIdBalancesMap,
      gameIdBonusBalances: gameIdBonusBalancesMap,
      knownPlayers: knownPlayersMap,
      betAmount: parsedBet,
      gamePatternRates: parsedPatternRates,
      adminUpiId: activeUpi,
      savedUpiIds: savedList,
      gatewayUpis: parsedGatewayUpis,
      adminPasscode:
        typeof parsed.adminPasscode === 'string' && parsed.adminPasscode.trim().length > 0
          ? parsed.adminPasscode
          : '180180',
      adminAuthenticated: false,
      winRate: migrated ? (parsed.winRate ?? 1) : 1,
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger.slice(0, 60) : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments.slice(0, 100) : [],
    };
  } catch {
    return DEFAULT_WALLET;
  }
}

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function App() {
  const [wallet, setWallet] = useState<WalletState>(loadWalletState);
  const activeRoom = useMemo(
    () => NATURE_ROOMS.find((r) => r.id === wallet.selectedRoomId) ?? NATURE_ROOMS[0],
    [wallet.selectedRoomId]
  );

  const [displayGrid, setDisplayGrid] = useState<string[][]>(() => createInitialGrid(activeRoom));
  const [reelPhases, setReelPhases] = useState<[ReelPhase, ReelPhase, ReelPhase, ReelPhase]>([
    'idle',
    'idle',
    'idle',
    'idle',
  ]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [teaseActive, setTeaseActive] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Select your stake and press Spin to play.');
  const [lastOutcome, setLastOutcome] = useState<SpinOutcome | null>(null);
  const [floatingPayout, setFloatingPayout] = useState<{
    amount: number;
    label: string;
    key: number;
    isBigWin?: boolean;
  } | null>(null);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [historyFilter, setHistoryFilter] = useState<PlayerHistoryFilter>('ALL');
  const [proofPaymentId, setProofPaymentId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pendingProofCount = useMemo(() => {
    if (!wallet.account) return 0;
    return wallet.payments.filter(
      (p) =>
        ((Boolean(wallet.account?.accountId) && p.playerAccountId === wallet.account?.accountId) ||
          p.playerEmail === wallet.account?.email) &&
        p.type === 'DEPOSIT' &&
        p.status === 'PENDING' &&
        (!p.referenceId.trim() || !p.screenshotDataUrl)
    ).length;
  }, [wallet.account, wallet.payments]);

  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const shuffleIntervalRef = useRef<number | null>(null);
  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;

  const walletRef = useRef(wallet);
  walletRef.current = wallet;
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<number | null>(null);

  const handleLogoTap = useCallback(() => {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);

    if (logoTapCountRef.current >= 3) {
      logoTapCountRef.current = 0;
      setActiveModal('admin');
      return;
    }

    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 1600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wallet));
    } catch {
      // Ignore storage quota issues
    }
  }, [wallet]);

  useEffect(() => {
    soundEngine.setEnabled(wallet.soundEnabled);
  }, [wallet.soundEnabled]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setActiveModal('admin');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      if (shuffleIntervalRef.current) window.clearInterval(shuffleIntervalRef.current);
      if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);
    };
  }, []);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastItem['tone'] = 'emerald') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const appendLedger = useCallback(
    (category: LedgerCategory, description: string, delta: number, balanceAfter: number): LedgerEntry => ({
      id: `ldg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatTime(),
      category,
      description,
      delta: roundRupees(delta),
      balanceAfter: roundRupees(balanceAfter),
    }),
    []
  );

  const syncAccountWallet = (
    prev: WalletState,
    nextBalance: number,
    nextBonus: number,
    extra: Partial<WalletState> = {}
  ): WalletState => {
    const safeBal = Math.max(0, roundRupees(nextBalance));
    const safeBonus = Math.min(safeBal, Math.max(0, roundRupees(nextBonus)));
    const accId = prev.account?.accountId;
    const email = prev.account?.email;
    return {
      ...prev,
      ...extra,
      balance: safeBal,
      bonusBalance: safeBonus,
      playerBalances: email ? { ...prev.playerBalances, [email]: safeBal } : prev.playerBalances,
      playerBonusBalances: email
        ? { ...(prev.playerBonusBalances ?? {}), [email]: safeBonus }
        : prev.playerBonusBalances,
      gameIdBalances: accId
        ? { ...(prev.gameIdBalances ?? {}), [accId]: safeBal }
        : prev.gameIdBalances,
      gameIdBonusBalances: accId
        ? { ...(prev.gameIdBonusBalances ?? {}), [accId]: safeBonus }
        : prev.gameIdBonusBalances,
    };
  };

  // Western 3600 Ways Wallet Bridges
  const handleWesternDebitSpin = useCallback(
    (amount: number, description: string): boolean => {
      const cleanAmt = roundRupees(amount);
      if (cleanAmt <= 0 || walletRef.current.balance < cleanAmt) {
        pushToast('Insufficient Balance', 'Deposit funds to play Wild Bounty 3600.', 'rose');
        return false;
      }
      setWallet((prev) => {
        const nextBal = roundRupees(Math.max(0, prev.balance - cleanAmt));
        const nextBonus = Math.min(nextBal, Math.max(0, prev.bonusBalance ?? 0));
        const entry = appendLedger('SPIN', description, -cleanAmt, nextBal);
        return syncAccountWallet(prev, nextBal, nextBonus, {
          totalSpins: prev.totalSpins + 1,
          ledger: [entry, ...prev.ledger].slice(0, 60),
        });
      });
      return true;
    },
    [appendLedger, pushToast]
  );

  const handleWesternCreditWin = useCallback(
    (amount: number, description: string) => {
      const cleanWin = roundRupees(amount);
      if (cleanWin <= 0) return;
      setWallet((prev) => {
        const nextBal = roundRupees(prev.balance + cleanWin);
        const entry = appendLedger('WIN', description, cleanWin, nextBal);
        return syncAccountWallet(prev, nextBal, prev.bonusBalance ?? 0, {
          totalWins: prev.totalWins + 1,
          ledger: [entry, ...prev.ledger].slice(0, 60),
        });
      });
    },
    [appendLedger]
  );

  const handleSelectRoom = (roomId: number) => {
    if (isSpinning) return;
    const room = NATURE_ROOMS.find((r) => r.id === roomId) ?? NATURE_ROOMS[0];
    setAutoSpin(false);
    setLastOutcome(null);
    setFloatingPayout(null);
    setTeaseActive(false);
    setReelPhases(['idle', 'idle', 'idle', 'idle']);
    setDisplayGrid(createInitialGrid(room));
    setStatusMessage(`${room.name} ready. Press Spin to play.`);
    setWallet((prev) => ({ ...prev, selectedRoomId: room.id }));
    setIsGameOpen(true);
    soundEngine.playWalletAction();
  };

  const handleCloseGame = () => {
    if (isSpinning) return;
    setAutoSpin(false);
    setIsGameOpen(false);
  };

  const handleChangeBet = (nextBet: number) => {
    if (isSpinning) return;
    const clamped = Math.max(1, Math.min(2500, Math.floor(nextBet)));
    setWallet((prev) => ({ ...prev, betAmount: clamped }));
  };

  const startSpin = useCallback(() => {
    if (isSpinning) return;
    const current = walletRef.current;
    const room = NATURE_ROOMS.find((r) => r.id === current.selectedRoomId) ?? NATURE_ROOMS[0];
    const bet = Math.max(1, Math.min(2500, Math.floor(current.betAmount)));
    const usingFreeSpin = current.freeSpins > 0;

    if (!usingFreeSpin && current.balance < bet) {
      setAutoSpin(false);
      setStatusMessage(`Insufficient balance for ₹${bet.toLocaleString()} bet.`);
      pushToast('Insufficient Balance', 'Lower bet or Deposit funds.', 'rose');
      return;
    }

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (shuffleIntervalRef.current) {
      window.clearInterval(shuffleIntervalRef.current);
      shuffleIntervalRef.current = null;
    }

    const nextSpinNumber = current.totalSpins + 1;
    const roomRates = current.gamePatternRates[room.id] ?? DEFAULT_PATTERN_RATES;
    const outcome = generateSpinOutcome(room, roomRates, current.vipLevel, nextSpinNumber, bet);

    setWallet((prev) => {
      const nextBal = usingFreeSpin ? prev.balance : roundRupees(Math.max(0, prev.balance - bet));
      const nextBonus = Math.min(nextBal, Math.max(0, prev.bonusBalance ?? 0));
      const nextFree = usingFreeSpin ? Math.max(0, prev.freeSpins - 1) : prev.freeSpins;
      const entry = appendLedger(
        'SPIN',
        `${room.name} · ${usingFreeSpin ? 'Free Spin' : `Bet ₹${bet.toLocaleString()}`}`,
        usingFreeSpin ? 0 : -bet,
        nextBal
      );
      return syncAccountWallet(prev, nextBal, nextBonus, {
        freeSpins: nextFree,
        totalSpins: prev.totalSpins + 1,
        ledger: [entry, ...prev.ledger].slice(0, 60),
      });
    });

    setIsSpinning(true);
    setLastOutcome(null);
    setFloatingPayout(null);
    setTeaseActive(false);
    setReelPhases(['spinning', 'spinning', 'spinning', 'spinning']);
    setStatusMessage(usingFreeSpin ? `Free Spin in ${room.name}...` : `Spinning ${room.name}...`);
    soundEngine.playSpinStart();

    const pool =
      room.id === 31
        ? [...SUPER_ACE_DECK, WILD_SYMBOL, GOLD_WILD_SYMBOL, SCATTER_SYMBOL]
        : [...room.symbols, SCATTER_SYMBOL];

    const colStopped = [false, false, false, false];
    shuffleIntervalRef.current = window.setInterval(() => {
      setDisplayGrid((prev) =>
        prev.map((col, cIdx) => {
          if (colStopped[cIdx]) return col;
          return col.map(() => pool[Math.floor(Math.random() * pool.length)]);
        })
      );
    }, 80);

    const stopCol = (colIndex: number) => {
      colStopped[colIndex] = true;
      setDisplayGrid((prev) => {
        const next = prev.map((c) => [...c]);
        next[colIndex] = [...outcome.grid[colIndex]];
        return next;
      });
      setReelPhases((prev) => {
        const next: [ReelPhase, ReelPhase, ReelPhase, ReelPhase] = [...prev];
        next[colIndex] = 'stopped';
        return next;
      });
      const colHasScatter = outcome.grid[colIndex].includes(SCATTER_SYMBOL);
      soundEngine.playReelStop(colIndex, colHasScatter);
    };

    const t1 = window.setTimeout(() => stopCol(0), 520);
    const t2 = window.setTimeout(() => stopCol(1), 820);

    const earlyScatters =
      (outcome.grid[0].includes(SCATTER_SYMBOL) ? 1 : 0) +
      (outcome.grid[1].includes(SCATTER_SYMBOL) ? 1 : 0);

    const t3 = window.setTimeout(() => {
      stopCol(2);
      const scattersAfterThree =
        earlyScatters + (outcome.grid[2].includes(SCATTER_SYMBOL) ? 1 : 0);
      if (scattersAfterThree >= 2) {
        setTeaseActive(true);
        setReelPhases(['stopped', 'stopped', 'stopped', 'anticipation']);
        setStatusMessage('2 Scatters landed! Reel 4 teasing...');
        soundEngine.playTeaseHum();
      }
    }, 1140);

    const col4Delay = earlyScatters >= 2 ? 2150 : 1480;
    const t4 = window.setTimeout(() => {
      if (shuffleIntervalRef.current) {
        window.clearInterval(shuffleIntervalRef.current);
        shuffleIntervalRef.current = null;
      }
      stopCol(3);
      setTeaseActive(false);

      const finalizeOutcome = () => {
        setLastOutcome(outcome);
        setIsSpinning(false);

        const hasWin = outcome.payout > 0;
        const hasFreeAward = outcome.freeSpinsAwarded > 0;

        if (hasWin || hasFreeAward) {
          const isBig = outcome.payout >= bet * 3 || hasFreeAward;
          soundEngine.playWinChime(isBig);
          if (isBig) launchConfetti(fxCanvasRef.current);

          setWallet((prev) => {
            const nextBal = roundRupees(prev.balance + outcome.payout);
            const entries: LedgerEntry[] = [];
            if (hasWin) {
              entries.push(
                appendLedger('WIN', `${room.name} · ${outcome.winLabel}`, outcome.payout, nextBal)
              );
            }
            if (hasFreeAward) {
              entries.push(
                appendLedger(
                  'FREE_SPINS',
                  `${room.name} · +${outcome.freeSpinsAwarded} Free Spins`,
                  0,
                  nextBal
                )
              );
            }
            return syncAccountWallet(prev, nextBal, prev.bonusBalance ?? 0, {
              freeSpins: prev.freeSpins + outcome.freeSpinsAwarded,
              totalWins: prev.totalWins + (hasWin ? 1 : 0),
              ledger: [...entries, ...prev.ledger].slice(0, 60),
            });
          });

          setFloatingPayout({
            amount: outcome.payout,
            label: outcome.winLabel,
            key: Date.now(),
            isBigWin: isBig,
          });
          setStatusMessage(
            hasWin && hasFreeAward
              ? `${outcome.winLabel}! +${formatRupees(outcome.payout)} & +${outcome.freeSpinsAwarded} Free Spins`
              : hasFreeAward
              ? `${outcome.winLabel} (+${outcome.freeSpinsAwarded} Free Spins)`
              : `${outcome.winLabel} · +${formatRupees(outcome.payout)}`
          );
        } else {
          setStatusMessage('No match on Reel 1. Spin again!');
        }

        if (autoSpinRef.current) {
          const tAuto = window.setTimeout(() => {
            if (autoSpinRef.current) startSpin();
          }, 1150);
          timersRef.current.push(tAuto);
        }
      };

      if (outcome.breakSteps && outcome.breakSteps.length > 1) {
        const step1 = outcome.breakSteps[0];
        const step2 = outcome.breakSteps[1];
        setLastOutcome({
          ...outcome,
          grid: step1.grid,
          winningCells: step1.winningCells,
          payout: step1.payout,
          winLabel: step1.label,
        });
        const step1IsBig = step1.multiplier >= 2 || step1.payout >= bet * 3;
        setFloatingPayout({
          amount: step1.payout,
          label: step1.label,
          key: Date.now(),
          isBigWin: step1IsBig,
        });
        setStatusMessage(`${step1.label} · +${formatRupees(step1.payout)} — Breaking cards...`);
        soundEngine.playWinChime(step1IsBig);

        const tCascade = window.setTimeout(() => {
          setDisplayGrid(step2.grid);
          setReelPhases(['stopped', 'stopped', 'stopped', 'stopped']);
          finalizeOutcome();
        }, 900);
        timersRef.current.push(tCascade);
      } else {
        finalizeOutcome();
      }
    }, col4Delay);

    timersRef.current.push(t1, t2, t3, t4);
  }, [isSpinning, appendLedger, pushToast]);

  const handleInitiateDeposit = (
    amount: number,
    gateway: PaymentGateway,
    upiIdOverride?: string
  ): string | null => {
    const cleanAmount = Math.floor(amount);
    if (!Number.isFinite(cleanAmount) || cleanAmount < 100 || cleanAmount > 10000) {
      pushToast('Invalid Deposit Amount', 'Deposit amount must be between ₹100 and ₹10,000.', 'rose');
      return null;
    }

    const currentGateways = walletRef.current.gatewayUpis;
    const configuredUpis = new Set<string>(
      [
        currentGateways.Paytm?.enabled ? currentGateways.Paytm.upiId.trim() : '',
        currentGateways.PhonePe?.enabled ? currentGateways.PhonePe.upiId.trim() : '',
        currentGateways['Google Pay']?.enabled ? currentGateways['Google Pay'].upiId.trim() : '',
        ...(walletRef.current.savedUpiIds ?? []).map((u) => u.trim()),
      ].filter((u) => u.length > 0 && !LEGACY_DEFAULT_UPIS.has(u.toLowerCase()))
    );

    const isUpiGateway =
      gateway === 'Paytm' || gateway === 'PhonePe' || gateway === 'Google Pay';
    const overrideClean = upiIdOverride?.trim() ?? '';
    const gatewayUpi =
      overrideClean && configuredUpis.has(overrideClean)
        ? overrideClean
        : isUpiGateway
        ? currentGateways[gateway]?.enabled
          ? currentGateways[gateway].upiId.trim()
          : ''
        : walletRef.current.adminUpiId.trim();

    if (!gatewayUpi) {
      pushToast(
        `${gateway} UPI Not Active`,
        'Admin must configure UPI access in the Admin Console first.',
        'rose'
      );
      return null;
    }

    const paymentId = `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    soundEngine.playWalletAction();
    setWallet((prev) => {
      const playerAccountId = prev.account?.accountId ?? 'YN180-GUEST';
      const playerEmail = prev.account?.email ?? 'guest@yono180.com';
      const playerMobile = prev.account?.mobile ?? '0000000000';
      const payment: PaymentRecord = {
        id: paymentId,
        playerAccountId,
        playerEmail,
        playerMobile,
        type: 'DEPOSIT',
        gateway,
        upiId: gatewayUpi,
        amount: cleanAmount,
        referenceId: '',
        status: 'PENDING',
        createdAt: formatTime(),
      };
      const entry = appendLedger(
        'DEPOSIT',
        `Pending ${gateway} Deposit (${playerAccountId} · ₹${cleanAmount.toLocaleString()} · Upload UTR & Screenshot)`,
        0,
        prev.balance
      );
      return {
        ...prev,
        payments: [payment, ...prev.payments].slice(0, 100),
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });
    pushToast(
      `Payment Pending (${gateway})`,
      `₹${cleanAmount.toLocaleString()} created — upload UTR number & screenshot in History.`,
      'amber'
    );
    return paymentId;
  };

  const handleUploadDepositProof = (
    paymentId: string,
    utrNumber: string,
    screenshotDataUrl: string
  ) => {
    const cleanUtr = utrNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{8,22}$/.test(cleanUtr) || !screenshotDataUrl.trim()) {
      pushToast('Proof Incomplete', 'Both UTR number and payment screenshot are required.', 'rose');
      return;
    }

    soundEngine.playWalletAction();
    setWallet((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      if (!target || target.status !== 'PENDING' || target.type !== 'DEPOSIT') return prev;
      const proofUploadedAt = formatTime();
      const nextPayments = prev.payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              referenceId: cleanUtr,
              screenshotDataUrl,
              proofUploadedAt,
            }
          : p
      );
      const entry = appendLedger(
        'DEPOSIT',
        `Uploaded UTR & Screenshot (${target.playerAccountId ?? target.playerEmail} · ₹${target.amount.toLocaleString()} · UTR: ${cleanUtr})`,
        0,
        prev.balance
      );
      return {
        ...prev,
        payments: nextPayments,
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });
    pushToast(
      'Proof Submitted for Approval',
      `UTR ${cleanUtr} & screenshot received. Pending Admin approval.`,
      'emerald'
    );
  };

  const handleWithdrawRequest = (details: {
    method: WithdrawMethod;
    amount: number;
    accountHolderName?: string;
    upiId?: string;
    bankAccountNumber?: string;
    ifscCode?: string;
  }) => {
    const cleanAmount = Math.floor(details.amount);
    const isUpi = details.method === 'UPI';
    const cleanHolder = (details.accountHolderName ?? '').trim();
    const cleanUpi = (details.upiId ?? '').trim();
    const cleanAcc = (details.bankAccountNumber ?? '').replace(/\s+/g, '');
    const cleanIfsc = (details.ifscCode ?? '').trim().toUpperCase();
    const current = walletRef.current;
    const lockedBonus = Math.min(current.balance, Math.max(0, current.bonusBalance ?? 0));
    const withdrawable = Math.max(0, roundRupees(current.balance - lockedBonus));

    if (!Number.isFinite(cleanAmount) || cleanAmount < 50 || cleanAmount > withdrawable) {
      pushToast(
        'Withdrawal Blocked',
        `Bonus balance (₹${lockedBonus.toLocaleString()}) cannot be withdrawn. Available: ₹${withdrawable.toLocaleString()}.`,
        'rose'
      );
      return;
    }

    const payoutSummary = isUpi ? `UPI ${cleanUpi}` : `A/C ${cleanAcc} · IFSC ${cleanIfsc}`;

    soundEngine.playWalletAction();
    setWallet((prev) => {
      const playerAccountId = prev.account?.accountId ?? 'YN180-GUEST';
      const playerEmail = prev.account?.email ?? 'guest@yono180.com';
      const playerMobile = prev.account?.mobile ?? '0000000000';
      const nextBal = Math.max(0, roundRupees(prev.balance - cleanAmount));
      const safeBonus = Math.min(nextBal, Math.max(0, prev.bonusBalance ?? 0));
      const refId = `WD${Date.now().toString().slice(-8)}`;
      const payment: PaymentRecord = {
        id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        playerAccountId,
        playerEmail,
        playerMobile,
        type: 'WITHDRAW',
        gateway: isUpi ? 'UPI Vault' : 'Bank Transfer',
        withdrawMethod: details.method,
        upiId: isUpi ? cleanUpi : `A/C ${cleanAcc} · IFSC ${cleanIfsc}`,
        accountHolderName: cleanHolder || undefined,
        bankAccountNumber: isUpi ? undefined : cleanAcc,
        ifscCode: isUpi ? undefined : cleanIfsc,
        amount: cleanAmount,
        referenceId: refId,
        status: 'PENDING',
        createdAt: formatTime(),
      };
      const entry = appendLedger(
        'WITHDRAW',
        `Withdrawal Held (${playerAccountId} · ${payoutSummary})`,
        -cleanAmount,
        nextBal
      );
      return syncAccountWallet(prev, nextBal, safeBonus, {
        payments: [payment, ...prev.payments].slice(0, 100),
        ledger: [entry, ...prev.ledger].slice(0, 60),
      });
    });
    pushToast(
      `Withdrawal Requested (-₹${cleanAmount.toLocaleString()})`,
      `${payoutSummary} · Pending Admin Approval`,
      'amber'
    );
  };

  const handleAdminLogin = (adminId: string, passcode: string): boolean => {
    const cleanId = adminId.trim().toLowerCase();
    const validId = cleanId === 'admin@yono180.com' || cleanId === 'admin';
    if (!validId || passcode !== wallet.adminPasscode) {
      return false;
    }
    soundEngine.playWalletAction();
    setWallet((prev) => ({ ...prev, adminAuthenticated: true }));
    pushToast('Admin Console Unlocked', 'All operator controls are active.', 'emerald');
    return true;
  };

  const handleAdminLogout = () => {
    setWallet((prev) => ({ ...prev, adminAuthenticated: false }));
    pushToast('Admin Session Locked', 'Operator signed out.', 'amber');
  };

  const handleApprovePayment = (paymentId: string) => {
    const existingTarget = walletRef.current.payments.find((p) => p.id === paymentId);
    if (!existingTarget || existingTarget.status !== 'PENDING') return;
    if (
      existingTarget.type === 'DEPOSIT' &&
      (!existingTarget.referenceId.trim() || !existingTarget.screenshotDataUrl)
    ) {
      pushToast(
        'UTR & Screenshot Required',
        'Player must upload both UTR number and screenshot before approval.',
        'rose'
      );
      return;
    }

    soundEngine.playWalletAction();
    setWallet((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      if (!target || target.status !== 'PENDING') return prev;

      const targetEmail = target.playerEmail;
      const targetAccId =
        target.playerAccountId ??
        Object.values(prev.knownPlayers ?? {}).find((kp) => kp.email === targetEmail)?.accountId;
      const isActivePlayer =
        prev.account?.accountId === targetAccId || prev.account?.email === targetEmail;

      const updatedPayments = prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status: 'APPROVED' as const, reviewedAt: formatTime() } : p
      );

      if (target.type === 'DEPOSIT') {
        const currentTargetBal = isActivePlayer
          ? prev.balance
          : targetAccId && typeof prev.gameIdBalances?.[targetAccId] === 'number'
          ? prev.gameIdBalances[targetAccId]
          : prev.playerBalances[targetEmail] ?? 1000;
        const nextTargetBal = roundRupees(currentTargetBal + target.amount);

        const entry = appendLedger(
          'DEPOSIT',
          `Approved ${target.gateway} Deposit (${targetAccId ?? targetEmail} · UTR: ${target.referenceId})`,
          target.amount,
          nextTargetBal
        );

        return {
          ...prev,
          balance: isActivePlayer ? nextTargetBal : prev.balance,
          playerBalances: { ...prev.playerBalances, [targetEmail]: nextTargetBal },
          gameIdBalances: targetAccId
            ? { ...(prev.gameIdBalances ?? {}), [targetAccId]: nextTargetBal }
            : prev.gameIdBalances,
          payments: updatedPayments,
          ledger: [entry, ...prev.ledger].slice(0, 60),
        };
      }

      const targetPayoutLabel = target.bankAccountNumber
        ? `A/C ${target.bankAccountNumber} · ${target.ifscCode ?? ''}`
        : `UPI ${target.upiId}`;
      const entry = appendLedger(
        'WITHDRAW',
        `Approved Withdrawal (${targetAccId ?? targetEmail} · ${targetPayoutLabel})`,
        0,
        prev.balance
      );
      return {
        ...prev,
        payments: updatedPayments,
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });

    pushToast('Payment Approved', 'Account ledger & balance updated.', 'emerald');
  };

  const handleRejectPayment = (paymentId: string) => {
    soundEngine.playWalletAction();
    setWallet((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      if (!target || target.status !== 'PENDING') return prev;

      const targetEmail = target.playerEmail;
      const targetAccId = target.playerAccountId;
      const isActivePlayer =
        prev.account?.accountId === targetAccId || prev.account?.email === targetEmail;

      const updatedPayments = prev.payments.map((p) =>
        p.id === paymentId ? { ...p, status: 'REJECTED' as const, reviewedAt: formatTime() } : p
      );

      if (target.type === 'WITHDRAW') {
        const currentTargetBal = isActivePlayer
          ? prev.balance
          : targetAccId && typeof prev.gameIdBalances?.[targetAccId] === 'number'
          ? prev.gameIdBalances[targetAccId]
          : prev.playerBalances[targetEmail] ?? 1000;
        const refundedBal = roundRupees(currentTargetBal + target.amount);
        const entry = appendLedger(
          'WITHDRAW',
          `Rejected Withdrawal — Refunded (${targetAccId ?? targetEmail})`,
          target.amount,
          refundedBal
        );
        return {
          ...prev,
          balance: isActivePlayer ? refundedBal : prev.balance,
          playerBalances: { ...prev.playerBalances, [targetEmail]: refundedBal },
          gameIdBalances: targetAccId
            ? { ...(prev.gameIdBalances ?? {}), [targetAccId]: refundedBal }
            : prev.gameIdBalances,
          payments: updatedPayments,
          ledger: [entry, ...prev.ledger].slice(0, 60),
        };
      }

      const entry = appendLedger(
        'DEPOSIT',
        `Rejected Deposit (${targetAccId ?? targetEmail} · UTR: ${target.referenceId || 'Not Uploaded'})`,
        0,
        prev.balance
      );
      return {
        ...prev,
        payments: updatedPayments,
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });
    pushToast('Payment Rejected', 'Updated payment status in Admin Console.', 'rose');
  };

  const handleApproveAllPayments = () => {
    const pendingList = walletRef.current.payments.filter(
      (p) =>
        p.status === 'PENDING' &&
        (p.type === 'WITHDRAW' || (Boolean(p.referenceId.trim()) && Boolean(p.screenshotDataUrl)))
    );
    if (pendingList.length === 0) {
      pushToast(
        'No Approvable Payments',
        'Pending deposits require UTR and screenshot before approval.',
        'amber'
      );
      return;
    }
    pendingList.forEach((p) => handleApprovePayment(p.id));
  };

  const handleAdminAddFundToGameId = (gameId: string, amount: number, utrNumber: string) => {
    const cleanId = gameId.trim().toUpperCase();
    const cleanAmt = Math.floor(amount);
    const cleanUtr = utrNumber.trim().toUpperCase() || `ADM${Date.now().toString().slice(-8)}`;
    if (!cleanId || !Number.isFinite(cleanAmt) || cleanAmt <= 0) return;

    soundEngine.playWalletAction();
    setWallet((prev) => {
      const isCurrent = prev.account?.accountId.toUpperCase() === cleanId;
      const known = prev.knownPlayers?.[cleanId];
      const currentBal = isCurrent
        ? prev.balance
        : typeof prev.gameIdBalances?.[cleanId] === 'number'
        ? prev.gameIdBalances[cleanId]
        : 1000;
      const nextBal = roundRupees(currentBal + cleanAmt);

      const entry = appendLedger(
        'ADMIN',
        `Admin Direct Credit to ${cleanId} (+₹${cleanAmt.toLocaleString()} · UTR: ${cleanUtr})`,
        cleanAmt,
        nextBal
      );
      const payment: PaymentRecord = {
        id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        playerAccountId: cleanId,
        playerEmail: known?.email ?? (isCurrent ? prev.account!.email : `${cleanId.toLowerCase()}@yono180.com`),
        playerMobile: known?.mobile ?? (isCurrent ? prev.account!.mobile : '0000000000'),
        type: 'DEPOSIT',
        gateway: 'UPI Vault',
        upiId: 'Admin Direct Credit',
        amount: cleanAmt,
        referenceId: cleanUtr,
        status: 'APPROVED',
        createdAt: formatTime(),
        reviewedAt: formatTime(),
      };
      return {
        ...prev,
        balance: isCurrent ? nextBal : prev.balance,
        playerBalances: known?.email
          ? { ...prev.playerBalances, [known.email]: nextBal }
          : isCurrent && prev.account
          ? { ...prev.playerBalances, [prev.account.email]: nextBal }
          : prev.playerBalances,
        gameIdBalances: { ...(prev.gameIdBalances ?? {}), [cleanId]: nextBal },
        payments: [payment, ...prev.payments].slice(0, 100),
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });
    pushToast(
      `Credited ₹${cleanAmt.toLocaleString()} to ${cleanId}`,
      `UTR Ref: ${cleanUtr}`,
      'emerald'
    );
  };

  const handleUpdateGamePatternRates = (roomId: number, rates: GamePatternRates) => {
    setWallet((prev) => ({
      ...prev,
      gamePatternRates: {
        ...prev.gamePatternRates,
        [roomId]: { ...rates, vertical: 0, cluster: 0 },
      },
    }));
    pushToast('Pattern Odds Saved', `Updated odds for Game #${roomId}.`, 'emerald');
  };

  const handleApplyPatternRatesToAll = (rates: GamePatternRates) => {
    setWallet((prev) => {
      const nextMap: Record<number, GamePatternRates> = { ...prev.gamePatternRates };
      for (const room of NATURE_ROOMS) {
        nextMap[room.id] = { ...rates, vertical: 0, cluster: 0 };
      }
      return { ...prev, gamePatternRates: nextMap };
    });
    pushToast('Applied to All Games', 'Updated odds across all rooms.', 'emerald');
  };

  const handleUpdateAdminSettings = (settings: {
    adminUpiId: string;
    vipLevel: number;
    adminPasscode?: string;
  }) => {
    setWallet((prev) => ({
      ...prev,
      adminUpiId: settings.adminUpiId.trim(),
      vipLevel: settings.vipLevel,
      adminPasscode: settings.adminPasscode ? settings.adminPasscode : prev.adminPasscode,
    }));
    pushToast('System Settings Saved', 'Admin settings updated.', 'emerald');
  };

  const handleUpdateGatewayUpi = (gateway: UpiGatewayKey, config: GatewayUpiConfig) => {
    const clean = config.upiId.trim();
    if (clean && LEGACY_DEFAULT_UPIS.has(clean.toLowerCase())) {
      pushToast('Invalid UPI ID', 'Default demo UPI IDs are disabled.', 'rose');
      return;
    }
    setWallet((prev) => {
      const nextGatewayUpis = {
        ...prev.gatewayUpis,
        [gateway]: { enabled: Boolean(config.enabled && clean), upiId: clean },
      };
      const firstActive =
        nextGatewayUpis.Paytm.enabled && nextGatewayUpis.Paytm.upiId
          ? nextGatewayUpis.Paytm.upiId
          : nextGatewayUpis.PhonePe.enabled && nextGatewayUpis.PhonePe.upiId
          ? nextGatewayUpis.PhonePe.upiId
          : nextGatewayUpis['Google Pay'].enabled && nextGatewayUpis['Google Pay'].upiId
          ? nextGatewayUpis['Google Pay'].upiId
          : '';
      return {
        ...prev,
        gatewayUpis: nextGatewayUpis,
        adminUpiId: firstActive,
      };
    });
    pushToast(`${gateway} UPI Updated`, clean ? (config.enabled ? clean : 'Disabled') : 'Cleared', 'emerald');
  };

  const handleAddManualUpi = (upiId: string) => {
    const clean = upiId.trim();
    if (!clean || LEGACY_DEFAULT_UPIS.has(clean.toLowerCase())) return;
    setWallet((prev) => {
      const nextSaved = prev.savedUpiIds.includes(clean)
        ? prev.savedUpiIds
        : [clean, ...prev.savedUpiIds];
      return {
        ...prev,
        adminUpiId: clean,
        savedUpiIds: nextSaved,
        gatewayUpis: {
          Paytm: { enabled: true, upiId: clean },
          PhonePe: { enabled: true, upiId: clean },
          'Google Pay': { enabled: true, upiId: clean },
        },
      };
    });
    pushToast('UPI Applied to All Gateways', clean, 'emerald');
  };

  const handleSelectManualUpi = (upiId: string) => {
    setWallet((prev) => ({
      ...prev,
      adminUpiId: upiId,
      gatewayUpis: {
        Paytm: { enabled: true, upiId },
        PhonePe: { enabled: true, upiId },
        'Google Pay': { enabled: true, upiId },
      },
    }));
    pushToast('Active UPI Switched', upiId, 'emerald');
  };

  const handleRemoveManualUpi = (upiId: string) => {
    setWallet((prev) => {
      const nextSaved = prev.savedUpiIds.filter((u) => u !== upiId);
      const nextGatewayUpis = { ...prev.gatewayUpis };
      (['Paytm', 'PhonePe', 'Google Pay'] as UpiGatewayKey[]).forEach((gw) => {
        if (nextGatewayUpis[gw].upiId === upiId) {
          nextGatewayUpis[gw] = { enabled: false, upiId: '' };
        }
      });
      const firstActive =
        nextGatewayUpis.Paytm.upiId ||
        nextGatewayUpis.PhonePe.upiId ||
        nextGatewayUpis['Google Pay'].upiId ||
        '';
      return {
        ...prev,
        savedUpiIds: nextSaved,
        gatewayUpis: nextGatewayUpis,
        adminUpiId: firstActive,
      };
    });
  };

  const handleOpenDeposit = () => {
    setActiveModal('deposit');
  };

  const openPaymentHistory = (
    filter: PlayerHistoryFilter = 'ALL',
    paymentId: string | null = null
  ) => {
    setHistoryFilter(filter);
    setProofPaymentId(paymentId);
    setActiveModal('history');
  };

  const handleSendSupportNote = (message: string) => {
    const clean = message.trim();
    if (!clean) return;
    setWallet((prev) => {
      const playerAccountId = prev.account?.accountId ?? 'YN180-GUEST';
      const entry = appendLedger(
        'ACCOUNT',
        `Support Ticket (${playerAccountId}): ${clean.slice(0, 120)}`,
        0,
        prev.balance
      );
      return {
        ...prev,
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });
    pushToast(
      'Support Note Logged',
      'Yono180 Support Bot recorded your message for review.',
      'emerald'
    );
  };

  const handleGrantBonus = (tokens: number, freeSpins: number) => {
    soundEngine.playWalletAction();
    setWallet((prev) => {
      const nextBal = roundRupees(prev.balance + tokens);
      const nextBonus = roundRupees(Math.max(0, prev.bonusBalance ?? 0) + tokens);
      const entry = appendLedger(
        'ADMIN',
        tokens > 0
          ? `Admin Bonus +₹${tokens.toLocaleString()} (Non-Withdrawable)`
          : `Admin +${freeSpins} Free Spins`,
        tokens,
        nextBal
      );
      return syncAccountWallet(prev, nextBal, nextBonus, {
        freeSpins: prev.freeSpins + freeSpins,
        ledger: [entry, ...prev.ledger].slice(0, 60),
      });
    });
    pushToast(
      tokens > 0 ? `+₹${tokens.toLocaleString()} Bonus Credited` : `+${freeSpins} Free Spins Granted`,
      tokens > 0 ? 'Bonus balance cannot be withdrawn' : 'Updated via Admin Console',
      'amber'
    );
  };

  const handleLogin = (email: string, mobile: string) => {
    soundEngine.playWalletAction();
    const accountId = deriveAccountId(email, mobile);
    setWallet((prev) => {
      const hasGameBal = typeof prev.gameIdBalances?.[accountId] === 'number';
      const hasSaved = typeof prev.playerBalances[email] === 'number';
      const hasOtherPlayers =
        Object.keys(prev.playerBalances).length > 0 ||
        Object.keys(prev.gameIdBalances ?? {}).length > 0;
      const savedBal = hasGameBal
        ? (prev.gameIdBalances?.[accountId] ?? 1000)
        : hasSaved
        ? prev.playerBalances[email]
        : hasOtherPlayers
        ? 1000
        : prev.balance;

      const hasGameBonus = typeof prev.gameIdBonusBalances?.[accountId] === 'number';
      const hasSavedBonus = typeof prev.playerBonusBalances?.[email] === 'number';
      const rawBonus = hasGameBonus
        ? (prev.gameIdBonusBalances?.[accountId] ?? 1000)
        : hasSavedBonus
        ? (prev.playerBonusBalances?.[email] ?? 1000)
        : hasOtherPlayers
        ? 1000
        : prev.bonusBalance ?? 1000;
      const savedBonus = Math.min(savedBal, Math.max(0, roundRupees(rawBonus)));

      const entry = appendLedger(
        'ACCOUNT',
        `Player Login (${accountId} · ${email} · +91 ${mobile})`,
        0,
        savedBal
      );
      return {
        ...prev,
        balance: savedBal,
        bonusBalance: savedBonus,
        playerBalances: { ...prev.playerBalances, [email]: savedBal },
        playerBonusBalances: { ...(prev.playerBonusBalances ?? {}), [email]: savedBonus },
        gameIdBalances: { ...(prev.gameIdBalances ?? {}), [accountId]: savedBal },
        gameIdBonusBalances: { ...(prev.gameIdBonusBalances ?? {}), [accountId]: savedBonus },
        knownPlayers: {
          ...(prev.knownPlayers ?? {}),
          [accountId]: { accountId, email, mobile },
        },
        account: {
          accountId,
          email,
          mobile,
          loggedInAt: new Date().toISOString(),
        },
        ledger: [entry, ...prev.ledger].slice(0, 60),
      };
    });
    pushToast('Signed In', `Account ID: ${accountId}`, 'emerald');
  };

  const handleLogout = () => {
    if (isSpinning) return;
    setAutoSpin(false);
    setIsGameOpen(false);
    setActiveModal(null);
    setWallet((prev) =>
      syncAccountWallet(prev, prev.balance, prev.bonusBalance, {
        account: null,
        adminAuthenticated: false,
      })
    );
  };

  const handleResetDemo = () => {
    setAutoSpin(false);
    setLastOutcome(null);
    setFloatingPayout(null);
    setWallet((prev) => ({
      ...DEFAULT_WALLET,
      bonusBalance: 1000,
      account: prev.account,
      adminAuthenticated: prev.adminAuthenticated,
      adminPasscode: prev.adminPasscode,
      adminUpiId: prev.adminUpiId,
      savedUpiIds: prev.savedUpiIds,
      gatewayUpis: prev.gatewayUpis,
      gamePatternRates: prev.gamePatternRates,
      gameIdBalances: prev.account ? { [prev.account.accountId]: 1000 } : {},
      gameIdBonusBalances: prev.account ? { [prev.account.accountId]: 1000 } : {},
      knownPlayers: prev.account
        ? {
            [prev.account.accountId]: {
              accountId: prev.account.accountId,
              email: prev.account.email,
              mobile: prev.account.mobile,
            },
          }
        : {},
    }));
    setDisplayGrid(createInitialGrid(NATURE_ROOMS[0]));
    setReelPhases(['idle', 'idle', 'idle', 'idle']);
    pushToast('Wallet Reset', 'Welcome bonus balance restored to ₹1,000.', 'amber');
  };

  const modals = (
    <WalletModals
      activeModal={activeModal}
      wallet={wallet}
      historyFilter={historyFilter}
      initialProofPaymentId={proofPaymentId}
      onClose={() => {
        setActiveModal(null);
        setProofPaymentId(null);
      }}
      onOpenPendingProofHistory={(id) => openPaymentHistory('PENDING', id ?? null)}
      onInitiateDeposit={handleInitiateDeposit}
      onUploadDepositProof={handleUploadDepositProof}
      onWithdrawRequest={handleWithdrawRequest}
      onAdminLogin={handleAdminLogin}
      onAdminLogout={handleAdminLogout}
      onApprovePayment={handleApprovePayment}
      onRejectPayment={handleRejectPayment}
      onApproveAllPayments={handleApproveAllPayments}
      onAdminAddFundToGameId={handleAdminAddFundToGameId}
      onUpdateGamePatternRates={handleUpdateGamePatternRates}
      onApplyPatternRatesToAll={handleApplyPatternRatesToAll}
      onUpdateAdminSettings={handleUpdateAdminSettings}
      onUpdateGatewayUpi={handleUpdateGatewayUpi}
      onAddManualUpi={handleAddManualUpi}
      onSelectManualUpi={handleSelectManualUpi}
      onRemoveManualUpi={handleRemoveManualUpi}
      onGrantBonus={handleGrantBonus}
      onResetDemo={handleResetDemo}
    />
  );

  const toastStack = (
    <div className="fixed top-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto rounded-2xl px-4 py-3 border shadow-2xl backdrop-blur-md ${
            toast.tone === 'amber'
              ? 'bg-slate-950/95 border-amber-400/50 text-amber-100'
              : toast.tone === 'rose'
              ? 'bg-slate-950/95 border-rose-400/50 text-rose-100'
              : 'bg-slate-950/95 border-emerald-400/50 text-emerald-100'
          }`}
        >
          <div className="text-xs font-bold">{toast.title}</div>
          {toast.detail && <div className="text-[11px] opacity-80 mt-0.5">{toast.detail}</div>}
        </div>
      ))}
    </div>
  );

  if (!wallet.account) {
    return (
      <div className="antialiased selection:bg-emerald-500 selection:text-slate-950 min-h-screen">
        {toastStack}
        <OfflineIndicator />
        <LoginGate onLogin={handleLogin} onOpenAdmin={() => setActiveModal('admin')} />
        {modals}
      </div>
    );
  }

  return (
    <div className="antialiased selection:bg-emerald-500 selection:text-slate-950 min-h-screen flex flex-col">
      <canvas
        ref={fxCanvasRef}
        className="fixed inset-0 pointer-events-none z-50"
        aria-hidden="true"
      />

      {toastStack}

      <div className="max-w-7xl w-full mx-auto px-2.5 sm:px-6 py-3 sm:py-6 space-y-4 sm:space-y-5 flex-1">
        <header className="glass-panel rounded-2xl px-3.5 sm:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* 3-Click Yono180 Logo opens Admin Login */}
          <button
            type="button"
            onClick={handleLogoTap}
            className="flex items-center gap-3 shrink-0 select-none cursor-default text-left focus:outline-none"
          >
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg viewBox="0 0 32 32" className="w-5 h-5">
                <path
                  d="M16 3L27 9.5v13L16 29 5 22.5v-13L16 3z"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.8"
                />
                <path
                  d="M11 11l5 7 5-7M16 18v6"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-wider text-white whitespace-nowrap">
              Yono180
            </h1>
          </button>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="bg-[#081b13]/90 border border-emerald-300/25 rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-2.5">
              <div>
                <div className="text-[10px] font-medium text-emerald-200/70">Account ID</div>
                <div className="text-xs sm:text-sm font-mono-tabular font-bold text-white">
                  {wallet.account.accountId}
                </div>
              </div>
              <button
                type="button"
                disabled={isSpinning}
                onClick={handleLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-2 rounded-lg border border-emerald-300/20 text-emerald-200/75 hover:text-white hover:bg-[#0e2a1e] transition-colors cursor-pointer disabled:opacity-45"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 fill-none stroke-current"
                  strokeWidth="2"
                >
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" strokeLinecap="round" />
                  <polyline points="16 17 21 12 16 7" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="21" y1="12" x2="9" y2="12" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="bg-[#081b13]/90 border border-amber-300/30 rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 flex items-center justify-between sm:justify-start gap-2.5 flex-1 sm:flex-initial">
              <div>
                <div className="text-[10px] font-medium text-amber-200/75">Balance</div>
                <div className="text-sm sm:text-base font-extrabold text-emerald-300 font-mono-tabular">
                  <AnimatedRupees value={wallet.balance} durationMs={700} />
                </div>
              </div>
              <div className="flex items-center gap-1.5 pl-2 border-l border-emerald-300/20">
                <button
                  type="button"
                  onClick={handleOpenDeposit}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-300/60 text-slate-950 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Deposit
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('withdraw')}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0d271c] hover:bg-[#133628] border border-emerald-300/28 text-emerald-100 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  Withdraw
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openPaymentHistory(pendingProofCount > 0 ? 'PENDING' : 'ALL', null)
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0d271c] hover:bg-[#133628] border border-amber-300/35 text-amber-200 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                >
                  <span>History</span>
                  {pendingProofCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold leading-none">
                      {pendingProofCount}
                    </span>
                  )}
                </button>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </header>

        <main className="space-y-4 sm:space-y-5">
          <RoomsDirectory
            rooms={NATURE_ROOMS}
            selectedRoomId={activeRoom.id}
            disabled={isSpinning}
            onSelectRoom={handleSelectRoom}
          />
          <PaymentHistoryPanel
            payments={wallet.payments}
            currentPlayerEmail={wallet.account.email}
            currentPlayerAccountId={wallet.account.accountId}
            onUploadProof={(id) => openPaymentHistory('PENDING', id)}
          />
        </main>
      </div>

      {/* 4x4 Slot Cabinet (for JILI & 4x4 PG rooms) */}
      <SlotCabinet
        isOpen={isGameOpen && activeRoom.id !== 32}
        accountId={wallet.account.accountId}
        balance={wallet.balance}
        room={activeRoom}
        displayGrid={displayGrid}
        reelPhases={reelPhases}
        isSpinning={isSpinning}
        teaseActive={teaseActive}
        betAmount={wallet.betAmount}
        freeSpins={wallet.freeSpins}
        autoSpin={autoSpin}
        soundEnabled={wallet.soundEnabled}
        statusMessage={statusMessage}
        lastOutcome={lastOutcome}
        floatingPayout={floatingPayout}
        onClose={handleCloseGame}
        onSpin={startSpin}
        onChangeBet={handleChangeBet}
        onToggleAutoSpin={() => setAutoSpin((prev) => !prev)}
        onToggleSound={() =>
          setWallet((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
      />

      {/* PG Lobby Featured Western 3600 Ways Cabinet (Wild Bounty 3600) */}
      <WesternSlotCabinet
        isOpen={isGameOpen && activeRoom.id === 32}
        accountId={wallet.account.accountId}
        balance={wallet.balance}
        soundEnabled={wallet.soundEnabled}
        onClose={handleCloseGame}
        onOpenDeposit={() => {
          setIsGameOpen(false);
          handleOpenDeposit();
        }}
        onToggleSound={() =>
          setWallet((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onDebitSpin={handleWesternDebitSpin}
        onCreditWin={handleWesternCreditWin}
      />

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 flex items-center justify-between text-[11px] text-emerald-200/35">
        <span>Yono180</span>
      </footer>

      <CustomerServiceBot
        wallet={wallet}
        onOpenDeposit={handleOpenDeposit}
        onOpenWithdraw={() => setActiveModal('withdraw')}
        onOpenHistory={(filter) => openPaymentHistory(filter ?? 'ALL', null)}
        onSendSupportNote={handleSendSupportNote}
      />

      <OfflineIndicator />

      {modals}
    </div>
  );
}
