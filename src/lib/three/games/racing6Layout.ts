/**
 * Apex's signed look (racingRev 6; looks build, December 2026): the numbers the drawn picture stands on, with no three.js
 * so the checks can measure them. Display only: nothing here writes to the sim, the input log or a score.
 *
 * The camera is the signed one (direction-fix/racing: 3.9 m up and 5.7 m behind a car 2.03 m wide, tipped down so the
 * horizon lies in the top quarter), scaled to the car the sim collides, which is 2.42 m wide.
 */
import { RACING_CAR_HALF, RACING_SEG, RACING_TOTAL, racingBalanceSpeed, racingSegAt, racingTrackOf, type RacingState } from "@/lib/arcade/racing";
import { courseGhostsMost } from "@/lib/arcade/courseGhosts.renderer";
import type { CameraPose } from "../projection";
import { CAR_HALF_M, easeIn, gradeAt, headingAt, LAT_M, pointAt, S_M, speedMs, type RacingPath } from "./racing3dLayout";

/** The model's own half width (m): the outer face of its rear tyres (0.82 m out, 0.196 m to the hub's cap). */
export const CAR6_MODEL_HALF = 0.82 + 0.19646;
/** What the model is drawn at, so its tyres reach the sim's collision edges. */
export const CAR6_SCALE = CAR_HALF_M / CAR6_MODEL_HALF;
/** Wheels: out, up, and along (front, rear), in the model's metres. */
export const WHEEL6 = { x: 0.82, r: 0.36, half: 0.19646, front: 1.62, rear: -1.72 } as const;
export const CAR6_YAW_MAX = 0.087;
export const CAR6_STEER_MAX = 0.12;

/** The outline that reaches furthest out (model metres, x right, z forward): tyres, wing ends, side pods. */
export const CAR6_FOOTPRINT: readonly (readonly [number, number])[] = (() => {
  const p: [number, number][] = [];
  const box = (x: number, z0: number, z1: number) => {
    for (const z of [z0, z1]) p.push([x, z], [-x, z]);
  };
  box(WHEEL6.x + WHEEL6.half, WHEEL6.rear - WHEEL6.r, WHEEL6.rear + WHEEL6.r);
  box(0.952, 2.22, 2.86);
  box(0.802, -0.6, 0.46);
  return p;
})();
/** How far in the front hubs stand while steered (m), so a turned tyre's corner reaches no further out than a straight one's. */
export function frontHub6(steer: number): number {
  return WHEEL6.x - (WHEEL6.r * Math.abs(Math.sin(steer)) + WHEEL6.half * (Math.cos(steer) - 1));
}
export function frontTyres6(steer: number): [number, number][] {
  const c = Math.cos(steer), s = Math.sin(steer), hub = frontHub6(steer), out: [number, number][] = [];
  for (const side of [-1, 1]) for (const dx of [-WHEEL6.half, WHEEL6.half]) for (const dz of [-WHEEL6.r, WHEEL6.r]) out.push([side * hub + dx * c + dz * s, WHEEL6.front - dx * s + dz * c]);
  return out;
}
/** The width scale and sideways shift (m) that keep the car, turned `yaw` with its front wheels at `steer`, exactly on the sim's collision edges. */
export function car6Fit(yaw: number, steer = 0): { k: number; shift: number } {
  const c = Math.cos(yaw), s = Math.sin(yaw), all = [...CAR6_FOOTPRINT, ...frontTyres6(steer)];
  const ext = (k: number) => {
    let r = -Infinity, l = -Infinity;
    for (const [x, z] of all) {
      const lat = k * x * c + CAR6_SCALE * z * s;
      r = Math.max(r, lat);
      l = Math.max(l, -lat);
    }
    return { r, l };
  };
  let lo = 0.3, hi = CAR6_SCALE;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2, e = ext(m);
    if (e.r + e.l > 2 * CAR_HALF_M) hi = m;
    else lo = m;
  }
  const e = ext(lo);
  return { k: lo, shift: (e.l - e.r) / 2 };
}

