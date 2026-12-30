/**
 * Top Bins, freekickRev 8 (comebacks build 2, 18 Dec 2026; the signed gallery docs/mockups/retired-return-dec-2026/
 * freekick, design.md): ten free kicks in 90 s, the drawn line the whole path, a keeper who reads your last goals and
 * a short pass to a runner. Rev 1 to 7 rounds replay and score exactly as before (freekick.ts); this module is only
 * ever reached through `freekickGameFor(8, level)`.
 *
 * World: millimetres, integers only (rule 1). x across (goal centre 0, + right as the camera sees it), y up (ground 0),
 * z out from the goal line toward the ball (goal line z 0, the ball at z = its distance). 60 ticks a second.
 *
 * The whole run is dealt at init from the seed and the level (fk8Plan): each kick's spot, the wall (3 to 5 players
 * 9.15 m out, covering the near post), whether it jumps (and on Hard one late jumper), the hoop's corner, the wind
 * (Expert), the runner's meeting spot for the short pass. Nothing random after init.
 *
 * Input (one event per action, on the tick it is applied):
 *  - FK8_INPUT_MODE (a = 0 direct, 1 short pass): before the strike. The pass squares the ball to the runner (30
 *    ticks) and a gold ring closes on him over the level's ring time; the strike counts only within the level's window
 *    of his meeting the ring, from his spot. Back to direct puts the ball back on the spot.
 *  - FK8_INPUT_SHOT (the drawn line, sampled at release): a = where it crosses the goal line, cm across; b = cm up;
 *    c = the line's bend, cm at its middle (+ bends right); d = its length against the ideal, permille. A bend of at
 *    least FK8_BENT_CM is a curler (lofted over the wall), a straighter line a low drive. Length sets the height:
 *    every permille off the ideal moves the crossing 3 mm; under 700 the ball dies short.
 *
 * Every outcome is decided at the strike from integers (fk8Resolve) and played out tick by tick: the ball's path is a
 * function of the tick (fk8BallAt), the wall's jump of the ticks since the strike, the keeper's slide of the same.
 *
 * Score (FREEKICK_V8_STD_SPEC, 200): Goals 100 (straight line, full at 8), Top bins 40 (10 a goal through the hoop, up
 * to 4), Under the wall 20 (5 a goal driven under a jumping wall, up to 4), Pass and strike 25 (5 a goal from a timed
 * first-time strike, up to 5), Five in a row 15 (once). A feature goal also counts in Goals.
 *
 * freekickRev 9 (22 Dec 2026, the agreed gameplay, docs/gameplay/games/freekick.md) runs on the same pitch, controls and
 * flight. What changes: each goal is 16 and a goal into either top corner adds 10, for the first four (160 + 40); both
 * upper corners hold a target on every kick; nothing is paid for how a goal was struck or for a run of them. The keeper
 * reads the side of your last shots that reached the goal line, scored or not. Normal brings in the wind, a late jumper
 * and a defender closing the runner; Hard and Expert take the kicks from wider and further out. A kick already struck when
 * time runs out is played out and counts.
 *
 * freekickRev 10 (23 Dec 2026, natural controls, the same page) keeps rev 9's kicks, walls, pass and scoring. The player
 * flicks through the ball (FK8_INPUT_FLICK) in place of drawing the path; the ball flies on gravity, drag and spin and the
 * keeper dives for it, a tick at a time (freekickV10.ts): the body you see him throw is what saves. The finger going down
 * starts the number 10's run-up (FK8_INPUT_RUN), which changes nothing about the shot.
 *
 * freekickRev 11 (sports feel, 30 Dec 2026) keeps all of rev 10 but the hand: the player draws the shot (FK8_INPUT_LINE) and
 * the ball goes where the line ends (freekickV11.ts). As the finger lifts the number 10 takes his run-up (FK11_RUN ticks)
 * and strikes; on a short pass he is already running, so the lift is the strike. The keeper is quicker and longer.
 */
import { FK10_DIR_MAX, FK10_MISTIMED, FK10_PACK_MAX, FK10_SPEED_MAX, FK10_SPEED_MIN, fk10FlyTick, fk10Launch, fk10Strike, fk10WallLift, type Fk10Fly, type Fk10Strike } from "./freekickV10";
import { FK11_BOW_MAX, FK11_RUN, FK11_X_MAX, FK11_Y_MAX, fk11Shot, type Fk11Line } from "./freekickV11";
import { clampInt, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent, type CanvasSize, type InputRange } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";

export const FREEKICK_REV_8 = 8;
/** The agreed gameplay (22 Dec 2026): what rooms deal. */
export const FREEKICK_REV_9 = 9;
/** Natural controls (23 Dec 2026): flick through the ball; its flight and keeper are freekickV10.ts. */
export const FREEKICK_REV_10 = 10;
/** Sports feel (30 Dec 2026): draw the shot (freekickV11.ts). What rooms deal. */
export const FREEKICK_REV_11 = 11;
export type Fk8Level = "easy" | "normal" | "hard" | "expert";
export const FK8_LEVELS: readonly Fk8Level[] = ["easy", "normal", "hard", "expert"];
export function fk8LevelOf(value: unknown): Fk8Level {
  return value === "easy" || value === "hard" || value === "expert" ? value : "normal";
}

export const FK8_KICKS = 10;
export const FK8_RUN_TICKS = 90 * 60;

/* ------------------------------------------------------------------ the pitch (mm) */

export const FK8_BALL_R = 110;
export const FK8_GOAL_HALF_W = 3660;
export const FK8_GOAL_H = 2440;
export const FK8_POST_R = 60;
export const FK8_WALL_DIST = 9150;
export const FK8_WALL_SPACING = 550;
export const FK8_WALL_H = 1850;
/** The wall's jump: up from 10 ticks after the strike, 500 mm at 24 (a late jumper 34), down by 40 (50). */
export const FK8_JUMP_H = 500;
export const FK8_JUMP_FROM = 10;
export const FK8_JUMP_PEAK = 24;
export const FK8_JUMP_TO = 40;
export const FK8_LATE = 10;
/** The ball's speed along the ground, mm a tick (26 m/s). */
export const FK8_SPEED = 433;
/** A line bent this much (cm at its middle) is a curler, lofted over the wall; straighter is a low drive. */
export const FK8_BENT_CM = 40;
export const FK8_LOFT = 1400;
export const FK8_DRIVE_LOFT = 120;
/** The crossing moves 3 mm a permille of length off the ideal; under 700 permille the ball dies short. */
export const FK8_LENGTH_MM = 3;
export const FK8_SHORT = 700;
/** The keeper's reach either side of his body centre (low, and over 1.8 m up). */
export const FK8_REACH_LOW = 950;
export const FK8_REACH_HIGH = 700;
export const FK8_REACH_HIGH_Y = 1800;
/** The short pass: the ball is squared to the runner in this many ticks; his meeting spot is this far across and on. */
export const FK8_SQUARE = 30;
export const FK8_RUNNER_ACROSS = 2500;
export const FK8_RUNNER_ON = 800;

