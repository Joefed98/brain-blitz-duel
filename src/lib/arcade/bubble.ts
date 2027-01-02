/**
 * Bubble Pop — an arcade game on the shared engine.
 *
 * The hanging field and the whole 120-bubble queue are built from the seed at
 * init, so everyone shoots the same colours at the same field. Shots arrive as
 * the shared drag-aim release (kind 2, a = vx, b = vy) and the flight, the
 * sticking cell, the pops and the drops are all integer arithmetic.
 *
 * bubbleRev 2 (stamped on the puzzle) places special bubbles in the same fixed
 * queue, at seeded slots, replacing those slots' colours (every other queue
 * entry and the field are unchanged):
 *  - Joker (BUB_JOKER): matches whatever colour it touches. It joins every
 *    touching colour group and pops each one that reaches three with it; if none
 *    does, it stays as the colour of the biggest group it touches.
 *  - Bomb (BUB_BOMB): bursts where it lands, clearing every bubble within two
 *    cells.
 *  - Torpedo (BUB_LINE): clears the whole row it lands in.
 * Specials never stay on the field and never appear in it at the start.
 *
 * bubbleRev 4 (BUB_REV_TORPEDO, Tuning F) changes only the Torpedo: it never
 * lands. It flies like any shot (same aim, speed and wall bounces) and, once it
 * touches the field, keeps going in the direction it points, destroying each
 * bubble it touches (the same contact distance a shot sticks at) until it has
 * destroyed BUB_TORPEDO_HITS bubbles, reaches the top row's line or empties
 * the field. Then bubbles no longer held from the top drop, as after any pop.
 */

import {
  clampInt,
  finishScore,
  inputRange,
  rngBelow,
  setLength,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { speedBonusCurve } from "../duel/speedPar";
import { stdEach, stdLine, stdPart, stdRoundOnce, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { ocExtraOf, withOvercharge, type OcWindow } from "./overcharge";
import { bandStrictGame, bandStrict, bandRetarget, bandTargetGame, bandCurveOf, bandCurve, bandInit, bandPoints, bandTop, bandScoreOf, bandStep, bandTotal, BAND_FINISH_BONUS, type BandFields, type BandParts } from "./scoreBands";

/* ============================== Constants ============================== */

export const BUB_WORLD_W = 390;
export const BUB_WORLD_H = 620;
export const BUB_HUD_H = 64;

export const BUB_RUN_SECONDS = 90;
export const BUB_RUN_TICKS = BUB_RUN_SECONDS * TICKS_PER_SECOND;

/** The same drag-aim release kind Bullseye uses. */
export const BUB_INPUT_SHOT = 2;

export const BUB_D = 34;
export const BUB_R = 17;
export const BUB_COLS = 10;
export const BUB_MAX_ROWS = 18;
export const BUB_START_ROWS = 7;
export const BUB_COLOUR_COUNT = 5;
/**
 * The sixth colour's value (bubbleRev 12's Expert level only): 6, 7 and 8 are the specials and 9 the chest, so the
 * sixth colour is 10. Every other reef holds colours 1…5 only.
 */
export const BUB_SIXTH = 10;
/** Every colour value, in order (the sixth last). */
export const BUB_ALL_COLOURS: readonly number[] = [1, 2, 3, 4, 5, BUB_SIXTH];
/** The colour value for colour index i (0…5): 1…5, then BUB_SIXTH. */
export function bubColourValue(i: number): number {
  return i < BUB_COLOUR_COUNT ? i + 1 : BUB_SIXTH;
}
/** Whether a grid or queue value is a colour (not empty, a special or a chest). */
export function bubIsColour(v: number): boolean {
  return (v >= 1 && v <= BUB_COLOUR_COUNT) || v === BUB_SIXTH;
}
/** A level's reef (bubbleRev 12, stage 3): its colour count and exact bubble count (chests included). */
export interface BubReefLook {
  colours: number;
  count: number;
}
/** Rows a reef of `count` bubbles spans (rows of 10 and 9 alternating, the last part-filled). */
export function bubReefRows(count: number): number {
  let rows = 0;
  for (let left = count; left > 0; rows++) left -= rows % 2 === 0 ? BUB_COLS : BUB_COLS - 1;
  return rows;
}
/** Full rows in a reef of `count` bubbles. */
export function bubReefFullRows(count: number): number {
  let rows = 0;
  for (let left = count; left >= (rows % 2 === 0 ? BUB_COLS : BUB_COLS - 1); rows++) left -= rows % 2 === 0 ? BUB_COLS : BUB_COLS - 1;
  return rows;
}

/** Rows are packed hex-style: 29 px apart, odd rows shifted half a bubble. */
export const BUB_ROW_H = 29;
export const BUB_LEFT = (BUB_WORLD_W - BUB_COLS * BUB_D) / 2;
export const BUB_TOP = BUB_HUD_H + 8;
export const BUB_WALL = BUB_LEFT;

export const BUB_SHOOTER_X = BUB_WORLD_W / 2;
export const BUB_SHOOTER_Y = 560;
export const BUB_SHOOTER_LINE = BUB_SHOOTER_Y - BUB_R;

/** Flight speed, in 1/256 px a tick: 6 px a tick. */
export const BUB_SPEED = 1536;
/** Aim payload bound, matching the shared drag-aim launch scale. */
export const BUB_V_MAX = 4096;

export const BUB_QUEUE = 120;
export const BUB_DESCEND_EVERY = 8;
export const BUB_MIN_GROUP = 3;

/** Par: popped + 2 x dropped = 90. */
/** Cleared = 130 + round(20 × ticks left ÷ run); otherwise round(130 × bubbles removed ÷ bubbles at start), 0…130. */

/** Rule revision stamped on new rounds (puzzle.bubbleRev); absent = original rules. */
export const BUB_REV = 2;
/** Special queue values (bubbleRev 2); colours stay 1…5. */
export const BUB_JOKER = 6;
export const BUB_BOMB = 7;
export const BUB_LINE = 8;
/** One Joker in each block of 15 shots, from shot 6; one Bomb and one Torpedo in each block of 60. */
export const BUB_JOKER_BLOCK = 15;
export const BUB_SPECIAL_BLOCK = 60;
export const BUB_SPECIAL_FROM = 5;
/** A Bomb clears every bubble within this many hex steps of where it lands (its neighbours). */
export const BUB_BOMB_RADIUS = 1;
/**
 * bubbleRev 2 rebalance: a part-cleared field scores up to this share instead of
 * 130 (a full clear still scores 130 + speed). Specials clear far more bubbles;
 * a full-knowledge shot bot averaged 72 on the original rules, 105+ on rev 2 at
 * 130, and 78 at 100 (scripts/arcade-batch2-check.ts measures it).
 */
export const BUB_V2_PARTIAL = 100;
/** The most a part-cleared rev-2 field can score (one bubble left on the fixed-size field). */
export const BUB_V2_PARTIAL_MAX = 99;

export function bubIsSpecial(value: number): boolean {
  return value === BUB_JOKER || value === BUB_BOMB || value === BUB_LINE;
}

export const BUB_INPUT_RANGES: readonly InputRange[] = [
  inputRange(BUB_INPUT_SHOT, [-BUB_V_MAX, BUB_V_MAX], [-BUB_V_MAX, 0]),
];

/** How many cells a row holds: odd rows are shifted and hold one fewer. */
export function bubRowCols(row: number): number {
  return row % 2 === 0 ? BUB_COLS : BUB_COLS - 1;
}

export function bubCellX(row: number, col: number): number {
  return BUB_LEFT + BUB_R + col * BUB_D + (row % 2 === 0 ? 0 : BUB_R);
}

export function bubCellY(row: number, descents: number): number {
  return BUB_TOP + BUB_R + (row + descents) * BUB_ROW_H;
}

/* ================================ State ================================ */

export interface BubState extends BandFields {
  danger?: number;
  tick: number;
  /** bubbleRev 13 (Overcharge, stage 12 O3): the run's seeded window and the bubbles it added once more (overcharge.ts). */
  oc?: OcWindow;
  ocExtra?: number;
  rng: number;
  /** BUB_MAX_ROWS × BUB_COLS, 0 empty, otherwise a colour 1…5. */
  grid: number[];
  queue: number[];
  queueAt: number;
  descents: number;
  shots: number;
  popped: number;
  dropped: number;
  /** The bubble in flight, in 1/256 px; colour 0 means nothing is flying. */
  flightColour: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  cleared: boolean;
  dead: boolean;
  endedTick: number;
  /** Bubbles on the field at the start of the run. */
  startCount: number;
  /** bubbleRev 2 only; absent on unstamped rounds. */
  rev?: number;
  /** Specials that went off: Jokers that popped something, Bombs and Torpedoes that cleared something. */
  jokers?: number;
  bombs?: number;
  lines?: number;
  /** The last special's landing cell and what it cleared, for the art only. */
  lastSpecial?: number;
  lastSpecialCell?: number;
  lastSpecialCleared?: number;
  /** bubbleRev 4 only (absent otherwise): the torpedo rule revision, and bubbles the torpedo in flight has destroyed so far. */
  lineRev?: number;
  drilled?: number;
  /** bubbleRev 5 only (taller worlds batch 2): the tank's height in px (BUB_TALL_H). Absent = BUB_WORLD_H. */
  worldH?: number;
  /**
   * bubbleRev 8 only (absent otherwise): the deeper reef's mark, treasure chests dropped, bank shots (a shot
   * off a wall that removed bubbles), combo shots (each back-to-back removing shot after the first), the pop
   * streak now and at best, the shot in flight's wall bounces, and the removed count when it was fired.
   */
  reef?: number;
  /** bubbleRev 9: base units credit a quarter of the bubbles burst or dropped (bubbleReefParts). */
  credit?: number;
  /** bubbleRev 10 only (phone notes, 27 Oct 2026): the mine's blast radius in hex rings (BUB_V10_BOMB_RADIUS). Absent = BUB_BOMB_RADIUS. */
  bombR?: number;
  /**
   * bubbleRev 11 only (the arcade scoring standard, 29 Oct 2026): the mine pops this many bubbles, those nearest
   * where it lands (BUB_V11_MINE_POPS), and `std` marks a state scored on the standard (BUB_V11_STD_SPEC).
   */
  minePops?: number;
  std?: number;
  chests?: number;
  banks?: number;
  combos?: number;
  streak?: number;
  bestStreak?: number;
  bounce?: number;
  shotBase?: number;
  /** bubbleRev 12 only (absent otherwise): the fast-shot rule's mark, and the shot in flight's extra flight steps a tick (0–2). */
  fast?: number;
  /**
   * bubbleRev 12's levels only (stage 3; absent at Normal, which is today's game exactly): the level's code
   * (BUB_LEVEL_CODE), the shots between descents, the colour count (3–6), and the aim trail's reach (display only,
   * outside the checksum: 2 two bounces, 1 one bounce, 0 a short trail).
   */
  lv?: number;
  every?: number;
  colours?: number;
  trail?: number;
  /** A level's bank shots for the full bank-shot part (scoring only; Normal: 30, BUB_V11_BANK_PER × BUB_V11_BANK_MAX). */
  banksFull?: number;
  /** A level's bubbles cleared for the full core (scoring only; Normal: the whole reef). */
  coreFull?: number;
  /** A level's ticks left at the clear for the full speed part (scoring only; Normal: half the clock). */
  speedFullLeft?: number;
  boost?: number;
  /**
   * bubbleRev 16 only (coral roots; absent otherwise): the ceiling cells whose coral root still stands, a mark beside each
   * cell that holds one of the reef's own bubbles, how many of those the reef began with and how many have gone (chests
   * apart), and the times the loaded bubble was swapped.
   */
  roots?: number[];
  orig?: number[];
  origTotal?: number;
  origCleared?: number;
  swaps?: number;
  /**
   * bubbleRev 17 only (the earned shots; absent otherwise): what each seat of the chamber holds (Joker, Mine, Torpedo: 0 or
   * 1), the matches in a row and the chests towards the next, the earned shot in the gun (1 to 3, 0 none), the ticks the gun
   * still waits while a cluster swings, the cells a Torpedo in flight has gone through, and the run's own counts.
   */
  seats?: number[];
  run?: number;
  pair?: number;
  arm?: number;
  busy?: number;
  hits?: number[];
  specials?: number;
  earned?: number;
  swung?: number;
  chained?: number;
  /** What the last shot did, for the drawing alone: the sim never reads it back and it is in no checksum. */
  last?: BubLastShot;
}

function cellIndex(row: number, col: number): number {
  return row * BUB_COLS + col;
}

function init(seed: number, startRows = BUB_START_ROWS, maxRows = BUB_MAX_ROWS, look?: BubReefLook): BubState {
  let rng = seed | 0;
  const grid = new Array<number>(maxRows * BUB_COLS).fill(0);
  // Levels (bubbleRev 12, stage 3): `look` sets the colour count and the reef's exact bubble count (the last row
  // part-filled, centred). Without it (every revision and Normal) the draws are exactly as before.
  const colours = look?.colours ?? BUB_COLOUR_COUNT;
  let placedSoFar = 0;
  for (let row = 0; row < startRows; row++) {
    const cols = bubRowCols(row);
    const placed = look ? Math.max(0, Math.min(cols, look.count - placedSoFar)) : cols;
    const from = look ? Math.floor((cols - placed) / 2) : 0;
    placedSoFar += placed;
    for (let col = from; col < from + placed; col++) {
      const draw = rngBelow(rng, colours);
      rng = draw.state;
      const index = cellIndex(row, col);
      // Try every colour deterministically; accepting only groups of at most five
      // also catches a new bubble joining several previously separate groups.
      for (let offset = 0; offset < colours; offset++) {
        grid[index] = bubColourValue((draw.value + offset) % colours);
        if (colourGroup(grid, index).length <= 5) break;
      }
    }
  }
  const queue: number[] = [];
  for (let index = 0; index < BUB_QUEUE; index++) {
    const draw = rngBelow(rng, colours);
    rng = draw.state;
    queue.push(bubColourValue(draw.value));
  }
  return {
    tick: 0,
    rng,
    grid,
    queue,
    queueAt: 0,
    descents: 0,
    shots: 0,
    popped: 0,
    dropped: 0,
    flightColour: 0,
    x: BUB_SHOOTER_X * 256,
    y: BUB_SHOOTER_Y * 256,
    vx: 0,
    vy: 0,
    cleared: false,
    dead: false,
    endedTick: 0,
    startCount: grid.filter((cell) => cell !== 0).length,
  };
}

/**
 * bubbleRev 2: the original field and queue, then special slots drawn from the
 * PRNG continuing after the queue. Slots are distinct and every block gets one.
 * bubbleRev 3 (score bands) draws the same way with rarer specials: one Joker
 * in each block of BUB_V3_JOKER_BLOCK shots and a single mine or torpedo (its
 * kind drawn too) in the first BUB_SPECIAL_BLOCK shots.
 */
function initRev2(seed: number, v3 = false, reef = false, look?: BubReefLook): BubState {
  // bubbleRev 8: the deeper reef starts with BUB_V8_START_ROWS rows in a BUB_V8_ROWS-row field.
  // A level's reef (bubbleRev 12, stage 3) fills the rows its bubble count needs.
  const base = reef ? (look ? init(seed, bubReefRows(look.count), BUB_V8_ROWS, look) : init(seed, BUB_V8_START_ROWS, BUB_V8_ROWS)) : init(seed);
  let rng = base.rng;
  const queue = [...base.queue];
  const used = new Set<number>();
  const place = (value: number, from: number, to: number) => {
    for (let guard = 0; guard < 64; guard++) {
      const drawn = rngBelow(rng, to - from);
      rng = drawn.state;
      const slot = from + drawn.value;
      if (used.has(slot)) continue;
      used.add(slot);
      queue[slot] = value;
      return;
    }
  };
  if (v3) {
    for (let from = BUB_SPECIAL_FROM; from < BUB_QUEUE; from += BUB_V3_JOKER_BLOCK) {
      place(BUB_JOKER, from, Math.min(BUB_QUEUE, from + BUB_V3_JOKER_BLOCK));
    }
    const kind = rngBelow(rng, 2);
    rng = kind.state;
    place(kind.value === 0 ? BUB_BOMB : BUB_LINE, BUB_SPECIAL_FROM, BUB_SPECIAL_FROM + BUB_SPECIAL_BLOCK);
  }
  for (let from = BUB_SPECIAL_FROM; !v3 && from < BUB_QUEUE; from += BUB_JOKER_BLOCK) {
    place(BUB_JOKER, from, Math.min(BUB_QUEUE, from + BUB_JOKER_BLOCK));
  }
  for (let from = BUB_SPECIAL_FROM; !v3 && from < BUB_QUEUE; from += BUB_SPECIAL_BLOCK) {
    const to = Math.min(BUB_QUEUE, from + BUB_SPECIAL_BLOCK);
    place(BUB_BOMB, from, to);
    place(BUB_LINE, from, to);
  }
  return {
    ...base,
    rng,
    queue,
    rev: BUB_REV,
    jokers: 0,
    bombs: 0,
    lines: 0,
    lastSpecial: 0,
    lastSpecialCell: -1,
    lastSpecialCleared: 0,
  };
}

/** Cells within `radius` hex steps of a cell, the cell included. */
function hexArea(start: number, radius: number, rows = BUB_MAX_ROWS): number[] {
  const seen = new Set<number>([start]);
  let frontier = [start];
  for (let ring = 0; ring < radius; ring++) {
    const next: number[] = [];
    for (const index of frontier) {
      for (const [nr, nc] of neighbours(Math.floor(index / BUB_COLS), index % BUB_COLS)) {
        if (!inGrid(nr, nc, rows)) continue;
        const cell = cellIndex(nr, nc);
        if (seen.has(cell)) continue;
        seen.add(cell);
        next.push(cell);
      }
    }
    frontier = next;
  }
  return [...seen].sort((a, b) => a - b);
}

/**
 * bubbleRev 2: a special has just landed on `landed` (grid holds its value).
 * Returns the cells it clears (field bubbles only; the special itself is never
 * counted) and the colour a Joker keeps if it pops nothing (0 = removed).
 */
function resolveSpecial(grid: number[], landed: number, kind: number, bombRadius = BUB_BOMB_RADIUS): { cleared: number[]; keep: number } {
  const row = Math.floor(landed / BUB_COLS);
  if (kind === BUB_BOMB) {
    return { cleared: hexArea(landed, bombRadius, bubRowsOf(grid)).filter((i) => i !== landed && grid[i]! > 0), keep: 0 };
  }
  if (kind === BUB_LINE) {
    const cleared: number[] = [];
    for (let col = 0; col < bubRowCols(row); col++) {
      const i = cellIndex(row, col);
      if (i !== landed && grid[i]! > 0) cleared.push(i);
    }
    return { cleared, keep: 0 };
  }
  // Joker: try every colour it touches, in colour order.
  const touching = new Set<number>();
  for (const [nr, nc] of neighbours(row, landed % BUB_COLS)) {
    if (!inGrid(nr, nc, bubRowsOf(grid))) continue;
    const v = grid[cellIndex(nr, nc)]!;
    if (bubIsColour(v)) touching.add(v);
  }
  const popped = new Set<number>();
  let keep = 0;
  let keepSize = 0;
  // In colour order; the sixth colour (BUB_SIXTH, Expert only) last, so a five-colour reef resolves exactly as before.
  for (const colour of BUB_ALL_COLOURS) {
    if (!touching.has(colour)) continue;
    grid[landed] = colour;
    const group = colourGroup(grid, landed);
    if (group.length >= BUB_MIN_GROUP) for (const i of group) if (i !== landed) popped.add(i);
    if (group.length > keepSize) {
      keep = colour;
      keepSize = group.length;
    }
  }
  grid[landed] = kind;
  return { cleared: [...popped].sort((a, b) => a - b), keep: popped.size > 0 ? 0 : keep };
}

function isOver(state: BubState): boolean {
  return state.dead || state.cleared || state.tick >= BUB_RUN_TICKS;
}

export function bubSurvived(state: BubState): boolean {
  return !state.dead && state.tick >= BUB_RUN_TICKS;
}

export function bubNextColour(state: BubState, ahead: number): number {
  return state.queue[state.queueAt + ahead] ?? 0;
}

export function bubOccupied(grid: readonly number[]): number {
  let total = 0;
  for (const value of grid) if (value) total += 1;
  return total;
}

/** The six hex neighbours of a cell, in a fixed order. */
function neighbours(row: number, col: number): Array<[number, number]> {
  const shifted = row % 2 === 1;
  const up = shifted
    ? ([
        [row - 1, col],
        [row - 1, col + 1],
      ] as Array<[number, number]>)
    : ([
        [row - 1, col - 1],
        [row - 1, col],
      ] as Array<[number, number]>);
  const down = shifted
    ? ([
        [row + 1, col],
        [row + 1, col + 1],
      ] as Array<[number, number]>)
    : ([
        [row + 1, col - 1],
        [row + 1, col],
      ] as Array<[number, number]>);
  return [[row, col - 1], [row, col + 1], ...up, ...down];
}

function inGrid(row: number, col: number, rows = BUB_MAX_ROWS): boolean {
  return row >= 0 && row < rows && col >= 0 && col < bubRowCols(row);
}

/** Rows a field holds (BUB_MAX_ROWS on every revision before bubbleRev 8's deeper reef). */
export function bubRowsOf(grid: readonly number[]): number {
  return (grid.length / BUB_COLS) | 0;
}

/** The free cell nearest the ball that touches the ceiling or another bubble. */
function landingCell(
  grid: readonly number[],
  descents: number,
  xPx: number,
  yPx: number,
): number | null {
  let best: number | null = null;
  let bestDistance = Number.MAX_SAFE_INTEGER;
  const rows = bubRowsOf(grid);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < bubRowCols(row); col++) {
      const index = cellIndex(row, col);
      if (grid[index]) continue;
      const supported =
        row === 0 ||
        neighbours(row, col).some(([nr, nc]) => inGrid(nr, nc, rows) && grid[cellIndex(nr, nc)]! > 0);
      if (!supported) continue;
      const dx = bubCellX(row, col) - xPx;
      const dy = bubCellY(row, descents) - yPx;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
  }
  return best;
}

/** Same-colour group from a cell, flood filled over the hex neighbours. */
function colourGroup(grid: readonly number[], start: number): number[] {
  const colour = grid[start]!;
  const seen = new Set<number>([start]);
  const stack = [start];
  const group: number[] = [];
  while (stack.length > 0) {
    const index = stack.pop()!;
    group.push(index);
    const row = Math.floor(index / BUB_COLS);
    const col = index % BUB_COLS;
    for (const [nr, nc] of neighbours(row, col)) {
      if (!inGrid(nr, nc, bubRowsOf(grid))) continue;
      const next = cellIndex(nr, nc);
      if (seen.has(next) || grid[next] !== colour) continue;
      seen.add(next);
      stack.push(next);
    }
  }
  group.sort((a, b) => a - b);
  return group;
}

/** Bubbles no longer connected to the top row. */
function unattached(grid: readonly number[]): number[] {
  const held = new Set<number>();
  const stack: number[] = [];
  for (let col = 0; col < bubRowCols(0); col++) {
    const index = cellIndex(0, col);
    if (grid[index]) {
      held.add(index);
      stack.push(index);
    }
  }
  while (stack.length > 0) {
    const index = stack.pop()!;
    const row = Math.floor(index / BUB_COLS);
    const col = index % BUB_COLS;
    for (const [nr, nc] of neighbours(row, col)) {
      if (!inGrid(nr, nc, bubRowsOf(grid))) continue;
      const next = cellIndex(nr, nc);
      if (held.has(next) || !grid[next]) continue;
      held.add(next);
      stack.push(next);
    }
  }
  const loose: number[] = [];
  for (let index = 0; index < grid.length; index++) {
    if (grid[index] && !held.has(index)) loose.push(index);
  }
  return loose;
}

/** True when a bubble has come down past the shooter line. */
function reachedShooter(grid: readonly number[], descents: number, line = BUB_SHOOTER_LINE): boolean {
  for (let row = bubRowsOf(grid) - 1; row >= 0; row--) {
    for (let col = 0; col < bubRowCols(row); col++) {
      if (!grid[cellIndex(row, col)]) continue;
      if (bubCellY(row, descents) + BUB_R >= line) return true;
    }
  }
  return false;
}

function step(state: BubState, input: ArcadeInputEvent | null): BubState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;
  const next: BubState = { ...state, tick };

  // A release starts a shot when nothing is in flight and the queue has bubbles.
  if (
    input &&
    input.k === BUB_INPUT_SHOT &&
    next.flightColour === 0 &&
    input.b < 0 &&
    next.queueAt < next.queue.length
  ) {
    const aimed = setLength(input.a, input.b, bubSpeed(next));
    next.flightColour = next.queue[next.queueAt]!;
    next.queueAt = next.queueAt + 1;
    next.x = BUB_SHOOTER_X * 256;
    next.y = bubShooterY(next) * 256;
    next.vx = aimed.vx;
    next.vy = aimed.vy;
    // bubbleRev 8: each shot counts its own wall bounces and what it removes.
    if (next.reef) {
      next.bounce = 0;
      next.shotBase = next.popped + next.dropped;
    }
  }

  if (next.flightColour === BUB_LINE && next.lineRev === BUB_REV_TORPEDO) {
    torpedoFlight(next);
  } else if (next.flightColour !== 0) {
    let { x, y, vx } = next;
    const vy = next.vy;
    const leftWall = (BUB_WALL + BUB_R) * 256;
    const rightWall = (BUB_WORLD_W - BUB_WALL - BUB_R) * 256;
    let landed: number | null = null;
    let bounces = 0;

    for (let sub = 0; sub < 4 && landed === null; sub++) {
      const sx = sub === 3 ? vx - 3 * Math.trunc(vx / 4) : Math.trunc(vx / 4);
      const sy = sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);
      x += sx;
      y += sy;
      if (x < leftWall) {
        x = leftWall + (leftWall - x);
        vx = -vx;
        bounces++;
      } else if (x > rightWall) {
        x = rightWall - (x - rightWall);
        vx = -vx;
        bounces++;
      }

      const xPx = Math.trunc(x / 256);
      const yPx = Math.trunc(y / 256);
      const ceiling = BUB_TOP + BUB_R + next.descents * BUB_ROW_H;
      let touched = yPx <= ceiling;
      if (!touched) {
        const reach = (BUB_D - 2) * (BUB_D - 2);
        for (let row = 0; row < bubRowsOf(next.grid) && !touched; row++) {
          for (let col = 0; col < bubRowCols(row); col++) {
            if (!next.grid[cellIndex(row, col)]) continue;
            const dx = bubCellX(row, col) - xPx;
            const dy = bubCellY(row, next.descents) - yPx;
            if (dx * dx + dy * dy <= reach) {
              touched = true;
              break;
            }
          }
        }
      }
      if (touched) landed = landingCell(next.grid, next.descents, xPx, yPx);
    }

    next.x = x;
    next.y = y;
    next.vx = vx;
    if (next.reef && bounces) next.bounce = (next.bounce ?? 0) + bounces;

    if (landed !== null && bubIsSpecial(next.flightColour)) {
      // bubbleRev 2 specials (they only ever come from a stamped queue).
      const kind = next.flightColour;
      const grid = [...next.grid];
      grid[landed] = kind;
      next.flightColour = 0;
      next.shots = next.shots + 1;
      // bubbleRev 10: the mine's bigger blast (state.bombR); every earlier stamp keeps BUB_BOMB_RADIUS.
      // bubbleRev 11: the mine pops only the state.minePops bubbles nearest where it lands (bubMineNearest).
      const { cleared, keep } =
        kind === BUB_BOMB && next.minePops ? { cleared: bubMineNearest(grid, landed, next.minePops), keep: 0 } : resolveSpecial(grid, landed, kind, next.bombR ?? BUB_BOMB_RADIUS);
      for (const index of cleared) grid[index] = 0;
      grid[landed] = keep;
      // A Joker that popped groups counts itself among the popped, as a matching shot does.
      next.popped = next.popped + cleared.length + (kind === BUB_JOKER && cleared.length > 0 ? 1 : 0);
      if (cleared.length > 0) {
        if (kind === BUB_JOKER) next.jokers = (next.jokers ?? 0) + 1;
        else if (kind === BUB_BOMB) next.bombs = (next.bombs ?? 0) + 1;
        else next.lines = (next.lines ?? 0) + 1;
      }
      next.lastSpecial = kind;
      next.lastSpecialCell = landed;
      next.lastSpecialCleared = cleared.length;
      dropLoose(next, grid);
      if (next.shots % (next.every ?? BUB_DESCEND_EVERY) === 0) next.descents = next.descents + 1;
      next.grid = grid;
      if (bubOccupied(grid) === 0) next.cleared = true;
      else if (reachedShooter(grid, next.descents, bubDangerLine(next))) next.dead = true;
    } else if (landed !== null) {
      const grid = [...next.grid];
      grid[landed] = next.flightColour;
      next.flightColour = 0;
      next.shots = next.shots + 1;

      const group = colourGroup(grid, landed);
      if (group.length >= BUB_MIN_GROUP) {
        for (const index of group) grid[index] = 0;
        next.popped = next.popped + group.length;
        dropLoose(next, grid);
      }

      if (next.shots % (next.every ?? BUB_DESCEND_EVERY) === 0) next.descents = next.descents + 1;
      next.grid = grid;

      if (bubOccupied(grid) === 0) next.cleared = true;
      else if (reachedShooter(grid, next.descents, bubDangerLine(next))) next.dead = true;
    } else if (Math.trunc(y / 256) > bubWorldH(next) + BUB_D) {
      // Nothing to stick to: the shot is simply spent.
      next.flightColour = 0;
      next.shots = next.shots + 1;
      if (next.shots % (next.every ?? BUB_DESCEND_EVERY) === 0) next.descents = next.descents + 1;
      if (reachedShooter(next.grid, next.descents, bubDangerLine(next))) next.dead = true;
    }
  }

  if (next.reef && next.shots > state.shots) reefShotDone(next);
  if (isOver(next)) next.endedTick = tick;
  return next;
}

