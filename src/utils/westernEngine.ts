import {
  CascadeStep,
  ReelBoard,
  ReelCell,
  SpinEvaluation,
  WayWinDetail,
  WesternSymbolKind,
} from '../types/westernSlot';

export const REEL_HEIGHTS = [3, 4, 5, 5, 4, 3] as const;

export const MULTIPLIER_TRAIL = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024] as const;

export const BET_STEPS = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100] as const;

// Multipliers relative to Total Bet for 3, 4, 5, and 6 matching reels (Ways-to-Win)
export const PAYTABLE: Record<
  Exclude<WesternSymbolKind, 'WILD' | 'SCATTER' | 'SUPER_SCATTER'>,
  Record<3 | 4 | 5 | 6, number>
> = {
  BANDIT: { 3: 0.5, 4: 1.0, 5: 2.0, 6: 4.0 },
  WHISKEY: { 3: 0.4, 4: 0.8, 5: 1.5, 6: 3.0 },
  REVOLVER: { 3: 0.3, 4: 0.6, 5: 1.2, 6: 2.5 },
  HAT: { 3: 0.25, 4: 0.5, 5: 1.0, 6: 2.0 },
  A: { 3: 0.15, 4: 0.3, 5: 0.6, 6: 1.2 },
  K: { 3: 0.15, 4: 0.3, 5: 0.6, 6: 1.2 },
  Q: { 3: 0.1, 4: 0.2, 5: 0.45, 6: 1.0 },
  J: { 3: 0.1, 4: 0.2, 5: 0.45, 6: 1.0 },
};

const REGULAR_SYMBOLS: Array<Exclude<WesternSymbolKind, 'WILD' | 'SCATTER' | 'SUPER_SCATTER'>> = [
  'BANDIT',
  'WHISKEY',
  'REVOLVER',
  'HAT',
  'A',
  'K',
  'Q',
  'J',
];

const REEL_WEIGHTS: Record<WesternSymbolKind, number> = {
  J: 18,
  Q: 17,
  K: 15,
  A: 14,
  HAT: 10,
  REVOLVER: 9,
  WHISKEY: 8,
  BANDIT: 7,
  WILD: 2.2, // Appears on middle reels 2-5 naturally
  SCATTER: 2.1,
  SUPER_SCATTER: 0.55,
};

let uidCounter = 1;
function nextUid(): string {
  uidCounter += 1;
  return `wc-${Date.now().toString(36)}-${uidCounter}`;
}

