import { finishParts, partialParts, scoreRev1 } from "./puzzleScoreRev";
import { speedBonusCurve } from "./speedPar";
/**
 * Trail: one king-move path through every cell of a 6×6 grid, numbered 1–36.
 * Shared by the phone, the grader and the bank script.
 */

export const TR_SIZE = 6;
export const TR_CELLS = TR_SIZE * TR_SIZE;
export const TR_MIN_GIVENS = 10;
export const TR_MAX_GIVENS = 10;

/**
 * A board's side from its square count (the difficulty levels, D4 22 Nov 2026: Easy 5 × 5, Hard 7 × 7, Expert 8 × 8;
 * Normal and every board dealt before them 6 × 6). The board's own givens decide it, so a stored board always reads
 * at the size it was dealt.
 */
export function trSide(cells: number): number {
  const side = Math.round(Math.sqrt(cells));
  return side > 0 && side * side === cells ? side : TR_SIZE;
}

export function trAdjacent(a: number, b: number, size = TR_SIZE): boolean {
  if (a === b) return false;
  const dr = Math.abs(Math.floor(a / size) - Math.floor(b / size));
  const dc = Math.abs((a % size) - (b % size));
  return dr <= 1 && dc <= 1;
}

export function trNeighbours(cell: number, size = TR_SIZE): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push(nr * size + nc);
    }
  }
  return out;
}

function chebyshev(a: number, b: number, size: number): number {
  return Math.max(Math.abs(Math.floor(a / size) - Math.floor(b / size)), Math.abs((a % size) - (b % size)));
}

/**
 * Crossing counts (trailRev 1, docs/gameplay/games/trail.md): the board is split into regions, and a step from one region to
 * another uses one crossing of each. A dealt board without them follows the older rules.
 */
export interface TrailRules {
  /** The region of each square. */
  regions: readonly number[];
  /** The crossings each region needs; -1 = shown as "?". */
  crossings: readonly number[];
}
export function trRules(p: { regions?: readonly number[] | undefined; crossings?: readonly number[] | undefined }): TrailRules | undefined {
  return p.regions && p.crossings ? { regions: p.regions, crossings: p.crossings } : undefined;
}
/** The crossings a path uses of each region (a gap in the path joins nothing). */
export function trCrossingsUsed(rules: TrailRules, path: readonly number[]): number[] {
  const used = rules.crossings.map(() => 0);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    if (a < 0 || b < 0) continue;
    const from = rules.regions[a]!;
    const to = rules.regions[b]!;
    if (from !== to) {
      used[from]!++;
      used[to]!++;
    }
  }
  return used;
}
/** Every shown crossing count met exactly. */
export function trCrossingsMet(rules: TrailRules, path: readonly number[]): boolean {
  const used = trCrossingsUsed(rules, path);
  return rules.crossings.every((need, r) => need < 0 || used[r] === need);
}

/** Answer = cell indices in number order, dot-separated; -1 is an unplaced tile. */
/** The squares a player fills: every square without a number (26 on Normal's ten numbers; a level's own count otherwise). */
export function trToFill(givens: readonly (number | null)[]): number {
  return givens.filter((g) => g === null).length;
}

export function trEncode(path: readonly number[]): string {
  return path.join(".");
}

export function trDecode(answer: string, cells = TR_CELLS): number[] {
  if (!answer) return [];
  const out: number[] = [];
  for (const part of answer.split(".").slice(0, cells)) {
    const n = Number(part);
    if (!part.trim() || !Number.isInteger(n) || n < -1 || n >= cells) break;
    out.push(n);
  }
  return out;
}

/**
 * Can `cell` become step `path.length + 1`? Adjacent to the end, unfilled, and
 * consistent with the givens (a given cell only at its own step, and a step
 * owned by a given only on that given's cell).
 */
export function trCanStep(givens: readonly (number | null)[], path: readonly number[], cell: number, size = trSide(givens.length)): boolean {
  if (!Number.isInteger(cell) || cell < 0 || cell >= givens.length) return false;
  const step = path.length + 1;
  if (step > givens.length) return false;
  if (path.length && !trAdjacent(path[path.length - 1]!, cell, size)) return false;
  if (path.includes(cell)) return false;
  const g = givens[cell];
  if (g != null) return g === step;
  return !givens.includes(step);
}

/** Longest prefix of `path` that matches the solution step for step. */
export function trCorrectPrefix(path: readonly number[], solution: readonly number[]): number {
  let n = 0;
  while (n < path.length && n < solution.length && path[n] === solution[n]) n++;
  return n;
}

/** Correct player tiles count independently; fixed tiles and empty slots never score. */
export function trCorrectTiles(givens: readonly (number | null)[], path: readonly number[], solution: readonly number[]): number {
  return path.reduce((count, cell, i) => count + (cell >= 0 && givens[cell] === null && cell === solution[i] ? 1 : 0), 0);
}