/**
 * Drops every bubble no longer held from the top (in place on `grid` and `next`). bubbleRev 8 counts the
 * treasure chests among them: a chest only ever pays here, falling with a cluster.
 */
function dropLoose(next: BubState, grid: number[]): void {
  const loose = unattached(grid);
  if (next.reef) {
    let chests = 0;
    for (const index of loose) if (grid[index] === BUB_CHEST) chests += 1;
    if (chests) next.chests = (next.chests ?? 0) + chests;
  }
  for (const index of loose) grid[index] = 0;
  next.dropped = next.dropped + loose.length;
}

/**
 * bubbleRev 8: a shot has just finished (stuck, special spent or torpedo run over). A shot that removed
 * anything extends the pop streak (each back-to-back pop after the first is a combo) and, if it came off
 * a wall first, counts as a bank shot; a shot that removed nothing ends the streak.
 */
function reefShotDone(next: BubState): void {
  const removed = next.popped + next.dropped - (next.shotBase ?? 0);
  if (removed > 0) {
    const streak = (next.streak ?? 0) + 1;
    next.streak = streak;
    if (streak >= 2) next.combos = (next.combos ?? 0) + 1;
    if (streak > (next.bestStreak ?? 0)) next.bestStreak = streak;
    if ((next.bounce ?? 0) > 0) next.banks = (next.banks ?? 0) + 1;
  } else next.streak = 0;
  next.shotBase = next.popped + next.dropped;
  next.bounce = 0;
}

/**
 * bubbleRev 4: one tick of the Torpedo's run (in place on `next`). It moves
 * exactly as a shot does, in four sub-steps with the same wall bounce, and
 * destroys every bubble within contact distance of it (cell order, up to its
 * remaining hits). It ends at the top row's line, on its last hit, or when the
 * field is empty; then loose bubbles drop and the shot counts as usual.
 */
function torpedoFlight(next: BubState): void {
  let { x, y, vx } = next;
  const vy = next.vy;
  const leftWall = (BUB_WALL + BUB_R) * 256;
  const rightWall = (BUB_WORLD_W - BUB_WALL - BUB_R) * 256;
  const reach = (BUB_D - 2) * (BUB_D - 2);
  const ceiling = BUB_TOP + BUB_R + next.descents * BUB_ROW_H;
  let grid = next.grid;
  let drilled = next.drilled ?? 0;
  let lastHit = drilled > 0 ? next.lastSpecialCell ?? -1 : -1;
  let done = false;
  let bounces = 0;
  for (let sub = 0; sub < 4 && !done; sub++) {
    const sx = sub === 3 ? vx - 3 * Math.trunc(vx / 4) : Math.trunc(vx / 4);
    const sy = sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);
    x += sx;
    y += sy;
    if (x < leftWall) {
      x = leftWall + (leftWall - x);
      vx = -vx;
      bounces++;
    } else if (x > rightWall) {
      x = rightWall - (x - rightWall);
      vx = -vx;
      bounces++;
    }
    const xPx = Math.trunc(x / 256);
    const yPx = Math.trunc(y / 256);
    for (let row = 0; row < bubRowsOf(grid) && drilled < BUB_TORPEDO_HITS; row++) {
      for (let col = 0; col < bubRowCols(row) && drilled < BUB_TORPEDO_HITS; col++) {
        const index = cellIndex(row, col);
        if (!grid[index]) continue;
        const dx = bubCellX(row, col) - xPx;
        const dy = bubCellY(row, next.descents) - yPx;
        if (dx * dx + dy * dy > reach) continue;
        if (grid === next.grid) grid = [...grid];
        grid[index] = 0;
        drilled += 1;
        lastHit = index;
      }
    }
    done = yPx <= ceiling || drilled >= BUB_TORPEDO_HITS || bubOccupied(grid) === 0;
  }
  next.popped = next.popped + (drilled - (next.drilled ?? 0));
  next.x = x;
  next.y = y;
  next.vx = vx;
  next.drilled = drilled;
  next.lastSpecialCell = lastHit;
  if (next.reef && bounces) next.bounce = (next.bounce ?? 0) + bounces;
  if (!done) {
    next.grid = grid;
    return;
  }
  grid = [...grid];
  next.flightColour = 0;
  next.shots = next.shots + 1;
  if (drilled > 0) next.lines = (next.lines ?? 0) + 1;
  next.lastSpecial = BUB_LINE;
  next.lastSpecialCleared = drilled;
  next.drilled = 0;
  dropLoose(next, grid);
  if (next.shots % (next.every ?? BUB_DESCEND_EVERY) === 0) next.descents = next.descents + 1;
  next.grid = grid;
  if (bubOccupied(grid) === 0) next.cleared = true;
  else if (reachedShooter(grid, next.descents, bubDangerLine(next))) next.dead = true;
}

function score(state: BubState): number {
  if (state.cleared) return finishScore(BUB_RUN_TICKS, state.endedTick);
  const start = Math.max(1, state.startCount);
  // bubbleRev 2 rebalance: specials clear far more, so a part-cleared field earns up to BUB_V2_PARTIAL instead of 130.
  const partial = state.rev === BUB_REV ? BUB_V2_PARTIAL : 130;
  return clampInt(Math.round((partial * (start - bubRemaining(state))) / start), 0, partial);
}

