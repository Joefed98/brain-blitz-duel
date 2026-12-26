/**
 * Kakuro's generator and solver (1 Nov 2026), server only. Every board is built from the room seed (salted by type in
 * generate.server.ts) and kept only when the solver proves exactly one solution; the solution stays server-side until
 * the reveal (secrets.ts).
 *
 * Board: 6 × 6, row 0 and column 0 black (clue cells), 4–6 more black cells in the 5 × 5 interior so there are
 * KAKURO_WHITE_MIN–KAKURO_WHITE_MAX white cells, every white cell in an across run and a down run of 2 or more, the
 * white cells joined and at most KAKURO_MAX_BLOCKS white 2 × 2 blocks. The digits come from a fill with no digit twice in
 * a run, changed a digit at a time until the clue sums allow exactly one solution (generateKakuro).
 *
 * Solver: depth-first search over cells with candidate bitmasks; after every placement each run's open cells are cut
 * to the digits that appear in some set of distinct digits completing the run's remaining sum (precomputed per
 * remaining length, sum and used digits), and a cell left with one digit is placed (deduction). The grade is the number
 * of branch points the search needs beyond that deduction when counting solutions (0 = deduction alone solves it).
 * Deterministic: a seeded PRNG, bounded retries, no Math.random.
 */
import { seededRng, type SeededRng } from "./seededRng";
import { kakuroRuns, kakuroSolvedGrid, type KakuroRun } from "./kakuro";
import { KAKURO_SIZE, type KakuroClue, type KakuroPuzzleData, type KakuroSupply } from "./types";
import type { KakuroLevelSettings } from "./numberLevels";

export const KAKURO_WHITE_MIN = 19;
export const KAKURO_WHITE_MAX = 21;
/** The grade band dealt (branch points beyond deduction): a fair 120 s board, never pure guesswork. */
export const KAKURO_GRADE_MAX = 10;

const FULL = 0b1111111110; // digits 1–9 as bits 1–9

function popcount(m: number): number {
  let n = 0;
  while (m) {
    m &= m - 1;
    n++;
  }
  return n;
}

/** All subsets of 1–9 by (size, sum): their masks. */
const SUBSETS: Map<number, number[]> = (() => {
  const out = new Map<number, number[]>();
  for (let m = 0; m < 512; m++) {
    let size = 0;
    let sum = 0;
    for (let d = 1; d <= 9; d++)
      if (m & (1 << (d - 1))) {
        size++;
        sum += d;
      }
    const key = size * 64 + sum;
    const list = out.get(key) ?? [];
    list.push(m << 1);
    out.set(key, list);
  }
  return out;
})();

// One lazy row per (open count, sum). Used digit masks have a zero low bit.
const allowedCache: Uint16Array[] = [];
/** The digits that can fill `len` open cells adding to `sum` without using `used` (bitmask, digits as bits 1–9). */
function allowedMask(len: number, sum: number, used: number): number {
  if (len <= 0) return 0;
  if (sum <= 0 || sum > 45) return 0;
  if (len > 9) return 0;
  const key = len * 64 + sum;
  const row = allowedCache[key] ??= new Uint16Array(512);
  const hit = row[used >> 1];
  if (hit) return hit - 1;
  let mask = 0;
  for (const m of SUBSETS.get(len * 64 + sum) ?? []) if (!(m & used)) mask |= m;
  row[used >> 1] = mask + 1;
  return mask;
}

interface Solver {
  runs: KakuroRun[];
  /** Per cell, the indices of its runs. */
  cellRuns: Map<number, number[]>;
  white: number[];
}

export function solverOf(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues">): Solver {
  const runs = kakuroRuns(puzzle);
  const cellRuns = new Map<number, number[]>();
  runs.forEach((run, i) => {
    for (const c of run.cells) cellRuns.set(c, [...(cellRuns.get(c) ?? []), i]);
  });
  return { runs, cellRuns, white: [...puzzle.white] };
}

