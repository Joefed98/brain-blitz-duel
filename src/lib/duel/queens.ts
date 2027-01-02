/**
 * Crowns (id `queens`, shown as "Crowns", Joe 11 Dec 2026; Logic), the rules shared by the phone (live checks), the server (grading,
 * generation) and the reveal. Born on the puzzle scoring standard at its own stamp, `queensRev` 1.
 *
 * The board is a size × size grid cut into coloured regions. Place `perLine` queens (1, or 2 on Expert) in every row,
 * every column and every region, no two queens touching, not even at a corner. Every dealt board has exactly one
 * solution (queens.server.ts proves it) and a person can finish it by deduction alone, without guessing.
 *
 * Cells are numbered row by row, cell = r × size + c. The answer is one character per cell: "0" empty, "1" a queen,
 * "x" a cross (the player's note: it never counts). Pure; integers only.
 *
 * Player-facing text says "Crowns" (the game) and "crown(s)" (a placed piece); ids and code keep "queens".
 *
 * Not yet registered (no PuzzleType): the second half adds `QueensPuzzleData` to types.ts's union, the registry,
 * catalogue, names, levels and identity. Until then the type lives here.
 */
import { levelPaceLive } from "./levelPace";

/** The rules stamp: 1, the first rules, on the scoring standard. */
export const QUEENS_REV = 1;

export type QueensLevel = "easy" | "normal" | "hard" | "expert";
export const QUEENS_LEVELS: readonly QueensLevel[] = ["easy", "normal", "hard", "expert"];

export interface QueensLevelRule {
  size: number;
  /** Queens in every row, column and region. */
  perLine: 1 | 2;
  /** The round's clock. */
  timeLimitMs: number;
  /** Speed points in full when solved by this many seconds of play (the scoring standard's "full by"). */
  fullByS: number;
  /**
   * The person-like solver's band of one-step trials that ruled a square out (0 = deduction alone): a board outside it
   * is not dealt at this level. Inclusive.
   */
  eliminations: readonly [number, number];
}

/**
 * The four levels (a proposal for Joe's tuning: sizes from the brief, clocks and "full by" times on the Logic rows'
 * shares). Normal is the game rooms, rated play and the Daily would deal.
 */
export const QUEENS_LEVEL_RULES: Readonly<Record<QueensLevel, QueensLevelRule>> = {
  easy: { size: 5, perLine: 1, timeLimitMs: 60_000, fullByS: 20, eliminations: [0, 0] },
  normal: { size: 7, perLine: 1, timeLimitMs: 90_000, fullByS: 40, eliminations: [0, 2] },
  hard: { size: 9, perLine: 1, timeLimitMs: 120_000, fullByS: 60, eliminations: [1, 8] },
  // 120 s, not the review's 150 s: no game at any level runs over 120 s (difficulty-check; 17 Dec 2026, for Joe to confirm).
  expert: { size: 10, perLine: 2, timeLimitMs: 120_000, fullByS: 90, eliminations: [0, 90] },
};

/**
 * The levels rooms deal now (2 Jan 2027, with the level pace, `paceRev`): Hard's 9 × 9 took a good player over two minutes and
 * nobody, a master included, finished Expert's 10 × 10 inside its clock. Hard is 8 × 8;
 * Expert keeps two crowns in every line on an 8 × 8 (16 crowns, not 20). The clocks are levelPace.data.ts's. A stored round
 * carries its own size, and its bank for Expert is queensPaceBank.server.ts.
 */
export const QUEENS_PACE_RULES: Readonly<Record<QueensLevel, QueensLevelRule>> = {
  easy: QUEENS_LEVEL_RULES.easy,
  normal: QUEENS_LEVEL_RULES.normal,
  hard: { ...QUEENS_LEVEL_RULES.hard, size: 8, eliminations: [0, 5] },
  expert: { ...QUEENS_LEVEL_RULES.expert, size: 8, eliminations: [0, 8] },
};
/** The level rules a new deal reads: an older era pinned reads its own. */
export const queensRulesNow = (): Readonly<Record<QueensLevel, QueensLevelRule>> => (levelPaceLive() ? QUEENS_PACE_RULES : QUEENS_LEVEL_RULES);

