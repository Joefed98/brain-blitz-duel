/**
 * Hanoi's scattered start (towerRev 2, towerScatter.ts): the exact fewest moves from any spread of up to twelve rings on
 * four posts to the whole tower on the gold post. Shared and pure (the server grades with it; nothing secret in it).
 *
 * A spread is coded in the gold post's frame: the gold post is 0 and the others 1–3 in order after it, two bits a ring,
 * ring 1 (the smallest) in the lowest bits, so the finished tower is 0. Moves are reversible, so one breadth-first search
 * out of 0 gives every spread's distance: the table for n rings is 4^n bytes, built here for up to ten rings (a million
 * bytes, under a second) and cached. Twelve rings (16.7 million spreads) are searched per spread instead, by A* with
 * an additive pattern-database bound: the largest ten rings' table plus the smallest two's. Any move list of the full
 * tower, read for a subset of rings, is a legal move list of that subset alone (taking smaller rings away never makes a
 * move illegal), and every move moves one ring, so the two subsets' distances add to a lower bound that changes by at
 * most one a move (consistent); A* with it returns the exact fewest moves.
 */

/** Rings the full table is built for (4^10 bytes). */
export const SCATTER_TABLE_MAX = 10;
/** Rings any search here handles (four posts). */
export const SCATTER_MAX_DISCS = 12;
/** A* expansions one distance may use before it gives up (a spread 60+ moves out takes under a million). */
export const SCATTER_SEARCH_BUDGET = 2_000_000;
/** Expansions one round's grading may use over all its distances. */
export const SCATTER_GRADE_BUDGET = 1_500_000;

const POSTS = 4;
const UNSEEN = 255;
const TABLES = new Map<number, Uint8Array>();

/** A peg's index in the gold post's frame: gold 0, then the others in order after it. */
export function scatterFramePeg(peg: number, targetPeg: number): number {
  return (((peg - targetPeg) % POSTS) + POSTS) % POSTS;
}

/** A spread (one stack per peg, bottom first) as a code in the gold post's frame. */
export function scatterCode(pegs: readonly (readonly number[])[], targetPeg: number, discs: number): number {
  let code = 0;
  pegs.forEach((stack, peg) => {
    const f = scatterFramePeg(peg, targetPeg);
    for (const d of stack) if (d >= 1 && d <= discs) code += f * 2 ** (2 * (d - 1));
  });
  return code;
}

/** Each post's top ring (0 = empty) for a code of n rings, into `top`. */
function topsOf(code: number, n: number, top: Int8Array): void {
  top[0] = 0;
  top[1] = 0;
  top[2] = 0;
  top[3] = 0;
  let c = code;
  // Smallest first: the first ring found on a post is its top.
  for (let d = 1; d <= n; d++) {
    const p = c & 3;
    if (top[p] === 0) top[p] = d;
    c >>>= 2;
  }
}

/** Every spread's fewest moves to the tower on gold, for n ≤ SCATTER_TABLE_MAX rings (cached). */
export function scatterTable(n: number): Uint8Array {
  if (!(Number.isInteger(n) && n >= 1 && n <= SCATTER_TABLE_MAX)) throw new Error(`Hanoi table for ${n} rings`);
  const found = TABLES.get(n);
  if (found) return found;
  const size = POSTS ** n;
  const dist = new Uint8Array(size).fill(UNSEEN);
  const queue = new Int32Array(size);
  const top = new Int8Array(POSTS);
  dist[0] = 0;
  let head = 0;
  let tail = 1;
  while (head < tail) {
    const code = queue[head++]!;
    const next = dist[code]! + 1;
    topsOf(code, n, top);
    for (let from = 0; from < POSTS; from++) {
      const disc = top[from]!;
      if (!disc) continue;
      const shift = 2 * (disc - 1);
      for (let to = 0; to < POSTS; to++) {
        if (to === from) continue;
        const onTop = top[to]!;
        if (onTop && onTop < disc) continue;
        const moved = code + (to - from) * 2 ** shift;
        if (dist[moved] !== UNSEEN) continue;
        dist[moved] = next;
        queue[tail++] = moved;
      }
    }
  }
  TABLES.set(n, dist);
  return dist;
}

/** The additive lower bound for n > SCATTER_TABLE_MAX rings: the largest ten's table plus the smallest rest's. */
function boundFor(n: number): (code: number) => number {
  const small = n - SCATTER_TABLE_MAX;
  const big = scatterTable(SCATTER_TABLE_MAX);
  const low = scatterTable(small);
  const mask = 4 ** small - 1;
  const div = 4 ** small;
  return (code) => big[Math.floor(code / div)]! + low[code & mask]!;
}

