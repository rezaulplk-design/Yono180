import {
  GOLD_WILD_SYMBOL,
  SCATTER_SYMBOL,
  SUPER_ACE_DECK,
  SUPER_ACE_POINTS,
  WILD_SYMBOL,
} from '../data/natureRooms';
import {
  GamePatternRates,
  NatureRoom,
  SpinOutcome,
  SuperAceBreakStep,
} from '../types/arcade';
import { formatRupees, roundRupees } from './formatCurrency';

export const DEFAULT_PATTERN_RATES: GamePatternRates = {
  horizontal: 0.5,
  vertical: 0,
  diagonal: 0.5,
  cluster: 0,
  scatter: 1,
};

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function cloneGrid(grid: string[][]): string[][] {
  return grid.map((col) => [...col]);
}

export function createInitialGrid(room: NatureRoom): string[][] {
  if (room.id === 31) {
    const preview: string[][] = [
      ['A♠', 'K♥', '9♥', '6♠'],
      ['Q♦', GOLD_WILD_SYMBOL, '8♦', '5♥'],
      ['J♣', '10♠', WILD_SYMBOL, '4♦'],
      ['A♠', '7♣', 'K♥', 'Q♦'],
    ];
    return preview;
  }
  return Array.from({ length: 4 }, (_, col) =>
    Array.from({ length: 4 }, (__, row) => room.symbols[(col + row) % room.symbols.length])
  );
}

/* ============================================================================
 * SUPER ACE (ROOM #31) ENGINE
 * - 3 consecutive columns starting from Reel 1 (+ optional Reel 4) with Wild / Gold Wild
 * - Exact Card Points: A=10, K=8, Q=6, J=4, 10=2, 9=1, 8=0.010, 7=0.005, 6=0.004, 5=0.002, 4=0.001
 * - Regular Wild = 1x point; Gold Wild 1st Break = 2x point; Gold Wild 2nd Break = 4x point
 * - Scatter = +6 Free Spins ONLY (no cash bonus, no guaranteed win)
 * ========================================================================== */

const SUPER_ACE_RANKS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4'] as const;

function getCardRank(symbol: string): string | null {
  if (symbol === SCATTER_SYMBOL || symbol === WILD_SYMBOL || symbol === GOLD_WILD_SYMBOL) {
    return null;
  }
  if (symbol.startsWith('10')) return '10';
  return symbol.slice(0, 1);
}

function getCardByRank(rank: string): string {
  return SUPER_ACE_DECK.find((c) => getCardRank(c) === rank) ?? 'A♠';
}

function evaluateSuperAceGrid(
  grid: string[][],
  betAmount: number,
  goldBreakMultiplier: 2 | 4
): {
  winningCells: Set<string>;
  scatterCells: Set<string>;
  payout: number;
  hasGoldWildWin: boolean;
  appliedMultiplier: 1 | 2 | 4;
  matchedRanks: string[];
} {
  const winningCells = new Set<string>();
  const scatterCells = new Set<string>();
  let totalPayout = 0;
  let hasGoldWildWin = false;
  const matchedRanks: string[] = [];

  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      if (grid[c][r] === SCATTER_SYMBOL) {
        scatterCells.add(`${c}-${r}`);
      }
    }
  }

  for (const rank of SUPER_ACE_RANKS) {
    const colsMatches: Array<Array<{ col: number; row: number; sym: string }>> = [[], [], [], []];

    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        const sym = grid[c][r];
        const cellRank = getCardRank(sym);
        if (cellRank === rank || sym === WILD_SYMBOL || sym === GOLD_WILD_SYMBOL) {
          colsMatches[c].push({ col: c, row: r, sym });
        }
      }
    }

    // Reel 1 (col 0) MUST have the real card symbol (not just Wild) and match across >=3 reels (Cols 0, 1, 2)
    const col0HasRealCard = colsMatches[0].some((m) => getCardRank(m.sym) === rank);
    if (
      col0HasRealCard &&
      colsMatches[0].length > 0 &&
      colsMatches[1].length > 0 &&
      colsMatches[2].length > 0
    ) {

      const activeCols = colsMatches[3].length > 0 ? colsMatches : colsMatches.slice(0, 3);
      const rankUsesGoldWild = activeCols.some((colList) =>
        colList.some((m) => m.sym === GOLD_WILD_SYMBOL)
      );

      for (const colList of activeCols) {
        for (const m of colList) {
          winningCells.add(`${m.col}-${m.row}`);
        }
      }

      const ways =
        colsMatches[0].length *
        colsMatches[1].length *
        colsMatches[2].length *
        (colsMatches[3].length > 0 ? colsMatches[3].length : 1);

      const point = SUPER_ACE_POINTS[rank] ?? 0;
      const mult: 1 | 2 | 4 = rankUsesGoldWild ? goldBreakMultiplier : 1;
      if (rankUsesGoldWild) hasGoldWildWin = true;

      totalPayout += betAmount * point * ways * mult;
      matchedRanks.push(rank);
    }
  }

  const roundedPayout = roundRupees(totalPayout);
  const appliedMultiplier: 1 | 2 | 4 = hasGoldWildWin ? goldBreakMultiplier : 1;

  return {
    winningCells,
    scatterCells,
    payout: roundedPayout,
    hasGoldWildWin,
    appliedMultiplier,
    matchedRanks,
  };
}

