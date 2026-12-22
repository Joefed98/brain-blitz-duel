/**
 * The Divide (Joulz, Dec 2026; docs/arcade-standard/divide.md): claim the land, born on the arcade scoring standard
 * (`divideRev` 1). Built to the signed round-4 mockup (gallery #752, games/divide.md; Joe signed it on 19 Dec 2026).
 *
 * The field is a grid of 20 × 34 cells (24 world px each, 480 × 816 world px). The outer two cells all round are your
 * land from the start; the 16 × 30 cells inside (480 cells) are the open field. You are a spark. A swipe sets your
 * heading and the spark runs cell to cell (one cell every 6 ticks) and turns only on a cell's centre.
 *
 *  - On your own land you are safe. You run until the field's edge stops you; a tap stops you (on your own land only).
 *  - The moment you step off your land you lay a trail, and the trail is exposed: if a spark touches it (its core
 *    within reach of the trail line, DIVIDE_HIT), the trail is cut: you lose a life, the trail is wiped and you are
 *    put back where you left your land. A heading into your own trail is refused (you keep going, or stop if you were
 *    heading there), and so is turning straight back while out.
 *  - Come back to your land and the loop closes: the trail becomes land, and every open pocket the trail cut off that
 *    holds no spark is claimed too (a spark's cell keeps its pocket open; when no pocket holds a spark, the biggest
 *    stays open, the first in reading order on a tie, so one loop can never take the whole field). You stop at home.
 *  - The back-to-back chain: a loop that claims at least 5 % of the field (DIVIDE_CHAIN_FLOOR, 24 cells) closed within
 *    6 s (DIVIDE_CHAIN_WINDOW) of the last such loop raises the chain, ×2 then ×3 (the cap); a ×2 loop is worth 5 Chain
 *    points and a ×3 loop 10, up to 20. Smaller loops neither join nor break it; a cut breaks it.
 *  - Three gold beacons sit in the open field; one is yours once its cell is land.
 *  - Three lives, 60 s. The run ends at the buzzer, on the third cut, or once there is nothing left to earn (the land
 *    target reached, all three beacons and the Chain part full).
 *
 * Sparks never aim at you: loops run round seeded rectangles at seeded speeds, bouncers cross the field and bounce off
 * its walls (the edge of the open field), and Expert's edge patrol runs round your starting ground's inner ring for the
 * last 15 s. Every spark's place is a pure function of the tick (divideHazardAt) and none reacts to your land, so a still
 * or a replay draws the same field. Rooms are identical: the sparks and beacons are dealt at init from the seed.
 *
 * Input (one event a tick, the phone's log): kind DIVIDE_INPUT, `a` = 1 up, 2 right, 3 down, 4 left, 5 a tap (stop).
 *
 * Scoring (divideRev 1, the arcade standard; 200 in all): Land 100 on a straight line of the field claimed, full at the
 * level's target; Beacons 40, a share of the three; Clean 25 once the target is reached, less 10 for each cut; Chain 20
 * (5 a ×2 loop, 10 a ×3 loop); Speed 15, full with the target reached by the level's par, to 0 at the buzzer. Any run
 * that played scores at least 1; no input scores 0.
 *
 * **divideRev 2** (22 Dec 2026; docs/gameplay/games/divide.md) changes the chain alone: a capture joins it only when it is
 * *deep*, that is the spark went at least DIVIDE_DEEP.depth cells from the nearest land owned when it left, corners included, **and** closing
 * claimed at least DIVIDE_DEEP.cells. A shallow capture keeps its land and beacons, scores no chain points and leaves the
 * chain and its timer exactly as they were. Everything else, and every divideRev 1 round, is as it was.
 *
 * Integer maths only: positions in 1/256 world px, squared distances, no floats, no wall clock, the engine's PRNG for
 * the deal. `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { DIVIDE_DEEP, DIVIDE_LEVELS, DIVIDE_LEVELS_V2, type DivideLevel } from "./divideLevels";

export { DIVIDE_DEEP, DIVIDE_LEVELS, DIVIDE_LEVELS_V2, type DivideLevel };

/** divideRev 1 (19 Dec 2026): stored rounds. */
export const DIVIDE_REV = 1;
/** divideRev 2 (22 Dec 2026): only deep captures join the chain. */
export const DIVIDE_REV_DEEP = 2;
/** The stamp new rounds are dealt. */
export const DIVIDE_REV_DEALT = DIVIDE_REV_DEEP;

/** The levels a stamp plays by. */
export function divideLevelsAt(rev: number): Readonly<Record<Level, DivideLevel>> {
  return rev >= DIVIDE_REV_DEEP ? DIVIDE_LEVELS_V2 : DIVIDE_LEVELS;
}