/** Expand legacy drag answers to numbered slots, retaining all fixed numbers. */
export function trSlots(givens: readonly (number | null)[], path: readonly number[]): number[] {
  const slots = Array.from({ length: givens.length }, (_, i) => path[i] ?? -1);
  givens.forEach((n, cell) => { if (n != null) slots[n - 1] = cell; });
  return slots;
}

/**
 * trailRev 1: how many of the player's own squares were taken back over a round's drafts (Undo, dragging back, Reset: each
 * square counts, however it went). Fixed numbers never count.
 */
export function trSquaresTakenBack(givens: readonly (number | null)[], paths: readonly (readonly number[])[]): number {
  let taken = 0;
  let prev: readonly number[] = [];
  for (const path of paths) {
    for (let i = 0; i < prev.length; i++) {
      const cell = prev[i]!;
      if (cell >= 0 && givens[cell] == null && path[i] !== cell) taken++;
    }
    prev = path;
  }
  return taken;
}

/** Remove the last player square and any fixed steps reached after it. */
export function trUndoPlayer(givens: readonly (number | null)[], path: readonly number[]): number[] {
  const prefix = trDragPath(givens, path);
  for (let i = prefix.length - 1; i >= 0; i--) {
    const cell = prefix[i];
    if (cell !== undefined && givens[cell] == null) return prefix.slice(0, i);
  }
  return prefix;
}

/** Tap only the next adjacent empty square, or the last player square to undo. */
export function trTapPath(givens: readonly (number | null)[], path: readonly number[], cell: number): number[] | null {
  const prefix = trDragPath(givens, path);
  const withoutLast = trUndoPlayer(givens, prefix);
  if (withoutLast.length < prefix.length && prefix[withoutLast.length] === cell) return withoutLast;
  if (givens[cell] != null || prefix.includes(cell)) return null;
  // Fixed numbers already on the board need no tap; follow only legal next givens.
  const next = [...prefix];
  const followGivens = () => {
    let fixed = givens.indexOf(next.length + 1);
    while (fixed >= 0 && trCanStep(givens, next, fixed)) {
      next.push(fixed);
      fixed = givens.indexOf(next.length + 1);
    }
  };
  followGivens();
  if (!trCanStep(givens, next, cell)) return null;
  next.push(cell);
  followGivens();
  return next;
}

/** Contiguous legal section used by the unchanged end-of-path drag gesture. */
export function trDragPath(givens: readonly (number | null)[], slots: readonly number[]): number[] {
  const prefix: number[] = [];
  for (const cell of slots) {
    if (!trCanStep(givens, prefix, cell)) break;
    prefix.push(cell);
  }
  return prefix;
}

/** A full, legal path through every cell that honours every given. */
export function trComplete(givens: readonly (number | null)[], path: readonly number[], size = trSide(givens.length), rules?: TrailRules): boolean {
  if (path.length !== givens.length) return false;
  const seen: number[] = [];
  for (const cell of path) {
    if (cell < 0 || cell >= givens.length || !trCanStep(givens, seen, cell, size)) return false;
    seen.push(cell);
  }
  return !rules || trCrossingsMet(rules, path);
}

export function scoreTrail(complete: boolean, msRemaining: number, timeLimitMs: number, playerCorrect: number, toPlace = 0, playerWrong = 0): number {
  if (scoreRev1()) {
    // Rev 1: 120 + PAR(30); otherwise 110 × (tiles right − tiles wrong) ÷ (tiles to place − 1), so a random walk earns about 0.
    if (complete) return finishParts(timeLimitMs > 0 ? speedBonusCurve(30, msRemaining, timeLimitMs) : 0);
    return partialParts((110 * (Math.max(0, playerCorrect) - Math.max(0, playerWrong))) / Math.max(1, toPlace - 1));
  }
  if (complete) return Math.min(150, 130 + (timeLimitMs > 0 ? speedBonusCurve(20, msRemaining, timeLimitMs) : 0));
  return Math.min(130, 5 * Math.max(0, playerCorrect));
}

/**
 * Counts solutions (up to `limit`) by backtracking from the cell given as 1.
 * Prunes on distance to the next given and on connectivity of the unvisited
 * cells. Calls `onSolution` with each path found.
 */