export interface Fk8LevelSettings {
  /** Wall players. */
  wall: number;
  /** Kicks whose wall jumps (Hard and Expert: one late). */
  jumpers: number;
  late: boolean;
  /** The hoop's radius, mm. */
  hoopR: number;
  /** The keeper: ticks before he moves, top speed mm a tick, how far he leans toward your last goals (mm). */
  react: number;
  speed: number;
  lean: number;
  /** How many of your last goals he reads (0: none). */
  reads: number;
  /** Rain: the bend counts this many permille. */
  curlPermille: number;
  /** Wind at the goal line, mm either way (0: still). */
  wind: number;
  /** The pass: the ring closes over this many ticks; the strike counts within this many of his meeting it. */
  ring: number;
  window: number;
  /** Expert: a defender closes the runner (the window above is already the shorter); the keeper feints. */
  defender: boolean;
  feint: boolean;
  /** The spots: distance range, mm. */
  near: number;
  far: number;
  /** How far to either side of the middle a spot can be, mm (freekickRev 9; 5500 before). */
  across?: number;
  /** How far the keeper's gloves can travel, mm (freekickRev 11; FK10_STRETCH before). */
  stretch?: number;
}

export const FK8_LEVEL_SETTINGS: Readonly<Record<Fk8Level, Fk8LevelSettings>> = {
  easy: { wall: 3, jumpers: 4, late: false, hoopR: 650, react: 22, speed: 22, lean: 0, reads: 0, curlPermille: 1000, wind: 0, ring: 84, window: 14, defender: false, feint: false, near: 17000, far: 22000 },
  normal: { wall: 4, jumpers: 4, late: false, hoopR: 550, react: 16, speed: 28, lean: 1200, reads: 1, curlPermille: 1000, wind: 0, ring: 72, window: 10, defender: false, feint: false, near: 18000, far: 25000 },
  hard: { wall: 5, jumpers: 5, late: true, hoopR: 480, react: 14, speed: 32, lean: 1300, reads: 2, curlPermille: 600, wind: 0, ring: 66, window: 8, defender: false, feint: false, near: 19000, far: 26000 },
  expert: { wall: 5, jumpers: 5, late: true, hoopR: 420, react: 13, speed: 34, lean: 1400, reads: 2, curlPermille: 600, wind: 450, ring: 60, window: 6, defender: true, feint: true, near: 20000, far: 27000 },
};

/** freekickRev 9's levels (Trial; Joe tunes these). */
export const FK9_LEVEL_SETTINGS: Readonly<Record<Fk8Level, Fk8LevelSettings>> = {
  easy: { ...FK8_LEVEL_SETTINGS.easy, across: 4500 },
  normal: { ...FK8_LEVEL_SETTINGS.normal, late: true, wind: 200, defender: true, across: 5500 },
  hard: { ...FK8_LEVEL_SETTINGS.hard, wind: 300, defender: true, feint: true, across: 7000 },
  expert: { ...FK8_LEVEL_SETTINGS.expert, across: 8000 },
};
/** freekickRev 10's levels (Trial; Joe tunes these): rev 9's, with the diving keeper's reaction (ticks) and speed (mm a tick). */
export const FK10_LEVEL_SETTINGS: Readonly<Record<Fk8Level, Fk8LevelSettings>> = {
  easy: { ...FK9_LEVEL_SETTINGS.easy, react: 24, speed: 46 },
  normal: { ...FK9_LEVEL_SETTINGS.normal, react: 20, speed: 54 },
  hard: { ...FK9_LEVEL_SETTINGS.hard, react: 17, speed: 60 },
  expert: { ...FK9_LEVEL_SETTINGS.expert, react: 15, speed: 66 },
};
/** freekickRev 11's levels (Trial; Joe tunes these): rev 10's, with a keeper who
 * reaches both corners if he has the time (a drawn shot always goes where it is sent, so pace and the side he is on beat him). */
export const FK11_LEVEL_SETTINGS: Readonly<Record<Fk8Level, Fk8LevelSettings>> = {
  easy: { ...FK9_LEVEL_SETTINGS.easy, react: 24, speed: 58, stretch: 3300 },
  normal: { ...FK9_LEVEL_SETTINGS.normal, react: 20, speed: 70, lean: 600, stretch: 3500 },
  hard: { ...FK9_LEVEL_SETTINGS.hard, react: 17, speed: 75, lean: 600, stretch: 3500 },
  expert: { ...FK9_LEVEL_SETTINGS.expert, react: 15, speed: 76, lean: 600, stretch: 3600 },
};
/** A goal, and a top corner on top of it, for the first few (Trial). */
export const FK9_GOAL_PTS = 16;
export const FK9_CORNER_PTS = 10;
export const FK9_CORNERS = 4;

/** A level's figures on a stamp. */
export function fk8Settings(level: Fk8Level, rev: number = FREEKICK_REV_8): Fk8LevelSettings {
  return (rev >= FREEKICK_REV_11 ? FK11_LEVEL_SETTINGS : rev >= FREEKICK_REV_10 ? FK10_LEVEL_SETTINGS : rev >= FREEKICK_REV_9 ? FK9_LEVEL_SETTINGS : FK8_LEVEL_SETTINGS)[level];
}

/* ------------------------------------------------------------------ the deal */

export interface Fk8Kick {
  /** The spot: across and out from the goal line, mm. */
  bx: number;
  bz: number;
  /** The wall: its centre across and out (mm), its unit direction across (permille of x and z), players. */
  wx: number;
  wz: number;
  ux: number;
  uz: number;
  wallN: number;
  /** 0 stands; 1 jumps; 2 jumps late (Hard and Expert). */
  jump: number;
  /** The hoop's corner (−1 left, +1 right) and radius. */
  hoopSide: number;
  hoopR: number;
  /** Wind at the goal line, mm across. */
  wind: number;
  /** The runner's meeting spot for the short pass. */
  px: number;
  pz: number;
  /** Expert: the keeper's body leans the other way from where he will go (display only). */
  feint: boolean;
  /** freekickRev 9: a target in both upper corners. */
  both?: boolean;
}

