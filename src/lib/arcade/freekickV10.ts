/**
 * Top Bins freekickRev 10's flight and keeper (natural controls, 23 Dec 2026, docs/gameplay/games/freekick.md): the player
 * flicks through the ball. This module turns the flick into a strike, flies the ball a tick at a time (gravity, drag and
 * spin) and dives the keeper; freekickV8.ts runs the kicks. The pitch, the walls, the spots and the scoring are
 * freekickRev 9's.
 *
 * World: freekickV8.ts's (x across, y up, z out from the goal line), here in 1/256 mm, integers only (rule 1).
 *
 * The flick (FK10_INPUT_FLICK, on the tick the finger lifts):
 *  - a = its direction (65536ths, 0 straight up): the shot is aimed where the flick points (fk10Direction in
 *    freekickV8.view.ts makes that so on a screen of any shape).
 *  - b = its speed (1/1000 play-area widths a second): the pace, softened (speed^(3/8)).
 *  - c = where the finger met the ball: (low + 100) × 201 + (side + 100). low 100 is right under it (lifts it), −100 over it
 *    (keeps it down); side is off its centre across the flick (+ right), which spins it the other way.
 *  - d = the flick's own curve, permille of its length (+ bows out to the right): the ball bends the same way.
 * A bend leaves the aim alone: the ball starts out wide of it and spins back, as the flick did.
 *
 * What the player sees save the ball is what saves it: the keeper is a line from his gloves through his body to his boots
 * (fk10Keeper), the one the renderers draw, and a save is the ball touching it as it crosses his plane.
 */
import { icos, isin } from "./trig";
import { clampInt, isqrt } from "./engine";
import type { Fk8Kick, Fk8Level, Fk8LevelSettings } from "./freekickV8";

/* ------------------------------------------------------------------ Trial numbers (Joe tunes these) */

/** The pace of a flick at 4 widths a second is 417 mm a tick (25 m/s); the slowest and fastest strikes. */
export const FK10_PACE = 4762;
export const FK10_PACE_MIN = 200 * 256;
export const FK10_PACE_MAX = 580 * 256;
export const FK10_SPEED_MIN = 600;
export const FK10_SPEED_MAX = 16000;
export const FK10_DIR_MAX = 14000;
/** How far across the goal line a flick at 45° on the screen aims (mm): the screen's own scale (freekickV8.view.ts). */
export const FK10_SIGHT = 8460;
export const FK10_AIM_MAX = 9000;
/** The rise of the strike, permille of its run: struck over the top, and for each point lower. */
export const FK10_RISE = 60;
export const FK10_RISE_LOW = 155;
/** The spin (of 1000) a point off centre and a permille of curve give, past a small dead zone. */
export const FK10_SIDE_DEAD = 25;
export const FK10_SIDE_SPIN = 6;
export const FK10_CURVE_DEAD = 40;
export const FK10_CURVE_SPIN = 6;
/** The ball: gravity (1/256 mm a tick a tick), drag and spin. */
export const FK10_G = 698;
export const FK10_DRAG = 22_000_000;
export const FK10_SPIN = 210_000;
/** How much of its bend a strike starts out wide by: 128 with no drag, a little more to end where the flick points. */
export const FK10_LEAD = 148;
/** The keeper: his plane, how far his gloves can travel from his chest, and his size (radii, mm). */
export const FK10_KEEPER_Z = 400;
export const FK10_CHEST = 1150;
export const FK10_STRETCH = 2450;
export const FK10_ARM = 950;
export const FK10_LEG = 1050;
export const FK10_GLOVE_R = 140;
export const FK10_BODY_R = 150;
export const FK10_LEG_R = 90;
/** The wall's jump: a real one, up and down on gravity (500 mm, 38 ticks in the air). */
export const FK10_JUMP_FROM = 9;
export const FK10_JUMP_AIR = 38;
export const FK10_JUMP_H = 500;
/** A kick still short of the line after this many ticks dies. */
export const FK10_FLIGHT_MAX = 170;
/** Struck off the runner's stride: it skews this far across (mm at the goal line). */
export const FK10_SKEW = 8000;

