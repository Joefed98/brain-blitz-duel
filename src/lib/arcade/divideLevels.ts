/**
 * The Divide's levels as plain data (divideRev 1, Joulz, Dec 2026; docs/arcade-standard/divide.md), kept out of the sim
 * so the levels registry (gameLevels.ts) and the level picture read them without loading the sim. No import of game
 * code. The design page (gallery #752, games/divide.md, signed round 4 on 19 Dec 2026) sets the hazards and targets:
 *
 * | Level  | Hazards                                   | Land target |
 * | Easy   | 1 slow spark on a loop                    | 55 %        |
 * | Normal | 2 sparks on loops                         | 65 %        |
 * | Hard   | 3 sparks that bounce off the walls        | 72 %        |
 * | Expert | 4 faster (2 loops, 2 bouncers) + an edge patrol on your own ground for the last 15 s | 78 % |
 *
 * Speeds are in 1/256 world px a tick (a cell is 24 world px, so 102 is about one cell a second).
 */
import type { Level } from "@/lib/levels/levels";

export interface DivideLevel {
  /** The land target, percent of the open field. */
  target: number;
  /** The open field's cells, when they aren't divideRev 1's 480. */
  field?: number;
  /** Sparks on seeded rectangular loops. */
  loops: number;
  /** Their speed range (1/256 px a tick). */
  loopSpeed: readonly [number, number];
  /** Sparks that bounce off the field's walls. */
  bouncers: number;
  bounceSpeed: readonly [number, number];
  /** The edge patrol: 0 = none, else its speed; it runs round your starting ground's inner ring from `patrolFrom`. */
  patrolSpeed: number;
  patrolFrom: number;
  /** Speed's par, ticks: the target reached by then scores Speed in full (to 0 at the buzzer). */
  par: number;
}

export const DIVIDE_LEVELS: Readonly<Record<Level, DivideLevel>> = {
  easy: { target: 55, loops: 1, loopSpeed: [250, 290], bouncers: 0, bounceSpeed: [0, 0], patrolSpeed: 0, patrolFrom: 0, par: 40 * 60 },
  normal: { target: 65, loops: 2, loopSpeed: [290, 380], bouncers: 0, bounceSpeed: [0, 0], patrolSpeed: 0, patrolFrom: 0, par: 40 * 60 },
  hard: { target: 72, loops: 0, loopSpeed: [0, 0], bouncers: 3, bounceSpeed: [330, 380], patrolSpeed: 0, patrolFrom: 0, par: 42 * 60 },
  expert: { target: 78, loops: 2, loopSpeed: [400, 460], bouncers: 2, bounceSpeed: [420, 470], patrolSpeed: 512, patrolFrom: 45 * 60, par: 45 * 60 },
};

/* ================================ divideRev 2 (22 Dec 2026) ================================ */

/**
 * divideRev 2's own table (docs/gameplay/games/divide.md; every figure on that page is agreed). It starts as divideRev 1's,
 * but on its own, so tuning it never touches a stored round. `field`: every percentage is of its 680 open cells (20 × 34).
 */
export const DIVIDE_LEVELS_V2: Readonly<Record<Level, DivideLevel>> = {
  easy: { target: 55, field: 680, loops: 1, loopSpeed: [250, 290], bouncers: 0, bounceSpeed: [0, 0], patrolSpeed: 0, patrolFrom: 0, par: 40 * 60 },
  normal: { target: 65, field: 680, loops: 2, loopSpeed: [290, 380], bouncers: 0, bounceSpeed: [0, 0], patrolSpeed: 0, patrolFrom: 0, par: 40 * 60 },
  hard: { target: 72, field: 680, loops: 0, loopSpeed: [0, 0], bouncers: 3, bounceSpeed: [330, 380], patrolSpeed: 0, patrolFrom: 0, par: 42 * 60 },
  expert: { target: 78, field: 680, loops: 2, loopSpeed: [400, 460], bouncers: 2, bounceSpeed: [420, 470], patrolSpeed: 512, patrolFrom: 45 * 60, par: 45 * 60 },
};

/**
 * What a deep capture is on divideRev 2, and the chain's window. `depth` is counted in cells from the nearest land owned when
 * the spark left, corners included (the larger of the rows and the columns between them), so neither running alongside your
 * land nor rounding a corner of it ever counts as deep. The rail counts as land one cell from the first open cell. `cells` is 5 %
 * of the 680 open cells.
 */
export const DIVIDE_DEEP = { depth: 3, cells: 34, window: 6 * 60 } as const;

export const DIVIDE_LEVEL_NAMES: Readonly<Record<Level, string>> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