export interface QueensPuzzleData {
  type: "queens";
  /** 1: the first rules, on the scoring standard. */
  queensRev: number;
  /** Absent = Normal. */
  level?: QueensLevel;
  /** The round's clock (the level's). */
  timeLimitMs: number;
  /** The level's "full speed by" time, stamped on the deal so a retune never changes a stored round. */
  levelFullByS: number;
  size: number;
  perLine: 1 | 2;
  /** One region id per cell, row by row, 0 … regions − 1 (regions = size). */
  regions: number[];
  /** The person-like solver's counts (public difficulty measure). */
  grade?: { eliminations: number; trials: number };
  /** The queens' cells, sorted: private until the reveal. */
  solution?: number[];
}

/** One Expert bank entry (queensExpertBank.server.ts): regions as one digit a cell, the queens' cells, its grade. */
export interface QueensBankEntry {
  regions: string;
  solution: readonly number[];
  eliminations: number;
  trials: number;
}

/** How many boards the Expert bank holds (scripts/queens-expert-bank.ts). */
export const QUEENS_EXPERT_BANK_SIZE = 60;

export const QUEENS_EMPTY = 0;
export const QUEENS_QUEEN = 1;
export const QUEENS_CROSS = 2;

export function queensLevelOf(puzzle: Pick<QueensPuzzleData, "level">): QueensLevel {
  return puzzle.level ?? "normal";
}

/** One state per cell (QUEENS_EMPTY / QUEEN / CROSS); anything unreadable is empty. */
export function decodeQueens(answer: string, size: number): number[] {
  const n = size * size;
  const raw = String(answer ?? "");
  const out = new Array<number>(n).fill(QUEENS_EMPTY);
  for (let i = 0; i < n && i < raw.length; i++) {
    const ch = raw[i];
    out[i] = ch === "1" ? QUEENS_QUEEN : ch === "x" ? QUEENS_CROSS : QUEENS_EMPTY;
  }
  return out;
}

export function encodeQueens(states: readonly number[]): string {
  return states.map((s) => (s === QUEENS_QUEEN ? "1" : s === QUEENS_CROSS ? "x" : "0")).join("");
}

/** The cells holding a queen, ascending. */
export function queensPlaced(answer: string, size: number): number[] {
  const out: number[] = [];
  decodeQueens(answer, size).forEach((s, cell) => {
    if (s === QUEENS_QUEEN) out.push(cell);
  });
  return out;
}

/** The (up to 8) cells touching a cell, corners included. */
export function queensNeighbours(size: number, cell: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < size && cc >= 0 && cc < size) out.push(rr * size + cc);
    }
  return out;
}