/** Bubbles still on the field. */
export function bubRemaining(state: BubState): number {
  let count = 0;
  for (const cell of state.grid) if (cell !== 0) count += 1;
  return count;
}

/* ============================= Checkpoints ============================= */

export const BUB_CHECKPOINT_INTERVAL = 300;

export interface BubCheckpointState {
  tick: number;
  shots: number;
  popped: number;
  dropped: number;
  descents: number;
  occupied: number;
  gridFold: number;
  x: number;
  y: number;
  flightColour: number;
}

export interface BubCheckpoint extends BubCheckpointState {
  checksum: number;
}

export function bubCheckpointState(state: BubState): BubCheckpointState {
  let gridFold = 0;
  for (let index = 0; index < state.grid.length; index++) {
    gridFold = (gridFold + (index + 1) * state.grid[index]!) | 0;
  }
  return {
    tick: state.tick,
    shots: state.shots,
    popped: state.popped,
    dropped: state.dropped,
    descents: state.descents,
    occupied: bubOccupied(state.grid),
    gridFold,
    x: state.x,
    y: state.y,
    flightColour: state.flightColour,
  };
}

export function bubCheckpoint(state: BubState): BubCheckpoint {
  const snapshot = bubCheckpointState(state);
  let checksum = 0x811c9dc5;
  // bubbleRev 2 folds its special counters into the checksum; the encoded fields stay the same.
  const extra = state.rev === BUB_REV ? [state.jokers ?? 0, state.bombs ?? 0, state.lines ?? 0, state.queueAt] : [];
  // bubbleRev 4 folds the torpedo's rule revision and its hits so far in last.
  if (state.lineRev !== undefined) extra.push(state.lineRev, state.drilled ?? 0);
  // bubbleRev 5 (taller worlds): the tank's height, last.
  if (state.worldH) extra.push(state.worldH);
  // bubbleRev 8 (the deeper reef): its feature counters, last.
  if (state.reef) extra.push(state.reef, state.chests ?? 0, state.banks ?? 0, state.combos ?? 0, state.streak ?? 0, state.bounce ?? 0);
  // bubbleRev 10 (phone notes): the mine's blast radius, last.
  if (state.bombR) extra.push(state.bombR);
  // bubbleRev 11 (the arcade scoring standard): the mine's pop count, last.
  if (state.minePops) extra.push(state.minePops);
  // bubbleRev 12 (the Strategy overhaul): the fast-shot mark and the shot in flight's level, last.
  if (state.fast) extra.push(state.fast, state.boost ?? 0);
  // bubbleRev 12's levels (stage 3): the level, its descent cadence and its colour count, last (Normal carries none).
  if (state.lv) extra.push(state.lv, state.every ?? 0, state.colours ?? 0);
  // bubbleRev 13 (Overcharge, stage 12 O3): the window and its extra, last (earlier states never carry `oc`).
  if (state.oc) extra.push(state.oc.from, state.ocExtra ?? 0);
  if (state.danger) extra.push(state.danger);
  // bubbleRev 16 (coral roots): the standing roots, the reef's own bubbles gone, the chests and the swaps, last.
  if (state.roots) extra.push(state.roots.reduce((sum, cell) => (sum * 31 + cell + 1) | 0, 0), state.origCleared ?? 0, state.swaps ?? 0, state.queue[state.queueAt] ?? 0);
  // bubbleRev 17 (the earned shots): the seats, what is earned towards them, the gun, and the run's counts, last.
  if (state.seats) extra.push(state.seats[0]! + 2 * state.seats[1]! + 4 * state.seats[2]!, state.run ?? 0, state.pair ?? 0, state.arm ?? 0, state.busy ?? 0, (state.hits ?? []).length, state.specials ?? 0, state.earned ?? 0, state.swung ?? 0, state.chained ?? 0);
  for (const value of [...Object.values(snapshot), ...extra]) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snapshot, checksum };
}

/* =============================== Drawing =============================== */

export const BUB_BG = "#0B0B0F";
export const BUB_GOLD = "#F5B82E";
/** Five clearly distinct colours, each with its own inner symbol. */
export const BUB_PALETTE = ["#FF4D4D", "#FFE600", "#3DDC84", "#4D8CFF", "#B26BFF"];
export const BUB_SYMBOLS = ["dot", "ring", "square", "triangle", "star"] as const;
/**
 * The sixth colour (Expert only, BUB_SIXTH): a warm orange, told apart without colour by its own creature (a seahorse)
 * and symbol (a cross). Kept out of BUB_PALETTE, so every five-colour drawing (the Joker's rim) is unchanged.
 */
export const BUB_SIXTH_COLOUR = "#FF9A3C";

export function bubColour(value: number): string {
  // bubbleRev 2 specials: pearl Joker, black Bomb, teal Torpedo.
  if (value === BUB_JOKER) return "#F4F1FF";
  if (value === BUB_BOMB) return "#1C1F26";
  if (value === BUB_LINE) return "#1FB5C9";
  if (value === BUB_SIXTH) return BUB_SIXTH_COLOUR;
  return BUB_PALETTE[(value - 1) % BUB_PALETTE.length] ?? BUB_GOLD;
}

export function bubSymbol(value: number): (typeof BUB_SYMBOLS)[number] | "cross" {
  if (value === BUB_SIXTH) return "cross";
  return BUB_SYMBOLS[(value - 1) % BUB_SYMBOLS.length] ?? "dot";
}

/** Draws the colour's symbol inside a bubble. Render only. */
export function bubDrawSymbol(
  ctx: CanvasRenderingContext2D,
  value: number,
  cx: number,
  cy: number,
  radius: number,
): void {
  const ink = "rgba(11, 11, 15, 0.78)";
  ctx.save();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.5, radius * 0.18);
  const r = radius * 0.52;
  switch (bubSymbol(value)) {
    case "dot":
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "ring":
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case "square":
      ctx.fillRect(cx - r * 0.7, cy - r * 0.7, r * 1.4, r * 1.4);
      break;
    case "triangle":
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.9, cy + r * 0.7);
      ctx.lineTo(cx - r * 0.9, cy + r * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    case "star":
      ctx.beginPath();
      for (let point = 0; point < 10; point++) {
        const reach = point % 2 === 0 ? r : r * 0.45;
        const angle = -Math.PI / 2 + (point * Math.PI) / 5;
        const x = cx + Math.cos(angle) * reach;
        const y = cy + Math.sin(angle) * reach;
        if (point === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case "cross":
      ctx.fillRect(cx - r * 0.8, cy - r * 0.25, r * 1.6, r * 0.5);
      ctx.fillRect(cx - r * 0.25, cy - r * 0.8, r * 0.5, r * 1.6);
      break;
  }
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, state: BubState, size: CanvasSize): void {
  // bubbleRev 5: the deeper tank and its lower shooter (the original 620 / 560 otherwise).
  const BUB_WORLD_H = bubWorldH(state);
  const BUB_SHOOTER_Y = bubShooterY(state);
  const scaleX = size.width / BUB_WORLD_W;
  const scaleY = size.height / BUB_WORLD_H;

  ctx.save();
  ctx.fillStyle = BUB_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.scale(scaleX, scaleY);
  const circle = (value: number, x: number, y: number, r: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / scaleX, 1 / scaleY);
    const radius = r * Math.min(scaleX, scaleY);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = bubColour(value);
    ctx.fill();
    bubDrawSymbol(ctx, value, 0, 0, radius);
    ctx.restore();
  };

  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(BUB_WALL, BUB_HUD_H);
  ctx.lineTo(BUB_WALL, BUB_WORLD_H);
  ctx.moveTo(BUB_WORLD_W - BUB_WALL, BUB_HUD_H);
  ctx.lineTo(BUB_WORLD_W - BUB_WALL, BUB_WORLD_H);
  ctx.stroke();

  ctx.strokeStyle = "rgba(245,184,46,0.35)";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(BUB_WALL, BUB_SHOOTER_LINE);
  ctx.lineTo(BUB_WORLD_W - BUB_WALL, BUB_SHOOTER_LINE);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let row = 0; row < BUB_MAX_ROWS; row++) {
    for (let col = 0; col < bubRowCols(row); col++) {
      const value = state.grid[cellIndex(row, col)]!;
      if (!value) continue;
      const cx = bubCellX(row, col);
      const cy = bubCellY(row, state.descents);
      circle(value, cx, cy, BUB_R - 1);
    }
  }

  // The shooter and the bubble waiting in it.
  ctx.fillStyle = BUB_GOLD;
  ctx.fillRect(BUB_SHOOTER_X - 18, BUB_SHOOTER_Y + 18, 36, 8);
  const holding = bubNextColour(state, 0);
  if (holding) {
    circle(holding, BUB_SHOOTER_X, BUB_SHOOTER_Y, BUB_R - 1);
  }

  if (state.flightColour) {
    const cx = state.x / 256;
    const cy = state.y / 256;
    circle(state.flightColour, cx, cy, BUB_R - 1);
  }

  ctx.fillStyle = BUB_BG;
  ctx.fillRect(0, 0, BUB_WORLD_W, BUB_HUD_H);
  ctx.fillStyle = BUB_GOLD;
  ctx.font = "bold 20px ui-monospace, monospace";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(`Popped ${state.popped}`, 14, 22);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.7)";

  // Next three, as a strip.
  ctx.textAlign = "left";
  ctx.font = "bold 11px ui-monospace, monospace";
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillText("NEXT", 14, 50);
  for (let ahead = 1; ahead <= 3; ahead++) {
    const value = bubNextColour(state, ahead);
    if (!value) continue;
    circle(value, 52 + ahead * 22, 50, 8);
  }
  ctx.restore();
}

export const bubbleGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  key: "bubble",
  runTicks: BUB_RUN_TICKS,
  init,
  step: bandStep(step),
  isOver,
  score: bandScoreOf(score, scoreBand),
  draw,
  inputRanges: BUB_INPUT_RANGES,
};

/** bubbleRev 2 (Joker, Bomb and Torpedo in the queue). Same step and score; init seeds the specials. */
export const bubbleRev2Game: ArcadeGame<BubState, ArcadeInputEvent | null> = { ...bubbleGame, init: (seed) => initRev2(seed) };

/** The game for a stored round: its bubbleRev picks the rules (absent = original). */
export function bubbleGameFor(rev?: number | null, level?: unknown): ArcadeGame<BubState, ArcadeInputEvent | null> {
  // Levels (stage 3) exist on bubbleRev 12 only; Normal, a missing level and every older stamp play as before.
  if (rev === BUB_REV_SHOTS) return bubbleShotsGame(level);
  if (rev === BUB_REV_ROOTS) return bubbleRootsGame(level);
  if (rev === BUB_REV_LAGOON) {
    const base = bubbleOvercharge(level);
    const gun = BUB_LAGOON_H - BUB_SHOOTER_LIFT;
    return { ...base, init: seed => ({ ...base.init(seed), worldH: BUB_LAGOON_H, y: gun * 256, danger: gun - 94 }) };
  }
  if (rev === BUB_REV_ARC) {
    const base = bubbleOvercharge(level);
    // Round 3: the lower edge loses at 2 3/4 diameters above the launch centre.
    return { ...base, init: seed => ({ ...base.init(seed), danger: BUB_TALL_H - BUB_SHOOTER_LIFT - 94 }) };
  }
  if (rev === BUB_REV_OC) return bubbleOvercharge(level);
  if (rev === BUB_REV_FAST) return isBubLevel(level) ? bubbleLevelGame(level) : bubbleFastGame;
  if (rev === BUB_REV_STD) return bubbleStdGame;
  if (rev === BUB_REV_BLAST) return bubbleBlastGame;
  if (rev === BUB_REV_CREDIT) return bubbleCreditGame;
  if (rev === BUB_REV_REEF) return bubbleReefGame;
  if (rev === BUB_REV_STRICT) return bubbleStrictGame;
  if (rev === BUB_REV_TARGET) return bubbleTargetGame;
  if (rev === BUB_REV_TALL) return bubbleTallGame;
  if (rev === BUB_REV_TORPEDO) return bubbleTorpedoGame;
  if (rev === BUB_REV_BAND) return bubbleBandGame;
  return rev === BUB_REV ? bubbleRev2Game : bubbleGame;
}

/* ================= Oct 2026 score bands (bubbleRev 3) ================= */

/**
 * Score-band revision (puzzle.bubbleRev = 3): rev-2 play with rarer specials
 * (states keep rev 2, so specials resolve and fold into the checksum exactly
 * as before), scored on the shared band curve (scoreBands.ts).
 */
export const BUB_REV_BAND = 3;
/** bubbleRev 3: one Joker in each block of 22 shots (one every 20–25 on average, was 15). */
export const BUB_V3_JOKER_BLOCK = 22;
/** Bubbles cleared from the fixed field; 140 at all of it (the 99 cap is gone); clearing it adds up to 10 for speed. */
export const BUB_BAND_CURVE = bandCurve([0, 36, 50, 60, 64, 66, 67], [0, 70, 100, 120, 132, 138, 140]);

export function bubbleBandParts(state: BubState): BandParts {
  // bubbleRev 11 (the arcade scoring standard): units are the core's bubbles cleared, points the core's, bonus the features.
  if (state.std) return bubbleStdBandParts(state);
  const start = Math.max(1, state.startCount);
  const units = state.cleared ? start : clampInt(start - bubRemaining(state), 0, start);
  const finished = Boolean(state.cleared);
  // The curve's knots are in bubbles of the fixed field (67); scale in case it ever differs.
  // bubbleRev 5 (the deeper tank) scores on its own refitted knots.
  const curve = bandCurveOf(state, state.worldH ? BUB_V5_BAND_CURVE : BUB_BAND_CURVE);
  const scaled = Math.floor((units * bandTop(curve)) / start);
  return {
    units,
    points: bandPoints(curve, scaled),
    bonus: finished ? speedBonusCurve(BAND_FINISH_BONUS, BUB_RUN_TICKS - clampInt(state.endedTick, 0, BUB_RUN_TICKS), BUB_RUN_TICKS) : 0,
    penalty: 0,
    finished,
    text: finished ? "Field cleared" : `${units} / ${start} bubbles cleared`,
    bonusText: "Field cleared",
  };
}

function scoreBand(state: BubState): number {
  return bandTotal(bubbleBandParts(state), Boolean(state.acted));
}

export const bubbleBandGame: ArcadeGame<BubState, ArcadeInputEvent | null> = { ...bubbleGame, init: (seed) => bandInit(initRev2(seed, true)) };

/* ============== Tuning F directional torpedo (bubbleRev 4) ============== */

/**
 * bubbleRev 4 (Tuning F, Oct 2026): rev-3 play (same field, queue, specials and
 * band curve) with the directional Torpedo (torpedoFlight) instead of the
 * row-clearing one. States add only `lineRev` and `drilled`.
 */
export const BUB_REV_TORPEDO = 4;
/** The most bubbles one rev-4 Torpedo destroys on its run (a row holds 9 or 10). */
export const BUB_TORPEDO_HITS = 6;

export const bubbleTorpedoGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleGame,
  init: (seed) => ({ ...bandInit(initRev2(seed, true)), lineRev: BUB_REV_TORPEDO, drilled: 0 }),
};

/* ================= Taller worlds (bubbleRev 5, Oct 2026) ================= */

/**
 * bubbleRev 5 (taller worlds, batch 2): bubbleRev 4 play (the same field,
 * queue, specials, directional Torpedo and descent) in a deeper tank, 390 ×
 * BUB_TALL_H, the same for every player. The field still hangs from the same
 * ceiling and the danger line stays where it was (BUB_SHOOTER_LINE, the same
 * rows below the field: a run is lost after exactly as many descents as
 * before). The shooter sits BUB_SHOOTER_LIFT above the new bottom, so the extra
 * 110 px is open water between the danger line and the shooter; shots fly at
 * BUB_SPEED_TALL so one still reaches the ceiling in the old time. Bubbles keep
 * their size and contact distance. States add `worldH`, folded into the
 * checkpoint checksum last; scored on BUB_V5_BAND_CURVE.
 */
export const BUB_REV_TALL = 5;
export const BUB_TALL_H = 730;
/**
 * bubbleRev 5 band knots (bubbles cleared from the fixed 67-bubble field): the
 * longer shots and steeper angles from the lower gun cost the same players a few
 * bubbles (scripts/arcade-skill-bands.ts --rev=g2, 60 seeds: unit medians 33 /
 * 53.5 / 62 / 63 on bubbleRev 4, 29.5 / 52.5 / 60 / 62 on bubbleRev 5), so each
 * knot sits at the new median: 70 / 100 / 125 / 138; 140 at the whole field, a
 * clear still adds up to 10 for speed.
 */
export const BUB_V5_BAND_CURVE = bandCurve([0, 30, 52, 60, 62, 67], [0, 70, 100, 125, 138, 140]);
/** The shooter sits this far above the tank's bottom (560 in the 620 tank). */
export const BUB_SHOOTER_LIFT = BUB_WORLD_H - BUB_SHOOTER_Y;
/** bubbleRev 5 flight speed (1/256 px a tick): BUB_SPEED × the shooter-to-ceiling distance, taller ÷ original. */
export const BUB_SPEED_TALL = Math.round((BUB_SPEED * (BUB_TALL_H - BUB_SHOOTER_LIFT - BUB_TOP)) / (BUB_SHOOTER_Y - BUB_TOP));

