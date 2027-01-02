/**
 * One Bolt's levels as plain data (boltRev 1, 27 Dec 2026; docs/arcade-standard/onebolt.md), kept out of the sim so the
 * levels registry (gameLevels.ts) reads them without loading it. No import of game code.
 *
 * Each level asks for one more skill. The bolt's speed and turn are the same on Normal, Hard and Expert:
 *
 * | Level  | What is new                                                                              |
 * | Easy   | steer, and strike one dome; the aim line shows where a strike would go                   |
 * | Normal | rubber posts, robots on patrol, two domes, a short aim line                              |
 * | Hard   | half of each dome is steel, so a strike has to come in from the glass side; no aim line  |
 * | Expert | the steel turns, so the strike has to be timed too; the most robots and the least charge |
 */
import type { Level } from "@/lib/levels/levels";

export interface OneboltLevel {
  /** Robots in each hall, in order. */
  halls: readonly number[];
  /** The most domes and posts a hall has (it works up to them). */
  domes: number;
  posts: number;
  /** Robots on patrol, of every hundred that have no dome. */
  patrol: number;
  /** Half of each dome is steel; its turn, 65536ths of a turn a tick (0 stands still). */
  steel: boolean;
  steelTurn: number;
  /** Ticks a full charge lasts with nothing hit. */
  keep: number;
  /** The bolt's first speed and what each robot adds, 1/256 px a tick; its turn, 65536ths a tick. */
  speed: number;
  gain: number;
  turn: number;
  /** Bolts to spare for the whole round. */
  spare: number;
  /** The aim line's length, px (0: none). Drawn only. */
  aim: number;
  /** Speed is full with every hall cleared by this tick (and 0 at the buzzer). */
  par: number;
}

export const ONEBOLT_LEVELS: Readonly<Record<Level, OneboltLevel>> = {
  easy: { halls: [3, 4, 5, 6, 7], domes: 1, posts: 0, patrol: 0, steel: false, steelTurn: 0, keep: 300, speed: 680, gain: 30, turn: 940, spare: 5, aim: 190, par: 28 * 60 },
  normal: { halls: [4, 5, 6, 7, 8, 10], domes: 2, posts: 2, patrol: 15, steel: false, steelTurn: 0, keep: 210, speed: 740, gain: 36, turn: 920, spare: 4, aim: 110, par: 34 * 60 },
  hard: { halls: [5, 6, 7, 8, 9, 11], domes: 3, posts: 3, patrol: 25, steel: true, steelTurn: 0, keep: 215, speed: 740, gain: 36, turn: 920, spare: 5, aim: 0, par: 40 * 60 },
  expert: { halls: [5, 7, 8, 10, 11, 13], domes: 4, posts: 4, patrol: 30, steel: true, steelTurn: 110, keep: 205, speed: 740, gain: 36, turn: 920, spare: 5, aim: 0, par: 47 * 60 },
};

/**
 * boltRev 3 (2 Jan 2027, the difficulty pass): the same four levels with enough halls to fill the clock, so the score is how many
 * robots you wire and not only how quickly the last hall goes. Each level starts on small halls and ends on its biggest.
 */
export const ONEBOLT3_LEVELS: Readonly<Record<Level, OneboltLevel>> = {
  easy: { ...ONEBOLT_LEVELS.easy, halls: [3, 4, 5, 6, 7, 8, 9, 10, 10, 10], keep: 240, par: 66 * 60 },
  normal: { ...ONEBOLT_LEVELS.normal, halls: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], keep: 150, par: 66 * 60 },
  hard: { ...ONEBOLT_LEVELS.hard, halls: [5, 6, 7, 8, 10, 11, 12, 13, 13], keep: 200, par: 66 * 60 },
  expert: { ...ONEBOLT_LEVELS.expert, halls: [5, 7, 8, 10, 11, 12, 13, 14], spare: 9, keep: 200, par: 70 * 60 },
};
