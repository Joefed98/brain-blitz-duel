/**
 * The Divide's levels on divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md) as plain data, kept out of the sim so the
 * levels registry and the level picture read them without loading it. No import of game code.
 *
 * Every number is a whole one, in the sim's own units: speeds in 1/256 world px a tick (a cell is 24 world px and a second
 * 60 ticks, so 102.4 is one cell a second), a fire's in 1/256 cell a tick (4.27 is one cell a second) and a hunter's turn as
 * the sine of its turn in one tick, × 16384 (273 is one radian a second).
 */
import type { Level } from "@/lib/levels/levels";

export interface Divide3Level {
  /** The land target, percent of the open field, and the open cells before the solid blocks are dealt. */
  target: number;
  field: number;
  /** Sparks that fly straight and bounce, and sparks that turn towards an open wire. */
  bouncers: number;
  hunters: number;
  /** How fast a spark flies before any land is claimed, and how much faster (percent) once the target is. */
  speed: number;
  rush: number;
  /** How hard a hunter turns. */
  turn: number;
  /** The patrol along your land's edge. */
  patrol: number;
  /** How long a touched wire smoulders before the fire runs (ticks), and how fast it then runs. */
  smoulder: number;
  fire: number;
  /** The biggest pocket, in cells, that puts the sparks in it out (lightning: DIVIDE3_BOLT_CAGE times as big). */
  cage: number;
  /** Solid blocks dealt. */
  blocks: number;
}

export const DIVIDE_LEVELS_V3: Readonly<Record<Level, Divide3Level>> = {
  easy: { target: 75, field: 680, bouncers: 3, hunters: 1, speed: 512, rush: 75, turn: 410, patrol: 512, smoulder: 26, fire: 77, cage: 40, blocks: 3 },
  normal: { target: 75, field: 680, bouncers: 4, hunters: 2, speed: 594, rush: 90, turn: 519, patrol: 614, smoulder: 21, fire: 98, cage: 34, blocks: 4 },
  hard: { target: 75, field: 680, bouncers: 5, hunters: 3, speed: 666, rush: 95, turn: 628, patrol: 717, smoulder: 18, fire: 115, cage: 30, blocks: 4 },
  expert: { target: 75, field: 680, bouncers: 6, hunters: 4, speed: 737, rush: 100, turn: 737, patrol: 819, smoulder: 16, fire: 132, cage: 28, blocks: 5 },
};
