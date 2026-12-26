/**
 * Builds a two-front Colour Flood board (floodRev 4) from a seed: a painting, its exact par (floodFrontsSolve.server.ts)
 * and the tests that make the fronts matter. Boards are built by scripts/flood-agreed-bank.ts. Server only.
 */
import { FLOOD_BLOCKED } from "../flood";
import { floodCycleOrders } from "../floodWide.server";
import type { SeededRng } from "../seededRng";
import { FLOOD_AGREED, type FloodAgreedLevel } from "./flood";
import { FLOOD_FRONT_STEP, floodFrontStart, floodFrontsDone, floodPaint, floodRefusal, floodTouching, replayFloodFronts, type FloodFront, type FloodFrontRules } from "./floodFronts";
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

/** One try; null when a test fails. */
export function buildFlood(rng: SeededRng, level: FloodAgreedLevel): FloodBuilt | null {
  const L = FLOOD_AGREED.levels[level];
  const cols = FLOOD_AGREED.cols;
  const grid = paint(rng, level);
  const first = floodFrontStart(grid, cols);
  if (new Set(grid.filter((v) => v !== FLOOD_BLOCKED)).size !== L.colours || first.joined || floodTouching(first, cols) || grid[0] === grid[grid.length - 1]) return null;
  if (L.narrow) {
    const edges = [...floodPatches(grid, cols, L.colours).edges.values()];
    if (edges.filter((n) => n === 1).length < L.narrow * edges.length) return null;
  }
  const rules = { lock: L.lock, match: L.match };
  const solved = solveFloodFronts(grid, cols, L.colours, rules, L.par[1], BUDGET);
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
