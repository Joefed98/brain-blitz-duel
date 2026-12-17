/**
 * Box Six as Killer Sudoku (`sudokuRev 2`, the Logic redesign, Joe 14 Dec 2026; docs/mockups/logic-galleries round 2):
 * the same 6 × 6 grid with 2 × 3 boxes, 1–6 once in every row, column and box, plus CAGES: groups of joined squares
 * covering the grid, each with its sum; the digits in a cage add up to its sum and never repeat. Givens by level: 8,
 * 3, 1 and 0 (Easy, Normal, Hard, Expert). Every deal has exactly one solution (`countKillerSolutions`) and is finished
 * by a person-style solver (`killerPersonSolve`) inside its level's band (killerSudoku.server.ts, the proved bank).
 *
 * Grading is unchanged: the server compares the grid with the stored solution (logic.server.ts gradeSudokuGrid), which is
 * the one grid the givens and cages allow. Older stamps (no `cages`) deal, play and grade exactly as before.
 *
 * Shared by phone and server, pure (the phone draws cages and their running sums from it).
 */
import { dealPinned, setDealPin } from "./dealEra";
import { sudokuClashes } from "./logic";
import { SUDOKU_BOX_COLS, SUDOKU_BOX_ROWS, SUDOKU_CELLS, SUDOKU_COLS, type SudokuPuzzleData } from "./types";

/** Box Six as Killer Sudoku (14 Dec 2026). */
export const SUDOKU_REV_KILLER = 2;

export interface KillerCage {
  /** The cage's squares, ascending (its first is where the sum's tab sits). */
  cells: number[];
  /** What its digits add up to. */
  sum: number;
}

export type KillerPuzzle = SudokuPuzzleData & { cages: KillerCage[] };

/** Checks written for sudokuRev 1 deal it (the stamp before the Logic redesign, 14 Dec 2026). */
export function pinPreKiller(on: boolean): boolean {
  return setDealPin("preKiller", on);
}

export function preKillerPinned(): boolean {
  return dealPinned("preKiller");
}

/** True when new Box Six rounds are dealt as Killer Sudoku (nothing pinned). */
export function killerDealt(): boolean {
  return !dealPinned("preKiller");
}

/** True for a Box Six puzzle on the Killer stamp (with its cages). */
export function isKillerSudoku(puzzle: unknown): puzzle is KillerPuzzle {
  const p = puzzle as { type?: string; sudokuRev?: number; cages?: unknown } | null;
  return p?.type === "sudoku" && (p.sudokuRev ?? 0) >= SUDOKU_REV_KILLER && Array.isArray(p.cages);
}

const N = SUDOKU_COLS;
const ALL = (1 << N) - 1;

/** The 18 units: six rows, six columns, six 2 × 3 boxes. */
export const KILLER_UNITS: readonly (readonly number[])[] = (() => {
  const units: number[][] = [];
  for (let r = 0; r < N; r++) units.push(Array.from({ length: N }, (_, c) => r * N + c));
  for (let c = 0; c < N; c++) units.push(Array.from({ length: N }, (_, r) => r * N + c));
  for (let br = 0; br < N / SUDOKU_BOX_ROWS; br++)
    for (let bc = 0; bc < N / SUDOKU_BOX_COLS; bc++) {
      const box: number[] = [];
      for (let r = 0; r < SUDOKU_BOX_ROWS; r++)
        for (let c = 0; c < SUDOKU_BOX_COLS; c++) box.push((br * SUDOKU_BOX_ROWS + r) * N + bc * SUDOKU_BOX_COLS + c);
      units.push(box);
    }
  return units;
})();

const PEERS: readonly (readonly number[])[] = Array.from({ length: SUDOKU_CELLS }, (_, cell) => {
  const set = new Set<number>();
  for (const unit of KILLER_UNITS) if (unit.includes(cell)) for (const c of unit) if (c !== cell) set.add(c);
  return [...set];
});

const bitCount = (m: number) => {
  let n = 0;
  for (let x = m; x; x &= x - 1) n++;
  return n;
};
const onlyDigit = (m: number) => 32 - Math.clz32(m);
const bit = (d: number) => 1 << (d - 1);

/* ------------------------------------------------------------------ cages on a grid (display and rules) */

/** For every square, the index of its cage (-1 where none). */
export function killerCageOf(cages: readonly KillerCage[]): number[] {
  const own = new Array<number>(SUDOKU_CELLS).fill(-1);
  cages.forEach((cage, k) => {
    for (const c of cage.cells) own[c] = k;
  });
  return own;
}

