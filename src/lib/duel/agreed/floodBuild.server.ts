/**
 * Builds a two-front Colour Flood board (floodRev 4) from a seed: a painting, its exact par (floodFrontsSolve.server.ts)
 * and the tests that make the fronts matter. Boards are built by scripts/flood-agreed-bank.ts. Server only.
 */
import { FLOOD_BLOCKED } from "../flood";
import { floodCycleOrders } from "../floodWide.server";
import { saltSeed, seededRng, type SeededRng } from "../seededRng";
import { FLOOD_AGREED, FLOOD_PLAN, type FloodAgreedLevel } from "./flood";
import { FLOOD_FRONT_STEP, floodFrontStart, floodFrontsDone, floodMoveOf, floodPaint, floodRefusal, floodTouching, replayFloodFronts, type FloodFront, type FloodFrontBoard, type FloodFrontRules } from "./floodFronts";
import { floodPatches, solveFloodFronts } from "./floodFrontsSolve.server";

const BUDGET = 250_000;

export interface FloodBuilt {
  grid: number[];
  par: number;
  route: number[];
}

function paint(rng: SeededRng, level: FloodAgreedLevel): number[] {
  const L = FLOOD_AGREED.levels[level];
  const cols = FLOOD_AGREED.cols;
  const cells = cols * L.rows;
  const all = Array.from({ length: cells }, (_, i) => i);
  const near = (c: number) => [c % cols ? c - 1 : -1, c % cols < cols - 1 ? c + 1 : -1, c - cols, c + cols].filter((x) => x >= 0 && x < cells);
  const grid = all.map(() => rng.below(L.colours));
  for (let pass = 0; pass < L.smooth; pass++) for (const c of rng.shuffle(all)) if (rng.below(100) < 45) grid[c] = grid[rng.pick(near(c))]!;
  const connected = () => {
    const seen = new Set([0]);
    for (const c of seen) for (const n of near(c)) if (grid[n] !== FLOOD_BLOCKED) seen.add(n);
    return seen.size === grid.filter((v) => v !== FLOOD_BLOCKED).length;
  };
  let left = L.stones;
  for (const c of rng.shuffle(all)) {
    if (!left) break;
    const [row, col] = [Math.floor(c / cols), c % cols];
    if (row + col < 3 || L.rows - 1 - row + cols - 1 - col < 3) continue;
    const kept = grid[c]!;
    grid[c] = FLOOD_BLOCKED;
    if (connected()) left--;
    else grid[c] = kept;
  }
  return grid;
}

/** The biggest gain at every step, either front, joining when it can: the moves it takes, up to `most`. */
export function floodGreedy(grid: readonly number[], cols: number, colours: number, rules: FloodFrontRules, most: number): number {
  let b = floodFrontStart(grid, cols);
  for (let n = 0; n < most; n++) {
    if (floodFrontsDone(b)) return n;
    let best = b;
    let score = -1;
    for (const front of b.joined ? ([0] as FloodFront[]) : ([0, 1] as FloodFront[]))
      for (let c = 0; c < colours; c++) {
        if (floodRefusal(b, cols, rules, front, c)) continue;
        const next = floodPaint(b, cols, rules, front, c);
        const s = next.owner.reduce((k, o) => k + (o ? 1 : 0), 0) + (next.joined && !b.joined ? 0.5 : 0);
        if (s > score) [best, score] = [next, s];
      }
    b = best;
  }
  return floodFrontsDone(b) ? most : Infinity;
}

const taken = (b: FloodFrontBoard) => b.owner.reduce((n, o) => n + (o ? 1 : 0), 0);
const worth = (b: FloodFrontBoard) => (floodFrontsDone(b) ? 1e6 : 0) + taken(b) + (b.joined ? 0.5 : 0);

export interface FloodBlur {
  share: number;
  next: () => number;
}

/**
 * The next paint of a player who looks `depth` paints ahead (the six best at each step) and takes the way that holds most at
 * the end of them, or null when no paint takes anything. Depth 1 is the greedy rule; `blur` misjudges each gain by up to that share.
 */
export function floodLookStep(b: FloodFrontBoard, cols: number, colours: number, rules: FloodFrontRules, depth: number, blur?: FloodBlur): { board: FloodFrontBoard; move: number } | null {
  const options = (from: FloodFrontBoard) =>
    (from.joined ? ([0] as FloodFront[]) : ([0, 1] as FloodFront[])).flatMap((front) =>
      Array.from({ length: colours }, (_, c) => c)
        .filter((c) => !floodRefusal(from, cols, rules, front, c))
        .map((c) => ({ move: floodMoveOf(front, c), board: floodPaint(from, cols, rules, front, c) }))
        .filter((n) => n.board.joined !== from.joined || taken(n.board) > taken(from)),
    );
  const ahead = (from: FloodFrontBoard, left: number): number => {
    if (floodFrontsDone(from)) return worth(from) + left * 1e5;
    if (!left) return worth(from);
    return options(from).map((o) => [worth(o.board), o.board] as const).sort((x, y) => y[0] - x[0]).slice(0, 6).reduce((best, [, o]) => Math.max(best, ahead(o, left - 1)), worth(from));
  };
  const now = worth(b);
  let best: { board: FloodFrontBoard; move: number } | null = null;
  let top = -1;
  for (const o of options(b)) {
    const v = ahead(o.board, depth - 1);
    const seen = blur ? now + (v - now) * (1 + (blur.next() * 2 - 1) * blur.share) : v;
    if (seen > top) [top, best] = [seen, o];
  }
  return best;
}

