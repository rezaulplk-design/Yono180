export type WesternSymbolKind =
  | 'WILD'
  | 'BANDIT'
  | 'WHISKEY'
  | 'REVOLVER'
  | 'HAT'
  | 'A'
  | 'K'
  | 'Q'
  | 'J'
  | 'SCATTER'
  | 'SUPER_SCATTER';

export interface ReelCell {
  uid: string;
  kind: WesternSymbolKind;
  goldFramed: boolean;
  isWinning?: boolean;
  isTransforming?: boolean;
  isEntering?: boolean;
}

export type ReelBoard = ReelCell[][]; // 6 columns: lengths [3, 4, 5, 5, 4, 3]

export interface WayWinDetail {
  symbol: WesternSymbolKind;
  reelCount: number; // 3..6
  ways: number;
  basePayout: number; // before multiplier
}

export interface CascadeStep {
  boardBeforeClear: ReelBoard;
  winningCoords: Set<string>; // "col-row"
  transformingCoords: Set<string>; // gold-framed cells becoming WILD
  boardAfterCascade: ReelBoard;
  stepMultiplier: number;
  stepWin: number;
  wayDetails: WayWinDetail[];
}

export interface SpinEvaluation {
  initialBoard: ReelBoard;
  cascades: CascadeStep[];
  finalBoard: ReelBoard;
  totalWin: number;
  maxMultiplierReached: number;
  scatterCount: number;
  superScatterCount: number;
  freeSpinsAwarded: number;
  startingFreeSpinMultiplier: number;
}

export interface SpinHistoryEntry {
  id: string;
  timestamp: string;
  bet: number;
  totalWin: number;
  maxMultiplier: number;
  cascadesCount: number;
  mode: 'BASE' | 'FREE_SPIN' | 'FEATURE_BUY';
}
