/**
 * Slipstream's 3D view (display only; docs/arcade-standard/slipstream.md): the banked velodrome the race is drawn on
 * and the chase camera behind your bike. Never imported by the sim or the server replay. The renderer draws through
 * it, and the skill-band bots and the oracle ask it what the camera shows (`slipstreamSees`), so a bot never reacts to
 * a rival a player could not see.
 *
 * The track: a 250 m oval (two straights and two half-circle bends, measured on the inside lane's line), banked 13° on
 * the straights and 42° in the bends, ridden anticlockwise with the infield on the left. The sim's race is
 * one-dimensional (distance and lane): a rider at distance `pos` and lane `lat` (0 inside … 256 outside) stands on
 * the track `pos mod 250 m` round from the start line, `trackE(lat)` metres up the banking from its inner edge.
 *
 * The camera: on the track 3 m behind you in your lane, 3.8 m above it (Apex's steep chase angle, so the boards fill
 * the tall screen), looking at a point 21 m ahead of you, the picture rolled with the banking (a third of it), focal
 * 280 world px (a 70° view across the 390 px world).
 */
import { chaseCam, chaseOnScreen, type ChaseCam, type V3 } from "./chaseCam";

export const SV_W = 390;
export const SV_H = 720;
/** The HUD strip's foot: the world below it is the view. */
export const SV_HUD_H = 46;

/** The inside lane's line: bend radius and straights (m), 250 m round. */
export const SV_R = 24;
export const SV_LAP = 250;
export const SV_LS = (SV_LAP - 2 * Math.PI * SV_R) / 2;
/** The track's surface across, m up the banking from its inner edge: the blue band inside it, the lanes, the fence. */
export const SV_BAND = 0.9;
export const SV_IN_E = 1.5;
export const SV_OUT_E = 3.3;
export const SV_TRACK_E = 7;
/** Banking (radians): straights and bends, eased over this many metres either side of a bend's ends. */
const BANK_STRAIGHT = (13 * Math.PI) / 180;
const BANK_BEND = (42 * Math.PI) / 180;
const BANK_EASE = 14;

/** A lane position's metres up the banking (lat 0 inside … 256 outside). */
export function trackE(lat: number): number {
  return SV_IN_E + ((SV_OUT_E - SV_IN_E) * lat) / 256;
}

/** Banking at `s` metres round the lap. */
export function bankAt(s: number): number {
  const m = ((s % SV_LAP) + SV_LAP) % SV_LAP;
  const bend = Math.PI * SV_R;
  // Distance into the nearest bend (negative before it), for both bends.
  const starts = [SV_LS, 2 * SV_LS + bend];
  let best = -Infinity;
  for (const a of starts) {
    for (const off of [0, SV_LAP, -SV_LAP]) {
      const into = m - (a + off);
      // Inside the bend: full banking; within BANK_EASE of either end: eased.
      const inBend = into >= 0 && into <= bend ? 1 : into < 0 ? 1 + into / BANK_EASE : 1 - (into - bend) / BANK_EASE;
      best = Math.max(best, inBend);
    }
  }
  const t = Math.max(0, Math.min(1, best));
  const e = t * t * (3 - 2 * t);
  return BANK_STRAIGHT + (BANK_BEND - BANK_STRAIGHT) * e;
}

/** The inside lane's line at `s` (plane x, z) and its heading (radians; forward = (cos, sin) in x, z). */
export function lineAt(s: number): { x: number; z: number; h: number } {
  let m = ((s % SV_LAP) + SV_LAP) % SV_LAP;
  const R = SV_R;
  const L = SV_LS;
  const bend = Math.PI * R;
  if (m < L) return { x: R, z: -L / 2 + m, h: Math.PI / 2 };
  m -= L;
  if (m < bend) {
    const p = m / R;
    return { x: R * Math.cos(p), z: L / 2 + R * Math.sin(p), h: Math.PI / 2 + p };
  }
  m -= bend;
  if (m < L) return { x: -R, z: L / 2 - m, h: (3 * Math.PI) / 2 };
  m -= L;
  const p = m / R;
  return { x: -R * Math.cos(p), z: -L / 2 - R * Math.sin(p), h: (3 * Math.PI) / 2 + p };
}

/**
 * A point on the track surface: `s` metres round, `e` metres up the banking from its inner edge (negative: on the
 * flat blue band and the infield), `up` metres above the surface.
 */
export function trackPoint(s: number, e: number, up = 0): V3 {
  const l = lineAt(s);
  // The outward direction (right of the heading).
  const ox = Math.sin(l.h);
  const oz = -Math.cos(l.h);
  const b = e > 0 ? bankAt(s) : 0;
  const across = e > 0 ? e * Math.cos(b) : e;
  const h = e > 0 ? e * Math.sin(b) : 0;
  // The inner edge sits SV_IN_E inside the inside lane's line.
  const d = across - SV_IN_E;
  return { x: l.x + ox * d, y: h + up, z: l.z + oz * d };
}

export const SV_CAM_BACK = 3;
export const SV_CAM_UP = 3.8;
export const SV_CAM_LOOK = 21;
export const SV_CAM_LOOK_UP = 0.5;
export const SV_FOCAL = 280;
export const SV_CAM_ROLL = 1 / 3;
/** The image centre (world px). */
export const SV_CX = SV_W / 2;
export const SV_CY = 290;

/** The chase camera behind a rider at race distance `pos` (1/256 m) and lane `lat` (or `rideE` m up the banking). */
export function slipstreamCam(pos: number, lat: number, rideE?: number): ChaseCam {
  const s = pos / 256;
  // The art follows you up the banking on a swoop (`rideE`, display only); the bots' view never climbs.
  const e = rideE ?? trackE(lat);
  const at = trackPoint(s + SV_CAM_LOOK, e, SV_CAM_LOOK_UP);
  const from = trackPoint(s - SV_CAM_BACK, e, SV_CAM_UP);
  // The banking leans the picture: the track rises to the right (outside), so the horizon tips.
  const roll = -SV_CAM_ROLL * (bankAt(s) - BANK_STRAIGHT);
  return chaseCam(from, at, roll, SV_FOCAL, SV_CX, SV_CY, 0.25);
}

/** How far up the banking the swoop's climb takes you (m from the inner edge): the gallery's 6.1 m. */
export const SV_HIGH_E = 6.1;

/** Where a rider rides up the banking (m): their lane, or climbing towards SV_HIGH_E (height 0 … 256). */
export function slipstreamRideE(lat: number, height: number): number {
  const e = trackE(lat);
  return e + ((SV_HIGH_E - e) * height) / 256;
}

/** A rider's body centre (1 m above the track) at race distance `pos` and lane `lat`. */
export function riderPoint(pos: number, lat: number, up = 1): V3 {
  return trackPoint(pos / 256, trackE(lat), up);
}

/**
 * Whether the camera behind you shows a rival at `pos` / `lat` (their body centre inside the view below the HUD
 * strip): what a player can see on the screen, so what a bot may react to.
 */
export function slipstreamSees(cam: ChaseCam, pos: number, lat: number): boolean {
  return chaseOnScreen(cam, riderPoint(pos, lat), 0, SV_HUD_H, SV_W, SV_H);
}