export interface KillerCageState {
  /** The digits placed in it so far, added up. */
  total: number;
  /** Squares holding a digit. */
  filled: number;
  /** Every square holds a digit. */
  full: boolean;
  /** A digit repeats inside it. */
  repeat: boolean;
  /** Its digits already add up to more than its sum, or it is full and adds up to something else. */
  broken: boolean;
  /** Full, no repeat and adding up to its sum. */
  right: boolean;
}

/** Each cage's state on a grid (0 = empty square). */
export function killerCageStates(grid: readonly number[], cages: readonly KillerCage[]): KillerCageState[] {
  return cages.map((cage) => {
    let total = 0;
    let filled = 0;
    let seen = 0;
    let repeat = false;
    for (const c of cage.cells) {
      const v = grid[c] ?? 0;
      if (!v) continue;
      filled += 1;
      total += v;
      if (seen & bit(v)) repeat = true;
      seen |= bit(v);
    }
    const full = filled === cage.cells.length;
    const broken = repeat || total > cage.sum || (full && total !== cage.sum);
    return { total, filled, full, repeat, broken, right: full && !broken };
  });
}

/** Squares whose digit repeats in a row, column, box or cage (live clashes, display only). */
export function killerClashes(grid: readonly number[], cages: readonly KillerCage[]): Set<number> {
  const out = sudokuClashes(grid);
  for (const cage of cages) {
    for (let i = 0; i < cage.cells.length; i++) {
      const a = cage.cells[i]!;
      const v = grid[a] ?? 0;
      if (!v) continue;
      for (let j = i + 1; j < cage.cells.length; j++) {
        const b = cage.cells[j]!;
        if (grid[b] === v) {
          out.add(a);
          out.add(b);
        }
      }
    }
  }
  return out;
}

/** A finished grid that keeps the givens, every row, column and box rule and every cage's sum and no-repeat rule. */
export function killerSolved(grid: readonly number[], givens: readonly number[], cages: readonly KillerCage[]): boolean {
  if (grid.length !== SUDOKU_CELLS || !grid.every((v) => v >= 1 && v <= N)) return false;
  if (!givens.every((g, c) => !g || grid[c] === g)) return false;
  if (sudokuClashes(grid).size) return false;
  return killerCageStates(grid, cages).every((s) => s.right);
}

/** How many of each digit 1–6 are still to place (6 less those on the grid), the pad's counts. */
export function killerDigitsLeft(grid: readonly number[]): number[] {
  const left = [0, N, N, N, N, N, N];
  for (const v of grid) if (v >= 1 && v <= N) left[v] = Math.max(0, left[v]! - 1);
  return left;
}

