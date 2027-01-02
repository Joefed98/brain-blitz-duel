import { speedBonusCurve } from "../duel/speedPar";
/**
 * Breaker — an arcade game on the shared engine.
 *
 * A paddle follows the finger, balls clear a wall of bricks. Each brick's hit
 * points (1–3) and where the four power-up bricks (laser, 5-ball,
 * double-ball) sit are drawn once at init from the seed, so everyone gets the
 * same board. Every value in the state is an integer in 1/256-pixel units and no
 * randomness is drawn during play except the relaunch angle, which comes from
 * the seeded generator carried in the state.
 */

import { BREAKER16_LEVELS, BREAKER17_LEVELS, BREAKER18_LEVELS, BREAKER_LEVELS_V12, retroLevelSettings, withRetroLevel, type Breaker16Lv, type BreakerLv } from "./retroLevels";
import type { Level } from "@/lib/levels/levels";
import {
  clampInt,
  finishScore,
  inputRange,
  isqrt,
  px,
  rngBelow,
  setLength,
  ARCADE_INPUT_BUTTON,
  ARCADE_INPUT_DRAG,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { stdEach, stdFinal, stdLine, stdPart, stdScore, stdSpecPart, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { ocBonus, ocWindow, type OcWindow } from "./overcharge";
import { bandStrictGame, bandStrict, bandRetarget, bandTargetGame, bandCurveOf, bandCurve, bandInit, bandPoints, bandScoreOf, bandStep, bandTotal, BAND_FINISH_BONUS, type BandFields, type BandParts } from "./scoreBands";

/* ============================== Constants ============================== */

export const BRK_WORLD_W = 390;
export const BRK_WORLD_H = 620;
export const BRK_HUD_H = 44;
export const BRK_WALL = 8;

export const BRK_RUN_SECONDS = 90;
export const BRK_RUN_TICKS = BRK_RUN_SECONDS * TICKS_PER_SECOND;

export const BRK_COLS = 8;
export const BRK_ROWS = 10;
export const BRK_BRICKS = BRK_COLS * BRK_ROWS;
export const BRK_BRICK_W = 44;
export const BRK_BRICK_H = 20;
export const BRK_ROW_PITCH = 24;
export const BRK_WALL_X = 19;
export const BRK_WALL_Y = 70;
/** Seeded counts: 10–15 bricks take three hits, 20–30 take two, the rest one. */
export const BRK_HP3_MIN = 10;
export const BRK_HP3_MAX = 15;
export const BRK_HP2_MIN = 20;
export const BRK_HP2_MAX = 30;

/** One laser, one 5-ball and two double-ball bricks per board (counted in the 80, always 1 hit). */
export const BRK_POWER_MULTI = 0;
export const BRK_POWER_SPAM = 1;
export const BRK_POWER_LASER = 2;
/** Allowed rows (0 = top) for each power-up brick, inclusive. */
export const BRK_LASER_ROWS: readonly [number, number] = [0, 2];
export const BRK_SPAM_ROWS: readonly [number, number] = [0, 4];
export const BRK_MULTI_ROWS: readonly [number, number] = [BRK_ROWS - 4, BRK_ROWS - 1];

export const BRK_PADDLE_W = 84;
export const BRK_PADDLE_H = 12;
export const BRK_PADDLE_LIFT = 60;
export const BRK_PADDLE_Y = BRK_WORLD_H - BRK_PADDLE_LIFT - BRK_PADDLE_H;
export const BRK_PADDLE_Y_FP = BRK_PADDLE_Y * 256;

/** The world height (px) a state plays in: brkRev 6's taller court, or the original 620. */
export function brkWorldH(state: { worldH?: number }): number {
  return state.worldH ?? BRK_WORLD_H;
}
/** The paddle's top edge (px) in a state's world: always BRK_PADDLE_LIFT + BRK_PADDLE_H above the bottom. */
export function brkPaddleY(state: { worldH?: number; smooth?: 1 }): number {
  return brkWorldH(state) - BRK_PADDLE_LIFT - BRK_PADDLE_H + (state.smooth ? BRK_DROP : 0);
}

export const BRK_BALL_R = 6;
export const BRK_BALL_R_FP = BRK_BALL_R * 256;
/** At most eight balls are ever in play. */
export const BRK_MAX_BALLS = 8;

/** 4.0 px a tick, +0.1 a brick, +0.2 every ten seconds, capped at 7.5. */
export const BRK_SPEED_START = 1024;
export const BRK_SPEED_STEP = 26;
export const BRK_SPEED_TIME_STEP = 51;
export const BRK_SPEED_TIME_TICKS = 10 * TICKS_PER_SECOND;
export const BRK_SPEED_CAP = 1920;

/** A capsule falls at 2.5 px a tick. */
export const BRK_CAPSULE_FALL = 640;
export const BRK_CAPSULE_W = 16;
export const BRK_CAPSULE_H = 10;

/** Spam fires five balls; laser fires once. */
export const BRK_SPAM_SHOTS = 5;

/**
 * brkRev 2 (Oct 2026). Unstamped rounds keep every original rule.
 *  - One double-ball brick per board (was two) and a new Fireball brick (rows 2–6):
 *    for 5 s every ball smashes straight through bricks, destroying each it touches
 *    outright without bouncing.
 *  - Weaker laser: the beam stops after the first 4 bricks it hits (was the whole column).
 *  - Weaker ×5: the silver capsule now holds 3 shots (×3).
 *  - Sliding rows: two seeded rows (from rows 3–7) slide side to side by up to
 *    half a brick, one from 30 s and one from 60 s, on a fixed 6 s triangle wave.
 */
export const BRK_REV = 2;
export const BRK_POWER_FIRE = 3;
export const BRK_FIRE_ROWS: readonly [number, number] = [2, 6];
export const BRK_FIRE_TICKS = 5 * TICKS_PER_SECOND;
/** brkRev 4 (Tuning B): the Fireball lasts 30 % less, 3.5 s. */
export const BRK_FIRE_TICKS_V4 = Math.round(3.5 * TICKS_PER_SECOND);
export const BRK_TUNE = 1;
/** brkRev 5 (Tuning F): the Fireball is cut again, to 2.5 s. */
export const BRK_FIRE_TICKS_V5 = Math.round(2.5 * TICKS_PER_SECOND);
export const BRK_TUNE_F = 2;

/** How long a caught Fireball lasts on this state's revision. */
export function brkFireTicks(state: Pick<BrkState, "tune">): number {
  if (state.tune === BRK_TUNE_F) return BRK_FIRE_TICKS_V5;
  return state.tune === BRK_TUNE ? BRK_FIRE_TICKS_V4 : BRK_FIRE_TICKS;
}
export const BRK_V2_LASER_BRICKS = 4;
export const BRK_V2_SPAM_SHOTS = 3;
/** Rows that can slide (inclusive), how far, how fast, and when each starts. */
export const BRK_SLIDE_ROWS: readonly [number, number] = [3, 7];
export const BRK_SLIDE_AMP = BRK_BRICK_W / 2;
export const BRK_SLIDE_PERIOD = 6 * TICKS_PER_SECOND;
export const BRK_SLIDE_STARTS: readonly number[] = [30 * TICKS_PER_SECOND, 60 * TICKS_PER_SECOND];

/** A row's horizontal offset in whole px at a tick: 0 until it starts, then a slow triangle wave. */
export function brkRowOffset(state: { slide?: number[]; slideAt?: number[] }, row: number, tick: number): number {
  const slot = state.slide ? state.slide.indexOf(row) : -1;
  if (slot < 0) return 0;
  // brkRev 13's levels carry their own start ticks (slideAt); every earlier state starts its two rows at 30 s and 60 s.
  const start = state.slideAt ? (state.slideAt[slot] ?? 0) : (BRK_SLIDE_STARTS[slot] ?? 0);
  if (tick < start) return 0;
  const q = BRK_SLIDE_PERIOD / 4;
  const p = (tick - start) % BRK_SLIDE_PERIOD;
  // Out to +amp, back through 0 to −amp, back to 0: continuous, at most 1 px a tick. Rows alternate direction (the
  // first out to the right, the second to the left, and so on: brkRev 13's four sliding rows; earlier states hold two).
  const sign = slot % 2 === 0 ? 1 : -1;
  if (p < q) return sign * Math.trunc((BRK_SLIDE_AMP * p) / q);
  if (p < 3 * q) return sign * Math.trunc((BRK_SLIDE_AMP * (2 * q - p)) / q);
  return sign * Math.trunc((BRK_SLIDE_AMP * (p - 4 * q)) / q);
}

/** A tap (fires a held power-up): under 150 ms and under 10 px of movement. */
export const BRK_TAP_MS = 150;
export const BRK_TAP_PX = 10;

/** Losing the last ball costs three seconds, not the run. */
export const BRK_RELAUNCH_TICKS = 3 * TICKS_PER_SECOND;

/** 130 × destroyed ÷ 80; all 80 = 130 + round(20 × ticks left ÷ run). */
export const BRK_BRICK_SCORE = 130;
export function brkDestroyed(state: { bricks: number[]; gild?: number[]; maxHp?: number[] }): number {
  // brkRev 9: gold bricks are not part of the wall (counted apart as goldBroken).
  if (state.gild) return brkWallDestroyed(state);
  return state.bricks.reduce((n, left) => (left <= 0 ? n + 1 : n), 0);
}
/** Hits needed to clear this board's whole wall. */
export function brkTotalHits(state: { maxHp: number[] }): number {
  return state.maxHp.reduce((n, hp) => n + hp, 0);
}

/** Five paddle zones, each with its own launch direction (256ths). */
export const BRK_ZONES: readonly (readonly [number, number])[] = [
  [-210, -147],
  [-128, -222],
  [0, -256],
  [128, -222],
  [210, -147],
];

export const BRK_INPUT_RANGES: readonly InputRange[] = [
  inputRange(ARCADE_INPUT_DRAG, [0, BRK_WORLD_W]),
  inputRange(ARCADE_INPUT_BUTTON, [0, 1]),
];

/** Speed for a given number of brick hits and tick, in 1/256 px a tick. */
export function brkSpeedFp(hits: number, tick: number): number {
  const ramp =
    BRK_SPEED_START +
    BRK_SPEED_STEP * hits +
    BRK_SPEED_TIME_STEP * Math.trunc(tick / BRK_SPEED_TIME_TICKS);
  return Math.min(BRK_SPEED_CAP, ramp);
}

/* ================================ State ================================ */

export interface BrkBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 1 for a spam ball, which vanishes on its first wall bounce. */
  spam: number;
  /** brkRev 9 only: 1 while the ball has touched no brick since it left the paddle (a direct hit can break gold). */
  d?: number;
  /** brkRev 17 only: 1 from a launch to the ball's next paddle contact. */
  l?: number;
  /** brkRev 16 only: what is left of the ball's charge (BRK16_PIERCE from a settled return, 0 none). */
  c?: number;
}

export interface BrkCapsule {
  x: number;
  y: number;
  /** Which power-up it carries. */
  kind: number;
}

export interface BrkState extends BandFields {
  /** brkRev 2 only (absent on original rounds). */
  rev?: number;
  /** brkRev 2: the two sliding rows (first slides from 30 s, second from 60 s). */
  slide?: number[];
  /** brkRev 2: ticks of Fireball left, and Fireball capsules caught. */
  fire?: number;
  fireballs?: number;
  /** brkRev 4 (Tuning B): 1 = the 3.5 s Fireball; brkRev 5 (Tuning F): 2 = the 2.5 s Fireball. Absent on every earlier round. */
  tune?: number;
  /** brkRev 6 only (taller worlds): the world height in px (BRK_TALL_H). Absent = BRK_WORLD_H. */
  worldH?: number;
  /** brkRev 9 only (the expansion): the marker, the court's width (420), the wall's columns (9), the gold
   * bricks (1 per gold place), gold bricks broken, bounces off gold, the no-touch chain (wall bricks a ball
   * destroyed since the last paddle touch), its longest, and the combo points. Absent on every earlier round. */
  deep?: number;
  worldW?: number;
  cols?: number;
  gild?: number[];
  goldBroken?: number;
  clinks?: number;
  chain?: number;
  bestChain?: number;
  comboPts?: number;
  /** brkRev 9, display only (never scored): times a chain stepped up to a new multiplier. */
  comboUps?: number;
  /** brkRev 10 only (Joe's phone notes, 27 Oct 2026): the marker; gold bricks break after BRK_V10_GOLD_HITS hits of
   * any kind and the wall holds a second double-ball brick in its lower rows. Absent on every earlier round. */
  phone?: number;
  /** brkRev 11 only (the arcade scoring standard, 29 Oct 2026): the marker; brkRev 10's play scored in fixed parts
   * (breakerStdParts). Absent on every earlier round. */
  std?: number;
  /** brkRev 12 only (the Retro overhaul, 15 Nov 2026): 1 = the clearable wall (9 rows, a faster ball, a stronger multi-ball). */
  clear9?: number;
  /** Stage 3 of the Retro overhaul: the level's settings (retroLevels.ts), on a level's run only; absent at Normal. */
  lv?: BreakerLv;
  /** brkRev 13 only (D5's ladder, 23 Nov 2026): the marker; on a level with lives, the balls left (the last one lost ends
   * the run, `out` 1) and when each sliding row starts (ticks; absent: BRK_SLIDE_STARTS). Absent on every earlier round. */
  lad?: number;
  lives?: number;
  out?: number;
  slideAt?: number[];
  /** brkRev 14 only (Overcharge, 29 Nov 2026): the run's seeded 8 s window and the bricks destroyed inside it (each
   * counts twice towards the Bricks part). Absent on every earlier round. */
  oc?: OcWindow;
  ocExtra?: number;
  smooth?: 1;
  /** brkRev 16 only (22 Dec 2026, the gameplay record): the marker; its level's row; the stored powers, oldest first; the
   * ticks the paddle has been settled and where; and the charged returns made. An open cell of a lane has `maxHp` 0.
   * Absent on every earlier round. */
  arc?: 1;
  lv16?: Breaker16Lv;
  queue?: number[];
  settle?: number;
  settleX?: number;
  charged?: number;
  /** brkRev 17 only (26 Dec 2026, the last launch): the marker; the wall's hits taken by charged balls; the ticks since a
   * brick last broke with BRK17_LAST or fewer left (0 with more); the ticks left of a ball held on the paddle (0 none; the
   * held ball is the one standing still); and the launches fired. Absent on every earlier round. */
  fin?: 1 | 2;
  rode?: number;
  dry?: number;
  hold?: number;
  shots?: number;
  tick: number;
  rng: number;
  /** Hits left in each brick: 0 gone, otherwise 1–3. */
  bricks: number[];
  /** Starting hit points of each brick (1–3). */
  maxHp: number[];
  /** 0 for a plain brick, otherwise the power-up it carries plus one. */
  gold: number[];
  hits: number;
  losses: number;
  /** Capsules caught. */
  powerUps: number;
  balls: BrkBall[];
  capsules: BrkCapsule[];
  /** 0 none, otherwise the held power-up kind plus one (spam or laser). */
  held: number;
  charges: number;
  /** Ticks the laser beam is still drawn for. */
  beam: number;
  /** brkRev 2: where the short beam was fired (paddle x) and the top of the last brick it struck, px. */
  beamX?: number;
  beamTop?: number;
  /** The last drag position the phone reported, in whole pixels. */
  aimX: number;
  paddleX: number;
  speed: number;
  /** Ticks of relaunch pause left. */
  pause: number;
  cleared: boolean;
  endedTick: number;
}

export function brkBricksLeft(state: BrkState): number {
  // brkRev 9: the wall bricks left (gold bricks apart).
  if (state.gild) return brkWallSize(state) - brkWallDestroyed(state);
  let left = 0;
  for (const hits of state.bricks) if (hits > 0) left += 1;
  return left;
}

function paddleLeftOf(paddleX: number): number {
  return paddleX - BRK_PADDLE_W / 2;
}

function restBall(paddleX: number, paddleYFp: number): BrkBall {
  return {
    x: paddleX * 256,
    y: paddleYFp - BRK_BALL_R_FP,
    vx: 0,
    vy: 0,
    spam: 0,
  };
}

function launch(rng: number, speed: number): { rng: number; vx: number; vy: number } {
  const pick = rngBelow(rng, BRK_ZONES.length);
  const zone = BRK_ZONES[pick.value] ?? BRK_ZONES[2]!;
  const scaled = setLength(zone[0], zone[1], speed);
  return { rng: pick.state, vx: scaled.vx, vy: scaled.vy };
}

function brickCentre(index: number): { x: number; y: number } {
  const row = Math.trunc(index / BRK_COLS);
  const col = index % BRK_COLS;
  return {
    x: BRK_WALL_X + col * BRK_BRICK_W + Math.trunc(BRK_BRICK_W / 2),
    y: BRK_WALL_Y + row * BRK_ROW_PITCH + Math.trunc(BRK_BRICK_H / 2),
  };
}

function init(seed: number): BrkState {
  return initRev(seed, undefined);
}

function initV2(seed: number): BrkState {
  return initRev(seed, BRK_REV);
}

function initRev(seed: number, rev: number | undefined): BrkState {
  let rng = seed | 0;
  const bricks = new Array<number>(BRK_BRICKS).fill(1);
  const gold = new Array<number>(BRK_BRICKS).fill(0);

  // Four distinct power-up bricks, each inside its own band of rows.
  const placePower = (kind: number, rows: readonly [number, number]): void => {
    const span = (rows[1] - rows[0] + 1) * BRK_COLS;
    for (let guard = 0; guard < 400; guard++) {
      const draw = rngBelow(rng, span);
      rng = draw.state;
      const index = rows[0] * BRK_COLS + draw.value;
      if (gold[index] === 0) {
        gold[index] = kind + 1;
        return;
      }
    }
    for (let index = rows[0] * BRK_COLS; index < (rows[1] + 1) * BRK_COLS; index++) {
      if (gold[index] === 0) {
        gold[index] = kind + 1;
        return;
      }
    }
  };
  placePower(BRK_POWER_LASER, BRK_LASER_ROWS);
  placePower(BRK_POWER_SPAM, BRK_SPAM_ROWS);
  placePower(BRK_POWER_MULTI, BRK_MULTI_ROWS);
  // brkRev 2: one double-ball brick, and a Fireball brick in its place.
  if (rev === BRK_REV) placePower(BRK_POWER_FIRE, BRK_FIRE_ROWS);
  else placePower(BRK_POWER_MULTI, BRK_MULTI_ROWS);

  // Seeded hit points on the plain bricks: 3-hit first, then 2-hit.
  const placeHp = (hp: number, min: number, max: number): void => {
    const countDraw = rngBelow(rng, max - min + 1);
    rng = countDraw.state;
    let left = min + countDraw.value;
    for (let guard = 0; guard < 2_000 && left > 0; guard++) {
      const draw = rngBelow(rng, BRK_BRICKS);
      rng = draw.state;
      if (bricks[draw.value] === 1 && gold[draw.value] === 0) {
        bricks[draw.value] = hp;
        left -= 1;
      }
    }
  };
  placeHp(3, BRK_HP3_MIN, BRK_HP3_MAX);
  placeHp(2, BRK_HP2_MIN, BRK_HP2_MAX);
  const maxHp = bricks.slice();

  // brkRev 2: two distinct sliding rows from the seed.
  let slide: number[] | undefined;
  if (rev === BRK_REV) {
    const span = BRK_SLIDE_ROWS[1] - BRK_SLIDE_ROWS[0] + 1;
    const a = rngBelow(rng, span);
    const b = rngBelow(a.state, span - 1);
    rng = b.state;
    const first = BRK_SLIDE_ROWS[0] + a.value;
    const second = BRK_SLIDE_ROWS[0] + (b.value >= a.value ? b.value + 1 : b.value);
    slide = [first, second];
  }

  const paddleX = Math.round(BRK_WORLD_W / 2);
  const first = launch(rng, BRK_SPEED_START);
  const ball = restBall(paddleX, BRK_PADDLE_Y_FP);
  ball.vx = first.vx;
  ball.vy = first.vy;
  return {
    ...(rev === BRK_REV && slide ? { rev, slide, fire: 0, fireballs: 0 } : {}),
    tick: 0,
    rng: first.rng,
    bricks,
    maxHp,
    gold,
    hits: 0,
    losses: 0,
    powerUps: 0,
    balls: [ball],
    capsules: [],
    held: 0,
    charges: 0,
    beam: 0,
    aimX: paddleX,
    paddleX,
    speed: BRK_SPEED_START,
    pause: 0,
    cleared: false,
    endedTick: 0,
  };
}

function isOver(state: BrkState): boolean {
  return state.cleared || state.tick >= BRK_RUN_TICKS;
}

/** The brick under a point, or -1. */
export function brkBrickAt(xPx: number, yPx: number): number {
  const col = Math.trunc((xPx - BRK_WALL_X) / BRK_BRICK_W);
  const row = Math.trunc((yPx - BRK_WALL_Y) / BRK_ROW_PITCH);
  if (col < 0 || col >= BRK_COLS || row < 0 || row >= BRK_ROWS) return -1;
  if (xPx < BRK_WALL_X || yPx < BRK_WALL_Y) return -1;
  const withinRow = yPx - (BRK_WALL_Y + row * BRK_ROW_PITCH);
  if (withinRow < 0 || withinRow > BRK_BRICK_H) return -1;
  return row * BRK_COLS + col;
}

/** brkRev 2: the brick under a point, with sliding rows shifted by their offset at `tick`. */
export function brkBrickAtV2(state: { slide?: number[] }, xPx: number, yPx: number, tick: number): number {
  if (yPx < BRK_WALL_Y) return -1;
  const row = Math.trunc((yPx - BRK_WALL_Y) / BRK_ROW_PITCH);
  if (row < 0 || row >= BRK_ROWS) return -1;
  const withinRow = yPx - (BRK_WALL_Y + row * BRK_ROW_PITCH);
  if (withinRow < 0 || withinRow > BRK_BRICK_H) return -1;
  const local = xPx - BRK_WALL_X - brkRowOffset(state, row, tick);
  if (local < 0) return -1;
  const col = Math.trunc(local / BRK_BRICK_W);
  if (col >= BRK_COLS) return -1;
  return row * BRK_COLS + col;
}

/** The brick column the paddle is standing under. */
export function brkPaddleColumn(paddleX: number): number {
  return clampInt(Math.trunc((paddleX - BRK_WALL_X) / BRK_BRICK_W), 0, BRK_COLS - 1);
}

function step(state: BrkState, input: ArcadeInputEvent | null): BrkState {
  if (isOver(state)) return state;
  const tick = state.tick + 1;

  let aimX = state.aimX;
  let press: number | null = null;
  if (input) {
    if (input.k === ARCADE_INPUT_DRAG) aimX = clampInt(input.a, 0, BRK_WORLD_W);
    else if (input.k === ARCADE_INPUT_BUTTON) press = clampInt(input.a, 0, 1);
  }
  const paddleX = clampInt(
    aimX,
    BRK_WALL + BRK_PADDLE_W / 2,
    BRK_WORLD_W - BRK_WALL - BRK_PADDLE_W / 2,
  );

  const next: BrkState = { ...state, tick, aimX, paddleX };
  const bricks = state.bricks.slice();
  let balls = state.balls.map((ball) => ({ ...ball }));
  let capsules = state.capsules.map((capsule) => ({ ...capsule }));
  let { hits, losses, powerUps, held, charges, rng } = next;
  let beam = Math.max(0, state.beam - 1);
  const v2 = state.rev === BRK_REV;
  let fire = Math.max(0, (state.fire ?? 0) - 1);
  let fireballs = state.fireballs ?? 0;
  let speed = brkSpeedFp(hits, tick);
  const worldHFp = brkWorldH(state) * 256;
  const paddleYFp = brkPaddleY(state) * 256;

  const breakBrick = (index: number): void => {
    const left = bricks[index] ?? 0;
    if (left <= 0) return;
    bricks[index] = left - 1;
    hits += 1;
    speed = brkSpeedFp(hits, tick);
    if (bricks[index] === 0) {
      const kind = (state.gold[index] ?? 0) - 1;
      if (kind >= 0) {
        const centre = brickCentre(index);
        if (v2) centre.x += brkRowOffset(state, Math.trunc(index / BRK_COLS), tick);
        capsules.push({ x: centre.x * 256, y: centre.y * 256, kind });
      }
    }
  };

  /** Fireball: the brick goes in one touch, every hit it had left counted. */
  const smashBrick = (index: number): void => {
    while ((bricks[index] ?? 0) > 0) breakBrick(index);
  };

  // A tap fires whatever is held: the laser once, or one of the five balls.
  if (press !== null && held === BRK_POWER_LASER + 1 && v2) {
    // brkRev 2: the beam rises from the paddle centre and stops after four bricks.
    let struck = 0;
    let top = BRK_HUD_H + BRK_WALL;
    for (let row = BRK_ROWS - 1; row >= 0 && struck < BRK_V2_LASER_BRICKS; row--) {
      const index = brkBrickAtV2(state, paddleX, BRK_WALL_Y + row * BRK_ROW_PITCH + Math.trunc(BRK_BRICK_H / 2), tick);
      if (index < 0 || (bricks[index] ?? 0) <= 0) continue;
      breakBrick(index);
      struck += 1;
      if (struck === BRK_V2_LASER_BRICKS) top = BRK_WALL_Y + row * BRK_ROW_PITCH;
    }
    next.beamX = paddleX;
    next.beamTop = top;
    held = 0;
    charges = 0;
    beam = 12;
  } else if (press !== null && held === BRK_POWER_LASER + 1) {
    const col = brkPaddleColumn(paddleX);
    for (let row = BRK_ROWS - 1; row >= 0; row--) breakBrick(row * BRK_COLS + col);
    held = 0;
    charges = 0;
    beam = 12;
  } else if (
    press !== null &&
    held === BRK_POWER_SPAM + 1 &&
    charges > 0 &&
    balls.length < BRK_MAX_BALLS
  ) {
    balls.push({
      x: paddleX * 256,
      y: paddleYFp - BRK_BALL_R_FP,
      vx: 0,
      vy: -speed,
      spam: 1,
    });
    charges -= 1;
    if (charges === 0) held = 0;
  }

  if (next.pause > 0) {
    next.pause -= 1;
    const resting = restBall(paddleX, paddleYFp);
    if (next.pause === 0) {
      const again = launch(rng, speed);
      rng = again.rng;
      resting.vx = again.vx;
      resting.vy = again.vy;
    }
    balls = [resting];
  } else {
    const top = (BRK_HUD_H + BRK_WALL) * 256;
    const leftWall = BRK_WALL * 256;
    const rightWall = (BRK_WORLD_W - BRK_WALL) * 256;
    const survivors: BrkBall[] = [];

    for (const ball of balls) {
      let { x, y, vx, vy } = ball;
      const spam = ball.spam;
      let gone = false;

      // Four sub-steps a tick: a ball never moves more than two pixels at
      // once, so it cannot slip through a brick.
      for (let sub = 0; sub < 4 && !gone; sub++) {
        const sx = sub === 3 ? vx - 3 * Math.trunc(vx / 4) : Math.trunc(vx / 4);
        const sy = sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);

        x += sx;
        if (x - BRK_BALL_R_FP < leftWall) {
          x = leftWall + BRK_BALL_R_FP;
          vx = -vx;
          if (spam === 1) gone = true;
        } else if (x + BRK_BALL_R_FP > rightWall) {
          x = rightWall - BRK_BALL_R_FP;
          vx = -vx;
          if (spam === 1) gone = true;
        }
        if (gone) break;

        y += sy;
        if (y - BRK_BALL_R_FP < top) {
          y = top + BRK_BALL_R_FP;
          vy = -vy;
          if (spam === 1) {
            gone = true;
            break;
          }
        }

        const brick = v2 ? brkBrickAtV2(state, px(x), px(y), tick) : brkBrickAt(px(x), px(y));
        if (brick >= 0 && (bricks[brick] ?? 0) > 0) {
          if (v2 && fire > 0) smashBrick(brick);
          else {
            breakBrick(brick);
            const rescaled = setLength(vx, -vy, speed);
            vx = rescaled.vx;
            vy = rescaled.vy;
          }
        }

        // The paddle: caught only while falling onto its top edge.
        if (vy > 0 && y + BRK_BALL_R_FP >= paddleYFp && y < paddleYFp + 4 * 256) {
          const offset = px(x) - paddleLeftOf(paddleX);
          if (offset >= -BRK_BALL_R && offset <= BRK_PADDLE_W + BRK_BALL_R) {
            const zone = clampInt(
              Math.trunc((clampInt(Math.round(offset), 0, BRK_PADDLE_W - 1) * 5) / BRK_PADDLE_W),
              0,
              4,
            );
            const dir = BRK_ZONES[zone] ?? BRK_ZONES[2]!;
            const launched = setLength(dir[0], dir[1], speed);
            vx = launched.vx;
            vy = launched.vy;
            y = paddleYFp - BRK_BALL_R_FP;
          }
        }

        if (y - BRK_BALL_R_FP > worldHFp) gone = true;
      }

      if (!gone) survivors.push({ x, y, vx, vy, spam });
    }

    balls = survivors;
    const wallGone = bricks.every((left) => left <= 0);
    if (balls.length === 0 && !wallGone) {
      losses += 1;
      next.pause = BRK_RELAUNCH_TICKS;
      balls = [restBall(paddleX, paddleYFp)];
    }
  }

  // Capsules fall whatever else is happening.
  const keptCapsules: BrkCapsule[] = [];
  for (const capsule of capsules) {
    const y = capsule.y + BRK_CAPSULE_FALL;
    const caught =
      y + (BRK_CAPSULE_H / 2) * 256 >= paddleYFp &&
      y <= paddleYFp + BRK_PADDLE_H * 256 &&
      Math.abs(px(capsule.x) - paddleX) <= BRK_PADDLE_W / 2 + BRK_CAPSULE_W / 2;
    if (caught) {
      powerUps += 1;
      if (capsule.kind === BRK_POWER_MULTI) {
        const extra: BrkBall[] = [];
        for (const ball of balls) {
          if (balls.length + extra.length >= BRK_MAX_BALLS) break;
          extra.push({ x: ball.x, y: ball.y, vx: -ball.vx, vy: ball.vy, spam: ball.spam });
        }
        balls = balls.concat(extra);
      } else if (capsule.kind === BRK_POWER_SPAM) {
        held = BRK_POWER_SPAM + 1;
        charges = v2 ? BRK_V2_SPAM_SHOTS : BRK_SPAM_SHOTS;
      } else if (capsule.kind === BRK_POWER_FIRE) {
        fire = brkFireTicks(state);
        fireballs += 1;
      } else {
        held = BRK_POWER_LASER + 1;
        charges = 1;
      }
      continue;
    }
    if (y > worldHFp) continue;
    keptCapsules.push({ x: capsule.x, y, kind: capsule.kind });
  }
  capsules = keptCapsules;

  next.bricks = bricks;
  next.balls = balls;
  next.capsules = capsules;
  next.hits = hits;
  next.losses = losses;
  next.powerUps = powerUps;
  next.held = held;
  next.charges = charges;
  next.beam = beam;
  next.rng = rng;
  next.speed = speed;
  if (v2) {
    next.fire = fire;
    next.fireballs = fireballs;
  }
  next.cleared = bricks.every((left) => left <= 0);
  if (next.cleared || tick >= BRK_RUN_TICKS) next.endedTick = tick;
  return next;
}