export const DIVIDE_COLS = 20;
export const DIVIDE_ROWS = 34;
/** The starting land: this many cells all round. */
export const DIVIDE_BORDER = 2;
/** A cell, world px. */
export const DIVIDE_CELL = 24;
export const DIVIDE_W = DIVIDE_COLS * DIVIDE_CELL;
export const DIVIDE_H = DIVIDE_ROWS * DIVIDE_CELL;
/** A cell in 1/256 px. */
export const DIVIDE_CU = DIVIDE_CELL * 256;
/** The open field: 16 × 30 = 480 cells. */
export const DIVIDE_FIELD = (DIVIDE_COLS - 2 * DIVIDE_BORDER) * (DIVIDE_ROWS - 2 * DIVIDE_BORDER);
/** The spark's speed: a cell every 6 ticks (1/256 px a tick). */
export const DIVIDE_SPEED = DIVIDE_CU / 6;
export const DIVIDE_RUN_TICKS = 60 * 60;
export const DIVIDE_LIVES = 3;
/** A spark's core radius and the trail's half width (world px): a cut is the core touching the trail line. */
export const DIVIDE_SPARK_R = 9;
export const DIVIDE_TRAIL_W = 3;
export const DIVIDE_HIT = (DIVIDE_SPARK_R + DIVIDE_TRAIL_W) * 256;
/** A near miss ("Close!"): a spark's centre within this of the trail line without cutting it (display only). */
export const DIVIDE_NEAR = 34 * 256;
/** The back-to-back chain: the window (ticks) and the floor (cells: 5 % of the 480). */
export const DIVIDE_CHAIN_WINDOW = 6 * 60;
export const DIVIDE_CHAIN_FLOOR = 24;
export const DIVIDE_CHAIN_CAP = 3;
export const DIVIDE_BEACONS = 3;

export const DIVIDE_INPUT = 11;
export const DIVIDE_UP = 1;
export const DIVIDE_RIGHT = 2;
export const DIVIDE_DOWN = 3;
export const DIVIDE_LEFT = 4;
export const DIVIDE_TAP = 5;
const DC = [0, 0, 1, 0, -1];
const DR = [0, -1, 0, 1, 0];
const REVERSE = [0, 3, 4, 1, 2];

export function divideLevelOf(level?: Level | null): Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/** Cells needed for the level's target (rounded up). */
export function divideTargetCells(lv: DivideLevel): number {
  return Math.ceil((lv.target * DIVIDE_FIELD) / 100);
}

export const divideCell = (c: number, r: number) => r * DIVIDE_COLS + c;
export const divideIsBorder = (c: number, r: number) =>
  c < DIVIDE_BORDER || r < DIVIDE_BORDER || c >= DIVIDE_COLS - DIVIDE_BORDER || r >= DIVIDE_ROWS - DIVIDE_BORDER;
/** A cell's centre, 1/256 px. */
export const divideCentre = (cr: number) => cr * DIVIDE_CU + (DIVIDE_CU >> 1);

/* ================================ Sparks ================================ */

export const DIVIDE_LOOP = 0;
export const DIVIDE_BOUNCE = 1;
export const DIVIDE_PATROL = 2;

/** A spark (a hazard). Loops and the patrol run round a rectangle of cell centres; bouncers cross the field. 1/256 px. */
export interface DivideHazard {
  k: number;
  /** Loop / patrol: the rectangle (centres). Bounce: the walls its centre bounces between. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Loop / patrol: the start along the perimeter and the signed speed. Bounce: the start point. */
  s0: number;
  v: number;
  sx: number;
  sy: number;
  /** Bounce: its velocity. */
  vx: number;
  vy: number;
  /** The tick it starts (the patrol; 0 otherwise). */
  from: number;
}

export interface DividePlan {
  hazards: readonly DivideHazard[];
  /** Beacon cells (indices), three. */
  beacons: readonly number[];
}

function mod(a: number, n: number): number {
  const m = a % n;
  return m < 0 ? m + n : m;
}

/** A point at `s` along a rectangle's perimeter, clockwise from its top-left corner. */
function perimeterAt(h: DivideHazard, s: number): { x: number; y: number } {
  const w = h.x1 - h.x0;
  const hh = h.y1 - h.y0;
  const p = mod(s, 2 * (w + hh));
  if (p < w) return { x: h.x0 + p, y: h.y0 };
  if (p < w + hh) return { x: h.x1, y: h.y0 + p - w };
  if (p < 2 * w + hh) return { x: h.x1 - (p - w - hh), y: h.y1 };
  return { x: h.x0, y: h.y1 - (p - 2 * w - hh) };
}

function tri(u: number, lo: number, hi: number): number {
  const span = hi - lo;
  const m = mod(u - lo, 2 * span);
  return lo + (m <= span ? m : 2 * span - m);
}

/** Whether a spark is out on the field at this tick (the patrol only from its start). */
export function divideHazardLive(h: DivideHazard, tick: number): boolean {
  return tick >= h.from;
}

/** A spark's centre at a tick, 1/256 px: a pure function of the tick. */
export function divideHazardAt(h: DivideHazard, tick: number): { x: number; y: number } {
  if (h.k === DIVIDE_BOUNCE) return { x: tri(h.sx + h.vx * tick, h.x0, h.x1), y: tri(h.sy + h.vy * tick, h.y0, h.y1) };
  const t = Math.max(0, tick - h.from);
  return perimeterAt(h, h.s0 + h.v * t);
}