function stripSuperAceWins(grid: string[][]): void {
  for (let pass = 0; pass < 6; pass++) {
    const check = evaluateSuperAceGrid(grid, 1, 2);
    if (check.winningCells.size === 0) return;

    // Replace matching symbols in Column 1 (Reel 2) or Column 2 (Reel 3) with a non-winning rank
    const col0Ranks = new Set(
      grid[0].map((s) => getCardRank(s)).filter((r): r is string => r !== null)
    );
    const safePool = SUPER_ACE_DECK.filter((c) => {
      const r = getCardRank(c);
      return r !== null && !col0Ranks.has(r);
    });
    const fallbackCard = safePool.length > 0 ? pickRandom(safePool) : '4♦';

    for (let r = 0; r < 4; r++) {
      if (check.winningCells.has(`1-${r}`)) {
        grid[1][r] = safePool.length > 0 ? pickRandom(safePool) : fallbackCard;
      }
      if (check.winningCells.has(`2-${r}`)) {
        grid[2][r] = safePool.length > 0 ? pickRandom(safePool) : fallbackCard;
      }
    }
  }
}

function seedSuperAceWin(
  grid: string[][],
  useGoldWild: boolean,
  useRegularWild: boolean,
  fourColumns: boolean
): void {
  // Choose any rank from A down to 4
  const chosenRank = pickRandom(SUPER_ACE_RANKS);
  const baseCard = getCardByRank(chosenRank);

  // Pick one random row in each of cols 0, 1, 2 (and col 3 if 4 columns)
  const r0 = Math.floor(Math.random() * 4);
  const r1 = Math.floor(Math.random() * 4);
  const r2 = Math.floor(Math.random() * 4);
  const r3 = Math.floor(Math.random() * 4);

  grid[0][r0] = baseCard;

  if (useGoldWild) {
    // Place Gold Wild on Reel 2 or Reel 3
    if (Math.random() < 0.5) {
      grid[1][r1] = GOLD_WILD_SYMBOL;
      grid[2][r2] = baseCard;
    } else {
      grid[1][r1] = baseCard;
      grid[2][r2] = GOLD_WILD_SYMBOL;
    }
  } else if (useRegularWild) {
    if (Math.random() < 0.5) {
      grid[1][r1] = WILD_SYMBOL;
      grid[2][r2] = baseCard;
    } else {
      grid[1][r1] = baseCard;
      grid[2][r2] = WILD_SYMBOL;
    }
  } else {
    grid[1][r1] = baseCard;
    grid[2][r2] = baseCard;
  }

  if (fourColumns) {
    grid[3][r3] = baseCard;
  }
}