/** The tank height (px) a state plays in: bubbleRev 5's deeper tank, or the original 620. */
export function bubWorldH(state: { worldH?: number }): number {
  return state.worldH ?? BUB_WORLD_H;
}
/** The shooter's centre (px) in a state's tank: BUB_SHOOTER_LIFT above its bottom. */
export function bubShooterY(state: { worldH?: number }): number {
  return bubWorldH(state) - BUB_SHOOTER_LIFT;
}
/** A shot's flight speed (1/256 px a tick) in a state's tank. */
export function bubSpeed(state: { worldH?: number }): number {
  return state.worldH ? BUB_SPEED_TALL : BUB_SPEED;
}

export const bubbleTallGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleTorpedoGame,
  init: (seed) => {
    const base = bubbleTorpedoGame.init(seed);
    return { ...base, y: (BUB_TALL_H - BUB_SHOOTER_LIFT) * 256, worldH: BUB_TALL_H };
  },
};

/** The tank height (px) a stored round's bubbleRev plays in. */
export function bubbleWorldHFor(rev?: number | null): number {
  if (rev === BUB_REV_LAGOON || rev === BUB_REV_ROOTS || rev === BUB_REV_SHOTS) return BUB_LAGOON_H;
  return rev === BUB_REV_ARC || rev === BUB_REV_STD + 2 /* bubbleRev 13 (BUB_REV_OC) */ || rev === BUB_REV_STD + 1 /* bubbleRev 12 (BUB_REV_FAST) */ || rev === BUB_REV_STD || rev === BUB_REV_TALL || rev === BUB_REV_TARGET || rev === BUB_REV_STRICT || rev === BUB_REV_REEF || rev === BUB_REV_CREDIT || rev === BUB_REV_BLAST ? BUB_TALL_H : BUB_WORLD_H;
}

/* ================= Scoring targets (bubbleRev 6, 18 Oct 2026) ================= */

/**
 * bubbleRev 6 (scoring targets, docs/scoring-targets.md): bubbleRev 5 play unchanged, each band
 * knot's points lifted through BAND_TARGET_MAP (about 100 / 120 / 135 / 140–150 for
 * the average / good / great / near-perfect players that scored 70 / 100 / 125 / 140).
 */
export const BUB_REV_TARGET = 6;
export const bubbleTargetGame = bandTargetGame(bubbleTallGame);
/** The curve new rounds score on: BUB_V5_BAND_CURVE lifted through BAND_TARGET_MAP (what bandCurveOf gives a target-stamped state). */
export const BUB_V6_BAND_CURVE = bandRetarget(BUB_V5_BAND_CURVE);


/* ================= Score bands (bubbleRev 7, 19 Oct 2026) ================= */

/**
 * bubbleRev 7 (score bands, docs/scoring-targets.md): bubbleRev 6 play unchanged, scored on its strict curve (band 3,
 * src/lib/arcade/strictBands.data.ts) so the simulated average / good / great / near-perfect players land about
 * 70 / 100 / 120 / 140.
 */
export const BUB_REV_STRICT = 7;
export const bubbleStrictGame = bandStrictGame(bubbleTargetGame);
/** The curve new rounds score on: BUB_V5_BAND_CURVE's strict curve (what bandCurveOf gives a band-3 state). */
export const BUB_V7_BAND_CURVE = bandStrict(BUB_V5_BAND_CURVE);


/* ================= Expansion E6 (bubbleRev 8, 25 Oct 2026): the deeper reef ================= */

/**
 * bubbleRev 8 (docs/expansions/e6.md, docs/scoring-200.md): bubbleRev 7's tank (390 × BUB_TALL_H, the
 * same gun, shot speed, queue, Jokers, mine or torpedo, directional Torpedo and descent pace) with a taller
 * reef and three skill features worth up to BUB_V8_FEATURE_MAX more, so the round tops out at 200:
 *  - The reef starts BUB_V8_START_ROWS rows deep (95 bubbles, was 67) in a BUB_V8_ROWS-row field, and the
 *    danger line sits BUB_V8_LINE (just above the gun) instead of 543, so the run lasts the same number of
 *    descents as before.
 *  - Treasure chests (BUB_CHEST): BUB_V8_CHESTS seeded chests sit in the reef (rows 3–9, never touching).
 *    A chest is no colour (nothing matches it, a Joker ignores it) and pays only when it falls with a
 *    cluster (dropLoose); a mine or torpedo that destroys one directly pays nothing.
 *  - Bank shots: a shot that comes off a wall at least once and removes bubbles.
 *  - Combos: every removing shot straight after another removing shot.
 * Base points: the bubbles cleared (chests included) on BUB_V8_BAND_CURVE, plus the clear's speed bonus
 * (to 150, as before); the features add bubV8FeatureBonus (to 50). States add the `reef` fields (folded
 * into the checkpoint checksum last) and a 220-cell grid.
 */
export const BUB_REV_REEF = 8;
export const BUB_V8_START_ROWS = 10;
export const BUB_V8_ROWS = 20;
/** The danger line's y in the deeper reef (the bubble's lower edge): 263 px below the starting reef, as in every earlier tank. */
export const BUB_V8_LINE = 630;
/** The treasure chest's grid value (never in the queue). */
export const BUB_CHEST = 9;
export const BUB_V8_CHESTS = 6;
/** Feature points: a chest dropped, a bank shot, a combo shot. */
export const BUB_V8_CHEST_FP = 5;
export const BUB_V8_BANK_FP = 1;
export const BUB_V8_COMBO_FP = 1;
/** The most the features add. */
export const BUB_V8_FEATURE_MAX = 50;
/** Feature points → bonus (fitted by scripts/e6-bands.ts so solid play earns a little and strong play nearly all 50). */
export const BUB_V8_FEATURE_CURVE = bandCurve([0, 16, 28, 49, 72], [0, 6, 10, 22, 50]);
/** bubbleRev 8 units: the bubbles (chests included) cleared of the reef's BUB_V8_UNIT_SCALE. */
export const BUB_V8_UNIT_SCALE = 95;
/**
 * bubbleRev 8 base knots (bubbles cleared): fitted by scripts/e6-bands.ts so the same players' base points
 * plus their usual feature bonus land where they did on bubbleRev 7; 140 from 89 of the 95, a clear adds up
 * to 10 for speed.
 */
export const BUB_V8_BAND_CURVE = bandCurve([0, 20, 43, 71, 86, 89], [0, 66, 92, 110, 132, 140]);

/** The danger line (the lowest bubble's lower edge may not reach it) a state plays to. */
export function bubDangerLine(state: { reef?: number; danger?: number }): number {
  if (state.danger) return state.danger;
  return state.reef ? BUB_V8_LINE : BUB_SHOOTER_LINE;
}

/** bubbleRev 8 feature points so far. */
export function bubV8FeaturePoints(state: BubState): number {
  return (state.chests ?? 0) * BUB_V8_CHEST_FP + (state.banks ?? 0) * BUB_V8_BANK_FP + (state.combos ?? 0) * BUB_V8_COMBO_FP;
}

/** bubbleRev 8 feature bonus, 0…BUB_V8_FEATURE_MAX. */
export function bubV8FeatureBonus(state: BubState): number {
  return clampInt(bandPoints(BUB_V8_FEATURE_CURVE, bubV8FeaturePoints(state)), 0, BUB_V8_FEATURE_MAX);
}

function initReef(seed: number, reefRows = BUB_V8_START_ROWS, look?: BubReefLook): BubState {
  const base = initRev2(seed, true, true, look);
  // Chests from the PRNG after the specials: rows 3–9, never two touching.
  // bubbleRev 12 (reefRows 9): the tenth row is left empty first and the chests are drawn on rows 3–8.
  let rng = base.rng;
  const grid = [...base.grid];
  for (let row = reefRows; row < BUB_V8_START_ROWS; row++) for (let col = 0; col < bubRowCols(row); col++) grid[cellIndex(row, col)] = 0;
  const chestAt: number[] = [];
  for (let guard = 0; chestAt.length < BUB_V8_CHESTS && guard < 400; guard++) {
    // A level's reef draws its chests on its full rows only (never in the part-filled last row's gaps).
    const rowDraw = rngBelow(rng, (look ? bubReefFullRows(look.count) : reefRows) - 3);
    rng = rowDraw.state;
    const row = 3 + rowDraw.value;
    const colDraw = rngBelow(rng, bubRowCols(row));
    rng = colDraw.state;
    const index = cellIndex(row, colDraw.value);
    const near = neighbours(row, colDraw.value).some(([r, c]) => inGrid(r, c, BUB_V8_ROWS) && chestAt.includes(cellIndex(r, c)));
    if (chestAt.includes(index) || near) continue;
    chestAt.push(index);
    grid[index] = BUB_CHEST;
  }
  return {
    ...bandInit(base),
    ...(reefRows === BUB_V8_START_ROWS && !look ? {} : { startCount: grid.filter((cell) => cell !== 0).length }),
    rng,
    grid,
    lineRev: BUB_REV_TORPEDO,
    drilled: 0,
    y: (BUB_TALL_H - BUB_SHOOTER_LIFT) * 256,
    worldH: BUB_TALL_H,
    reef: 1,
    chests: 0,
    banks: 0,
    combos: 0,
    streak: 0,
    bestStreak: 0,
    bounce: 0,
    shotBase: 0,
  };
}

export function bubbleReefParts(state: BubState): BandParts {
  const start = Math.max(1, state.startCount);
  const net = state.cleared ? start : clampInt(start - bubRemaining(state), 0, start);
  // bubbleRev 9: a reef grown past its start still credits a quarter of the bubbles burst or dropped.
  const units = state.credit ? Math.max(net, clampInt(Math.floor(((state.popped ?? 0) + (state.dropped ?? 0)) / BUB_V9_CREDIT_PER), 0, start)) : net;
  const finished = Boolean(state.cleared);
  const scaled = Math.floor((units * BUB_V8_UNIT_SCALE) / start);
  const speed = finished ? speedBonusCurve(BAND_FINISH_BONUS, BUB_RUN_TICKS - clampInt(state.endedTick, 0, BUB_RUN_TICKS), BUB_RUN_TICKS) : 0;
  const feature = bubV8FeatureBonus(state);
  const extras = `${state.chests ?? 0} chest${state.chests === 1 ? "" : "s"} · ${state.banks ?? 0} bank${state.banks === 1 ? "" : "s"} · ${state.combos ?? 0} combo${state.combos === 1 ? "" : "s"}`;
  return {
    units,
    points: bandPoints(BUB_V8_BAND_CURVE, scaled),
    bonus: speed + feature,
    penalty: 0,
    finished,
    text: finished ? "Reef cleared" : `${units} / ${start} bubbles cleared`,
    bonusText: finished ? `Cleared +${speed} · ${extras}` : extras,
  };
}

function scoreReef(state: BubState): number {
  return bandTotal(bubbleReefParts(state), Boolean(state.acted), BUB_V8_MAX);
}
/** bubbleRev 8's round maximum (ROUND_MAX.bubble). */
export const BUB_V8_MAX = 200;

export const bubbleReefGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleGame,
  init: initReef,
  score: (state) => (state.reef ? scoreReef(state) : bubbleGame.score(state)),
};

/* ================= bubbleRev 9 (26 Oct 2026): credit for bubbles burst ================= */

/**
 * bubbleRev 9 (docs/arcade-200-remeasure.md): bubbleRev 8's reef, features, curves and play exactly; only the
 * base units change. bubbleRev 8 counts the reef's net shrink (start − remaining), so a player whose reef grew
 * past its start through the descents scored 0 however many bubbles they burst (about 1 weak run in 25 with
 * the fixed bots). bubbleRev 9 counts the larger of that and a quarter of the bubbles burst or dropped
 * (BUB_V9_CREDIT_PER), which only ever lifts runs that were held near 0: a good player's net shrink is
 * already well above it. States add `credit: 1` (not in the checkpoint checksum: play is unchanged).
 */
export const BUB_REV_CREDIT = 9;
export const BUB_V9_CREDIT_PER = 4;

export const bubbleCreditGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleReefGame,
  init: (seed) => ({ ...initReef(seed), credit: 1 }),
};

/* ================= bubbleRev 10 (27 Oct 2026): the mine's bigger blast ================= */

/**
 * bubbleRev 10 (Joe's phone-test notes, docs/phone-notes-oct-2026/bubble.md): bubbleRev 9 exactly (reef, queue,
 * features, credit and curves), with the mine (BUB_BOMB) clearing every bubble within BUB_V10_BOMB_RADIUS hex rings
 * of where it lands (18 cells) instead of one ring (6). The queue is unchanged, so the mine comes at the same shot for
 * every player. States add `bombR` (folded into the checkpoint checksum last).
 */
export const BUB_REV_BLAST = 10;
export const BUB_V10_BOMB_RADIUS = 2;

/** The mine's blast radius (hex rings) a state plays with. */
export function bubBombRadius(state: { bombR?: number }): number {
  return state.bombR ?? BUB_BOMB_RADIUS;
}

export const bubbleBlastGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleCreditGame,
  init: (seed) => ({ ...bubbleCreditGame.init(seed), bombR: BUB_V10_BOMB_RADIUS }),
};

/* ================= bubbleRev 11 (29 Oct 2026): the arcade scoring standard ================= */

/**
 * bubbleRev 11 (the arcade scoring standard, docs/arcade-standard/bubble.md): bubbleRev 10's reef, queue, chests,
 * bank shots and combos, with two changes:
 *  - Play: the mine pops only the BUB_V11_MINE_POPS bubbles nearest where it lands (bubMineNearest: by the squared
 *    distance in px between cell centres, ties to the lower cell index; a chest is a bubble here, as on every earlier
 *    revision, and one popped by the mine pays nothing) instead of bubbleRev 10's two rings. Bubbles left hanging then
 *    drop as after any pop and count as cleared. States add `minePops` (folded into the checkpoint checksum last) and
 *    `std`, and carry no `bombR`.
 *  - Score (arcadeStandard.ts, 200 in all, integer maths): core up to 120 on a straight line, 120 × bubbles cleared ÷
 *    the reef's starting bubbles (95 on every seed), full only when the reef is cleared; clearing the reef 10; speed up
 *    to 10 (a cleared reef only: full with half the clock or more left, then even to 0 at the buzzer); 5 for each of the
 *    6 seeded chests that falls; 1 for every BUB_V11_BANK_PER bank shots up to 15; BUB_V11_COMBO_EACH for each combo up to
 *    15. No feature curve. Bubbles cleared are the reef's net shrink, or a quarter of the bubbles burst or dropped when
 *    that is more (bubbleRev 9's credit, bubStdCleared).
 */
export const BUB_REV_STD = 11;
export const BUB_V11_MINE_POPS = 4;
export const BUB_V11_CORE_MAX = 120;
export const BUB_V11_CLEAR = 10;
export const BUB_V11_SPEED_MAX = 10;
/** Speed is full when the reef is cleared with this many ticks or more left (half the clock). */
export const BUB_V11_SPEED_FULL_LEFT = BUB_RUN_TICKS / 2;
export const BUB_V11_CHEST_EACH = 5;
export const BUB_V11_CHESTS_MAX = 30;
/** Bank shots pay 1 for every BUB_V11_BANK_PER (half a point each), up to 15 (30 bank shots): near-perfect play makes about 25. */
export const BUB_V11_BANK_PER = 2;
export const BUB_V11_BANK_MAX = 15;
export const BUB_V11_COMBO_EACH = 1;
export const BUB_V11_COMBO_MAX = 15;
/** The reef's starting bubbles (BUB_V8_START_ROWS rows of 10 and 9, chests included): the core's full-at figure. */
export const BUB_V11_REEF = 95;

/**
 * bubbleRev 11: the `count` bubbles nearest the mine's landing cell (the landing cell itself excluded), nearest first
 * by squared distance between cell centres in px (integers; descents shift every row alike), ties to the lower index.
 */
export function bubMineNearest(grid: readonly number[], landed: number, count: number): number[] {
  const lr = Math.floor(landed / BUB_COLS);
  const lx = bubCellX(lr, landed % BUB_COLS);
  const ly = bubCellY(lr, 0);
  const near: Array<[number, number]> = [];
  for (let index = 0; index < grid.length; index++) {
    if (index === landed || !grid[index]) continue;
    const row = Math.floor(index / BUB_COLS);
    const dx = bubCellX(row, index % BUB_COLS) - lx;
    const dy = bubCellY(row, 0) - ly;
    near.push([dx * dx + dy * dy, index]);
  }
  near.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return near
    .slice(0, count)
    .map(([, index]) => index)
    .sort((a, b) => a - b);
}

export const BUB_V11_STD_SPEC: StdSpec = {
  field: "bubbleRev",
  rev: BUB_REV_STD,
  parts: [
    { key: "core", label: "Bubbles cleared", max: BUB_V11_CORE_MAX, how: `pop or drop the ${BUB_V11_REEF} reef bubbles, each worth the same` },
    { key: "clear", label: "Reef cleared", max: BUB_V11_CLEAR, how: "clear the whole reef" },
    { key: "speed", label: "Speed", max: BUB_V11_SPEED_MAX, how: "clear the reef with half the clock left for all of it, falling to 0 at the buzzer" },
    { key: "chests", label: "Chests", max: BUB_V11_CHESTS_MAX, how: `${BUB_V11_CHEST_EACH} for each of the ${BUB_V8_CHESTS} chests that falls` },
    { key: "banks", label: "Bank shots", max: BUB_V11_BANK_MAX, how: `1 for every ${BUB_V11_BANK_PER} bank shots` },
    { key: "combos", label: "Combos", max: BUB_V11_COMBO_MAX, how: `${BUB_V11_COMBO_EACH} for each combo` },
  ],
};