/** Expansions used by the last searches (a running count the grader reads to stay within its budget). */
export interface ScatterBudget {
  left: number;
}

/**
 * The exact fewest moves from a code of n rings to the tower on gold, or null when the search would pass its budget
 * (twelve rings only; up to ten is a table lookup).
 */
export function scatterDistance(code: number, n: number, budget?: ScatterBudget): number | null {
  if (n <= SCATTER_TABLE_MAX) {
    const d = scatterTable(n)[code];
    return d === undefined || d === UNSEEN ? null : d;
  }
  if (n > SCATTER_MAX_DISCS) return null;
  return scatterSearch(code, n, budget);
}

/**
 * Every spread's best move count so far, plus one (0 = not reached): a byte each, 16 MB for twelve rings. A Map held the
 * same counts in up to 150 MB on a far spread, more than a whole Worker isolate has (docs/build-dec-2026/server-cost-size.md).
 */
function scatterSeen(n: number): Uint8Array {
  return new Uint8Array(POSTS ** n);
}

function scatterSearch(start: number, n: number, budget?: ScatterBudget, seen: Uint8Array = scatterSeen(n)): number | null {
  const h = boundFor(n);
  // Buckets by f = g + h; within a bucket the newest first, which leans deeper.
  const buckets: number[][] = [];
  const f0 = h(start);
  seen[start] = 1;
  buckets[f0] = [start];
  const top = new Int8Array(POSTS);
  const cap = Math.min(SCATTER_SEARCH_BUDGET, budget ? budget.left : SCATTER_SEARCH_BUDGET);
  let expanded = 0;
  for (let f = f0; f < 4 * 255; f++) {
    const bucket = buckets[f];
    if (!bucket) continue;
    while (bucket.length) {
      const code = bucket.pop()!;
      const gc = seen[code]! - 1;
      if (gc + h(code) !== f) continue;
      if (code === 0) {
        if (budget) budget.left -= expanded;
        return gc;
      }
      if (++expanded > cap) {
        if (budget) budget.left = 0;
        return null;
      }
      topsOf(code, n, top);
      for (let from = 0; from < POSTS; from++) {
        const disc = top[from]!;
        if (!disc) continue;
        const step = 2 ** (2 * (disc - 1));
        for (let to = 0; to < POSTS; to++) {
          if (to === from) continue;
          const onTop = top[to]!;
          if (onTop && onTop < disc) continue;
          const moved = code + (to - from) * step;
          const ng = gc + 1;
          const og = seen[moved]!;
          if (og !== 0 && og <= ng + 1) continue;
          seen[moved] = ng + 1;
          const nf = ng + h(moved);
          (buckets[nf] ??= []).push(moved);
        }
      }
    }
  }
  if (budget) budget.left -= expanded;
  return null;
}

/** One move in a code, or null when the rules refuse it (the top ring of `from` onto `to`). */
export function scatterMove(code: number, n: number, from: number, to: number): number | null {
  if (from === to || from < 0 || to < 0 || from >= POSTS || to >= POSTS) return null;
  const top = new Int8Array(POSTS);
  topsOf(code, n, top);
  const disc = top[from]!;
  if (!disc) return null;
  const onTop = top[to]!;
  if (onTop && onTop < disc) return null;
  return code + (to - from) * 2 ** (2 * (disc - 1));
}

/**
 * The spreads a move list stands on, in the gold post's frame: the start, then one after each legal move (the list
 * stops at the first illegal move and once every ring is home, as the replay does).
 */
export function scatterPath(
  start: readonly (readonly number[])[],
  targetPeg: number,
  discs: number,
  moves: readonly { from: number; to: number }[],
): number[] {
  let code = scatterCode(start, targetPeg, discs);
  const path = [code];
  for (const m of moves) {
    const next = scatterMove(code, discs, scatterFramePeg(m.from, targetPeg), scatterFramePeg(m.to, targetPeg));
    if (next === null) break;
    code = next;
    path.push(code);
    if (code === 0) break;
  }
  return path;
}

/**
 * The fewest moves left from the nearest spread a move list stood on (null when a search ran out of budget before any
 * spread but the start was known). Spreads one move apart differ by at most one in distance, so a known distance
 * bounds every spread near it from below: only spreads that could beat the best so far are searched, nearest-looking
 * first. Along a shortest route this is one search (the last spread), whatever the route's length. `below`: spreads that
 * could not come out under it are never searched (the grader's share is 0 unless the nearest beats it), so the answer
 * is exact whenever it is under `below`, and otherwise at least `below` or the start's distance.
 */