/** How the car sits this tick: nose, slide, the lean of its weight into a corner and its dive or squat. */
export function car6Attitude(state: Readonly<RacingState>): { yaw: number; slide: number; roll: number; pitch: number } {
  const track = racingTrackOf(state);
  const c = track.curve[racingSegAt(Math.min(state.s, RACING_TOTAL - 1))]!;
  const over = state.v - racingBalanceSpeed(c);
  const slide = c !== 0 && over > 0 ? Math.min(1, over / 220) : 0;
  const steer = state.wheel / 100;
  const yaw = Math.max(-CAR6_YAW_MAX, Math.min(CAR6_YAW_MAX, steer * 0.05 + Math.sign(c) * slide * 0.06));
  const g = (c * (speedMs(state.v) / 80) ** 2) / 10;
  return { yaw, slide, roll: Math.max(-0.05, Math.min(0.05, g * 0.05 + steer * 0.012)), pitch: state.pedal < 0 ? 0.02 : state.push ? -0.022 : state.pedal > 0 && state.v < 1600 ? -0.014 : 0 };
}

/** The signed camera, in car widths' worth of the mockup's metres (× CAR6_SCALE). */
export const CHASE6 = { back: 5.7, up: 3.9, down: -1.9, ahead: 9, fov: 66, backShort: 1.12, liftShort: 0.7, fovShort: 0.86, near: 0.25, far: 1600 } as const;
/** Inside the tunnel the camera stands this high (m), under the arch. */
export const TUNNEL_EYE_M = 3.05;

export interface Chase6 {
  /** The eased heading to look along (else the road's own). */
  heading?: number;
  /** 0…1: how far the camera has dipped under the tunnel's arch, and the lateral (sim units) it is held to in there. */
  dip?: number;
  dipX?: number;
  /** 0…1: the push-to-pass kick (the car pulls away from the lens and the lens opens). */
  kick?: number;
  /** The car's place across the road that the camera follows (sim units; it trails the car a little). */
  x?: number;
  /** Sideways turn of the look (m at the target; + right) so a marker near the edge stays whole. */
  turn?: number;
}
/** The point `d` metres behind (s, lat) in a straight line, along the lane: on a bend's inside a metre of lane is less than one of road. */
function behind(path: RacingPath, s: number, lat: number, d: number): [number, number, number] {
  const p = pointAt(path, s, lat), step = 0.4 / S_M;
  let q = pointAt(path, s - d / S_M, lat);
  for (let n = 0, at = s - d / S_M; n < 40 && Math.hypot(q[0] - p[0], q[2] - p[2]) < d; n++) q = pointAt(path, (at -= step), lat);
  return q;
}
/** The chase pose for a car at (s, x) on a canvas of width × height CSS px. */
export function chase6Pose(path: RacingPath, s: number, x: number, width: number, height: number, o: Chase6 = {}): CameraPose {
  const tall = height / width > 1.8;
  const k = CAR6_SCALE, dip = o.dip ?? 0, kick = o.kick ?? 0;
  const camX = (o.x ?? x) + ((o.dipX ?? x) - (o.x ?? x)) * dip;
  const p = pointAt(path, s, camX);
  const h = o.heading ?? (headingAt(path, s) + headingAt(path, s + 6 * RACING_SEG)) / 2;
  const fx = Math.sin(h), fz = -Math.cos(h);
  const back = (CHASE6.back * (tall ? 1 : CHASE6.backShort) + kick * 0.7) * k;
  const up = CHASE6.up * k * (1 - dip) + TUNNEL_EYE_M * dip;
  // The road's own slope tips the whole camera, so a crest or a dip never swings the horizon out of the top quarter.
  const g = Math.max(-0.2, Math.min(0.2, (gradeAt(path, s) + gradeAt(path, s + 8 * RACING_SEG)) / 2));
  const down = (CHASE6.down + (tall ? 0 : CHASE6.liftShort)) * k * (1 - dip) + 0.1 * dip;
  const ahead = CHASE6.ahead * k, t = (o.turn ?? 0) * k;
  // In the tunnel the camera keeps to the bore's own middle behind and ahead of the car, so no bend puts it through a wall.
  const mix = (u: number, v: number) => u + (v - u) * dip, b = behind(path, s, camX, back), far = pointAt(path, s + ahead / S_M, camX), me = pointAt(path, s, x);
  const L = Math.hypot(me[0] - b[0], me[2] - b[2]) || 1, a = [me[0] + ((me[0] - b[0]) / L) * ahead * 0.92 + (far[0] - me[0]) * 0.08, 0, me[2] + ((me[2] - b[2]) / L) * ahead * 0.92 + (far[2] - me[2]) * 0.08] as const;
  return {
    eye: [mix(p[0] - fx * back, b[0]), p[1] + up - g * back * 0.6, mix(p[2] - fz * back, b[2])],
    target: [mix(p[0] + fx * ahead - fz * t, a[0]), p[1] + down + g * ahead * 0.6, mix(p[2] + fz * ahead + fx * t, a[2])],
    up: [0, 1, 0],
    fovY: CHASE6.fov * (tall ? 1 : CHASE6.fovShort) + kick * 5,
    near: CHASE6.near,
    far: CHASE6.far,
  };
}