const BALL_R = 110;
const HALF_W = 3660;
const GOAL_H = 2440;
const POST_R = 60;

/* ------------------------------------------------------------------ the strike */

export interface Fk10Strike {
  /** Leaving velocity (1/256 mm a tick). */
  vx: number;
  vy: number;
  vz: number;
  /** Spin, −1000…1000 (+ bends to the striker's right), after the rain. */
  spin: number;
  /** Display: the pace (mm a tick), how low it was struck. */
  pace: number;
  low: number;
}

/** A flick's strike point as one number and back. */
export const fk10Pack = (low: number, side: number): number => (clampInt(Math.round(low), -100, 100) + 100) * 201 + clampInt(Math.round(side), -100, 100) + 100;
export const FK10_PACK_MAX = 201 * 201 - 1;
export const fk10Low = (c: number): number => Math.trunc(c / 201) - 100;
export const fk10Side = (c: number): number => (c % 201) - 100;

/** A softened pace: speed^(3/8), in integers (Swish's sw12Throw). */
export function fk10Pace(speed: number): number {
  const v = clampInt(speed, FK10_SPEED_MIN, FK10_SPEED_MAX);
  const p = isqrt(isqrt(isqrt(v * v * v * 1024) * 2097152) * 524288);
  return clampInt(Math.trunc((p * FK10_PACE) / 65536), FK10_PACE_MIN, FK10_PACE_MAX);
}

const past = (v: number, dead: number): number => (v > dead ? v - dead : v < -dead ? v + dead : 0);

/** The strike a flick makes from (sx, sz) mm. `skew` ≠ 0: struck off the runner's stride, it slides off that way. */
export function fk10Strike(L: Fk8LevelSettings, sx: number, sz: number, dir: number, speed: number, c: number, curve: number, skew = 0): Fk10Strike {
  const a = clampInt(dir, -FK10_DIR_MAX, FK10_DIR_MAX);
  const v = fk10Pace(speed);
  const low = fk10Low(clampInt(c, 0, FK10_PACK_MAX));
  const side = fk10Side(clampInt(c, 0, FK10_PACK_MAX));
  const raw = -past(clampInt(curve, -1000, 1000), FK10_CURVE_DEAD) * FK10_CURVE_SPIN - past(side, FK10_SIDE_DEAD) * FK10_SIDE_SPIN;
  const spin = Math.trunc((clampInt(raw, -1000, 1000) * L.curlPermille) / 1000);
  const d = isqrt(sx * sx + sz * sz);
  // Straight up the screen is straight at the goal's middle; the flick's lean aims across from there.
  const across = skew ? skew * FK10_SKEW : clampInt(Math.trunc((isin(a & 0xffff) * FK10_SIGHT) / icos(a & 0xffff)), -FK10_AIM_MAX, FK10_AIM_MAX);
  const ux = Math.trunc((-sx * 65536) / d);
  const uz = Math.trunc((-sz * 65536) / d);
  // Bending right it starts to the left, so the bend brings it back to the aim.
  const lead = skew ? 0 : Math.trunc((d * d * spin * FK10_LEAD) / (v * FK10_SPIN));
  const start = across - lead;
  // Right of the way to goal: (−uz, ux).
  const hx = ux * d - uz * start;
  const hz = uz * d + ux * start;
  const h = isqrt(Math.trunc(hx / 4096) * Math.trunc(hx / 4096) + Math.trunc(hz / 4096) * Math.trunc(hz / 4096)) || 1;
  const rise = FK10_RISE + Math.trunc(((low + 100) * FK10_RISE_LOW) / 100);
  const run = Math.trunc((v * 1000) / isqrt(1_000_000 + rise * rise));
  return {
    vx: Math.trunc((run * Math.trunc(hx / 4096)) / h),
    vz: Math.trunc((run * Math.trunc(hz / 4096)) / h),
    vy: Math.trunc((run * rise) / 1000),
    spin,
    pace: Math.trunc(v / 256),
    low,
  };
}

/* ------------------------------------------------------------------ the wall and the keeper */