function score(state: BrkState): number {
  const destroyed = brkDestroyed(state);
  if (destroyed >= BRK_BRICKS) return finishScore(BRK_RUN_TICKS, state.endedTick);
  return clampInt(Math.round((BRK_BRICK_SCORE * destroyed) / BRK_BRICKS), 0, 130);
}

/* ============================= Checkpoints ============================= */

export const BRK_CHECKPOINT_INTERVAL = 300;

export interface BrkCheckpointState {
  tick: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  paddleX: number;
  hits: number;
  left: number;
  losses: number;
  pause: number;
  balls: number;
  capsules: number;
  held: number;
  charges: number;
  powerUps: number;
}

export interface BrkCheckpoint extends BrkCheckpointState {
  checksum: number;
}

export function brkCheckpointState(state: BrkState): BrkCheckpointState {
  const lead = state.balls[0];
  return {
    tick: state.tick,
    x: lead?.x ?? 0,
    y: lead?.y ?? 0,
    vx: lead?.vx ?? 0,
    vy: lead?.vy ?? 0,
    speed: state.speed,
    paddleX: state.paddleX,
    hits: state.hits,
    left: brkBricksLeft(state),
    losses: state.losses,
    pause: state.pause,
    balls: state.balls.length,
    capsules: state.capsules.length,
    held: state.held,
    charges: state.charges,
    powerUps: state.powerUps,
  };
}

export function brkCheckpoint(state: BrkState): BrkCheckpoint {
  const snapshot = brkCheckpointState(state);
  let checksum = 0x811c9dc5;
  const values = Object.values(snapshot);
  // brkRev 2 only, so original checksums are unchanged.
  if (state.rev !== undefined) values.push(state.rev, state.fire ?? 0, state.fireballs ?? 0, ...(state.slide ?? []));
  // brkRev 4 adds its marker last, so rev-2/3 checksums are unchanged.
  if (state.tune !== undefined) values.push(state.tune);
  // brkRev 6 (taller worlds): the world height, last.
  if (state.worldH) values.push(state.worldH);
  // brkRev 9 (the expansion): its own counters, last.
  if (state.deep) values.push(state.deep, state.worldW ?? 0, state.goldBroken ?? 0, state.clinks ?? 0, state.chain ?? 0, state.comboPts ?? 0);
  // brkRev 10 (phone notes): its marker, last.
  if (state.phone) values.push(state.phone);
  // brkRev 11 (the scoring standard): its marker, last.
  if (state.std) values.push(state.std);
  // brkRev 12 (the Retro overhaul): its marker, last.
  if (state.clear9) values.push(state.clear9);
  // brkRev 13 (D5's ladder): its marker, the balls left and the run's end on the last one, last.
  if (state.lad) values.push(state.lad, state.lives ?? 0, state.out ?? 0);
  // brkRev 14 (Overcharge): the window's start and the bricks counted twice, last.
  if (state.oc) values.push(state.oc.from, state.ocExtra ?? 0);
  if (state.smooth) values.push(state.smooth);
  // brkRev 16: the stored powers, the paddle's settle, the charges on the balls and the hits left on the wall, last.
  if (state.arc) {
    let wall = 0;
    for (const hp of state.bricks) wall = (Math.imul(wall, 5) + hp) | 0;
    values.push(state.arc, state.lives ?? 0, state.out ?? 0, state.settle ?? 0, state.charged ?? 0, ...(state.queue ?? []), ...state.balls.map((b) => b.c ?? 0), wall);
  }
  // brkRev 17: its marker, the charged hits, the wait, the hold and the launches, last (the aim too, which the paddle no
  // longer shows while a ball is held).
  if (state.fin) values.push(state.fin, state.rode ?? 0, state.dry ?? 0, state.hold ?? 0, state.shots ?? 0, state.aimX, ...state.balls.map((b) => b.l ?? 0));
  for (const value of values) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snapshot, checksum };
}

/* =============================== Drawing =============================== */