/** Cuts every open cell to what its runs allow and places singles; false on a contradiction. */
function propagate(s: Pick<Solver, "runs">, values: number[], masks: number[]): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    for (const run of s.runs) {
      let used = 0;
      let sum = 0;
      let open = 0;
      for (const c of run.cells) {
        const v = values[c]!;
        if (v) {
          if (used & (1 << v)) return false;
          used |= 1 << v;
          sum += v;
        } else open++;
      }
      const rest = run.sum - sum;
      if (open === 0) {
        if (rest !== 0) return false;
        continue;
      }
      const allow = allowedMask(open, rest, used);
      if (!allow) return false;
      for (const c of run.cells) {
        if (values[c]) continue;
        const m = masks[c]! & allow;
        if (!m) return false;
        if (m !== masks[c]) {
          masks[c] = m;
          changed = true;
        }
        if ((m & (m - 1)) === 0) {
          values[c] = 31 - Math.clz32(m);
          changed = true;
        }
      }
    }
  }
  return true;
}

export interface KakuroSearch {
  /** Solutions found, up to the limit. */
  count: number;
  /** Branch points beyond deduction. */
  branches: number;
  /** The first solution found. */
  first: number[] | null;
  /** A solution other than the first, when one was found. */
  second: number[] | null;
}

export function searchKakuro(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues">, limit = 2): KakuroSearch {
  const s = { runs: kakuroRuns(puzzle), white: puzzle.white };
  const out: KakuroSearch = { count: 0, branches: 0, first: null, second: null };
  const values = new Array<number>(puzzle.size * puzzle.size).fill(0);
  // Cell ids are dense board offsets. Copy a small array per branch without rebuilding a Map.
  const masks = new Array<number>(values.length).fill(FULL);
  const walk = (vals: number[], ms: number[]): void => {
    if (out.count >= limit) return;
    if (!propagate(s, vals, ms)) return;
    let best = -1;
    let bestN = 10;
    for (const c of s.white) {
      if (vals[c]) continue;
      const n = popcount(ms[c]!);
      if (n < bestN) {
        bestN = n;
        best = c;
      }
    }
    if (best < 0) {
      // A complete grid just passed a stable propagation pass. Every run
      // had zero open cells, no duplicate digit and zero sum remaining.
      out.count++;
      if (!out.first) out.first = [...vals];
      else out.second ??= [...vals];
      return;
    }
    out.branches++;
    const m = ms[best]!;
    for (let d = 1; d <= 9; d++) {
      if (!(m & (1 << d))) continue;
      const v2 = [...vals];
      v2[best] = d;
      walk(v2, ms.slice());
      if (out.count >= limit) return;
    }
  };
  walk(values, masks);
  return out;
}

/** Every solution, or null past `limit` of them (kakuroRev 4's deals pick the supply that leaves one). */
export function kakuroSolutions(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues">, limit: number): number[][] | null {
  const s = { runs: kakuroRuns(puzzle) };
  const out: number[][] = [];
  const walk = (vals: number[], ms: number[]): boolean => {
    if (!propagate(s, vals, ms)) return true;
    let best = -1;
    let bestN = 10;
    for (const c of puzzle.white) {
      if (vals[c]) continue;
      const n = popcount(ms[c]!);
      if (n < bestN) {
        bestN = n;
        best = c;
      }
    }
    if (best < 0) {
      out.push(vals);
      return out.length <= limit;
    }
    for (let d = 1; d <= 9; d++) {
      if (!(ms[best]! & (1 << d))) continue;
      const v2 = [...vals];
      v2[best] = d;
      if (!walk(v2, [...ms])) return false;
    }
    return true;
  };
  const n = puzzle.size * puzzle.size;
  return walk(new Array<number>(n).fill(0), new Array<number>(n).fill(FULL)) ? out : null;
}

/** Solutions up to `limit` (2 proves uniqueness). */
export function countKakuroSolutions(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues">, limit = 2): number {
  return searchKakuro(puzzle, limit).count;
}