const ANGLES: readonly (readonly [number, number])[] = [[1, 1], [2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [1, 3], [4, 3], [3, 4]];

/** Cells a loop's route runs over (its rectangle's ring of cells). */
export function divideRouteCells(h: DivideHazard): number[] {
  if (h.k === DIVIDE_BOUNCE) return [];
  const c0 = Math.floor(h.x0 / DIVIDE_CU);
  const c1 = Math.floor(h.x1 / DIVIDE_CU);
  const r0 = Math.floor(h.y0 / DIVIDE_CU);
  const r1 = Math.floor(h.y1 / DIVIDE_CU);
  const out: number[] = [];
  for (let c = c0; c <= c1; c++) out.push(divideCell(c, r0), divideCell(c, r1));
  for (let r = r0 + 1; r < r1; r++) out.push(divideCell(c0, r), divideCell(c1, r));
  return out;
}

/** The whole field, dealt from the seed at init: every spark and beacon. */
export function dividePlan(seed: number, levelName: Level = "normal", rev: number = DIVIDE_REV): DividePlan & { rng: number } {
  const lv = divideLevelsAt(rev)[divideLevelOf(levelName)];
  let rng = seed | 0;
  const draw = (n: number) => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const range = (pair: readonly [number, number]) => pair[0] + draw(pair[1] - pair[0] + 1);
  const B = DIVIDE_BORDER;
  const hazards: DivideHazard[] = [];
  const rects: [number, number, number, number][] = [];
  for (let i = 0; i < lv.loops; i++) {
    let rect: [number, number, number, number] | null = null;
    for (let tries = 0; tries < 60 && !rect; tries++) {
      const w = 4 + draw(6);
      const h = 5 + draw(12);
      const c0 = B + draw(DIVIDE_COLS - 2 * B - w);
      const r0 = B + draw(DIVIDE_ROWS - 2 * B - h);
      const cand: [number, number, number, number] = [c0, r0, c0 + w, r0 + h];
      if (rects.every(([a0, b0, a1, b1]) => cand[2] < a0 - 1 || cand[0] > a1 + 1 || cand[3] < b0 - 1 || cand[1] > b1 + 1)) rect = cand;
    }
    if (!rect) rect = i === 0 ? [B, B, B + 6, B + 10] : [DIVIDE_COLS - B - 7, DIVIDE_ROWS - B - 11, DIVIDE_COLS - B - 1, DIVIDE_ROWS - B - 1];
    rects.push(rect);
    const [c0, r0, c1, r1] = rect;
    const x0 = divideCentre(c0);
    const y0 = divideCentre(r0);
    const x1 = divideCentre(c1);
    const y1 = divideCentre(r1);
    const per = 2 * (x1 - x0 + y1 - y0);
    const v = range(lv.loopSpeed) * (draw(2) ? 1 : -1);
    hazards.push({ k: DIVIDE_LOOP, x0, y0, x1, y1, s0: draw(per >> 8) << 8, v, sx: 0, sy: 0, vx: 0, vy: 0, from: 0 });
  }
  const lo = B * DIVIDE_CU + DIVIDE_SPARK_R * 256;
  const hiX = (DIVIDE_COLS - B) * DIVIDE_CU - DIVIDE_SPARK_R * 256;
  const hiY = (DIVIDE_ROWS - B) * DIVIDE_CU - DIVIDE_SPARK_R * 256;
  for (let i = 0; i < lv.bouncers; i++) {
    const v = range(lv.bounceSpeed);
    const [ax, ay] = ANGLES[draw(ANGLES.length)]!;
    const len = isqrt((ax * ax + ay * ay) << 16);
    const vx = Math.floor((v * ax * 256) / len) * (draw(2) ? 1 : -1);
    const vy = Math.floor((v * ay * 256) / len) * (draw(2) ? 1 : -1);
    // Start in a band of its own (top, middle, bottom thirds), away from the walls.
    const band = Math.floor((DIVIDE_ROWS - 2 * B - 6) / Math.max(1, lv.bouncers));
    const sx = (B + 3) * DIVIDE_CU + draw((DIVIDE_COLS - 2 * B - 6) * 256) * 24;
    const sy = (B + 3 + band * i) * DIVIDE_CU + draw(Math.max(1, band) * 256) * 24;
    hazards.push({ k: DIVIDE_BOUNCE, x0: lo, y0: lo, x1: hiX, y1: hiY, s0: 0, v, sx, sy, vx, vy, from: 0 });
  }
  if (lv.patrolSpeed > 0) {
    const x0 = divideCentre(1);
    const y0 = divideCentre(1);
    const x1 = divideCentre(DIVIDE_COLS - 2);
    const y1 = divideCentre(DIVIDE_ROWS - 2);
    const per = 2 * (x1 - x0 + y1 - y0);
    hazards.push({ k: DIVIDE_PATROL, x0, y0, x1, y1, s0: draw(per >> 8) << 8, v: lv.patrolSpeed * (draw(2) ? 1 : -1), sx: 0, sy: 0, vx: 0, vy: 0, from: lv.patrolFrom });
  }
  // Beacons: one in each third of the field (a random order of thirds), at least two cells off a loop's route and the
  // border, and apart.
  const route = new Set<number>();
  for (const h of hazards) for (const c of divideRouteCells(h)) if (h.k === DIVIDE_LOOP) route.add(c);
  const nearRoute = (c: number, r: number) => {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (route.has(divideCell(c + dc, r + dr))) return true;
    return false;
  };
  const beacons: number[] = [];
  const thirds = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = draw(i + 1);
    [thirds[i], thirds[j]] = [thirds[j]!, thirds[i]!];
  }
  const inner = DIVIDE_ROWS - 2 * B - 4;
  for (const third of thirds) {
    let pick = -1;
    for (let tries = 0; tries < 80 && pick < 0; tries++) {
      const c = B + 2 + draw(DIVIDE_COLS - 2 * B - 4);
      const r = B + 2 + Math.floor((third * inner) / 3) + draw(Math.floor(inner / 3));
      if (tries < 60 && nearRoute(c, r)) continue;
      if (beacons.some((b) => Math.abs((b % DIVIDE_COLS) - c) + Math.abs(Math.floor(b / DIVIDE_COLS) - r) < 4)) continue;
      pick = divideCell(c, r);
    }
    if (pick < 0) pick = divideCell(B + 3 + third * 4, B + 3 + Math.floor((third * inner) / 3));
    beacons.push(pick);
  }
  return { hazards, beacons, rng };
}