export const BRK_BG = "#0B0B0F";
export const BRK_GOLD = "#F5B82E";
export const BRK_TEAL = ["#83BAFF", "#4D8CFF", "#2857AA"] as const;
/** Power-up brick colours, by kind: double-ball bronze, 5-ball silver, laser gold. */
export const BRK_POWER_COLOURS = ["#C07A3E", "#C9CED6", "#F5B82E"] as const;
export const BRK_POWER_LABELS = ["×2", "×5", "L"] as const;

/** A white five-point star marking every power-up brick. */
function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  for (let point = 0; point < 10; point++) {
    const radius = point % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, state: BrkState, size: CanvasSize): void {
  const worldH = brkWorldH(state);
  const paddleY = brkPaddleY(state);
  const scaleX = size.width / BRK_WORLD_W;
  const scaleY = size.height / worldH;

  ctx.save();
  ctx.fillStyle = BRK_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.scale(scaleX, scaleY);

  state.bricks.forEach((left, index) => {
    if (left <= 0) return;
    const row = Math.trunc(index / BRK_COLS);
    const col = index % BRK_COLS;
    const x = BRK_WALL_X + col * BRK_BRICK_W;
    const y = BRK_WALL_Y + row * BRK_ROW_PITCH;
    const power = (state.gold[index] ?? 0) - 1;
    ctx.fillStyle =
      power >= 0
        ? (BRK_POWER_COLOURS[power] ?? BRK_GOLD)
        : (BRK_TEAL[left - 1] ?? BRK_TEAL[0]);
    ctx.fillRect(x + 1, y, BRK_BRICK_W - 2, BRK_BRICK_H);
    if (power >= 0) {
      drawStar(ctx, x + BRK_BRICK_W / 2, y + BRK_BRICK_H / 2, 7);
      return;
    }
    // A crack per hit taken.
    const taken = (state.maxHp[index] ?? 1) - left;
    if (taken > 0) {
      ctx.strokeStyle = "rgba(11,11,15,0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 2);
      ctx.lineTo(x + 15, y + 9);
      ctx.lineTo(x + 12, y + 18);
      if (taken > 1) {
        ctx.moveTo(x + 15, y + 9);
        ctx.lineTo(x + 30, y + 5);
        ctx.lineTo(x + 36, y + 17);
      }
      ctx.stroke();
    }
  });

  if (state.beam > 0) {
    const col = brkPaddleColumn(state.paddleX);
    ctx.fillStyle = "rgba(245,184,46,0.35)";
    ctx.fillRect(
      BRK_WALL_X + col * BRK_BRICK_W + 6,
      BRK_WALL_Y,
      BRK_BRICK_W - 12,
      paddleY - BRK_WALL_Y,
    );
  }

  for (const capsule of state.capsules) {
    ctx.fillStyle = BRK_POWER_COLOURS[capsule.kind] ?? BRK_GOLD;
    ctx.fillRect(
      px(capsule.x) - BRK_CAPSULE_W / 2,
      px(capsule.y) - BRK_CAPSULE_H / 2,
      BRK_CAPSULE_W,
      BRK_CAPSULE_H,
    );
    ctx.fillStyle = "#0B0B0F";
    ctx.font = "700 8px 'JetBrains Mono', ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      capsule.kind === BRK_POWER_MULTI ? "2" : capsule.kind === BRK_POWER_SPAM ? "5" : "L",
      px(capsule.x),
      px(capsule.y) + 1,
    );
  }

  ctx.fillStyle = BRK_GOLD;
  ctx.fillRect(paddleLeftOf(state.paddleX), paddleY, BRK_PADDLE_W, BRK_PADDLE_H);

  for (const ball of state.balls) {
    ctx.beginPath();
    ctx.arc(px(ball.x), px(ball.y), BRK_BALL_R, 0, Math.PI * 2);
    ctx.fillStyle =
      state.pause > 0 ? "rgba(245,184,46,0.45)" : ball.spam === 1 ? BRK_GOLD : "#F7F7F8";
    ctx.fill();
  }

  if (state.held > 0) {
    // No button: a hint that a tap anywhere fires the held power-up.
    ctx.font = "600 14px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillStyle = state.held === BRK_POWER_LASER + 1 ? BRK_POWER_COLOURS[2] : BRK_POWER_COLOURS[1];
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(
      state.held === BRK_POWER_LASER + 1 ? "Tap to fire laser" : `Tap to fire ×${state.charges}`,
      BRK_WORLD_W / 2,
      paddleY + BRK_PADDLE_H + 14,
    );
  }

  ctx.font = "600 16px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = "#F7F7F8";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(`Bricks ${brkDestroyed(state)} / ${BRK_BRICKS}`, 14, 14);
  ctx.textAlign = "right";

  if (state.pause > 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#F5B82E";
    ctx.fillText(
      "Relaunching",
      BRK_WORLD_W / 2,
      paddleY - 34,
    );
  }

  // Draw in world coordinates: the inner side walls are exactly where the
  // paddle stops, independent of the canvas's letterboxing or screen size.
  ctx.strokeStyle = "#3A3A44";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    BRK_WALL - 1,
    BRK_HUD_H + BRK_WALL - 1,
    BRK_WORLD_W - 2 * BRK_WALL + 2,
    worldH - BRK_HUD_H - BRK_WALL + 2,
  );

  ctx.restore();
}

export const breakerGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  key: "breaker",
  runTicks: BRK_RUN_TICKS,
  init,
  step: bandStep(step),
  isOver,
  score: bandScoreOf(score, scoreBand),
  draw,
  inputRanges: BRK_INPUT_RANGES,
};

export { isqrt };

const breakerGameV2: ArcadeGame<BrkState, ArcadeInputEvent | null> = { ...breakerGame, init: initV2 };

/** The game for a stored brkRev (absent = the original board and power-ups). */
export function breakerGameFor(rev?: number | null, level?: Level | null): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  // Overcharge (29 Nov 2026): brkRev 14, brkRev 13's play at every level with one seeded 8 s window of double bricks.
  if (rev === BRK_REV_DRILL) return breakerDrillGameFor(level);
  if (rev === BRK_REV_LAUNCH) return breakerLaunchGameFor(level);
  if (rev === BRK_REV_CHARGE) return breakerChargeGameFor(level);
  if (rev === BRK_REV_SMOOTH) {
    const base = breakerOverchargeGameFor(level);
    return { ...base, init: seed => {
      const s = base.init(seed);
      return { ...s, smooth: 1, balls: s.balls.map(ball => ({ ...ball, y: ball.y + BRK_DROP * 256 })) };
    }};
  }
  if (rev === BRK_REV_OVERCHARGE) return breakerOverchargeGameFor(level);
  // D5's ladder (23 Nov 2026): brkRev 13, Normal brkRev 12's play on the new lines, a level its own wall (BREAKER_LEVELS).
  if (rev === BRK_REV_LADDER) return breakerLadderGameFor(level);
  // Stage 3 of the Retro overhaul: brkRev 12 at a level (its own table, BREAKER_LEVELS_V12); Normal is the game itself.
  if (rev === BRK_REV_CLEAR) return withRetroLevel(breakerClearGame, level && level !== "normal" ? BREAKER_LEVELS_V12[level] : null, applyBreakerLv);
  if (rev === BRK_REV_STD) return breakerStdGame;
  if (rev === BRK_REV_PHONE) return breakerPhoneGame;
  if (rev === BRK_REV_DEEP) return breakerDeepGame;
  if (rev === BRK_REV_STRICT) return breakerStrictGame;
  if (rev === BRK_REV_TARGET) return breakerTargetGame;
  if (rev === BRK_REV_TALL) return breakerTallGame;
  if (rev === BRK_REV_TUNEF) return breakerTunefGame;
  if (rev === BRK_REV_TUNED) return breakerTunedGame;
  if (rev === BRK_REV_BAND) return breakerBandGame;
  return rev === BRK_REV ? breakerGameV2 : breakerGame;
}

/* ================= Oct 2026 score bands (brkRev 3) ================= */

/** Score-band revision (puzzle.brkRev = 3): rev-2 play unchanged, scored on the shared band curve (scoreBands.ts). */
export const BRK_REV_BAND = 3;
/** Bricks destroyed; 140 at all 80 (the 130 cap is gone); clearing the wall adds up to 10 for speed. */
export const BRK_BAND_CURVE = bandCurve([0, 60, 67, 76, 79, 80], [0, 70, 100, 125, 138, 140]);
export function breakerBandParts(state: BrkState): BandParts {
  if (state.std) return breakerStdBandParts(state);
  if (state.deep) return breakerDeepParts(state);
  const units = brkDestroyed(state);
  const finished = brkDestroyed(state) >= BRK_BRICKS;
  return { units, points: bandPoints(bandCurveOf(state, state.worldH ? BRK_V6_BAND_CURVE : BRK_BAND_CURVE), units), bonus: finished ? speedBonusCurve(BAND_FINISH_BONUS, BRK_RUN_TICKS - clampInt(state.endedTick, 0, BRK_RUN_TICKS), BRK_RUN_TICKS) : 0, penalty: 0, finished, text: `${brkDestroyed(state)} / ${BRK_BRICKS} bricks`, bonusText: "Wall cleared" };
}

function scoreBand(state: BrkState): number {
  return bandTotal(breakerBandParts(state), Boolean(state.acted));
}

export const breakerBandGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = { ...breakerGameV2, init: (seed) => bandInit(breakerGameV2.init(seed)) };

/* ================= Tuning B (brkRev 4): shorter Fireball ================= */

/**
 * brkRev 4 (Tuning B, Oct 2026): brkRev 3 play and bands with the Fireball cut
 * from 5 s to 3.5 s. States keep `rev: 2` and add `tune: 1`.
 */
export const BRK_REV_TUNED = 4;
// Bands: the brkRev 3 knots stand. scripts/arcade-skill-bands.ts --rev=current
// (100 seeds) moved each level's median by at most 2 points.

export const breakerTunedGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerGameV2,
  init: (seed) => bandInit({ ...breakerGameV2.init(seed), tune: BRK_TUNE }),
};

/* ================= Tuning F (brkRev 5): shorter Fireball again ================= */

/**
 * brkRev 5 (Tuning F, Oct 2026): brkRev 4 play and bands with the Fireball cut
 * again, from 3.5 s to 2.5 s. States keep `rev: 2` and carry `tune: 2`.
 */
export const BRK_REV_TUNEF = 5;
// Bands: the brkRev 3 knots stand (scripts/arcade-skill-bands.ts --rev=f).

export const breakerTunefGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerGameV2,
  init: (seed) => bandInit({ ...breakerGameV2.init(seed), tune: BRK_TUNE_F }),
};

/* ================= Taller worlds (brkRev 6, Oct 2026) ================= */

/**
 * brkRev 6 (taller worlds, batch 1): brkRev 5 play (the 80 bricks, capsules,
 * sliding rows and 2.5 s Fireball) in a taller court, 390 × BRK_TALL_H, the
 * same for every player. The wall stays where it was; the paddle sits
 * BRK_PADDLE_LIFT above the new bottom, so the extra 110 px is all between the
 * bricks and the paddle. States keep `rev: 2` and `tune: 2` and add `worldH`,
 * folded into the checkpoint checksum last. Scored on BRK_V6_BAND_CURVE.
 */
export const BRK_REV_TALL = 6;
export const BRK_TALL_H = 730;
/**
 * brkRev 6 band knots (bricks destroyed): the ball takes longer to come back down
 * the taller court, so the same players break fewer bricks in the 90 s and the
 * knots come down (refitted with scripts/arcade-skill-bands.ts --rev=g1, 60 seeds:
 * unit medians 44 / 57.5 / 70 / 74); 140 at all 80, a full clear still adds up to 10.
 */
export const BRK_V6_BAND_CURVE = bandCurve([0, 44, 57, 70, 74, 80], [0, 70, 100, 125, 138, 140]);

export const breakerTallGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerGameV2,
  init: (seed) => {
    const base = breakerTunefGame.init(seed);
    const paddleYFp = (BRK_TALL_H - BRK_PADDLE_LIFT - BRK_PADDLE_H) * 256;
    return { ...base, worldH: BRK_TALL_H, balls: base.balls.map((ball) => ({ ...ball, y: paddleYFp - BRK_BALL_R_FP })) };
  },
};

/** The world height (px) a stored round's brkRev plays in. */
export function breakerWorldHFor(rev?: number | null): number {
  if (rev === BRK_REV_DEEP || rev === BRK_REV_PHONE || rev === BRK_REV_STD || rev === BRK_REV_CLEAR || rev === BRK_REV_LADDER || rev === BRK_REV_OVERCHARGE || rev === BRK_REV_SMOOTH || rev === BRK_REV_CHARGE || rev === BRK_REV_LAUNCH || rev === BRK_REV_DRILL) return BRK_V9_H;
  return rev === BRK_REV_TALL || rev === BRK_REV_TARGET || rev === BRK_REV_STRICT ? BRK_TALL_H : BRK_WORLD_H;
}

/** The court width (px) a stored round's brkRev plays in. */
export function breakerWorldWFor(rev?: number | null): number {
  return rev === BRK_REV_DEEP || rev === BRK_REV_PHONE || rev === BRK_REV_STD || rev === BRK_REV_CLEAR || rev === BRK_REV_LADDER || rev === BRK_REV_OVERCHARGE || rev === BRK_REV_SMOOTH || rev === BRK_REV_CHARGE || rev === BRK_REV_LAUNCH || rev === BRK_REV_DRILL ? BRK_V9_W : BRK_WORLD_W;
}

/* ================= Scoring targets (brkRev 7, 18 Oct 2026) ================= */

/**
 * brkRev 7 (scoring targets, docs/scoring-targets.md): brkRev 6 play unchanged, each band
 * knot's points lifted through BAND_TARGET_MAP (about 100 / 120 / 135 / 140–150 for
 * the average / good / great / near-perfect players that scored 70 / 100 / 125 / 140).
 */
export const BRK_REV_TARGET = 7;
export const breakerTargetGame = bandTargetGame(breakerTallGame);
/** The curve new rounds score on: BRK_V6_BAND_CURVE lifted through BAND_TARGET_MAP (what bandCurveOf gives a target-stamped state). */
export const BRK_V7_BAND_CURVE = bandRetarget(BRK_V6_BAND_CURVE);


/* ================= Score bands (brkRev 8, 19 Oct 2026) ================= */

/**
 * brkRev 8 (score bands, docs/scoring-targets.md): brkRev 7 play unchanged, scored on its strict curve (band 3,
 * src/lib/arcade/strictBands.data.ts) so the simulated average / good / great / near-perfect players land about
 * 70 / 100 / 120 / 140.
 */
export const BRK_REV_STRICT = 8;
export const breakerStrictGame = bandStrictGame(breakerTargetGame);
/** The curve new rounds score on: BRK_V6_BAND_CURVE's strict curve (what bandCurveOf gives a band-3 state). */
export const BRK_V8_BAND_CURVE = bandStrict(BRK_V6_BAND_CURVE);

/* ================= Expansion (brkRev 9, 25 Oct 2026) ================= */

/**
 * brkRev 9 (the 200-point expansion, docs/expansions/e3.md): a bigger court and two skill features,
 * scored to 200 (roundMax.ts). Every earlier revision keeps its own step, board and scoring.
 *
 *  - More world: a 420 × 784 court (the iPhone 11 play box's shape, so the world still fills it edge to
 *    edge, 8 % more of it each way), 9 columns and 12 rows of bricks (108 places), the paddle
 *    BRK_PADDLE_LIFT above the new bottom, so the ball travels further.
 *  - Gold bricks (BRK_V9_GOLD of them, rows 0–2, one in each third of the wall, each with an
 *    armoured 3-hit brick under it): a gold brick breaks only on a direct hit, a ball's first brick
 *    since it left the paddle. Fireball balls, the laser (the beam stops at it) and the ×3 shots bounce
 *    off or stop; so does any ball that has touched a brick since the paddle. Gold bricks are not part
 *    of the wall: clearing the other 105 finishes the run.
 *  - No-touch combo: bricks a ball destroys between paddle touches build a multiplier, ×2 from the
 *    BRK_V9_COMBO_X2-th, ×3 from the BRK_V9_COMBO_X3-th; each brick under a multiplier m scores m − 1
 *    combo points. Any paddle touch or a lost ball ends the chain; bricks the Fireball smashes, the laser
 *    and the ×3 shots never count (and do not end it either).
 *
 * Score: the destroyed wall bricks on BRK_V9_BAND_CURVE (to 140) plus up to 10 for a speedy clear, as
 * before, plus the skill points (BRK_V9_GOLD_POINTS a gold brick, plus the combo points up to
 * BRK_V9_COMBO_MAX) paid on BRK_V9_SKILL_PAY, at most
 * BRK_V9_SKILL_MAX: 200 in all. States carry `deep: 1`, folded into the checkpoint last.
 */
export const BRK_REV_DEEP = 9;
export const BRK_V9_W = 420;
export const BRK_V9_H = 784;
export const BRK_V9_COLS = 9;
export const BRK_V9_ROWS = 12;
export const BRK_V9_WALL_X = 12;
export const BRK_V9_GOLD = 3;
export const BRK_V9_GOLD_ROWS: readonly [number, number] = [0, 2];
export const BRK_V9_GOLD_POINTS = 15;
export const BRK_V9_COMBO_X2 = 10;
export const BRK_V9_COMBO_X3 = 20;
/** At most this many of the skill points come from combos (the rest only from gold bricks). */
export const BRK_V9_COMBO_MAX = 40;
export const BRK_V9_SKILL_MAX = 50;
/** brkRev 9's round maximum (ROUND_MAX.breaker, roundMax.ts). */
export const BRK_V9_MAX = 200;
export const BRK_V9_HP3: readonly [number, number] = [12, 18];
export const BRK_V9_HP2: readonly [number, number] = [24, 36];
export const BRK_V9_LASER_ROWS: readonly [number, number] = [0, 3];
export const BRK_V9_SPAM_ROWS: readonly [number, number] = [0, 5];
export const BRK_V9_MULTI_ROWS: readonly [number, number] = [8, 11];
export const BRK_V9_FIRE_ROWS: readonly [number, number] = [3, 8];
export const BRK_V9_SLIDE_ROWS: readonly [number, number] = [4, 9];
export const BRK_V9_INPUT_RANGES: readonly InputRange[] = [
  inputRange(ARCADE_INPUT_DRAG, [0, BRK_V9_W]),
  inputRange(ARCADE_INPUT_BUTTON, [0, 1]),
];

