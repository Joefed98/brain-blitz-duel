/**
 * The deal layer of the Logic gameplay build (22 Dec 2026; live.ts): a game listed here is re-dealt on its new stamp, its
 * board picked from the level's proved bank by the room seed. Every score stamp the base deal carries is kept. Server only.
 */
import { randomBelow } from "../random";
import { saltSeed } from "../seededRng";
import { logicDec22Level, logicDec22Live, type LogicDec22Level } from "./live";
import { dealLamp } from "./lamp.server";
import { dealReefs } from "./bridges.server";
import { MINES_ACC_OF, MINES_BLAST_OF, MINES_RUN_TICKS, minesGeoFor } from "../../arcade/minesweeper";
import { levelPaceLive } from "../levelPace";
import { dealBox } from "./box.server";
import { dealMosaic } from "./mosaic.server";
import { dealSafeSlips } from "./safeSlips.server";
import { dealShikaku } from "./shikaku.server";
import { dealTrail } from "./trail.server";
import { dealTentsCamp } from "./tents.server";

export interface LogicDec22Context {
  level: LogicDec22Level;
  /** The entry of a bank of `size` this deal plays, from the room seed (a fresh draw without one). */
  pick(size: number): number;
}

type Redeal = (stamps: Record<string, unknown>, context: LogicDec22Context) => Record<string, unknown>;

/** Minefield: the same board on the accuracy score, and on the blast (minesRev 12–15, 2 Jan 2027) with its level's own clock. */
function dealMines(base: Record<string, unknown>): Record<string, unknown> {
  const acc = MINES_ACC_OF[base["minesRev"] as number];
  if (acc === undefined || !levelPaceLive()) return { ...base, minesRev: acc ?? base["minesRev"] };
  const rev = MINES_BLAST_OF[acc]!;
  const { timeLimitMs: _clock, ...rest } = base;
  const { runTicks } = minesGeoFor(rev);
  return { ...rest, minesRev: rev, ...(runTicks === MINES_RUN_TICKS ? {} : { timeLimitMs: (runTicks / 60) * 1000 + 3000 }) };
}

const GAMES: Partial<Record<string, Redeal>> = {
  tents: dealTentsCamp,
  lightup: dealLamp,
  trail: dealTrail,
  bridges: dealReefs,
  shikaku: dealShikaku,
  nonogram: dealMosaic,
  sudoku: dealBox,
  safe: dealSafeSlips,
  minesweeper: dealMines,
};

export function dealLogicDec22<T extends { type: string }>(puzzle: T, context?: { level?: string | undefined; bankSeed?: number | undefined }): T {
  const redeal = GAMES[puzzle.type];
  if (!redeal || !logicDec22Live()) return puzzle;
  const level = logicDec22Level(context?.level);
  const seed = context?.bankSeed;
  return redeal(puzzle as unknown as Record<string, unknown>, {
    level,
    pick: (size) => (seed === undefined ? randomBelow(size) : saltSeed(seed, `${puzzle.type}:dec22:${level}`) % size),
  }) as unknown as T;
}

/** The deal a level's bank entry `index` makes on `base` (the proofs play every one), and how many the bank holds. */
export function logicDec22Entry<T extends { type: string }>(base: T, level: LogicDec22Level, index: number): { puzzle: T; size: number } {
  let size = 0;
  const puzzle = GAMES[base.type]!(base as unknown as Record<string, unknown>, { level, pick: (n) => ((size = n), index % n) }) as unknown as T;
  return { puzzle, size };
}