/* ================================ State ================================ */

/** A moment for the renderer's juice: 1 a loop closed (v = cells gained), 2 a cut, 3 a near miss, 4 a beacon taken,
 * 5 the chain rose (v = ×n), 6 the target reached, 7 (divideRev 2) this trip is deep enough. x, y in whole world px. */
export interface DividePop {
  t: number;
  k: number;
  x: number;
  y: number;
  v: number;
}

/** A closed loop, as the reveal numbers it. */
export interface DivideLoop {
  t: number;
  /** Cells it claimed (the trail and the pockets). */
  n: number;
  /** Its bounding box in cells (inclusive) and the cell the loop closed on. */
  c0: number;
  r0: number;
  c1: number;
  r1: number;
  at: number;
  /** The chain it closed at (1–3; 0 below the floor). */
  chain: number;
  /** A spark came close to its trail. */
  near: number;
  /** divideRev 2: the furthest the trip went from your land, in cells. */
  depth?: number;
}

export interface DivideState {
  rev: number;
  level?: Level;
  lv: DivideLevel;
  plan: DividePlan;
  tick: number;
  rng: number;
  /** 1 = land, 0 = open, per cell (row major). Copied only when a loop closes. */
  owned: readonly number[];
  /** Open-field cells owned. */
  land: number;
  /** The trail's cells in order (empty at home) and the land cell it left from (−1 at home). */
  trail: readonly number[];
  anchor: number;
  /** The spark, 1/256 px, its heading and the heading asked for. */
  px: number;
  py: number;
  dir: number;
  want: number;
  lives: number;
  cuts: number;
  /** Beacons taken (bitmask) and their count. */
  bmask: number;
  beacons: number;
  /** The chain: its level now (0 none), the tick of the last loop that joined, and the Chain points banked. */
  chain: number;
  chainAt: number;
  chainPts: number;
  /** divideRev 2: how deep this trip has been so far, in cells from your land (0 at home). */
  reach?: number;
  /** Near misses (display), and which sparks came close to this trail (bitmask). */
  nears: number;
  nearMask: number;
  /** The tick the target was reached (0 before). */
  targetTick: number;
  /** 0 running, 1 everything earned, 2 out of lives, 3 the buzzer. */
  ended: number;
  endTick: number;
  acted: number;
  /** A running hash of every claim (the checkpoints'). */
  claimHash: number;
  pops: readonly DividePop[];
  /** The last loop's claim (the renderer's claim front): its tick, the closing cell and the cells it claimed. */
  claim: { t: number; at: number; cells: readonly number[] } | null;
  /** The last cut (the renderer's shattered wire): its tick, where and the trail it cut. */
  cut: { t: number; x: number; y: number; trail: readonly number[]; anchor: number } | null;
  loops: readonly DivideLoop[];
}

export function divideInit(seed: number, levelName?: Level | null, rev: number = DIVIDE_REV): DivideState {
  const level = divideLevelOf(levelName);
  const lv = divideLevelsAt(rev)[level];
  const plan = dividePlan(seed, level, rev);
  const owned = new Array<number>(DIVIDE_COLS * DIVIDE_ROWS).fill(0);
  for (let r = 0; r < DIVIDE_ROWS; r++) for (let c = 0; c < DIVIDE_COLS; c++) if (divideIsBorder(c, r)) owned[divideCell(c, r)] = 1;
  return {
    rev,
    ...(level === "normal" ? {} : { level }),
    lv,
    plan: { hazards: plan.hazards, beacons: plan.beacons },
    tick: 0,
    rng: plan.rng,
    owned,
    land: 0,
    trail: [],
    anchor: -1,
    px: divideCentre(DIVIDE_COLS >> 1),
    py: divideCentre(DIVIDE_ROWS - 1),
    dir: 0,
    want: 0,
    lives: DIVIDE_LIVES,
    cuts: 0,
    bmask: 0,
    beacons: 0,
    chain: 0,
    chainAt: -100000,
    chainPts: 0,
    ...(rev >= DIVIDE_REV_DEEP ? { reach: 0 } : {}),
    nears: 0,
    nearMask: 0,
    targetTick: 0,
    ended: 0,
    endTick: 0,
    acted: 0,
    claimHash: 0,
    pops: [],
    claim: null,
    cut: null,
    loops: [],
  };
}

