/**
 * Top Bins freekickRev 11 (sports feel, 30 Dec 2026, docs/arcade-standard/freekick.md): the player draws the shot. The line's
 * end is where the ball goes, always; its bow is the ball's bend; how briskly it was drawn is the pace, and nothing else.
 *
 * This module turns a drawn line into a strike for freekickRev 10's flight (freekickV10.ts: gravity, drag, spin, wind),
 * integers only (rule 1). It aims by flying the ball: the strike is corrected until the flight itself crosses the goal line
 * at the line's end, wind and all, so the preview (the same flight, from the same strike) is the shot.
 *
 * The wall takes pace, never aim: a line that would hit it is struck at the fastest pace that still clears it (over the
 * top, or low under a jump). Going round it, or past it, keeps the pace. When no pace clears it the shot is the one drawn,
 * and it hits the wall, as the preview shows.
 */
import { clampInt, isqrt } from "./engine";
import { FK10_G, FK10_WALL, fk10FlyTick, type Fk10Fly, type Fk10Pitch, type Fk10Strike } from "./freekickV10";
import type { Fk8Kick, Fk8LevelSettings } from "./freekickV8";

/* ------------------------------------------------------------------ Trial numbers (Joe tunes these) */

/** The line as the log keeps it: its end (cm across the goal line, cm up), its bow (cm at the middle, + right), its briskness (0…1000). */
export const FK11_X_MAX = 600;
export const FK11_Y_MAX = 400;
export const FK11_BOW_MAX = 300;
/** The pace of the slowest and the briskest line (mm a tick; 20 and 29 m/s), and the slowest the wall can make it. */
export const FK11_PACE_LO = 335;
export const FK11_PACE_HI = 485;
export const FK11_PACE_FLOOR = 235;
export const FK11_PACE_STEP = 10;
/** A line ending this low (cm) is a low drive: it skims the grass and goes under a jumping wall. */
export const FK11_LOW = 45;
/** A low drive is always struck firmly (mm a tick, at the least), so it reaches; its hop (mm). */
export const FK11_DRIVE_LO = 430;
export const FK11_HOP = 220;
/** A bow under this (cm) is a straight line; the most spin a bow can ask for (rain takes its share). */
export const FK11_BOW_DEAD = 14;
export const FK11_SPIN_MAX = 2600;
/** The run-up, from the finger lifting to the boot on the ball (ticks). */
export const FK11_RUN = 11;
/** The steepest strike (permille of its run). */
const RISE_MAX = 900;

export interface Fk11Line {
  a: number;
  b: number;
  c: number;
  d: number;
}
export interface Fk11Shot {
  strike: Fk10Strike;
  /** 1 when no pace clears the wall. */
  blocked: number;
  /** 1 when the wall cost it pace. */
  eased: number;
}

/** The pace a line asks for (mm a tick). */
export const fk11Pace = (d: number): number => FK11_PACE_LO + Math.trunc((clampInt(d, 0, 1000) * (FK11_PACE_HI - FK11_PACE_LO)) / 1000);

const BALL_R = 110;
const start = (sx: number, sz: number, s: Fk10Strike, past: number): Fk10Fly => ({ t: 0, x: sx * 256, y: BALL_R * 256, z: sz * 256, vx: s.vx, vy: s.vy, vz: s.vz, spin: s.spin, k0: 0, tx: 0, ty: 0, out: 0, outT: 0, cx: 0, cy: 0, past, under: 0, frame: 0 });

/** The strike from (sx, sz) that lands on (tx, ty) mm at `pace` with `bow` mm of bend, or null when that pace cannot reach it. */
function aim(k: Fk8Kick, L: Fk8LevelSettings, sx: number, sz: number, tx: number, ty: number, bow: number, pace: number): Fk10Strike | null {
  const v = pace * 256;
  const d = isqrt((tx - sx) * (tx - sx) + sz * sz) || 1;
  const cap = Math.trunc((FK11_SPIN_MAX * L.curlPermille) / 1000);
  // The spin whose bend at the middle of the run is the line's bow.
  const spin = clampInt(-Math.trunc((bow * 1_680_000 * pace) / (d * d)), -cap, cap);
  const low = ty <= FK11_LOW * 10;
  // First guess: no drag, and the bend's own lead.
  let across = tx + Math.trunc((-4 * d * d * spin) / (1_680_000 * pace));
  let rise = low ? Math.trunc((isqrt(2 * FK10_G * FK11_HOP * 256) * 1000) / v) : Math.trunc(((ty - BALL_R) * 1000) / d) + Math.trunc((FK10_G * d * 500) / (256 * pace * pace));
  for (let i = 0; i < 14; i++) {
    if (rise > RISE_MAX) return null;
    const hx = across - sx;
    const h = isqrt(hx * hx + sz * sz) || 1;
    const run = Math.trunc((v * 1000) / isqrt(1_000_000 + rise * rise));
    const s: Fk10Strike = { vx: Math.trunc((run * hx) / h), vz: -Math.trunc((run * sz) / h), vy: Math.trunc((run * rise) / 1000), spin, pace, low: low ? 1 : 0 };
    const f = start(sx, sz, s, 1);
    while (!f.out) fk10FlyTick(f, k, L, 0, 0, 0, true);
    if (f.z > 256 * BALL_R) {
      // Dropped short: lift it.
      if (low) return null;
      rise += 60;
      continue;
    }
    const ex = tx - f.cx;
    const ey = low ? 0 : ty - f.cy;
    if (Math.abs(ex) <= 3 && Math.abs(ey) <= 3) return s;
    across += ex;
    // A small correction always moves it.
    const up = Math.trunc((ey * 1000) / d);
    rise += up || (ey > 3 ? 1 : ey < -3 ? -1 : 0);
    if (!up && Math.abs(ex) <= 3 && Math.abs(ey) <= 24) return s;
  }
  return null;
}