/** The wall's lift (mm) this many ticks after the strike: a real jump, up fast and slowing to its top. */
export function fk10WallLift(k: Fk8Kick, t: number, late: number): number {
  if (!k.jump) return 0;
  const u = t - FK10_JUMP_FROM - (k.jump === 2 ? late : 0);
  if (u <= 0 || u >= FK10_JUMP_AIR) return 0;
  return Math.trunc((4 * FK10_JUMP_H * u * (FK10_JUMP_AIR - u)) / (FK10_JUMP_AIR * FK10_JUMP_AIR));
}

/** The keeper's body (mm, across and up): his gloves, his chest end of the arms, his boots; `ext` how far he has thrown himself. */
export interface Fk10Keeper {
  hx: number;
  hy: number;
  bx: number;
  by: number;
  lx: number;
  ly: number;
  ext: number;
}

/**
 * The keeper `t` ticks after the strike, from `k0`, throwing himself at (tx, ty): still for his reaction, then a push that
 * builds over eight ticks to his level's speed, his gloves on the straight line to where the ball will be, no further
 * than his full stretch. Upright his boots are under him; the further he goes the more they trail behind.
 */
export function fk10Keeper(L: Fk8LevelSettings, k0: number, tx: number, ty: number, t: number): Fk10Keeper {
  const gx = clampInt(tx, -3500, 3500) - k0;
  const gy = clampInt(ty, 150, 2330) - FK10_CHEST;
  const d = isqrt(gx * gx + gy * gy) || 1;
  const u = Math.max(0, t - L.react);
  const pushed = u < 8 ? Math.trunc((L.speed * u * u) / 16) : L.speed * (u - 4);
  const ext = Math.min(d, L.stretch ?? FK10_STRETCH, pushed);
  const arm = Math.min(ext, FK10_ARM);
  const hx = k0 + Math.trunc((gx * ext) / d);
  const hy = FK10_CHEST + Math.trunc((gy * ext) / d);
  const bx = k0 + Math.trunc((gx * (ext - arm)) / d);
  const by = FK10_CHEST + Math.trunc((gy * (ext - arm)) / d);
  // The legs: straight down, turning to trail the dive.
  const w = Math.min(1000, Math.trunc((ext * 1000) / 1700));
  const ox = -Math.trunc((gx * w) / d);
  const oy = -(1000 - w) - Math.trunc((gy * w) / d);
  const o = isqrt(ox * ox + oy * oy) || 1;
  return { hx, hy, bx, by, lx: bx + Math.trunc((ox * FK10_LEG) / o), ly: Math.max(60, by + Math.trunc((oy * FK10_LEG) / o)), ext };
}

/** Whether a ball centred at (x, y) touches the line from a to b, `r` thick. */
function touches(x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const f = len === 0 ? 0 : clampInt(Math.trunc((((x - ax) * dx + (y - ay) * dy) * 1024) / len), 0, 1024);
  const px = x - ax - Math.trunc((dx * f) / 1024);
  const py = y - ay - Math.trunc((dy * f) / 1024);
  return px * px + py * py <= r * r;
}

export function fk10Saves(g: Fk10Keeper, x: number, y: number): boolean {
  return (
    touches(x, y, g.hx, g.hy, g.hx, g.hy, FK10_GLOVE_R + BALL_R) ||
    touches(x, y, g.hx, g.hy, g.bx, g.by, FK10_BODY_R + BALL_R) ||
    touches(x, y, g.bx, g.by, g.lx, g.ly, FK10_LEG_R + BALL_R)
  );
}

/* ------------------------------------------------------------------ the flight */

/** The kick in the air: freekickV8.ts's outcomes. */
export const FK10_GOAL = 1;
export const FK10_SAVED = 2;
export const FK10_WALL = 3;
export const FK10_WIDE = 4;
export const FK10_SHORT = 5;
export const FK10_MISTIMED = 7;

export interface Fk10Fly {
  /** Ticks since the strike. */
  t: number;
  /** The ball (1/256 mm, and a tick). */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  /** The keeper: where he started and where he is throwing himself (mm). */
  k0: number;
  tx: number;
  ty: number;
  /** The kick's outcome (0 while it is open), the tick it was decided, and where it crossed (mm). */
  out: number;
  outT: number;
  cx: number;
  cy: number;
  /** 1 past the wall's line; 1 went under its feet; 1 touched the frame. */
  past: number;
  under: number;
  frame: number;
}