function placeScattersSafely(
  grid: string[][],
  landThirdScatter: boolean,
  protectedCells: Set<string>
): void {
  // Natural 0, 1, or 2 scatters across Reels 1-3 unless 3rd scatter is triggered
  let teaseCount = 0;
  if (landThirdScatter) {
    teaseCount = 2;
  } else {
    const roll = Math.random();
    if (roll < 0.2) teaseCount = 2;
    else if (roll < 0.55) teaseCount = 1;
    else teaseCount = 0;
  }

  if (teaseCount === 0) return;

  let chosenCols: number[];
  if (landThirdScatter) {
    // 1st Column (col 0) MUST always line up for Scatter win, paired with col 1 or col 2 + col 3
    const partnerCol = Math.random() < 0.5 ? 1 : 2;
    chosenCols = [0, partnerCol];
  } else {
    const availableCols = [0, 1, 2].filter((c) =>
      [0, 1, 2, 3].some((r) => !protectedCells.has(`${c}-${r}`))
    );
    chosenCols = (availableCols.length >= teaseCount ? availableCols : [0, 1, 2])
      .sort(() => Math.random() - 0.5)
      .slice(0, teaseCount);
  }

  for (const c of chosenCols) {
    const freeRows = [0, 1, 2, 3].filter((r) => !protectedCells.has(`${c}-${r}`));
    const r = freeRows.length > 0 ? pickRandom(freeRows) : Math.floor(Math.random() * 4);
    grid[c][r] = SCATTER_SYMBOL;
  }

  if (landThirdScatter) {
    const freeRows3 = [0, 1, 2, 3].filter((r) => !protectedCells.has(`3-${r}`));
    const r3 = freeRows3.length > 0 ? pickRandom(freeRows3) : Math.floor(Math.random() * 4);
    grid[3][r3] = SCATTER_SYMBOL;
  }
}