/** The orthogonal neighbours of a cell (for regions' outlines and connectivity). */
export function queensOrth(size: number, cell: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

/**
 * Every unit (row, column, region) as its cell list: rows 0 … size − 1, then columns, then regions. The units are
 * what each hold exactly `perLine` queens.
 */
export function queensUnits(size: number, regions: readonly number[]): number[][] {
  const units: number[][] = [];
  for (let r = 0; r < size; r++) units.push(Array.from({ length: size }, (_, c) => r * size + c));
  for (let c = 0; c < size; c++) units.push(Array.from({ length: size }, (_, r) => r * size + c));
  const regionCount = regionCountOf(regions);
  const byRegion: number[][] = Array.from({ length: regionCount }, () => []);
  regions.forEach((g, cell) => byRegion[g]?.push(cell));
  units.push(...byRegion);
  return units;
}

export function regionCountOf(regions: readonly number[]): number {
  let max = -1;
  for (const g of regions) if (g > max) max = g;
  return max + 1;
}

/**
 * The queens breaking a rule as the board stands: two touching, or one in a row, column or region holding more than
 * `perLine`. For the phone's live marks; says nothing about the solution.
 */
export function queensClashes(puzzle: Pick<QueensPuzzleData, "size" | "perLine" | "regions">, queens: readonly number[]): Set<number> {
  const { size, perLine, regions } = puzzle;
  const set = new Set(queens);
  const out = new Set<number>();
  for (const q of queens) for (const n of queensNeighbours(size, q)) if (set.has(n)) out.add(q);
  for (const unit of queensUnits(size, regions)) {
    const inUnit = unit.filter((c) => set.has(c));
    if (inUnit.length > perLine) inUnit.forEach((c) => out.add(c));
  }
  return out;
}

/** Solved by the rules alone (the board's solution is unique, so a legal full board is the solution). */
export function queensRulesMet(puzzle: Pick<QueensPuzzleData, "size" | "perLine" | "regions">, queens: readonly number[]): boolean {
  const { size, perLine, regions } = puzzle;
  if (queens.length !== size * perLine) return false;
  const set = new Set(queens);
  for (const q of queens) for (const n of queensNeighbours(size, q)) if (set.has(n)) return false;
  for (const unit of queensUnits(size, regions)) {
    let k = 0;
    for (const c of unit) if (set.has(c)) k++;
    if (k !== perLine) return false;
  }
  return true;
}

export function queensSolved(puzzle: Pick<QueensPuzzleData, "size" | "perLine" | "regions">, answer: string): boolean {
  return queensRulesMet(puzzle, queensPlaced(answer, puzzle.size));
}

/** Progress toward the solution: queens on it (right), queens off it (wrong), the solution's queens (total). */
export function queensProgress(puzzle: QueensPuzzleData, answer: string): { right: number; wrong: number; total: number } {
  const sol = new Set(puzzle.solution ?? []);
  let right = 0;
  let wrong = 0;
  for (const q of queensPlaced(answer, puzzle.size)) {
    if (sol.has(q)) right++;
    else wrong++;
  }
  return { right, wrong, total: sol.size };
}

/** The wrong items an answer holds (queens off the solution), as stable keys for the clean bonus. */
export function queensWrongKeys(puzzle: QueensPuzzleData, answer: string): string[] {
  const sol = new Set(puzzle.solution ?? []);
  return queensPlaced(answer, puzzle.size).filter((c) => !sol.has(c)).map(String);
}

/** Player-facing: "5/7 crowns right" and the cost line ("2 crowns off the solution"), or null without a solution. */
export function queensProgressText(puzzle: QueensPuzzleData, answer: string): { text: string; cost: string | null } | null {
  if (!puzzle.solution?.length) return null;
  const v = queensProgress(puzzle, answer);
  return {
    text: `${v.right}/${v.total} ${v.total === 1 ? "crown" : "crowns"} right`,
    cost: v.wrong > 0 ? `${v.wrong} ${v.wrong === 1 ? "crown" : "crowns"} off the solution` : null,
  };
}

/**
 * The fixed intro example (a 5 × 5 board, one queen each: Easy's deal from seed 5), drawn by the intro until a demo is
 * recorded. Its queens stand in columns 1, 4, 2, 0, 3 (rows 0–4); queens-check proves it unique and person-solvable.
 */
export const QUEENS_INTRO_EXAMPLE: QueensPuzzleData = {
  type: "queens",
  queensRev: QUEENS_REV,
  level: "easy",
  timeLimitMs: QUEENS_LEVEL_RULES.easy.timeLimitMs,
  levelFullByS: QUEENS_LEVEL_RULES.easy.fullByS,
  size: 5,
  perLine: 1,
  // prettier-ignore
  regions: [
    0, 0, 1, 1, 2,
    3, 1, 1, 1, 2,
    3, 3, 1, 1, 1,
    3, 3, 3, 1, 4,
    3, 3, 3, 4, 4,
  ],
  solution: [1, 9, 12, 15, 23],
};