export function roundCredits(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function formatCredits(val: number): string {
  return roundCredits(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function pickWeightedSymbol(colIndex: number, allowWild: boolean, allowScatter: boolean): WesternSymbolKind {
  const entries: Array<{ kind: WesternSymbolKind; weight: number }> = [];
  for (const kind of Object.keys(REEL_WEIGHTS) as WesternSymbolKind[]) {
    if (kind === 'WILD' && (!allowWild || colIndex === 0 || colIndex === 5)) continue;
    if ((kind === 'SCATTER' || kind === 'SUPER_SCATTER') && !allowScatter) continue;
    if (kind === 'SUPER_SCATTER' && colIndex < 1) continue;
    entries.push({ kind, weight: REEL_WEIGHTS[kind] });
  }
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let r = Math.random() * total;
  for (const e of entries) {
    r -= e.weight;
    if (r <= 0) return e.kind;
  }
  return 'A';
}

function shouldBeGoldFramed(colIndex: number, kind: WesternSymbolKind, boostGold = false): boolean {
  // Golden-framed symbols appear on middle reels (cols 1, 2, 3, 4; most often cols 2 & 3)
  if (colIndex < 1 || colIndex > 4) return false;
  if (kind === 'WILD' || kind === 'SCATTER' || kind === 'SUPER_SCATTER') return false;
  const baseChance = colIndex === 2 || colIndex === 3 ? 0.34 : 0.14;
  return Math.random() < (boostGold ? baseChance * 1.45 : baseChance);
}

/**
 * Generates an initial showcase board closely matching the iconic layout in the reference screenshot:
 * 3-4-5-5-4-3 grid with Cowgirl WILD, Gold-framed middle symbols, Scatter, Super Scatter, K/Q/J/A, Hat, Whiskey, Revolver.
 */
export function createShowcaseBoard(): ReelBoard {
  const preset: Array<Array<{ kind: WesternSymbolKind; goldFramed?: boolean }>> = [
    // Col 0 (3 rows)
    [{ kind: 'J' }, { kind: 'HAT' }, { kind: 'Q' }],
    // Col 1 (4 rows)
    [{ kind: 'WHISKEY' }, { kind: 'BANDIT' }, { kind: 'SCATTER' }, { kind: 'A' }],
    // Col 2 (5 rows)
    [
      { kind: 'K' },
      { kind: 'WILD' },
      { kind: 'BANDIT', goldFramed: true },
      { kind: 'WHISKEY', goldFramed: true },
      { kind: 'REVOLVER' },
    ],
    // Col 3 (5 rows)
    [
      { kind: 'K' },
      { kind: 'WILD' },
      { kind: 'BANDIT', goldFramed: true },
      { kind: 'WHISKEY', goldFramed: true },
      { kind: 'REVOLVER' },
    ],
    // Col 4 (4 rows)
    [{ kind: 'WHISKEY' }, { kind: 'BANDIT' }, { kind: 'SUPER_SCATTER' }, { kind: 'A' }],
    // Col 5 (3 rows)
    [{ kind: 'J' }, { kind: 'HAT' }, { kind: 'Q' }],
  ];

  return preset.map((col) =>
    col.map((cell) => ({
      uid: nextUid(),
      kind: cell.kind,
      goldFramed: Boolean(cell.goldFramed),
    }))
  );
}

export function cloneBoard(board: ReelBoard): ReelBoard {
  return board.map((col) => col.map((cell) => ({ ...cell })));
}

export function generateRandomBoard(options?: {
  boostGold?: boolean;
  guaranteedScatters?: number;
  guaranteedSuperScatters?: number;
}): ReelBoard {
  const board: ReelBoard = REEL_HEIGHTS.map((height, colIndex) => {
    const col: ReelCell[] = [];
    for (let row = 0; row < height; row++) {
      // Avoid multiple scatters stacking on the same column naturally
      const hasScatterInCol = col.some(
        (c) => c.kind === 'SCATTER' || c.kind === 'SUPER_SCATTER'
      );
      const kind = pickWeightedSymbol(colIndex, true, !hasScatterInCol);
      col.push({
        uid: nextUid(),
        kind,
        goldFramed: shouldBeGoldFramed(colIndex, kind, options?.boostGold),
      });
    }
    return col;
  });

  // Optional guaranteed Scatter / Super Scatter placement for Feature Buy
  const targetScatters = options?.guaranteedScatters ?? 0;
  const targetSuper = options?.guaranteedSuperScatters ?? 0;
  if (targetScatters > 0 || targetSuper > 0) {
    const candidateCols = [1, 2, 3, 4, 0, 5];
    let colCursor = 0;
    for (let i = 0; i < targetSuper && colCursor < candidateCols.length; i++) {
      const colIdx = candidateCols[colCursor++];
      const rowIdx = Math.floor(Math.random() * REEL_HEIGHTS[colIdx]);
      board[colIdx][rowIdx] = { uid: nextUid(), kind: 'SUPER_SCATTER', goldFramed: false };
    }
    for (let i = 0; i < targetScatters && colCursor < candidateCols.length; i++) {
      const colIdx = candidateCols[colCursor++];
      const rowIdx = Math.floor(Math.random() * REEL_HEIGHTS[colIdx]);
      board[colIdx][rowIdx] = { uid: nextUid(), kind: 'SCATTER', goldFramed: false };
    }
  }

  return board;
}

function evaluateBoardWays(board: ReelBoard, bet: number, multiplier: number): {
  stepWin: number;
  winningCoords: Set<string>;
  transformingCoords: Set<string>;
  wayDetails: WayWinDetail[];
} {
  const winningCoords = new Set<string>();
  const transformingCoords = new Set<string>();
  const wayDetails: WayWinDetail[] = [];
  let baseTotal = 0;

  // Ways-to-Win: Any regular symbol on Reel 1 (col 0) matching consecutively left-to-right across >= 3 reels
  const reel0Kinds = new Set<Exclude<WesternSymbolKind, 'WILD' | 'SCATTER' | 'SUPER_SCATTER'>>();
  for (const cell of board[0]) {
    if (cell.kind !== 'WILD' && cell.kind !== 'SCATTER' && cell.kind !== 'SUPER_SCATTER') {
      reel0Kinds.add(cell.kind);
    }
  }

  for (const targetSymbol of reel0Kinds) {
    const matchingCoordsPerCol: string[][] = [];

    for (let col = 0; col < REEL_HEIGHTS.length; col++) {
      const colMatches: string[] = [];
      for (let row = 0; row < board[col].length; row++) {
        const cell = board[col][row];
        if (cell.kind === targetSymbol || (col > 0 && cell.kind === 'WILD')) {
          colMatches.push(`${col}-${row}`);
        }
      }
      if (colMatches.length === 0) break;
      matchingCoordsPerCol.push(colMatches);
    }

    const reelCount = matchingCoordsPerCol.length;
    if (reelCount >= 3) {
      const ways = matchingCoordsPerCol.reduce((prod, arr) => prod * arr.length, 1);
      const payoutFactor = PAYTABLE[targetSymbol][reelCount as 3 | 4 | 5 | 6];
      const basePayout = roundCredits(bet * payoutFactor * ways);
      baseTotal = roundCredits(baseTotal + basePayout);
      wayDetails.push({
        symbol: targetSymbol,
        reelCount,
        ways,
        basePayout,
      });

      for (const coords of matchingCoordsPerCol) {
        for (const coord of coords) {
          winningCoords.add(coord);
          const [cStr, rStr] = coord.split('-');
          const cell = board[Number(cStr)][Number(rStr)];
          if (cell.goldFramed) {
            transformingCoords.add(coord);
          }
        }
      }
    }
  }

  return {
    stepWin: roundCredits(baseTotal * multiplier),
    winningCoords,
    transformingCoords,
    wayDetails,
  };
}

function applyCascadeGravity(
  board: ReelBoard,
  winningCoords: Set<string>,
  transformingCoords: Set<string>,
  boostGold: boolean
): ReelBoard {
  const nextBoard: ReelBoard = [];

  for (let col = 0; col < REEL_HEIGHTS.length; col++) {
    const height = REEL_HEIGHTS[col];
    const survivors: ReelCell[] = [];

    for (let row = 0; row < height; row++) {
      const key = `${col}-${row}`;
      const cell = board[col][row];
      if (transformingCoords.has(key)) {
        // Golden-framed winning symbol transforms IN PLACE into WILD!
        survivors.push({
          uid: cell.uid,
          kind: 'WILD',
          goldFramed: false,
          isTransforming: true,
        });
      } else if (!winningCoords.has(key)) {
        survivors.push({
          ...cell,
          isWinning: false,
          isTransforming: false,
          isEntering: false,
        });
      }
    }

    const missingCount = height - survivors.length;
    const newTopCells: ReelCell[] = [];
    for (let i = 0; i < missingCount; i++) {
      const kind = pickWeightedSymbol(col, true, false);
      newTopCells.push({
        uid: nextUid(),
        kind,
        goldFramed: shouldBeGoldFramed(col, kind, boostGold),
        isEntering: true,
      });
    }

    nextBoard.push([...newTopCells, ...survivors]);
  }

  return nextBoard;
}

export function resolveSpin(options: {
  bet: number;
  startMultiplier?: number;
  isFreeSpin?: boolean;
  featureBuyMode?: 'NORMAL' | 'SUPER' | null;
}): SpinEvaluation {
  const {
    bet,
    startMultiplier = 1,
    isFreeSpin = false,
    featureBuyMode = null,
  } = options;

  let initialBoard: ReelBoard;
  if (featureBuyMode === 'SUPER') {
    initialBoard = generateRandomBoard({
      boostGold: true,
      guaranteedScatters: 2,
      guaranteedSuperScatters: 1,
    });
  } else if (featureBuyMode === 'NORMAL') {
    initialBoard = generateRandomBoard({
      boostGold: true,
      guaranteedScatters: 3,
      guaranteedSuperScatters: 0,
    });
  } else {
    initialBoard = generateRandomBoard({ boostGold: isFreeSpin });
  }

  let currentBoard = cloneBoard(initialBoard);
  const cascades: CascadeStep[] = [];
  let totalWin = 0;

  let multIndex = Math.max(
    0,
    MULTIPLIER_TRAIL.findIndex((m) => m >= startMultiplier)
  );
  if (multIndex === -1) multIndex = 0;
  let maxMultiplierReached: number = MULTIPLIER_TRAIL[multIndex];

  // Up to 12 cascades per spin
  for (let iter = 0; iter < 12; iter++) {
    const stepMultiplier = MULTIPLIER_TRAIL[Math.min(multIndex, MULTIPLIER_TRAIL.length - 1)];
    const evalResult = evaluateBoardWays(currentBoard, bet, stepMultiplier);
    if (evalResult.winningCoords.size === 0) break;

    maxMultiplierReached = Math.max(maxMultiplierReached, stepMultiplier);
    totalWin = roundCredits(totalWin + evalResult.stepWin);

    const boardAfterCascade = applyCascadeGravity(
      currentBoard,
      evalResult.winningCoords,
      evalResult.transformingCoords,
      isFreeSpin
    );

    cascades.push({
      boardBeforeClear: cloneBoard(currentBoard),
      winningCoords: evalResult.winningCoords,
      transformingCoords: evalResult.transformingCoords,
      boardAfterCascade: cloneBoard(boardAfterCascade),
      stepMultiplier,
      stepWin: evalResult.stepWin,
      wayDetails: evalResult.wayDetails,
    });

    currentBoard = boardAfterCascade;
    if (multIndex < MULTIPLIER_TRAIL.length - 1) {
      multIndex += 1;
    }
  }

  // Count Scatters & Super Scatters on the final settled board
  let scatterCount = 0;
  let superScatterCount = 0;
  for (const col of currentBoard) {
    for (const cell of col) {
      if (cell.kind === 'SCATTER') scatterCount += 1;
      if (cell.kind === 'SUPER_SCATTER') superScatterCount += 1;
    }
  }

  const totalScatters = scatterCount + superScatterCount;
  const freeSpinsAwarded =
    totalScatters >= 3 ? 10 + (totalScatters - 3) * 2 : 0;
  const startingFreeSpinMultiplier =
    superScatterCount >= 2 ? 16 : superScatterCount >= 1 ? 8 : 1;

  return {
    initialBoard,
    cascades,
    finalBoard: currentBoard,
    totalWin,
    maxMultiplierReached,
    scatterCount,
    superScatterCount,
    freeSpinsAwarded,
    startingFreeSpinMultiplier,
  };
}

export function getPaytableSummary(): Array<{
  kind: WesternSymbolKind;
  label: string;
  payouts: string;
}> {
  return [
    { kind: 'WILD', label: 'Sheriff Cowgirl (WILD)', payouts: 'Substitutes all symbols (Reels 2–5). Gold-framed wins transform into WILD!' },
    { kind: 'SCATTER', label: 'Gold Bars (SCATTER)', payouts: '3+ triggers 10 Free Spins (+2 per extra Scatter).' },
    { kind: 'SUPER_SCATTER', label: 'Sheriff Star Gold (SUPER SCATTER)', payouts: 'Starts Free Spins at x8 multiplier (x16 with 2+ Super Scatters)!' },
    ...REGULAR_SYMBOLS.map((k) => {
      const p = PAYTABLE[k];
      return {
        kind: k,
        label: k === 'BANDIT' ? 'Red-Bandana Bandit' : k === 'WHISKEY' ? 'Whiskey Decanter' : k === 'REVOLVER' ? 'Silver Revolver' : k === 'HAT' ? 'Frontier Hat' : `Card Rank ${k}`,
        payouts: `3× ${p[3]}x  ·  4× ${p[4]}x  ·  5× ${p[5]}x  ·  6× ${p[6]}x`,
      };
    }),
  ];
}
