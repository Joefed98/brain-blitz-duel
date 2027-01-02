/**
 * Roofbound, the lava sprint (flipRev 19): where everything stands on the screen. The cave is seen straight down its middle and never
 * turns: every surface runs to one point, so a surface is a wedge of the screen, and the wedge a finger lands in is the surface it means.
 * The picture, the finger and the checks all read this one place. Display only: no sim reads it.
 */
import type { CanvasSize } from "./engine";

export interface FrLane {
  /** Its middle at the Captain's depth, a step along it (a unit), its length, a step into the rock (a unit), how far its line is from the middle. */
  mid: readonly [number, number];
  e: readonly [number, number];
  len: number;
  n: readonly [number, number];
  h: number;
  /** How far he is turned when he stands on it (0 is upright). */
  up: number;
}
export interface FrWay {
  W: number;
  H: number;
  /** Screen px to one px of the 390 wide drawing, and the middle of the hall on the screen. */
  k: number;
  cx: number;
  cy: number;
  /** How far the hall is squeezed into a shorter screen. */
  fy: number;
  corners: readonly (readonly [number, number])[];
  lanes: readonly FrLane[];
}

/** The hall, three surfaces a side, at the Captain's depth: clockwise from the foot of the middle. Surface i lies between corner i and the next. */
const BASE = [[0, 286], [-186, 186], [-186, -178], [0, -276], [186, -178], [186, 186]] as const;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
let last: FrWay | null = null;
export function frWay(size: CanvasSize): FrWay {
  if (last && last.W === size.width && last.H === size.height) return last;
  const k = Math.min(size.width / 390, size.height / 500),
    fy = clamp(size.height / k / 792, 0.62, 1.12),
    corners = BASE.map(([x, y]) => [x, y * fy] as const);
  const lanes = corners.map((a, i): FrLane => {
    const b = corners[(i + 1) % 6]!,
      mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const,
      ex = b[0] - a[0],
      ey = b[1] - a[1],
      len = Math.hypot(ex, ey);
    let n: [number, number] = [ey / len, -ex / len],
      h = mid[0] * n[0] + mid[1] * n[1];
    if (h < 0) {
      n = [-n[0], -n[1]];
      h = -h;
    }
    return { mid, e: [ex / len, ey / len], len, n, h, up: Math.atan2(-n[0], n[1]) };
  });
  return (last = { W: size.width, H: size.height, k, cx: size.width / 2, cy: size.height * 0.505, fy, corners, lanes });
}
/** The surface under a finger: the wedge it is in, right to the edge of the screen. */
export function frLaneAt(size: CanvasSize, x: number, y: number): number {
  const w = frWay(size),
    px = x - w.cx,
    py = y - w.cy;
  let best = 0,
    most = -Infinity;
  w.lanes.forEach((l, i) => {
    const q = (px * l.n[0] + py * l.n[1]) / l.h;
    if (q > most) {
      most = q;
      best = i;
    }
  });
  return best;
}
/** How large something is drawn, so many metres ahead of him (1 at his own depth). The distance shrinks gently, so that far dangers are large enough to read. */
export const FR_DEPTH = 6.5,
  FR_POWER = 0.8;
export const frScale = (z: number): number => Math.pow(FR_DEPTH / (FR_DEPTH + Math.max(-6.2, z)), FR_POWER);
/** Where a point on a surface is drawn: metres ahead of him, across (-1 to 1), and up off it (px at his depth). */
export function frPoint(w: FrWay, lane: number, z: number, across = 0, up = 0): { x: number; y: number; s: number } {
  const l = w.lanes[lane]!,
    s = frScale(z) * w.k;
  return { x: w.cx + (l.mid[0] + (l.e[0] * across * l.len) / 2 - l.n[0] * up) * s, y: w.cy + (l.mid[1] + (l.e[1] * across * l.len) / 2 - l.n[1] * up) * s, s };
}
/** A surface with no way along it stands in towards the middle by this much. */
export const FR_RAISED = 0.88;
/** How far ahead a danger begins to glow (m), and a boulder to drop its dust: a second and a half at 40 m/s, and never under a second and a quarter. */
export const FR_WARN = 62,
  FR_DUST = 58;