function pushPop(pops: readonly DividePop[], pop: DividePop): DividePop[] {
  const out = pops.length >= 10 ? pops.slice(pops.length - 9) : pops.slice();
  out.push(pop);
  return out;
}

/** The spark's cell (it is on a centre whenever this is asked by the step). */
export function divideSparkCell(s: Pick<DivideState, "px" | "py">): number {
  return divideCell(Math.floor(s.px / DIVIDE_CU), Math.floor(s.py / DIVIDE_CU));
}

function atCentre(px: number, py: number): boolean {
  return mod(px - (DIVIDE_CU >> 1), DIVIDE_CU) === 0 && mod(py - (DIVIDE_CU >> 1), DIVIDE_CU) === 0;
}

/** Squared distance from a point to an axis-aligned segment (1/256 px). */
function segDist2(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const lx = Math.min(ax, bx);
  const hx = Math.max(ax, bx);
  const ly = Math.min(ay, by);
  const hy = Math.max(ay, by);
  const dx = x < lx ? lx - x : x > hx ? x - hx : 0;
  const dy = y < ly ? ly - y : y > hy ? y - hy : 0;
  return dx * dx + dy * dy;
}

/** The trail as a line: the land cell left from, each trail cell's centre, then the spark. Squared distance to a point. */
export function divideTrailDist2(anchor: number, trail: readonly number[], sx: number, sy: number, x: number, y: number): number {
  if (anchor < 0) return Number.MAX_SAFE_INTEGER;
  let ax = divideCentre(anchor % DIVIDE_COLS);
  let ay = divideCentre(Math.floor(anchor / DIVIDE_COLS));
  let best = Number.MAX_SAFE_INTEGER;
  for (let i = 0; i <= trail.length; i++) {
    let bx: number;
    let by: number;
    if (i < trail.length) {
      const c = trail[i]!;
      bx = divideCentre(c % DIVIDE_COLS);
      by = divideCentre(Math.floor(c / DIVIDE_COLS));
    } else {
      bx = sx;
      by = sy;
    }
    const d = segDist2(x, y, ax, ay, bx, by);
    if (d < best) best = d;
    ax = bx;
    ay = by;
  }
  return best;
}