const along = (k: Fk8Kick, x: number, z: number): number => Math.trunc(((x - k.wx) * -k.uz + (z - k.wz) * k.ux) / 1000);

/** One tick of the ball's flight and all it meets (mutates `f`). `aim` skips the keeper: where would it have gone. */
export function fk10FlyTick(f: Fk10Fly, k: Fk8Kick, L: Fk8LevelSettings, late: number, wallHalf: number, wallH: number, aim = false): void {
  f.t += 1;
  const { x: x0, y: y0, z: z0 } = f;
  if (f.out !== FK10_GOAL || z0 > -1700 * 256) {
    const sp = isqrt(f.vx * f.vx + f.vy * f.vy + f.vz * f.vz);
    const ax = Math.trunc((-f.vz * f.spin) / FK10_SPIN) - Math.trunc((f.vx * sp) / FK10_DRAG) + (f.out ? 0 : Math.trunc((k.wind * 173) / 1024));
    const az = Math.trunc((f.vx * f.spin) / FK10_SPIN) - Math.trunc((f.vz * sp) / FK10_DRAG);
    f.vy += -FK10_G - Math.trunc((f.vy * sp) / FK10_DRAG);
    f.vx += ax;
    f.vz += az;
  } else f.vy -= FK10_G;
  f.x += f.vx;
  f.y += f.vy;
  f.z += f.vz;
  if (f.y < BALL_R * 256) {
    // The turf: a low bounce, and the grass slows it.
    f.y = BALL_R * 256;
    f.vy = f.vy < -3 * 256 * 6 ? Math.trunc((-f.vy * 45) / 100) : 0;
    f.vx -= Math.trunc(f.vx / 50);
    f.vz -= Math.trunc(f.vz / 50);
  }
  if (f.out) {
    // Decided: the net holds a goal; anything else runs on.
    if (f.out === FK10_GOAL) {
      if (f.z < -1650 * 256) {
        f.z = -1650 * 256;
        f.vz = 0;
        f.vx = Math.trunc(f.vx / 4);
      }
      f.x = clampInt(f.x, -(HALF_W - BALL_R) * 256, (HALF_W - BALL_R) * 256);
      f.y = Math.min(f.y, (GOAL_H - BALL_R) * 256);
    }
    return;
  }
  const mm = (v: number) => Math.trunc(v / 256);
  // The wall, as the ball crosses its line.
  if (!f.past) {
    const a0 = along(k, mm(x0), mm(z0));
    const a1 = along(k, mm(f.x), mm(f.z));
    if (a1 === 0 || a0 > 0 !== a1 > 0) {
      f.past = 1;
      const part = Math.trunc((Math.abs(a0) * 1024) / Math.max(1, Math.abs(a0) + Math.abs(a1)));
      const at = (p: number, q: number) => mm(p + Math.trunc(((q - p) * part) / 1024));
      const x = at(x0, f.x);
      const y = at(y0, f.y);
      const z = at(z0, f.z);
      const off = Math.trunc(((x - k.wx) * k.ux + (z - k.wz) * k.uz) / 1000);
      if (Math.abs(off) <= wallHalf + BALL_R) {
        const lift = fk10WallLift(k, f.t, late);
        if (y + BALL_R <= lift) f.under = 1;
        else if (y - BALL_R < wallH + lift) {
          f.out = FK10_WALL;
          f.outT = f.t;
          f.cx = x;
          f.cy = y;
          f.x = x * 256 + Math.trunc((-k.uz * -256 * BALL_R) / 1000);
          f.z = (z + BALL_R) * 256;
          f.y = y * 256;
          f.vx = Math.trunc(f.vx / 5);
          f.vz = -Math.trunc(f.vz / 4);
          f.vy = Math.trunc(f.vy / 3);
          f.spin = 0;
          return;
        }
      }
    }
  }
  const cross = (plane: number): { x: number; y: number } | null => {
    const p = plane * 256;
    if (z0 <= p || f.z > p) return null;
    const part = Math.trunc(((z0 - p) * 1024) / (z0 - f.z));
    return { x: mm(x0 + Math.trunc(((f.x - x0) * part) / 1024)), y: mm(y0 + Math.trunc(((f.y - y0) * part) / 1024)) };
  };
  // The keeper, as it crosses his plane.
  const kp = aim ? null : cross(FK10_KEEPER_Z);
  if (kp && fk10Saves(fk10Keeper(L, f.k0, f.tx, f.ty, f.t), kp.x, kp.y)) {
    f.out = FK10_SAVED;
    f.outT = f.t;
    f.cx = kp.x;
    f.cy = kp.y;
    f.x = kp.x * 256;
    f.y = Math.max(BALL_R, kp.y) * 256;
    f.z = (FK10_KEEPER_Z + BALL_R) * 256;
    // Pushed away the way he was going.
    f.vx = Math.trunc(f.vx / 5) + (kp.x >= f.k0 ? 70 : -70) * 256;
    f.vy = Math.max(0, Math.trunc(f.vy / 4)) + 20 * 256;
    f.vz = Math.trunc(Math.abs(f.vz) / 6);
    f.spin = 0;
    return;
  }
  // The goal line: in, off the frame, or past it.
  const g = cross(0);
  if (g) {
    f.cx = g.x;
    f.cy = g.y;
    f.outT = f.t;
    const inX = Math.abs(g.x) <= HALF_W;
    const inY = g.y <= GOAL_H;
    const post = Math.abs(Math.abs(g.x) - (HALF_W + POST_R)) < BALL_R + POST_R && g.y < GOAL_H + POST_R * 2;
    const bar = Math.abs(g.y - (GOAL_H + POST_R)) < BALL_R + POST_R && Math.abs(g.x) < HALF_W + POST_R * 2;
    if (post || bar) {
      f.frame = 1;
      f.x = g.x * 256;
      f.y = g.y * 256;
      if (post) f.vx = Math.trunc((Math.abs(f.vz) * (inX === g.x > 0 ? -1 : 1)) / 4);
      if (bar) f.vy = Math.trunc((Math.abs(f.vz) * (inY ? -1 : 1)) / 4);
      f.vz = inX && inY ? Math.trunc(f.vz / 2) : -Math.trunc(f.vz / 3);
      f.z = inX && inY ? 0 : BALL_R * 256;
      f.spin = 0;
    }
    f.out = inX && inY ? FK10_GOAL : FK10_WIDE;
    return;
  }
  if (f.t >= FK10_FLIGHT_MAX || (f.vz > -25 * 256 && f.y <= BALL_R * 256 + 512)) {
    f.out = FK10_SHORT;
    f.outT = f.t;
    f.cx = mm(f.x);
    f.cy = mm(f.y);
  }
}