/**
 * brkRev 9's ball speed: the bigger court and wall (105 bricks, was 80) play 15 % faster, so a strong player gets
 * as far through the wall in the 90 s as before. 4.6 px a tick, +0.1 a brick, +0.2 every ten seconds, capped at 8.6.
 */
export const BRK_V9_SPEED_START = 1178;
export const BRK_V9_SPEED_CAP = 2208;
export function brkDeepSpeedFp(hits: number, tick: number, fast = false, pct = 100): number {
  // brkRev 12: about 10 % quicker from the start, with a higher cap. A level (stage 3) scales the start and the cap.
  if (fast && pct !== 100) return Math.min(Math.trunc((BRK_V12_SPEED_CAP * pct) / 100), Math.trunc((BRK_V12_SPEED_START * pct) / 100) + BRK_SPEED_STEP * hits + BRK_SPEED_TIME_STEP * Math.trunc(tick / BRK_SPEED_TIME_TICKS));
  if (fast) return Math.min(BRK_V12_SPEED_CAP, BRK_V12_SPEED_START + BRK_SPEED_STEP * hits + BRK_SPEED_TIME_STEP * Math.trunc(tick / BRK_SPEED_TIME_TICKS));
  return Math.min(BRK_V9_SPEED_CAP, BRK_V9_SPEED_START + BRK_SPEED_STEP * hits + BRK_SPEED_TIME_STEP * Math.trunc(tick / BRK_SPEED_TIME_TICKS));
}

/** The court's width (px) a state plays in: brkRev 9's 420, or the original 390. */
export function brkWorldW(state: { worldW?: number }): number {
  return state.worldW ?? BRK_WORLD_W;
}
/** Brick columns of a state's wall (brkRev 9: 9). */
export function brkCols(state: { cols?: number }): number {
  return state.cols ?? BRK_COLS;
}
/** Brick rows of a state's wall (brkRev 9: 12). */
export function brkRowsOf(state: { cols?: number; bricks: number[] }): number {
  return Math.trunc(state.bricks.length / brkCols(state));
}
/** The wall's left edge (px) in a state's court. */
export function brkWallXOf(state: { deep?: number }): number {
  return state.deep ? BRK_V9_WALL_X : BRK_WALL_X;
}
/** brkRev 9: whether brick `index` is a gold brick. */
export function brkIsGold(state: { gild?: number[] }, index: number): boolean {
  return (state.gild?.[index] ?? 0) === 1;
}
/** The wall's size: every brick but the gold ones (80 before brkRev 9, 105 on it). */
export function brkWallSize(state: { gild?: number[]; bricks: number[]; maxHp?: number[] }): number {
  if (!state.gild) return BRK_BRICKS;
  let n = 0;
  // brkRev 16: a lane's open cell (`maxHp` 0) is no brick.
  for (let i = 0; i < state.bricks.length; i++) if (!brkIsGold(state, i) && state.maxHp?.[i] !== 0) n += 1;
  return n;
}
/** Wall bricks destroyed (gold bricks are counted apart, on brkRev 9). */
export function brkWallDestroyed(state: { gild?: number[]; bricks: number[]; maxHp?: number[] }): number {
  let n = 0;
  for (let i = 0; i < state.bricks.length; i++) if ((state.bricks[i] ?? 0) <= 0 && !brkIsGold(state, i) && state.maxHp?.[i] !== 0) n += 1;
  return n;
}
/** brkRev 9: the combo multiplier a chain of `chain` destroyed bricks has reached. */
export function brkComboMultiplier(chain: number): number {
  return chain >= BRK_V9_COMBO_X3 ? 3 : chain >= BRK_V9_COMBO_X2 ? 2 : 1;
}
/** brkRev 9: the combo points one destroyed brick earns under a multiplier: ×2 pays 1, ×3 pays 3 (long chains are the skill). */
export function brkComboPoints(multiplier: number): number {
  return multiplier >= 3 ? 3 : multiplier === 2 ? 1 : 0;
}
/** brkRev 9: the skill points a state has earned (gold bricks, and combo points up to 30; at most 50). */
export function brkSkillPoints(state: { goldBroken?: number; comboPts?: number }): number {
  return Math.min(BRK_V9_SKILL_MAX, BRK_V9_GOLD_POINTS * (state.goldBroken ?? 0) + Math.min(BRK_V9_COMBO_MAX, state.comboPts ?? 0));
}

/** brkRev 9: the features' own points, before the cap (gold bricks, and combo points up to BRK_V9_COMBO_MAX; at most 85). */
export function brkSkillRaw(state: { goldBroken?: number; comboPts?: number }): number {
  return BRK_V9_GOLD_POINTS * (state.goldBroken ?? 0) + Math.min(BRK_V9_COMBO_MAX, state.comboPts ?? 0);
}

/**
 * brkRev 9's skill pay (skill-pay retune, 26 Oct 2026; the stamp was not yet live): the features' points on a rising
 * scale, so one gold brick pays a little, strong play about 42 and the full BRK_V9_SKILL_MAX only every gold brick
 * with a full combo. Fitted on the skill-band runs (docs/expansions/e3.md).
 */
export const BRK_V9_SKILL_PAY = bandCurve([0, 15, 30, 45, 60, 75, BRK_V9_GOLD * BRK_V9_GOLD_POINTS + BRK_V9_COMBO_MAX], [0, 6, 35, 42, 42, 42, BRK_V9_SKILL_MAX]);

/** brkRev 9: the skill points a run is paid (the score's bonus, the HUD's SKILL figure and the stored `skill`). */
export function brkSkillPaid(state: { goldBroken?: number; comboPts?: number }): number {
  return bandPoints(BRK_V9_SKILL_PAY, brkSkillRaw(state));
}

/** A brick's top-left (px) on brkRev 9's wall at a tick (sliding rows shifted). */
export function brkDeepBrickXY(state: BrkState, index: number, tick = state.tick): { x: number; y: number } {
  const row = Math.trunc(index / BRK_V9_COLS);
  return {
    x: BRK_V9_WALL_X + (index % BRK_V9_COLS) * BRK_BRICK_W + brkRowOffset(state, row, tick),
    y: BRK_WALL_Y + row * BRK_ROW_PITCH,
  };
}

/** brkRev 9: the brick under a point, sliding rows shifted by their offset at `tick`. */
export function brkBrickAtDeep(state: { slide?: number[]; bricks?: number[]; cols?: number }, xPx: number, yPx: number, tick: number): number {
  if (yPx < BRK_WALL_Y) return -1;
  const row = Math.trunc((yPx - BRK_WALL_Y) / BRK_ROW_PITCH);
  // brkRev 12's wall is 9 rows; every earlier deep wall is BRK_V9_ROWS (its bricks say so too).
  const rows = state.bricks ? Math.trunc(state.bricks.length / BRK_V9_COLS) : BRK_V9_ROWS;
  if (row < 0 || row >= rows) return -1;
  const withinRow = yPx - (BRK_WALL_Y + row * BRK_ROW_PITCH);
  if (withinRow < 0 || withinRow > BRK_BRICK_H) return -1;
  const local = xPx - BRK_V9_WALL_X - brkRowOffset(state, row, tick);
  if (local < 0) return -1;
  const col = Math.trunc(local / BRK_BRICK_W);
  if (col >= BRK_V9_COLS) return -1;
  return row * BRK_V9_COLS + col;
}

function initDeep(seed: number): BrkState {
  // Its own stream (keyed by the seed), so no earlier revision's board is reused by accident.
  let rng = (seed ^ 0x42524b39) | 0;
  const count = BRK_V9_COLS * BRK_V9_ROWS;
  const bricks = new Array<number>(count).fill(1);
  const gold = new Array<number>(count).fill(0);
  const gild = new Array<number>(count).fill(0);
  const draw = (bound: number): number => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };

  // Gold bricks: one in each third of the wall, rows 0–2, each with an armoured brick under it.
  const third = BRK_V9_COLS / BRK_V9_GOLD;
  for (let g = 0; g < BRK_V9_GOLD; g++) {
    const row = BRK_V9_GOLD_ROWS[0] + draw(BRK_V9_GOLD_ROWS[1] - BRK_V9_GOLD_ROWS[0] + 1);
    const col = g * third + draw(third);
    gild[row * BRK_V9_COLS + col] = 1;
  }
  const free = (index: number) => gold[index] === 0 && gild[index] === 0;
  const placePower = (kind: number, rows: readonly [number, number]): void => {
    const span = (rows[1] - rows[0] + 1) * BRK_V9_COLS;
    for (let guard = 0; guard < 400; guard++) {
      const index = rows[0] * BRK_V9_COLS + draw(span);
      // Never directly under a gold brick (that one is its armour).
      if (free(index) && !(index >= BRK_V9_COLS && gild[index - BRK_V9_COLS] === 1)) {
        gold[index] = kind + 1;
        return;
      }
    }
  };
  placePower(BRK_POWER_LASER, BRK_V9_LASER_ROWS);
  placePower(BRK_POWER_SPAM, BRK_V9_SPAM_ROWS);
  placePower(BRK_POWER_MULTI, BRK_V9_MULTI_ROWS);
  placePower(BRK_POWER_FIRE, BRK_V9_FIRE_ROWS);
  // Each gold brick's armour: the brick under it takes three hits.
  for (let i = 0; i < count; i++) if (gild[i] === 1 && i + BRK_V9_COLS < count) bricks[i + BRK_V9_COLS] = 3;
  const placeHp = (hp: number, range: readonly [number, number]): void => {
    let left = range[0] + draw(range[1] - range[0] + 1);
    for (let guard = 0; guard < 3_000 && left > 0; guard++) {
      const index = draw(count);
      if (bricks[index] === 1 && free(index)) {
        bricks[index] = hp;
        left -= 1;
      }
    }
  };
  placeHp(3, BRK_V9_HP3);
  placeHp(2, BRK_V9_HP2);
  const maxHp = bricks.slice();

  const span = BRK_V9_SLIDE_ROWS[1] - BRK_V9_SLIDE_ROWS[0] + 1;
  const a = draw(span);
  const b = draw(span - 1);
  const slide = [BRK_V9_SLIDE_ROWS[0] + a, BRK_V9_SLIDE_ROWS[0] + (b >= a ? b + 1 : b)];

  const paddleX = Math.round(BRK_V9_W / 2);
  const first = launch(rng, BRK_V9_SPEED_START);
  const paddleYFp = (BRK_V9_H - BRK_PADDLE_LIFT - BRK_PADDLE_H) * 256;
  return bandInit({
    rev: BRK_REV,
    slide,
    fire: 0,
    fireballs: 0,
    tune: BRK_TUNE_F,
    worldH: BRK_V9_H,
    worldW: BRK_V9_W,
    cols: BRK_V9_COLS,
    deep: 1,
    gild,
    goldBroken: 0,
    clinks: 0,
    chain: 0,
    bestChain: 0,
    comboPts: 0,
    comboUps: 0,
    tick: 0,
    rng: first.rng,
    bricks,
    maxHp,
    gold,
    hits: 0,
    losses: 0,
    powerUps: 0,
    balls: [{ x: paddleX * 256, y: paddleYFp - BRK_BALL_R_FP, vx: first.vx, vy: first.vy, spam: 0, d: 1 }],
    capsules: [],
    held: 0,
    charges: 0,
    beam: 0,
    aimX: paddleX,
    paddleX,
    speed: BRK_V9_SPEED_START,
    pause: 0,
    cleared: false,
    endedTick: 0,
  });
}

function isOverDeep(state: BrkState): boolean {
  // brkRev 13: a level's last life lost ends the run (`out` exists only there).
  return state.cleared || state.tick >= BRK_RUN_TICKS || Boolean(state.out);
}

