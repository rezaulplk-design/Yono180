export type GameLobby = 'JILI' | 'PG';

export type CabinetModelVariant =
  | 'royal-taash'
  | 'abyssal-kraken'
  | 'tropical-jungle'
  | 'aztec-ape'
  | 'bamboo-grove'
  | 'alpine-frost'
  | 'coral-lagoon'
  | 'redwood-cedar'
  | 'desert-oasis'
  | 'biolume-cavern';

export type TileShape = 'classic' | 'cushion' | 'bevel' | 'arch';

export interface NatureRoom {
  id: number;
  lobby: GameLobby;
  modelVariant: CabinetModelVariant;
  tileShape: TileShape;
  code: string;
  name: string;
  series: string;
  cost: number;
  maxMultiplier: number;
  symbols: [string, string, string, string, string];
  accentColor: string;
}

export type PatternKey = 'horizontal' | 'vertical' | 'diagonal' | 'cluster' | 'scatter';

export interface GamePatternRates {
  horizontal: number; // % chance (0 - 100)
  vertical: number;   // % chance (0 - 100)
  diagonal: number;   // % chance (0 - 100)
  cluster: number;    // % chance (0 - 100)
  scatter: number;    // % chance (0 - 100)
}

export type LedgerCategory =
  | 'SPIN'
  | 'WIN'
  | 'FREE_SPINS'
  | 'DEPOSIT'
  | 'WITHDRAW'
  | 'ADMIN'
  | 'ACCOUNT';

export interface PlayerAccount {
  accountId: string;
  email: string;
  mobile: string;
  loggedInAt: string;
}

export interface LedgerEntry {
  id: string;
  timestamp: string;
  category: LedgerCategory;
  description: string;
  delta: number;
  balanceAfter: number;
}

export type PaymentGateway =
  | 'Paytm'
  | 'PhonePe'
  | 'Google Pay'
  | 'UPI Vault'
  | 'Bank Transfer';
export type UpiGatewayKey = 'Paytm' | 'PhonePe' | 'Google Pay';

export interface GatewayUpiConfig {
  enabled: boolean;
  upiId: string;
}

export type PaymentType = 'DEPOSIT' | 'WITHDRAW';
export type PaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type WithdrawMethod = 'UPI' | 'BANK';

export interface PaymentRecord {
  id: string;
  playerAccountId?: string;
  playerEmail: string;
  playerMobile: string;
  type: PaymentType;
  gateway: PaymentGateway;
  withdrawMethod?: WithdrawMethod;
  upiId: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  accountHolderName?: string;
  amount: number;
  referenceId: string;
  screenshotDataUrl?: string;
  proofUploadedAt?: string;
  status: PaymentStatus;
  createdAt: string;
  reviewedAt?: string;
}

export interface WalletState {
  account: PlayerAccount | null;
  balance: number;
  bonusBalance: number;
  playerBalances: Record<string, number>;
  playerBonusBalances?: Record<string, number>;
  gameIdBalances?: Record<string, number>;
  gameIdBonusBalances?: Record<string, number>;
  knownPlayers?: Record<string, { accountId: string; email: string; mobile: string }>;
  betAmount: number;
  freeSpins: number;
  vipLevel: number;
  winRate: number;
  gamePatternRates: Record<number, GamePatternRates>;
  totalSpins: number;
  totalWins: number;
  adminUpiId: string;
  savedUpiIds: string[];
  gatewayUpis: Record<UpiGatewayKey, GatewayUpiConfig>;
  adminPasscode: string;
  adminAuthenticated: boolean;
  selectedRoomId: number;
  soundEnabled: boolean;
  ledger: LedgerEntry[];
  payments: PaymentRecord[];
}

export interface SuperAceBreakStep {
  stepIndex: number; // 1 = first break, 2 = second break
  grid: string[][];
  winningCells: Set<string>;
  scatterCells: Set<string>;
  payout: number;
  multiplier: 1 | 2 | 4;
  hasGoldWild: boolean;
  label: string;
}

export interface SpinOutcome {
  grid: string[][]; // 4 columns x 4 rows: grid[col][row]
  winningCells: Set<string>; // "col-row"
  scatterCells: Set<string>; // "col-row"
  scatterCount: number;
  freeSpinsAwarded: number;
  payout: number;
  winLabel: string;
  breakSteps?: SuperAceBreakStep[];
}

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone: 'emerald' | 'amber' | 'rose';
}

export type ReelPhase = 'idle' | 'spinning' | 'anticipation' | 'stopped';