/** The finish's lengths (ms); src/puzzles/racingBox.tsx registers them. */
export const RACING6_FINISH_MS = { win: 3400, clock: 3000, overtaken: 3400 } as const;

export interface End6 {
  s: number;
  x: number;
  speed: number;
}
/**
 * The car after the sim has ended, `t` seconds on: over the line it is the signed slow-motion crossing, drawing to a hold
 * with the chequers just behind its rear wheels and its dial at the speed it crossed at; out of time it brakes to a stop in
 * a straight line. Same camera behind it, no turn, no zoom.
 */
export const RACING6_OVER_M = 3.3;
export function end6Pose(end: Pick<RacingState, "s" | "x" | "v">, win: boolean, t: number): End6 {
  const v0 = speedMs(end.v);
  if (win) return { s: end.s + (RACING6_OVER_M * (1 - Math.exp(-t / 0.3))) / S_M, x: end.x, speed: v0 };
  const stop = Math.max(1.4, Math.min(2.3, v0 / 14)), u = Math.min(t, stop), dec = v0 / stop;
  return { s: end.s + (v0 * u - 0.5 * dec * u * u) / S_M, x: end.x, speed: Math.max(0, v0 - dec * t) };
}

/**
 * The blue car of the signed finishes `t` seconds in: how far ahead of the player's it is (m) and where across the road
 * (sim units). Drawn only, never a player: it drops back as the line is crossed, stays ahead when the clock runs out, or
 * sweeps past. On the left as signed, on the right where the left has no road for it.
 */
export function end6Rival(end: Pick<RacingState, "x">, how: "win" | "clock" | "overtaken", t: number, road: number): { gap: number; x: number } {
  const beside = how === "win" ? 1.6 : RIVAL6_BESIDE, side = end.x * LAT_M - beside >= -road * LAT_M + 0.6 ? -1 : 1, x = end.x + (side * beside) / LAT_M;
  const gap = how === "win" ? -3.0 - 0.6 * easeIn(t, 0, 2.2) : how === "clock" ? 1.2 + 1.7 * easeIn(t, 0, 1.0) : -1.8 + 6.4 * easeIn(t, 0, 2.45);
  return { gap, x };
}
/** The blue car a finish brings on, or none in a live race: there every car is a player's, and it would be taken for one. */
export const end6Car = (...at: Parameters<typeof end6Rival>): ReturnType<typeof end6Rival> | null => (courseGhostsMost() ? null : end6Rival(...at));
const RIVAL6_BESIDE = 1.95;
/** The signed finishes draw the blue car smaller than the player's; only there, where nothing can be hit. */
export const RIVAL6_SIZE = { win: 0.55, clock: 0.74, overtaken: 0.74 } as const;

export const RACING6_CAR_HALF_LAT = RACING_CAR_HALF;
/** How deep the chequered line is painted, in both views (m): two rows of RACING6_SQUARES, from the sim's line on. */
export const RACING6_LINE = 0.3, RACING6_SQUARES = 48;
export { LAT_M };