/** The board's grade: branch points beyond deduction in a full uniqueness search. */
export function gradeKakuro(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues">): number {
  return searchKakuro(puzzle, 2).branches;
}

/* ------------------------------------------------------------------ layout */

/** Runs ≥ 2 everywhere, whites joined, the count in band: the white cells, or null. */
export function kakuroLayoutWhite(size: number, black: ReadonlySet<number>): number[] | null {
  const isWhite = (r: number, c: number) => r > 0 && c > 0 && r < size && c < size && !black.has(r * size + c);
  const white: number[] = [];
  for (let r = 1; r < size; r++)
    for (let c = 1; c < size; c++) {
      if (!isWhite(r, c)) continue;
      const across = (isWhite(r, c - 1) ? 1 : 0) + (isWhite(r, c + 1) ? 1 : 0);
      const down = (isWhite(r - 1, c) ? 1 : 0) + (isWhite(r + 1, c) ? 1 : 0);
      if (!across || !down) return null;
      white.push(r * size + c);
    }
  if (white.length < KAKURO_WHITE_MIN || white.length > KAKURO_WHITE_MAX) return null;
  const set = new Set(white);
  const seen = new Set([white[0]!]);
  const stack = [white[0]!];
  while (stack.length) {
    const c = stack.pop()!;
    for (const n of [c - 1, c + 1, c - size, c + size])
      if (set.has(n) && !seen.has(n) && (Math.abs(n - c) === size || Math.floor(n / size) === Math.floor(c / size))) {
        seen.add(n);
        stack.push(n);
      }
  }
  return seen.size === white.length ? white : null;
}

/** The clue cells for a layout: every black cell with a white cell to its right or below. */
export function kakuroClueCells(size: number, white: readonly number[], values: readonly number[]): KakuroClue[] {
  const set = new Set(white);
  const clues: KakuroClue[] = [];
  for (let cell = 0; cell < size * size; cell++) {
    if (set.has(cell)) continue;
    const r = Math.floor(cell / size);
    const c = cell % size;
    let right = 0;
    for (let cc = c + 1; cc < size && set.has(r * size + cc); cc++) right += values[r * size + cc]!;
    let down = 0;
    for (let rr = r + 1; rr < size && set.has(rr * size + c); rr++) down += values[rr * size + c]!;
    if (right || down) clues.push({ cell, down, right });
  }
  return clues;
}

/** White 2 × 2 blocks in a layout: each is a place digits can trade without changing a sum, so few make unique boards. */
export function kakuroBlocks(size: number, white: readonly number[]): number {
  const set = new Set(white);
  let n = 0;
  for (const c of white) if (set.has(c + 1) && set.has(c + size) && set.has(c + size + 1) && (c % size) < size - 1) n++;
  return n;
}

/** The most 2 × 2 white blocks a dealt layout may hold (layouts with more almost never give a unique board). */
export const KAKURO_MAX_BLOCKS = 7;

let layoutsCache: number[][] | null = null;
/**
 * Every layout dealt, in a fixed order: 4–6 interior black cells, the white rules of kakuroLayoutWhite and at most
 * KAKURO_MAX_BLOCKS white 2 × 2 blocks (136 layouts). Built once per process (about 0.2 s).
 */