function generateSuperAceOutcome(
  patternRates: GamePatternRates,
  betAmount: number
): SpinOutcome {
  const safeBet = Math.max(1, Math.min(2500, Math.floor(betAmount)));
  const combinedWinChance = clampPercent(
    patternRates.horizontal + patternRates.diagonal
  );
  const scatterRate = clampPercent(patternRates.scatter);

  const shouldWin = combinedWinChance > 0 && Math.random() * 100 < combinedWinChance;
  const landThirdScatter = scatterRate > 0 && Math.random() * 100 < scatterRate;

  const grid: string[][] = Array.from({ length: 4 }, (_, col) =>
    Array.from({ length: 4 }, () => {
      // Reel 1 (col 0) always lands real cards; Wilds appear on Reels 2, 3, 4
      if (col > 0) {
        const r = Math.random();
        if (r < 0.05) return GOLD_WILD_SYMBOL;
        if (r < 0.1) return WILD_SYMBOL;
      }
      return pickRandom(SUPER_ACE_DECK);
    })
  );

  // Strip accidental wins before intentional seeding
  stripSuperAceWins(grid);

  if (shouldWin) {
    const wildRoll = Math.random();
    const useGoldWild = wildRoll < 0.48;
    const useRegularWild = !useGoldWild && wildRoll < 0.8;
    const fourColumns = Math.random() < 0.25;
    seedSuperAceWin(grid, useGoldWild, useRegularWild, fourColumns);
  }

  // Protect any winning cells before placing Scatters
  const preCheck = evaluateSuperAceGrid(grid, safeBet, 2);
  placeScattersSafely(grid, landThirdScatter, preCheck.winningCells);

  // Step 1 Evaluation (Gold Wild = 2x, Regular Wild / Standard = 1x)
  const step1Eval = evaluateSuperAceGrid(grid, safeBet, 2);
  const scatterCount = step1Eval.scatterCells.size;
  const hasCol0Scatter = [0, 1, 2, 3].some((r) => step1Eval.scatterCells.has(`0-${r}`));
  const freeSpinsAwarded = scatterCount >= 3 && hasCol0Scatter ? 6 : 0;

  if (step1Eval.winningCells.size === 0) {
    return {
      grid,
      winningCells: new Set<string>(),
      scatterCells: step1Eval.scatterCells,
      scatterCount,
      freeSpinsAwarded,
      payout: 0,
      winLabel: freeSpinsAwarded > 0 ? 'Bonus ₹0 · +6 Free Spins' : 'No Match',
    };
  }

  const step1: SuperAceBreakStep = {
    stepIndex: 1,
    grid: cloneGrid(grid),
    winningCells: step1Eval.winningCells,
    scatterCells: step1Eval.scatterCells,
    payout: step1Eval.payout,
    multiplier: step1Eval.appliedMultiplier,
    hasGoldWild: step1Eval.hasGoldWildWin,
    label: step1Eval.hasGoldWildWin
      ? `Break 1 · Gold Wild 2× (${step1Eval.matchedRanks.join(', ')})`
      : `3-Col Win · 1× (${step1Eval.matchedRanks.join(', ')})`,
  };

  const breakSteps: SuperAceBreakStep[] = [step1];
  let totalPayout = step1.payout;

  // If Break 1 won with a Gold Wild, simulate cards breaking & dropping for a possible 2nd Break (4x)!
  if (step1Eval.hasGoldWildWin && Math.random() < 0.48) {
    const nextGrid = cloneGrid(grid);
    // Replace broken winning cells with fresh cards
    for (const cellKey of step1Eval.winningCells) {
      const [cStr, rStr] = cellKey.split('-');
      const c = Number(cStr);
      const r = Number(rStr);
      nextGrid[c][r] = pickRandom(SUPER_ACE_DECK);
    }
    stripSuperAceWins(nextGrid);
    // Seed 2nd Gold Wild Break win
    seedSuperAceWin(nextGrid, true, false, Math.random() < 0.25);

    const step2Eval = evaluateSuperAceGrid(nextGrid, safeBet, 4);
    if (step2Eval.winningCells.size > 0 && step2Eval.payout > 0) {
      const step2: SuperAceBreakStep = {
        stepIndex: 2,
        grid: cloneGrid(nextGrid),
        winningCells: step2Eval.winningCells,
        scatterCells: step2Eval.scatterCells,
        payout: step2Eval.payout,
        multiplier: 4,
        hasGoldWild: true,
        label: `Break 2 · Gold Wild 4× (${step2Eval.matchedRanks.join(', ')})`,
      };
      breakSteps.push(step2);
      totalPayout = roundRupees(totalPayout + step2.payout);
    }
  }

  const finalStep = breakSteps[breakSteps.length - 1];
  const winLabel =
    breakSteps.length > 1
      ? `2× & 4× Gold Breaks (${formatRupees(totalPayout)})`
      : step1.hasGoldWild
      ? `Gold Wild Break · 2×`
      : `3-Col Match · ${step1Eval.matchedRanks.join(', ')}`;

  return {
    grid: finalStep.grid,
    winningCells: finalStep.winningCells,
    scatterCells: finalStep.scatterCells,
    scatterCount,
    freeSpinsAwarded,
    payout: totalPayout,
    winLabel,
    breakSteps,
  };
}

/* ============================================================================
 * STANDARD 4x4 ROOMS (#01 - #30) ENGINE
 * ========================================================================== */

function clearAccidentalMatches(grid: string[][], syms: readonly string[]): void {
  const crossLines3: Array<Array<[number, number]>> = [
    [[0, 0], [1, 1], [2, 2]],
    [[0, 3], [1, 2], [2, 1]],
    [[0, 1], [1, 2], [2, 3]],
    [[0, 2], [1, 1], [2, 0]],
  ];

  for (let pass = 0; pass < 3; pass++) {
    // Prevent accidental 3+ reel straight lines starting in Reel 1 (col 0)
    for (let r = 0; r < 4; r++) {
      if (grid[0][r] === grid[1][r] && grid[1][r] === grid[2][r]) {
        const forbidden = new Set([grid[0][r], grid[3][r]]);
        grid[1][r] = syms.find((s) => !forbidden.has(s)) ?? syms[0];
      }
    }

    // Prevent accidental 3+ reel cross lines starting in Reel 1 (col 0)
    for (const line of crossLines3) {
      const s0 = grid[line[0][0]][line[0][1]];
      const s1 = grid[line[1][0]][line[1][1]];
      const s2 = grid[line[2][0]][line[2][1]];
      if (s0 === s1 && s1 === s2) {
        const [c, r] = line[1];
        grid[c][r] = syms.find((s) => s !== s0) ?? syms[0];
      }
    }
  }
}