function stepDeep(state: BrkState, input: ArcadeInputEvent | null): BrkState {
  if (isOverDeep(state)) return state;
  const tick = state.tick + 1;
  const W = BRK_V9_W;

  let aimX = state.aimX;
  let press: number | null = null;
  if (input) {
    if (input.k === ARCADE_INPUT_DRAG) aimX = clampInt(input.a, 0, W);
    else if (input.k === ARCADE_INPUT_BUTTON) press = clampInt(input.a, 0, 1);
  }
  const paddleX = clampInt(aimX, BRK_WALL + brkPaddleWOf(state) / 2, W - BRK_WALL - brkPaddleWOf(state) / 2);

  const next: BrkState = { ...state, tick, aimX, paddleX };
  const bricks = state.bricks.slice();
  let balls = state.balls.map((ball) => ({ ...ball }));
  let capsules = state.capsules.map((capsule) => ({ ...capsule }));
  let { hits, losses, powerUps, held, charges, rng } = next;
  let beam = Math.max(0, state.beam - 1);
  let fire = Math.max(0, (state.fire ?? 0) - 1);
  let fireballs = state.fireballs ?? 0;
  let goldBroken = state.goldBroken ?? 0;
  let clinks = state.clinks ?? 0;
  let chain = state.chain ?? 0;
  let bestChain = state.bestChain ?? 0;
  let comboPts = state.comboPts ?? 0;
  let comboUps = state.comboUps ?? 0;
  const fast = Boolean(state.clear9);
  const speedPct = state.lv?.speedPct ?? 100;
  const PW = brkPaddleWOf(state);
  let speed = brkDeepSpeedFp(hits, tick, fast, speedPct);
  const worldHFp = BRK_V9_H * 256;
  const paddleYFp = brkPaddleY(state) * 256;

  /** One hit on a wall brick; `combo` when a ball (not the laser or a ×3 shot) did it. */
  const breakBrick = (index: number, combo: boolean): void => {
    const left = bricks[index] ?? 0;
    if (left <= 0 || brkIsGold(state, index)) return;
    bricks[index] = left - 1;
    hits += 1;
    speed = brkDeepSpeedFp(hits, tick, fast, speedPct);
    if (bricks[index] === 0) {
      if (combo) {
        chain += 1;
        if (chain > bestChain) bestChain = chain;
        comboPts += brkComboPoints(brkComboMultiplier(chain));
        if (chain === BRK_V9_COMBO_X2 || chain === BRK_V9_COMBO_X3) comboUps += 1;
      }
      const kind = (state.gold[index] ?? 0) - 1;
      if (kind >= 0) {
        const at = brkDeepBrickXY(state, index, tick);
        capsules.push({ x: (at.x + Math.trunc(BRK_BRICK_W / 2)) * 256, y: (at.y + Math.trunc(BRK_BRICK_H / 2)) * 256, kind });
      }
    }
  };

  /** brkRev 10: one hit of any kind on a gold brick; the last of its BRK_V10_GOLD_HITS breaks it (a plain ball's break extends the chain, as on brkRev 9). */
  const hitGold = (index: number, chainable: boolean): void => {
    const left = bricks[index] ?? 0;
    if (left <= 0) return;
    bricks[index] = left - 1;
    if (left - 1 > 0) {
      clinks += 1;
      return;
    }
    goldBroken += 1;
    if (chainable) {
      chain += 1;
      if (chain > bestChain) bestChain = chain;
    }
  };

  if (press !== null && held === BRK_POWER_LASER + 1) {
    // The beam rises from the paddle centre, stops after four bricks, or at a gold brick it cannot break.
    let struck = 0;
    let top = BRK_HUD_H + BRK_WALL;
    for (let row = Math.trunc(bricks.length / BRK_V9_COLS) - 1; row >= 0 && struck < BRK_V2_LASER_BRICKS; row--) {
      const index = brkBrickAtDeep(state, paddleX, BRK_WALL_Y + row * BRK_ROW_PITCH + Math.trunc(BRK_BRICK_H / 2), tick);
      if (index < 0 || (bricks[index] ?? 0) <= 0) continue;
      if (brkIsGold(state, index)) {
        top = BRK_WALL_Y + row * BRK_ROW_PITCH + BRK_BRICK_H;
        // brkRev 10: the beam's stop counts as one of the gold brick's hits.
        if (state.phone) hitGold(index, false);
        else clinks += 1;
        break;
      }
      breakBrick(index, false);
      struck += 1;
      if (struck === BRK_V2_LASER_BRICKS) top = BRK_WALL_Y + row * BRK_ROW_PITCH;
    }
    next.beamX = paddleX;
    next.beamTop = top;
    held = 0;
    charges = 0;
    beam = 12;
  } else if (press !== null && held === BRK_POWER_SPAM + 1 && charges > 0 && balls.length < BRK_MAX_BALLS) {
    balls.push({ x: paddleX * 256, y: paddleYFp - BRK_BALL_R_FP, vx: 0, vy: -speed, spam: 1, d: 0 });
    charges -= 1;
    if (charges === 0) held = 0;
  }

  if (next.pause > 0) {
    next.pause -= 1;
    const resting: BrkBall = { x: paddleX * 256, y: paddleYFp - BRK_BALL_R_FP, vx: 0, vy: 0, spam: 0, d: 1 };
    if (next.pause === 0) {
      const again = launch(rng, speed);
      rng = again.rng;
      resting.vx = again.vx;
      resting.vy = again.vy;
    }
    balls = [resting];
  } else {
    const top = (BRK_HUD_H + BRK_WALL) * 256;
    const leftWall = BRK_WALL * 256;
    const rightWall = (W - BRK_WALL) * 256;
    const survivors: BrkBall[] = [];

    for (const ball of balls) {
      let { x, y, vx, vy } = ball;
      let d = ball.d ?? 0;
      const spam = ball.spam;
      let gone = false;

      for (let sub = 0; sub < 4 && !gone; sub++) {
        const sx = sub === 3 ? vx - 3 * Math.trunc(vx / 4) : Math.trunc(vx / 4);
        const sy = sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);

        x += sx;
        if (x - BRK_BALL_R_FP < leftWall) {
          x = leftWall + BRK_BALL_R_FP;
          vx = -vx;
          if (spam === 1) gone = true;
        } else if (x + BRK_BALL_R_FP > rightWall) {
          x = rightWall - BRK_BALL_R_FP;
          vx = -vx;
          if (spam === 1) gone = true;
        }
        if (gone) break;

        y += sy;
        if (y - BRK_BALL_R_FP < top) {
          y = top + BRK_BALL_R_FP;
          vy = -vy;
          if (spam === 1) {
            gone = true;
            break;
          }
        }

        const brick = brkBrickAtDeep(state, px(x), px(y), tick);
        if (brick >= 0 && (bricks[brick] ?? 0) > 0) {
          if (brkIsGold(state, brick)) {
            // brkRev 10: any hit counts (BRK_V10_GOLD_HITS break it); the ball bounces off as before.
            if (state.phone) hitGold(brick, spam === 0 && fire === 0);
            // brkRev 9: only a direct hit from a plain ball breaks gold; everything else bounces off it.
            else if (d === 1 && spam === 0 && fire === 0) {
              bricks[brick] = 0;
              goldBroken += 1;
              chain += 1;
              if (chain > bestChain) bestChain = chain;
            } else clinks += 1;
            const rescaled = setLength(vx, -vy, speed);
            vx = rescaled.vx;
            vy = rescaled.vy;
          } else if (fire > 0 && spam === 0) {
            while ((bricks[brick] ?? 0) > 0) breakBrick(brick, false);
          } else {
            breakBrick(brick, spam === 0);
            const rescaled = setLength(vx, -vy, speed);
            vx = rescaled.vx;
            vy = rescaled.vy;
          }
          d = 0;
        }

        if (vy > 0 && y + BRK_BALL_R_FP >= paddleYFp && y < paddleYFp + 4 * 256) {
          const offset = px(x) - (paddleX - PW / 2);
          if (offset >= -BRK_BALL_R && offset <= PW + BRK_BALL_R) {
            const zone = clampInt(Math.trunc((clampInt(Math.round(offset), 0, PW - 1) * 5) / PW), 0, 4);
            const dir = state.smooth ? brkAim(x - paddleX * 256, PW) : BRK_ZONES[zone] ?? BRK_ZONES[2]!;
            const launched = setLength(dir[0], dir[1], speed);
            vx = launched.vx;
            vy = launched.vy;
            y = paddleYFp - BRK_BALL_R_FP;
            d = 1;
            // A paddle touch ends the no-touch chain (a ×3 shot never touches the paddle).
            if (spam === 0) chain = 0;
          }
        }

        if (y - BRK_BALL_R_FP > worldHFp) gone = true;
      }

      if (!gone) survivors.push({ x, y, vx, vy, spam, d });
    }

    balls = survivors;
    const wallGone = bricks.every((left, i) => left <= 0 || brkIsGold(state, i));
    if (balls.length === 0 && !wallGone) {
      losses += 1;
      chain = 0;
      next.pause = BRK_RELAUNCH_TICKS;
      balls = [{ x: paddleX * 256, y: paddleYFp - BRK_BALL_R_FP, vx: 0, vy: 0, spam: 0, d: 1 }];
      // brkRev 13 at a level with lives (D5's ladder): the ball was a life, and the last one ends the run (no relaunch).
      if (next.lives !== undefined && next.lives > 0) {
        next.lives -= 1;
        if (next.lives === 0) {
          next.out = 1;
          next.pause = 0;
        }
      }
    }
  }

  const keptCapsules: BrkCapsule[] = [];
  for (const capsule of capsules) {
    const y = capsule.y + BRK_CAPSULE_FALL;
    const caught =
      y + (BRK_CAPSULE_H / 2) * 256 >= paddleYFp &&
      y <= paddleYFp + BRK_PADDLE_H * 256 &&
      Math.abs(px(capsule.x) - paddleX) <= PW / 2 + BRK_CAPSULE_W / 2;
    if (caught) {
      powerUps += 1;
      if (capsule.kind === BRK_POWER_MULTI) {
        const extra: BrkBall[] = [];
        for (const ball of balls) {
          if (balls.length + extra.length >= BRK_MAX_BALLS) break;
          extra.push({ x: ball.x, y: ball.y, vx: -ball.vx, vy: ball.vy, spam: ball.spam, d: 0 });
          // brkRev 12: a stronger multi-ball, a third ball on a steeper line from each ball (at the same speed).
          if (fast && balls.length + extra.length < BRK_MAX_BALLS) {
            const steep = setLength(Math.trunc(ball.vx / 3), -Math.max(Math.abs(ball.vy), 256), speed);
            extra.push({ x: ball.x, y: ball.y, vx: steep.vx, vy: steep.vy, spam: ball.spam, d: 0 });
          }
        }
        balls = balls.concat(extra);
      } else if (capsule.kind === BRK_POWER_SPAM) {
        held = BRK_POWER_SPAM + 1;
        charges = BRK_V2_SPAM_SHOTS;
      } else if (capsule.kind === BRK_POWER_FIRE) {
        fire = BRK_FIRE_TICKS_V5;
        fireballs += 1;
      } else {
        held = BRK_POWER_LASER + 1;
        charges = 1;
      }
      continue;
    }
    if (y > worldHFp) continue;
    keptCapsules.push({ x: capsule.x, y, kind: capsule.kind });
  }
  capsules = keptCapsules;

  next.bricks = bricks;
  next.balls = balls;
  next.capsules = capsules;
  next.hits = hits;
  next.losses = losses;
  next.powerUps = powerUps;
  next.held = held;
  next.charges = charges;
  next.beam = beam;
  next.rng = rng;
  next.speed = speed;
  next.fire = fire;
  next.fireballs = fireballs;
  next.goldBroken = goldBroken;
  next.clinks = clinks;
  next.chain = chain;
  next.bestChain = bestChain;
  next.comboPts = comboPts;
  next.comboUps = comboUps;
  next.cleared = bricks.every((left, i) => left <= 0 || brkIsGold(state, i));
  if (next.cleared || tick >= BRK_RUN_TICKS || next.out) next.endedTick = tick;
  return next;
}

/**
 * brkRev 9 band knots (wall bricks destroyed, of 105): fitted with scripts/arcade-skill-bands.ts so the
 * simulated players' wall points plus their incidental skill points land where brkRev 8 put them
 * (docs/expansions/e3.md); 140 at all 105, a speedy clear adds up to 10, skill up to 50 more.
 */
export const BRK_V9_BAND_CURVE = bandCurve([0, 34, 48, 58, 70, 86, 98, 105], [0, 66, 80, 86, 98, 129, 137, 140]);

export function breakerDeepParts(state: BrkState): BandParts {
  const units = brkWallDestroyed(state);
  const size = brkWallSize(state);
  const finished = units >= size;
  const speedBonus = finished ? speedBonusCurve(BAND_FINISH_BONUS, BRK_RUN_TICKS - clampInt(state.endedTick, 0, BRK_RUN_TICKS), BRK_RUN_TICKS) : 0;
  const skill = brkSkillPaid(state);
  const words = [`gold ${state.goldBroken ?? 0}`, `combo ${state.comboPts ?? 0}`];
  return {
    units,
    points: bandPoints(state.phone ? BRK_V10_BAND_CURVE : BRK_V9_BAND_CURVE, units),
    bonus: speedBonus + skill,
    penalty: 0,
    finished,
    text: `${units} / ${size} bricks`,
    bonusText: finished ? `Wall cleared +${speedBonus} · ${words.join(" · ")}` : `Skill: ${words.join(" · ")}`,
  };
}

export const breakerDeepGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerGame,
  init: initDeep,
  step: bandStep(stepDeep),
  isOver: isOverDeep,
  score: (state) => bandTotal(breakerDeepParts(state), Boolean(state.acted), BRK_V9_MAX),
  inputRanges: BRK_V9_INPUT_RANGES,
};

/* ================= Phone notes (brkRev 10, 27 Oct 2026) ================= */

/**
 * brkRev 10 (Joe's phone-test notes, docs/phone-notes-oct-2026/breaker.md): brkRev 9's court, wall, features and
 * scoring, with two rule changes, the same for every player:
 *  - Gold bricks no longer need a direct hit: any BRK_V10_GOLD_HITS hits break one (a plain ball, a Fireball, a
 *    ×3 shot or the laser's stop each count one; the ball still bounces off). Every hit but the last is a clink.
 *  - A second double-ball brick in the lower rows (BRK_V10_MULTI2_ROWS, a different row from the first where it
 *    can), drawn from a stream of its own keyed by the seed after the brkRev 9 board, so the rest of the board, the
 *    sliding rows and the first launch are brkRev 9's exactly. It sits on a 1-hit brick, never on armour.
 * States carry `phone: 1` (folded into the checkpoint last); gold bricks start with BRK_V10_GOLD_HITS in `bricks`
 * and `maxHp`. Scored on BRK_V10_BAND_CURVE (brkRev 9's points moved to the bricks each level now reaches) and
 * BRK_V9_SKILL_PAY unchanged.
 */
export const BRK_REV_PHONE = 10;
export const BRK_V10_GOLD_HITS = 4;
export const BRK_V10_MULTI2_ROWS: readonly [number, number] = [8, 11];
/**
 * brkRev 10 band knots (wall bricks destroyed, of 105): the second double-ball brick lets the same players break more
 * of the wall (the good bot's median 69.5 → 79.5 bricks), so brkRev 9's points are moved to the bricks each level now
 * reaches (scripts/arcade-skill-bands.ts --rev=now, 60 tuning seeds; docs/phone-notes-oct-2026/breaker.md): an
 * ordinary player's score stays where it was while better play still pays more. 140 at all 105, as before.
 */
export const BRK_V10_BAND_CURVE = bandCurve([0, 34, 56, 67, 80, 91, 101, 105], [0, 66, 80, 86, 98, 129, 137, 140]);

function initPhone(seed: number): BrkState {
  const base = initDeep(seed);
  const bricks = base.bricks.slice();
  const maxHp = base.maxHp.slice();
  const gold = base.gold.slice();
  const gild = base.gild ?? [];
  for (let i = 0; i < bricks.length; i++) {
    if (gild[i] === 1) {
      bricks[i] = BRK_V10_GOLD_HITS;
      maxHp[i] = BRK_V10_GOLD_HITS;
    }
  }
  let rng = (seed ^ 0x4252cb10) | 0;
  const draw = (bound: number): number => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const firstRow = gold.findIndex((g) => g === BRK_POWER_MULTI + 1);
  const avoidRow = firstRow >= 0 ? Math.trunc(firstRow / BRK_V9_COLS) : -1;
  const [r0, r1] = BRK_V10_MULTI2_ROWS;
  const span = (r1 - r0 + 1) * BRK_V9_COLS;
  const fits = (index: number, strict: boolean) =>
    gold[index] === 0 && gild[index] !== 1 && bricks[index] === 1 && (!strict || Math.trunc(index / BRK_V9_COLS) !== avoidRow);
  let placed = -1;
  for (let guard = 0; guard < 400 && placed < 0; guard++) {
    const index = r0 * BRK_V9_COLS + draw(span);
    if (fits(index, guard < 200)) placed = index;
  }
  // A scan as a last resort (never reached on a real board: the lower rows hold dozens of 1-hit bricks).
  for (let index = r0 * BRK_V9_COLS; placed < 0 && index < (r1 + 1) * BRK_V9_COLS; index++) if (fits(index, false)) placed = index;
  if (placed >= 0) gold[placed] = BRK_POWER_MULTI + 1;
  return { ...base, bricks, maxHp, gold, phone: 1 };
}

export const breakerPhoneGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerDeepGame,
  init: initPhone,
};

/* ================= The arcade scoring standard (brkRev 11, 29 Oct 2026) ================= */

/**
 * brkRev 11 (the arcade scoring standard, docs/arcade-standard/breaker.md): brkRev 10's play exactly (the
 * same court, board, gold bricks, power-ups, second double-ball brick and first launch; `initPhone` then the marker),
 * scored in fixed parts that total 200:
 *  - Bricks, up to BRK_V11_CORE_MAX (140): a straight line on the share of the board's bricks destroyed,
 *    floor(140 × destroyed ÷ 108). Every brick counts, the 3 gold bricks and the power-up bricks included.
 *  - Clearing the wall (the 105 bricks whose last one ends the run, as on every revision): BRK_V11_CLEAR_POINTS (10),
 *    plus speed up to BRK_V11_SPEED_MAX (20): the full 20 with at least half the time left, then falling evenly to 0
 *    at the buzzer. Only when cleared.
 *  - Gold bricks, up to BRK_V11_GOLD_MAX (30), split evenly over the gold bricks dealt (10 each).
 *  - Power-up bricks pay nothing extra (they are bricks, and their effect still helps); combos pay nothing; losing the
 *    ball costs only its 3 s relaunch. brkRev 9's skill pay (BRK_V9_SKILL_PAY) is not used on this stamp.
 * Any played run (an input at all) scores at least 1; a run with no input scores 0. States carry `std: 1`, folded into
 * the checkpoint last. Every earlier revision keeps its own scoring.
 */
export const BRK_REV_STD = 11;
export const BRK_V11_CORE_MAX = 140;
export const BRK_V11_CLEAR_POINTS = 10;
export const BRK_V11_SPEED_MAX = 20;
export const BRK_V11_GOLD_MAX = 30;
/** The round maximum the four parts add up to (ROUND_MAX.breaker). */
export const BRK_V11_MAX = BRK_V11_CORE_MAX + BRK_V11_CLEAR_POINTS + BRK_V11_SPEED_MAX + BRK_V11_GOLD_MAX;
/** Every brick on brkRev 11's board (9 × 12 = 108: 105 wall bricks and 3 gold). */
export const BRK_V11_BRICKS = BRK_V9_COLS * BRK_V9_ROWS;
/** The core's straight line: 140 at all 108 bricks (no knots in between). */
export const BRK_V11_BAND_CURVE = bandCurve([0, BRK_V11_BRICKS], [0, BRK_V11_CORE_MAX]);

/** Every brick destroyed, gold bricks included (brkDestroyed counts the wall only on brkRev 9+). */
export function brkAllDestroyed(state: { bricks: number[] }): number {
  let n = 0;
  for (const left of state.bricks) if (left <= 0) n += 1;
  return n;
}

/** Gold bricks dealt on a board (3 on brkRev 9+; 0 before). */
export function brkGoldDealt(state: { gild?: number[] }): number {
  let n = 0;
  for (const g of state.gild ?? []) if (g === 1) n += 1;
  return n;
}

/** brkRev 11's speed points for a wall cleared at `endedTick`: 20 with half the run left or more, then evenly to 0. */
export function brkStdSpeed(endedTick: number): number {
  const left = BRK_RUN_TICKS - clampInt(endedTick, 0, BRK_RUN_TICKS);
  if (2 * left >= BRK_RUN_TICKS) return BRK_V11_SPEED_MAX;
  return Math.floor((2 * BRK_V11_SPEED_MAX * left) / BRK_RUN_TICKS);
}

export interface BrkStdParts {
  /** Bricks destroyed (gold included) of the board's `all`. */
  bricks: number;
  /** brkRev 14: those destroyed in Overcharge, each counted twice by the core (0 on every earlier revision). */
  ocBricks: number;
  all: number;
  core: number;
  cleared: boolean;
  clear: number;
  speed: number;
  goldBroken: number;
  goldDealt: number;
  gold: number;
  /** The parts' sum (before the played-run floor of 1). */
  sum: number;
}

/** brkRev 11's four parts for a state. */
export function breakerStdParts(state: BrkState): BrkStdParts {
  // brkRev 13 (D5's ladder): the same four parts on its own lines.
  if (state.lad) return breakerLadderParts(state);
  const all = state.bricks.length;
  const bricks = brkAllDestroyed(state);
  const core = stdLine(BRK_V11_CORE_MAX, bricks, all);
  const cleared = state.cleared;
  const clear = cleared ? BRK_V11_CLEAR_POINTS : 0;
  const speed = cleared ? brkStdSpeed(state.endedTick) : 0;
  const goldDealt = brkGoldDealt(state);
  const goldBroken = Math.min(goldDealt, state.goldBroken ?? 0);
  const gold = stdLine(BRK_V11_GOLD_MAX, goldBroken, goldDealt);
  return { bricks, ocBricks: 0, all, core, cleared, clear, speed, goldBroken, goldDealt, gold, sum: core + clear + speed + gold };
}

/** brkRev 11's score: the parts' sum, at least 1 for a played run, 0 with no input, never above 200. */
export function brkStdScore(state: BrkState): number {
  return stdFinal(breakerStdParts(state).sum, Boolean(state.acted));
}

/** brkRev 11's reveal breakdown (bandLines): the bricks line, then clear, speed and gold on one bonus line. */
export function breakerStdBandParts(state: BrkState): BandParts {
  const p = breakerStdParts(state);
  return {
    units: p.bricks,
    points: p.core,
    bonus: p.clear + p.speed + p.gold,
    penalty: 0,
    finished: p.cleared,
    text: `${p.bricks} / ${p.all} bricks${p.ocBricks ? ` (${p.ocBricks} in Overcharge)` : ""}`,
    bonusText: p.cleared
      ? `Wall cleared ${p.clear} · speed ${p.speed} · gold ${p.goldBroken} / ${p.goldDealt} ${p.gold}`
      : `Gold ${p.goldBroken} / ${p.goldDealt}`,
  };
}

