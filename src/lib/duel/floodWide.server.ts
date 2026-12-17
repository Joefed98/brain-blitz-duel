/**
 * Colour Flood's 10-wide boards, server side (floodWide.ts; the Logic redesign, 14 Dec 2026): the bank builder's
 * candidate, a fast blind-cycle simulator for any width (stones included), and the deal layer.
 *
 * The layer runs last in DEAL_LAYERS on a board dealt on today's stamps (floodRev 3, depthRev 4) and swaps it for the
 * bank's board at the same index: today's Normal board is the floodRev 3 bank's board i, so the new Normal board is
 * the wide bank's board i; a Hard or Expert board is its level bank's board i. So the deal draws nothing more from the
 * room's randomness (every other round of a room deals as before), and every board still comes from the room seed.
 * Easy (already 10 × 10) and every older stamp are left exactly as they are.
 */
import bank from "./floodWideBank.server.json";
import { FLOOD_BLOCKED, floodSolved, replayFlood } from "./flood";
import { FLOOD_BANK_V3 } from "./flood.server";
import { floodLevelMinimum, placeBlocked, randomGrid } from "./floodLevels.server";
import { FLOOD_LEVEL_BANK } from "./logicLevelBanks.server";
import { FLOOD_WIDE_CYCLE_SPARE, FLOOD_WIDE_LEVELS, FLOOD_WIDE_REV, floodWideDealt, type FloodWideLevel, type FloodWideSettings } from "./floodWide";
import { FLOOD_LIMIT_REV3 } from "./moveLimits";
import { FLOOD_REV_TIGHT } from "./standard/logicRules";
import type { FloodPuzzleData, PuzzleData } from "./types";

export const FLOOD_WIDE_BANK = bank as unknown as Record<FloodWideLevel, FloodPuzzleData[]>;

/** Every blind cycling order over `colours` colours: each sequence of 2 or more distinct colours (any start). */
export function floodCycleOrders(colours: number): number[][] {
  const out: number[][] = [];
  const walk = (prefix: number[]) => {
    if (prefix.length >= 2) out.push(prefix);
    if (prefix.length === colours) return;
    for (let c = 0; c < colours; c++) if (!prefix.includes(c)) walk([...prefix, c]);
  };
  walk([]);
  return out;
}

/**
 * Taps a blind cycle needs to flood `grid` (`cols` wide; stones never flood and are never needed; a tap on the current
 * colour is ignored, as the phone and server do), or null when it has not flooded after `limit` taps. A typed-array
 * twin of replayFlood; flood-wide-check proves they agree.
 */
export function floodWideCycleTaps(grid: readonly number[], cols: number, order: readonly number[], limit: number): number | null {
  const n = grid.length;
  let open = 0;
  for (const v of grid) if (v !== FLOOD_BLOCKED) open++;
  const inRegion = new Uint8Array(n);
  const cells = new Int32Array(n);
  let count = 0;
  const add = (cell: number, colour: number) => {
    if (inRegion[cell] || grid[cell] !== colour) return;
    inRegion[cell] = 1;
    cells[count++] = cell;
  };
  const grow = (colour: number) => {
    for (let read = 0; read < count; read++) {
      const cell = cells[read]!;
      const col = cell % cols;
      if (col > 0) add(cell - 1, colour);
      if (col < cols - 1) add(cell + 1, colour);
      if (cell >= cols) add(cell - cols, colour);
      if (cell + cols < n) add(cell + cols, colour);
    }
  };
  let current = grid[0]!;
  inRegion[0] = 1;
  cells[count++] = 0;
  grow(current);
  if (count === open) return 0;
  let made = 0;
  for (let i = 0; made < limit; i++) {
    const colour = order[i % order.length]!;
    if (colour === current) continue;
    current = colour;
    made += 1;
    grow(colour);
    if (count === open) return made;
  }
  return null;
}

/** Fewest taps any blind cycling order needs within `limit`, or null when none floods the board. */
export function floodWideCycleBest(grid: readonly number[], cols: number, colours: number, limit: number): number | null {
  let best: number | null = null;
  for (const order of floodCycleOrders(colours)) {
    const taps = floodWideCycleTaps(grid, cols, order, best === null ? limit : best - 1);
    if (taps !== null) best = taps;
  }
  return best;
}