function canPlacePattern(
  coords: Array<[number, number]>,
  protectedCells: Set<string>,
  grid: string[][],
  sym: string
): boolean {
  return coords.every(([c, r]) => {
    const key = `${c}-${r}`;
    return !protectedCells.has(key) || grid[c][r] === sym;
  });
}

function applyPattern(
  coords: Array<[number, number]>,
  protectedCells: Set<string>,
  grid: string[][],
  sym: string
): void {
  for (const [c, r] of coords) {
    grid[c][r] = sym;
    protectedCells.add(`${c}-${r}`);
  }
}

export function generateSpinOutcome(
  room: NatureRoom,
  patternRates: GamePatternRates,
  vipLevel: number,
  _spinNumber: number,
  betAmount: number
): SpinOutcome {
  if (room.id === 31) {
    return generateSuperAceOutcome(patternRates, betAmount);
  }

  const syms = room.symbols;
  const grid: string[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => pickRandom(syms))
  );

  clearAccidentalMatches(grid, syms);

  const horizRate = clampPercent(patternRates.horizontal);
  const diagRate = clampPercent(patternRates.diagonal);
  const scatterRate = clampPercent(patternRates.scatter);

  // Only 3+ reel Straight Lines & Cross Lines starting from Reel 1 can win;
  // Single-reel matches & Reel 2/3/4 starts are always losses.
  const winHoriz = horizRate > 0 && Math.random() * 100 < horizRate;
  const winDiag = diagRate > 0 && Math.random() * 100 < diagRate;
  const landThirdScatter = scatterRate > 0 && Math.random() * 100 < scatterRate;

  const protectedCells = new Set<string>();

  if (winHoriz) {
    const winSymbol = pickRandom(syms);
    const rows = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const length = Math.random() < 0.35 ? 4 : 3;
    for (const r of rows) {
      const coords: Array<[number, number]> = Array.from({ length }, (_, i) => [i, r]);
      if (canPlacePattern(coords, protectedCells, grid, winSymbol)) {
        applyPattern(coords, protectedCells, grid, winSymbol);
        break;
      }
    }
  }

  if (winDiag) {
    const winSymbol = pickRandom(syms);
    const rawCrossOptions: Array<Array<[number, number]>> = [
      [[0, 0], [1, 1], [2, 2], [3, 3]],
      [[0, 3], [1, 2], [2, 1], [3, 0]],
      [[0, 0], [1, 1], [2, 2]],
      [[0, 3], [1, 2], [2, 1]],
      [[0, 1], [1, 2], [2, 3]],
      [[0, 2], [1, 1], [2, 0]],
    ];
    const crossOptions = rawCrossOptions.sort(() => Math.random() - 0.5);

    for (const crossLine of crossOptions) {
      if (canPlacePattern(crossLine, protectedCells, grid, winSymbol)) {
        applyPattern(crossLine, protectedCells, grid, winSymbol);
        break;
      }
    }
  }

  placeScattersSafely(grid, landThirdScatter, protectedCells);

  const winningCells = new Set<string>();
  const scatterCells = new Set<string>();
  let totalScoreUnits = 0;
  let winLines = 0;
  const hitTypes = new Set<string>();

  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      if (grid[c][r] === SCATTER_SYMBOL) {
        scatterCells.add(`${c}-${r}`);
      }
    }
  }

  // 1. Straight Line wins: Reel 1 (col 0) symbol matching across >=3 reels (Reels 1-2-3 or 1-2-3-4)
  for (let r = 0; r < 4; r++) {
    const rowSyms = [grid[0][r], grid[1][r], grid[2][r], grid[3][r]];
    if (
      rowSyms[0] !== SCATTER_SYMBOL &&
      rowSyms[0] === rowSyms[1] &&
      rowSyms[1] === rowSyms[2] &&
      rowSyms[2] === rowSyms[3]
    ) {
      [0, 1, 2, 3].forEach((c) => winningCells.add(`${c}-${r}`));
      totalScoreUnits += 2.6;
      winLines++;
      hitTypes.add('4-Reel Line');
    } else if (
      rowSyms[0] !== SCATTER_SYMBOL &&
      rowSyms[0] === rowSyms[1] &&
      rowSyms[1] === rowSyms[2]
    ) {
      [0, 1, 2].forEach((c) => winningCells.add(`${c}-${r}`));
      totalScoreUnits += 1.35;
      winLines++;
      hitTypes.add('3-Reel Line');
    }
  }

  // 2. Cross Line wins: Reel 1 (col 0) symbol matching diagonally across >=3 reels
  const mainDiags: Array<Array<[number, number]>> = [
    [[0, 0], [1, 1], [2, 2], [3, 3]],
    [[0, 3], [1, 2], [2, 1], [3, 0]],
  ];
  for (const diag of mainDiags) {
    const vals = diag.map(([c, r]) => grid[c][r]);
    if (
      vals[0] !== SCATTER_SYMBOL &&
      vals[0] === vals[1] &&
      vals[1] === vals[2] &&
      vals[2] === vals[3]
    ) {
      diag.forEach(([c, r]) => winningCells.add(`${c}-${r}`));
      totalScoreUnits += 2.8;
      winLines++;
      hitTypes.add('4-Reel Cross Line');
    } else if (vals[0] !== SCATTER_SYMBOL && vals[0] === vals[1] && vals[1] === vals[2]) {
      diag.slice(0, 3).forEach(([c, r]) => winningCells.add(`${c}-${r}`));
      totalScoreUnits += 1.4;
      winLines++;
      hitTypes.add('Cross Line');
    }
  }

  const shiftedCross3: Array<Array<[number, number]>> = [
    [[0, 1], [1, 2], [2, 3]],
    [[0, 2], [1, 1], [2, 0]],
  ];
  for (const cross of shiftedCross3) {
    const vals = cross.map(([c, r]) => grid[c][r]);
    if (vals[0] !== SCATTER_SYMBOL && vals[0] === vals[1] && vals[1] === vals[2]) {
      cross.forEach(([c, r]) => winningCells.add(`${c}-${r}`));
      totalScoreUnits += 1.4;
      winLines++;
      hitTypes.add('Cross Line');
    }
  }

  // 3. Bonus / Scatter value = ₹0 (awards +6 Free Spins ONLY when Reel 1 participates)
  const scatterCount = scatterCells.size;
  const hasCol0Scatter = [0, 1, 2, 3].some((r) => scatterCells.has(`0-${r}`));
  const freeSpinsAwarded = scatterCount >= 3 && hasCol0Scatter ? 6 : 0;

  const safeBet = Math.max(1, Math.min(2500, Math.floor(betAmount)));
  const vipMultiplier = 1 + (Math.max(1, vipLevel) - 1) * 0.08;
  const rawPayout = Math.round(safeBet * totalScoreUnits * vipMultiplier);
  const maxAllowed = safeBet * room.maxMultiplier;
  const payout = totalScoreUnits > 0 ? Math.min(maxAllowed, Math.max(safeBet, rawPayout)) : 0;

  let winLabel = 'No Match';
  if (freeSpinsAwarded > 0 && winLines > 0) {
    winLabel = `+6 Free Spins & ${Array.from(hitTypes).join(' + ')}`;
  } else if (freeSpinsAwarded > 0) {
    winLabel = 'Bonus ₹0 · +6 Free Spins';
  } else if (payout >= safeBet * 4) {
    winLabel = 'Grand Match';
  } else if (hitTypes.size === 1) {
    winLabel = Array.from(hitTypes)[0];
  } else if (winLines > 0) {
    winLabel = `${winLines} Winning Lines`;
  }

  return {
    grid,
    winningCells,
    scatterCells,
    scatterCount,
    freeSpinsAwarded,
    payout,
    winLabel,
  };
}
