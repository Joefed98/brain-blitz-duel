/**
 * Trail on trailRev 2 (26 Dec 2026, puzzlesB.ts), server only: the boards and the deal. A bank board has exactly one path
 * with the counts it shows, more than one without them, a person-style solver inside the full-speed time (all trailRev 1's
 * proof, logicDec22/trail.server.ts) and places in its first half where only the counts choose the way. The room seed picks
 * a board and one of its eight turns, so a level deals eight times its bank.
 */
import { countPaths } from "../logicDec22/trailCount.server";
import { trailPuzzleAt, tryTrailAt, type TrailEntry } from "../logicDec22/trail.server";
import { randomBelow } from "../random";
import { saltSeed } from "../seededRng";
import { trNeighbours } from "../trail";
import type { TrailPuzzleData } from "../types";
import type { PuzzlesBLevel } from "../puzzlesB";
import { TRAIL_REV_TURNS, TRAIL_PACE_LEVELS, TRAIL_TURNS_LEVELS, trailTurned } from "./trail";
import BANK from "./trailBank.server.json";
import PACE_BANK from "./trailPaceBank.server.json";
import { levelPaceLive } from "../levelPace";

export const TRAIL_TURNS_BANK = BANK as unknown as Record<PuzzlesBLevel, TrailEntry[]>;
/** The level pace's own boards (scripts/logic-dec22-bank.ts trailPace); a level without any keeps the bank above. */
const PACE = PACE_BANK as unknown as Partial<Record<PuzzlesBLevel, TrailEntry[]>>;
const levels = () => (levelPaceLive() ? TRAIL_PACE_LEVELS : TRAIL_TURNS_LEVELS);
export const TRAIL_TURNINGS = 8;

/** Steps a search for a way on may take. */
const WAY_NODES = 200_000;

/**
 * The steps where another square than the path's own would also lead to a full path through every number, were it not for
 * the crossing counts.
 */
export function trailCountChoices(e: TrailEntry, side: number): number[] {
  const n = e.s.length;
  const fixed = new Set(e.g);
  const givenCells = new Set(e.g.map((step) => e.s[step - 1]!));
  const out: number[] = [];
  for (let k = 1; k < n; k++) {
    if (fixed.has(k + 1)) continue;
    const been = new Set(e.s.slice(0, k));
    const goesOn = (cell: number) => {
      const at = new Array<number | null>(n).fill(null);
      for (const step of e.g) at[e.s[step - 1]!] = step;
      for (let i = 0; i < k; i++) at[e.s[i]!] = i + 1;
      at[cell] = k + 1;
      return countPaths(at, side, null, 1, WAY_NODES).found > 0;
    };
    if (trNeighbours(e.s[k - 1]!, side).some((c) => c !== e.s[k] && !been.has(c) && !givenCells.has(c) && goesOn(c))) out.push(k + 1);
  }
  return out;
}

/** One try at a level's board under the caller's seeded randomness (scripts/logic-dec22-bank.ts trailB). */
export function tryTrailTurns(level: PuzzlesBLevel): TrailEntry | null {
  const l = levels()[level];
  return tryTrailAt(l, l.donor, (e) => e.c.every((n) => n <= l.mostCrossings) && trailCountChoices(e, l.size).filter((step) => step <= e.s.length / 2).length >= l.early);
}

export function trailTurnsPuzzle(level: PuzzlesBLevel, e: TrailEntry, turn: number): TrailPuzzleData {
  const l = levels()[level];
  const to = (cell: number) => trailTurned(cell, l.size, turn);
  const r: number[] = [];
  e.r.forEach((region, cell) => (r[to(cell)] = region));
  return trailPuzzleAt(l, TRAIL_REV_TURNS, { ...e, r, s: e.s.map(to) });
}

/** The old deal's other stamps stay; its board does not. */
export function dealTrailB(puzzle: TrailPuzzleData, level: PuzzlesBLevel, seed: number | undefined): TrailPuzzleData {
  const pool = levelPaceLive() && PACE[level]?.length ? PACE[level]! : TRAIL_TURNS_BANK[level];
  const pick = seed === undefined ? randomBelow(pool.length * TRAIL_TURNINGS) : saltSeed(seed, `trail:turns:${level}`) % (pool.length * TRAIL_TURNINGS);
  return { ...puzzle, ...trailTurnsPuzzle(level, pool[Math.floor(pick / TRAIL_TURNINGS)]!, pick % TRAIL_TURNINGS) };
}