function initStd(seed: number): BrkState {
  return { ...initPhone(seed), std: 1 };
}

export const breakerStdGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerPhoneGame,
  init: initStd,
  score: brkStdScore,
};

/* ================= The Retro overhaul: a clearable wall (brkRev 12, 15 Nov 2026) ================= */

/**
 * brkRev 12 (the Retro overhaul, docs/design/game-reviews/retro.md "Breaker", docs/arcade-standard/breaker.md "brkRev
 * 12"): the Near-perfect bot lost no ball in 90 s and still broke only 72 of brkRev 11's 108 bricks, so the wall is made
 * clearable by a strong player, the same for everyone:
 *
 *  - 9 rows (81 bricks, 3 of them gold): brkRev 11's board from the seed with its middle three rows (3–5) taken out, so
 *    the gold bricks and their armour stay at the top and the lower rows (and their power bricks) move up; any power
 *    brick that sat in rows 3–5 is placed again on a plain brick in the new rows 3–8 (lower in the wall), from a stream
 *    of the seed's own; the two sliding rows map to their new rows.
 *  - The ball about 10 % quicker (BRK_V12_SPEED_START, cap BRK_V12_SPEED_CAP).
 *  - A stronger multi-ball: each ball adds two (its mirror and a steeper line), up to BRK_MAX_BALLS.
 *
 * Scored on brkRev 11's parts exactly (bricks on a straight line of the board's own count, clear, speed, gold). States
 * add `clear9: 1`, folded into the checkpoint checksum last.
 */
export const BRK_REV_CLEAR = 12;
export const BRK_V12_ROWS = 9;
/** The rows brkRev 11's board loses (taken out of the middle). */
export const BRK_V12_DROP_ROWS: readonly number[] = [3, 4, 5];
export const BRK_V12_SPEED_START = 1296;
export const BRK_V12_SPEED_CAP = 2380;

function initClear(seed: number): BrkState {
  const base = initStd(seed);
  const C = BRK_V9_COLS;
  const keep: number[] = [];
  for (let row = 0; row < BRK_V9_ROWS; row++) if (!BRK_V12_DROP_ROWS.includes(row)) keep.push(row);
  const pick = <T,>(list: readonly T[]): T[] => keep.flatMap((row) => list.slice(row * C, row * C + C));
  const bricks = pick(base.bricks);
  const maxHp = pick(base.maxHp);
  const gold = pick(base.gold);
  const gild = pick(base.gild ?? []);
  // Power bricks lost with the dropped rows go back in lower, on plain one-hit bricks.
  const lost: number[] = [];
  for (const row of BRK_V12_DROP_ROWS) for (let c = 0; c < C; c++) {
    const g = base.gold[row * C + c] ?? 0;
    if (g > 0) lost.push(g);
  }
  let rng = (seed ^ 0x42524b12) | 0;
  const draw = (bound: number): number => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const lowFrom = 3 * C;
  for (const g of lost) {
    for (let guard = 0; guard < 400; guard++) {
      const index = lowFrom + draw(bricks.length - lowFrom);
      if (gold[index] === 0 && gild[index] !== 1 && bricks[index] === 1 && gild[index - C] !== 1) {
        gold[index] = g;
        break;
      }
    }
  }
  // The sliding rows: a kept row moves up with the wall; a dropped one becomes the new row 3 (the next distinct row after).
  const mapRow = (row: number) => (row <= 2 ? row : BRK_V12_DROP_ROWS.includes(row) ? 3 : row - BRK_V12_DROP_ROWS.length);
  const slide = (base.slide ?? []).map(mapRow);
  if (slide.length === 2 && slide[0] === slide[1]) slide[1] = Math.min(BRK_V12_ROWS - 1, slide[0]! + 1);
  const balls = base.balls.map((b) => {
    const v = setLength(b.vx, b.vy, BRK_V12_SPEED_START);
    return { ...b, vx: v.vx, vy: v.vy };
  });
  return { ...base, bricks, maxHp, gold, gild, slide, balls, speed: BRK_V12_SPEED_START, clear9: 1 };
}

export const breakerClearGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = { ...breakerStdGame, init: initClear };

/** brkRev 12's core line (the help reads it): 0 to BRK_V11_CORE_MAX on the 81-brick wall. */
export const BRK_V12_BAND_CURVE = bandCurve([0, BRK_V9_COLS * BRK_V12_ROWS], [0, BRK_V11_CORE_MAX]);

/** The paddle's width (px) a state plays with: its level's, else Normal's BRK_PADDLE_W. */
export function brkPaddleWOf(state: { lv?: BreakerLv; lv16?: Breaker16Lv }): number {
  return state.lv16?.paddle ?? state.lv?.paddle ?? BRK_PADDLE_W;
}

/**
 * A level's first state (stage 3 of the Retro overhaul): the ball's start speed scaled; at Easy the wall's two middle
 * rows (4 and 5) left out and every brick but gold at most two hits; at Hard and Expert the top `toughRows` plain rows
 * one hit tougher (at most three). Gold bricks, their armour and the sliding rows keep their places.
 */
function applyBreakerLv(state: BrkState, lv: BreakerLv): BrkState {
  const C = BRK_V9_COLS;
  const speed = Math.trunc((BRK_V12_SPEED_START * lv.speedPct) / 100);
  const balls = state.balls.map((b) => {
    const v = setLength(b.vx, b.vy, speed);
    return { ...b, vx: v.vx, vy: v.vy };
  });
  const rows = Math.trunc(state.bricks.length / C);
  const drop = lv.rows < rows ? [4, 5].slice(0, rows - lv.rows) : [];
  const keep = (i: number) => !drop.includes(Math.trunc(i / C));
  const gold = state.gold.filter((_, i) => keep(i));
  const gild = (state.gild ?? []).filter((_, i) => keep(i));
  // Gold bricks (gild) and power bricks (gold: the power-up a brick holds) keep their hits.
  const isGold = (i: number) => (gold[i] ?? 0) > 0 || gild[i] === 1;
  const shape = (hp: number, i: number): number => {
    if (hp <= 0 || isGold(i)) return hp;
    if (lv.cap2) return Math.min(2, hp);
    return Math.trunc(i / C) < lv.toughRows ? Math.min(3, hp + 1) : hp;
  };
  const bricks = state.bricks.filter((_, i) => keep(i)).map(shape);
  const maxHp = state.maxHp.filter((_, i) => keep(i)).map(shape);
  const mapRow = (row: number) => row - drop.filter((d) => d < row).length - (drop.includes(row) ? 1 : 0);
  const next: BrkState = { ...state, balls, speed, bricks, maxHp, gold, gild };
  if (drop.length && state.slide) {
    const slide = state.slide.map((row) => Math.max(3, mapRow(row)));
    if (slide.length === 2 && slide[0] === slide[1]) slide[1] = Math.min(lv.rows - 1, slide[0]! + 1);
    next.slide = slide;
  }
  return next;
}

/* ================= D5's ladder (brkRev 13, 23 Nov 2026) ================= */

/**
 * brkRev 13 (D5's difficulty ladder, docs/arcade-standard/breaker.md "brkRev 13" and "Levels (D5, 23 Nov 2026)"; Joe's
 * approval of 23 Nov 2026), the same for every player:
 *
 *  - Normal: brkRev 12's game exactly (initClear's 9-row wall, ball, paddle, power-ups and sliding rows; `lad: 1` is
 *    added) on the refitted lines: the Bricks core full BRK_V13_CORE_SHORT bricks short of the whole wall (79 of 81), gold
 *    BRK_V13_GOLD_EACH a brick (2 of 3 fill the part) and the full speed part for a clear by BRK_V13_SPEED_FULL_S (80 s,
 *    ten seconds left; a sixth of the clock, 75 s, put the realistic elite at 200 on a third of Normal runs), falling evenly
 *    to 0 at the buzzer.
 *  - A level (BREAKER_LEVELS, retroLevels.ts): its own wall from brkRev 11's 12-row board, the middle rows (from row 3)
 *    left out to the level's rows (Easy 6, Hard 11, Expert 12, the whole dealt wall), the lost power bricks placed again
 *    lower, as brkRev 12 did; every brick but gold one hit (`oneHit`: with the dealt hits the realistic elite cleared the
 *    Hard and Expert walls too seldom for 200); its paddle; its ball; its sliding rows (count and start); its lives (Hard
 *    and Expert: the last ball lost ends the run, so a lost ball costs more than its 3 s relaunch); and its own lines.
 *
 * Every part is a share of the level's own wall. States add `lad: 1` (and a level's `lives`, `out`, `slideAt`), folded
 * into the checkpoint checksum last, so every earlier revision's checksum is unchanged.
 */
export const BRK_REV_LADDER = 13;
/** Normal's lines (D5's refit): the core full this many bricks short of the whole wall, gold a brick, full speed by. */
export const BRK_V13_CORE_SHORT = 2;
export const BRK_V13_GOLD_EACH = 15;
export const BRK_V13_SPEED_FULL_S = 80;
/** brkRev 13's own stream for the extra sliding rows (seeded, after brkRev 12's draws). */
const BRK_V13_STREAM = 0x42524b13;

/** brkRev 13's speed part for a wall cleared at `endedTick`: full by `fullS` seconds, then evenly to 0 at the buzzer. */
export function brkLadderSpeed(endedTick: number, fullS: number): number {
  // A full line at the buzzer (or later) pays every clear in full.
  const fullLeft = BRK_RUN_TICKS - Math.trunc(fullS * TICKS_PER_SECOND);
  if (fullLeft <= 0) return BRK_V11_SPEED_MAX;
  const left = BRK_RUN_TICKS - clampInt(endedTick, 0, BRK_RUN_TICKS);
  return stdSpeedInt(BRK_V11_SPEED_MAX, left, fullLeft, 0);
}

/** brkRev 13's gold points for a state (its level's gold a brick, Normal's BRK_V13_GOLD_EACH), at most BRK_V11_GOLD_MAX. */
export function brkLadderGoldPoints(state: Pick<BrkState, "lv" | "goldBroken" | "gild">): number {
  const broken = Math.min(brkGoldDealt(state), state.goldBroken ?? 0);
  return stdEach(broken, state.lv?.goldEach ?? BRK_V13_GOLD_EACH, BRK_V11_GOLD_MAX);
}

/** The bricks at which a brkRev 13 state's core is full (its wall less its level's, or Normal's, short). */
export function brkLadderCoreFull(state: Pick<BrkState, "lv" | "bricks">): number {
  return Math.max(1, state.bricks.length - (state.lv?.coreShort ?? BRK_V13_CORE_SHORT));
}

/** brkRev 13's four parts (breakerStdParts sends a `lad` state here). */
export function breakerLadderParts(state: BrkState): BrkStdParts {
  const all = state.bricks.length;
  const bricks = brkAllDestroyed(state);
  // brkRev 14 (Overcharge): a brick destroyed in the window counts twice on the same line (capped at its maximum).
  const ocBricks = state.oc ? Math.min(bricks, state.ocExtra ?? 0) : 0;
  const core = stdLine(BRK_V11_CORE_MAX, bricks + ocBricks, brkLadderCoreFull(state));
  const cleared = state.cleared;
  const clear = cleared ? BRK_V11_CLEAR_POINTS : 0;
  const speed = cleared ? brkLadderSpeed(state.endedTick, state.lv?.speedFullS ?? BRK_V13_SPEED_FULL_S) : 0;
  const goldDealt = brkGoldDealt(state);
  const goldBroken = Math.min(goldDealt, state.goldBroken ?? 0);
  const gold = brkLadderGoldPoints(state);
  return { bricks, ocBricks, all, core, cleared, clear, speed, goldBroken, goldDealt, gold, sum: core + clear + speed + gold };
}

/** The middle rows a 12-row board loses for a wall of `rows` (from row 3 down; 9 rows: brkRev 12's [3, 4, 5]). */
export function brkLadderDropRows(rows: number): number[] {
  const k = clampInt(BRK_V9_ROWS - Math.trunc(rows), 0, BRK_V9_ROWS - 3);
  return Array.from({ length: k }, (_, i) => 3 + i);
}

/**
 * A brkRev 13 level's first state: brkRev 11's board (initStd) with `brkLadderDropRows(lv.rows)` taken out of the
 * middle, the power bricks lost with them placed again lower (initClear's rule and stream, so 9 rows is brkRev 12's wall
 * brick for brick), the level's bricks, sliding rows, paddle (brkPaddleWOf reads `lv`), lives and ball, brkRev 12's ball
 * and multi-ball (`clear9`).
 */
function initLadderLevel(seed: number, lv: BreakerLv): BrkState {
  const base = initStd(seed);
  const C = BRK_V9_COLS;
  const dropRows = brkLadderDropRows(lv.rows);
  const keepRows: number[] = [];
  for (let row = 0; row < BRK_V9_ROWS; row++) if (!dropRows.includes(row)) keepRows.push(row);
  const pick = <T,>(list: readonly T[]): T[] => keepRows.flatMap((row) => list.slice(row * C, row * C + C));
  let bricks = pick(base.bricks);
  let maxHp = pick(base.maxHp);
  const gold = pick(base.gold);
  const gild = pick(base.gild ?? []);
  const lost: number[] = [];
  for (const row of dropRows) for (let c = 0; c < C; c++) {
    const g = base.gold[row * C + c] ?? 0;
    if (g > 0) lost.push(g);
  }
  let rng = (seed ^ 0x42524b12) | 0;
  const draw = (bound: number): number => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const lowFrom = 3 * C;
  for (const g of lost) {
    for (let guard = 0; guard < 400; guard++) {
      const index = lowFrom + draw(bricks.length - lowFrom);
      if (gold[index] === 0 && gild[index] !== 1 && bricks[index] === 1 && gild[index - C] !== 1) {
        gold[index] = g;
        break;
      }
    }
  }
  const rows = keepRows.length;
  // The sliding rows: brkRev 11's two moved with the wall (a dropped one becomes the first row after the gap), then, for
  // a level with more, further rows below the gold rows from brkRev 13's own stream; none at a level without.
  const mapRow = (row: number) => (row <= 2 ? row : dropRows.includes(row) ? 3 : row - dropRows.length);
  let slide = (base.slide ?? []).map(mapRow);
  if (slide.length === 2 && slide[0] === slide[1]) slide[1] = Math.min(rows - 1, slide[0]! + 1);
  const want = lv.slideRows ?? 2;
  slide = slide.slice(0, want);
  let extra = (seed ^ BRK_V13_STREAM) | 0;
  for (let guard = 0; guard < 400 && slide.length < want && slide.length < rows - 3; guard++) {
    const d = rngBelow(extra, rows - 3);
    extra = d.state;
    const row = 3 + d.value;
    if (!slide.includes(row)) slide.push(row);
  }
  // A level's bricks (gold and power bricks keep their hits): Easy one hit each, otherwise brkRev 12's shaping.
  const isSpecial = (i: number) => (gold[i] ?? 0) > 0 || gild[i] === 1;
  const shape = (hp: number, i: number): number => {
    if (hp <= 0 || isSpecial(i)) return hp;
    if (lv.oneHit) return 1;
    if (lv.cap2) return Math.min(2, hp);
    return Math.trunc(i / C) < lv.toughRows ? Math.min(3, hp + 1) : hp;
  };
  bricks = bricks.map(shape);
  maxHp = maxHp.map(shape);
  const speed = Math.trunc((BRK_V12_SPEED_START * lv.speedPct) / 100);
  const balls = base.balls.map((b) => {
    const v = setLength(b.vx, b.vy, speed);
    return { ...b, vx: v.vx, vy: v.vy };
  });
  const state: BrkState = { ...base, bricks, maxHp, gold, gild, slide, balls, speed, clear9: 1, lv, lad: 1 };
  if (lv.slideFromS !== undefined) state.slideAt = slide.map(() => lv.slideFromS! * TICKS_PER_SECOND);
  if (lv.lives !== undefined && lv.lives > 0) state.lives = lv.lives;
  return state;
}

/** brkRev 13 at Normal: brkRev 12's game exactly (initClear), on the refitted lines. */
export const breakerLadderGame: ArcadeGame<BrkState, ArcadeInputEvent | null> = {
  ...breakerClearGame,
  init: (seed) => ({ ...initClear(seed), lad: 1 }),
};
const breakerLadderByLevel = new Map<string, ArcadeGame<BrkState, ArcadeInputEvent | null>>();
/** brkRev 13 at a level (BREAKER_LEVELS), one cached game object a level; Normal (or no level) is breakerLadderGame. */
export function breakerLadderGameFor(level?: Level | null): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  const lv = retroLevelSettings("breaker", level);
  if (!lv) return breakerLadderGame;
  let game = breakerLadderByLevel.get(level!);
  if (!game) {
    game = { ...breakerLadderGame, init: (seed) => initLadderLevel(seed, lv) };
    breakerLadderByLevel.set(level!, game);
  }
  return game;
}

/** brkRev 13's core line at Normal (the help reads it): 0 to BRK_V11_CORE_MAX at 79 of the 81 bricks. */
export const BRK_V13_BAND_CURVE = bandCurve([0, BRK_V9_COLS * BRK_V12_ROWS - BRK_V13_CORE_SHORT], [0, BRK_V11_CORE_MAX]);

/* ================= Overcharge (brkRev 14, 29 Nov 2026) ================= */

/**
 * brkRev 14 (Overcharge, Joe's decisions of 29 Nov 2026; docs/arcade-standard/breaker.md "brkRev 14"): brkRev 13's game
 * exactly at every level (the same deals, walls, ball, paddle, power-ups and lines), plus one 8-second window a run, its
 * start drawn from the room seed's own Overcharge stream (overcharge.ts `ocWindow`), the same for every player and never
 * from how the run is going. Every brick destroyed inside it counts twice towards the Bricks part (`ocExtra`, still
 * capped at the part's 140 and the 200 total); clear, speed and gold are unchanged. States add `oc` and `ocExtra`, folded
 * into the checkpoint checksum last, so brkRev 13's checksums are unchanged. Joe tunes the numbers later.
 */