/**
 * bubbleRev 11: the core's bubbles cleared, 0…the reef's starting count: the whole reef when it is cleared, else its
 * net shrink, or a quarter of the bubbles burst or dropped when that is more (at most (95 + 120 shots) ÷ 4 = 53 in play,
 * so only a cleared reef reaches the full count).
 */
export function bubStdCleared(state: BubState): number {
  if (state.roots) return state.origCleared ?? 0;
  const start = Math.max(1, state.startCount);
  if (state.cleared) return start;
  const net = clampInt(start - bubRemaining(state), 0, start);
  const burst = clampInt(Math.floor(((state.popped ?? 0) + (state.dropped ?? 0)) / BUB_V9_CREDIT_PER), 0, start);
  return Math.max(net, burst);
}

/** bubbleRev 11's standard parts (null for any other revision's state). */
export function bubbleStdParts(state: BubState): StdPart[] | null {
  if (!state?.std) return null;
  if (state.roots) return bubbleV16Parts(state);
  const spec = state.worldH === BUB_LAGOON_H ? BUB_V15_STD_SPEC : state.danger ? BUB_V14_STD_SPEC : state.oc ? BUB_V13_STD_SPEC : state.fast ? BUB_V12_STD_SPEC : BUB_V11_STD_SPEC;
  // bubbleRev 13 (Overcharge): every bubble popped or dropped in the window counts once more (ocExtra), under the same line.
  const oc = ocExtraOf(state);
  const start = Math.max(1, state.startCount);
  const cleared = bubStdCleared(state);
  const left = state.cleared ? BUB_RUN_TICKS - clampInt(state.endedTick, 0, BUB_RUN_TICKS) : 0;
  const chests = state.chests ?? 0;
  const banks = state.banks ?? 0;
  const combos = state.combos ?? 0;
  const plural = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return [
    stdPart(spec, "core", stdLine(BUB_V11_CORE_MAX, cleared + oc, Math.min(start, state.coreFull ?? start)), `${cleared} of ${start} bubbles${state.oc ? ` (${oc} more in Overcharge)` : ""}`),
    stdPart(spec, "clear", state.cleared ? BUB_V11_CLEAR : 0, state.cleared ? "reef cleared" : "not cleared"),
    stdPart(spec, "speed", state.cleared ? stdLine(BUB_V11_SPEED_MAX, left, state.speedFullLeft ?? BUB_V11_SPEED_FULL_LEFT) : 0, state.cleared ? `${Math.floor(left / TICKS_PER_SECOND)} s left` : "not cleared"),
    stdPart(spec, "chests", stdEach(chests, BUB_V11_CHEST_EACH, BUB_V11_CHESTS_MAX), `${chests} of ${BUB_V8_CHESTS} fell`),
    stdPart(spec, "banks", stdLine(BUB_V11_BANK_MAX, banks, state.banksFull ?? BUB_V11_BANK_PER * BUB_V11_BANK_MAX), plural(banks, "bank shot", "bank shots")),
    stdPart(spec, "combos", stdEach(combos, BUB_V11_COMBO_EACH, BUB_V11_COMBO_MAX), plural(combos, "combo", "combos")),
  ];
}

/** bubbleRev 11's feature points so far (chests, bank shots and combos, as scored). */
export function bubStdFeaturePoints(state: BubState): number {
  return (
    stdEach(state.chests ?? 0, BUB_V11_CHEST_EACH, BUB_V11_CHESTS_MAX) +
    stdLine(BUB_V11_BANK_MAX, state.banks ?? 0, state.banksFull ?? BUB_V11_BANK_PER * BUB_V11_BANK_MAX) +
    stdEach(state.combos ?? 0, BUB_V11_COMBO_EACH, BUB_V11_COMBO_MAX)
  );
}

/** bubbleRev 11 as BandParts (the skill-band tool reads `units`): the core's bubbles cleared, its points, the rest as bonus. */
function bubbleStdBandParts(state: BubState): BandParts {
  const parts = bubbleStdParts(state) ?? [];
  const start = Math.max(1, state.startCount);
  const units = bubStdCleared(state);
  let bonus = 0;
  for (const p of parts.slice(1)) bonus += p.points;
  return {
    units,
    points: parts[0]?.points ?? 0,
    bonus,
    penalty: 0,
    finished: Boolean(state.cleared),
    text: state.cleared ? "Reef cleared" : `${units} / ${start} bubbles cleared`,
    bonusText: parts
      .slice(1)
      .map((p) => `${p.label} ${p.points}`)
      .join(" · "),
  };
}

/** The bubbleRev 11 band curve: the core's straight line (0 → 120 at the whole reef). */
export const BUB_V11_BAND_CURVE = bandCurve([0, BUB_V11_REEF], [0, BUB_V11_CORE_MAX]);

export const bubbleStdGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleCreditGame,
  init: (seed) => ({ ...initReef(seed), credit: 1, minePops: BUB_V11_MINE_POPS, std: 1 }),
  score: (state) => (state.std ? stdScore(bubbleStdParts(state) ?? [], Boolean(state.acted)) : bubbleCreditGame.score(state)),
};

/* ================= The Strategy overhaul (bubbleRev 12, 15 Nov 2026) ================= */

/**
 * bubbleRev 12 (the Strategy overhaul, docs/arcade-standard/bubble.md "bubbleRev 12"): bubbleRev 11's game and parts
 * with two changes, both from the seed or the input log only.
 *  - **A smaller reef**: nine rows (86 bubbles) instead of ten, the chests drawn on rows 3–8, so a strong player
 *    clears it in the 90 s (Near-perfect play left about 20 of 95 on bubbleRev 11).
 *  - **The fast shot**: the release's `c` (0, 1 or 2, set by how far down the aim line the finger was dragged) runs the
 *    shot's flight 1, 2 or 3 times a tick. Each run is the same flight step every older revision uses, so the bubble
 *    follows exactly the same path (the same sub-steps, wall bounces and landing cell) and only arrives sooner.
 * Older stamps never read `c` (their input range clamps it to 0) and play exactly as before.
 */
export const BUB_REV_FAST = 12;
export const BUB_V12_REEF_ROWS = 9;
/** Reef bubbles on every bubbleRev 12 seed (rows of 10 and 9 alternating: 5 × 10 + 4 × 9). */
export const BUB_V12_REEF = 86;
/** The highest fast-shot level a release may carry; the flight runs `level + 1` steps a tick. */
export const BUB_V12_FAST_MAX = 2;
/** Drag length (world px from the finger's start) at which each fast level begins, on the phone. */
export const BUB_V12_FAST_DRAG: readonly number[] = [0, 110, 190];

export const BUB_INPUT_RANGES_V12: readonly InputRange[] = [
  inputRange(BUB_INPUT_SHOT, [-BUB_V_MAX, BUB_V_MAX], [-BUB_V_MAX, 0], [0, BUB_V12_FAST_MAX]),
];

/** The input ranges a stored round's bubbleRev replays with (only bubbleRev 12 reads `c`). */
export function bubbleInputRangesFor(rev?: number | null): readonly InputRange[] {
  if (rev === BUB_REV_SHOTS) return BUB_INPUT_RANGES_V17;
  if (rev === BUB_REV_ROOTS) return BUB_INPUT_RANGES_V16;
  return rev === BUB_REV_FAST || rev === BUB_REV_OC || rev === BUB_REV_ARC || rev === BUB_REV_LAGOON ? BUB_INPUT_RANGES_V12 : BUB_INPUT_RANGES;
}

/** The fast-shot level for a drag of `dragPx` world px (the phone's mapping; the sim only reads the level sent). */
export function bubFastLevel(dragPx: number): number {
  let level = 0;
  for (let k = 1; k < BUB_V12_FAST_DRAG.length; k++) if (dragPx >= BUB_V12_FAST_DRAG[k]!) level = k;
  return Math.min(level, BUB_V12_FAST_MAX);
}

export const BUB_V12_STD_SPEC: StdSpec = {
  ...BUB_V11_STD_SPEC,
  rev: BUB_REV_FAST,
  parts: BUB_V11_STD_SPEC.parts.map((part) =>
    part.key === "core" ? { ...part, how: `pop or drop the ${BUB_V12_REEF} reef bubbles, each worth the same` } : part,
  ),
};

/** bubbleRev 12's core line (0 → 120 at the whole 86-bubble reef). */
export const BUB_V12_BAND_CURVE = bandCurve([0, BUB_V12_REEF], [0, BUB_V11_CORE_MAX]);

function fastStep(state: BubState, input: ArcadeInputEvent | null): BubState {
  const firing = Boolean(input && input.k === BUB_INPUT_SHOT && state.flightColour === 0 && input.b < 0 && state.queueAt < state.queue.length);
  let next = bubbleStdGame.step(state, input);
  if (next === state) return next;
  if (firing && next.flightColour !== 0) next = { ...next, boost: clampInt(input!.c | 0, 0, BUB_V12_FAST_MAX) };
  const extra = next.flightColour !== 0 ? (next.boost ?? 0) : 0;
  for (let k = 0; k < extra && next.flightColour !== 0 && !isOver(next); k++) {
    // The same flight step, on the same tick: the shot covers its path sooner, never a different one.
    const again = bubbleStdGame.step({ ...next, tick: next.tick - 1 }, null);
    next = again;
  }
  if (next.flightColour === 0 && next.boost) next = { ...next, boost: 0 };
  return next;
}

export const bubbleFastGame: ArcadeGame<BubState, ArcadeInputEvent | null> = {
  ...bubbleStdGame,
  init: (seed) => ({ ...initReef(seed, BUB_V12_REEF_ROWS), credit: 1, minePops: BUB_V11_MINE_POPS, std: 1, fast: 1, boost: 0 }),
  step: fastStep,
  inputRanges: BUB_INPUT_RANGES_V12,
};

/* ================= Difficulty levels on bubbleRev 12 (the Strategy overhaul, stage 3, 15 Nov 2026) ================= */

/**
 * Coral Pop's levels (docs/arcade-standard/bubble.md "Levels (stage 3)", docs/design/difficulty/README.md): played on
 * the live stamp, bubbleRev 12, with the level read from the stored puzzle (`level`, puzzleLevel). Normal has no entry
 * and is today's game exactly (no field on the puzzle or the state). Each level sets, from the seed alone:
 *  - `colours`: the reef's and the queue's colour count (3 on Easy, 4, or 6 with the sixth colour BUB_SIXTH);
 *  - `reef`: the reef's exact bubble count, chests included (the last row part-filled and centred);
 *  - `every`: the shots between descents (Normal 8);
 *  - `trail`: the aim trail's reach, display only (2 two bounces, 1 one bounce, 0 a short trail);
 *  - the parts' "full at" figures (the same six parts and maximums, 200 in all): `banksFull` bank shots for the 15
 *    bank-shot points, `coreFull` bubbles cleared for the 120 core points, `speedFullLeft` ticks left at the clear for
 *    the 10 speed points (Normal: 30, the whole reef, 2,700), so a flawless run can fill every part on a level.
 * These numbers are frozen with the stamp (a retune is a new stamp); GAME_LEVELS.bubble in src/lib/levels/gameLevels.ts
 * repeats them for the selectors and the tuning tool, and bubble-levels-check proves the two agree.
 */
export type BubLevel = "easy" | "hard" | "expert";
export interface BubLevelSettings {
  colours: number;
  reef: number;
  every: number;
  trail: number;
  /** Bank shots that fill the 15-point bank-shot part (Normal: 30). */
  banksFull: number;
  /** Bubbles cleared that fill the 120-point core (Normal: the whole reef). */
  coreFull: number;
  /** Ticks left at the clear that fill the 10-point speed part (Normal: half the clock, 2,700). */
  speedFullLeft: number;
}
export const BUB_LEVELS: Readonly<Record<BubLevel, BubLevelSettings>> = {
  easy: { colours: 3, reef: 75, every: 10, trail: 2, banksFull: 8, coreFull: 50, speedFullLeft: 1800 },
  hard: { colours: 5, reef: 110, every: 5, trail: 1, banksFull: 20, coreFull: 110, speedFullLeft: 1800 },
  expert: { colours: 6, reef: 110, every: 7, trail: 0, banksFull: 10, coreFull: 110, speedFullLeft: 1800 },
};
/** The level's code in the state and the checkpoint checksum. */
export const BUB_LEVEL_CODE: Readonly<Record<BubLevel, number>> = { easy: 1, hard: 3, expert: 4 };
/** The short trail's reach (Expert), world px from the gun. */
export const BUB_SHORT_TRAIL_PX = 120;

export function isBubLevel(level: unknown): level is BubLevel {
  return level === "easy" || level === "hard" || level === "expert";
}

function initLevel(seed: number, level: BubLevel): BubState {
  const set = BUB_LEVELS[level];
  const base = initReef(seed, bubReefRows(set.reef), { colours: set.colours, count: set.reef });
  return {
    ...base,
    credit: 1,
    minePops: BUB_V11_MINE_POPS,
    std: 1,
    fast: 1,
    boost: 0,
    lv: BUB_LEVEL_CODE[level],
    every: set.every,
    colours: set.colours,
    trail: set.trail,
    banksFull: set.banksFull,
    coreFull: set.coreFull,
    speedFullLeft: set.speedFullLeft,
  };
}

const levelGames = new Map<BubLevel, ArcadeGame<BubState, ArcadeInputEvent | null>>();
/** bubbleRev 12 at a level (Normal is bubbleFastGame itself). */
export function bubbleLevelGame(level: BubLevel): ArcadeGame<BubState, ArcadeInputEvent | null> {
  let game = levelGames.get(level);
  if (!game) {
    game = { ...bubbleFastGame, init: (seed) => initLevel(seed, level) };
    levelGames.set(level, game);
  }
  return game;
}

/** The colour values a state's reef and queue use (1…5 on every revision and at Normal). */
export function bubColoursOf(state: { colours?: number }): number[] {
  const n = state.colours ?? BUB_COLOUR_COUNT;
  return Array.from({ length: n }, (_, i) => bubColourValue(i));
}

/* ================= Overcharge (bubbleRev 13, stage 12 O3, 4 Dec 2026) ================= */

/**
 * bubbleRev 13 (docs/arcade-standard/bubble.md "bubbleRev 13"): bubbleRev 12's play exactly at every level, on the same
 * reefs, with one seeded 8 s window (overcharge.ts) in which every bubble popped or dropped counts once more towards
 * Bubbles cleared (its line and cap unchanged; the count the window reads, popped + dropped, never falls, as the
 * reef's net shrink can). States add `oc` and `ocExtra`, folded into the checkpoint checksum last.
 */
export const BUB_REV_OC = 13;
export const BUB_REV_ARC = 14;
export const BUB_V13_STD_SPEC: StdSpec = { ...BUB_V12_STD_SPEC, rev: BUB_REV_OC };
export const BUB_V14_STD_SPEC: StdSpec = { ...BUB_V12_STD_SPEC, rev: BUB_REV_ARC };

const bubbleOcGames = new Map<string, ArcadeGame<BubState, ArcadeInputEvent | null>>();
/** bubbleRev 13 at a level (Normal when none): bubbleRev 12's game there, with Overcharge. */
function bubbleOvercharge(level?: unknown): ArcadeGame<BubState, ArcadeInputEvent | null> {
  const key = isBubLevel(level) ? level : "normal";
  let game = bubbleOcGames.get(key);
  if (!game) {
    game = withOvercharge(isBubLevel(level) ? bubbleLevelGame(level) : bubbleFastGame, (s) => s.popped + s.dropped);
    bubbleOcGames.set(key, game);
  }
  return game;
}

// A 622-unit launch height leaves the twelve-row Expert reef room to descend.
export const BUB_LAGOON_H = 682;
export const BUB_REV_LAGOON = 15;
export const BUB_V15_STD_SPEC: StdSpec = { ...BUB_V14_STD_SPEC, rev: BUB_REV_LAGOON };

/* ================= Coral roots (bubbleRev 16, Stage 1, 22 Dec 2026) ================= */

/**
 * bubbleRev 16 (docs/gameplay/games/bubble.md, docs/arcade-standard/bubble.md "bubbleRev 16"): Stage 1 of the coral-root
 * reef, on bubbleRev 15's tank, gun, danger line and fast shots.
 *  - **Roots:** the reef is a few sections hanging side by side, each from a coral root on the ceiling. Only a standing
 *    root holds: any bubble not joined to one, touching bubble by touching bubble, falls at once. Popping the bubble at a
 *    root cuts it for good. A shot that sticks where no root holds it falls away too.
 *  - **Links:** at Hard and Expert a bubble joins some neighbouring sections, so one holds another; at Expert a section
 *    may have no root of its own and hang from its neighbour alone.
 *  - **Swap:** while nothing is flying, the loaded bubble and the next one change places, as often as the player likes.
 *  - Six chests cannot be matched; each is rescued when it falls. The queue holds ordinary colours only.
 *  - A shot in the air at the buzzer flies on to its end on the last tick; no shot can start after it.
 *  - The order when a shot lands: it sticks, its group pops, what no root holds falls, the reef steps down if this shot
 *    is due it, then the reef is clear or the danger line is reached.
 * Scored on the arcade standard, rounded once (stdRoundOnce): the reef's own bubbles 120 (popped and dropped alike, once
 * each; shots never add), chests 60, shots 20 (only on a clear reef). Removed: Overcharge, special bubbles, bank-shot and
 * streak points, and the clear and speed awards.
 *
 * Joe's trial values are BUB_V16_LEVELS (the maximums and the colour counts are agreed).
 */