/** The claim a closing trail makes on `owned` (trail cells already 1): the cells claimed besides the trail. Pure. */
export function divideClaim(owned: readonly number[], hazards: readonly DivideHazard[], tick: number): number[] {
  const n = DIVIDE_COLS * DIVIDE_ROWS;
  const label = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  const firsts: number[] = [];
  const stack: number[] = [];
  for (let i = 0; i < n; i++) {
    if (owned[i] || label[i]! >= 0) continue;
    const id = sizes.length;
    let size = 0;
    label[i] = id;
    stack.push(i);
    while (stack.length) {
      const c = stack.pop()!;
      size++;
      const col = c % DIVIDE_COLS;
      const nb = [col > 0 ? c - 1 : -1, col < DIVIDE_COLS - 1 ? c + 1 : -1, c - DIVIDE_COLS, c + DIVIDE_COLS];
      for (const m of nb) {
        if (m < 0 || m >= n || owned[m] || label[m]! >= 0) continue;
        label[m] = id;
        stack.push(m);
      }
    }
    sizes.push(size);
    firsts.push(i);
  }
  if (!sizes.length) return [];
  const keep = new Array<boolean>(sizes.length).fill(false);
  let anchored = false;
  for (const h of hazards) {
    if (!divideHazardLive(h, tick)) continue;
    const p = divideHazardAt(h, tick);
    const cell = divideCell(Math.floor(p.x / DIVIDE_CU), Math.floor(p.y / DIVIDE_CU));
    const id = label[cell]!;
    if (id >= 0) {
      keep[id] = true;
      anchored = true;
    }
  }
  if (!anchored) {
    let big = 0;
    for (let i = 1; i < sizes.length; i++) if (sizes[i]! > sizes[big]!) big = i;
    keep[big] = true;
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (label[i]! >= 0 && !keep[label[i]!]) out.push(i);
  return out;
}

/** Whether the spark can move from `cell` in `dir` (inside the field; never into its own trail; never straight back). */
function canMove(heading: number, cell: number, dir: number, trail: readonly number[]): boolean {
  const c = (cell % DIVIDE_COLS) + DC[dir]!;
  const r = Math.floor(cell / DIVIDE_COLS) + DR[dir]!;
  if (c < 0 || r < 0 || c >= DIVIDE_COLS || r >= DIVIDE_ROWS) return false;
  if (trail.length) {
    if (heading && dir === REVERSE[heading]) return false;
    const next = divideCell(c, r);
    if (trail.includes(next)) return false;
  }
  return true;
}

/** Cells from a cell to the nearest land, corners included (1 touches it, even at a corner; the larger of rows and columns). */
export function divideDepth(owned: readonly number[], cell: number): number {
  const c0 = cell % DIVIDE_COLS;
  const r0 = Math.floor(cell / DIVIDE_COLS);
  let best = DIVIDE_COLS + DIVIDE_ROWS;
  for (let i = 0; i < owned.length; i++) {
    if (!owned[i]) continue;
    const d = Math.max(Math.abs((i % DIVIDE_COLS) - c0), Math.abs(Math.floor(i / DIVIDE_COLS) - r0));
    if (d < best) best = d;
  }
  return best;
}

export function divideStep(state: DivideState, input: ArcadeInputEvent | null): DivideState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const lv = state.lv;
  let { px, py, dir, want, acted, lives, cuts, anchor, nears, nearMask, chain, chainAt, chainPts, land, bmask, beacons, targetTick, claimHash } = state;
  let trail = state.trail;
  let owned = state.owned;
  let pops = state.pops;
  let claim = state.claim;
  let cut = state.cut;
  let loops = state.loops;
  const deepRule = state.rev >= DIVIDE_REV_DEEP;
  let reach = state.reach ?? 0;
  if (input && input.k === DIVIDE_INPUT && input.a >= 1 && input.a <= 5) {
    want = input.a;
    acted = 1;
  }
  // The window ran out: the chain is back to nothing (it keeps its points).
  if (chain && tick - chainAt > DIVIDE_CHAIN_WINDOW) chain = 0;

  // On a centre: the heading may change, and stepping off land starts the trail.
  if (atCentre(px, py)) {
    const cell = divideSparkCell({ px, py });
    const onLand = owned[cell] === 1 && !trail.length;
    if (want === DIVIDE_TAP) {
      if (onLand) dir = 0;
      want = 0;
    } else if (want) {
      if (canMove(dir, cell, want, trail)) dir = want;
      want = 0;
    }
    if (dir && !canMove(0, cell, dir, trail)) dir = 0;
    if (dir) {
      const next = divideCell((cell % DIVIDE_COLS) + DC[dir]!, Math.floor(cell / DIVIDE_COLS) + DR[dir]!);
      if (!owned[next]) {
        if (!trail.length) {
          anchor = cell;
          nearMask = 0;
        }
        trail = [...trail, next];
        if (deepRule) {
          const was = reach;
          reach = Math.max(reach, divideDepth(owned, next));
          if (was < DIVIDE_DEEP.depth && reach >= DIVIDE_DEEP.depth) pops = pushPop(pops, { t: tick, k: 7, x: divideCentre(next % DIVIDE_COLS) >> 8, y: divideCentre(Math.floor(next / DIVIDE_COLS)) >> 8, v: reach });
        }
      }
    }
  }
  if (dir) {
    px += DC[dir]! * DIVIDE_SPEED;
    py += DR[dir]! * DIVIDE_SPEED;
  }

  // Sparks against the trail.
  const hazards = state.plan.hazards;
  let cutNow = false;
  if (trail.length) {
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i]!;
      if (!divideHazardLive(h, tick)) continue;
      const p = divideHazardAt(h, tick);
      const d2 = divideTrailDist2(anchor, trail, px, py, p.x, p.y);
      if (d2 <= DIVIDE_HIT * DIVIDE_HIT) {
        cutNow = true;
        cut = { t: tick, x: p.x >> 8, y: p.y >> 8, trail, anchor };
        break;
      }
      if (d2 <= DIVIDE_NEAR * DIVIDE_NEAR && !(nearMask & (1 << i))) {
        nearMask |= 1 << i;
        nears += 1;
        pops = pushPop(pops, { t: tick, k: 3, x: p.x >> 8, y: p.y >> 8, v: i });
      }
    }
  }
  if (cutNow) {
    lives -= 1;
    cuts += 1;
    pops = pushPop(pops, { t: tick, k: 2, x: cut!.x, y: cut!.y, v: trail.length });
    px = divideCentre(anchor % DIVIDE_COLS);
    py = divideCentre(Math.floor(anchor / DIVIDE_COLS));
    trail = [];
    anchor = -1;
    dir = 0;
    want = 0;
    chain = 0;
    chainAt = -100000;
    reach = 0;
    nearMask = 0;
  } else if (trail.length && atCentre(px, py) && owned[divideSparkCell({ px, py })] === 1) {
    // Home: the loop closes.
    const at = divideSparkCell({ px, py });
    const next = owned.slice();
    for (const c of trail) next[c] = 1;
    const pocket = divideClaim(next, hazards, tick);
    for (const c of pocket) next[c] = 1;
    const cells = [...trail, ...pocket];
    owned = next;
    const gained = cells.length;
    land += gained;
    claimHash = hashInts([claimHash, tick, gained, at]);
    let c0 = DIVIDE_COLS;
    let r0 = DIVIDE_ROWS;
    let c1 = 0;
    let r1 = 0;
    for (const c of cells) {
      const col = c % DIVIDE_COLS;
      const row = Math.floor(c / DIVIDE_COLS);
      if (col < c0) c0 = col;
      if (col > c1) c1 = col;
      if (row < r0) r0 = row;
      if (row > r1) r1 = row;
    }
    let loopChain = 0;
    if (deepRule ? gained >= DIVIDE_DEEP.cells && reach >= DIVIDE_DEEP.depth : gained >= DIVIDE_CHAIN_FLOOR) {
      chain = chain && tick - chainAt <= DIVIDE_CHAIN_WINDOW ? Math.min(DIVIDE_CHAIN_CAP, chain + 1) : 1;
      chainAt = tick;
      loopChain = chain;
      if (chain >= 2) {
        chainPts = Math.min(DIVIDE_CHAIN_MAX, chainPts + (chain === 2 ? DIVIDE_CHAIN_X2 : DIVIDE_CHAIN_X3));
        pops = pushPop(pops, { t: tick, k: 5, x: px >> 8, y: py >> 8, v: chain });
      }
    }
    pops = pushPop(pops, { t: tick, k: 1, x: px >> 8, y: py >> 8, v: gained });
    for (let b = 0; b < state.plan.beacons.length; b++) {
      const bc = state.plan.beacons[b]!;
      if (!(bmask & (1 << b)) && owned[bc]) {
        bmask |= 1 << b;
        beacons += 1;
        pops = pushPop(pops, { t: tick, k: 4, x: divideCentre(bc % DIVIDE_COLS) >> 8, y: divideCentre(Math.floor(bc / DIVIDE_COLS)) >> 8, v: b });
      }
    }
    if (!targetTick && land >= divideTargetCells(lv)) {
      targetTick = tick;
      pops = pushPop(pops, { t: tick, k: 6, x: px >> 8, y: py >> 8, v: land });
    }
    claim = { t: tick, at, cells };
    loops = [...loops, { t: tick, n: gained, c0, r0, c1, r1, at, chain: loopChain, near: nearMask ? 1 : 0, ...(deepRule ? { depth: reach } : {}) }];
    reach = 0;
    trail = [];
    anchor = -1;
    dir = 0;
    nearMask = 0;
  }

  let ended = 0;
  let endTick = 0;
  if (lives <= 0) ended = 2;
  else if (targetTick && beacons >= DIVIDE_BEACONS && chainPts >= DIVIDE_CHAIN_MAX) ended = 1;
  else if (tick >= DIVIDE_RUN_TICKS) ended = 3;
  if (ended) endTick = tick;
  return {
    ...state, tick, px, py, dir, want, acted, lives, cuts, anchor, trail, owned, land, nears, nearMask, chain, chainAt, chainPts,
    bmask, beacons, targetTick, ended, endTick, claimHash, pops, claim, cut, loops, ...(deepRule ? { reach } : {}),
  };
}