export const BRK_REV_OVERCHARGE = 14;

/** A game with Overcharge on top: its own init and score, the step counting each brick destroyed inside the window. */
function withBreakerOvercharge(game: ArcadeGame<BrkState, ArcadeInputEvent | null>): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  return {
    ...game,
    init: (seed) => ({ ...game.init(seed), oc: ocWindow(seed, BRK_RUN_TICKS), ocExtra: 0 }),
    step: (state, input) => {
      const before = brkAllDestroyed(state);
      const next = game.step(state, input);
      const extra = ocBonus(next.oc, next.tick, brkAllDestroyed(next) - before);
      return extra > 0 ? { ...next, ocExtra: (next.ocExtra ?? 0) + extra } : next;
    },
  };
}

const breakerOverchargeByLevel = new Map<string, ArcadeGame<BrkState, ArcadeInputEvent | null>>();
/** brkRev 14 at a level (Normal when none): brkRev 13's game for that level with Overcharge, one cached object a level. */
export function breakerOverchargeGameFor(level?: Level | null): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  const key = level ?? "normal";
  let game = breakerOverchargeByLevel.get(key);
  if (!game) {
    game = withBreakerOvercharge(breakerLadderGameFor(level));
    breakerOverchargeByLevel.set(key, game);
  }
  return game;
}

export const BRK_REV_SMOOTH = 15;
const BRK_DROP = 14;
// Sine in millionths at 5 degree steps. Linear interpolation keeps the contact's
// subpixel precision. setLength applies the current speed after the reflection.
const SIN5 = [0, 87156, 173648, 258819, 342020, 422618, 500000, 573576, 642788, 707107, 766044, 819152, 866025, 906308, 939693, 965926, 984808, 996195, 1000000];
export function brkAim(dxFp: number, width: number): [number, number] {
  const half = width * 128;
  const angle = Math.min(Math.abs(dxFp), half) * 12;
  function sin(a: number) {
    const i = Math.trunc(a / half);
    const lo = SIN5[i]!;
    return lo + Math.trunc(((SIN5[i+1] ?? lo) - lo) * (a % half) / half);
  }
  return [Math.sign(dxFp) * sin(angle), -sin(18 * half - angle)];
}

/* ================= Charged returns and stored powers (brkRev 16, 22 Dec 2026) ================= */

/**
 * brkRev 16 (the gameplay record, docs/gameplay/games/breaker.md; docs/arcade-standard/breaker.md "brkRev 16"), at every
 * level:
 *
 *  - The wall: nine columns; standard, reinforced, heavy and gold bricks take 1, 2, 3 and 4 hits; no brick lasts for ever.
 *    Its sliding rows slide from the start on brkRowOffset's fixed wave.
 *  - The charge: a paddle settled for BRK16_SETTLE_TICKS when a ball comes down on it sends that ball back charged: it
 *    passes through up to BRK16_PIERCE standard bricks, or does BRK16_HARD_HIT to the first tougher one and is spent. Each
 *    ball carries its own.
 *  - The powers: two Double Balls, a Triple Ball and a Laser fall from their bricks, and a caught one is stored. A tap
 *    launches a waiting ball first, else spends the oldest power that can act: at BRK16_MAX_BALLS balls the multiballs keep
 *    their place and are passed over. Nothing able to act spends nothing.
 *  - The last ball lost costs a life and every stored power; the clock runs on, and the next ball launches on a tap or by
 *    itself after BRK16_AUTO_TICKS. A clear, the last life or the buzzer ends the run.
 *  - The ball leaves the paddle within 60 degrees of straight up (brkAim) and a bounce only mirrors it, so it never flies
 *    flatter than that. It bounces off the side of a brick as well as its top and bottom, at its own edge.
 *
 * No Fireball, no shots, no Overcharge. Scored on what the wall lost: bricks 180 on the hits taken out of it, 10 for the
 * clear, 10 for its speed.
 */
export const BRK_REV_CHARGE = 16;
/* Trial values. */
/** The paddle still this long before contact charges the return (0.35 s). */
export const BRK16_SETTLE_TICKS = 21;
/** A resting finger's drift, px, that does not count as moving the paddle. */
export const BRK16_SETTLE_PX = 2;
export const BRK16_PIERCE = 3;
export const BRK16_HARD_HIT = 2;
export const BRK16_MAX_BALLS = 3;
export const BRK16_LASER_BRICKS = 4;
export const BRK16_AUTO_TICKS = 3 * TICKS_PER_SECOND;
/** Normal's ball: its start and top speed, 1/256 px a tick. */
export const BRK16_SPEED_START = 1296;
export const BRK16_SPEED_CAP = 2100;
/** A clear by this second takes the whole speed part. */
export const BRK16_SPEED_FULL_S = 75;
/** The powers a wall holds (Double, Double, Triple, Laser), by the numbers the capsules' art uses. */
export const BRK16_DOUBLE = BRK_POWER_MULTI;
export const BRK16_TRIPLE = BRK_POWER_SPAM;
export const BRK16_LASER = BRK_POWER_LASER;
export const BRK16_POWERS: readonly number[] = [BRK16_DOUBLE, BRK16_DOUBLE, BRK16_TRIPLE, BRK16_LASER];
export const BRK16_POWER_NAMES = ["Double Ball", "Triple Ball", "Laser"] as const;
/** The button's values: 0 a tap (launch, else the oldest power that can act), 1 to 3 the keys' own Double, Triple, Laser. */
export const BRK16_INPUT_RANGES: readonly InputRange[] = [
  inputRange(ARCADE_INPUT_DRAG, [0, BRK_V9_W]),
  inputRange(ARCADE_INPUT_BUTTON, [0, 3]),
];

export const BRK16_SPEC: StdSpec = {
  field: "brkRev",
  rev: BRK_REV_CHARGE,
  parts: [
    { key: "core", label: "Bricks", max: 180, how: "the share of the wall\u2019s hits you take out" },
    { key: "clear", label: "Wall cleared", max: 10, how: "every brick gone" },
    { key: "speed", label: "Speed", max: 10, how: `a clear by ${BRK16_SPEED_FULL_S} s pays it all, falling to 0 at the buzzer` },
  ],
};

/** The core's straight line, on the points it pays (the help's listed curve). */
export const BRK_V16_BAND_CURVE = bandCurve([0, 180], [0, 180]);

/** The ticks the paddle must stand to charge a return: brkRev 17's are its level's own. */
export function brkSettleOf(state: { lv16?: Breaker16Lv }): number {
  return state.lv16?.settle ?? BRK16_SETTLE_TICKS;
}
/** The hits taken out of the wall, and the hits it was dealt. */
export function brk16Removed(state: { bricks: number[]; maxHp: number[] }): { got: number; of: number } {
  let got = 0;
  let of = 0;
  for (let i = 0; i < state.maxHp.length; i++) {
    of += state.maxHp[i]!;
    got += state.maxHp[i]! - Math.max(0, state.bricks[i] ?? 0);
  }
  return { got, of };
}
/** The bricks broken, and the bricks dealt (a lane's open cells are neither). */
export function brk16Bricks(state: { bricks: number[]; maxHp: number[] }): { broken: number; dealt: number } {
  let broken = 0;
  let dealt = 0;
  for (let i = 0; i < state.maxHp.length; i++) {
    if (state.maxHp[i]! <= 0) continue;
    dealt += 1;
    if ((state.bricks[i] ?? 0) <= 0) broken += 1;
  }
  return { broken, dealt };
}
export function brk16Parts(state: BrkState): StdPart[] {
  const { got, of } = brk16Removed(state);
  const { broken, dealt } = brk16Bricks(state);
  const left = BRK_RUN_TICKS - clampInt(state.endedTick, 0, BRK_RUN_TICKS);
  const speed = state.cleared ? stdSpeedInt(stdSpecPart(BRK16_SPEC, "speed").max, left, BRK_RUN_TICKS - BRK16_SPEED_FULL_S * TICKS_PER_SECOND, 0) : 0;
  return [
    stdPart(BRK16_SPEC, "core", stdLine(stdSpecPart(BRK16_SPEC, "core").max, got, of), `${broken} of ${dealt} bricks, ${got} of ${of} hits`),
    stdPart(BRK16_SPEC, "clear", state.cleared ? stdSpecPart(BRK16_SPEC, "clear").max : 0, state.cleared ? "every brick" : "not cleared"),
    stdPart(BRK16_SPEC, "speed", speed, state.cleared ? `cleared at ${Math.trunc(state.endedTick / TICKS_PER_SECOND)} s` : "not cleared"),
  ];
}

export function brk16SpeedFp(hits: number, tick: number, pct: number): number {
  const at = (v: number) => Math.trunc((v * pct) / 100);
  return Math.min(at(BRK16_SPEED_CAP), at(BRK16_SPEED_START) + BRK_SPEED_STEP * hits + BRK_SPEED_TIME_STEP * Math.trunc(tick / BRK_SPEED_TIME_TICKS));
}

/** The first stored power that can act now (its place in the queue), -1 for none. `only`: that kind alone (a key). */
export function brk16Next(state: { queue?: number[]; balls: BrkBall[]; pause: number }, only = -1): number {
  if (state.pause > 0) return -1;
  return (state.queue ?? []).findIndex((kind) => (only < 0 || kind === only) && (kind === BRK16_LASER || state.balls.length < BRK16_MAX_BALLS));
}

function initCharge(seed: number, lv: Breaker16Lv): BrkState {
  const C = BRK_V9_COLS;
  const count = C * lv.rows;
  const half = Math.ceil(lv.rows / 2);
  let rng = (seed ^ 0x42524b16) | 0;
  const draw = (bound: number): number => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const bricks = new Array<number>(count).fill(1);
  const gold = new Array<number>(count).fill(0);
  const gild = new Array<number>(count).fill(0);
  // The open lanes: a column's lower half left out, never two side by side.
  const lanes: number[] = [];
  while (lanes.length < lv.lanes) {
    const col = 1 + draw(C - 2);
    if (lanes.some((l) => Math.abs(l - col) < 2)) continue;
    lanes.push(col);
    for (let row = half; row < lv.rows; row++) bricks[row * C + col] = 0;
  }
  /** Places `n` on standard bricks without a power, in rows [from, to). */
  const place = (n: number, from: number, to: number, put: (index: number) => void): void => {
    for (let left = n; left > 0; ) {
      const index = from * C + draw((to - from) * C);
      if (bricks[index] !== 1 || gold[index] !== 0) continue;
      put(index);
      left -= 1;
    }
  };
  place(lv.gold, 0, 3, (i) => {
    bricks[i] = BRK_V10_GOLD_HITS;
    gild[i] = 1;
  });
  // The multiballs low, where they come out early; the Laser in the upper half.
  for (const kind of BRK16_POWERS) place(1, kind === BRK16_LASER ? 1 : half, kind === BRK16_LASER ? half : lv.rows, (i) => (gold[i] = kind + 1));
  place(lv.heavy, lv.low ? half : 0, lv.low ? lv.rows : half, (i) => (bricks[i] = 3));
  place(lv.reinforced, 0, lv.rows, (i) => (bricks[i] = 2));
  // The sliding rows: apart from each other, below the top two.
  const slide: number[] = [];
  while (slide.length < lv.slideRows) {
    const row = 2 + draw(lv.rows - 2);
    if (!slide.some((r) => Math.abs(r - row) < 2)) slide.push(row);
  }
  const paddleX = Math.round(BRK_V9_W / 2);
  const state: BrkState = bandInit({
    rev: BRK_REV,
    slide,
    slideAt: slide.map(() => 0),
    fire: 0,
    fireballs: 0,
    tune: BRK_TUNE_F,
    worldH: BRK_V9_H,
    worldW: BRK_V9_W,
    cols: C,
    deep: 1,
    phone: 1,
    std: 1,
    gild,
    goldBroken: 0,
    clinks: 0,
    chain: 0,
    bestChain: 0,
    comboPts: 0,
    comboUps: 0,
    lives: lv.lives,
    smooth: 1,
    arc: 1,
    lv16: lv,
    queue: [],
    settle: 0,
    settleX: paddleX,
    charged: 0,
    tick: 0,
    rng,
    bricks,
    maxHp: bricks.slice(),
    gold,
    hits: 0,
    losses: 0,
    powerUps: 0,
    balls: [],
    capsules: [],
    held: 0,
    charges: 0,
    beam: 0,
    aimX: paddleX,
    paddleX,
    speed: brk16SpeedFp(0, 0, lv.speedPct),
    pause: BRK16_AUTO_TICKS,
    cleared: false,
    endedTick: 0,
  });
  state.balls = [brk16Resting(state)];
  return state;
}

/** The ball waiting on the paddle. */
function brk16Resting(state: BrkState): BrkBall {
  return { x: state.paddleX * 256, y: brkPaddleY(state) * 256 - BRK_BALL_R_FP, vx: 0, vy: 0, spam: 0, d: 1, c: 0 };
}

/** The balls a multiball adds to `balls`, up to `want` in all: the first ball's mirror, then a steeper line from it. */
function brk16Split(balls: readonly BrkBall[], want: number, speed: number): BrkBall[] {
  const out = balls.slice();
  const lead = balls[0];
  // A ball near straight up or down splits to a fixed lean, or its mirror would fly on top of it.
  const lean = lead && Math.abs(lead.vx) * 4 < Math.abs(lead.vy) ? Math.trunc(Math.abs(lead.vy) / 3) : 0;
  for (let k = 0; lead && out.length < want; k++) {
    const vx = lean ? (k === 0 ? lean : -lean) : k === 0 ? -lead.vx : Math.trunc(lead.vx / 3);
    const v = setLength(vx, k === 0 || lean ? lead.vy : -Math.abs(lead.vy), speed);
    out.push({ x: lead.x, y: lead.y, vx: v.vx, vy: v.vy, spam: 0, d: 0, c: 0 });
  }
  return out;
}