export function scatterNearest(path: readonly number[], discs: number, startDistance: number, budget: ScatterBudget, below = Infinity): number {
  const n = path.length;
  if (discs <= SCATTER_TABLE_MAX) {
    const table = scatterTable(discs);
    let best = startDistance;
    for (const code of path) best = Math.min(best, table[code] ?? UNSEEN);
    return best;
  }
  const h = boundFor(discs);
  const known = new Map<number, number>([[0, startDistance]]);
  const failed = new Set<number>();
  let best = startDistance;
  // One table for all of this grade's searches, cleared between them.
  let seen: Uint8Array | null = null;
  const lower = (i: number): number => {
    let lb = h(path[i]!);
    for (const [j, d] of known) lb = Math.max(lb, d - Math.abs(i - j));
    return lb;
  };
  for (;;) {
    let pick = -1;
    let pickLb = Infinity;
    for (let i = n - 1; i >= 1; i--) {
      if (known.has(i) || failed.has(i)) continue;
      const lb = lower(i);
      if (lb < Math.min(best, below) && lb < pickLb) {
        pick = i;
        pickLb = lb;
      }
    }
    if (pick < 0 || budget.left <= 0) return best;
    if (seen) seen.fill(0);
    else seen = scatterSeen(discs);
    const d = scatterSearch(path[pick]!, discs, budget, seen);
    // Out of budget: the spread is left unknown and counts as no nearer (the credit can only be lower, never higher).
    if (d === null) failed.add(pick);
    else {
      known.set(pick, d);
      best = Math.min(best, d);
    }
  }
}

/**
 * One shortest route from a spread to the tower on gold, as moves in the gold post's frame (null past the budget). Used
 * by the stage's development-only review hook (the stored route stays on the server); up to ten rings it walks the table.
 */
export function scatterRoute(code: number, n: number): { from: number; to: number }[] | null {
  const out: { from: number; to: number }[] = [];
  if (n <= SCATTER_TABLE_MAX) {
    const table = scatterTable(n);
    let at = code;
    while (table[at]! > 0 && table[at] !== UNSEEN) {
      let next: number | null = null;
      for (let from = 0; from < POSTS && next === null; from++)
        for (let to = 0; to < POSTS && next === null; to++) {
          const m = scatterMove(at, n, from, to);
          if (m !== null && table[m] === table[at]! - 1) {
            out.push({ from, to });
            next = m;
          }
        }
      if (next === null) return null;
      at = next;
    }
    return out;
  }
  // Twelve rings: A* as scatterSearch, keeping each spread's parent move.
  const h = boundFor(n);
  const g = new Map<number, number>([[code, 0]]);
  const parent = new Map<number, number>();
  const buckets: number[][] = [];
  buckets[h(code)] = [code];
  const top = new Int8Array(POSTS);
  let expanded = 0;
  for (let f = h(code); f < 4 * 255; f++) {
    const bucket = buckets[f];
    if (!bucket) continue;
    while (bucket.length) {
      const at = bucket.pop()!;
      const gc = g.get(at)!;
      if (gc + h(at) !== f) continue;
      if (at === 0) {
        let c = 0;
        while (c !== code) {
          const p = parent.get(c)!;
          const disc = (() => {
            for (let d = 1; d <= n; d++) if (((p >>> (2 * (d - 1))) & 3) !== ((c >>> (2 * (d - 1))) & 3)) return d;
            return 0;
          })();
          out.unshift({ from: (p >>> (2 * (disc - 1))) & 3, to: (c >>> (2 * (disc - 1))) & 3 });
          c = p;
        }
        return out;
      }
      if (++expanded > SCATTER_SEARCH_BUDGET) return null;
      topsOf(at, n, top);
      for (let from = 0; from < POSTS; from++) {
        const disc = top[from]!;
        if (!disc) continue;
        const step = 2 ** (2 * (disc - 1));
        for (let to = 0; to < POSTS; to++) {
          if (to === from) continue;
          const onTop = top[to]!;
          if (onTop && onTop < disc) continue;
          const moved = at + (to - from) * step;
          const og = g.get(moved);
          if (og !== undefined && og <= gc + 1) continue;
          g.set(moved, gc + 1);
          parent.set(moved, at);
          (buckets[gc + 1 + h(moved)] ??= []).push(moved);
        }
      }
    }
  }
  return null;
}
