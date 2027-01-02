/**
 * Circuit Duel's common ground: the board, a tile's sides and turns, the seeded hash, the shape of a run's state and the two
 * inputs, shared by every stamp (circuit.ts holds circuitRev 1 and 2, circuit3.ts circuitRev 3). Moved out of circuit.ts
 * unchanged on 1 Jan 2027, so the two sims can share it without importing each other. Integer maths only.
 */
import { hashInts } from "./cards/cards";
import type { CircuitLevel } from "./circuitLevels";

export const CT_COLS = 6;
export const CT_ROWS = 8;
export const CT_CELLS = CT_COLS * CT_ROWS;
/** 75 s. */
export const CT_RUN_TICKS = 75 * 60;

/** Sides as bits (a tile's mask holds the sides its wire reaches). */
export const CT_N = 1;
export const CT_E = 2;
export const CT_S = 4;
export const CT_W = 8;
export const CT_CROSS = 15;
export const CT_SIDES = [CT_N, CT_E, CT_S, CT_W] as const;
/** A straight and a corner at turn 0. */
export const CT_STRAIGHT = CT_N | CT_S;
export const CT_CORNER = CT_N | CT_E;

export const CT_DX: Readonly<Record<number, number>> = { 1: 0, 2: 1, 4: 0, 8: -1 };
export const CT_DY: Readonly<Record<number, number>> = { 1: -1, 2: 0, 4: 1, 8: 0 };
export const CT_OPP: Readonly<Record<number, number>> = { 1: 4, 2: 8, 4: 1, 8: 2 };

/** One tile of progress for the pulse. */
export const CT_P_ONE = 65_536;
/** Overdrive: the pulse's speed × 19 ÷ 10. */
export const CT_OD_NUM = 19;
export const CT_OD_DEN = 10;

export const CT_INPUT_TURN = 1;
export const CT_INPUT_OVERDRIVE = 2;

/** Why a pulse burnt out (display and the reveal). */
export const CT_BURN_SOURCE = 1;
export const CT_BURN_EDGE = 2;
export const CT_BURN_DEAD_END = 3;

/* ================================ Tiles ================================ */

/** A mask turned a quarter clockwise. */
export function ctRotate(m: number): number {
  return ((m << 1) | (m >> 3)) & 15;
}

/** The side the pulse leaves by, entering a tile of mask `m` by side `from` (a cross runs straight through). */
export function ctExitFor(m: number, from: number): number {
  if (m === CT_CROSS) return CT_OPP[from]!;
  return m & ~from & 15;
}

/** Whether a tile of mask `m` takes a pulse coming in by side `from`. */
export function ctAccepts(m: number, from: number): boolean {
  return (m & from) !== 0;
}

/** A well-mixed hash of whole numbers (FNV-1a, then murmur3's finaliser so neighbouring cells don't look alike). */
export function ctHash(values: readonly number[]): number {
  let h = hashInts(values);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Whether a cell is on the board's rim (its outer ring). */
export function ctOnRim(x: number, y: number): boolean {
  return x === 0 || y === 0 || x === CT_COLS - 1 || y === CT_ROWS - 1;
}

/* ================================ State ================================ */

export interface CtSource {
  x: number;
  y: number;
  /** The side of the cell the source sits on (the pulse comes in by it). */
  side: number;
  /** Which source this is (0 the first). */
  k: number;
}

export interface CtPulse {
  x: number;
  y: number;
  /** The side it came in by, and the side it leaves by (fixed as it entered). */
  from: number;
  to: number;
  /** Its way through the tile, 0…CT_P_ONE. */
  p: number;
}

export interface CtState {
  rev: number;
  seed: number;
  /** The level's index (0 Easy, 1 Normal, 2 Hard, 3 Expert) and its settings. */
  level: number;
  lv: CircuitLevel;
  tick: number;
  /** Each cell's wire mask, row by row from the top. */
  grid: number[];
  /** The tick the pulse first ran through each cell's tile (−1: fresh). */
  spent: number[];
  /** Each cell's tile number (k): 0 the first board's, then one more each replacement. */
  gen: number[];
  /** Display only (never read by the rules): the tick each cell was last turned, and its tile last laid (−1 never). */
  turned: number[];
  laid: number[];
  pulse: CtPulse | null;
  src: CtSource;
  /** Ticks until the waiting source releases the pulse (0 while a pulse runs). */
  wait: number;
  sparks: number;
  burns: number;
  /** Fresh tiles run, those run in overdrive, and loops back over used wire. */
  fresh: number;
  odFresh: number;
  loops: number;
  streak: number;
  best: number;
  /** Overdrive held (1) or not (0), and the ticks it was held with a pulse running. */
  od: number;
  odTicks: number;
  /** Turns refused (the pulse's own tile). */
  refused: number;
  /** 1 once any input was made. */
  acted: number;
  /** 0 running, 1 the buzzer, 2 the last spark burnt out. */
  ended: number;
  endTick: number;
  /** The last burn-out (display and the reveal): its tick (−1 none), cell and why (CT_BURN_*). */
  burnTick: number;
  burnX: number;
  burnY: number;
  burnCause: number;
  /** The tick the last fresh tile was run (display). */
  freshTick: number;
}

export const ctIndex = (x: number, y: number) => y * CT_COLS + x;
export const ctOnBoard = (x: number, y: number) => x >= 0 && y >= 0 && x < CT_COLS && y < CT_ROWS;