function stepCharge(state: BrkState, input: ArcadeInputEvent | null): BrkState {
  if (isOverDeep(state)) return state;
  const lv = state.lv16!;
  const tick = state.tick + 1;
  const W = BRK_V9_W;
  const half = lv.paddle / 2;
  let aimX = state.aimX;
  let press = -1;
  if (input) {
    if (input.k === ARCADE_INPUT_DRAG) aimX = clampInt(input.a, 0, W);
    else if (input.k === ARCADE_INPUT_BUTTON) press = clampInt(input.a, 0, 3);
  }
  // brkRev 17: with a ball held on it the paddle stands, and the drag turns the aim instead.
  const fin = (state.fin ?? 0) > 0;
  let hold = state.hold ?? 0;
  const paddleX = hold > 0 ? state.paddleX : clampInt(aimX, BRK_WALL + half, W - BRK_WALL - half);
  const next: BrkState = { ...state, tick, aimX, paddleX, beam: Math.max(0, state.beam - 1) };
  let rode = state.rode ?? 0;
  let fired = false;
  let broke = false;
  let found = false;
  const still = brkSettleOf(state);
  const pierce = fin ? BRK17_PIERCE : BRK16_PIERCE;
  const hard = fin ? BRK17_HARD_HIT : BRK16_HARD_HIT;
  // The settle: moving the paddle more than a resting finger's drift starts it again.
  if (Math.abs(paddleX - state.settleX!) > BRK16_SETTLE_PX) {
    next.settle = 0;
    next.settleX = paddleX;
  } else next.settle = Math.min(still, state.settle! + 1);

  const bricks = state.bricks.slice();
  const capsules: BrkCapsule[] = [];
  let queue = state.queue!;
  let balls: BrkBall[] = state.balls;
  let { hits, speed } = next;
  let goldBroken = state.goldBroken ?? 0;
  let clinks = state.clinks ?? 0;
  let chain = state.chain ?? 0;
  speed = brk16SpeedFp(hits, tick, lv.speedPct);
  const paddleYFp = brkPaddleY(state) * 256;
  const worldHFp = brkWorldH(state) * 256;

  /** `n` hits on a brick, by a charged ball or not. */
  const strike = (index: number, n: number, charge = false): void => {
    const was = bricks[index]!;
    const left = Math.max(0, was - n);
    bricks[index] = left;
    hits += was - left;
    if (charge) rode += was - left;
    speed = brk16SpeedFp(hits, tick, lv.speedPct);
    if (left > 0) {
      if (brkIsGold(state, index)) clinks += 1;
      return;
    }
    broke = true;
    chain += 1;
    if (brkIsGold(state, index)) goldBroken += 1;
    const kind = state.gold[index]! - 1;
    if (kind >= 0) {
      const at = brkDeepBrickXY(state, index, tick);
      capsules.push({ x: (at.x + BRK_BRICK_W / 2) * 256, y: (at.y + BRK_BRICK_H / 2) * 256, kind });
    }
  };
  const live = (xFp: number, yFp: number): number => {
    const i = brkBrickAtDeep(state, px(xFp), px(yFp), tick);
    return i >= 0 && bricks[i]! > 0 ? i : -1;
  };

  /* The tap and the keys. */
  if (state.pause > 0) {
    // A tap launches the waiting ball, straight up; so does the last tick of the wait.
    next.pause = press === 0 ? 0 : state.pause - 1;
    const rest = brk16Resting(next);
    balls = [next.pause === 0 ? { ...rest, vy: -speed } : rest];
  } else if (hold > 0) {
    // A tap (the finger let go) fires the held ball along the aim, charged; so does the last tick of the hold.
    hold = press === 0 ? 0 : hold - 1;
    if (hold === 0) {
      const dir = brk17Aim(aimX, paddleX);
      const v = setLength(dir[0], dir[1], speed);
      balls = balls.map((ball) => (brk17Held(ball) ? { ...ball, vx: v.vx, vy: v.vy, d: 1, c: pierce, l: 1 } : ball));
      next.charged = next.charged! + 1;
      next.shots = state.shots! + 1;
      // The paddle stays where it stands until the next drag.
      next.aimX = paddleX;
      fired = true;
    }
  } else if (press >= 0) {
    const at = brk16Next(state, press === 0 ? -1 : press - 1);
    if (at >= 0) {
      const kind = queue[at]!;
      queue = queue.filter((_, i) => i !== at);
      if (kind === BRK16_LASER) {
        let struck = 0;
        let top = BRK_HUD_H + BRK_WALL;
        for (let row = lv.rows - 1; row >= 0 && struck < BRK16_LASER_BRICKS; row--) {
          const y = BRK_WALL_Y + row * BRK_ROW_PITCH;
          const index = live(paddleX * 256, (y + BRK_BRICK_H / 2) * 256);
          if (index < 0) continue;
          strike(index, 1);
          struck += 1;
          if (struck === BRK16_LASER_BRICKS) top = y;
        }
        next.beamX = paddleX;
        next.beamTop = top;
        next.beam = 12;
      } else balls = brk16Split(balls, kind === BRK16_DOUBLE ? balls.length + 1 : BRK16_MAX_BALLS, speed);
    }
  }

  /* The balls. */
  if (next.pause === 0) {
    const top = (BRK_HUD_H + BRK_WALL) * 256;
    const leftWall = BRK_WALL * 256;
    const rightWall = (W - BRK_WALL) * 256;
    const survivors: BrkBall[] = [];
    for (const ball of balls) {
      if (fin && brk17Held(ball)) {
        survivors.push(ball);
        continue;
      }
      let { x, y, vx, vy } = ball;
      let d = ball.d ?? 0;
      let c = ball.c ?? 0;
      let l = ball.l ?? 0;
      let gone = false;
      /** The ball meets brick `i`: true when it bounces. */
      const meet = (i: number): boolean => {
        d = 0;
        if (l > 0) found = true;
        if (c > 0 && state.maxHp[i] === 1) {
          strike(i, 1, true);
          c -= 1;
          return false;
        }
        strike(i, c > 0 ? hard : 1, c > 0);
        c = 0;
        return true;
      };
      for (let sub = 0; sub < 4 && !gone; sub++) {
        const sx = sub === 3 ? vx - 3 * Math.trunc(vx / 4) : Math.trunc(vx / 4);
        const sy = sub === 3 ? vy - 3 * Math.trunc(vy / 4) : Math.trunc(vy / 4);
        x += sx;
        if (x - BRK_BALL_R_FP < leftWall) {
          x = leftWall + BRK_BALL_R_FP;
          vx = Math.abs(vx);
        } else if (x + BRK_BALL_R_FP > rightWall) {
          x = rightWall - BRK_BALL_R_FP;
          vx = -Math.abs(vx);
        } else if (sx !== 0) {
          const side = live(x + Math.sign(sx) * BRK_BALL_R_FP, y);
          if (side >= 0 && meet(side)) {
            x -= sx;
            ({ vx, vy } = setLength(-vx, vy, speed));
          }
        }
        y += sy;
        if (y - BRK_BALL_R_FP < top) {
          y = top + BRK_BALL_R_FP;
          vy = Math.abs(vy);
        } else {
          const face = live(x, y + Math.sign(sy) * BRK_BALL_R_FP);
          if (face >= 0 && meet(face)) {
            y -= sy;
            ({ vx, vy } = setLength(vx, -vy, speed));
          }
        }
        if (vy > 0 && y + BRK_BALL_R_FP >= paddleYFp && y < paddleYFp + 4 * 256 && Math.abs(x - paddleX * 256) <= half * 256 + BRK_BALL_R_FP) {
          const dir = brkAim(x - paddleX * 256, lv.paddle);
          ({ vx, vy } = setLength(dir[0], dir[1], speed));
          y = paddleYFp - BRK_BALL_R_FP;
          d = 1;
          l = 0;
          chain = 0;
          c = next.settle! >= still ? pierce : 0;
          // brkRev 17: the last few bricks have stood long enough, so this still catch keeps the ball for a launch.
          if (c > 0 && fin && hold === 0 && !fired && state.dry! >= brkWaitOf(state)) {
            hold = BRK17_HOLD_TICKS;
            x = clampInt(x, (paddleX - half) * 256 + BRK_BALL_R_FP, (paddleX + half) * 256 - BRK_BALL_R_FP);
            vx = 0;
            vy = 0;
            c = 0;
            break;
          }
          if (c > 0) next.charged = next.charged! + 1;
        }
        if (y - BRK_BALL_R_FP > worldHFp) gone = true;
      }
      if (!gone) survivors.push(fin ? { x, y, vx, vy, spam: 0, d, c, l } : { x, y, vx, vy, spam: 0, d, c });
    }
    balls = survivors;
  }

  next.cleared = bricks.every((left) => left <= 0);
  /* The powers falling; a caught one is stored. */
  for (const capsule of state.capsules) {
    const y = capsule.y + BRK_CAPSULE_FALL;
    if (y + (BRK_CAPSULE_H / 2) * 256 >= paddleYFp && y <= paddleYFp + BRK_PADDLE_H * 256 && Math.abs(px(capsule.x) - paddleX) <= half + BRK_CAPSULE_W / 2) {
      next.powerUps += 1;
      queue = [...queue, capsule.kind];
    } else if (y <= worldHFp) capsules.push({ x: capsule.x, y, kind: capsule.kind });
  }
  /* The last ball lost: a life and every stored power. */
  if (balls.length === 0 && !next.cleared) {
    next.losses += 1;
    next.lives = Math.max(0, state.lives! - 1);
    queue = [];
    chain = 0;
    if (next.lives === 0) next.out = 1;
    else next.pause = BRK16_AUTO_TICKS;
    balls = [brk16Resting(next)];
  }
  next.bricks = bricks;
  next.balls = balls;
  next.capsules = capsules;
  next.queue = queue;
  next.hits = hits;
  next.speed = speed;
  next.goldBroken = goldBroken;
  next.clinks = clinks;
  next.chain = chain;
  next.bestChain = Math.max(state.bestChain ?? 0, chain);
  if (fin) {
    const wait = brkWaitOf(state);
    let left = 0;
    for (const hp of bricks) if (hp > 0) left += 1;
    next.rode = rode;
    next.hold = hold;
    // The wait: from the last brick broken, or the last launch. A launch that hits a brick earns the next one at once.
    next.dry = left > brkLastOf(state) ? 0 : found ? wait : broke || fired ? 0 : Math.min(wait, state.dry! + 1);
  }
  if (next.cleared || tick >= BRK_RUN_TICKS || next.out) next.endedTick = tick;
  return next;
}

const breakerChargeByLevel = new Map<string, ArcadeGame<BrkState, ArcadeInputEvent | null>>();
/** brkRev 16 at a level (Normal when none), one cached object a level. */
export function breakerChargeGameFor(level?: Level | null): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  const key = level ?? "normal";
  let game = breakerChargeByLevel.get(key);
  if (!game) {
    const lv = BREAKER16_LEVELS[key];
    game = {
      ...breakerGame,
      init: (seed) => initCharge(seed, lv),
      step: bandStep(stepCharge),
      isOver: isOverDeep,
      score: (state) => stdScore(brk16Parts(state), Boolean(state.acted)),
      inputRanges: BRK16_INPUT_RANGES,
    };
    breakerChargeByLevel.set(key, game);
  }
  return game;
}

/* ================= The last launch (brkRev 17, 26 Dec 2026) ================= */

/**
 * brkRev 17 (docs/arcade-standard/breaker.md "brkRev 17"): brkRev 16's walls, ball, charge, powers and lives at every
 * level, with two changes.
 *
 *  - The charge asks for more and pays more. The stand is longer (the level's `settle`), a charged ball passes through
 *    BRK17_PIERCE standard bricks or smashes the first tougher one, and the hits it takes are a part of their own, so a
 *    player who only returns the ball stops at 140.
 *  - The last launch. With BRK17_LAST or fewer bricks standing and BRK17_WAIT_TICKS gone since one last broke, the next
 *    ball caught by a settled paddle stays on it. The drag turns the aim, letting go fires the ball charged along it, and
 *    it fires itself after BRK17_HOLD_TICKS. A launch that hits a brick earns the next still catch another; a miss starts the
 *    wait again.
 */
export const BRK_REV_LAUNCH = 17;
/* Trial values. */
/** What a charge is worth: the standard bricks it passes through, and the hits it takes off the first tougher one. */
export const BRK17_PIERCE = 5;
export const BRK17_HARD_HIT = BRK_V10_GOLD_HITS;
export const BRK17_LAST = 3;
export const BRK17_WAIT_TICKS = 5 * TICKS_PER_SECOND;
export const BRK17_HOLD_TICKS = 150;
/** The drag, px either side of the paddle's middle, that turns the aim all the way to 60 degrees. */
export const BRK17_AIM_PX = 120;

export const BRK17_SPEC: StdSpec = {
  field: "brkRev",
  rev: BRK_REV_LAUNCH,
  parts: [
    { key: "core", label: "Bricks", max: 100, how: "the share of the wall\u2019s hits you take out" },
    { key: "charge", label: "Charged hits", max: 60, how: "hits made by a charged ball, all of it for about half the wall" },
    { key: "clear", label: "Wall cleared", max: 20, how: "every brick gone" },
    { key: "speed", label: "Speed", max: 20, how: `a clear by ${BRK16_SPEED_FULL_S} s pays it all, falling to 0 at the buzzer` },
  ],
};

/** The bricks left that start the wait for a launch, and that wait, in ticks (brkRev 18 reads both from its level). */
export const brkLastOf = (state: Pick<BrkState, "lv16">): number => state.lv16?.last ?? BRK17_LAST;
export const brkWaitOf = (state: Pick<BrkState, "lv16">): number => state.lv16?.wait ?? BRK17_WAIT_TICKS;
/** The ball standing on the paddle in a hold: the only one of a ball in play that does not move. */
export function brk17Held(ball: BrkBall): boolean {
  return ball.vx === 0 && ball.vy === 0;
}
/** The way a held ball fires with the drag at `aimX`: brkAim's fan, over BRK17_AIM_PX either side of the paddle's middle. */
export function brk17Aim(aimX: number, paddleX: number): [number, number] {
  return brkAim((aimX - paddleX) * 256, BRK17_AIM_PX * 2);
}
/** True once the next ball caught still will be held for a launch. */
export function brk17Ready(state: BrkState): boolean {
  return Boolean(state.fin) && !(state.hold! > 0) && state.dry! >= brkWaitOf(state);
}
/**
 * Display only: where a held ball would go if it were fired this tick, in px, a point a tick: the sim itself played on, up to
 * the ball's second bounce off a wall or a brick (or `most` ticks). Empty with no ball held.
 */
export function brk17Flight(state: BrkState, most = 160): { x: number; y: number }[] {
  const held = state.hold! > 0 ? state.balls.find(brk17Held) : undefined;
  if (!held) return [];
  const out = [{ x: held.x / 256, y: held.y / 256 }];
  let s = stepCharge({ ...state, balls: [held], capsules: [], queue: [] }, { t: state.tick + 1, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 });
  let was: BrkBall | undefined;
  for (let i = 0, turns = 0; i < most && !isOverDeep(s); i++) {
    const ball = s.balls.find((b) => b.l === 1);
    if (!ball) break;
    out.push({ x: ball.x / 256, y: ball.y / 256 });
    if (was && (Math.sign(ball.vx) !== Math.sign(was.vx) || Math.sign(ball.vy) !== Math.sign(was.vy)) && ++turns === 2) break;
    was = ball;
    s = stepCharge(s, null);
  }
  return out;
}
/** The charged hits that fill their part on this wall. */
export function brk17RodeFull(state: { maxHp: number[]; lv16?: Breaker16Lv }): number {
  let of = 0;
  for (const hp of state.maxHp) of += hp;
  return Math.max(1, Math.trunc((of * (state.lv16?.ridePct ?? 50)) / 100));
}
export function brk17Parts(state: BrkState): StdPart[] {
  const { got, of } = brk16Removed(state);
  const { broken, dealt } = brk16Bricks(state);
  const full = brk17RodeFull(state);
  const rode = state.rode ?? 0;
  const max = (key: string) => stdSpecPart(BRK17_SPEC, key).max;
  const left = BRK_RUN_TICKS - clampInt(state.endedTick, 0, BRK_RUN_TICKS);
  const speed = state.cleared ? stdSpeedInt(max("speed"), left, BRK_RUN_TICKS - BRK16_SPEED_FULL_S * TICKS_PER_SECOND, 0) : 0;
  return [
    stdPart(BRK17_SPEC, "core", stdLine(max("core"), got, of), `${broken} of ${dealt} bricks, ${got} of ${of} hits`),
    stdPart(BRK17_SPEC, "charge", stdLine(max("charge"), rode, full), `${Math.min(rode, full)} of ${full} charged hits`),
    stdPart(BRK17_SPEC, "clear", state.cleared ? max("clear") : 0, state.cleared ? "every brick" : "not cleared"),
    stdPart(BRK17_SPEC, "speed", speed, state.cleared ? `cleared at ${Math.trunc(state.endedTick / TICKS_PER_SECOND)} s` : "not cleared"),
  ];
}

/** The parts of a brkRev 16 or 17 run, by its own stamp. */
export function brkArcParts(state: BrkState): StdPart[] {
  return state.fin === 2 ? brk18Parts(state) : state.fin ? brk17Parts(state) : brk16Parts(state);
}

/** The core's straight line, on the points it pays (the help's listed curve). */
export const BRK_V17_BAND_CURVE = bandCurve([0, 100], [0, 100]);

const breakerLaunchByLevel = new Map<string, ArcadeGame<BrkState, ArcadeInputEvent | null>>();
/** brkRev 17 at a level (Normal when none), one cached object a level. */
export function breakerLaunchGameFor(level?: Level | null): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  const key = level ?? "normal";
  let game = breakerLaunchByLevel.get(key);
  if (!game) {
    const lv = BREAKER17_LEVELS[key];
    game = {
      ...breakerChargeGameFor(level),
      init: (seed) => ({ ...initCharge(seed, lv), fin: 1, rode: 0, dry: 0, hold: 0, shots: 0 }),
      score: (state) => stdScore(brk17Parts(state), Boolean(state.acted)),
    };
    breakerLaunchByLevel.set(key, game);
  }
  return game;
}

/* ================= The levels step up (brkRev 18, 2 Jan 2027) ================= */

/**
 * brkRev 18 (docs/arcade-standard/breaker.md "brkRev 18"): brkRev 17's rules on levels of their own. Each level says how few
 * bricks bring the launch and how short the wait for it is (`last`, `wait`), so the end of a wall is played and not waited
 * for, and the charged hits ask for a bigger share of the wall.
 */
export const BRK_REV_DRILL = 18;
/** The latest clear that pays all of the speed, in seconds. */
export const BRK18_SPEED_FULL_S = 80;
export const BRK18_SPEC: StdSpec = {
  field: "brkRev",
  rev: BRK_REV_DRILL,
  parts: [
    { key: "core", label: "Bricks", max: 85, how: "the share of the wall\u2019s hits you take out" },
    { key: "charge", label: "Charged hits", max: 55, how: "hits made by a charged ball, all of it for the level\u2019s share of the wall" },
    { key: "clear", label: "Wall cleared", max: 35, how: "every brick gone" },
    { key: "speed", label: "Speed", max: 25, how: `a clear by ${BRK18_SPEED_FULL_S} s pays it all, falling to 0 at the buzzer` },
  ],
};
export function brk18Parts(state: BrkState): StdPart[] {
  const { got, of } = brk16Removed(state);
  const { broken, dealt } = brk16Bricks(state);
  const full = brk17RodeFull(state);
  const rode = state.rode ?? 0;
  const max = (key: string) => stdSpecPart(BRK18_SPEC, key).max;
  const left = BRK_RUN_TICKS - clampInt(state.endedTick, 0, BRK_RUN_TICKS);
  const speed = state.cleared ? stdSpeedInt(max("speed"), left, BRK_RUN_TICKS - BRK18_SPEED_FULL_S * TICKS_PER_SECOND, 0) : 0;
  return [
    stdPart(BRK18_SPEC, "core", stdLine(max("core"), got, of), `${broken} of ${dealt} bricks, ${got} of ${of} hits`),
    stdPart(BRK18_SPEC, "charge", stdLine(max("charge"), rode, full), `${Math.min(rode, full)} of ${full} charged hits`),
    stdPart(BRK18_SPEC, "clear", state.cleared ? max("clear") : 0, state.cleared ? "every brick" : "not cleared"),
    stdPart(BRK18_SPEC, "speed", speed, state.cleared ? `cleared at ${Math.trunc(state.endedTick / TICKS_PER_SECOND)} s` : "not cleared"),
  ];
}
/** The core's straight line, on the points it pays (the help's listed curve). */
export const BRK_V18_BAND_CURVE = bandCurve([0, 100], [0, 85]);

const breakerDrillByLevel = new Map<string, ArcadeGame<BrkState, ArcadeInputEvent | null>>();
/** brkRev 18 at a level (Normal when none), one cached object a level. */
export function breakerDrillGameFor(level?: Level | null): ArcadeGame<BrkState, ArcadeInputEvent | null> {
  const key = level ?? "normal";
  let game = breakerDrillByLevel.get(key);
  if (!game) {
    const lv = BREAKER18_LEVELS[key];
    game = {
      ...breakerChargeGameFor(level),
      init: (seed) => ({ ...initCharge(seed, lv), fin: 2, rode: 0, dry: 0, hold: 0, shots: 0 }),
      score: (state) => stdScore(brk18Parts(state), Boolean(state.acted)),
    };
    breakerDrillByLevel.set(key, game);
  }
  return game;
}