/**
 * One candidate board for a level (one painting), or null when it is rejected: kept only when its exact minimum is in
 * the level's band, the proved route floods it, and no blind cycle floods it within par + FLOOD_WIDE_CYCLE_SPARE.
 */
export function floodWideCandidate(level: FloodWideLevel): FloodPuzzleData | null {
  const s: FloodWideSettings = FLOOD_WIDE_LEVELS[level];
  const [lo, hi] = s.par;
  const grid = randomGrid(s.cols, s.rows, s.colours, s.smooth);
  if (s.blocked && !placeBlocked(grid, s.cols, s.rows, s.blocked)) return null;
  // Cheap reject first: a cycle that floods within the band's lowest par + the spare beats every kept par.
  const quick = floodWideCycleBest(grid, s.cols, s.colours, hi + FLOOD_WIDE_CYCLE_SPARE);
  if (quick !== null && quick <= lo + FLOOD_WIDE_CYCLE_SPARE) return null;
  const solved = floodLevelMinimum(grid, s.cols, hi);
  if (!solved || solved.par < lo || solved.par > hi) return null;
  if (quick !== null && quick <= solved.par + FLOOD_WIDE_CYCLE_SPARE) return null;
  const replay = replayFlood(grid, solved.solution, s.cols, null, s.colours);
  if (!replay.solved || replay.moves !== solved.par) return null;
  return { type: "flood", grid, par: solved.par, solution: solved.solution, cols: s.cols, colours: s.colours };
}

/** Today's board's place in its bank, by its grid (built once). */
const indexOf = (() => {
  let maps: Record<FloodWideLevel, Map<string, number>> | null = null;
  return (level: FloodWideLevel, grid: readonly number[]): number | null => {
    maps ??= {
      normal: new Map(FLOOD_BANK_V3.map((p, i) => [p.grid.join(","), i])),
      hard: new Map(FLOOD_LEVEL_BANK.hard.map((p, i) => [p.grid.join(","), i])),
      expert: new Map(FLOOD_LEVEL_BANK.expert.map((p, i) => [p.grid.join(","), i])),
    };
    return maps[level].get(grid.join(",")) ?? null;
  };
})();

/** Which level today's dealt board is, by its shape (Easy and anything else: none). */
function levelOfToday(p: FloodPuzzleData): FloodWideLevel | null {
  if (p.cols === undefined && p.grid.length === 196) return "normal";
  if (p.cols === 12) return "hard";
  if (p.cols === 14) return "expert";
  return null;
}

/** A 10-wide board for this level from the bank (the index wraps), with today's stamps and the new limit. */
export function floodWideBoard(level: FloodWideLevel, index: number, stamps: FloodPuzzleData): FloodPuzzleData {
  const pool = FLOOD_WIDE_BANK[level];
  if (!pool?.length) throw new Error(`Colour Flood ${level} wide bank is empty (bun scripts/flood-wide-bank.ts)`);
  const board = pool[((index % pool.length) + pool.length) % pool.length]!;
  const s = FLOOD_WIDE_LEVELS[level];
  return {
    ...stamps,
    grid: [...board.grid],
    par: board.par,
    solution: [...(board.solution ?? [])],
    cols: s.cols,
    colours: s.colours,
    moveSpare: s.spare,
    moveLimit: Math.max(1, board.par) + s.spare,
    ...(level === "normal" ? {} : { timeLimitMs: s.timeMs }),
    floodWideRev: FLOOD_WIDE_REV,
  };
}

/** A small stable hash of a grid (the index when a board is somehow not found in today's bank). */
function gridHash(grid: readonly number[]): number {
  let h = 2166136261;
  for (const v of grid) h = Math.imul(h ^ (v + 1), 16777619) >>> 0;
  return h;
}

/** The deal layer (DEAL_LAYERS, last): today's Normal, Hard and Expert boards become the 10-wide boards. */
export function dealFloodWide(puzzle: PuzzleData): PuzzleData {
  if (puzzle.type !== "flood" || !floodWideDealt()) return puzzle;
  const p = puzzle as FloodPuzzleData;
  if (p.floodRev !== FLOOD_LIMIT_REV3 || p.depthRev !== FLOOD_REV_TIGHT || floodSolved(p.grid)) return puzzle;
  const level = levelOfToday(p);
  if (!level) return puzzle;
  const index = indexOf(level, p.grid) ?? gridHash(p.grid);
  return floodWideBoard(level, index, p);
}