/** True when the cages cover every square once, each joined side to side, with a sum its size can make. */
export function killerCagesValid(cages: readonly KillerCage[]): boolean {
  const own = new Array<number>(SUDOKU_CELLS).fill(-1);
  for (let k = 0; k < cages.length; k++) {
    const cage = cages[k]!;
    if (!cage.cells.length || cage.cells.length > N) return false;
    for (const c of cage.cells) {
      if (!Number.isInteger(c) || c < 0 || c >= SUDOKU_CELLS || own[c] !== -1) return false;
      own[c] = k;
    }
    if (!cageCombos(cage.cells.length, cage.sum).length) return false;
    // Joined: a walk from the first square reaches every square of the cage.
    const seen = new Set([cage.cells[0]!]);
    const stack = [cage.cells[0]!];
    while (stack.length) {
      const c = stack.pop()!;
      const r = Math.floor(c / N);
      const col = c % N;
      for (const n of [r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, col > 0 ? c - 1 : -1, col < N - 1 ? c + 1 : -1]) {
        if (n >= 0 && own[n] === k && !seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
      }
    }
    if (seen.size !== cage.cells.length) return false;
  }
  return own.every((k) => k >= 0);
}

/* ------------------------------------------------------------------ combinations */

const COMBOS: number[][][] = (() => {
  const out: number[][][] = Array.from({ length: N + 1 }, () => Array.from({ length: 22 }, () => [] as number[]));
  for (let m = 1; m <= ALL; m++) {
    let sum = 0;
    for (let d = 1; d <= N; d++) if (m & bit(d)) sum += d;
    out[bitCount(m)]![sum]!.push(m);
  }
  return out;
})();

/** The digit sets (masks, bit d−1 for d) of `size` distinct digits 1–6 that add up to `sum`. */
export function cageCombos(size: number, sum: number): readonly number[] {
  return size >= 0 && size <= N && sum >= 0 && sum < 22 ? COMBOS[size]![sum]! : [];
}

/* ------------------------------------------------------------------ the exact solver (uniqueness) */

/** Every solution's count up to `limit` (2 is all uniqueness needs). */
export function countKillerSolutions(givens: readonly number[], cages: readonly KillerCage[], limit = 2): number {
  return searchKiller(givens, cages, limit).count;
}

/** The first solution, or null when there is none. */
export function solveKiller(givens: readonly number[], cages: readonly KillerCage[]): number[] | null {
  return searchKiller(givens, cages, 1).first;
}

function searchKiller(givens: readonly number[], cages: readonly KillerCage[], limit: number): { count: number; first: number[] | null } {
  const grid = Array.from({ length: SUDOKU_CELLS }, (_, c) => givens[c] ?? 0);
  const own = killerCageOf(cages);
  let count = 0;
  let first: number[] | null = null;
  // Givens must agree with the rules to start with.
  if (sudokuClashes(grid).size || killerCageStates(grid, cages).some((s) => s.broken)) return { count: 0, first: null };
  const allowed = (cell: number): number => {
    let used = 0;
    for (const p of PEERS[cell]!) if (grid[p]) used |= bit(grid[p]!);
    const k = own[cell]!;
    if (k < 0) return ALL & ~used;
    const cage = cages[k]!;
    let inCage = 0;
    let total = 0;
    let empty = 0;
    for (const c of cage.cells) {
      const v = grid[c]!;
      if (v) {
        inCage |= bit(v);
        total += v;
      } else empty += 1;
    }
    let mask = ALL & ~used & ~inCage;
    // The cage's still-needed sum must be made by its empty squares with digits not in it yet.
    const left = cage.sum - total;
    let ok = 0;
    for (const combo of cageCombos(empty, left)) if (!(combo & inCage)) ok |= combo;
    return mask & ok;
  };
  const search = (): void => {
    if (count >= limit) return;
    let best = -1;
    let bestMask = 0;
    let bestN = 99;
    for (let c = 0; c < SUDOKU_CELLS; c++) {
      if (grid[c]) continue;
      const m = allowed(c);
      const n = bitCount(m);
      if (n === 0) return;
      if (n < bestN) {
        best = c;
        bestMask = m;
        bestN = n;
        if (n === 1) break;
      }
    }
    if (best < 0) {
      count += 1;
      if (!first) first = [...grid];
      return;
    }
    for (let d = 1; d <= N; d++) {
      if (!(bestMask & bit(d))) continue;
      grid[best] = d;
      search();
      grid[best] = 0;
      if (count >= limit) return;
    }
  };
  search();
  return { count, first };
}

/* ------------------------------------------------------------------ the person-style solver (difficulty) */

export type KillerStepKind =
  | "naked"
  | "hidden"
  | "cage"
  | "bigCage"
  | "innie"
  | "pointing"
  | "pair"
  | "trial";

/** The steps a person takes, cheapest first: "basic" ones need only a glance; the rest are what makes a level hard. */
export const KILLER_BASIC_STEPS: readonly KillerStepKind[] = ["naked", "hidden", "cage"];

export interface KillerPersonResult {
  /** True when the steps filled every square (never by a guess). */
  solved: boolean;
  /** The grid reached. */
  grid: number[];
  /** Digits placed (singles). */
  placed: number;
  /** Basic eliminations: small cages' combinations (cages of 3 squares or fewer). */
  cage: number;
  /** Advanced steps: big cages' combinations, the 21 rule (innies and outies), pointing and box-line, pairs. */
  advanced: number;
  /** One-step trials: a candidate tried and refuted by basic steps alone. */
  trials: number;
  steps: KillerStepKind[];
}

interface PState {
  grid: number[];
  cand: number[];
}

/** Regions whose digits add up to a known total: every unit (21) and runs of 2 or 3 rows or columns (42, 63). */
const SUM_REGIONS: readonly { cells: readonly number[]; total: number }[] = (() => {
  const out: { cells: number[]; total: number }[] = KILLER_UNITS.map((u) => ({ cells: [...u], total: 21 }));
  for (const k of [2, 3])
    for (let s = 0; s + k <= N; s++) {
      const rows: number[] = [];
      const cols: number[] = [];
      for (let i = s; i < s + k; i++)
        for (let j = 0; j < N; j++) {
          rows.push(i * N + j);
          cols.push(j * N + i);
        }
      out.push({ cells: rows, total: 21 * k }, { cells: cols, total: 21 * k });
    }
  return out;
})();

/**
 * Solves a Killer board one deducible step at a time, the way a person does, never guessing; says what it needed. Basic
 * steps (singles, small cages' combinations) are tried first, then one advanced step, then back to basics; when nothing
 * else moves, a one-step trial (a candidate that basic steps alone refute) counts as the hardest step.
 */
export function killerPersonSolve(givens: readonly number[], cages: readonly KillerCage[], options: { trials?: boolean } = {}): KillerPersonResult {
  const own = killerCageOf(cages);
  const st: PState = { grid: Array.from({ length: SUDOKU_CELLS }, (_, c) => givens[c] ?? 0), cand: new Array<number>(SUDOKU_CELLS).fill(ALL) };
  for (let c = 0; c < SUDOKU_CELLS; c++) if (st.grid[c]) placeIn(st, c, st.grid[c]!, own, cages);
  const out: KillerPersonResult = { solved: false, grid: st.grid, placed: 0, cage: 0, advanced: 0, trials: 0, steps: [] };
  for (let guard = 0; guard < 2000; guard++) {
    if (st.grid.every(Boolean)) break;
    if (contradiction(st, own, cages)) break;
    const basic = basicStep(st, own, cages);
    if (basic) {
      out.steps.push(basic);
      if (basic === "cage") out.cage += 1;
      else out.placed += 1;
      continue;
    }
    const adv = advancedStep(st, own, cages);
    if (adv) {
      out.steps.push(adv);
      out.advanced += 1;
      continue;
    }
    if (options.trials === false) break;
    if (trialStep(st, own, cages)) {
      out.steps.push("trial");
      out.trials += 1;
      continue;
    }
    break;
  }
  out.grid = st.grid;
  out.solved = st.grid.every(Boolean) && !contradiction(st, own, cages);
  return out;
}

function placeIn(st: PState, cell: number, d: number, own: readonly number[], cages: readonly KillerCage[]): void {
  st.grid[cell] = d;
  st.cand[cell] = 0;
  for (const p of PEERS[cell]!) st.cand[p] = st.cand[p]! & ~bit(d);
  const k = own[cell]!;
  if (k >= 0) for (const c of cages[k]!.cells) if (c !== cell) st.cand[c] = st.cand[c]! & ~bit(d);
}

/** A square with nothing left, a unit missing a digit's place, or a cage with no way to make its sum. */
function contradiction(st: PState, own: readonly number[], cages: readonly KillerCage[]): boolean {
  for (let c = 0; c < SUDOKU_CELLS; c++) if (!st.grid[c] && !st.cand[c]) return true;
  for (const unit of KILLER_UNITS) {
    let have = 0;
    for (const c of unit) have |= st.grid[c] ? bit(st.grid[c]!) : st.cand[c]!;
    if (have !== ALL) return true;
    let placed = 0;
    for (const c of unit) if (st.grid[c]) {
      if (placed & bit(st.grid[c]!)) return true;
      placed |= bit(st.grid[c]!);
    }
  }
  for (const cage of cages) if (!cageOptions(st, cage).any) return true;
  void own;
  return false;
}

/** The digits each square of a cage can still take in some way of making its sum, and the digits every way uses. */
function cageOptions(st: PState, cage: KillerCage): { any: boolean; per: number[]; must: number } {
  const cells = cage.cells;
  const per = new Array<number>(cells.length).fill(0);
  let must = ALL;
  let any = false;
  const pick = new Array<number>(cells.length).fill(0);
  const walk = (i: number, used: number, total: number): void => {
    if (total > cage.sum) return;
    if (i === cells.length) {
      if (total !== cage.sum) return;
      any = true;
      must &= used;
      for (let j = 0; j < cells.length; j++) per[j] = per[j]! | bit(pick[j]!);
      return;
    }
    const c = cells[i]!;
    const fixed = st.grid[c]!;
    const mask = fixed ? bit(fixed) : st.cand[c]!;
    for (let d = 1; d <= N; d++) {
      if (!(mask & bit(d)) || used & bit(d)) continue;
      pick[i] = d;
      walk(i + 1, used | bit(d), total + d);
    }
  };
  walk(0, 0, 0);
  return { any, per, must: any ? must : 0 };
}

function basicStep(st: PState, own: readonly number[], cages: readonly KillerCage[]): KillerStepKind | null {
  for (let c = 0; c < SUDOKU_CELLS; c++) {
    if (!st.grid[c] && bitCount(st.cand[c]!) === 1) {
      placeIn(st, c, onlyDigit(st.cand[c]!), own, cages);
      return "naked";
    }
  }
  for (const unit of KILLER_UNITS) {
    for (let d = 1; d <= N; d++) {
      if (unit.some((c) => st.grid[c] === d)) continue;
      const spots = unit.filter((c) => !st.grid[c] && st.cand[c]! & bit(d));
      if (spots.length === 1) {
        placeIn(st, spots[0]!, d, own, cages);
        return "hidden";
      }
    }
  }
  // Small cages (3 squares or fewer): the combinations that make the sum, the way a person reads "a 3 in two is 1 and 2".
  for (const cage of cages) {
    if (cage.cells.length > 3) continue;
    if (narrowCage(st, cage)) return "cage";
  }
  return null;
}

/** Narrows a cage's squares to the digits some way of making its sum uses; true when it removed something. */
function narrowCage(st: PState, cage: KillerCage): boolean {
  const opt = cageOptions(st, cage);
  if (!opt.any) return false;
  let removed = false;
  cage.cells.forEach((c, i) => {
    if (st.grid[c]) return;
    const next = st.cand[c]! & opt.per[i]!;
    if (next !== st.cand[c]) {
      st.cand[c] = next;
      removed = true;
    }
  });
  return removed;
}

function advancedStep(st: PState, own: readonly number[], cages: readonly KillerCage[]): KillerStepKind | null {
  // Big cages' combinations (4 squares or more).
  for (const cage of cages) {
    if (cage.cells.length <= 3) continue;
    if (narrowCage(st, cage)) return "bigCage";
  }
  // The 21 rule: a region's cages wholly inside leave one or two squares (innies), or the cages it touches reach one or
  // two squares outside (outies); their digits then add up to a known total.
  for (const region of SUM_REGIONS) {
    const inRegion = new Set(region.cells);
    const touching = new Set<number>();
    for (const c of region.cells) touching.add(own[c]!);
    let insideSum = 0;
    const leftIn: number[] = [];
    let touchSum = 0;
    const outside: number[] = [];
    for (const k of touching) {
      const cage = cages[k]!;
      touchSum += cage.sum;
      const whole = cage.cells.every((c) => inRegion.has(c));
      if (whole) insideSum += cage.sum;
      else for (const c of cage.cells) if (!inRegion.has(c)) outside.push(c);
    }
    for (const c of region.cells) {
      const k = own[c]!;
      if (!cages[k]!.cells.every((x) => inRegion.has(x))) leftIn.push(c);
    }
    if (leftIn.length >= 1 && leftIn.length <= 2 && pairTotal(st, leftIn, region.total - insideSum)) return "innie";
    if (outside.length >= 1 && outside.length <= 2 && pairTotal(st, outside, touchSum - region.total)) return "innie";
  }
  // Pointing and box-line (rows, columns and boxes), and a cage's must-have digit confined to one unit.
  const boxes = KILLER_UNITS.slice(2 * N);
  const lines = KILLER_UNITS.slice(0, 2 * N);
  for (let d = 1; d <= N; d++) {
    const b = bit(d);
    const confine = (from: readonly number[], spots: number[], cleared: readonly number[]): boolean => {
      if (spots.length < 2) return false;
      for (const unit of KILLER_UNITS) {
        if (!spots.every((c) => unit.includes(c))) continue;
        let removed = false;
        for (const c of unit) if (!from.includes(c) && !cleared.includes(c) && !st.grid[c] && st.cand[c]! & b) {
          st.cand[c] = st.cand[c]! & ~b;
          removed = true;
        }
        if (removed) return true;
      }
      return false;
    };
    for (const box of boxes) {
      if (box.some((c) => st.grid[c] === d)) continue;
      const spots = box.filter((c) => !st.grid[c] && st.cand[c]! & b);
      if (spots.length >= 2 && lines.some((l) => spots.every((c) => l.includes(c))) && confine(box, spots, [])) return "pointing";
    }
    for (const line of lines) {
      if (line.some((c) => st.grid[c] === d)) continue;
      const spots = line.filter((c) => !st.grid[c] && st.cand[c]! & b);
      if (spots.length >= 2 && boxes.some((x) => spots.every((c) => x.includes(c))) && confine(line, spots, [])) return "pointing";
    }
    for (const cage of cages) {
      if (cage.cells.some((c) => st.grid[c] === d)) continue;
      if (!(cageOptions(st, cage).must & b)) continue;
      const spots = cage.cells.filter((c) => !st.grid[c] && st.cand[c]! & b);
      if (confine(cage.cells, spots, [])) return "pointing";
    }
  }
  // Naked pairs.
  for (const unit of KILLER_UNITS) {
    const open = unit.filter((c) => !st.grid[c]);
    for (let i = 0; i < open.length; i++) {
      const m = st.cand[open[i]!]!;
      if (bitCount(m) !== 2) continue;
      for (let j = i + 1; j < open.length; j++) {
        if (st.cand[open[j]!] !== m) continue;
        let removed = false;
        for (const c of open) {
          if (c === open[i] || c === open[j]) continue;
          if (st.cand[c]! & m) {
            st.cand[c] = st.cand[c]! & ~m;
            removed = true;
          }
        }
        if (removed) return "pair";
      }
    }
  }
  return null;
}

/** One or two squares whose digits add up to `total`: keeps only the digits that can. True when it removed something. */
function pairTotal(st: PState, cells: readonly number[], total: number): boolean {
  const maskOf = (c: number) => (st.grid[c] ? bit(st.grid[c]!) : st.cand[c]!);
  if (cells.length === 1) {
    const c = cells[0]!;
    if (st.grid[c] || total < 1 || total > N) return false;
    const next = st.cand[c]! & bit(total);
    if (next === st.cand[c]) return false;
    st.cand[c] = next;
    return true;
  }
  const [a, b] = [cells[0]!, cells[1]!];
  const shareUnit = PEERS[a]!.includes(b);
  let okA = 0;
  let okB = 0;
  for (let x = 1; x <= N; x++) {
    if (!(maskOf(a) & bit(x))) continue;
    const y = total - x;
    if (y < 1 || y > N || !(maskOf(b) & bit(y)) || (shareUnit && x === y)) continue;
    okA |= bit(x);
    okB |= bit(y);
  }
  let removed = false;
  for (const [c, ok] of [[a, okA], [b, okB]] as const) {
    if (st.grid[c]) continue;
    const next = st.cand[c]! & ok;
    if (next !== st.cand[c]) {
      st.cand[c] = next;
      removed = true;
    }
  }
  return removed;
}

/** A candidate refuted by basic steps alone (a square of two or three candidates first). True when one was removed. */
function trialStep(st: PState, own: readonly number[], cages: readonly KillerCage[]): boolean {
  for (const width of [2, 3]) {
    for (let c = 0; c < SUDOKU_CELLS; c++) {
      if (st.grid[c] || bitCount(st.cand[c]!) !== width) continue;
      for (let d = 1; d <= N; d++) {
        if (!(st.cand[c]! & bit(d))) continue;
        const copy: PState = { grid: [...st.grid], cand: [...st.cand] };
        placeIn(copy, c, d, own, cages);
        let broken = contradiction(copy, own, cages);
        for (let k = 0; k < 200 && !broken; k++) {
          if (!basicStep(copy, own, cages)) break;
          broken = contradiction(copy, own, cages);
        }
        if (broken) {
          st.cand[c] = st.cand[c]! & ~bit(d);
          return true;
        }
      }
    }
  }
  return false;
}

/** A person's seconds for a board (the bands' clock): 1.8 s a square to find and fill, 4 s an advanced step, 8 s a trial. */
export function killerPersonSeconds(givens: readonly number[], person: KillerPersonResult): number {
  const blanks = givens.filter((g) => !g).length;
  return blanks * 1.8 + person.advanced * 4 + person.trials * 8;
}

/** A Killer deal's own speed time (seconds), or null for every other puzzle (the grader's speed line). */
export function killerFullByS(puzzle: unknown): number | null {
  if (!isKillerSudoku(puzzle)) return null;
  const v = (puzzle as { killerFullByS?: unknown }).killerFullByS;
  return typeof v === "number" && v > 0 ? v : null;
}