/* ================================ Scoring ================================ */

export const DIVIDE_CORE_MAX = 100;
export const DIVIDE_BEACONS_MAX = 40;
export const DIVIDE_CLEAN_MAX = 25;
export const DIVIDE_CLEAN_CUT = 10;
export const DIVIDE_CHAIN_MAX = 20;
export const DIVIDE_CHAIN_X2 = 5;
export const DIVIDE_CHAIN_X3 = 10;
export const DIVIDE_SPEED_MAX = 15;

export const DIVIDE_STD_SPEC: StdSpec = {
  field: "divideRev",
  rev: DIVIDE_REV,
  parts: [
    { key: "core", label: "Land", max: DIVIDE_CORE_MAX, of: divideTargetCells(DIVIDE_LEVELS.normal), item: "cell", how: "every cell you claim counts the same, all of it at the level's land target" },
    { key: "beacons", label: "Beacons", max: DIVIDE_BEACONS_MAX, of: DIVIDE_BEACONS, item: "beacon", how: "a share for each of the three gold beacons you enclose" },
    { key: "clean", label: "Clean", max: DIVIDE_CLEAN_MAX, of: 1, item: "run", how: `reach the target, less ${DIVIDE_CLEAN_CUT} for each cut trail` },
    { key: "chain", label: "Chain", max: DIVIDE_CHAIN_MAX, of: DIVIDE_CHAIN_MAX / DIVIDE_CHAIN_X2, item: "back-to-back loop", how: `${DIVIDE_CHAIN_X2} for a ×2 loop and ${DIVIDE_CHAIN_X3} for a ×3 loop (5 % of the field or more, within 6 s of the last)` },
    { key: "speed", label: "Speed", max: DIVIDE_SPEED_MAX, of: 1, item: "run", how: "full with the target reached by the level's par, to 0 at the buzzer" },
  ],
};