export function kakuroLayouts(size = KAKURO_SIZE): number[][] {
  if (layoutsCache && size === KAKURO_SIZE) return layoutsCache;
  const interior: number[] = [];
  for (let r = 1; r < size; r++) for (let c = 1; c < size; c++) interior.push(r * size + c);
  const out: number[][] = [];
  const chosen: number[] = [];
  const walk = (from: number) => {
    if (chosen.length >= 4) {
      const white = kakuroLayoutWhite(size, new Set(chosen));
      if (white && kakuroBlocks(size, white) <= KAKURO_MAX_BLOCKS) out.push(white);
    }
    if (chosen.length === 6) return;
    for (let i = from; i < interior.length; i++) {
      // Black cells are chosen in row order. A white cell just left or above
      // this one can never gain another neighbour on its run once we cut it off.
      const cell = interior[i]!;
      const col = cell % size;
      const row = Math.floor(cell / size);
      if (col > 1 && !chosen.includes(cell - 1) && (col === 2 || chosen.includes(cell - 2))) continue;
      if (row > 1 && !chosen.includes(cell - size) && (row === 2 || chosen.includes(cell - 2 * size))) continue;
      chosen.push(cell);
      walk(i + 1);
      chosen.pop();
    }
  };
  walk(0);
  if (size === KAKURO_SIZE) layoutsCache = out;
  return out;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Low and high runs lean to small and large digits: their sums have few ways to make them, so boards come out unique more often. */
const LOW = [1, 1, 1, 2, 2, 2, 3, 3, 4, 5];
const HIGH = [9, 9, 9, 8, 8, 8, 7, 7, 6, 5];

/** Digits already in a cell's runs (bitmask, digits as bits 1–9), the cell itself left out. */
export function usedAround(s: Solver, values: readonly number[], cell: number): number {
  let used = 0;
  for (const ri of s.cellRuns.get(cell) ?? []) for (const c of s.runs[ri]!.cells) if (c !== cell && values[c]) used |= 1 << values[c]!;
  return used;
}

/** A fill with no digit twice in any run, each run leaning low or high at random; null after a dead end. */
export function leaningFill(rng: SeededRng, s: Solver, size: number): number[] | null {
  const lean = s.runs.map(() => rng.below(2));
  const values = new Array<number>(size * size).fill(0);
  for (const cell of s.white) {
    const runs = s.cellRuns.get(cell) ?? [];
    const a = lean[runs[0]!];
    const b = lean[runs[1] ?? runs[0]!];
    const pool = a === b ? (a ? HIGH : LOW) : DIGITS;
    const used = usedAround(s, values, cell);
    const options = rng.shuffle(pool).filter((d) => !(used & (1 << d)));
    const fallback = options.length ? options : DIGITS.filter((d) => !(used & (1 << d)));
    if (!fallback.length) return null;
    values[cell] = fallback[0]!;
  }
  return values;
}

/** Runs read from the layout alone (every run, sums unknown), for filling before the clues exist. */
export function layoutPuzzle(size: number, white: number[]): Pick<KakuroPuzzleData, "size" | "white" | "clues"> {
  const ones = new Array<number>(size * size).fill(1);
  return { size, white, clues: kakuroClueCells(size, white, ones) };
}

/** Solutions counted while climbing (enough to tell better from worse). */
const CLIMB_LIMIT = 4;
/** Single-digit changes tried on one fill before starting a new one. */
const CLIMB_STEPS = 60;

/**
 * A unique board from the seed: a layout from kakuroLayouts, a leaning fill, then single-digit changes (each keeping
 * every run free of repeats) kept whenever the clue sums it makes allow no more solutions than before, until exactly one
 * remains and the grade is in band. Deterministic: everything is drawn from the seed's PRNG.
 */
export function generateKakuro(seed: number): KakuroPuzzleData {
  const size = KAKURO_SIZE;
  const rng = seededRng(seed ^ 0x6b616b75);
  const layouts = kakuroLayouts(size);
  for (;;) {
    const white = layouts[rng.below(layouts.length)]!;
    const s = solverOf(layoutPuzzle(size, white));
    const values = leaningFill(rng, s, size);
    if (!values) continue;
    const boardOf = () => ({ size, white, clues: kakuroClueCells(size, white, values) });
    let search = searchKakuro(boardOf(), CLIMB_LIMIT);
    for (let step = 0; search.count > 1 && step < CLIMB_STEPS; step++) {
      // Change a digit where two of the solutions disagree: that is where the sums leave room.
      const a = search.first!;
      const b = search.second!;
      const differ = white.filter((c) => a[c] !== b[c]);
      const cell = differ.length ? differ[rng.below(differ.length)]! : white[rng.below(white.length)]!;
      const used = usedAround(s, values, cell);
      const options = DIGITS.filter((d) => d !== values[cell] && !(used & (1 << d)));
      if (!options.length) continue;
      const old = values[cell]!;
      values[cell] = options[rng.below(options.length)]!;
      const next = searchKakuro(boardOf(), CLIMB_LIMIT);
      if (next.count <= search.count) search = next;
      else values[cell] = old;
    }
    const count = search.count;
    if (count !== 1) continue;
    const board = boardOf();
    const proof = searchKakuro(board, 2);
    if (proof.count !== 1 || proof.branches > KAKURO_GRADE_MAX) continue;
    const solution = values.map((v, cell) => (white.includes(cell) ? v : 0));
    return { type: "kakuro", kakuroRev: 1, size, white: [...white], clues: board.clues, grade: proof.branches, solution };
  }
}

/* ------------------------------------------------------------------ levels (stage 3, 15 Nov 2026) */

/** kakuroLayoutWhite with the level's own white band (and, D2, its own rows down: the rows past them black). */
export function levelLayoutWhite(size: number, black: ReadonlySet<number>, min: number, max: number, rows = size): number[] | null {
  const isWhite = (r: number, c: number) => r > 0 && c > 0 && r < rows && c < size && !black.has(r * size + c);
  const white: number[] = [];
  for (let r = 1; r < rows; r++)
    for (let c = 1; c < size; c++) {
      if (!isWhite(r, c)) continue;
      const across = (isWhite(r, c - 1) ? 1 : 0) + (isWhite(r, c + 1) ? 1 : 0);
      const down = (isWhite(r - 1, c) ? 1 : 0) + (isWhite(r + 1, c) ? 1 : 0);
      if (!across || !down) return null;
      white.push(r * size + c);
    }
  if (white.length < min || white.length > max) return null;
  const set = new Set(white);
  const seen = new Set([white[0]!]);
  const stack = [white[0]!];
  while (stack.length) {
    const c = stack.pop()!;
    for (const n of [c - 1, c + 1, c - size, c + size])
      if (set.has(n) && !seen.has(n) && (Math.abs(n - c) === size || Math.floor(n / size) === Math.floor(c / size))) {
        seen.add(n);
        stack.push(n);
      }
  }
  return seen.size === white.length ? white : null;
}

/** A random layout in the level's band: interior black cells drawn from the seed until the white rules hold. */
type FullKakuroLevel = Required<Omit<KakuroLevelSettings, "today" | "maxPasses" | "rows" | "fullByS">> & { maxPasses: number | null; rows: number };

function levelLayout(rng: SeededRng, settings: FullKakuroLevel): number[] {
  const { size, rows } = settings;
  const interior: number[] = [];
  for (let r = 1; r < rows; r++) for (let c = 1; c < size; c++) interior.push(r * size + c);
  for (let tries = 0; tries < 200_000; tries++) {
    const blacks = interior.length - rng.int(settings.whiteMin, settings.whiteMax);
    const black = new Set(rng.shuffle(interior).slice(0, blacks));
    const white = levelLayoutWhite(size, black, settings.whiteMin, settings.whiteMax, rows);
    if (white && kakuroBlocks(size, white) <= settings.maxBlocks) return white;
  }
  throw new Error(`Kakuro: no ${size} × ${size} layout found`);
}

/** One restricted digit weighed over the open squares (see kakuroPersonSolve); true when it narrowed one. */
function weighSupply(x: KakuroSupply, white: readonly number[], values: readonly number[], masks: Map<number, number>, needs: readonly { open: number[]; always: number }[]): boolean {
  const bit = 1 << x.digit;
  const left = x.copies - white.filter((c) => values[c] === x.digit).length;
  const can = white.filter((c) => !values[c] && masks.get(c)! & bit);
  let changed = false;
  const drop = (cells: readonly number[]) => {
    for (const c of cells) {
      masks.set(c, masks.get(c)! & ~bit);
      changed = true;
    }
  };
  if (left <= 0) {
    drop(can);
    return changed;
  }
  if (can.length === left) {
    for (const c of can) if (masks.get(c) !== bit) {
      masks.set(c, bit);
      changed = true;
    }
    return changed;
  }
  const must = needs.filter((n) => n.always & bit).map((n) => n.open.filter((c) => masks.get(c)! & bit));
  if (left === 1) for (const run of must) drop(can.filter((c) => masks.get(c)! & bit && !run.includes(c)));
  if (left === 2)
    for (let i = 0; i < must.length; i++)
      for (let j = i + 1; j < must.length; j++) {
        if (must[i]!.some((c) => must[j]!.includes(c))) continue;
        drop(can.filter((c) => masks.get(c)! & bit && !must[i]!.includes(c) && !must[j]!.includes(c)));
      }
  return changed;
}

/**
 * The person-like solver (Joe's rule: Expert must be humanly possible): no guessing, only what a person reads off the
 * board, run by run. For each run it lists the ways the run's open squares can still be filled with distinct digits
 * adding to what is left (each square within its own candidates), keeps in each square only the digits some way uses
 * (a unique combination, a digit only one square can take, a single candidate), and places a square left with one
 * digit; it repeats until nothing changes. `round` is the pass each square was placed in (1 = straight off the clues),
 * which the fairness kit reads as how long a person takes to see it.
 *
 * kakuroRev 4 (a supply): an unavailable digit is out from the start, and after each pass the supply is weighed as a
 * person would: a digit whose copies are all placed goes from every open square; when only as many squares can still
 * take it as copies are left, they do; and when the runs that can't do without it need every copy, no other square has it.
 */
export function kakuroPersonSolve(puzzle: Pick<KakuroPuzzleData, "size" | "white" | "clues" | "supply">): { solved: boolean; values: number[]; round: number[] } {
  const s = solverOf(puzzle);
  const values = new Array<number>(puzzle.size * puzzle.size).fill(0);
  const round = new Array<number>(puzzle.size * puzzle.size).fill(0);
  const supply = puzzle.supply ?? [];
  const none = supply.reduce((m, x) => (x.copies === 0 ? m & ~(1 << x.digit) : m), FULL);
  const masks = new Map<number, number>(s.white.map((c) => [c, none]));
  for (let pass = 1; pass <= 200; pass++) {
    let changed = false;
    const placedThisPass: number[] = [];
    /** Each run's open squares and the digits every way to fill them uses. */
    const needs: { open: number[]; always: number }[] = [];
    for (const run of s.runs) {
      const open = run.cells.filter((c) => !values[c]);
      if (!open.length) continue;
      let used = 0;
      let rest = run.sum;
      for (const c of run.cells) if (values[c]) {
        used |= 1 << values[c]!;
        rest -= values[c]!;
      }
      const seen = open.map(() => 0);
      const pick = new Array<number>(open.length).fill(0);
      let always = FULL;
      const walk = (i: number, left: number, usedNow: number): boolean => {
        if (i === open.length) {
          if (left !== 0) return false;
          always &= usedNow & ~used;
          for (let k = 0; k < open.length; k++) seen[k]! |= 1 << pick[k]!;
          return true;
        }
        const m = masks.get(open[i]!)! & ~usedNow;
        let any = false;
        for (let d = 1; d <= 9 && d <= left; d++) {
          if (!(m & (1 << d))) continue;
          pick[i] = d;
          if (walk(i + 1, left - d, usedNow | (1 << d))) any = true;
        }
        return any;
      };
      walk(0, rest, used);
      open.forEach((c, k) => {
        const m = masks.get(c)! & seen[k]!;
        if (m !== masks.get(c)) {
          masks.set(c, m);
          changed = true;
        }
      });
      if (supply.length) needs.push({ open, always });
    }
    for (const x of supply) if (weighSupply(x, s.white, values, masks, needs)) changed = true;
    for (const c of s.white) {
      if (values[c]) continue;
      const m = masks.get(c)!;
      if (m && popcount(m) === 1) placedThisPass.push(c);
    }
    for (const c of placedThisPass) {
      values[c] = 31 - Math.clz32(masks.get(c)!);
      round[c] = pass;
      changed = true;
    }
    if (!changed) break;
  }
  const solved = s.white.every((c) => values[c]) && kakuroSolvedGrid(puzzle, values);
  return { solved, values, round };
}

/**
 * A level's board from the seed (kakuroRev 3): a random layout in the level's band, a leaning fill and the same
 * single-digit climb as generateKakuro, kept only with exactly one solution, the grade in band and, where the level
 * asks, the person-like solver completing it. Deterministic from the seed.
 */
export function generateKakuroLevel(seed: number, level: KakuroLevelSettings, rev: number): KakuroPuzzleData {
  const settings: FullKakuroLevel = {
    size: level.size ?? KAKURO_SIZE,
    whiteMin: level.whiteMin ?? KAKURO_WHITE_MIN,
    whiteMax: level.whiteMax ?? KAKURO_WHITE_MAX,
    gradeMin: level.gradeMin ?? 0,
    gradeMax: level.gradeMax ?? KAKURO_GRADE_MAX,
    maxBlocks: level.maxBlocks ?? KAKURO_MAX_BLOCKS,
    person: level.person ?? false,
    maxPasses: level.maxPasses ?? null,
    rows: level.rows ?? level.size ?? KAKURO_SIZE,
  };
  const { size } = settings;
  const rng = seededRng((seed ^ 0x6b6c7631) >>> 0);
  for (let attempt = 0; attempt < 20_000; attempt++) {
    const white = levelLayout(rng, settings);
    const s = solverOf(layoutPuzzle(size, white));
    const values = leaningFill(rng, s, size);
    if (!values) continue;
    const boardOf = () => ({ size, white, clues: kakuroClueCells(size, white, values) });
    let search = searchKakuro(boardOf(), CLIMB_LIMIT);
    for (let step = 0; search.count > 1 && step < CLIMB_STEPS; step++) {
      const a = search.first!;
      const b = search.second!;
      const differ = white.filter((c) => a[c] !== b[c]);
      const cell = differ.length ? differ[rng.below(differ.length)]! : white[rng.below(white.length)]!;
      const used = usedAround(s, values, cell);
      const options = DIGITS.filter((d) => d !== values[cell] && !(used & (1 << d)));
      if (!options.length) continue;
      const old = values[cell]!;
      values[cell] = options[rng.below(options.length)]!;
      const next = searchKakuro(boardOf(), CLIMB_LIMIT);
      if (next.count <= search.count) search = next;
      else values[cell] = old;
    }
    if (search.count !== 1) continue;
    const board = boardOf();
    const proof = searchKakuro(board, 2);
    if (proof.count !== 1 || proof.branches < settings.gradeMin || proof.branches > settings.gradeMax) continue;
    if (settings.person || settings.maxPasses !== null) {
      const person = kakuroPersonSolve(board);
      if (!person.solved) continue;
      if (settings.maxPasses !== null && Math.max(...white.map((c) => person.round[c]!)) > settings.maxPasses) continue;
    }
    const solution = values.map((v, cell) => (white.includes(cell) ? v : 0));
    return {
      type: "kakuro",
      kakuroRev: rev,
      size,
      white: [...white],
      clues: board.clues,
      grade: proof.branches,
      solution,
      // D2 (22 Nov 2026): a level's rows down when fewer than across, and its own "full by" time.
      ...(settings.rows < size ? { rows: settings.rows } : {}),
      ...(level.fullByS ? { speedFullByS: level.fullByS } : {}),
    };
  }
  throw new Error(`Kakuro: no ${size} × ${settings.rows} board found for the level`);
}