export const BUB_REV_ROOTS = 16;
/** Swap the loaded bubble with the next (no arguments). */
export const BUB_INPUT_SWAP = 3;
export const BUB_V16_CORE_MAX = 120;
export const BUB_V16_CHEST_EACH = 10;
export const BUB_V16_CHESTS_MAX = BUB_V16_CHEST_EACH * BUB_V8_CHESTS;
export const BUB_V16_SHOTS_MAX = 20;
export const BUB_INPUT_RANGES_V16: readonly InputRange[] = [...BUB_INPUT_RANGES_V12, inputRange(BUB_INPUT_SWAP, [0, 0], [0, 0])];

export type BubV16Level = "easy" | "normal" | "hard" | "expert";
export interface BubV16Rules {
  /** Agreed: the colours. */
  colours: number;
  /** Trial from here: the reef's rows, and how many rows shorter a section may be. */
  rows: number;
  short: number;
  /** Links between neighbouring sections, and sections with no root of their own. */
  links: number;
  rootless: number;
  /** The least and most bubbles in one of the reef's colour patches. */
  patch: readonly [number, number];
  /** The first row a chest may hang in. */
  chestRow: number;
  /** Shots between the reef's steps down. */
  every: number;
  /** The aim guide: 2 two bounces, 1 one bounce, 0 a short trail. */
  trail: number;
  /** Shots for all 20 points on a clear reef, and the count at which none are left (a straight line between). */
  par: number;
  none: number;
}
export const BUB_V16_LEVELS: Readonly<Record<BubV16Level, BubV16Rules>> = {
  easy: { colours: 3, rows: 10, short: 1, links: 0, rootless: 0, patch: [2, 3], chestRow: 4, every: 10, trail: 2, par: 16, none: 40 },
  normal: { colours: 5, rows: 10, short: 1, links: 0, rootless: 0, patch: [2, 3], chestRow: 3, every: 8, trail: 2, par: 20, none: 45 },
  hard: { colours: 5, rows: 11, short: 1, links: 2, rootless: 0, patch: [2, 3], chestRow: 2, every: 7, trail: 1, par: 24, none: 48 },
  expert: { colours: 6, rows: 11, short: 1, links: 3, rootless: 1, patch: [2, 3], chestRow: 2, every: 7, trail: 0, par: 26, none: 48 },
};
const BUB_V16_ORDER: readonly BubV16Level[] = ["easy", "normal", "hard", "expert"];
const BUB_V16_SECTIONS = 3;
export function bubV16LevelName(level?: unknown): BubV16Level {
  return isBubLevel(level) ? level : "normal";
}
export function bubV16RulesOf(state: { lv?: number }): BubV16Rules {
  return BUB_V16_LEVELS[BUB_V16_ORDER[(state.lv ?? 2) - 1] ?? "normal"];
}

/** Where the next bubble waits beside the gun, and how far from either bubble a tap still swaps them (world px; 44 px or more on a phone). */
export const BUB_V16_NEXT = { x: BUB_SHOOTER_X + 71, y: BUB_LAGOON_H - BUB_SHOOTER_LIFT + 12 } as const;
export const BUB_V16_SWAP_REACH = 32;
export function bubSwapHit(p: { x: number; y: number }): boolean {
  const near = (x: number, y: number) => (p.x - x) ** 2 + (p.y - y) ** 2 <= BUB_V16_SWAP_REACH ** 2;
  return near(BUB_V16_NEXT.x, BUB_V16_NEXT.y) || near(BUB_SHOOTER_X, BUB_LAGOON_H - BUB_SHOOTER_LIFT);
}

/** The reef, the roots and the queue, all from the seed. */
function initRoots(seed: number, level: BubV16Level): BubState {
  const set = BUB_V16_LEVELS[level];
  let rng = seed | 0;
  const draw = (n: number): number => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const grid = new Array<number>(BUB_V8_ROWS * BUB_COLS).fill(0);
  /** Each cell's section (-1 none), a column's place counted in half bubbles from the left. */
  const section = new Array<number>(grid.length).fill(-1);
  const half = (row: number, col: number) => 2 * col + (row % 2);
  // Two gaps, each one bubble wide, wander down between three sections; every section stays two bubbles wide or more.
  const gaps = [6 + 2 * draw(2), 12 - 2 * draw(2)];
  if (gaps[1]! - gaps[0]! < 6) gaps[1] = gaps[0]! + 6;
  const gapAt: number[][] = [];
  for (let row = 0; row < set.rows; row++) {
    if (row > 0)
      for (let k = 0; k < gaps.length; k++) {
        const was = gaps[k]!;
        const fits = [was - 1, was + 1].filter((p) => (k === 0 ? p >= 4 + (row % 2) : p - gaps[0]! >= 6) && (k === 0 ? gaps[1]! - p >= 5 : p <= 14 - (row % 2)));
        gaps[k] = fits.length ? fits[draw(fits.length)]! : was + (k === 0 ? 1 : -1);
      }
    gapAt.push([...gaps]);
    for (let col = 0; col < bubRowCols(row); col++) {
      const p = half(row, col);
      if (gaps.includes(p)) continue;
      section[cellIndex(row, col)] = p < gaps[0]! ? 0 : p < gaps[1]! ? 1 : 2;
    }
  }
  for (let k = 0; k < BUB_V16_SECTIONS; k++) {
    const cut = draw(set.short + 1);
    for (let index = (set.rows - cut) * BUB_COLS; index < grid.length; index++) if (section[index] === k) section[index] = -1;
  }
  // Links: a gap's own cell filled, in a row both sections reach, each in a gap and row of its own.
  const linked = new Set<string>();
  for (let n = 0, guard = 0; n < set.links && guard < 200; guard++) {
    const k = n < gaps.length ? n : draw(gaps.length);
    const row = 2 + draw(set.rows - set.short - 4);
    if (linked.has(`${k}:${row}`) || linked.has(`${k}:${row - 1}`) || linked.has(`${k}:${row + 1}`)) continue;
    linked.add(`${k}:${row}`);
    section[cellIndex(row, (gapAt[row]![k]! - (row % 2)) / 2)] = k;
    n++;
  }
  // One root a section, except the rootless ones (always beside a link).
  const bare = set.rootless ? draw(BUB_V16_SECTIONS) : -1;
  const roots: number[] = [];
  for (let k = 0; k < BUB_V16_SECTIONS; k++) {
    if (k === bare) continue;
    const tops = Array.from({ length: BUB_COLS }, (_, col) => col).filter((col) => section[col] === k);
    roots.push(tops[draw(tops.length)]!);
  }
  // Colour patches, grown over touching cells from the roots down.
  const near = (index: number) =>
    neighbours(Math.floor(index / BUB_COLS), index % BUB_COLS)
      .filter(([r, c]) => inGrid(r, c, BUB_V8_ROWS))
      .map(([r, c]) => cellIndex(r, c))
      .filter((i) => section[i]! >= 0);
  const order = [...roots, ...section.flatMap((k, index) => (k >= 0 ? [index] : []))];
  for (const from of order) {
    if (grid[from]) continue;
    const size = set.patch[0] + draw(set.patch[1] - set.patch[0] + 1);
    const patch = [from];
    while (patch.length < size) {
      const open = [...new Set(patch.flatMap(near))].filter((i) => !grid[i] && !patch.includes(i)).sort((a, b) => a - b);
      if (!open.length) break;
      patch.push(open[draw(open.length)]!);
    }
    const beside = new Set(patch.flatMap(near).map((i) => grid[i]!));
    const free = Array.from({ length: set.colours }, (_, i) => bubColourValue(i)).filter((v) => !beside.has(v));
    const colour = free.length ? free[draw(free.length)]! : bubColourValue(draw(set.colours));
    for (const index of patch) grid[index] = colour;
  }
  // Six chests, two a section, never touching, in place of a bubble below chestRow.
  const chests: number[] = [];
  for (let guard = 0; chests.length < BUB_V8_CHESTS && guard < 600; guard++) {
    const k = guard < 300 ? chests.length % BUB_V16_SECTIONS : draw(BUB_V16_SECTIONS);
    const cells = section.flatMap((v, index) => (v === k && Math.floor(index / BUB_COLS) >= set.chestRow && !chests.includes(index) && !near(index).some((i) => chests.includes(i)) ? [index] : []));
    if (cells.length) chests.push(cells[draw(cells.length)]!);
  }
  for (const index of chests) grid[index] = BUB_CHEST;
  // The queue: bags of every colour twice, each shuffled, so no colour is ever long away.
  const queue: number[] = [];
  while (queue.length < BUB_QUEUE) {
    const bag = Array.from({ length: set.colours * 2 }, (_, i) => bubColourValue(i % set.colours));
    while (bag.length) queue.push(bag.splice(draw(bag.length), 1)[0]!);
  }
  queue.length = BUB_QUEUE;
  const gun = BUB_LAGOON_H - BUB_SHOOTER_LIFT;
  const orig: number[] = grid.map((v) => (v ? 1 : 0));
  const total = orig.reduce((n, v) => n + v, 0) - chests.length;
  return bandInit({
    tick: 0,
    rng,
    grid,
    queue,
    queueAt: 0,
    descents: 0,
    shots: 0,
    popped: 0,
    dropped: 0,
    flightColour: 0,
    x: BUB_SHOOTER_X * 256,
    y: gun * 256,
    vx: 0,
    vy: 0,
    cleared: false,
    dead: false,
    endedTick: 0,
    startCount: total,
    rev: BUB_REV,
    worldH: BUB_LAGOON_H,
    danger: gun - 94,
    reef: 1,
    std: 1,
    fast: 1,
    boost: 0,
    chests: 0,
    lv: BUB_V16_ORDER.indexOf(level) + 1,
    every: set.every,
    colours: set.colours,
    trail: set.trail,
    roots,
    orig,
    origTotal: total,
    origCleared: 0,
    swaps: 0,
  });
}

/** Every bubble no standing root holds: joined to none of `roots` by touching bubbles. */
export function bubV16Loose(grid: readonly number[], roots: readonly number[]): number[] {
  const held = new Set<number>(roots.filter((index) => grid[index]));
  const stack = [...held];
  while (stack.length) {
    const index = stack.pop()!;
    for (const [r, c] of neighbours(Math.floor(index / BUB_COLS), index % BUB_COLS)) {
      if (!inGrid(r, c, BUB_V8_ROWS)) continue;
      const next = cellIndex(r, c);
      if (!grid[next] || held.has(next)) continue;
      held.add(next);
      stack.push(next);
    }
  }
  return grid.flatMap((v, index) => (v && !held.has(index) ? [index] : []));
}

/** What a bubble landing in a cell does: the group it pops, and what falls. */
export function bubV16Landing(grid: readonly number[], roots: readonly number[], landed: number, colour: number): { grid: number[]; roots: number[]; popped: number[]; fallen: number[] } {
  const next = [...grid];
  next[landed] = colour;
  const group = colourGroup(next, landed);
  const popped = group.length >= BUB_MIN_GROUP ? group : [];
  for (const index of popped) next[index] = 0;
  const left = roots.filter((index) => !popped.includes(index));
  const fallen = bubV16Loose(next, left);
  for (const index of fallen) next[index] = 0;
  return { grid: next, roots: left, popped, fallen };
}

/** One tick of a shot's flight at normal speed, exactly as every older revision flies it; the cell it lands in, or null. */
function flyV16(shot: { x: number; y: number; vx: number; vy: number }, grid: readonly number[], descents: number): number | null {
  const leftWall = (BUB_WALL + BUB_R) * 256;
  const rightWall = (BUB_WORLD_W - BUB_WALL - BUB_R) * 256;
  const reach = (BUB_D - 2) * (BUB_D - 2);
  const ceiling = BUB_TOP + BUB_R + descents * BUB_ROW_H;
  const { vy } = shot;
  for (let sub = 0; sub < 4; sub++) {
    shot.x += sub === 3 ? shot.vx - 3 * Math.trunc(shot.vx / 4) : Math.trunc(shot.vx / 4);
    shot.y += sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);
    if (shot.x < leftWall) {
      shot.x = leftWall + (leftWall - shot.x);
      shot.vx = -shot.vx;
    } else if (shot.x > rightWall) {
      shot.x = rightWall - (shot.x - rightWall);
      shot.vx = -shot.vx;
    }
    const xPx = Math.trunc(shot.x / 256);
    const yPx = Math.trunc(shot.y / 256);
    let touched = yPx <= ceiling;
    // Only the rows within a bubble of the shot can touch it.
    const from = Math.max(0, Math.floor((yPx - ceiling) / BUB_ROW_H) - 1);
    for (let row = from; row < Math.min(BUB_V8_ROWS, from + 4) && !touched; row++)
      for (let col = 0; col < bubRowCols(row); col++) {
        if (!grid[cellIndex(row, col)]) continue;
        const dx = bubCellX(row, col) - xPx;
        const dy = bubCellY(row, descents) - yPx;
        if (dx * dx + dy * dy <= reach) {
          touched = true;
          break;
        }
      }
    if (touched) return landingCell(grid, descents, xPx, yPx);
  }
  return null;
}

/** The launch a release gives (its direction at the gun's one speed). */
function launchV16(vx: number, vy: number) {
  const aimed = setLength(vx, vy, bubSpeed({ worldH: BUB_LAGOON_H }));
  return { x: BUB_SHOOTER_X * 256, y: (BUB_LAGOON_H - BUB_SHOOTER_LIFT) * 256, vx: aimed.vx, vy: aimed.vy };
}
/** Where a release lands on this reef, and after how many ticks at normal speed (null: nowhere). */
export function bubV16Aim(grid: readonly number[], descents: number, vx: number, vy: number): { cell: number; ticks: number } | null {
  if (vy >= 0) return null;
  const shot = launchV16(vx, vy);
  for (let ticks = 1; ticks < BUB_RUN_TICKS; ticks++) {
    const cell = flyV16(shot, grid, descents);
    if (cell !== null) return { cell, ticks };
  }
  return null;
}
/** What the loaded bubble would do on this line: the cells that pop and that fall, and the chests among them (display). */
export function bubV16Forecast(state: BubState, vx: number, vy: number): { cell: number; popped: number[]; fallen: number[]; chests: number } | null {
  if (!state.roots || state.flightColour) return null;
  const aim = bubV16Aim(state.grid, state.descents, vx, vy);
  if (!aim) return null;
  const out = bubV16Landing(state.grid, state.roots, aim.cell, state.queue[state.queueAt] ?? 0);
  return { cell: aim.cell, popped: out.popped, fallen: out.fallen, chests: out.fallen.filter((i) => state.grid[i] === BUB_CHEST).length };
}

function landV16(next: BubState, landed: number): void {
  const colour = next.flightColour;
  const before = next.grid;
  const out = bubV16Landing(before, next.roots!, landed, colour);
  const orig = [...next.orig!];
  let own = 0;
  let chests = 0;
  for (const index of [...out.popped, ...out.fallen]) {
    if (!orig[index]) continue;
    orig[index] = 0;
    if (before[index] === BUB_CHEST) chests += 1;
    else own += 1;
  }
  next.flightColour = 0;
  next.boost = 0;
  next.shots += 1;
  next.grid = out.grid;
  next.roots = out.roots;
  next.orig = orig;
  next.origCleared = (next.origCleared ?? 0) + own;
  next.chests = (next.chests ?? 0) + chests;
  next.popped += out.popped.length;
  next.dropped += out.fallen.length;
  if (next.shots % (next.every ?? BUB_DESCEND_EVERY) === 0) next.descents += 1;
  if (!orig.includes(1)) next.cleared = true;
  else if (reachedShooter(next.grid, next.descents, bubDangerLine(next))) next.dead = true;
}

function stepV16(state: BubState, input: ArcadeInputEvent | null): BubState {
  if (isOver(state)) return state;
  const next: BubState = { ...state, tick: state.tick + 1 };
  if (input && next.flightColour === 0 && next.queueAt < next.queue.length) {
    if (input.k === BUB_INPUT_SWAP && next.queueAt + 1 < next.queue.length) {
      const queue = [...next.queue];
      queue[next.queueAt] = next.queue[next.queueAt + 1]!;
      queue[next.queueAt + 1] = next.queue[next.queueAt]!;
      next.queue = queue;
      next.swaps = (next.swaps ?? 0) + 1;
    } else if (input.k === BUB_INPUT_SHOT && input.b < 0) {
      Object.assign(next, launchV16(input.a, input.b));
      next.flightColour = next.queue[next.queueAt]!;
      next.queueAt += 1;
      next.boost = clampInt(input.c | 0, 0, BUB_V12_FAST_MAX);
    }
  }
  // A fast shot covers the same path sooner; at the buzzer the shot in the air flies on to its end.
  const runs = next.tick >= BUB_RUN_TICKS ? BUB_RUN_TICKS : 1 + (next.boost ?? 0);
  if (next.flightColour !== 0) {
    const shot = { x: next.x, y: next.y, vx: next.vx, vy: next.vy };
    let landed: number | null = null;
    for (let k = 0; k < runs && landed === null; k++) landed = flyV16(shot, next.grid, next.descents);
    Object.assign(next, shot);
    if (landed !== null) landV16(next, landed);
  }
  if (isOver(next)) next.endedTick = next.tick;
  return next;
}

export const BUB_V16_STD_SPEC: StdSpec = {
  field: "bubbleRev",
  rev: BUB_REV_ROOTS,
  parts: [
    { key: "core", label: "Bubbles cleared", max: BUB_V16_CORE_MAX, how: "an equal share for each of the reef’s own bubbles, popped or dropped; your shots never add" },
    { key: "chests", label: "Treasure", max: BUB_V16_CHESTS_MAX, how: `${BUB_V16_CHEST_EACH} for each of the ${BUB_V8_CHESTS} chests that falls` },
    { key: "shots", label: "Shots", max: BUB_V16_SHOTS_MAX, how: `clear the reef in few shots, all of it in ${BUB_V16_LEVELS.easy.par} shots on Easy, ${BUB_V16_LEVELS.normal.par} Normal, ${BUB_V16_LEVELS.hard.par} Hard, ${BUB_V16_LEVELS.expert.par} Expert, falling to 0 at ${BUB_V16_LEVELS.easy.none}, ${BUB_V16_LEVELS.normal.none}, ${BUB_V16_LEVELS.hard.none} and ${BUB_V16_LEVELS.expert.none}` },
  ],
};
/** bubbleRev 16's core line at a level's own count (the help reads shares, not a count). */
export const BUB_V16_BAND_CURVE = bandCurve([0, 100], [0, BUB_V16_CORE_MAX]);