export interface Fk8Plan {
  level: Fk8Level;
  kicks: Fk8Kick[];
}

const plans = new Map<string, Fk8Plan>();

function draw(st: { s: number }, bound: number): number {
  const r = rngBelow(st.s, bound);
  st.s = r.state;
  return r.value;
}

/** The run's kicks, dealt from the seed and level (cached; pure). */
export function fk8Plan(seed: number, level: Fk8Level, rev: number = FREEKICK_REV_8): Fk8Plan {
  const both = rev >= FREEKICK_REV_9;
  const key = `${seed | 0}:${level}${both ? ":9" : ""}`;
  const hit = plans.get(key);
  if (hit) return hit;
  const L = fk8Settings(level, rev);
  const span = L.across ?? 5500;
  const st = { s: (seed ^ 0x5f8b1e3d) | 0 };
  // Which kicks' walls jump: a seeded pick of the level's count; on Hard and Expert the first jumper is late.
  const order = Array.from({ length: FK8_KICKS }, (_, i) => i);
  for (let i = FK8_KICKS - 1; i > 0; i--) {
    const j = draw(st, i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const jumps = new Array<number>(FK8_KICKS).fill(0);
  order.slice(0, L.jumpers).forEach((k, i) => (jumps[k] = L.late && i === 0 ? 2 : 1));
  const kicks: Fk8Kick[] = [];
  for (let k = 0; k < FK8_KICKS; k++) {
    const dist = L.near + draw(st, L.far - L.near + 1);
    const across = draw(st, 2 * span + 1) - span;
    const bx = across;
    const bz = isqrt(dist * dist - bx * bx);
    const side = bx > 0 ? 1 : bx < 0 ? -1 : draw(st, 2) ? 1 : -1;
    // The wall stands 9.15 m out on the line from the ball to a point 1.6 m inside the near post.
    const ax = side * 1600;
    const dx = ax - bx;
    const dz = 0 - bz;
    const len = isqrt(dx * dx + dz * dz);
    const wx = bx + Math.trunc((dx * FK8_WALL_DIST) / len);
    const wz = bz + Math.trunc((dz * FK8_WALL_DIST) / len);
    // Across the wall (permille): the line's normal, pointing + x.
    let ux = Math.trunc((-dz * 1000) / len);
    let uz = Math.trunc((dx * 1000) / len);
    if (ux < 0) {
      ux = -ux;
      uz = -uz;
    }
    const hoopSide = draw(st, 2) ? 1 : -1;
    const wind = L.wind ? draw(st, 2 * L.wind + 1) - L.wind : 0;
    // The runner meets the ring across the line from the wall (the open side) and a little on toward goal.
    const gx = 0 - bx;
    const gz = 0 - bz;
    const gl = isqrt(gx * gx + gz * gz);
    const px = bx - side * FK8_RUNNER_ACROSS * 1 + Math.trunc((gx * FK8_RUNNER_ON) / gl);
    const pz = bz + Math.trunc((gz * FK8_RUNNER_ON) / gl);
    const feint = L.feint && draw(st, 2) === 1;
    kicks.push({ bx, bz, wx, wz, ux, uz, wallN: L.wall, jump: jumps[k]!, hoopSide, hoopR: L.hoopR, wind, px, pz, feint, ...(both ? { both } : {}) });
  }
  const plan: Fk8Plan = { level, kicks };
  plans.set(key, plan);
  return plan;
}

/** The hoop's centre on the goal plane (mm); freekickRev 9: the target in the corner asked for. */
export function fk8Hoop(k: Fk8Kick, side: number = k.hoopSide): { x: number; y: number; r: number } {
  return { x: side * (FK8_GOAL_HALF_W - k.hoopR - 40), y: FK8_GOAL_H - k.hoopR - 40, r: k.hoopR };
}

/** The wall's lift (mm) this many ticks after the strike. */
export function fk8WallLift(k: Fk8Kick, t: number, rev: number = FREEKICK_REV_8): number {
  if (rev >= FREEKICK_REV_10) return fk10WallLift(k, t, FK8_LATE);
  if (!k.jump) return 0;
  const d = k.jump === 2 ? FK8_LATE : 0;
  const from = FK8_JUMP_FROM + d;
  const peak = FK8_JUMP_PEAK + d;
  const to = FK8_JUMP_TO + d;
  if (t <= from || t >= to) return 0;
  if (t <= peak) return Math.trunc((FK8_JUMP_H * (t - from)) / (peak - from));
  return Math.trunc((FK8_JUMP_H * (to - t)) / (to - peak));
}

/* ------------------------------------------------------------------ the shot */

export const FK8_OUT_NONE = 0;
export const FK8_OUT_GOAL = 1;
export const FK8_OUT_SAVED = 2;
export const FK8_OUT_WALL = 3;
export const FK8_OUT_WIDE = 4;
export const FK8_OUT_SHORT = 5;
export const FK8_OUT_UNTAKEN = 6;
export const FK8_OUT_MISTIMED = 7;

export interface Fk8Shot {
  /** Where it was struck from (the spot, or the runner's). */
  sx: number;
  sz: number;
  /** The aimed crossing (mm), the bend (mm at the middle, after rain), the loft (mm), the length (permille). */
  tx: number;
  ty: number;
  bend: number;
  loft: number;
  power: number;
  /** Ticks from the strike to the goal line. */
  T: number;
  /** Where it really crosses (with the wind and the length). */
  cx: number;
  cy: number;
  pass: boolean;
}

export interface Fk8Result {
  out: number;
  /** The tick (after the strike) the ball stops: the wall, the keeper's hands, the line or the drop. */
  endT: number;
  /** The keeper: where he starts, where he is at the end (mm across). */
  k0: number;
  k1: number;
  hoop: boolean;
  under: boolean;
}

/** The ball's place `t` ticks after the strike (mm), on the shot's path (the drawn line itself). */
export function fk8BallAt(s: Fk8Shot, t: number): { x: number; y: number; z: number } {
  const T = s.T;
  const tt = clampInt(t, 0, T);
  // Along the straight line from the strike to the crossing, bent sideways (across the line) and lofted.
  const ax = s.sx + Math.trunc(((s.cx - s.sx) * tt) / T);
  const az = s.sz - Math.trunc((s.sz * tt) / T);
  const hump = Math.trunc((4 * tt * (T - tt) * 1000) / (T * T)); // permille, 0 at both ends, 1000 at the middle
  const len = isqrt((s.cx - s.sx) * (s.cx - s.sx) + s.sz * s.sz) || 1;
  // The unit across the line (+ to the right as the striker sees it).
  const nx = Math.trunc((s.sz * 1000) / len);
  const nz = Math.trunc(((s.cx - s.sx) * 1000) / len);
  const side = Math.trunc((s.bend * hump) / 1000);
  const y = FK8_BALL_R + Math.trunc(((s.cy - FK8_BALL_R) * tt) / T) + Math.trunc((s.loft * hump) / 1000);
  return { x: ax + Math.trunc((side * nx) / 1000), y, z: az + Math.trunc((side * nz) / 1000) };
}

/** The shot a drawn line makes from a strike point (pure; the sim, the preview line and the oracle use it). */
export function fk8Shot(k: Fk8Kick, level: Fk8Level, sx: number, sz: number, a: number, b: number, c: number, d: number, pass: boolean, rev: number = FREEKICK_REV_8): Fk8Shot {
  const L = fk8Settings(level, rev);
  const tx = clampInt(a, -450, 450) * 10;
  const ty = clampInt(b, 0, 350) * 10;
  const bentCm = clampInt(c, -300, 300);
  const curler = Math.abs(bentCm) >= FK8_BENT_CM;
  const bend = Math.trunc((bentCm * 10 * L.curlPermille) / 1000);
  const power = clampInt(d, 0, 1600);
  const cx = tx + k.wind;
  const cy = Math.max(FK8_BALL_R, ty + (power - 1000) * FK8_LENGTH_MM);
  const len = isqrt((cx - sx) * (cx - sx) + sz * sz);
  const T = clampInt(Math.ceil(len / FK8_SPEED), 24, 90);
  return { sx, sz, tx, ty, bend, loft: curler ? FK8_LOFT : FK8_DRIVE_LOFT, power, T, cx, cy, pass };
}

/** Where the keeper starts (mm across): toward the side of your last goals, as the level reads them. */
export function fk8KeeperStart(level: Fk8Level, sides: readonly number[], rev: number = FREEKICK_REV_8): number {
  const L = fk8Settings(level, rev);
  if (!L.reads || sides.length === 0) return 0;
  const last = sides[sides.length - 1]!;
  if (L.reads >= 2 && sides.length >= 2) {
    const prev = sides[sides.length - 2]!;
    // Two the same way: the full lean; split: half toward the last.
    return prev === last ? last * L.lean : Math.trunc((last * L.lean) / 2);
  }
  return last * L.lean;
}

/** The keeper's place `t` ticks after the strike, sliding from `k0` toward the crossing. */
export function fk8KeeperAt(level: Fk8Level, s: Fk8Shot, k0: number, t: number, rev: number = FREEKICK_REV_8): number {
  const L = fk8Settings(level, rev);
  const moving = Math.max(0, t - L.react);
  const goal = clampInt(s.cx, -3300, 3300);
  const room = Math.abs(goal - k0);
  const slid = Math.min(room, moving * L.speed);
  return k0 + (goal >= k0 ? slid : -slid);
}

/** The keeper's reach at a crossing height. */
export function fk8Reach(y: number): number {
  return y > FK8_REACH_HIGH_Y ? FK8_REACH_HIGH : FK8_REACH_LOW;
}

/** Decides a shot (pure): the wall, the drop, the frame, the keeper, the hoop. */
export function fk8Resolve(k: Fk8Kick, level: Fk8Level, s: Fk8Shot, sides: readonly number[], rev: number = FREEKICK_REV_8): Fk8Result {
  const k0 = fk8KeeperStart(level, sides, rev);
  const base = { k0, hoop: false, under: false };
  if (s.power < FK8_SHORT) {
    const endT = Math.trunc((s.T * s.power) / 1000);
    return { ...base, out: FK8_OUT_SHORT, endT, k1: fk8KeeperAt(level, s, k0, endT, rev) };
  }
  // The wall: the tick the ball crosses its line (signed distance along the line from the strike to the goal).
  let under = false;
  const wallAlong = (p: { x: number; z: number }) => Math.trunc(((p.x - k.wx) * -k.uz + (p.z - k.wz) * k.ux) / 1000);
  let prev = wallAlong({ x: s.sx, z: s.sz });
  for (let t = 1; t <= s.T; t++) {
    const p = fk8BallAt(s, t);
    const a = wallAlong(p);
    if ((prev > 0) !== (a > 0) || a === 0) {
      const across = Math.trunc(((p.x - k.wx) * k.ux + (p.z - k.wz) * k.uz) / 1000);
      const half = Math.trunc(((k.wallN - 1) * FK8_WALL_SPACING) / 2) + 260;
      if (Math.abs(across) <= half + FK8_BALL_R) {
        const lift = fk8WallLift(k, t);
        const top = FK8_WALL_H + lift;
        if (p.y - FK8_BALL_R < top && p.y + FK8_BALL_R > lift) return { ...base, out: FK8_OUT_WALL, endT: t, k1: fk8KeeperAt(level, s, k0, t, rev) };
        if (p.y + FK8_BALL_R <= lift) under = true;
      }
      break;
    }
    prev = a;
  }
  const k1 = fk8KeeperAt(level, s, k0, s.T, rev);
  if (Math.abs(s.cx) > FK8_GOAL_HALF_W - FK8_BALL_R || s.cy > FK8_GOAL_H - FK8_BALL_R) return { ...base, under: false, out: FK8_OUT_WIDE, endT: s.T, k1 };
  if (Math.abs(s.cx - k1) <= fk8Reach(s.cy)) return { ...base, under: false, out: FK8_OUT_SAVED, endT: s.T, k1 };
  const h = fk8Hoop(k, k.both ? (s.cx >= 0 ? 1 : -1) : k.hoopSide);
  const dx = s.cx - h.x;
  const dy = s.cy - h.y;
  const lim = h.r - FK8_BALL_R;
  const hoop = dx * dx + dy * dy <= lim * lim;
  return { k0, k1, out: FK8_OUT_GOAL, endT: s.T, hoop, under: under && k.jump > 0 };
}

/* ------------------------------------------------------------------ the run */

export const FK8_SETUP = 0;
export const FK8_AIM = 1;
export const FK8_FLIGHT = 2;
export const FK8_SETTLE = 3;
export const FK8_OVER = 4;
export const FK8_SETUP_TICKS = 40;
export const FK8_SETTLE_TICKS = 75;

export const FK8_INPUT_MODE = 7;
export const FK8_INPUT_SHOT = 8;
export const FREEKICK_INPUT_RANGES_V8: readonly InputRange[] = [
  inputRange(FK8_INPUT_MODE, [0, 1]),
  inputRange(FK8_INPUT_SHOT, [-450, 450], [0, 350], [-300, 300], [0, 1600]),
];

/** freekickRev 10: the finger goes down (the run-up starts), and the flick as it lifts (freekickV10.ts says what it means). */
export const FK8_INPUT_RUN = 9;
export const FK8_INPUT_FLICK = 10;
export const FREEKICK_INPUT_RANGES_V10: readonly InputRange[] = [
  inputRange(FK8_INPUT_MODE, [0, 1]),
  inputRange(FK8_INPUT_RUN, [1, 1]),
  inputRange(FK8_INPUT_FLICK, [-FK10_DIR_MAX, FK10_DIR_MAX], [FK10_SPEED_MIN, FK10_SPEED_MAX], [0, FK10_PACK_MAX], [-1000, 1000]),
];

/** freekickRev 11: the drawn line, as the finger lifts (freekickV11.ts says what it means). */
export const FK8_INPUT_LINE = 11;
export const FREEKICK_INPUT_RANGES_V11: readonly InputRange[] = [
  inputRange(FK8_INPUT_MODE, [0, 1]),
  inputRange(FK8_INPUT_LINE, [-FK11_X_MAX, FK11_X_MAX], [0, FK11_Y_MAX], [-FK11_BOW_MAX, FK11_BOW_MAX], [0, 1000]),
];

export interface Fk8State {
  tick: number;
  seed: number;
  freekickRev: number;
  level: Fk8Level;
  acted: number;
  k: number;
  phase: number;
  phaseTick: number;
  /** The kick's mode: 0 direct, 1 short pass (squared on passAt; the runner meets the ring at passAt + ring). */
  mode: number;
  passAt: number;
  /** The kick's shot and its outcome, from the strike (null before). */
  shot: Fk8Shot | null;
  res: Fk8Result | null;
  kickTick: number;
  /** Per kick: outcome (FK8_OUT_*; −1 not played), flags (1 top bin, 2 under the wall, 4 pass goal), crossing. */
  outs: number[];
  flags: number[];
  at: number[];
  /** Goal sides so far (−1 left, +1 right), the keeper's read (freekickRev 9: every shot that reached the goal line). */
  sides: number[];
  goals: number;
  /** Checkpoint and band compatibility: goals again. */
  units: number;
  /** Top bins (the targets), goals under the wall (curled: rev 1–7's field), pass goals. */
  targets: number;
  curled: number;
  passGoals: number;
  streak: number;
  best: number;
  /** freekickRev 10: the tick the run-up started (−1 not yet), the ball in the air with the keeper's dive, and its strike. */
  runAt?: number;
  fly?: Fk10Fly | null;
  strike?: Fk10Strike | null;
  /** freekickRev 11: the line drawn, while the number 10 runs up to strike it. */
  cue?: Fk11Line | null;
}

export function fk8Init(seed: number, level: Fk8Level, rev: number = FREEKICK_REV_8): Fk8State {
  fk8Plan(seed, level, rev);
  return {
    tick: 0,
    seed: seed | 0,
    freekickRev: rev >= FREEKICK_REV_11 ? FREEKICK_REV_11 : rev >= FREEKICK_REV_10 ? FREEKICK_REV_10 : rev >= FREEKICK_REV_9 ? FREEKICK_REV_9 : FREEKICK_REV_8,
    level,
    acted: 0,
    k: 0,
    phase: FK8_SETUP,
    phaseTick: 0,
    mode: 0,
    passAt: -1,
    shot: null,
    res: null,
    kickTick: 0,
    outs: new Array<number>(FK8_KICKS).fill(-1),
    flags: new Array<number>(FK8_KICKS).fill(0),
    at: new Array<number>(FK8_KICKS * 2).fill(0),
    sides: [],
    goals: 0,
    units: 0,
    targets: 0,
    curled: 0,
    passGoals: 0,
    streak: 0,
    best: 0,
    ...(rev >= FREEKICK_REV_10 ? { runAt: -1, fly: null, strike: null } : {}),
    ...(rev >= FREEKICK_REV_11 ? { cue: null } : {}),
  };
}

export function fk8KickOf(s: Fk8State): Fk8Kick {
  return fk8Plan(s.seed, s.level, s.freekickRev).kicks[Math.min(s.k, FK8_KICKS - 1)]!;
}

/** The tick the runner meets the ring (−1 on a direct kick). */
export function fk8MeetTick(s: Fk8State): number {
  return s.mode === 1 && s.passAt >= 0 ? s.passAt + FK8_SQUARE + fk8Settings(s.level, s.freekickRev).ring : -1;
}

/** The strike point the current mode gives (the spot, or the runner's). */
export function fk8StrikePoint(s: Fk8State): { x: number; z: number } {
  const k = fk8KickOf(s);
  return s.mode === 1 ? { x: k.px, z: k.pz } : { x: k.bx, z: k.bz };
}

function settle(n: Fk8State, out: number, res: Fk8Result | null, shot: Fk8Shot | null): void {
  const outs = n.outs.slice();
  outs[n.k] = out;
  n.outs = outs;
  if (shot) {
    const at = n.at.slice();
    at[n.k * 2] = shot.cx;
    at[n.k * 2 + 1] = shot.cy;
    n.at = at;
  }
  if (out === FK8_OUT_GOAL && res && shot) {
    let f = 0;
    n.goals += 1;
    n.units = n.goals;
    if (res.hoop) {
      f |= 1;
      n.targets += 1;
    }
    if (res.under) {
      f |= 2;
      n.curled += 1;
    }
    if (shot.pass) {
      f |= 4;
      n.passGoals += 1;
    }
    const flags = n.flags.slice();
    flags[n.k] = f;
    n.flags = flags;
    if (n.freekickRev < FREEKICK_REV_9) n.sides = [...n.sides, shot.cx >= 0 ? 1 : -1];
    n.streak += 1;
    n.best = Math.max(n.best, n.streak);
  } else {
    n.streak = 0;
  }
  // freekickRev 9: he reads every shot that came as far as the goal line.
  if (n.freekickRev >= FREEKICK_REV_9 && shot && (out === FK8_OUT_GOAL || out === FK8_OUT_SAVED || out === FK8_OUT_WIDE)) n.sides = [...n.sides, shot.cx >= 0 ? 1 : -1];
  n.phase = FK8_SETTLE;
  n.phaseTick = n.tick;
}

/* ------------------------------------------------------------------ freekickRev 10: the flick */

/** The wall a flying ball meets. */
export function fk10Pitch(k: Fk8Kick): { late: number; wallHalf: number; wallH: number } {
  return { late: FK8_LATE, wallHalf: Math.trunc(((k.wallN - 1) * FK8_WALL_SPACING) / 2) + 260, wallH: FK8_WALL_H };
}

/** The kick a flick makes (pure; the sim, the display's trace and the oracle use it): the strike and the ball leaving. */
export function fk10Kick(k: Fk8Kick, level: Fk8Level, sx: number, sz: number, e: { a: number; b: number; c: number; d: number }, k0: number, mistimed = false): { strike: Fk10Strike; fly: Fk10Fly } {
  const L = FK10_LEVEL_SETTINGS[level];
  const strike = fk10Strike(L, sx, sz, e.a, e.b, e.c, e.d, mistimed ? (e.a >= 0 ? 1 : -1) : 0);
  return { strike, fly: fk10Launch(k, L, fk10Pitch(k), sx, sz, strike, k0, mistimed) };
}

/** freekickRev 11: the kick a drawn line makes (pure; the sim, the preview and the oracle use it). Off the stride it skews wide. */
export function fk11Kick(k: Fk8Kick, level: Fk8Level, sx: number, sz: number, e: Fk11Line, k0: number, mistimed = false): { strike: Fk10Strike; fly: Fk10Fly } {
  const L = FK11_LEVEL_SETTINGS[level];
  const strike = fk11Shot(k, L, fk10Pitch(k), sx, sz, mistimed ? { a: e.a >= 0 ? FK11_X_MAX : -FK11_X_MAX, b: 0, c: 0, d: 0 } : e).strike;
  return { strike, fly: fk10Launch(k, L, fk10Pitch(k), sx, sz, strike, k0, mistimed) };
}

/** One tick of a kick in the air (a new object). */
export function fk10Tick(f: Fk10Fly, k: Fk8Kick, level: Fk8Level, rev: number = FREEKICK_REV_10): Fk10Fly {
  const n = { ...f };
  const p = fk10Pitch(k);
  fk10FlyTick(n, k, fk8Settings(level, rev), p.late, p.wallHalf, p.wallH);
  return n;
}

/** The kick played out to its outcome. */
export function fk10Finish(f: Fk10Fly, k: Fk8Kick, level: Fk8Level, rev: number = FREEKICK_REV_10): Fk10Fly {
  const n = { ...f };
  const p = fk10Pitch(k);
  while (!n.out) fk10FlyTick(n, k, fk8Settings(level, rev), p.late, p.wallHalf, p.wallH);
  return n;
}

/** Whether a finished kick's goal went into a top corner. */
export function fk10Corner(k: Fk8Kick, f: Fk10Fly): boolean {
  const h = fk8Hoop(k, f.cx >= 0 ? 1 : -1);
  const dx = f.cx - h.x;
  const dy = f.cy - h.y;
  const lim = h.r - FK8_BALL_R;
  return f.out === FK8_OUT_GOAL && dx * dx + dy * dy <= lim * lim;
}

/** Books a decided kick: its result in the shape the score and the reveal read. */
function settle10(n: Fk8State, f: Fk10Fly, k: Fk8Kick): void {
  const p = fk8StrikePoint(n);
  const shot: Fk8Shot = { sx: p.x, sz: p.z, tx: f.cx, ty: f.cy, bend: f.spin, loft: 0, power: 1000, T: Math.max(1, f.outT), cx: f.cx, cy: f.cy, pass: n.mode === 1 };
  const res: Fk8Result = { out: f.out, endT: f.outT, k0: f.k0, k1: f.tx, hoop: fk10Corner(k, f), under: f.under === 1 && k.jump > 0 };
  n.shot = shot;
  n.res = res;
  settle(n, f.out, res, shot);
}

/** freekickRev 11: the boot meets the ball. */
function strike11(n: Fk8State, k: Fk8Kick, line: Fk11Line, mistimed: boolean): void {
  const p = fk8StrikePoint(n);
  const made = fk11Kick(k, n.level, p.x, p.z, line, fk8KeeperStart(n.level, n.sides, n.freekickRev), mistimed);
  n.kickTick = n.tick;
  if ((n.runAt ?? -1) < 0) n.runAt = n.tick;
  n.cue = null;
  n.strike = made.strike;
  n.fly = made.fly;
  n.phase = FK8_FLIGHT;
  n.phaseTick = n.tick;
}

function fk10Step(n: Fk8State, input: ArcadeInputEvent | null): Fk8State {
  const k = fk8KickOf(n);
  if (n.phase === FK8_FLIGHT || n.phase === FK8_SETTLE) {
    // The ball flies on after its kick is decided: into the net, off the gloves, away from the wall.
    if (n.fly) n.fly = fk10Tick(n.fly, k, n.level, n.freekickRev);
    if (n.phase === FK8_FLIGHT && n.fly && n.fly.out && (n.fly.out !== FK10_MISTIMED || n.tick - n.kickTick >= 45)) settle10(n, { ...n.fly, outT: n.fly.outT || n.fly.t }, k);
    if (n.phase === FK8_SETTLE && n.tick - n.phaseTick >= FK8_SETTLE_TICKS) {
      if (n.k + 1 >= FK8_KICKS) {
        n.k = FK8_KICKS;
        n.phase = FK8_OVER;
        return n;
      }
      n.k += 1;
      n.phase = FK8_SETUP;
      n.phaseTick = n.tick;
      n.mode = 0;
      n.passAt = -1;
      n.shot = null;
      n.res = null;
      n.runAt = -1;
      n.fly = null;
      n.strike = null;
      if (n.freekickRev >= FREEKICK_REV_11) n.cue = null;
    }
    return n;
  }
  if (n.phase === FK8_SETUP) {
    if (n.tick - n.phaseTick >= FK8_SETUP_TICKS) {
      n.phase = FK8_AIM;
      n.phaseTick = n.tick;
    }
    return n;
  }
  if (n.phase !== FK8_AIM) return n;
  if (n.cue) {
    // freekickRev 11: his run-up; the boot meets the ball as it ends.
    if (n.tick - n.runAt! >= FK11_RUN) strike11(n, k, n.cue, false);
    return n;
  }
  if (input && input.k === FK8_INPUT_MODE) {
    const mode = input.a === 1 ? 1 : 0;
    if (mode !== n.mode) {
      n.mode = mode;
      n.passAt = mode === 1 ? n.tick : -1;
      n.runAt = -1;
      n.acted = 1;
    }
    return n;
  }
  if (n.freekickRev >= FREEKICK_REV_11) {
    const at = fk8MeetTick(n);
    const window11 = fk8Settings(n.level, n.freekickRev).window;
    if (input && input.k === FK8_INPUT_LINE) {
      const line: Fk11Line = { a: input.a, b: input.b, c: input.c, d: input.d };
      n.acted = 1;
      if (n.mode === 1) strike11(n, k, line, Math.abs(n.tick - at) > window11);
      else {
        n.cue = line;
        n.runAt = n.tick;
      }
      return n;
    }
    // The short pass: he runs on to the ball as the ring closes.
    if (at >= 0 && n.tick === at - FK11_RUN) n.runAt = n.tick;
    if (at >= 0 && n.tick > at + window11) settle(n, FK8_OUT_MISTIMED, null, null);
    return n;
  }
  if (input && input.k === FK8_INPUT_RUN) {
    n.runAt = n.tick;
    return n;
  }
  const meet = fk8MeetTick(n);
  const window = fk8Settings(n.level, n.freekickRev).window;
  if (input && input.k === FK8_INPUT_FLICK) {
    const p = fk8StrikePoint(n);
    const made = fk10Kick(k, n.level, p.x, p.z, input, fk8KeeperStart(n.level, n.sides, n.freekickRev), n.mode === 1 && Math.abs(n.tick - meet) > window);
    n.acted = 1;
    n.kickTick = n.tick;
    if ((n.runAt ?? -1) < 0) n.runAt = n.tick;
    n.strike = made.strike;
    n.fly = made.fly;
    n.phase = FK8_FLIGHT;
    n.phaseTick = n.tick;
    return n;
  }
  // The runner ran past the ring with nothing struck: the kick is gone.
  if (meet >= 0 && n.tick > meet + window) settle(n, FK8_OUT_MISTIMED, null, null);
  return n;
}

export function fk8Step(state: Fk8State, input: ArcadeInputEvent | null): Fk8State {
  if (state.phase === FK8_OVER) return state;
  const n: Fk8State = { ...state, tick: state.tick + 1 };
  if (n.tick >= FK8_RUN_TICKS) {
    // freekickRev 9: a kick already struck counts as it was decided at the strike.
    if (n.freekickRev >= FREEKICK_REV_9 && n.phase === FK8_FLIGHT && n.res && n.shot) settle(n, n.res.out, n.res, n.shot);
    // freekickRev 11: a line already drawn is struck.
    if (n.cue && n.phase === FK8_AIM) strike11(n, fk8KickOf(n), n.cue, false);
    // freekickRev 10: a ball in the air flies to its end.
    if (n.phase === FK8_FLIGHT && n.fly) settle10(n, fk10Finish(n.fly, fk8KickOf(n), n.level, n.freekickRev), fk8KickOf(n));
    // Time: the kick in hand and every one after are untaken.
    const outs = n.outs.map((o) => (o < 0 ? FK8_OUT_UNTAKEN : o));
    n.outs = outs;
    n.phase = FK8_OVER;
    return n;
  }
  if (n.freekickRev >= FREEKICK_REV_10) return fk10Step(n, input);
  const k = fk8KickOf(n);
  if (n.phase === FK8_SETUP) {
    if (n.tick - n.phaseTick >= FK8_SETUP_TICKS) {
      n.phase = FK8_AIM;
      n.phaseTick = n.tick;
    }
    return n;
  }
  if (n.phase === FK8_AIM) {
    if (input && input.k === FK8_INPUT_MODE) {
      const mode = input.a === 1 ? 1 : 0;
      if (mode !== n.mode) {
        n.mode = mode;
        n.passAt = mode === 1 ? n.tick : -1;
        n.acted = 1;
      }
      return n;
    }
    const meet = fk8MeetTick(n);
    if (input && input.k === FK8_INPUT_SHOT) {
      n.acted = 1;
      const p = fk8StrikePoint(n);
      const shot = fk8Shot(k, n.level, p.x, p.z, input.a, input.b, input.c, input.d, n.mode === 1, n.freekickRev);
      n.kickTick = n.tick;
      n.shot = shot;
      if (n.mode === 1 && Math.abs(n.tick - meet) > fk8Settings(n.level, n.freekickRev).window) {
        // Struck off the runner's stride: it skews wide.
        const k0 = fk8KeeperStart(n.level, n.sides, n.freekickRev);
        n.res = { out: FK8_OUT_MISTIMED, endT: shot.T, k0, k1: k0, hoop: false, under: false };
      } else n.res = fk8Resolve(k, n.level, shot, n.sides, n.freekickRev);
      n.phase = FK8_FLIGHT;
      n.phaseTick = n.tick;
      return n;
    }
    // The runner ran past the ring with nothing struck: the kick is gone.
    if (meet >= 0 && n.tick > meet + fk8Settings(n.level, n.freekickRev).window) {
      n.shot = null;
      n.res = null;
      settle(n, FK8_OUT_MISTIMED, null, null);
    }
    return n;
  }
  if (n.phase === FK8_FLIGHT) {
    if (n.res && n.shot && n.tick - n.kickTick >= n.res.endT) settle(n, n.res.out, n.res, n.shot);
    return n;
  }
  if (n.phase === FK8_SETTLE) {
    if (n.tick - n.phaseTick >= FK8_SETTLE_TICKS) {
      if (n.k + 1 >= FK8_KICKS) {
        n.k = FK8_KICKS;
        n.phase = FK8_OVER;
        return n;
      }
      n.k += 1;
      n.phase = FK8_SETUP;
      n.phaseTick = n.tick;
      n.mode = 0;
      n.passAt = -1;
      n.shot = null;
      n.res = null;
    }
    return n;
  }
  return n;
}

/* ------------------------------------------------------------------ the score */

export const FREEKICK_V8_CORE_MAX = 100;
export const FREEKICK_V8_CORE_FULL = 8;
/** The core's band line (0 → 100 at 8 goals): LIVE_BANDS' curve for the standard's core. */
export const FREEKICK_V8_BAND_CURVE = bandCurve([0, FREEKICK_V8_CORE_FULL], [0, FREEKICK_V8_CORE_MAX]);

export const FREEKICK_V8_STD_SPEC: StdSpec = {
  field: "freekickRev",
  rev: FREEKICK_REV_8,
  parts: [
    { key: "core", label: "Goals", max: FREEKICK_V8_CORE_MAX, of: FREEKICK_V8_CORE_FULL, item: "goal", how: `a straight line, all of it at ${FREEKICK_V8_CORE_FULL} goals` },
    { key: "targets", label: "Top bins", max: 40, of: 4, item: "top bin", how: "10 for each goal through the gold hoop, up to 4" },
    { key: "under", label: "Under the wall", max: 20, of: 4, item: "goal under the wall", how: "5 for each goal driven under a jumping wall, up to 4" },
    { key: "pass", label: "Pass and strike", max: 25, of: 5, item: "pass goal", how: "5 for each goal struck first time off the short pass, up to 5" },
    { key: "streak", label: "Five in a row", max: 15, of: 1, how: "for five goals in a row, once" },
  ],
};

/** freekickRev 9's core line: ten goals. */
export const FREEKICK_V9_CORE_MAX = FK9_GOAL_PTS * FK8_KICKS;
export const FREEKICK_V9_BAND_CURVE = bandCurve([0, FK8_KICKS], [0, FREEKICK_V9_CORE_MAX]);

export const FREEKICK_V9_STD_SPEC: StdSpec = {
  field: "freekickRev",
  rev: FREEKICK_REV_9,
  parts: [
    { key: "core", label: "Goals", max: FREEKICK_V9_CORE_MAX, of: FK8_KICKS, item: "goal", how: `${FK9_GOAL_PTS} for each of the ${FK8_KICKS} kicks you score` },
    { key: "targets", label: "Top corners", max: FK9_CORNER_PTS * FK9_CORNERS, of: FK9_CORNERS, item: "top corner", how: `${FK9_CORNER_PTS} more for each of your first ${FK9_CORNERS} goals into either top corner` },
  ],
};

/** freekickRev 10: rev 9's scoring. */
export const FREEKICK_V10_STD_SPEC: StdSpec = { ...FREEKICK_V9_STD_SPEC, rev: FREEKICK_REV_10 };

/** freekickRev 11: rev 9's scoring again. */
export const FREEKICK_V11_STD_SPEC: StdSpec = { ...FREEKICK_V9_STD_SPEC, rev: FREEKICK_REV_11 };

export function fk8Parts(s: Fk8State): StdPart[] {
  if (s.freekickRev >= FREEKICK_REV_9)
    return [
      stdPart(FREEKICK_V9_STD_SPEC, "core", stdEach(s.goals, FK9_GOAL_PTS, FREEKICK_V9_CORE_MAX), `${s.goals} of ${FK8_KICKS} scored`),
      stdPart(FREEKICK_V9_STD_SPEC, "targets", stdEach(s.targets, FK9_CORNER_PTS, FK9_CORNER_PTS * FK9_CORNERS), `${s.targets} top corner${s.targets === 1 ? "" : "s"}`),
    ];
  const spec = FREEKICK_V8_STD_SPEC;
  return [
    stdPart(spec, "core", stdLine(FREEKICK_V8_CORE_MAX, s.goals, FREEKICK_V8_CORE_FULL), `${s.goals} of ${FK8_KICKS} scored`),
    stdPart(spec, "targets", stdEach(s.targets, 10, 40), `${s.targets} top bins`),
    stdPart(spec, "under", stdEach(s.curled, 5, 20), `${s.curled} under the wall`),
    stdPart(spec, "pass", stdEach(s.passGoals, 5, 25), `${s.passGoals} pass goals`),
    stdPart(spec, "streak", s.best >= 5 ? 15 : 0, `best ${s.best} in a row`),
  ];
}

export function fk8Score(s: Fk8State): number {
  return stdScore(fk8Parts(s), s.acted > 0);
}

export function fk8BandParts(s: Fk8State): BandParts {
  const parts = fk8Parts(s);
  const core = parts[0]!.points;
  return { units: s.goals, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: false, text: parts.map((p) => `${p.label} ${p.points}`).join(" · ") };
}

export function fk8IsOver(s: Fk8State): boolean {
  return s.phase === FK8_OVER || s.tick >= FK8_RUN_TICKS;
}

function drawPlain(ctx: CanvasRenderingContext2D, s: Fk8State, size: CanvasSize): void {
  ctx.fillStyle = "#05070B"; // design-lint-ignore: game art (the plain fallback's night)
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.fillStyle = "#F3F1EC"; // design-lint-ignore: game art (the plain fallback's text)
  ctx.font = "14px sans-serif";
  ctx.fillText(`Kick ${Math.min(s.k + 1, FK8_KICKS)}/${FK8_KICKS} · ${s.goals} goals`, 12, 24);
}

const games = new Map<string, ArcadeGame<Fk8State, ArcadeInputEvent | null>>();
/** freekickRev 8's game at a level (or freekickRev 9's). */
export function freekickGameV8(level?: string | null, rev: number = FREEKICK_REV_8): ArcadeGame<Fk8State, ArcadeInputEvent | null> {
  const l = fk8LevelOf(level);
  const key = `${l}:${rev}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "freekick", runTicks: FK8_RUN_TICKS, init: (seed) => fk8Init(seed, l, rev), step: fk8Step, isOver: fk8IsOver, score: fk8Score, draw: drawPlain, inputRanges: rev >= FREEKICK_REV_11 ? FREEKICK_INPUT_RANGES_V11 : rev >= FREEKICK_REV_10 ? FREEKICK_INPUT_RANGES_V10 : FREEKICK_INPUT_RANGES_V8 };
    games.set(key, g);
  }
  return g;
}

/** The checkpoint's figures (the stage's keys: tick, k, phase, x, y, z, goals, units, checksum). */
export function fk8Checkpoint(s: Fk8State): { tick: number; k: number; phase: number; x: number; y: number; z: number; goals: number; units: number; checksum: number } {
  const t = s.shot ? s.tick - s.kickTick : 0;
  const b = s.fly ? { x: Math.trunc(s.fly.x / 256), y: Math.trunc(s.fly.y / 256), z: Math.trunc(s.fly.z / 256) } : s.shot ? fk8BallAt(s.shot, t) : { x: 0, y: 0, z: 0 };
  let checksum = 0x811c9dc5;
  const extra = [s.acted, s.mode, s.passAt, s.targets, s.curled, s.passGoals, s.best, s.streak, s.kickTick, s.res?.out ?? 0, ...s.outs, ...s.flags, ...s.at, ...(s.freekickRev >= FREEKICK_REV_10 ? [s.runAt ?? -1, s.fly?.vx ?? 0, s.fly?.vy ?? 0, s.fly?.vz ?? 0, s.fly?.tx ?? 0, s.fly?.ty ?? 0] : []), ...(s.freekickRev >= FREEKICK_REV_11 ? [s.cue?.a ?? 0, s.cue?.b ?? 0, s.cue?.c ?? 0, s.cue?.d ?? 0, s.fly?.spin ?? 0] : [])];
  for (const v of extra) checksum = Math.imul(checksum ^ (v | 0), 0x01000193) >>> 0;
  return { tick: s.tick, k: s.k, phase: s.phase, x: b.x, y: b.y, z: b.z, goals: s.goals, units: s.units, checksum };
}