/** divideRev 2's parts: the same five maximums, the chain fed by deep captures alone. */
export const DIVIDE_STD_SPEC_V2: StdSpec = {
  field: "divideRev",
  rev: DIVIDE_REV_DEEP,
  parts: [
    { key: "core", label: "Territory", max: DIVIDE_CORE_MAX, of: divideTargetCells(DIVIDE_LEVELS_V2.normal), item: "cell", how: "every cell you claim counts the same, all of it at the level's land target" },
    { key: "beacons", label: "Gold beacons", max: DIVIDE_BEACONS_MAX, of: DIVIDE_BEACONS, item: "beacon", how: "a share for each of the three gold beacons you enclose" },
    { key: "clean", label: "Clean captures", max: DIVIDE_CLEAN_MAX, of: 1, item: "run", how: `reach the target, less ${DIVIDE_CLEAN_CUT} for each cut trail` },
    { key: "chain", label: "Deep capture chains", max: DIVIDE_CHAIN_MAX, of: DIVIDE_CHAIN_MAX / DIVIDE_CHAIN_X2, item: "deep capture", how: `${DIVIDE_CHAIN_X2} for a ×2 deep capture and ${DIVIDE_CHAIN_X3} for each at ×3, every one within ${DIVIDE_DEEP.window / 60} s of the last` },
    { key: "speed", label: "Speed", max: DIVIDE_SPEED_MAX, of: 1, item: "run", how: "full with the target reached by the level's par, to 0 at the buzzer" },
  ],
};

/** Percent of the field claimed, whole (rounded down). */
export function dividePct(land: number): number {
  return Math.floor((land * 100) / DIVIDE_FIELD);
}

export function divideStdParts(state: DivideState): StdPart[] | null {
  const spec = state?.rev === DIVIDE_REV ? DIVIDE_STD_SPEC : state?.rev === DIVIDE_REV_DEEP ? DIVIDE_STD_SPEC_V2 : null;
  if (!spec) return null;
  const target = divideTargetCells(state.lv);
  const reached = state.targetTick > 0;
  const clean = reached ? Math.max(0, DIVIDE_CLEAN_MAX - DIVIDE_CLEAN_CUT * state.cuts) : 0;
  const speed = reached ? stdSpeedInt(DIVIDE_SPEED_MAX, state.targetTick, state.lv.par, DIVIDE_RUN_TICKS) : 0;
  const secs = (t: number) => `${Math.floor(t / 60)}.${Math.floor((t % 60) / 6)} s`;
  return [
    stdPart(spec, "core", stdLine(DIVIDE_CORE_MAX, state.land, target), `${dividePct(state.land)} % of ${state.lv.target} %`),
    stdPart(spec, "beacons", stdLine(DIVIDE_BEACONS_MAX, state.beacons, DIVIDE_BEACONS), `${state.beacons} of ${DIVIDE_BEACONS}`),
    stdPart(spec, "clean", clean, reached ? (state.cuts ? `${state.cuts} cut${state.cuts === 1 ? "" : "s"}` : "no cuts") : "target not reached"),
    stdPart(spec, "chain", stdEach(state.chainPts, 1, DIVIDE_CHAIN_MAX), `${state.chainPts} chain points`),
    stdPart(spec, "speed", speed, reached ? `target at ${secs(state.targetTick)}` : "target not reached"),
  ];
}

export function divideScore(state: DivideState): number {
  return stdScore(divideStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function dividePartsSum(state: DivideState): number {
  return stdSum(divideStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const DIVIDE_CHECKPOINT_INTERVAL = 300;
export const DIVIDE_CHECKPOINT_KEYS = ["tick", "lives", "ended", "checksum"] as const;
export interface DivideCheckpoint {
  tick: number;
  lives: number;
  ended: number;
  checksum: number;
}

export function divideChecksum(s: DivideState): number {
  return hashInts([s.tick, s.px, s.py, s.dir, s.want, s.lives, s.cuts, s.land, s.bmask, s.chain, s.chainAt, s.chainPts, s.targetTick, s.ended, s.acted, s.anchor, s.claimHash, ...(s.rev >= DIVIDE_REV_DEEP ? [s.reach ?? 0] : []), ...s.trail]);
}

export function divideCheckpoint(s: DivideState): DivideCheckpoint {
  return { tick: s.tick, lives: s.lives, ended: s.ended, checksum: divideChecksum(s) };
}

/* ================================ Game ================================ */

export const DIVIDE_INPUT_RANGES = [inputRange(DIVIDE_INPUT, [1, 5])] as const;

const games = new Map<string, ArcadeGame<DivideState, ArcadeInputEvent | null>>();

/** The Divide at a level (Normal when absent): what the phone plays and the server replays. */
export function divideGameFor(levelName?: Level | null, rev: number = DIVIDE_REV): ArcadeGame<DivideState, ArcadeInputEvent | null> {
  const level = divideLevelOf(levelName);
  const key = `${rev}:${level}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "divide",
      runTicks: DIVIDE_RUN_TICKS,
      init: (seed: number) => divideInit(seed, level, rev),
      step: divideStep,
      isOver: (state) => state.ended !== 0,
      score: divideScore,
      draw: () => {},
      inputRanges: DIVIDE_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export const divideGame = divideGameFor("normal");

/** Whether the run counts as a win (the target reached and not out of lives). */
export function divideWon(s: Pick<DivideState, "targetTick" | "ended">): boolean {
  return s.targetTick > 0 && s.ended !== 2;
}
