import { sceneryTexture } from "./sceneryTexture.renderer";
/**
 * Clay Shoot — a speed round on the shared arcade engine.
 *
 * Twenty-five clays fly seeded trajectories across a side-on sky. Twenty-two
 * are orange and three harder clays are gold. The schedule is drawn
 * entirely from the seed at init. A tap is a shot (kind 11, `a` = x px,
 * `b` = y px in world pixels) judged against the clays' positions on the tick
 * it was recorded. Physics is integer 1/256-pixel units; no floats in the sim.
 */

import {
  clampInt,
  inputRange,
  rngBelow,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { icos, isin } from "./trig";
import { bandCurve, bandMapTotal } from "./scoreBands";
import { ocExtraOf, withOvercharge, type OcWindow } from "./overcharge";

/* ============================== Config ============================== */

export const CLAY_CONFIG = {
  runSeconds: 60,
  /** World size in pixels; the canvas letterboxes it. */
  worldW: 360,
  worldH: 400,
  clays: 25,
  orangeClays: 22,
  goldClays: 3,
  /** Clays 1–11 fly alone; the final fourteen launch as seven pairs. */
  singles: 11,
  firstLaunchTick: 75,
  singleGapTicks: 180,
  singleJitterTicks: 24,
  firstPairTick: 2020,
  pairGapTicks: 230,
  pairJitterTicks: 24,
  /** Second clay of a pair leaves 24–43 ticks after the first. */
  pairOffsetMin: 24,
  pairOffsetSpan: 20,
  /**
   * Launch heights, px from the top. Nothing launches from the top quarter.
   * 15 clays leave from the lower half; 10 (all gold included) from the
   * middle band, a quarter down to a quarter up.
   */
  lowerYMin: 200,
  lowerYSpan: 171,
  middleYMin: 100,
  middleYSpan: 201,
  middleClays: 10,
  /** Launch x just off each edge, px. */
  launchInset: 12,
  /** Orange speed in 1/256 px per tick. */
  orangeSpeedMin: 1650,
  orangeSpeedSpan: 451,
  /** Orange launch angle above horizontal, 65536 units per turn (20°–58°). */
  orangeAngleMin: 3641,
  orangeAngleSpan: 6918,
  /** Gold speed and two hard trajectory bands: near-horizontal or steep. */
  goldSpeedMin: 2200,
  goldSpeedSpan: 401,
  goldFlatAngleMin: 1456,
  goldFlatAngleSpan: 1821,
  goldSteepAngleMin: 9102,
  goldSteepAngleSpan: 1457,
  /** Every path covers ⅔ of the width (px) and stays ≥ 0.6 s on screen. */
  minCoverage: 240,
  minOnScreenTicks: 36,
  rerollTries: 64,
  scanAngleMin: 1024,
  scanAngleCount: 40,
  rerollAngleStep: 256,
  rerollSpeedStep: 32,
  rerollSpeedFloor: 900,
  /** Gravity, 1/256 px per tick². */
  gravity: 20,
  /** Shot radii and drawn clay radius, px. */
  orangeHitRadius: 30,
  goldHitRadius: 24,
  clayRadius: 13,
  /** A clay this far past an edge (px) has left the arena. */
  exitMargin: 20,
  orangePoints: 5,
  goldPoints: 10,
  perfectBonus: 10,
  birdPenalty: 10,
} as const;

/** Bird-hazard revisions. Stored rounds without clayRev retain the clay-only sim and score. */
export const CLAY_REV2 = 2;
export const CLAY_REV3 = 3;
/**
 * rev 4 (13 Oct 2026): rev 3's clays and birds, plus a cost for shots that hit
 * nothing (no clay, no bird): the first CLAY_FREE_EMPTY_SHOTS are free, then 1
 * point for every CLAY_EMPTY_SHOTS_PER_POINT more. Honest runs miss well under
 * the allowance; mashing (300+ empty shots) loses about 15.
 */
export const CLAY_REV4 = 4;
/**
 * rev 5 (14 Oct 2026, Speed tuning): rev 4's clays, scoring and empty-shot cost
 * with more birds, 14–16 instead of 10–12 (CLAY_BIRD_MIN_V5 / MAX_V5), on the same
 * cadence rules (the gap shrinks so every bird still crosses before the end).
 */
export const CLAY_REV5 = 5;
/** rev 6 (16 Oct 2026, taller worlds batch 2): rev 5 under the taller 360 × 680 sky (clayTallGame, below). */
export const CLAY_REV_TALL = 6;
export const CLAY_REV = CLAY_REV_TALL;
export const CLAY_BIRD_MIN_V5 = 14;
export const CLAY_BIRD_MAX_V5 = 16;
export const CLAY_FREE_EMPTY_SHOTS = 30;
export const CLAY_EMPTY_SHOTS_PER_POINT = 20;
/** rev2 legacy cadence: 3-4 birds, replays unchanged. */
export const CLAY_BIRD_MIN = 3;
export const CLAY_BIRD_MAX = 4;
export const CLAY_BIRD_RX = 15;
export const CLAY_BIRD_RY = 9;
export const CLAY_BIRD_STARTLED_TICKS = 36;
/** rev3 cadence: 10-12 birds, roughly one every 5-6s, occasional overlaps. */
export const CLAY_BIRD_MIN_V3 = 10;
export const CLAY_BIRD_MAX_V3 = 12;
export const CLAY_BIRD_FIRST_MIN = 60;
export const CLAY_BIRD_FIRST_SPAN = 141;
export const CLAY_BIRD_GAP_TICKS = 300;
export const CLAY_BIRD_GAP_JITTER = 61;
export const CLAY_BIRD_SPEED_MIN = 760;
export const CLAY_BIRD_SPEED_SPAN = 321;
/** One in three games gets at least one moment with two birds up; never more than two such moments. */
export const CLAY_BIRD_OVERLAP_GAME_CHANCE = 3;
export const CLAY_BIRD_OVERLAP_MAX = 2;
export const CLAY_BIRD_OVERLAP_OFFSET_MIN = 24;
export const CLAY_BIRD_OVERLAP_OFFSET_SPAN = 60;
/** Fraction-of-20 chance a bird uses a higher/lower variety band instead of a clay height. */
export const CLAY_BIRD_VARIETY_ROLL = 5;

export function clayHasBirds(rev?: number | null): boolean {
  return rev === CLAY_REV2 || rev === CLAY_REV3 || rev === CLAY_REV4 || rev === CLAY_REV5 || rev === CLAY_REV_TALL || rev === CLAY_REV_BANDS || rev === CLAY_REV_QUICK || rev === CLAY_REV_DEPTH || rev === CLAY_REV_WIDE || rev === CLAY_REV_FULL || rev === CLAY_REV_OC || clayIsAgreed(rev);
}

/** rev 4 and later: shots that hit nothing cost points beyond the free allowance. */
export function clayChargesEmptyShots(rev?: number | null): boolean {
  return rev === CLAY_REV4 || rev === CLAY_REV5 || rev === CLAY_REV_TALL || rev === CLAY_REV_BANDS || rev === CLAY_REV_QUICK || rev === CLAY_REV_DEPTH || rev === CLAY_REV_WIDE || rev === CLAY_REV_FULL || rev === CLAY_REV_OC;
}

/** rev 4: shots that hit nothing (no clay, no bird). Every shot hits one clay, one bird or nothing. */
export function clayEmptyShots(shots: number, hits: number, birdHits: number): number {
  return Math.max(0, shots - hits - birdHits);
}

/** rev 4: the points lost to empty shots beyond the free allowance (0 before rev 4). */
export function clayEmptyShotCost(emptyShots: number, rev?: number | null): number {
  if (!clayChargesEmptyShots(rev)) return 0;
  return Math.floor(Math.max(0, emptyShots - CLAY_FREE_EMPTY_SHOTS) / CLAY_EMPTY_SHOTS_PER_POINT);
}

export const CLAY_RUN_TICKS = CLAY_CONFIG.runSeconds * TICKS_PER_SECOND;
export const CLAY_W = CLAY_CONFIG.worldW;
export const CLAY_H = CLAY_CONFIG.worldH;
export const CLAY_COUNT = CLAY_CONFIG.clays;

/** A shot: kind 11, a = x px, b = y px. */
export const CLAY_INPUT_SHOT = 11;
export const CLAY_INPUT_RANGES: readonly InputRange[] = [
  inputRange(CLAY_INPUT_SHOT, [0, CLAY_W], [0, CLAY_H]),
];

export const CLAY_WAITING = 0;
export const CLAY_FLYING = 1;
export const CLAY_HIT = 2;
export const CLAY_MISSED = 3;
export const CLAY_BIRD_WAITING = 0;
export const CLAY_BIRD_FLYING = 1;
export const CLAY_BIRD_STARTLED = 2;
export const CLAY_BIRD_GONE = 3;

/** Log codes. */
export const CLAY_LOG_HIT = 1;
export const CLAY_LOG_MISS_SHOT = 2;
export const CLAY_LOG_ESCAPED = 3;
export const CLAY_LOG_BIRD = 4;
export const CLAY_KIND_ORANGE = 0;
export const CLAY_KIND_GOLD = 1;
const LOG_KEEP = 16;

/* ============================== Schedule ============================== */

export interface ClaySchedule {
  launch: number[];
  /** 0 = from the left, 1 = from the right. */
  side: number[];
  kind: number[];
  launchY: number[];
  vx: number[];
  vy: number[];
  /** clayRev 14 only: the tick up to which a hit on each clay is worth its full reaction credit, fixed at the deal. */
  full?: number[];
}

export interface ClayBirdSchedule {
  launch: number[];
  /** 0 = from the left, 1 = from the right. */
  side: number[];
  launchY: number[];
  vx: number[];
  vy: number[];
}

/**
 * Simulates one clay exactly as `step` moves it and measures the on-screen
 * stretch: from entering the visible arena until it first leaves any edge.
 */
export function clayFlight(side: number, launchY: number, vx: number, vy0: number): { coverage: number; ticks: number } {
  const c = CLAY_CONFIG;
  let x = (side === 0 ? -c.launchInset : c.worldW + c.launchInset) * 256;
  let y = launchY * 256;
  let vy = vy0;
  let entered = false;
  let startX = 0;
  let ticks = 0;
  const W = c.worldW * 256;
  const H = c.worldH * 256;
  for (let t = 0; t < 1200; t++) {
    x += vx;
    vy += c.gravity;
    y += vy;
    const visible = x >= 0 && x <= W && y >= 0 && y <= H;
    if (visible) {
      if (!entered) { entered = true; startX = side === 0 ? 0 : W; }
      ticks += 1;
    } else if (entered) {
      return { coverage: Math.abs(Math.max(0, Math.min(W, x)) - startX) >> 8, ticks };
    } else if (t > 30) {
      return { coverage: 0, ticks: 0 };
    }
  }
  return { coverage: Math.abs(Math.max(0, Math.min(W, x)) - startX) >> 8, ticks };
}

function buildSchedule(seed: number): { rng: number; schedule: ClaySchedule } {
  const c = CLAY_CONFIG;
  let rng = seed | 0;
  const draw = (bound: number): number => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const launch: number[] = [];
  const side: number[] = [];
  const sideStart = draw(2);
  for (let i = 0; i < c.singles; i++) {
    launch.push(c.firstLaunchTick + i * c.singleGapTicks + draw(c.singleJitterTicks));
    side.push((sideStart + i) & 1);
  }
  for (let p = 0; launch.length < c.clays; p++) {
    const t = c.firstPairTick + p * c.pairGapTicks + draw(c.pairJitterTicks);
    const s = draw(2);
    launch.push(t);
    side.push(s);
    if (launch.length < c.clays) {
      launch.push(t + c.pairOffsetMin + draw(c.pairOffsetSpan));
      side.push(1 - s);
    }
  }
  const kind = new Array<number>(c.clays).fill(CLAY_KIND_ORANGE);
  const goldBands: readonly [number, number][] = [[4, 8], [12, 17], [19, 24]];
  for (const [lo, hi] of goldBands) kind[lo + draw(hi - lo + 1)] = CLAY_KIND_GOLD;
  const middle = new Array<boolean>(c.clays).fill(false);
  const orange: number[] = [];
  for (let i = 0; i < c.clays; i++) {
    if (kind[i] === CLAY_KIND_GOLD) middle[i] = true;
    else orange.push(i);
  }
  for (let n = c.goldClays; n < c.middleClays; n++) {
    const pick = orange.splice(draw(orange.length), 1)[0]!;
    middle[pick] = true;
  }
  const launchY: number[] = [];
  const vx: number[] = [];
  const vy: number[] = [];
  for (let i = 0; i < c.clays; i++) {
    const gold = kind[i] === CLAY_KIND_GOLD;
    const hardFlat = gold && draw(2) === 0;
    const y0 = middle[i] ? c.middleYMin + draw(c.middleYSpan) : c.lowerYMin + draw(c.lowerYSpan);
    launchY.push(y0);
    // Seeded reroll until the path covers ⅔ of the width and stays ≥ 0.6 s on screen;
    // after rerollTries the angle is lowered step by step so it always terminates.
    const fits = (speed: number, angle: number): [number, number] | null => {
      const h = (speed * icos(angle)) >> 14;
      const hx = side[i] === 0 ? h : -h;
      const hy = -((speed * isin(angle)) >> 14);
      const f = clayFlight(side[i]!, y0, hx, hy);
      return f.coverage >= c.minCoverage && f.ticks >= c.minOnScreenTicks ? [hx, hy] : null;
    };
    let found: [number, number] | null = null;
    for (let tries = 0; tries < c.rerollTries && !found; tries++) {
      const speed = gold
        ? c.goldSpeedMin + draw(c.goldSpeedSpan)
        : c.orangeSpeedMin + draw(c.orangeSpeedSpan);
      const angle = hardFlat
        ? c.goldFlatAngleMin + draw(c.goldFlatAngleSpan)
        : gold
          ? c.goldSteepAngleMin + draw(c.goldSteepAngleSpan)
          : c.orangeAngleMin + draw(c.orangeAngleSpan);
      found = fits(speed, angle);
    }
    // Fallback: deterministic scan, fastest speed first, angles from a seeded offset.
    const top = gold ? c.goldSpeedMin + c.goldSpeedSpan : c.orangeSpeedMin + c.orangeSpeedSpan;
    const offset = draw(c.scanAngleCount);
    for (let speed = top; speed >= c.rerollSpeedFloor && !found; speed -= c.rerollSpeedStep) {
      for (let k = 0; k < c.scanAngleCount && !found; k++) {
        found = fits(speed, c.scanAngleMin + ((offset + k) % c.scanAngleCount) * c.rerollAngleStep);
      }
    }
    const [hx, hy] = found ?? fits(c.rerollSpeedFloor, 8192) ?? [side[i] === 0 ? 900 : -900, -900];
    vx.push(hx);
    vy.push(hy);
  }
  return { rng, schedule: { launch, side, kind, launchY, vx, vy } };
}

function buildBirdSchedule(rngStart: number): { rng: number; schedule: ClayBirdSchedule } {
  let rng = rngStart | 0;
  const draw = (bound: number) => {
    const out = rngBelow(rng, bound);
    rng = out.state;
    return out.value;
  };
  const count = CLAY_BIRD_MIN + draw(CLAY_BIRD_MAX - CLAY_BIRD_MIN + 1);
  const launch: number[] = [];
  const side: number[] = [];
  const launchY: number[] = [];
  const vx: number[] = [];
  const vy: number[] = [];
  const firstSide = draw(2);
  for (let i = 0; i < count; i++) {
    // Broad, non-overlapping windows spread the birds through the full minute.
    launch.push(360 + i * 840 + draw(301));
    const from = (firstSide + i + draw(2)) & 1;
    side.push(from);
    launchY.push(62 + draw(231));
    const speed = 760 + draw(321);
    vx.push(from === 0 ? speed : -speed);
    vy.push(draw(121) - 60);
  }
  return { rng, schedule: { launch, side, launchY, vx, vy } };
}

function buildBirdScheduleV3(rngStart: number, minBirds = CLAY_BIRD_MIN_V3, maxBirds = CLAY_BIRD_MAX_V3, overlapAlways = false): { rng: number; schedule: ClayBirdSchedule } {
  const c = CLAY_CONFIG;
  let rng = rngStart | 0;
  const draw = (bound: number) => {
    const out = rngBelow(rng, bound);
    rng = out.state;
    return out.value;
  };
  const count = minBirds + draw(maxBirds - minBirds + 1);
  const launch: number[] = [];
  const side: number[] = [];
  const launchY: number[] = [];
  const vx: number[] = [];
  const vy: number[] = [];
  const firstSide = draw(2);
  let t = CLAY_BIRD_FIRST_MIN + draw(CLAY_BIRD_FIRST_SPAN);
  // Every bird must fully cross and exit before the round ends; cap the gap so
  // the last launch leaves room for its full flight (worst case ~230 ticks).
  const runMargin = 240;
  const maxLast = CLAY_RUN_TICKS - runMargin;
  const avgGap = count > 1 ? Math.floor((maxLast - t) / (count - 1)) : 0;
  const gap = Math.max(1, Math.min(CLAY_BIRD_GAP_TICKS, avgGap));
  const jitterCap = Math.max(0, Math.min(CLAY_BIRD_GAP_JITTER, avgGap - gap));
  for (let i = 0; i < count; i++) {
    launch.push(t);
    t += gap + (jitterCap > 0 ? draw(jitterCap + 1) : 0);
    const from = (firstSide + i + draw(2)) & 1;
    side.push(from);
    // Mostly clay heights (lower or middle band), with some higher/lower variety.
    if (draw(CLAY_BIRD_VARIETY_ROLL) === 0) {
      launchY.push(draw(2) === 0 ? 40 + draw(40) : 330 + draw(50));
    } else {
      launchY.push(draw(2) === 0 ? c.middleYMin + draw(c.middleYSpan) : c.lowerYMin + draw(c.lowerYSpan));
    }
    const speed = CLAY_BIRD_SPEED_MIN + draw(CLAY_BIRD_SPEED_SPAN);
    vx.push(from === 0 ? speed : -speed);
    vy.push(draw(121) - 60);
  }
  // Occasionally two birds overlap on screen: ~1/3 of games, at most twice.
  // A level's overlapping birds (Hard and Expert): every round, up to a third of the birds pulled in.
  if (count > 2 && (overlapAlways || draw(CLAY_BIRD_OVERLAP_GAME_CHANCE) === 0)) {
    const overlaps = overlapAlways ? 1 + draw(Math.max(1, Math.floor(count / 3))) : 1 + draw(CLAY_BIRD_OVERLAP_MAX);
    const used = new Set<number>();
    for (let n = 0; n < overlaps; n++) {
      const i = draw(count - 1);
      // Never pull in a pair adjacent to an already-chosen pair: chaining
      // (e.g. pulling i,i+1 and then i+1,i+2) could put 3 birds up at once.
      if (used.has(i - 1) || used.has(i) || used.has(i + 1)) continue;
      used.add(i);
      const offset = CLAY_BIRD_OVERLAP_OFFSET_MIN + draw(CLAY_BIRD_OVERLAP_OFFSET_SPAN);
      launch[i + 1] = Math.min(launch[i + 1]!, launch[i]! + offset);
    }
    // Keep launches non-decreasing after any pull-ins.
    for (let i = 1; i < launch.length; i++) {
      if (launch[i]! < launch[i - 1]!) launch[i] = launch[i - 1]!;
    }
  }
  return { rng, schedule: { launch, side, launchY, vx, vy } };
}

/* ================================ State ================================ */

/**
 * A level's clays (the Speed overhaul, stage 3, 15 Nov 2026; levels/speedLevels.ts), stored on the puzzle as `pullLevel`
 * and carried in the state as `lv`: how many clays, how many fly alone first, then the groups (2 = a double, 3 = a
 * triple) in launch order, how many are gold, how many birds and the clays' speed (per cent of today's). Absent: today's
 * 25 clays (11 singles, 7 pairs, 3 gold) exactly.
 */
export interface ClayLevel {
  clays: number;
  singles: number;
  groups: number[];
  golds: number;
  birds: number;
  speedPct: number;
  /** Two birds up together in more of the round (Hard and Expert). */
  overlap: boolean;
  /**
   * D3 (22 Nov 2026, clayRev 11 level deals only): where the quick credit counts in full, in per cent of the most a run
   * can hold (absent: CLAY_FULL_QUICK_PCT, Normal's 85).
   */
  quickFullPct?: number;
  /** clayRev 14 only: how the level's pairs fly (absent: CLAY_AGREED_NORMAL's). */
  fly?: ClayFly;
  /** The level pace's second lap (paceRev 2): this many clays may get away and the clays still pay in full; only their quick points go (absent: none). */
  spare?: number;
}

/** clayRev 14: how a level's groups fly. */
export interface ClayFly {
  /** The second clay of a pair leaves this many ticks after the first: at least `offset`, up to `offsetSpan` − 1 more. */
  offset: number;
  offsetSpan: number;
  /** Every pair crosses, one clay from each side (otherwise the sides are drawn). */
  cross: boolean;
  /** The least difference between a pair's launch heights, px of the 680 px sky. */
  heightGap: number;
}

export interface ClayAgreed {
  groups: number[][];
  quick: number;
}

/** clayRev 15: what a shot is judged against, px: a clay's radius, and a gull's half width and half height. */
export interface ClayBody {
  r: number;
  rx: number;
  ry: number;
}

export interface ClayState {
  /** clayRev 15 only: the bigger clays and gulls (absent: CLAY_CONFIG's radii and CLAY_BIRD_RX × CLAY_BIRD_RY). */
  body?: ClayBody;
  /** The Speed overhaul's levels: the level's clays (absent: today's 25). */
  lv?: ClayLevel;
  /**
   * clayRev 7 (score bands): 1 = the score mapped through CLAY_BANDS_MAP. clayRev 8: CLAY_SB_QUICK = the hit
   * score on CLAY_QUICK_HIT_MAP plus the quick-shot part (`qk`). Absent on older rounds.
   */
  sb?: number;
  /**
   * clayRev 10 only (absent before): 1 = the wider quick window (clayWideQuickCredit). Outside the checkpoint checksum,
   * as `qk` and `sb` are.
   */
  qw?: 1;
  /**
   * clayRev 11 only (D3, 22 Nov 2026): 1 = the quick credit counts in full from CLAY_FULL_QUICK_PCT of the most a run
   * can hold (clayFullQuick). Outside the checkpoint checksum, as `qw`. Absent before.
   */
  qf?: 1;
  /** clayRev 8 only: the hits' quick credit, CLAY_QUICK_STEPS for a clay hit within CLAY_QUICK_FULL_TICKS of its launch. */
  qk?: number;
  /** clayRev 9 only (depth to 200): the hit streak (ClayDepth); doubles are read from the clays' status. Absent on older rounds. */
  dp?: ClayDepth;
  tick: number;
  rng: number;
  schedule: ClaySchedule;
  x: number[];
  y: number[];
  vy: number[];
  status: number[];
  doneTick: number[];
  /** Next clay in the launch queue. */
  next: number;
  hits: number;
  orangeHits: number;
  goldHits: number;
  missed: number;
  shots: number;
  shotX: number;
  shotY: number;
  shotTick: number;
  shotHit: number;
  /** Recent events, packed tick·256 + code·32 + clay. */
  log: number[];
  /** Present only in clayRev 2 states; absent keeps legacy state/replays unchanged. */
  rev?: number;
  birds?: ClayBirdSchedule;
  birdX?: number[];
  birdY?: number[];
  birdStatus?: number[];
  birdDoneTick?: number[];
  birdNext?: number;
  birdHits?: number;
  /** clayRev 6 only (taller worlds batch 2): the sky's height in px (CLAY_TALL_H). Absent = CLAY_H. */
  worldH?: number;
  /** clayRev 14 only (the agreed gameplay, 22 Dec 2026): the groups in launch order and the reaction credit so far, in ticks. */
  ag?: ClayAgreed;
  /** clayRev 12 (Overcharge, stage 12 O4): the run's seeded window and the clay points it added once more (overcharge.ts). */
  oc?: OcWindow;
  ocExtra?: number;
}

function init(seed: number): ClayState {
  const built = buildSchedule(seed);
  const n = CLAY_CONFIG.clays;
  return {
    tick: 0,
    rng: built.rng,
    schedule: built.schedule,
    x: new Array(n).fill(0),
    y: new Array(n).fill(0),
    vy: new Array(n).fill(0),
    status: new Array(n).fill(CLAY_WAITING),
    doneTick: new Array(n).fill(0),
    next: 0,
    hits: 0,
    orangeHits: 0,
    goldHits: 0,
    missed: 0,
    shots: 0,
    shotX: 0,
    shotY: 0,
    shotTick: -100,
    shotHit: 0,
    log: [],
  };
}

function initRev2(seed: number): ClayState {
  const base = init(seed);
  const built = buildBirdSchedule(base.rng);
  const count = built.schedule.launch.length;
  return {
    ...base,
    rng: built.rng,
    rev: CLAY_REV2,
    birds: built.schedule,
    birdX: new Array(count).fill(0),
    birdY: new Array(count).fill(0),
    birdStatus: new Array(count).fill(CLAY_BIRD_WAITING),
    birdDoneTick: new Array(count).fill(0),
    birdNext: 0,
    birdHits: 0,
  };
}

function initRev3(seed: number, rev: number = CLAY_REV3): ClayState {
  const base = init(seed);
  const built = rev === CLAY_REV5 ? buildBirdScheduleV3(base.rng, CLAY_BIRD_MIN_V5, CLAY_BIRD_MAX_V5) : buildBirdScheduleV3(base.rng);
  const count = built.schedule.launch.length;
  return {
    ...base,
    rng: built.rng,
    rev,
    birds: built.schedule,
    birdX: new Array(count).fill(0),
    birdY: new Array(count).fill(0),
    birdStatus: new Array(count).fill(CLAY_BIRD_WAITING),
    birdDoneTick: new Array(count).fill(0),
    birdNext: 0,
    birdHits: 0,
  };
}

function isOver(state: ClayState): boolean {
  return state.tick >= CLAY_RUN_TICKS;
}

function pushLog(log: number[], tick: number, code: number, clay: number): number[] {
  const out = [...log, tick * 256 + code * 32 + clay];
  return out.length > LOG_KEEP ? out.slice(out.length - LOG_KEEP) : out;
}

export function unpackClayLog(entry: number): { tick: number; code: number; clay: number } {
  return { tick: Math.floor(entry / 256), code: Math.floor(entry / 32) % 8, clay: entry % 32 };
}

function step(state: ClayState, input: ArcadeInputEvent | null): ClayState {
  if (isOver(state)) return state;
  const c = CLAY_CONFIG;
  const tick = state.tick + 1;
  const x = [...state.x];
  const y = [...state.y];
  const vy = [...state.vy];
  const status = [...state.status];
  const doneTick = [...state.doneTick];
  const birdX = state.birdX ? [...state.birdX] : undefined;
  const birdY = state.birdY ? [...state.birdY] : undefined;
  const birdStatus = state.birdStatus ? [...state.birdStatus] : undefined;
  const birdDoneTick = state.birdDoneTick ? [...state.birdDoneTick] : undefined;
  const next: ClayState = {
    ...state,
    tick,
    x,
    y,
    vy,
    status,
    doneTick,
    ...(birdX && birdY && birdStatus && birdDoneTick ? { birdX, birdY, birdStatus, birdDoneTick } : {}),
  };
  const { launch, side, vx } = state.schedule;
  const wider = clayWider(state.body);
  const birdRx = state.body?.rx ?? CLAY_BIRD_RX;

  const clayN = clayCountOf(state);
  while (next.next < clayN && launch[next.next]! <= tick) {
    const i = next.next;
    status[i] = CLAY_FLYING;
    x[i] = (side[i] === 0 ? -c.launchInset - wider : c.worldW + c.launchInset + wider) * 256;
    y[i] = state.schedule.launchY[i]! * 256;
    vy[i] = state.schedule.vy[i]!;
    next.next = i + 1;
  }

  const gravity = clayGravity(state);
  for (let i = 0; i < clayN; i++) {
    if (status[i] !== CLAY_FLYING) continue;
    x[i] = x[i]! + vx[i]!;
    vy[i] = vy[i]! + gravity;
    y[i] = y[i]! + vy[i]!;
  }

  const birds = state.birds;
  if (birds && birdX && birdY && birdStatus && birdDoneTick) {
    let birdNext = state.birdNext ?? 0;
    while (birdNext < birds.launch.length && birds.launch[birdNext]! <= tick) {
      birdStatus[birdNext] = CLAY_BIRD_FLYING;
      birdX[birdNext] = (birds.side[birdNext] === 0 ? -birdRx : c.worldW + birdRx) * 256;
      birdY[birdNext] = birds.launchY[birdNext]! * 256;
      birdNext += 1;
    }
    next.birdNext = birdNext;
    for (let i = 0; i < birds.launch.length; i++) {
      if (birdStatus[i] === CLAY_BIRD_FLYING) {
        birdX[i] = birdX[i]! + birds.vx[i]!;
        birdY[i] = birdY[i]! + birds.vy[i]!;
      } else if (birdStatus[i] === CLAY_BIRD_STARTLED) {
        birdX[i] = birdX[i]! + Math.trunc((birds.vx[i]! * 3) / 2);
        birdY[i] = birdY[i]! - 1150;
        if (tick - birdDoneTick[i]! >= CLAY_BIRD_STARTLED_TICKS) birdStatus[i] = CLAY_BIRD_GONE;
      }
    }
  }

  if (input && input.k === CLAY_INPUT_SHOT) {
    const sx = clampInt(input.a, 0, c.worldW) * 256;
    const sy = clampInt(input.b, 0, clayWorldH(state)) * 256;
    next.shots += 1;
    next.shotX = sx;
    next.shotY = sy;
    next.shotTick = tick;
    let best = -1;
    let bestD = Number.MAX_SAFE_INTEGER;
    for (let i = 0; i < clayN; i++) {
      if (status[i] !== CLAY_FLYING) continue;
      const radius = (state.schedule.kind[i] === CLAY_KIND_GOLD ? c.goldHitRadius : (state.body?.r ?? c.orangeHitRadius)) * 256;
      const dx = x[i]! - sx;
      const dy = y[i]! - sy;
      const d = dx * dx + dy * dy;
      if (d <= radius * radius && d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) {
      status[best] = CLAY_HIT;
      doneTick[best] = tick;
      next.hits += 1;
      if (state.schedule.kind[best] === CLAY_KIND_GOLD) next.goldHits += 1;
      else next.orangeHits += 1;
      next.shotHit = 1;
      next.log = pushLog(next.log, tick, CLAY_LOG_HIT, best);
      if (state.sb === CLAY_SB_QUICK) next.qk = (state.qk ?? 0) + (state.qw ? clayWideQuickCredit : clayQuickCredit)(tick - state.schedule.launch[best]!);
      if (state.dp) next.dp = clayStreakHit(next.dp ?? state.dp);
    } else {
      next.shotHit = 0;
      next.log = pushLog(next.log, tick, CLAY_LOG_MISS_SHOT, 0);
    }
    if (best < 0 && birds && birdX && birdY && birdStatus && birdDoneTick) {
      let birdBest = -1;
      let birdBestD = Number.MAX_SAFE_INTEGER;
      const rx = birdRx * 256;
      const ry = (state.body?.ry ?? CLAY_BIRD_RY) * 256;
      for (let i = 0; i < birds.launch.length; i++) {
        if (birdStatus[i] !== CLAY_BIRD_FLYING) continue;
        const dx = birdX[i]! - sx;
        const dy = birdY[i]! - sy;
        const d = dx * dx * ry * ry + dy * dy * rx * rx;
        if (d <= rx * rx * ry * ry && d < birdBestD) {
          birdBest = i;
          birdBestD = d;
        }
      }
      if (birdBest >= 0) {
        birdStatus[birdBest] = CLAY_BIRD_STARTLED;
        birdDoneTick[birdBest] = tick;
        next.birdHits = (state.birdHits ?? 0) + 1;
        next.log = pushLog(next.log, tick, CLAY_LOG_BIRD, birdBest);
        // clayRev 9: a startled bird ends the hit streak.
        if (state.dp) next.dp = { ...(next.dp ?? state.dp), streak: 0 };
      }
    }
  }

  const m = (c.exitMargin + wider) * 256;
  const skyH = clayWorldH(state) * 256;
  for (let i = 0; i < clayN; i++) {
    if (status[i] !== CLAY_FLYING) continue;
    const gone =
      (vx[i]! > 0 && x[i]! > c.worldW * 256 + m) ||
      (vx[i]! < 0 && x[i]! < -m) ||
      y[i]! > skyH + m;
    if (gone) {
      status[i] = CLAY_MISSED;
      doneTick[i] = tick;
      next.missed += 1;
      next.log = pushLog(next.log, tick, CLAY_LOG_ESCAPED, i);
      // clayRev 9: a clay that gets away ends the hit streak.
      if (state.dp) next.dp = { ...(next.dp ?? state.dp), streak: 0 };
    }
  }
  if (birds && birdX && birdY && birdStatus) {
    const margin = (birdRx + 4) * 256;
    for (let i = 0; i < birds.launch.length; i++) {
      if (birdStatus[i] !== CLAY_BIRD_FLYING) continue;
      if (birdX[i]! < -margin || birdX[i]! > c.worldW * 256 + margin || birdY[i]! < -margin || birdY[i]! > skyH + margin) {
        birdStatus[i] = CLAY_BIRD_GONE;
      }
    }
  }
  return next;
}

/** A run's clay count: its level's, else today's 25. */
export function clayCountOf(state: { lv?: ClayLevel | undefined }): number {
  return state.lv?.clays ?? CLAY_CONFIG.clays;
}

/**
 * The clays flown together, in launch order (each a double or a triple): today's seven pairs after the eleven singles,
 * or a level's groups.
 */
export function clayGroupsOf(state: { lv?: ClayLevel | undefined; ag?: ClayAgreed | undefined }): number[][] {
  if (state.ag) return state.ag.groups;
  const singles = state.lv?.singles ?? CLAY_CONFIG.singles;
  const sizes = state.lv?.groups ?? Array.from({ length: CLAY_DOUBLES }, () => 2);
  const out: number[][] = [];
  let at = singles;
  for (const size of sizes) {
    out.push(Array.from({ length: size }, (_, k) => at + k));
    at += size;
  }
  return out;
}

/**
 * A level's clayRev 6 total (0–150): today's points (orange 5, gold 10, every clay 10 more) scaled to the level's own
 * clays so all of them is 150, then birds and empty shots cost as today. Every run without a level scores clayScore.
 */
export function clayLevelTotal(state: ClayState, extra = 0): number {
  const lv = state.lv!;
  const birdHits = state.birdHits ?? 0;
  const orange = lv.clays - lv.golds;
  const all = state.orangeHits === orange && state.goldHits === lv.golds && birdHits === 0;
  const max = orange * CLAY_CONFIG.orangePoints + lv.golds * CLAY_CONFIG.goldPoints + CLAY_CONFIG.perfectBonus;
  // clayRev 12 (Overcharge): `extra` clay points (the window's) count with the made ones, on the same scale.
  const made = state.orangeHits * CLAY_CONFIG.orangePoints + state.goldHits * CLAY_CONFIG.goldPoints + (all ? CLAY_CONFIG.perfectBonus : 0) + extra;
  const scaled = Math.floor((made * 150) / max);
  return clampInt(scaled - birdHits * CLAY_CONFIG.birdPenalty - clayEmptyShotCost(clayEmptyShots(state.shots, state.hits, birdHits), state.rev), 0, 150);
}

export function clayScore(orangeHits: number, goldHits: number, birdHits = 0, rev?: number, emptyShots = 0): number {
  const hasBirds = clayHasBirds(rev);
  const all = orangeHits === CLAY_CONFIG.orangeClays && goldHits === CLAY_CONFIG.goldClays && (!hasBirds || birdHits === 0);
  return clampInt(
    orangeHits * CLAY_CONFIG.orangePoints +
      goldHits * CLAY_CONFIG.goldPoints +
      (all ? CLAY_CONFIG.perfectBonus : 0) -
      (hasBirds ? birdHits * CLAY_CONFIG.birdPenalty : 0) -
      clayEmptyShotCost(emptyShots, rev),
    0,
    150,
  );
}

function score(state: ClayState): number {
  const birdHits = state.birdHits ?? 0;
  if (state.ag) return clayAgreedScore(state).score;
  if (state.dp) return clayDepthScore(state).score;
  if (state.sb === CLAY_SB_QUICK) return clayQuickScore(clayScore(state.orangeHits, state.goldHits, birdHits, state.rev, clayEmptyShots(state.shots, state.hits, birdHits)), state.qk ?? 0);
  if (state.sb) return bandMapTotal(CLAY_BANDS_MAP, clayScore(state.orangeHits, state.goldHits, birdHits, state.rev, clayEmptyShots(state.shots, state.hits, birdHits)));
  return clayScore(state.orangeHits, state.goldHits, birdHits, state.rev, clayEmptyShots(state.shots, state.hits, birdHits));
}

/* ============================= Checkpoints ============================= */

export const CLAY_CHECKPOINT_INTERVAL = 300;

export interface ClayCheckpointState {
  tick: number;
  hits: number;
  orangeHits: number;
  goldHits: number;
  missed: number;
  shots: number;
  next: number;
  posHash: number;
  birdHits?: number;
  birdPosHash?: number;
}

export interface ClayCheckpoint extends ClayCheckpointState {
  checksum: number;
}

export const CLAY_CHECKPOINT_FIELDS = ["tick", "hits", "orangeHits", "goldHits", "missed", "shots", "next", "posHash"] as const;
export const CLAY_CHECKPOINT_FIELDS_V2 = [...CLAY_CHECKPOINT_FIELDS, "birdHits", "birdPosHash"] as const;

export function clayCheckpoint(state: ClayState): ClayCheckpoint {
  let posHash = 0;
  for (let i = 0; i < state.status.length; i++) {
    posHash =
      (Math.imul(posHash, 31) + state.status[i]! * 7 + state.x[i]! + Math.imul(state.y[i]!, 3)) | 0;
  }
  const snapshot: ClayCheckpointState = {
    tick: state.tick,
    hits: state.hits,
    orangeHits: state.orangeHits,
    goldHits: state.goldHits,
    missed: state.missed,
    shots: state.shots,
    next: state.next,
    posHash,
  };
  if (clayHasBirds(state.rev)) {
    let birdPosHash = 0;
    for (let i = 0; i < (state.birdStatus?.length ?? 0); i++) {
      birdPosHash = (Math.imul(birdPosHash, 31) + (state.birdStatus?.[i] ?? 0) * 7 + (state.birdX?.[i] ?? 0) + Math.imul(state.birdY?.[i] ?? 0, 3)) | 0;
    }
    snapshot.birdHits = state.birdHits ?? 0;
    snapshot.birdPosHash = birdPosHash;
  }
  let checksum = 0x811c9dc5;
  // clayRev 6 (taller worlds): the sky's height, last (it is in no encoded field); clayRev 9: the streak after it.
  // clayRev 12 (Overcharge, stage 12 O4): the window and its extra, last (earlier states never carry `oc`).
  for (const value of [...Object.values(snapshot), ...(state.worldH ? [state.worldH] : []), ...(state.dp ? [state.dp.streak, state.dp.best, state.dp.pips] : []), ...(state.oc ? [state.oc.from, state.ocExtra ?? 0] : []), ...agreedChecks(state), ...(state.body ? [state.body.r, state.body.rx, state.body.ry] : [])]) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snapshot, checksum };
}

/* =============================== Drawing =============================== */

export const CLAY_ORANGE = "#E8762C";
export const CLAY_GOLD = "#F5B82E";

/** Full-stage mapping shared by drawing and tap conversion (clayRev 6: pass the taller sky's height). */
export function clayView(size: CanvasSize, worldH: number = CLAY_H): { scaleX: number; scaleY: number } {
  return { scaleX: size.width / CLAY_W, scaleY: size.height / worldH };
}

function draw(ctx: CanvasRenderingContext2D, state: ClayState, size: CanvasSize): void {
  const { scaleX, scaleY } = clayView(size, clayWorldH(state));
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.scale(scaleX, scaleY);
  sceneryTexture(ctx, "clay");

  const r = CLAY_CONFIG.clayRadius;
  const tick = state.tick;
  if (state.birds && state.birdX && state.birdY && state.birdStatus && state.birdDoneTick) {
    for (let i = 0; i < state.birds.launch.length; i++) {
      const status = state.birdStatus[i];
      if (status !== CLAY_BIRD_FLYING && status !== CLAY_BIRD_STARTLED) continue;
      const px = state.birdX[i]! / 256;
      const py = state.birdY[i]! / 256;
      const startledAge = status === CLAY_BIRD_STARTLED ? tick - state.birdDoneTick[i]! : -1;
      const flap = ((tick + i * 7) % 12) < 6 ? -6 : 5;
      ctx.save();
      ctx.translate(px, py);
      if (state.birds.side[i] === 1) ctx.scale(-1, 1);
      ctx.fillStyle = "#F7F7F8";
      ctx.strokeStyle = "rgba(11,11,15,0.72)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(-12, flap, -15, 0);
      ctx.quadraticCurveTo(-10, 2, -4, 3);
      ctx.moveTo(3, 0);
      ctx.quadraticCurveTo(8, flap, 12, 1);
      ctx.quadraticCurveTo(7, 3, 2, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0B0B0F";
      ctx.beginPath();
      ctx.arc(6, -1, 1, 0, Math.PI * 2);
      ctx.fill();
      if (startledAge >= 0) {
        ctx.fillStyle = "#F7F7F8";
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3;
          const d = 8 + startledAge * 0.8;
          ctx.globalAlpha = Math.max(0, 1 - startledAge / CLAY_BIRD_STARTLED_TICKS);
          ctx.fillRect(Math.cos(a) * d - 1, Math.sin(a) * d - 1, 3, 2);
        }
        ctx.globalAlpha = 1;
        ctx.scale(state.birds.side[i] === 1 ? -1 : 1, 1);
        ctx.fillStyle = "#FF4D4D";
        ctx.font = "700 14px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText("−10", 0, -16 - startledAge * 0.35);
      }
      ctx.restore();
    }
  }
  for (let i = 0; i < state.status.length; i++) {
    const px = state.x[i]! / 256;
    const py = state.y[i]! / 256;
    if (state.status[i] === CLAY_FLYING) {
      ctx.fillStyle = state.schedule.kind[i] === CLAY_KIND_GOLD ? CLAY_GOLD : CLAY_ORANGE;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(px - 3, py - 2, r * 0.45, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.status[i] === CLAY_HIT) {
      const age = tick - state.doneTick[i]!;
      if (age < 20) {
        ctx.globalAlpha = 1 - age / 20;
        ctx.fillStyle = state.schedule.kind[i] === CLAY_KIND_GOLD ? CLAY_GOLD : CLAY_ORANGE;
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + i;
          const d = 4 + age * 2.2;
          ctx.fillRect(px + Math.cos(a) * d - 3, py + Math.sin(a) * d + age * age * 0.05 - 2, 6, 4);
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  const shotAge = tick - state.shotTick;
  if (shotAge >= 0 && shotAge < 14 && state.shotHit === 0) {
    ctx.globalAlpha = 1 - shotAge / 14;
    ctx.fillStyle = "#D9D9D9";
    ctx.beginPath();
    ctx.arc(state.shotX / 256, state.shotY / 256, 5 + shotAge * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export const clayGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = {
  key: "clayshoot",
  runTicks: CLAY_RUN_TICKS,
  init,
  step,
  isOver,
  score,
  draw,
  inputRanges: CLAY_INPUT_RANGES,
};

export const clayRev2Game: ArcadeGame<ClayState, ArcadeInputEvent | null> = { ...clayGame, init: initRev2 };
export const clayRev3Game: ArcadeGame<ClayState, ArcadeInputEvent | null> = { ...clayGame, init: (seed) => initRev3(seed) };
export const clayRev4Game: ArcadeGame<ClayState, ArcadeInputEvent | null> = { ...clayGame, init: (seed) => initRev3(seed, CLAY_REV4) };

export const clayRev5Game: ArcadeGame<ClayState, ArcadeInputEvent | null> = { ...clayGame, init: (seed) => initRev3(seed, CLAY_REV5) };

export function clayGameFor(rev?: number | null, level?: ClayLevel | null): ArcadeGame<ClayState, ArcadeInputEvent | null> {
  if (rev === CLAY_REV_BODY) return clayAgreedGame(level ?? null, CLAY_BODY);
  if (rev === CLAY_REV_AGREED) return clayAgreedGame(level ?? null);
  if (rev === CLAY_REV_BARREL) return clayBarrelGame(level ?? null);
  if (rev === CLAY_REV_OC) return clayOcGame(level ?? null);
  if (rev === CLAY_REV_FULL) return level ? clayLevelGame(level, true) : clayFullGame;
  if (rev === CLAY_REV_WIDE && level) return clayLevelGame(level);
  if (rev === CLAY_REV_WIDE) return clayWideGame;
  if (rev === CLAY_REV_DEPTH) return clayDepthGame;
  if (rev === CLAY_REV_QUICK) return clayQuickGame;
  if (rev === CLAY_REV_BANDS) return clayBandsGame;
  if (rev === CLAY_REV_TALL) return clayTallGame;
  if (rev === CLAY_REV5) return clayRev5Game;
  if (rev === CLAY_REV4) return clayRev4Game;
  if (rev === CLAY_REV3) return clayRev3Game;
  if (rev === CLAY_REV2) return clayRev2Game;
  return clayGame;
}

/* ================= Taller worlds (clayRev 6, Oct 2026) ================= */

/**
 * clayRev 6 (taller worlds, batch 2): clayRev 5 play (the same 25 clays, 14–16
 * birds, scoring and empty-shot cost) under a taller sky, CLAY_W × CLAY_TALL_H,
 * the same for every player. The schedule is built exactly as before; then every
 * height is stretched by CLAY_TALL_NUM ÷ CLAY_TALL_DEN (1.7): each clay's and
 * bird's launch height and vertical speed, and gravity (20 → 34). A clay climbs
 * 1.7 times as high on the same timing, so it is in the air, and on screen, for
 * as long as before and the shot window is unchanged. The width, clays, birds
 * and every hit area keep their size. The stretched schedule is stored in the
 * state at init; states add `worldH`, folded into the checkpoint checksum last.
 */
export const CLAY_TALL_NUM = 17;
export const CLAY_TALL_DEN = 10;
export const CLAY_TALL_H = (CLAY_H * CLAY_TALL_NUM) / CLAY_TALL_DEN;

/** The sky's height (px) a state plays in: clayRev 6's taller sky, or the original 400. */
export function clayWorldH(state: { worldH?: number }): number {
  return state.worldH ?? CLAY_H;
}
/** Gravity (1/256 px a tick²) in a state's sky. */
export function clayGravity(state: { worldH?: number }): number {
  return state.worldH ? Math.trunc((CLAY_CONFIG.gravity * CLAY_TALL_NUM) / CLAY_TALL_DEN) : CLAY_CONFIG.gravity;
}
const stretch = (v: number): number => Math.trunc((v * CLAY_TALL_NUM) / CLAY_TALL_DEN);

export const CLAY_TALL_INPUT_RANGES: readonly InputRange[] = [inputRange(CLAY_INPUT_SHOT, [0, CLAY_W], [0, CLAY_TALL_H])];

export const clayTallGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = {
  ...clayGame,
  init: (seed) => {
    const base = initRev3(seed, CLAY_REV5);
    const birds = base.birds!;
    return {
      ...base,
      rev: CLAY_REV_TALL,
      schedule: { ...base.schedule, launchY: base.schedule.launchY.map(stretch), vy: base.schedule.vy.map(stretch) },
      birds: { ...birds, launchY: birds.launchY.map(stretch), vy: birds.vy.map(stretch) },
      worldH: CLAY_TALL_H,
    };
  },
  inputRanges: CLAY_TALL_INPUT_RANGES,
};

/** The sky's height (px) a stored round's clayRev plays in. */
export function clayWorldHFor(rev?: number | null): number {
  return rev === CLAY_REV_TALL || rev === CLAY_REV_BANDS || rev === CLAY_REV_QUICK || rev === CLAY_REV_DEPTH || rev === CLAY_REV_WIDE || rev === CLAY_REV_FULL || rev === CLAY_REV_OC || rev === CLAY_REV_BARREL || clayIsAgreed(rev) ? CLAY_TALL_H : CLAY_H;
}

/* ================= Score bands (clayRev 7, 19 Oct 2026) ================= */

/**
 * clayRev 7 (score bands, docs/scoring-targets.md): clayRev 6 play (the state keeps rev 6), its score mapped so the
 * simulated average / good players' 88 / 125 land about 70 / 100 and a run one clay short of perfect about 135;
 * a perfect run (every clay, no bird) stays 150. Great and near-perfect players hit every clay (the bots' medians are
 * 150), so they stay perfect: Pull! has no finer measure of a perfect run.
 */
export const CLAY_REV_BANDS = 7;
export const CLAY_BANDS_MAP = bandCurve([0, 88, 125, 149, 150], [0, 70, 100, 135, 150]);
export const clayBandsGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = { ...clayTallGame, init: (seed) => ({ ...clayTallGame.init(seed), sb: 1 }) };

/* ================= Quick shots (clayRev 8, 20 Oct 2026) ================= */

/**
 * clayRev 8 (scoring report batch 2, docs/scoring-targets.md): clayRev 6 play (the state keeps rev 6). Great and
 * near-perfect players hit every clay, so clayRev 7 gave both 150; what separates them is how soon after its launch
 * each clay is hit (the simulated near-perfect player about 17 ticks, great 20, good 26, average 36). The score is
 * the clayRev 6 total on CLAY_QUICK_HIT_MAP (0–110), plus up to CLAY_QUICK_POINTS for quick hits: each clay hit
 * within CLAY_QUICK_FULL_TICKS (250 ms) of its launch earns its full share, falling evenly to none at
 * CLAY_QUICK_NONE_TICKS (367 ms), and the part is scaled by the total ÷ 150, so birds and empty shots cut it too and
 * mashing on movers (a total of 0) earns none. Only a perfect run with every clay hit quickly scores 150; every
 * extra clay hit adds to both parts.
 */
export const CLAY_REV_QUICK = 8;
export const CLAY_SB_QUICK = 2;
export const CLAY_QUICK_FULL_TICKS = 15;
export const CLAY_QUICK_NONE_TICKS = 22;
export const CLAY_QUICK_STEPS = CLAY_QUICK_NONE_TICKS - CLAY_QUICK_FULL_TICKS;
export const CLAY_QUICK_POINTS = 40;
export const CLAY_QUICK_HIT_MAP = bandCurve([0, 80, 130, 150], [0, 70, 95, 150 - CLAY_QUICK_POINTS]);

/** clayRev 8: one hit's quick credit (0–CLAY_QUICK_STEPS) from the ticks between its clay's launch and the hit. */
export function clayQuickCredit(ticksSinceLaunch: number): number {
  return clampInt(CLAY_QUICK_NONE_TICKS - ticksSinceLaunch, 0, CLAY_QUICK_STEPS);
}

/** clayRev 8: the quick-shot part of a run with clayRev 6 total `total` and quick credit `qk`. */
export function clayQuickPart(total: number, qk: number): number {
  const den = CLAY_QUICK_STEPS * CLAY_CONFIG.clays * 150;
  return Math.floor((CLAY_QUICK_POINTS * clampInt(qk, 0, CLAY_QUICK_STEPS * CLAY_CONFIG.clays) * clampInt(total, 0, 150)) / den);
}

/** clayRev 8: the score for a clayRev 6 total and quick credit. */
export function clayQuickScore(total: number, qk: number): number {
  return clampInt(bandMapTotal(CLAY_QUICK_HIT_MAP, total) + clayQuickPart(total, qk), 0, 150);
}

export const clayQuickGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = { ...clayTallGame, init: (seed) => ({ ...clayTallGame.init(seed), sb: CLAY_SB_QUICK, qk: 0 }) };

/* ================= Depth to 200 (clayRev 9, 25 Oct 2026) ================= */

/**
 * clayRev 9 (docs/depth/d3-speed-attention.md): clayRev 8 play, schedule and score (0–150, the base: the state
 * keeps rev 6 and the quick part), plus two features that are the only way past 150 (round maximum 200):
 *
 *   - doubles: the round's last fourteen clays fly as seven pairs, one from each side, both in the sky together
 *     (CLAY_CONFIG.singles); hitting both clays of a pair is worth CLAY_DOUBLE_POINTS;
 *   - the hit streak: clays hit in a row, with no clay getting away and no bird startled between them (a shot that
 *     hits nothing only costs as before), raise a multiplier, ×1 for hits 1–4, ×2 from the 5th, ×3 from the 10th,
 *     ×4 from the 15th; each hit adds (multiplier − 1) streak pips and the streak part is CLAY_STREAK_POINTS × pips
 *     ÷ the pips of one streak through all 25 clays.
 *
 * 200 needs a perfect quick base, every double and one unbroken streak through every clay.
 */
export const CLAY_REV_DEPTH = 9;
export const CLAY_DOUBLE_POINTS = 2;
export const CLAY_DOUBLES = Math.floor((CLAY_CONFIG.clays - CLAY_CONFIG.singles) / 2);
export const CLAY_STREAK_POINTS = 150 + 50 - 150 - CLAY_DOUBLE_POINTS * CLAY_DOUBLES;
export const CLAY_STREAK_STEP = 5;
/** The most quick credit a run can hold (every clay hit within CLAY_QUICK_FULL_TICKS). */
export const CLAY_QUICK_MAX = CLAY_QUICK_STEPS * CLAY_CONFIG.clays;
export const CLAY_STREAK_TOP = 4;

export interface ClayDepth {
  /** Clays hit in a row now, the best run, and the streak pips earned. */
  streak: number;
  best: number;
  pips: number;
}

/** The multiplier for the `streak`-th clay hit in a row (1-based). */
export function clayStreakMultiplier(streak: number): number {
  if (streak <= 0) return 1;
  return Math.min(CLAY_STREAK_TOP, 1 + Math.floor(streak / CLAY_STREAK_STEP));
}

/** Streak pips of one unbroken run through every clay. */
export const CLAY_STREAK_MAX_PIPS = (() => {
  let pips = 0;
  for (let n = 1; n <= CLAY_CONFIG.clays; n++) pips += clayStreakMultiplier(n) - 1;
  return pips;
})();

function clayStreakHit(dp: ClayDepth): ClayDepth {
  const streak = dp.streak + 1;
  return { streak, best: Math.max(dp.best, streak), pips: dp.pips + clayStreakMultiplier(streak) - 1 };
}

/** The pair (0–6) a clay belongs to, or -1 for the singles. */
export function clayPairOf(clay: number): number {
  return clay < CLAY_CONFIG.singles ? -1 : Math.floor((clay - CLAY_CONFIG.singles) / 2);
}

/** Pairs whose two clays were both hit. */
export function clayDoublesHit(state: { status: readonly number[]; lv?: ClayLevel | undefined; ag?: ClayAgreed | undefined }): number {
  if (state.ag) return state.ag.groups.filter((group) => group.length > 1 && group.every((i) => state.status[i] === CLAY_HIT)).length;
  // A level's groups: a double (or triple) counts when every clay in it was hit.
  if (state.lv) return clayGroupsOf(state).filter((group) => group.every((i) => state.status[i] === CLAY_HIT)).length;
  let n = 0;
  for (let p = 0; p < CLAY_DOUBLES; p++) {
    const a = CLAY_CONFIG.singles + 2 * p;
    if (state.status[a] === CLAY_HIT && state.status[a + 1] === CLAY_HIT) n += 1;
  }
  return n;
}

export interface ClayDepthScore {
  base: number;
  doubles: number;
  streak: number;
  score: number;
}

/** clayRev 9's score: the clayRev 8 base, the doubles and the streak part, 0–200. */
export function clayDepthScore(state: ClayState): ClayDepthScore {
  if (state.lv) return clayLevelDepthScore(state);
  const birdHits = state.birdHits ?? 0;
  // clayRev 12 (Overcharge): the clays hit in the window count once more towards the hits total the base reads (capped at
  // 150 as before); the doubles and streak read the plain total.
  const ocTotal = clampInt(clayScore(state.orangeHits, state.goldHits, birdHits, state.rev, clayEmptyShots(state.shots, state.hits, birdHits)) + ocExtraOf(state), 0, 150);
  const base = clayQuickScore(ocTotal, clayFullQuick(state, CLAY_QUICK_MAX));
  // Both features are paid in proportion to the run's quick credit (clayRev 8's measure), so quick, clean
  // shooting is what reaches the top: a slow perfect run earns little of either.
  // As the quick part, they are also scaled by the clayRev 6 total ÷ 150, so birds and empty shots cut them and
  // mashing on movers (a total of 0) earns none.
  const total = clampInt(clayScore(state.orangeHits, state.goldHits, birdHits, state.rev, clayEmptyShots(state.shots, state.hits, birdHits)), 0, 150);
  const qk = clayFullQuick(state, CLAY_QUICK_MAX);
  const pairs = clayDoublesHit(state);
  const q2 = qk * qk * total;
  const Q2 = CLAY_QUICK_MAX * CLAY_QUICK_MAX * 150;
  const doubles = Math.floor((CLAY_DOUBLE_POINTS * pairs * q2) / Q2);
  const pips = Math.min(state.dp?.pips ?? 0, CLAY_STREAK_MAX_PIPS);
  const streak = Math.floor((CLAY_STREAK_POINTS * pips * pips * q2) / (CLAY_STREAK_MAX_PIPS * CLAY_STREAK_MAX_PIPS * Q2));
  return { base, doubles, streak, score: clampInt(base + doubles + streak, 0, 200) };
}

/**
 * A level's clayRev 10 score: the same three parts and maximums (base 150, doubles 14, streak 36), measured on the
 * level's own clays: the base from clayLevelTotal and its quick part over the level's clays, the doubles' 14 shared by
 * its groups, the streak over one unbroken run through its clays.
 */
function clayLevelDepthScore(state: ClayState): ClayDepthScore {
  const lv = state.lv!;
  const total = clayLevelTotal(state);
  const qkMax = CLAY_QUICK_STEPS * lv.clays;
  const qk = clayFullQuick(state, qkMax);
  // clayRev 12 (Overcharge): the window's clay points in the base's total (the same scale, capped at 150).
  const ocTotal = state.oc ? clayLevelTotal(state, ocExtraOf(state)) : total;
  const quick = Math.floor((CLAY_QUICK_POINTS * qk * ocTotal) / (qkMax * 150));
  const base = clampInt(bandMapTotal(CLAY_QUICK_HIT_MAP, ocTotal) + quick, 0, 150);
  const q2 = qk * qk * total;
  const Q2 = qkMax * qkMax * 150;
  const groups = Math.max(1, lv.groups.length);
  const doubles = Math.floor((CLAY_DOUBLE_POINTS * CLAY_DOUBLES * clayDoublesHit(state) * q2) / (groups * Q2));
  let maxPips = 0;
  for (let n = 1; n <= lv.clays; n++) maxPips += clayStreakMultiplier(n) - 1;
  const pips = Math.min(state.dp?.pips ?? 0, maxPips);
  const streak = Math.floor((CLAY_STREAK_POINTS * pips * pips * q2) / (maxPips * maxPips * Q2));
  return { base, doubles, streak, score: clampInt(base + doubles + streak, 0, 200) };
}

export const clayDepthGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = {
  ...clayTallGame,
  init: (seed) => ({ ...clayQuickGame.init(seed), dp: { streak: 0, best: 0, pips: 0 } }),
};

/* ============== The wider quick window (clayRev 10, 15 Nov 2026) ============== */

/**
 * clayRev 10 (the Speed overhaul, docs/design/game-reviews/speed.md "Pull!"): clayRev 9's play, schedule, doubles,
 * streak and every number, except the quick-hit window: full credit for a clay hit within CLAY_WIDE_FULL_TICKS
 * (0.4 s) of its launch, falling evenly to none at CLAY_WIDE_NONE_TICKS (0.6 s). clayRev 8 and 9 asked for 0.25 s,
 * which meant a hit near the screen's edge. The credit keeps CLAY_QUICK_STEPS steps, so every part's maximum is
 * clayRev 9's; the state adds `qw: 1` (outside the checksum).
 */
export const CLAY_REV_WIDE = 10;
export const CLAY_WIDE_FULL_TICKS = 24;
export const CLAY_WIDE_NONE_TICKS = 36;

/** clayRev 10: one hit's quick credit (0–CLAY_QUICK_STEPS) on the wider window. */
export function clayWideQuickCredit(ticksSinceLaunch: number): number {
  const span = CLAY_WIDE_NONE_TICKS - CLAY_WIDE_FULL_TICKS;
  return clampInt(Math.floor(((CLAY_WIDE_NONE_TICKS - ticksSinceLaunch) * CLAY_QUICK_STEPS) / span), 0, CLAY_QUICK_STEPS);
}

export const clayWideGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = {
  ...clayDepthGame,
  init: (seed) => ({ ...clayDepthGame.init(seed), qw: 1 }),
};

/* ============ The quick part's full line (clayRev 11, D3, 22 Nov 2026) ============ */

/**
 * clayRev 11 (the polish plan's D3, plan section 8.2: "the quick-hit part's full line set from the best human-limited
 * run"): clayRev 10's play, schedule, window and every part's maximum, except where the quick credit counts in full:
 * from CLAY_FULL_QUICK_PCT of the most a run can hold (every clay within 0.4 s of its launch), the line the realistic
 * elite held to the human limits (0.25 s to react, 0.15 s to move) reaches on its better runs (measured on 100 Normal
 * deals: median 83 %, best tenth 91 %). The quick part, the doubles and the streak all read that credit, so a clean,
 * quick run at the human limits can reach 200. The state adds `qf: 1` (outside the checksum).
 */
export const CLAY_REV_FULL = 11;
export const CLAY_FULL_QUICK_PCT = 85;

/** A run's quick credit as its score reads it (0–`max`): clayRev 11 counts it in full from CLAY_FULL_QUICK_PCT of `max`. */
export function clayFullQuick(state: Pick<ClayState, "qk" | "qf" | "lv">, max: number): number {
  const qk = clampInt(state.qk ?? 0, 0, max);
  // A D3 level's own line (ClayLevel.quickFullPct), else Normal's.
  const own = state.lv?.quickFullPct;
  const pct = typeof own === "number" && own >= 30 && own <= 100 ? own : CLAY_FULL_QUICK_PCT;
  return state.qf ? Math.min(max, Math.floor((qk * 100) / pct)) : qk;
}

export const clayFullGame: ArcadeGame<ClayState, ArcadeInputEvent | null> = {
  ...clayWideGame,
  init: (seed) => ({ ...clayWideGame.init(seed), qf: 1 }),
};

/** A level's clay schedule: the level's singles then groups across the minute, its golds spread through the run. */
function buildLevelSchedule(seed: number, lv: ClayLevel): { rng: number; schedule: ClaySchedule } {
  const c = CLAY_CONFIG;
  let rng = seed | 0;
  const draw = (bound: number): number => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const launch: number[] = [];
  const side: number[] = [];
  const sideStart = draw(2);
  const lastGroupAt = CLAY_RUN_TICKS - 200;
  const singleGap = lv.groups.length ? Math.min(c.singleGapTicks, Math.floor(1500 / Math.max(1, lv.singles))) : Math.floor((lastGroupAt - c.firstLaunchTick) / Math.max(1, lv.singles));
  for (let i = 0; i < lv.singles; i++) {
    launch.push(c.firstLaunchTick + i * singleGap + draw(c.singleJitterTicks));
    side.push((sideStart + i) & 1);
  }
  const firstGroup = c.firstLaunchTick + lv.singles * singleGap + 145;
  const groupGap = lv.groups.length ? Math.floor((lastGroupAt - firstGroup) / lv.groups.length) : 0;
  lv.groups.forEach((size, g) => {
    const t = firstGroup + g * groupGap + draw(c.pairJitterTicks);
    const s0 = draw(2);
    for (let k = 0; k < size; k++) {
      launch.push(k === 0 ? t : launch[launch.length - 1]! + c.pairOffsetMin + draw(c.pairOffsetSpan));
      side.push(k % 2 === 0 ? s0 : 1 - s0);
    }
  });
  const n = lv.clays;
  const kind = new Array<number>(n).fill(CLAY_KIND_ORANGE);
  // Golds: one in each of `golds` even bands of the run (never the first two clays).
  for (let g = 0; g < lv.golds; g++) {
    const lo = Math.max(2, Math.floor((g * n) / lv.golds));
    const hi = Math.max(lo, Math.floor(((g + 1) * n) / lv.golds) - 1);
    kind[lo + draw(hi - lo + 1)] = CLAY_KIND_GOLD;
  }
  const middle = new Array<boolean>(n).fill(false);
  const orange: number[] = [];
  for (let i = 0; i < n; i++) {
    if (kind[i] === CLAY_KIND_GOLD) middle[i] = true;
    else orange.push(i);
  }
  const middleCount = Math.round((c.middleClays * n) / c.clays);
  for (let k = lv.golds; k < middleCount && orange.length; k++) middle[orange.splice(draw(orange.length), 1)[0]!] = true;
  const launchY: number[] = [];
  const vx: number[] = [];
  const vy: number[] = [];
  const pct = lv.speedPct;
  for (let i = 0; i < n; i++) {
    const gold = kind[i] === CLAY_KIND_GOLD;
    const hardFlat = gold && draw(2) === 0;
    const y0 = middle[i] ? c.middleYMin + draw(c.middleYSpan) : c.lowerYMin + draw(c.lowerYSpan);
    launchY.push(y0);
    const fits = (speed: number, angle: number): [number, number] | null => {
      const h = (speed * icos(angle)) >> 14;
      const hx = side[i] === 0 ? h : -h;
      const hy = -((speed * isin(angle)) >> 14);
      const f = clayFlight(side[i]!, y0, hx, hy);
      return f.coverage >= c.minCoverage && f.ticks >= c.minOnScreenTicks ? [hx, hy] : null;
    };
    let found: [number, number] | null = null;
    for (let tries = 0; tries < c.rerollTries && !found; tries++) {
      const speed = Math.floor(((gold ? c.goldSpeedMin + draw(c.goldSpeedSpan) : c.orangeSpeedMin + draw(c.orangeSpeedSpan)) * pct) / 100);
      const angle = hardFlat
        ? c.goldFlatAngleMin + draw(c.goldFlatAngleSpan)
        : gold
          ? c.goldSteepAngleMin + draw(c.goldSteepAngleSpan)
          : c.orangeAngleMin + draw(c.orangeAngleSpan);
      found = fits(speed, angle);
    }
    const top = Math.floor(((gold ? c.goldSpeedMin + c.goldSpeedSpan : c.orangeSpeedMin + c.orangeSpeedSpan) * pct) / 100);
    const offset = draw(c.scanAngleCount);
    for (let speed = top; speed >= c.rerollSpeedFloor && !found; speed -= c.rerollSpeedStep) {
      for (let k = 0; k < c.scanAngleCount && !found; k++) {
        found = fits(speed, c.scanAngleMin + ((offset + k) % c.scanAngleCount) * c.rerollAngleStep);
      }
    }
    const [hx, hy] = found ?? fits(c.rerollSpeedFloor, 8192) ?? [side[i] === 0 ? 900 : -900, -900];
    vx.push(hx);
    vy.push(hy);
  }
  return { rng, schedule: { launch, side, kind, launchY, vx, vy } };
}

function initLevel(seed: number, lv: ClayLevel): ClayState {
  // clayRev 10's start (the wider quick window, the depth parts, the tall sky) on the level's clays and birds.
  const wide = clayWideGame.init(seed);
  const built = buildLevelSchedule(seed, lv);
  const n = lv.clays;
  const birds = buildBirdScheduleV3(built.rng, lv.birds, lv.birds, lv.overlap);
  const count = birds.schedule.launch.length;
  return {
    ...wide,
    lv: { ...lv, groups: [...lv.groups] },
    rng: birds.rng,
    schedule: built.schedule,
    x: new Array(n).fill(0),
    y: new Array(n).fill(0),
    vy: new Array(n).fill(0),
    status: new Array(n).fill(CLAY_WAITING),
    doneTick: new Array(n).fill(0),
    birds: birds.schedule,
    birdX: new Array(count).fill(0),
    birdY: new Array(count).fill(0),
    birdStatus: new Array(count).fill(CLAY_BIRD_WAITING),
    birdDoneTick: new Array(count).fill(0),
    birdNext: 0,
    birdHits: 0,
  };
}

const levelGames = new Map<string, ArcadeGame<ClayState, ArcadeInputEvent | null>>();
/** clayRev 10 at a level (the puzzle's `pullLevel`). */
export function clayLevelGame(lv: ClayLevel, full = false): ArcadeGame<ClayState, ArcadeInputEvent | null> {
  const key = `${full ? "f:" : ""}${JSON.stringify(lv)}`;
  let game = levelGames.get(key);
  if (!game) {
    // clayRev 11's level deals (`full`): the quick credit's full line too.
    game = { ...clayWideGame, init: (seed) => (full ? { ...initLevel(seed, lv), qf: 1 as const } : initLevel(seed, lv)) };
    levelGames.set(key, game);
  }
  return game;
}

/* ================= Overcharge (clayRev 12, stage 12 O4, 4 Dec 2026) ================= */

/**
 * clayRev 12 (docs/stage12/overcharge-pull-bonk.md, stage 12 O4): rooms deal it at every level; clayRev 11's play, schedule and
 * parts exactly, with one seeded 8 s window (overcharge.ts, from the room seed) in which every clay hit counts twice
 * towards the hits total the base part reads (its points, 5 an orange clay and 10 a gold one; the base still capped at
 * 150). The doubles and the streak are unchanged. States add `oc` and `ocExtra`, folded into the checksum last.
 */
export const CLAY_REV_OC = 12;

/** The core units a Pull! run counts for Overcharge: the points of the clays hit (never falls). */
export function clayOcUnits(state: Pick<ClayState, "orangeHits" | "goldHits">): number {
  return state.orangeHits * CLAY_CONFIG.orangePoints + state.goldHits * CLAY_CONFIG.goldPoints;
}

const clayOcGames = new Map<string, ArcadeGame<ClayState, ArcadeInputEvent | null>>();
/** clayRev 12's game: clayRev 11's (Normal or the level's) with the seed's window. */
export function clayOcGame(level: ClayLevel | null): ArcadeGame<ClayState, ArcadeInputEvent | null> {
  const key = level ? JSON.stringify(level) : "normal";
  let game = clayOcGames.get(key);
  if (!game) clayOcGames.set(key, (game = withOvercharge(level ? clayLevelGame(level, true) : clayFullGame, clayOcUnits)));
  return game;
}

/** The words for the clay points an Overcharge window added (empty with no window). */
export function clayOcText(state: { oc?: OcWindow; ocExtra?: number }): string {
  return state.oc ? ` (${ocExtraOf(state)} clay points more in Overcharge)` : "";
}

/* ================= The double barrel (clayRev 13, the Speed redesign, 14 Dec 2026) ================= */

/**
 * clayRev 13 (Joe's Speed gallery #718, agreed 14 Dec 2026): clayRev 12's game (its schedule, levels, parts, birds and
 * Overcharge window) shot with a double-barrelled gun: two shells, a shot spends one, and with both spent a shot does
 * nothing (the hammer falls on an empty chamber, counted as `dry`) until the player reloads (input kind
 * CLAY_INPUT_RELOAD, the swipe down on the gun): CLAY_RELOAD_TICKS (0.6 s) later both barrels are loaded again; a
 * reload with both loaded, or while reloading, does nothing. The shells replace the spray penalty: empty shots cost
 * nothing on clayRev 13 (two shots a reload already bound them). A bird hit still costs 10. States add `sh` (shells
 * loaded), `rl` (the tick the reload finishes, -1 for none) and `dry`, all from the input log.
 */
export const CLAY_REV_BARREL = 13;
export const CLAY_INPUT_RELOAD = 12;
export const CLAY_SHELLS = 2;
export const CLAY_RELOAD_TICKS = 36;

export interface ClayBarrel {
  /** Shells loaded, 0–2. */
  sh: number;
  /** The tick the reload in progress finishes, or -1. */
  rl: number;
  /** Shots with both barrels spent (the empty chamber's click). */
  dry: number;
}

/** A clayRev 13 state's barrels (a full gun before any input; never on older revisions). */
export function clayBarrelOf(state: object): ClayBarrel | null {
  const s = state as Partial<ClayBarrel>;
  return typeof s.sh === "number" ? { sh: s.sh, rl: s.rl ?? -1, dry: s.dry ?? 0 } : null;
}

/** Three clays launching within this many ticks are one group in the air (a triple). */
export const CLAY_V13_GROUP_TICKS = 120;
/** A group's third clay launches at least this long after the one before it: time to shoot, reload (0.6 s) and aim. */
export const CLAY_V13_THIRD_GAP_TICKS = 48;

/**
 * clayRev 13's launches: the schedule as dealt, except that a third clay in the air (three launching within
 * CLAY_V13_GROUP_TICKS, Expert's triples) waits until CLAY_V13_THIRD_GAP_TICKS after the clay before it, so a person at
 * the human limits can shoot two, reload and take the third. Pairs and singles are untouched; the order never changes.
 */
export function clayBarrelLaunches(launch: readonly number[]): number[] {
  const out = [...launch];
  for (let i = 2; i < out.length; i++)
    if (out[i]! - out[i - 2]! < CLAY_V13_GROUP_TICKS) out[i] = Math.max(out[i]!, out[i - 1]! + CLAY_V13_THIRD_GAP_TICKS);
  return out;
}

const clayBarrelGames = new Map<string, ArcadeGame<ClayState, ArcadeInputEvent | null>>();
/** clayRev 13's game: clayRev 12's (Normal or the level's) with two shells and the reload. */
export function clayBarrelGame(level: ClayLevel | null): ArcadeGame<ClayState, ArcadeInputEvent | null> {
  const key = level ? JSON.stringify(level) : "normal";
  let game = clayBarrelGames.get(key);
  if (game) return game;
  const base = clayOcGame(level);
  const shot = (base.inputRanges ?? CLAY_INPUT_RANGES).find((r) => r.k === CLAY_INPUT_SHOT);
  game = {
    ...base,
    init: (seed) => {
      const s0 = base.init(seed);
      return { ...s0, schedule: { ...s0.schedule, launch: clayBarrelLaunches(s0.schedule.launch) }, sh: CLAY_SHELLS, rl: -1, dry: 0 } as ClayState;
    },
    step: (state, input) => {
      if (base.isOver(state)) return state;
      const b = clayBarrelOf(state) ?? { sh: CLAY_SHELLS, rl: -1, dry: 0 };
      const tick = state.tick + 1;
      let { sh, rl, dry } = b;
      if (rl >= 0 && tick >= rl) {
        sh = CLAY_SHELLS;
        rl = -1;
      }
      let pass: ArcadeInputEvent | null = input;
      if (input?.k === CLAY_INPUT_RELOAD) {
        if (rl < 0 && sh < CLAY_SHELLS) rl = tick + CLAY_RELOAD_TICKS;
        pass = null;
      } else if (input?.k === CLAY_INPUT_SHOT) {
        if (sh <= 0 || rl >= 0) {
          dry++;
          pass = null;
        } else sh--;
      }
      return { ...base.step(state, pass), sh, rl, dry } as ClayState;
    },
    // Empty shots cost nothing on clayRev 13: the score reads the shots as the hits (and birds) they made.
    score: (state) => base.score({ ...state, shots: Math.min(state.shots, state.hits + (state.birdHits ?? 0)) }),
    inputRanges: [...(shot ? [shot] : []), inputRange(CLAY_INPUT_RELOAD, [0, 0])],
  };
  clayBarrelGames.set(key, game);
  return game;
}

/* ================= The agreed gameplay (clayRev 14, 22 Dec 2026) ================= */

/**
 * clayRev 14 (docs/gameplay/games/clayshoot.md): clayRev 13's gun and birds under the same sky, with the singles, pairs
 * and triples mixed through the minute, no gold clays, and no streak, pair bonus or Overcharge. Every clay's reaction
 * window is fixed when the schedule is built: nothing the player does moves it. Both clays of a pair share one, counted
 * from the later launch, so either can be shot first. The score is 150 for the share of clays hit, 30 for the mean
 * reaction credit over every clay (a clay not hit counts 0) and 20 for accuracy. States add `ag`, `sh`, `rl` and `dry`.
 */
export const CLAY_REV_AGREED = 14;

/**
 * clayRev 15 (24 Dec 2026): clayRev 14 with bigger clays and gulls, so the drawn ones can be nearer the signed pictures'
 * and still be exactly what a shot is judged against. What is measured from a clay's edge keeps its distance: how far off
 * the side it launches, how far past it is gone, and the height between a pair kept apart. Nothing else changes.
 */
export const CLAY_REV_BODY = 15;
export const CLAY_BODY: ClayBody = { r: 32, rx: 39, ry: 23 };

/** clayRev 14's rules: its own stamp and clayRev 15's. */
export function clayIsAgreed(rev?: number | null): boolean {
  return rev === CLAY_REV_AGREED || rev === CLAY_REV_BODY;
}
/** How much further a clay's edge is from its middle than before clayRev 15, px. */
function clayWider(body?: ClayBody): number {
  return body ? body.r - CLAY_CONFIG.orangeHitRadius : 0;
}

/** Trial values, for tuning. Ticks are sixtieths of a second. */
export const CLAY_AGREED = {
  hits: 150,
  quick: 30,
  accuracy: 20,
  /** Off the accuracy points: a shot that hits nothing or a pull on an empty gun, and a bird. */
  offCost: 4,
  birdCost: 8,
  /** Full reaction credit up to this long after a single's launch, a pair's later launch, a triple's third launch. */
  singleFullTicks: 30,
  pairFullTicks: 38,
  thirdFullTicks: 30,
  /** From there the credit falls evenly to nothing over this long. */
  fadeTicks: 24,
  /** A person's pace, which the schedule leaves room for: to react, between two shots. */
  reactTicks: 20,
  moveTicks: 12,
  /**
   * Between two groups: straight on with the shell left (reloading there costs credit), just time to reload, or longer,
   * never past `longestGap`.
   */
  quickGap: [20, 30],
  longestGap: 360,
  tightSpare: [0, 14],
  quickPct: 30,
  tightPct: 20,
  /** A triple's third clay leaves this long after its second. */
  thirdGap: [50, 62],
  firstLaunch: [75, 98],
  /** The last launch leaves at least this long before the end. */
  lastSpare: 170,
} as const;

/** Normal: 25 clays, 11 singles and seven pairs. The levels' own are PULL_AGREED_LEVELS (levels/speedLevels.ts). */
export const CLAY_AGREED_NORMAL: ClayLevel & { fly: ClayFly } = {
  clays: 25,
  singles: 11,
  groups: [2, 2, 2, 2, 2, 2, 2],
  golds: 0,
  birds: 15,
  speedPct: 100,
  overlap: false,
  fly: { offset: 10, offsetSpan: 19, cross: false, heightGap: 0 },
};

/** Ticks of flight, from its launch, in which a clay can be seen and tapped: [from, to), 8 px inside the sky's edges. */
export function clayTallFlight(side: number, launchY: number, vx: number, vy0: number, body?: ClayBody): { from: number; to: number; coverage: number } {
  const c = CLAY_CONFIG;
  const inset = c.launchInset + clayWider(body);
  let x = (side === 0 ? -inset : c.worldW + inset) * 256;
  let y = launchY * 256;
  let vy = vy0;
  let from = -1;
  const edge = 8 * 256;
  const gravity = clayGravity({ worldH: CLAY_TALL_H });
  for (let t = 0; t < 1200; t++) {
    x += vx;
    vy += gravity;
    y += vy;
    const seen = x >= edge && x <= c.worldW * 256 - edge && y >= edge && y <= CLAY_TALL_H * 256 - edge;
    if (seen && from < 0) from = t;
    if ((!seen && from >= 0) || (from < 0 && t > 40)) {
      const at = Math.max(0, Math.min(c.worldW, x >> 8));
      return { from, to: t, coverage: from < 0 ? 0 : side === 0 ? at : c.worldW - at };
    }
  }
  return { from: -1, to: 0, coverage: 0 };
}

function buildAgreedClays(seed: number, lv: ClayLevel, body?: ClayBody): { rng: number; schedule: ClaySchedule; groups: number[][] } {
  const c = CLAY_CONFIG;
  const A = CLAY_AGREED;
  const fly = lv.fly ?? CLAY_AGREED_NORMAL.fly;
  // clayRev 15: a pair kept apart in height stays as far apart edge to edge.
  const apart = fly.heightGap ? fly.heightGap + 2 * clayWider(body) : 0;
  let rng = seed | 0;
  const draw = (bound: number): number => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const between = ([lo, hi]: readonly [number, number]) => lo + draw(hi - lo + 1);

  // The order: singles and groups mixed, a single first where the level has one.
  const sizes = [...new Array<number>(lv.singles).fill(1), ...lv.groups];
  for (let i = sizes.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [sizes[i], sizes[j]] = [sizes[j]!, sizes[i]!];
  }
  const single = sizes.indexOf(1);
  if (single > 0) [sizes[0], sizes[single]] = [sizes[single]!, sizes[0]!];

  // Within a group, then the gaps: `shells` is what a person who reloads only for what is shown next has left.
  const inside = sizes.map((size) => Array.from({ length: size - 1 }, (_, k) => (k === 0 ? fly.offset + draw(fly.offsetSpan) : between(A.thirdGap))));
  const gaps: number[] = [between(A.firstLaunch)];
  const open: number[] = [];
  let shells: number = CLAY_SHELLS;
  for (let g = 1; g < sizes.length; g++) {
    const full = shells === CLAY_SHELLS;
    shells = sizes[g - 1] === 3 ? CLAY_SHELLS - 1 : shells - sizes[g - 1]!;
    const reload = shells < Math.min(CLAY_SHELLS, sizes[g]!);
    if (reload) shells = CLAY_SHELLS;
    const done = A.reactTicks + (sizes[g - 1] === 2 ? A.moveTicks : 0);
    const need = done + CLAY_RELOAD_TICKS - A.moveTicks;
    const roll = draw(100);
    if (!reload && full && sizes[g - 1] === 1 && roll < A.quickPct) gaps.push(between(A.quickGap));
    else {
      gaps.push(need + between(A.tightSpare));
      if (roll >= A.quickPct + A.tightPct || draw(2) === 0) open.push(g);
    }
  }
  if (!open.length) open.push(sizes.length - 1);
  const used = gaps.reduce((a, b) => a + b, 0) + inside.flat().reduce((a, b) => a + b, 0);
  let spare = Math.max(0, CLAY_RUN_TICKS - A.lastSpare - used);
  const give = (g: number, ticks: number) => {
    const add = Math.max(0, Math.min(spare, ticks, A.longestGap - gaps[g]!));
    gaps[g] = gaps[g]! + add;
    spare -= add;
  };
  const weights = open.map(() => 2 + draw(4));
  const share = Math.floor(spare / weights.reduce((a, b) => a + b, 0));
  open.forEach((g, k) => give(g, share * weights[k]!));
  // What the longest gap turned away goes to the open gaps with room, then to one tight gap after another.
  const tight = gaps.map((_, g) => g).filter((g) => g > 0 && !open.includes(g) && gaps[g]! > A.quickGap[1]);
  while (spare > 0) {
    const room = open.filter((g) => gaps[g]! < A.longestGap);
    if (room.length) give(room[draw(room.length)]!, 20 + draw(40));
    else if (tight.length) open.push(tight.splice(draw(tight.length), 1)[0]!);
    else break;
  }

  const launch: number[] = [];
  const side: number[] = [];
  const full: number[] = [];
  const groups: number[][] = [];
  const launchY: number[] = [];
  const vx: number[] = [];
  const vy: number[] = [];
  let t = 0;
  sizes.forEach((size, g) => {
    t += gaps[g]!;
    const at = [t];
    for (const step of inside[g]!) at.push((t += step));
    const s0 = draw(2);
    const pairEnd = at[1] ?? 0;
    const group: number[] = [];
    let y0 = -1;
    for (let k = 0; k < size; k++) {
      const from = k === 1 ? (fly.cross || draw(3) > 0 ? 1 - s0 : s0) : k === 2 ? draw(2) : s0;
      const until = size === 1 ? at[0]! + A.singleFullTicks : k === 2 ? at[2]! + A.thirdFullTicks : pairEnd + A.pairFullTicks;
      // It must be there to hit, whichever of a pair is shot first, for all of a person's pace and some more.
      const need = until - at[k]!;
      let found: [number, number, number] | null = null;
      let best = -1;
      for (let tries = 0; tries < 160 && best < need; tries++) {
        // After 80 tries the clay flies slower, a step at a time, so that one always fits.
        const slow = Math.max(40, 100 - Math.max(0, tries - 80));
        const raw = draw(2) === 0 ? c.middleYMin + draw(c.middleYSpan) : c.lowerYMin + draw(c.lowerYSpan);
        const y = stretch(raw);
        const speed = Math.floor(((c.orangeSpeedMin + draw(c.orangeSpeedSpan)) * lv.speedPct * slow) / 10_000);
        const angle = c.orangeAngleMin + draw(c.orangeAngleSpan);
        if (k === 1 && Math.abs(y - y0) < apart) continue;
        const h = (speed * icos(angle)) >> 14;
        const hx = from === 0 ? h : -h;
        const hy = stretch(-((speed * isin(angle)) >> 14));
        const f = clayTallFlight(from, y, hx, hy, body);
        if (f.from < 0 || f.from > 12 || f.coverage < c.minCoverage) continue;
        if (f.to > best) {
          best = f.to;
          found = [y, hx, hy];
        }
      }
      const [y, hx, hy] = found ?? [stretch(300), from === 0 ? 900 : -900, stretch(-1500)];
      if (k === 0) y0 = y;
      group.push(launch.length);
      launch.push(at[k]!);
      side.push(from);
      full.push(until);
      launchY.push(y);
      vx.push(hx);
      vy.push(hy);
    }
    groups.push(group);
  });
  return { rng, groups, schedule: { launch, side, kind: new Array<number>(launch.length).fill(CLAY_KIND_ORANGE), launchY, vx, vy, full } };
}

/** clayRev 14: shots that hit nothing, pulls on an empty gun included (never one during a reload). */
export function clayOffShots(state: ClayState): number {
  return clayEmptyShots(state.shots, state.hits, state.birdHits ?? 0) + (clayBarrelOf(state)?.dry ?? 0);
}

/** clayRev 14: a hit's reaction credit in ticks, 0 to CLAY_AGREED.fadeTicks, at `tick` on a clay full until `full`. */
export function clayAgreedCredit(tick: number, full: number): number {
  return clampInt(full + CLAY_AGREED.fadeTicks - tick, 0, CLAY_AGREED.fadeTicks);
}

/** clayRev 14: the score's parts (whole points that add up to it; only the total is rounded). */
export function clayAgreedScore(state: ClayState): { hits: number; quick: number; accuracy: number; score: number } {
  const A = CLAY_AGREED;
  // The level pace's second lap, Easy only: `spare` clays may get away and the rest pay the clays' points in full.
  // The quick points still run over every clay, so a clay let go always costs something.
  const all = state.status.length;
  const n = Math.max(1, all - (state.lv?.spare ?? 0));
  const h = Math.min(state.hits, n);
  if (!h) return { hits: 0, quick: 0, accuracy: 0, score: 0 };
  const round = (num: number, den: number) => Math.floor((2 * num + den) / (2 * den));
  const accuracy = Math.max(0, A.accuracy - A.offCost * clayOffShots(state) - A.birdCost * (state.birdHits ?? 0));
  const flown = round(A.hits * h * A.fadeTicks * all + A.quick * (state.ag?.quick ?? 0) * n, n * A.fadeTicks * all);
  const hits = Math.min(flown, round(A.hits * h, n));
  return { hits, quick: flown - hits, accuracy, score: flown + accuracy };
}

function agreedChecks(state: ClayState): number[] {
  if (!state.ag) return [];
  const b = clayBarrelOf(state);
  return [state.ag.quick, b?.sh ?? 0, b?.rl ?? -1, b?.dry ?? 0];
}

/** clayRev 14: the next group to launch, as shown beside the shells: how many, and the side each comes from (0 = left). */
export function clayNextGroup(state: Pick<ClayState, "ag" | "next" | "schedule">): { size: number; sides: number[] } | null {
  const group = state.ag?.groups.find((g) => g[0]! >= state.next);
  return group ? { size: group.length, sides: group.map((i) => state.schedule.side[i]!) } : null;
}

const clayAgreedGames = new Map<string, ArcadeGame<ClayState, ArcadeInputEvent | null>>();
export function clayAgreedGame(level: ClayLevel | null, body?: ClayBody): ArcadeGame<ClayState, ArcadeInputEvent | null> {
  const key = `${level ? JSON.stringify(level) : "normal"}${body ? `:${body.r},${body.rx},${body.ry}` : ""}`;
  let game = clayAgreedGames.get(key);
  if (game) return game;
  const lv = level ?? CLAY_AGREED_NORMAL;
  game = {
    ...clayTallGame,
    init: (seed) => {
      const base = init(seed);
      const built = buildAgreedClays(seed, lv, body);
      const birds = buildBirdScheduleV3(built.rng, lv.birds, lv.birds, lv.overlap);
      const n = built.schedule.launch.length;
      const count = birds.schedule.launch.length;
      return {
        ...base,
        ...(level ? { lv: { ...level, groups: [...level.groups] } } : {}),
        rev: CLAY_REV_TALL,
        rng: birds.rng,
        schedule: built.schedule,
        x: new Array(n).fill(0),
        y: new Array(n).fill(0),
        vy: new Array(n).fill(0),
        status: new Array(n).fill(CLAY_WAITING),
        doneTick: new Array(n).fill(0),
        birds: { ...birds.schedule, launchY: birds.schedule.launchY.map(stretch), vy: birds.schedule.vy.map(stretch) },
        birdX: new Array(count).fill(0),
        birdY: new Array(count).fill(0),
        birdStatus: new Array(count).fill(CLAY_BIRD_WAITING),
        birdDoneTick: new Array(count).fill(0),
        birdNext: 0,
        birdHits: 0,
        worldH: CLAY_TALL_H,
        ag: { groups: built.groups, quick: 0 },
        ...(body ? { body: { ...body } } : {}),
        sh: CLAY_SHELLS,
        rl: -1,
        dry: 0,
      } as ClayState;
    },
    step: (state, input) => {
      if (isOver(state)) return state;
      const tick = state.tick + 1;
      let { sh, rl, dry } = clayBarrelOf(state)!;
      if (rl >= 0 && tick >= rl) {
        sh = CLAY_SHELLS;
        rl = -1;
      }
      let pass: ArcadeInputEvent | null = null;
      if (input?.k === CLAY_INPUT_RELOAD) {
        if (rl < 0 && sh < CLAY_SHELLS) rl = tick + CLAY_RELOAD_TICKS;
      } else if (input?.k === CLAY_INPUT_SHOT && rl < 0) {
        if (sh > 0) {
          sh--;
          pass = input;
        } else dry++;
      }
      const next = step(state, pass);
      let ag = state.ag!;
      if (next.hits > state.hits) {
        const hit = next.status.findIndex((st, i) => st === CLAY_HIT && state.status[i] !== CLAY_HIT);
        ag = { ...ag, quick: ag.quick + clayAgreedCredit(tick, state.schedule.full![hit]!) };
      }
      return { ...next, ag, sh, rl, dry } as ClayState;
    },
    inputRanges: [...CLAY_TALL_INPUT_RANGES, inputRange(CLAY_INPUT_RELOAD, [0, 0])],
  };
  clayAgreedGames.set(key, game);
  return game;
}