export function trCountSolutions(
  givens: readonly (number | null)[],
  limit = 2,
  size = trSide(givens.length),
  onSolution?: (path: number[]) => void,
  /** Filled with the search's steps (the difficulty grade of a level's board, logicLevels.ts). */
  stats?: { nodes: number; /** Give up after this many steps (stats.nodes then passes it). */ max?: number },
  rules?: TrailRules,
): number {
  const cells = size * size;
  const at = new Array<number>(cells + 2).fill(-1);
  givens.forEach((g, cell) => {
    if (g != null) at[g] = cell;
  });
  const start = at[1]!;
  if (start < 0) return 0;
  const nbrs = Array.from({ length: cells }, (_, c) => trNeighbours(c, size));
  // next given step after each step
  const nextGiven = new Array<number>(cells + 2).fill(-1);
  for (let s = cells; s >= 1; s--) nextGiven[s] = at[s + 1]! >= 0 ? s + 1 : nextGiven[s + 1] ?? -1;
  const used = new Uint8Array(cells);
  const path: number[] = [start];
  used[start] = 1;
  let count = 0;
  const stack = new Int32Array(cells);

  const connected = (from: number, free: number): boolean => {
    // flood from `from` over unused cells; must reach all `free` of them
    const mark = new Uint8Array(cells);
    let top = 0;
    stack[top++] = from;
    mark[from] = 1;
    let reached = 0;
    while (top) {
      const c = stack[--top]!;
      for (const n of nbrs[c]!) {
        if (mark[n] || used[n]) continue;
        mark[n] = 1;
        reached++;
        stack[top++] = n;
      }
    }
    if (reached !== free) return false;
    // Dead ends: an unvisited cell with one way in must be the last cell.
    let ends = 0;
    for (let c = 0; c < cells; c++) {
      if (used[c]) continue;
      let exits = 0;
      for (const n of nbrs[c]!) if (!used[n] || n === from) exits++;
      if (exits === 0) return false;
      if (exits === 1) {
        if (at[cells]! >= 0 && at[cells] !== c) return false;
        if (++ends > 1) return false;
      }
    }
    return true;
  };

  // trailRev 1: the crossings each region has left, and its squares still to visit.
  const left = rules ? [...rules.crossings] : [];
  const rest = left.map((_, r) => rules!.regions.filter((x) => x === r).length);
  if (rules) rest[rules.regions[start]!]!--;
  const endRegion = rules && at[cells]! >= 0 ? rules.regions[at[cells]!]! : -1;
  /** Whether each shown count can still come out exactly from here. */
  const countsFit = (here: number, free: number): boolean => {
    for (let r = 0; r < left.length; r++) {
      const k = left[r]!;
      if (rules!.crossings[r]! < 0) continue;
      const inside = here === r ? 1 : 0;
      if (k < 0 || k > 2 * rest[r]! + inside) return false;
      if (endRegion >= 0 && (k & 1) !== (inside ^ (endRegion === r ? 1 : 0))) return false;
      if (!inside && rest[r]! > 0 && k === 0) return false;
      if (inside && k === 0 && rest[r] !== free) return false;
    }
    return true;
  };
  /** Whether each region's unvisited squares lie in no more pieces than the visits its count still allows. */
  const piecesFit = (here: number): boolean => {
    const mark = new Uint8Array(cells);
    const pieces = left.map(() => 0);
    for (let c0 = 0; c0 < cells; c0++) {
      if (used[c0] || mark[c0]) continue;
      const r = rules!.regions[c0]!;
      pieces[r]!++;
      mark[c0] = 1;
      let top = 0;
      stack[top++] = c0;
      while (top)
        for (const n of nbrs[stack[--top]!]!)
          if (!used[n] && !mark[n] && rules!.regions[n] === r) {
            mark[n] = 1;
            stack[top++] = n;
          }
    }
    return pieces.every((n, r) => rules!.crossings[r]! < 0 || n <= (here === r ? 1 + (left[r]! >> 1) : (left[r]! + 1) >> 1));
  };

  const go = (step: number, cell: number) => {
    if (count >= limit) return;
    if (stats) {
      stats.nodes++;
      if (stats.max !== undefined && stats.nodes > stats.max) return;
    }
    if (rules && (!countsFit(rules.regions[cell]!, cells - step) || (step < cells && !piecesFit(rules.regions[cell]!)))) return;
    if (step === cells) {
      count++;
      onSolution?.([...path]);
      return;
    }
    const ng = nextGiven[step]!;
    const free = cells - step;
    if (!connected(cell, free)) return;
    const want = at[step + 1]!;
    for (const n of nbrs[cell]!) {
      if (used[n]) continue;
      if (want >= 0 ? n !== want : givens[n] != null) continue;
      if (ng > step + 1 && chebyshev(n, at[ng]!, size) > ng - step - 1) continue;
      used[n] = 1;
      path.push(n);
      const from = rules ? rules.regions[cell]! : 0;
      const to = rules ? rules.regions[n]! : 0;
      if (rules) {
        rest[to]!--;
        if (from !== to) {
          left[from]!--;
          left[to]!--;
        }
      }
      go(step + 1, n);
      if (rules) {
        rest[to]!++;
        if (from !== to) {
          left[from]!++;
          left[to]!++;
        }
      }
      path.pop();
      used[n] = 0;
      if (count >= limit) return;
    }
  };
  go(1, start);
  return count;
}