export interface Fk10Pitch {
  late: number;
  wallHalf: number;
  wallH: number;
}

/** A struck ball, with the keeper sent to where it will cross his plane (he stays put for one well wide). */
export function fk10Launch(k: Fk8Kick, L: Fk8LevelSettings, pitch: Fk10Pitch, sx: number, sz: number, s: Fk10Strike, k0: number, mistimed: boolean): Fk10Fly {
  const f: Fk10Fly = { t: 0, x: sx * 256, y: BALL_R * 256, z: sz * 256, vx: s.vx, vy: s.vy, vz: s.vz, spin: s.spin, k0, tx: k0, ty: FK10_CHEST, out: mistimed ? FK10_MISTIMED : 0, outT: 0, cx: 0, cy: 0, past: 0, under: 0, frame: 0 };
  if (mistimed) return f;
  const p = { ...f, past: 1 };
  while (!p.out && p.z > FK10_KEEPER_Z * 256) fk10FlyTick(p, k, L, pitch.late, pitch.wallHalf, pitch.wallH, true);
  const x = Math.trunc(p.x / 256);
  if (Math.abs(x) < 4400 && Math.trunc(p.y / 256) < 3300) {
    f.tx = x;
    f.ty = Math.trunc(p.y / 256);
  }
  return f;
}