/** The moves that player takes to flood the board, or Infinity past `most`. */
export function floodLooker(grid: readonly number[], cols: number, colours: number, rules: FloodFrontRules, depth: number, most: number, blur?: FloodBlur): number {
  let b = floodFrontStart(grid, cols);
  for (let n = 0; n <= most; n++) {
    if (floodFrontsDone(b)) return n;
    const next = floodLookStep(b, cols, colours, rules, depth, blur);
    if (!next) return Infinity;
    b = next.board;
  }
  return Infinity;
}

/** True when some round of colours, repeated blindly on one front, floods the board in `limit` moves. */
export function floodCycleWins(grid: readonly number[], cols: number, colours: number, rules: FloodFrontRules, limit: number): boolean {
  return ([0, 1] as FloodFront[]).some((front) => floodCycleOrders(colours).some((order) => {
    let b = floodFrontStart(grid, cols);
    for (let i = 0, made = 0, idle = 0; made < limit && idle < order.length; i++) {
      const c = order[i % order.length]!;
      const f = b.joined ? 0 : front;
      if (floodRefusal(b, cols, rules, f, c)) {
        idle++;
        continue;
      }
      idle = 0;
      made++;
      b = floodPaint(b, cols, rules, f, c);
      if (b.joined && floodFrontsDone(b)) return true;
    }
    return false;
  }));
}

export const floodPaintOf = paint;

/** One try at a floodRev 5 board: a floodRev 4 board where greed goes wrong and looking ahead does not. */
export function buildFloodPlan(rng: SeededRng, level: FloodAgreedLevel): FloodBuilt | null {
  const L = FLOOD_AGREED.levels[level];
  const cols = FLOOD_AGREED.cols;
  const rules = { lock: L.lock, match: L.match };
  const grid = paint(rng, level);
  // The cheap plays first: par is at most the greedy rule's moves less the gap asked for.
  const gap = FLOOD_PLAN.greedy[level];
  const greedy = floodLooker(grid, cols, L.colours, rules, 1, L.par[1] + gap + 12);
  if (greedy < L.par[0] + gap) return null;
  const look = floodLooker(grid, cols, L.colours, rules, 3, L.par[1] + FLOOD_PLAN.look);
  if (look > greedy - gap + FLOOD_PLAN.look) return null;
  /** How many of `plays` greedy plays by eye, misjudging every gain by up to 40 in 100, flood the board within `moves`. */
  const byEye = (draws: SeededRng, plays: number, moves: number) =>
    Array.from({ length: plays }, () => floodLooker(grid, cols, L.colours, rules, 1, moves, { share: 0.4, next: () => draws.below(1_000_000) / 1_000_000 })).filter((n) => n <= moves).length;
  // Par is at least the looker's moves less 2 (below), so a board greed by eye beats there is not worth its proof.
  if (look < Infinity && byEye(seededRng(saltSeed(grid.reduce((h, v) => (Math.imul(h, 31) + v) >>> 0, 7), "flood-eye")), 20, look - FLOOD_PLAN.look + gap - 1) > 3) return null;
  const built = buildFlood(rng, level, grid, Math.min(L.par[1], greedy - gap, look));
  if (!built || look > built.par + FLOOD_PLAN.look) return null;
  // Judged by eye, greed still goes wrong: of ten plays at most one gets home.
  return byEye(rng, 10, built.par + gap - 1) > 1 ? null : built;
}

/** One try; null when a test fails. */
export function buildFlood(rng: SeededRng, level: FloodAgreedLevel, painted?: number[], most = Infinity): FloodBuilt | null {
  const L = FLOOD_AGREED.levels[level];
  const cols = FLOOD_AGREED.cols;
  const grid = painted ?? paint(rng, level);
  const first = floodFrontStart(grid, cols);
  if (new Set(grid.filter((v) => v !== FLOOD_BLOCKED)).size !== L.colours || first.joined || floodTouching(first, cols) || grid[0] === grid[grid.length - 1]) return null;
  if (L.narrow) {
    const edges = [...floodPatches(grid, cols, L.colours).edges.values()];
    if (edges.filter((n) => n === 1).length < L.narrow * edges.length) return null;
  }
  const rules = { lock: L.lock, match: L.match };
  const solved = solveFloodFronts(grid, cols, L.colours, rules, Math.min(L.par[1], most), BUDGET);
  if (solved.kind !== "solved" || solved.par < L.par[0]) return null;
  const { par, route } = solved;
  // Both corners play before they join.
  const joinAt = route.findIndex((_, i) => replayFloodFronts(grid, cols, rules, route.slice(0, i + 1), null).board.joined);
  const before = route.slice(0, joinAt + 1);
  if (!before.some((m) => m >= FLOOD_FRONT_STEP) || !before.some((m) => m < FLOOD_FRONT_STEP)) return null;
  // Taking the most each time misses par, and where the lock is on it costs a move against the same board without it.
  if (floodGreedy(grid, cols, L.colours, rules, par) <= par) return null;
  if (level === "easy") return { grid, par, route };
  if (!L.match) {
    const free = solveFloodFronts(grid, cols, L.colours, { lock: false, match: false }, par - 1, BUDGET);
    if (free.kind !== "solved") return null;
  }
  if (floodCycleWins(grid, cols, L.colours, rules, par + FLOOD_AGREED.cycleSpare)) return null;
  return { grid, par, route };
}
