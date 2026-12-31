/**
 * Where the camera sits for each touch, in two versions. It is told where the ball will be met the moment it is struck, goes there
 * on a soft spring and is still before the ball arrives, so the next line is drawn on a steady picture.
 *   A "high to pass, low to shoot": up in the stand behind the ball with a long lens, then down behind the ball for a shot.
 *   B "over the shoulder": close behind the man on the ball all the way, turning toward where the play goes.
 */
import type { CameraPose } from "@/lib/three/projection";
export type Way = "A" | "B";
export interface Seat { x: number; y: number; z: number; yaw: number; pitch: number; f: number; mode: string }
const W = 390, H = 792, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Yaw 0 looks straight at the goal end; + turns to the right. The point (px, pz) at height py is put at `at` of the screen's height. */
function seat(mode: string, x: number, y: number, z: number, yaw: number, f: number, p: { x: number; y: number; z: number }, at: number): Seat {
  const sx = Math.sin(yaw), cz = -Math.cos(yaw), d = Math.max(1, (p.x - x) * sx + (p.z - z) * cz);
  return { x, y, z, yaw, pitch: Math.atan((y - p.y) / d) - Math.atan(((at - 0.5) * H) / f), f, mode };
}
/** In range and not too wide, the next touch can be a shot. */
export const inRange = (x: number, z: number): boolean => Math.hypot(x, z) < 21.5 && Math.abs(x) < 12.5;
export const wide = (x: number, z: number): boolean => Math.abs(x) >= 12.5 && z < 29;

export function seatFor(way: Way, b: { x: number; y: number; z: number }, free = false, mates: { x: number; z: number }[] = []): Seat {
  const { x, z } = b, s = Math.sign(x) || 1;
  if (inRange(x, z) || free) {
    // The signed shot's seat: the goal across the picture, the ball low in it, on the line from the goal but never far round.
    const d = Math.hypot(x, z) || 1, back = free ? d * 0.4 : Math.max(way === "A" ? 12 : 9, 29 - d), ux = clamp(x / d, -0.42, 0.42), uz = Math.sqrt(1 - ux * ux), D = d + back;
    const f = ((free ? 0.94 : 0.8) * W * D) / 7.32;
    // High enough that the ball sits near the foot of the picture with the bar near the top.
    const up = clamp(((0.55 * H) / f + 0.11 / back - 2.44 / D) / (1 / back - 1 / D), 2.4, free ? 3.4 : 6);
    return seat("shot", x + ux * back - (free ? 0.42 : 0), up, z + uz * back, -Math.asin(ux), f, { x: x * 0.0, y: 2.44, z: 0 }, free ? 0.25 : 0.27);
  }
  // Passing: a long way up and back for A, close behind for B, and in both only as wide as the runners this play was dealt need.
  const w = wide(x, z), far = way === "A";
  const yaw = far ? (w ? -s * 0.8 : clamp(-x * 0.012, -0.2, 0.2)) : w ? -s * 1.02 : clamp(-x * 0.034, -0.42, 0.42);
  return fit(w ? "cross" : "pass", b, mates, yaw, far ? 0.72 : 0.6, far ? 44 : 11.5, far ? [620, 1160] : [350, 640]);
}
/** The ball low in the picture, the runners inside it, looking down at `down` from `dist` away. */
function fit(mode: string, b: { x: number; y: number; z: number }, mates: { x: number; z: number }[], yaw: number, down: number, dist: number, f: [number, number]): Seat {
  const sx = Math.sin(yaw), sz = -Math.cos(yaw), rx = -sz, rz = sx;
  // Somebody to lay it back to: the ball sits higher, so there is room under it for the line and the finger.
  const AT = mates.slice(0, 2).some((m) => (m.x - b.x) * sx + (m.z - b.z) * sz < -0.5) ? 0.64 : 0.79;
  const M = 46;
  // Across the picture, each point is `u` metres over at a depth that shrinks it.
  const pts = [{ u: 0, k: 1 }, ...mates.map((m) => { const on = (m.x - b.x) * sx + (m.z - b.z) * sz, u = (m.x - b.x) * rx + (m.z - b.z) * rz; return { u, k: dist / Math.max(4, dist + on * Math.cos(down)) }; })];
  let best = { f: f[0], c: 0, n: -1 };
  for (let F = f[1]; F >= f[0]; F -= 20) {
    // The camera steps `c` to the side; ours is the step that keeps the ball in and as many runners as it can, first ones first.
    let lo = -(W / 2 - 60) * dist / F, hi = -lo, n = 0;
    for (const p of pts.slice(1)) { const l = p.u - (W / 2 - M) * dist / F / p.k, q = p.u + (W / 2 - M) * dist / F / p.k; if (Math.max(lo, l) <= Math.min(hi, q)) { lo = Math.max(lo, l); hi = Math.min(hi, q); n++; } else { const t = clamp(p.u, -1e9, 1e9); lo = hi = clamp(t > 0 ? l : q, lo, hi); break; } }
    if (n > best.n) best = { f: F, c: clamp(lo === hi ? lo : (Math.min(...pts.slice(0, n + 1).map((p) => p.u)) + Math.max(...pts.slice(0, n + 1).map((p) => p.u))) / 2, lo, hi), n };
  }
  // The wider it has to look, the more it looks down, so the picture stays pitch and not sky.
  const a = down + 0.3 * ((f[1] - best.f) / (f[1] - f[0])), h = Math.sin(a) * dist, back = Math.cos(a) * dist;
  return { x: b.x - sx * back + rx * best.c, y: h, z: b.z - sz * back + rz * best.c, yaw, pitch: a - Math.atan(((AT - 0.5) * H) / best.f), f: best.f, mode };
}

const KEYS = ["x", "y", "z", "yaw", "pitch"] as const;
export class Spring {
  at: Seat;
  private v = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, f: 0 };
  constructor(s: Seat) { this.at = { ...s }; }
  /** `w`: how quick the spring is. It never swings past. */
  to(s: Seat, w: number, dt: number): Seat {
    const n = 2;
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      for (const k of KEYS) { const a = w * w * (s[k] - this.at[k]) - 2 * w * this.v[k]; this.v[k] += a * h; this.at[k] += this.v[k] * h; }
      const l = Math.log(this.at.f), a = w * w * (Math.log(s.f) - l) - 2 * w * this.v.f; this.v.f += a * h; this.at.f = Math.exp(l + this.v.f * h);
    }
    this.at.mode = s.mode;
    return { ...this.at };
  }
}
export function poseOf(s: Seat, push = 1): CameraPose {
  const c = Math.cos(s.pitch);
  return { eye: [s.x, s.y, s.z], target: [s.x + Math.sin(s.yaw) * c * 10, s.y - Math.sin(s.pitch) * 10, s.z - Math.cos(s.yaw) * c * 10], fovY: (2 * Math.atan(H / 2 / (s.f * push)) * 180) / Math.PI };
}