/** Whether a strike flies into the wall. */
function walled(k: Fk8Kick, L: Fk8LevelSettings, p: Fk10Pitch, sx: number, sz: number, s: Fk10Strike): boolean {
  const f = start(sx, sz, s, 0);
  while (!f.out && !f.past) fk10FlyTick(f, k, L, p.late, p.wallHalf, p.wallH, true);
  return f.out === FK10_WALL;
}

/** The shot a drawn line makes from (sx, sz): the sim's own, and the preview's. */
export function fk11Shot(k: Fk8Kick, L: Fk8LevelSettings, p: Fk10Pitch, sx: number, sz: number, e: Fk11Line): Fk11Shot {
  const tx = clampInt(e.a, -FK11_X_MAX, FK11_X_MAX) * 10;
  const ty = Math.max(BALL_R, clampInt(e.b, 0, FK11_Y_MAX) * 10);
  const c = clampInt(e.c, -FK11_BOW_MAX, FK11_BOW_MAX);
  const bow = Math.abs(c) < FK11_BOW_DEAD ? 0 : c * 10;
  const low = ty <= FK11_LOW * 10;
  const want = low ? Math.max(FK11_DRIVE_LO, fk11Pace(e.d)) : fk11Pace(e.d);
  let first: Fk10Strike | null = null;
  for (let pace = want; pace >= FK11_PACE_FLOOR; pace -= FK11_PACE_STEP) {
    const s = aim(k, L, sx, sz, tx, ty, bow, pace);
    if (!s) continue;
    if (!walled(k, L, p, sx, sz, s)) return { strike: s, blocked: 0, eased: pace < want ? 1 : 0 };
    first ??= s;
  }
  // Too far for that pace: the slowest that reaches.
  for (let pace = want + FK11_PACE_STEP; !first && pace <= FK11_PACE_HI + 60; pace += FK11_PACE_STEP) {
    first = aim(k, L, sx, sz, tx, ty, bow, pace);
    if (first && !walled(k, L, p, sx, sz, first)) return { strike: first, blocked: 0, eased: 0 };
  }
  // Nothing clears it: the line as drawn.
  return { strike: first ?? { vx: 0, vy: 0, vz: -FK11_PACE_HI * 256, spin: 0, pace: FK11_PACE_HI, low: 1 }, blocked: 1, eased: 0 };
}

/** The flight of a shot with nobody in goal, a point a tick (mm), for the preview; `wall` where it hits the wall. */
export function fk11Path(k: Fk8Kick, L: Fk8LevelSettings, p: Fk10Pitch, sx: number, sz: number, s: Fk10Strike): { pts: { x: number; y: number; z: number }[]; out: number; cx: number; cy: number } {
  const f = start(sx, sz, s, 0);
  const pts = [{ x: sx, y: BALL_R, z: sz }];
  while (!f.out) {
    fk10FlyTick(f, k, L, p.late, p.wallHalf, p.wallH, true);
    if (!f.out) pts.push({ x: f.x / 256, y: f.y / 256, z: f.z / 256 });
  }
  pts.push({ x: f.cx, y: f.cy, z: f.out === FK10_WALL ? f.z / 256 : 0 });
  return { pts, out: f.out, cx: f.cx, cy: f.cy };
}

/* ------------------------------------------------------------------ the hand (input mapping only; never read by the sim) */

/** How far past a corner target its pull reaches (percent of its radius), and how far outside the frame a line is still let in (mm). */
export const FK11_PULL = 140;
export const FK11_LET_IN = 280;

/**
 * Where a finger's line is taken to end on the goal line (mm): drawn gently into a top corner the nearer it is to its middle,
 * and just inside the frame when it is only just outside. The line on the screen shows the place this gives, always.
 */
export function fk11Magnet(corners: readonly { x: number; y: number; r: number }[], x: number, y: number): { x: number; y: number; corner: number } {
  const wide = 3660 - 150;
  const bar = 2440 - 150;
  let ax = Math.abs(x) > wide && Math.abs(x) <= 3660 + FK11_LET_IN ? Math.sign(x) * wide : x;
  let ay = y > bar && y <= 2440 + FK11_LET_IN ? bar : y;
  for (const c of corners) {
    const reach = (c.r * FK11_PULL) / 100;
    const d = Math.hypot(ax - c.x, ay - c.y);
    if (d >= reach) continue;
    const k = d / reach;
    ax = c.x + (ax - c.x) * k;
    ay = c.y + (ay - c.y) * k;
    return { x: ax, y: ay, corner: Math.hypot(ax - c.x, ay - c.y) <= c.r - 110 ? Math.sign(c.x) : 0 };
  }
  return { x: ax, y: ay, corner: 0 };
}
