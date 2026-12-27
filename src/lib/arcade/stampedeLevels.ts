/**
 * Stampede's levels as plain data (stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md), kept out of the sim so
 * the levels registry reads them without loading it. The pace hardly rises, and every level shows how many run at each gate:
 * a harder level stops telling you what they would make, puts a saw or mob right behind the gate the crowd wants, moves the
 * line between the gates, puts three gates side by side (only a fanned squad reaches both outside ones) and asks each wall
 * for more of what the best splits bring. Trial values for Joe's tuning; changing one is a new stamp.
 */
import type { Level } from "@/lib/levels/levels";

export interface StampedeLevel {
  /** Gates before each wall. */
  gates: readonly [number, number, number];
  /** Road a tick (1/256 px). */
  speed: number;
  /** What a multiply gate may be. */
  times: readonly number[];
  /** 2: what you would come out with, over how many go through each gate (which every level shows). 1: the counts alone. */
  help: 1 | 2;
  /** In a hundred: a saw or a mob in the gap, one right behind the gate, a line that slides or stands well off centre, three gates side by side. */
  traps: number;
  near: number;
  slide: number;
  aside: number;
  triple: number;
  /** Each wall's number, in hundredths of the way from taking the better gate every time to splitting every gate best (under 0: easier than that). */
  wall: readonly [number, number, number];
}

export const STAMPEDE_LEVELS: Readonly<Record<Level, StampedeLevel>> = {
  easy: { gates: [5, 5, 5], speed: 768, times: [2], help: 2, traps: 45, near: 0, slide: 0, aside: 0, triple: 0, wall: [-25, -20, -10] },
  normal: { gates: [5, 6, 6], speed: 832, times: [2, 2, 3], help: 1, traps: 60, near: 25, slide: 0, aside: 25, triple: 0, wall: [-5, 5, 20] },
  hard: { gates: [6, 6, 7], speed: 896, times: [2, 3], help: 1, traps: 75, near: 35, slide: 25, aside: 40, triple: 25, wall: [10, 20, 35] },
  expert: { gates: [6, 7, 7], speed: 944, times: [2, 3, 4], help: 1, traps: 92, near: 45, slide: 40, aside: 50, triple: 40, wall: [20, 35, 50] },
};