function bubbleV16Parts(state: BubState): StdPart[] {
  // bubbleRev 17 scores the same three parts on its own pars.
  const spec = state.seats ? BUB_V17_STD_SPEC : BUB_V16_STD_SPEC;
  const { par, none } = state.seats ? bubV17RulesOf(state) : bubV16RulesOf(state);
  const total = state.origTotal ?? 1;
  const cleared = state.origCleared ?? 0;
  const chests = state.chests ?? 0;
  const { points } = stdRoundOnce([
    { max: BUB_V16_CORE_MAX, got: cleared, of: total },
    { max: BUB_V16_CHESTS_MAX, got: chests, of: BUB_V8_CHESTS },
    { max: BUB_V16_SHOTS_MAX, got: state.cleared ? none - state.shots : 0, of: none - par },
  ]);
  return [
    stdPart(spec, "core", points[0]!, `${cleared} of ${total} bubbles`),
    stdPart(spec, "chests", points[1]!, `${chests} of ${BUB_V8_CHESTS} fell`),
    stdPart(spec, "shots", points[2]!, state.cleared ? `reef cleared in ${state.shots} shots` : "reef not cleared"),
  ];
}

const rootsGames = new Map<BubV16Level, ArcadeGame<BubState, ArcadeInputEvent | null>>();
/** bubbleRev 16 at a level (anything else is Normal). */
export function bubbleRootsGame(level?: unknown): ArcadeGame<BubState, ArcadeInputEvent | null> {
  const name = bubV16LevelName(level);
  let game = rootsGames.get(name);
  if (!game) {
    game = {
      ...bubbleGame,
      init: (seed) => initRoots(seed, name),
      step: bandStep(stepV16),
      score: (state) => stdScore(bubbleStdParts(state) ?? [], Boolean(state.acted)),
      inputRanges: BUB_INPUT_RANGES_V16,
    };
    rootsGames.set(name, game);
  }
  return game;
}

/* ================= The earned shots and the swinging roots (bubbleRev 17, 2 Jan 2027) ================= */

/**
 * bubbleRev 17 (docs/gameplay/games/bubble.md "Stage 2", docs/arcade-standard/bubble.md "bubbleRev 17"): bubbleRev 16's
 * tank, gun, colours, swap and scoring, with the two things Stage 1 left out.
 *  - **Double roots that swing.** From Normal up a cluster hangs from two roots. Two hold it still. Cut one and the
 *    cluster swings two bubbles across, towards the root that is left, or until it bumps the wall or another cluster
 *    (`bubV17Swing`). Cut the last and it falls. A cluster shot apart into halves with a root each swings both ways open.
 *    Three of a colour that meet where a swing bumps another cluster pop, and what that cuts can swing or fall in turn.
 *    The root goes with the bubble it holds, so that bubble is still the one to hit.
 *  - **Three earned shots**, one of each at most, fired when the player likes (input 4 puts one in the gun or back):
 *      Joker    five matches in a row. Matches every colour it touches two of.
 *      Mine     ten bubbles dropped by one shot. Blows a small round hole.
 *      Torpedo  every second chest freed. Runs on through up to six bubbles; a chest stops it.
 *    A seat earns only while it is empty: holding one costs the next. Firing one costs no shot and never breaks or adds
 *    to the run of matches. A special that does a seat's job earns it again (a Mine that drops ten comes back), so each is
 *    worth holding for the blow that pays. None harms a chest, stays in the reef, or scores for itself.
 * Every rule is a pure function of the grid, the roots and the cell hit, so the aim preview is the shot's own result.
 */
export const BUB_REV_SHOTS = 17;
/** Put an earned shot in the gun (a = 1 Joker, 2 Mine, 3 Torpedo), or take it out again (the same a, or 0). */
export const BUB_INPUT_ARM = 4;
export const BUB_INPUT_RANGES_V17: readonly InputRange[] = [...BUB_INPUT_RANGES_V16, inputRange(BUB_INPUT_ARM, [0, 3])];
/** The seats in the chamber, top to bottom, as grid values. */
export const BUB_SPECIALS = [BUB_JOKER, BUB_BOMB, BUB_LINE] as const;
/** What fills each seat: matches in a row, bubbles one shot drops, chests. */
export const BUB_V17_EARN = [5, 10, 2] as const;
/** The Mine clears every bubble whose centre is this close to where it lands (world px: the two nearest rings' middle). */
export const BUB_V17_MINE_REACH = 62;
/** The most bubbles a Torpedo goes through. */
export const BUB_V17_TORPEDO_HITS = 6;
/** How far a cluster swings, in whole bubbles, and how long the gun waits while it does (ticks a wave). */
export const BUB_V17_SWING = 2;
export const BUB_V17_SWING_TICKS = 30;
/** A wave of pops set off by a swing, in ticks. */
export const BUB_V17_CHAIN_TICKS = 16;

export interface BubV17Rules {
  colours: number;
  rows: number;
  /** The clusters' widths at the ceiling. Empty: bubbleRev 16's three single-root sections. */
  widths: readonly number[];
  /** Roots a cluster, left to right (shuffled by the seed when they differ). */
  rootsEach: readonly number[];
  /** Rows at full width before a cluster starts to taper. */
  full: number;
  /** Rows in which a bridge of bubbles joins the clusters. */
  links: number;
  /** Bubbles in a patch of one colour near the ceiling, and from row `deep` down: generous at the tips, tight at the roots. */
  patch: readonly [number, number];
  tips: readonly [number, number];
  deep: number;
  chestRow: number;
  every: number;
  trail: number;
  par: number;
  none: number;
}
export const BUB_V17_LEVELS: Readonly<Record<BubV16Level, BubV17Rules>> = {
  easy: { colours: 3, rows: 10, widths: [], rootsEach: [], full: 0, links: 0, patch: [2, 3], tips: [2, 3], deep: 99, chestRow: 4, every: 10, trail: 2, par: 14, none: 36 },
  normal: { colours: 5, rows: 10, widths: [4, 4], rootsEach: [2, 2], full: 7, links: 0, patch: [1, 3], tips: [5, 7], deep: 4, chestRow: 3, every: 10, trail: 2, par: 16, none: 40 },
  hard: { colours: 5, rows: 11, widths: [4, 4], rootsEach: [2, 2], full: 6, links: 1, patch: [1, 3], tips: [4, 6], deep: 4, chestRow: 2, every: 9, trail: 1, par: 20, none: 44 },
  expert: { colours: 6, rows: 11, widths: [4, 4], rootsEach: [2, 2], full: 7, links: 2, patch: [1, 3], tips: [4, 6], deep: 4, chestRow: 2, every: 8, trail: 0, par: 22, none: 48 },
};
export function bubV17RulesOf(state: { lv?: number }): BubV17Rules {
  return BUB_V17_LEVELS[BUB_V16_ORDER[(state.lv ?? 2) - 1] ?? "normal"];
}

/** One wave of a shot's result: what pops, what then falls, and which bubbles swing how many bubbles across (after both). */
export interface BubWave {
  popped: number[];
  fallen: number[];
  swings: { cells: number[]; root: number; by: number }[];
}
export interface BubSettled {
  /** The reef the first wave pops from: a bubble that stuck included. */
  from: readonly number[];
  grid: number[];
  roots: number[];
  waves: BubWave[];
}

/** Every cell's touching cells. */
const AROUND: readonly (readonly number[])[] = Array.from({ length: BUB_V8_ROWS * BUB_COLS }, (_, index) =>
  neighbours(Math.floor(index / BUB_COLS), index % BUB_COLS)
    .filter(([r, c]) => inGrid(r, c, BUB_V8_ROWS))
    .map(([r, c]) => cellIndex(r, c)),
);
const around = (index: number): readonly number[] => AROUND[index]!;

/** Marks everything that hangs together with `from` (and is not marked yet), in `mark`. */
function reachV17(grid: readonly number[], from: number, mark: Uint8Array): number[] {
  const found = mark[from] ? [] : [from];
  mark[from] = 1;
  for (let k = 0; k < found.length; k++) for (const n of around(found[k]!)) if (grid[n] && !mark[n]) {
    mark[n] = 1;
    found.push(n);
  }
  return found;
}
/** Everything that hangs together with a bubble. */
function hangsWith(grid: readonly number[], from: number): number[] {
  return reachV17(grid, from, new Uint8Array(grid.length)).sort((a, b) => a - b);
}
/** Every bubble no root in `roots` holds. */
function looseV17(grid: readonly number[], roots: readonly number[]): number[] {
  const mark = new Uint8Array(grid.length);
  for (const root of roots) if (grid[root]) reachV17(grid, root, mark);
  const loose: number[] = [];
  for (let i = 0; i < grid.length; i++) if (grid[i] && !mark[i]) loose.push(i);
  return loose;
}

/** How many bubbles across a cluster can swing `dir` (-1 or 1): up to BUB_V17_SWING, stopping where it bumps. */
export function bubV17Swing(grid: readonly number[], cells: readonly number[], dir: number): number {
  const own = new Set(cells);
  let by = 0;
  for (let step = 1; step <= BUB_V17_SWING; step++) {
    const to = cells.map((i) => i + dir * step);
    const fits = cells.every((i, k) => {
      const col = (i % BUB_COLS) + dir * step;
      return col >= 0 && col < bubRowCols(Math.floor(i / BUB_COLS)) && (!grid[to[k]!] || own.has(to[k]!));
    });
    if (!fits) break;
    by = step;
    if (to.some((i) => around(i).some((n) => grid[n] && !own.has(n)))) break;
  }
  return by * dir;
}

/**
 * What a hit does, to its very end. `held` is the reef as it hung before the shot, `grid` the reef now (a bubble that
 * stuck included), `first` what the hit pops. Each wave: pop, drop what no root holds, swing what hangs by its last root;
 * then what a swing's bump matched pops as the next wave.
 */
export function bubV17Settle(held: readonly number[], grid: readonly number[], roots: readonly number[], first: readonly number[]): BubSettled {
  let now = [...grid];
  let was: readonly number[] = held;
  let standing = [...roots];
  let pop = [...first];
  const waves: BubWave[] = [];
  for (let guard = 0; guard < 8; guard++) {
    for (const i of pop) now[i] = 0;
    const left = standing.filter((i) => now[i]);
    const fallen = looseV17(now, left);
    for (const i of fallen) now[i] = 0;
    const wave: BubWave = { popped: pop, fallen, swings: [] };
    const moved = new Set<number>();
    const after = [...left];
    for (const root of [...left].sort((a, b) => a - b)) {
      const cells = hangsWith(now, after[left.indexOf(root)]!);
      if (left.some((r, k) => r !== root && cells.includes(after[k]!))) continue;
      // It hung from two roots or more before this wave and has one now: away from where the lost ones were.
      const mates = hangsWith(was, root).filter((i) => i !== root && standing.includes(i));
      if (!mates.length) continue;
      const lean = (root % BUB_COLS) * mates.length - mates.reduce((n, i) => n + (i % BUB_COLS), 0);
      const by = lean ? bubV17Swing(now, cells, lean > 0 ? 1 : -1) : 0;
      if (!by) continue;
      wave.swings.push({ cells, root, by });
      const values = cells.map((i) => now[i]!);
      for (const i of cells) now[i] = 0;
      cells.forEach((i, k) => {
        now[i + by] = values[k]!;
        moved.delete(i);
      });
      for (const i of cells) moved.add(i + by);
      after[left.indexOf(root)] = root + by;
    }
    waves.push(wave);
    standing = after;
    was = [...now];
    if (!moved.size) break;
    // Where a swing bumped: a colour that now runs across from a swung bubble to a still one, three or more of it.
    const met = new Set<number>();
    for (const i of moved) {
      if (!bubIsColour(now[i]!) || met.has(i)) continue;
      if (!around(i).some((n) => now[n] === now[i] && !moved.has(n))) continue;
      const group = colourGroup(now, i);
      if (group.length >= BUB_MIN_GROUP) for (const g of group) met.add(g);
    }
    if (!met.size) break;
    pop = [...met].sort((a, b) => a - b);
  }
  return { from: grid, grid: now, roots: standing.sort((a, b) => a - b), waves };
}

/** What a shot that stops in a free cell does: an ordinary bubble, a Joker or a Mine. */
export function bubV17Landing(grid: readonly number[], roots: readonly number[], landed: number, value: number): BubSettled {
  if (value === BUB_BOMB) {
    const row = Math.floor(landed / BUB_COLS);
    const x = bubCellX(row, landed % BUB_COLS);
    const blown: number[] = [];
    for (let i = 0; i < grid.length; i++) {
      if (!grid[i] || grid[i] === BUB_CHEST) continue;
      const r = Math.floor(i / BUB_COLS);
      const dx = bubCellX(r, i % BUB_COLS) - x;
      const dy = (r - row) * BUB_ROW_H;
      if (dx * dx + dy * dy <= BUB_V17_MINE_REACH * BUB_V17_MINE_REACH) blown.push(i);
    }
    return bubV17Settle(grid, grid, roots, blown);
  }
  if (value === BUB_JOKER) {
    const next = [...grid];
    const gone = new Set<number>();
    for (const colour of new Set(around(landed).map((i) => grid[i]!).filter(bubIsColour))) {
      next[landed] = colour;
      const group = colourGroup(next, landed);
      if (group.length >= BUB_MIN_GROUP) for (const i of group) if (i !== landed) gone.add(i);
    }
    return bubV17Settle(grid, grid, roots, [...gone].sort((a, b) => a - b));
  }
  const next = [...grid];
  next[landed] = value;
  const group = colourGroup(next, landed);
  return bubV17Settle(grid, next, roots, group.length >= BUB_MIN_GROUP ? group : []);
}

/** One tick of a Torpedo's run at normal speed: the shot's own flight, going on through what it meets. True when it is over. */
function bore(shot: { x: number; y: number; vx: number; vy: number }, grid: readonly number[], descents: number, hits: number[]): boolean {
  const leftWall = (BUB_WALL + BUB_R) * 256;
  const rightWall = (BUB_WORLD_W - BUB_WALL - BUB_R) * 256;
  const reach = (BUB_D - 2) * (BUB_D - 2);
  const ceiling = BUB_TOP + BUB_R + descents * BUB_ROW_H;
  const { vy } = shot;
  for (let sub = 0; sub < 4; sub++) {
    shot.x += sub === 3 ? shot.vx - 3 * Math.trunc(shot.vx / 4) : Math.trunc(shot.vx / 4);
    shot.y += sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);
    if (shot.x < leftWall) {
      shot.x = leftWall + (leftWall - shot.x);
      shot.vx = -shot.vx;
    } else if (shot.x > rightWall) {
      shot.x = rightWall - (shot.x - rightWall);
      shot.vx = -shot.vx;
    }
    const xPx = Math.trunc(shot.x / 256);
    const yPx = Math.trunc(shot.y / 256);
    const from = Math.max(0, Math.floor((yPx - ceiling) / BUB_ROW_H) - 1);
    for (let row = from; row < Math.min(BUB_V8_ROWS, from + 4); row++)
      for (let col = 0; col < bubRowCols(row); col++) {
        const index = cellIndex(row, col);
        if (!grid[index] || hits.includes(index)) continue;
        const dx = bubCellX(row, col) - xPx;
        const dy = bubCellY(row, descents) - yPx;
        if (dx * dx + dy * dy > reach) continue;
        if (grid[index] === BUB_CHEST) return true;
        hits.push(index);
        if (hits.length >= BUB_V17_TORPEDO_HITS) return true;
      }
    if (yPx <= ceiling) return true;
  }
  return false;
}

/** The shot the gun would fire now: the earned one in it, or the loaded bubble. */
export function bubV17Loaded(state: BubState): number {
  return state.arm ? BUB_SPECIALS[state.arm - 1]! : (state.queue[state.queueAt] ?? 0);
}

/** What the gun's shot would do on a line, to its end (the aim preview; null where it cannot be fired). */
export interface BubV17Seen {
  value: number;
  /** Where it stops: its cell, or null for a Torpedo, which ends at (x, y). */
  cell: number | null;
  x: number;
  y: number;
  ticks: number;
  settled: BubSettled;
  /** Bubbles dropped and chests freed, all told, and the seats it would fill. */
  drops: number;
  chests: number;
  earns: [boolean, boolean, boolean];
}
export function bubV17See(state: BubState, vx: number, vy: number): BubV17Seen | null {
  const value = bubV17Loaded(state);
  if (!state.seats || !state.roots || state.flightColour || !value || vy >= 0) return null;
  const { grid, roots, descents } = state;
  if (value === BUB_LINE) {
    const shot = launchV16(vx, vy);
    const hits: number[] = [];
    let ticks = 1;
    while (!bore(shot, grid, descents, hits) && ticks < BUB_RUN_TICKS) ticks++;
    return seen(state, value, null, Math.trunc(shot.x / 256), Math.trunc(shot.y / 256), ticks, bubV17Settle(grid, grid, roots, [...hits].sort((a, b) => a - b)));
  }
  const aim = bubV16Aim(grid, descents, vx, vy);
  return aim && bubV17SeeAt(state, aim.cell, aim.ticks);
}
/** The same for a shot known to stop in a cell (not a Torpedo). */
export function bubV17SeeAt(state: BubState, cell: number, ticks = 0): BubV17Seen {
  const value = bubV17Loaded(state);
  const row = Math.floor(cell / BUB_COLS);
  return seen(state, value, cell, bubCellX(row, cell % BUB_COLS), bubCellY(row, state.descents), ticks, bubV17Landing(state.grid, state.roots!, cell, value));
}
/** The state a seen shot leaves, the clock apart (the planning players and the intro's search; a run is only ever stepped). */
export function bubV17Fired(state: BubState, shot: BubV17Seen): BubState {
  const next: BubState = { ...state };
  if (next.arm) next.seats = next.seats!.map((v, k) => (k === next.arm! - 1 ? 0 : v));
  else next.queueAt += 1;
  next.arm = 0;
  settledV17(next, shot.value, shot.settled);
  return next;
}
function seen(state: BubState, value: number, cell: number | null, x: number, y: number, ticks: number, settled: BubSettled): BubV17Seen {
  const { drops, chests } = bubV17Tally(state.grid, settled);
  const seats = state.arm ? state.seats!.map((v, k) => (k === state.arm! - 1 ? 0 : v)) : state.seats!;
  const after = earnV17({ seats, run: state.run ?? 0, pair: state.pair ?? 0 }, state.arm ? 0 : value, settled, drops, chests);
  return { value, cell, x, y, ticks, settled, drops, chests, earns: after.seats.map((v, k) => v > seats[k]!) as [boolean, boolean, boolean] };
}

/** Every bubble a shot drops, over all its waves, and the chests among them (a swing carries a chest along with it). */
export function bubV17Tally(before: readonly number[], settled: BubSettled): { drops: number; chests: number } {
  let drops = 0;
  for (const wave of settled.waves) drops += wave.fallen.length;
  const count = (grid: readonly number[]) => grid.reduce((n, v) => n + (v === BUB_CHEST ? 1 : 0), 0);
  return { drops, chests: count(before) - count(settled.grid) };
}

/** The seats after a shot. `ordinary` is the colour fired, 0 for an earned shot (which leaves the run of matches alone). */
function earnV17(was: { seats: readonly number[]; run: number; pair: number }, ordinary: number, settled: BubSettled, drops: number, chests: number): { seats: number[]; run: number; pair: number } {
  const seats = [...was.seats];
  let { run, pair } = was;
  if (ordinary) run = seats[0] || !settled.waves[0]!.popped.length ? 0 : run + 1;
  if (run >= BUB_V17_EARN[0]) {
    seats[0] = 1;
    run = 0;
  }
  if (!seats[1] && drops >= BUB_V17_EARN[1]) seats[1] = 1;
  if (!seats[2]) pair += chests;
  if (pair >= BUB_V17_EARN[2]) {
    seats[2] = 1;
    pair = 0;
  }
  return { seats, run, pair };
}

/** The reef, its roots and the queue at a level, all from the seed. */
function initShots(seed: number, level: BubV16Level): BubState {
  const set = BUB_V17_LEVELS[level];
  const base = set.widths.length ? initClusters(seed, level, set) : { ...initRoots(seed, level), every: set.every, trail: set.trail };
  return { ...base, seats: [0, 0, 0], run: 0, pair: 0, arm: 0, busy: 0, hits: [], specials: 0, earned: 0, swung: 0, chained: 0, jokers: 0, bombs: 0, lines: 0 };
}

/** Two clusters hanging side by side, wide at the ceiling and drawn in to a point, each from its roots. */
function initClusters(seed: number, level: BubV16Level, set: BubV17Rules): BubState {
  let rng = seed | 0;
  const draw = (n: number): number => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const grid = new Array<number>(BUB_V8_ROWS * BUB_COLS).fill(0);
  const section = new Array<number>(grid.length).fill(-1);
  // Places are counted in half bubbles from the left: even on even rows, odd on odd ones.
  const turn = draw(2);
  const widths = set.widths.map((_, k) => set.widths[turn ? set.widths.length - 1 - k : k]!);
  const spare = BUB_COLS - widths.reduce((n, w) => n + w, 0);
  // At least one empty column between them; the rest is swinging room, at a wall or in the middle.
  const room = [0, 1, 0];
  for (let n = 1; n < spare; n++) room[draw(3)]! += 1;
  const from = [2 * room[0]!, 2 * (room[0]! + widths[0]! + room[1]!)];
  const edge: [number, number][][] = [];
  for (let k = 0; k < widths.length; k++) {
    const first = from[k]!;
    const last = first + 2 * (widths[k]! - 1);
    // How far a cluster may lean out on the odd rows: half a bubble, but never so that the two touch.
    const low = Math.max(0, first - (k === 0 || room[1]! > 1 ? 1 : 0));
    const high = Math.min(18, last + 1);
    const rows: [number, number][] = [[first, last]];
    for (let row = 1; row < set.rows; row++) {
      const [l, r] = rows[row - 1]!;
      const tip = set.rows - 1 - set.full;
      const want = row <= set.full ? widths[k]! - (row % 2 && draw(3) === 0 ? 1 : 0) : Math.max(1, Math.ceil(((widths[k]! - 0.5) * (set.rows - 1 - row)) / Math.max(1, tip)) + draw(2));
      const fits: [number, number][] = [];
      for (let wide = Math.min(want, widths[k]!); wide >= 1 && !fits.length; wide--)
        for (let at = l - 1; at + 2 * (wide - 1) <= r + 1; at += 2) if (at >= low && at + 2 * (wide - 1) <= high) fits.push([at, at + 2 * (wide - 1)]);
      rows.push(fits[draw(fits.length)]!);
    }
    edge.push(rows);
    rows.forEach(([l, r], row) => {
      for (let p = l; p <= r; p += 2) section[cellIndex(row, (p - (row % 2)) / 2)] = k;
    });
  }
  // Bridges: whole rows filled from one cluster to the other, never next to each other.
  const bridged: number[] = [];
  for (let guard = 0; bridged.length < set.links && guard < 200; guard++) {
    const row = 2 + draw(set.rows - 5);
    if (bridged.some((r) => Math.abs(r - row) < 3)) continue;
    bridged.push(row);
    for (let p = edge[0]![row]![1] + 2; p < edge[1]![row]![0]; p += 2) section[cellIndex(row, (p - (row % 2)) / 2)] = 0;
  }
  // The roots: one or two a cluster, two never on bubbles side by side.
  const each = turn ? [...set.rootsEach].reverse() : [...set.rootsEach];
  const roots: number[] = [];
  widths.forEach((wide, k) => {
    const left = from[k]! / 2;
    if (each[k] === 1) {
      roots.push(left + draw(wide));
      return;
    }
    const pairs: [number, number][] = [];
    for (let a = 0; a < wide; a++) for (let b = a + 2; b < wide; b++) pairs.push([a, b]);
    const [a, b] = pairs[draw(pairs.length)]!;
    roots.push(left + a, left + b);
  });
  const near = (index: number) => around(index).filter((i) => section[i]! >= 0);
  // Colour patches, grown over touching cells from the roots down.
  for (const start of [...roots, ...section.flatMap((k, index) => (k >= 0 ? [index] : []))]) {
    if (grid[start]) continue;
    const [least, most] = Math.floor(start / BUB_COLS) >= set.deep ? set.tips : set.patch;
    const size = least + draw(most - least + 1);
    const patch = [start];
    while (patch.length < size) {
      const open = [...new Set(patch.flatMap(near))].filter((i) => !grid[i] && !patch.includes(i)).sort((a, b) => a - b);
      if (!open.length) break;
      patch.push(open[draw(open.length)]!);
    }
    const beside = new Set(patch.flatMap(near).map((i) => grid[i]!));
    const free = Array.from({ length: set.colours }, (_, i) => bubColourValue(i)).filter((v) => !beside.has(v));
    const colour = free.length ? free[draw(free.length)]! : bubColourValue(draw(set.colours));
    for (const index of patch) grid[index] = colour;
  }
  // Six chests, three a cluster, never touching, in place of a bubble below chestRow.
  const chests: number[] = [];
  for (let guard = 0; chests.length < BUB_V8_CHESTS && guard < 600; guard++) {
    const k = guard < 300 ? chests.length % widths.length : draw(widths.length);
    const cells = section.flatMap((v, index) => (v === k && Math.floor(index / BUB_COLS) >= set.chestRow && !chests.includes(index) && !near(index).some((i) => chests.includes(i)) ? [index] : []));
    if (cells.length) chests.push(cells[draw(cells.length)]!);
  }
  for (const index of chests) grid[index] = BUB_CHEST;
  const queue: number[] = [];
  while (queue.length < BUB_QUEUE) {
    const bag = Array.from({ length: set.colours * 2 }, (_, i) => bubColourValue(i % set.colours));
    while (bag.length) queue.push(bag.splice(draw(bag.length), 1)[0]!);
  }
  queue.length = BUB_QUEUE;
  const gun = BUB_LAGOON_H - BUB_SHOOTER_LIFT;
  const orig: number[] = grid.map((v) => (v ? 1 : 0));
  const total = orig.reduce((n, v) => n + v, 0) - chests.length;
  return bandInit({
    tick: 0, rng, grid, queue, queueAt: 0, descents: 0, shots: 0, popped: 0, dropped: 0, flightColour: 0,
    x: BUB_SHOOTER_X * 256, y: gun * 256, vx: 0, vy: 0, cleared: false, dead: false, endedTick: 0, startCount: total,
    rev: BUB_REV, worldH: BUB_LAGOON_H, danger: gun - 94, reef: 1, std: 1, fast: 1, boost: 0, chests: 0,
    lv: BUB_V16_ORDER.indexOf(level) + 1, every: set.every, colours: set.colours, trail: set.trail,
    roots, orig, origTotal: total, origCleared: 0, swaps: 0,
  });
}

/** The last shot as the drawing plays it: the tick it ended, what it was, where, and the reef and roots as it met them. */
export interface BubLastShot {
  tick: number;
  value: number;
  x: number;
  y: number;
  descents: number;
  grid: readonly number[];
  roots: readonly number[];
  waves: readonly BubWave[];
  /** The seats it filled. */
  earned: readonly number[];
}

/** A shot is over: count what it did, fill the seats, step the reef down when it is due, and see whether the run ends. */
function settledV17(next: BubState, value: number, settled: BubSettled): void {
  const special = bubIsSpecial(value);
  const { drops, chests } = bubV17Tally(next.grid, settled);
  // The reef's own bubbles keep their mark through a swing.
  let orig = [...next.orig!];
  let own = 0;
  let popped = 0;
  let chest = [...next.grid];
  for (const wave of settled.waves) {
    for (const i of [...wave.popped, ...wave.fallen]) {
      if (orig[i] && chest[i] !== BUB_CHEST) own += 1;
      orig[i] = 0;
      chest[i] = 0;
    }
    popped += wave.popped.length;
    for (const { cells, by } of wave.swings) {
      const marks = cells.map((i) => [orig[i]!, chest[i]!] as const);
      orig = orig.map((v, i) => (cells.includes(i) ? 0 : v));
      chest = chest.map((v, i) => (cells.includes(i) ? 0 : v));
      cells.forEach((i, k) => {
        orig[i + by] = marks[k]![0];
        chest[i + by] = marks[k]![1];
      });
    }
  }
  const was = next.seats!.reduce((n, v) => n + v, 0);
  const earned = earnV17({ seats: next.seats!, run: next.run ?? 0, pair: next.pair ?? 0 }, special ? 0 : value, settled, drops, chests);
  next.last = {
    tick: next.tick, value, x: next.x, y: next.y, descents: next.descents, grid: settled.from, roots: next.roots!, waves: settled.waves,
    earned: earned.seats.flatMap((v, k) => (v > next.seats![k]! ? [k] : [])),
  };
  Object.assign(next, earned);
  next.earned = (next.earned ?? 0) + earned.seats.reduce((n, v) => n + v, 0) - was;
  if (special && settled.waves[0]!.popped.length) {
    // The counters the replay's moments, the sounds and the reveal already read (bubbleRev 2's).
    if (value === BUB_JOKER) next.jokers = (next.jokers ?? 0) + 1;
    else if (value === BUB_BOMB) next.bombs = (next.bombs ?? 0) + 1;
    else next.lines = (next.lines ?? 0) + 1;
    next.lastSpecial = value;
    next.lastSpecialCleared = settled.waves[0]!.popped.length;
  }
  next.flightColour = 0;
  next.boost = 0;
  next.hits = [];
  next.grid = settled.grid;
  next.roots = settled.roots;
  next.orig = orig;
  next.origCleared = (next.origCleared ?? 0) + own;
  next.chests = (next.chests ?? 0) + chests;
  next.popped += popped;
  next.dropped += drops;
  const swings = settled.waves.reduce((n, w) => n + w.swings.length, 0);
  next.swung = (next.swung ?? 0) + swings;
  next.chained = (next.chained ?? 0) + settled.waves.length - 1;
  next.busy = settled.waves.filter((w) => w.swings.length).length * BUB_V17_SWING_TICKS + (settled.waves.length - 1) * BUB_V17_CHAIN_TICKS;
  if (!special) {
    next.shots += 1;
    if (next.shots % (next.every ?? BUB_DESCEND_EVERY) === 0) next.descents += 1;
  }
  if (!orig.includes(1)) next.cleared = true;
  else if (reachedShooter(next.grid, next.descents, bubDangerLine(next))) next.dead = true;
}

function stepV17(state: BubState, input: ArcadeInputEvent | null): BubState {
  if (isOver(state)) return state;
  const next: BubState = { ...state, tick: state.tick + 1 };
  const busy = next.busy ?? 0;
  if (busy) next.busy = busy - 1;
  if (input && next.flightColour === 0) {
    if (input.k === BUB_INPUT_SWAP && next.queueAt + 1 < next.queue.length) {
      // With an earned shot in the gun, the tap takes it out again.
      if (next.arm) next.arm = 0;
      else {
        const queue = [...next.queue];
        queue[next.queueAt] = next.queue[next.queueAt + 1]!;
        queue[next.queueAt + 1] = next.queue[next.queueAt]!;
        next.queue = queue;
        next.swaps = (next.swaps ?? 0) + 1;
      }
    } else if (input.k === BUB_INPUT_ARM) {
      next.arm = input.a > 0 && input.a !== next.arm && next.seats![input.a - 1] ? input.a : 0;
    } else if (input.k === BUB_INPUT_SHOT && input.b < 0 && !busy && (next.arm || next.queueAt < next.queue.length)) {
      Object.assign(next, launchV16(input.a, input.b));
      next.flightColour = bubV17Loaded(next);
      next.boost = clampInt(input.c | 0, 0, BUB_V12_FAST_MAX);
      if (next.arm) {
        next.seats = next.seats!.map((v, k) => (k === next.arm! - 1 ? 0 : v));
        next.specials = (next.specials ?? 0) + 1;
        next.arm = 0;
      } else next.queueAt += 1;
    }
  }
  // A fast shot covers the same path sooner; at the buzzer the shot in the air flies on to its end.
  const runs = next.tick >= BUB_RUN_TICKS ? BUB_RUN_TICKS : 1 + (next.boost ?? 0);
  const value = next.flightColour;
  if (value) {
    const shot = { x: next.x, y: next.y, vx: next.vx, vy: next.vy };
    if (value === BUB_LINE) {
      const hits = [...(next.hits ?? [])];
      let done = false;
      for (let k = 0; k < runs && !done; k++) done = bore(shot, next.grid, next.descents, hits);
      Object.assign(next, shot);
      next.hits = hits;
      if (done) settledV17(next, value, bubV17Settle(next.grid, next.grid, next.roots!, [...hits].sort((a, b) => a - b)));
    } else {
      let landed: number | null = null;
      for (let k = 0; k < runs && landed === null; k++) landed = flyV16(shot, next.grid, next.descents);
      Object.assign(next, shot);
      if (landed !== null) settledV17(next, value, bubV17Landing(next.grid, next.roots!, landed, value));
    }
  }
  if (isOver(next)) next.endedTick = next.tick;
  return next;
}

const V17 = BUB_V17_LEVELS;
export const BUB_V17_STD_SPEC: StdSpec = {
  field: "bubbleRev",
  rev: BUB_REV_SHOTS,
  parts: [
    BUB_V16_STD_SPEC.parts[0]!,
    BUB_V16_STD_SPEC.parts[1]!,
    { key: "shots", label: "Shots", max: BUB_V16_SHOTS_MAX, how: `clear the reef in few shots, earned shots not counted: all of it in ${V17.easy.par} shots on Easy, ${V17.normal.par} Normal, ${V17.hard.par} Hard, ${V17.expert.par} Expert, falling to 0 at ${V17.easy.none}, ${V17.normal.none}, ${V17.hard.none} and ${V17.expert.none}` },
  ],
};

const shotsGames = new Map<BubV16Level, ArcadeGame<BubState, ArcadeInputEvent | null>>();
/** bubbleRev 17 at a level (anything else is Normal). */
export function bubbleShotsGame(level?: unknown): ArcadeGame<BubState, ArcadeInputEvent | null> {
  const name = bubV16LevelName(level);
  let game = shotsGames.get(name);
  if (!game) {
    game = {
      ...bubbleGame,
      init: (seed) => initShots(seed, name),
      step: bandStep(stepV17),
      score: (state) => stdScore(bubbleStdParts(state) ?? [], Boolean(state.acted)),
      inputRanges: BUB_INPUT_RANGES_V17,
    };
    shotsGames.set(name, game);
  }
  return game;
}
