/**
 * What a drawn line does to the ball: the same ball as the clips (prototype/ball.ts: gravity, drag, spin, bounce, skid, roll, grass), with
 * one change for the thumb. A pass drawn at an ordinary speed now has the right weight for its own length; slower is softer, faster is
 * harder. Nothing touches the ball after the boot.
 */
import { DT, R, fly, shotPace, type Pt } from "../prototype/ball";
export { DT, R, type Pt };
/** Where the line ends, its bow (m at half way, + right of the way it goes) and how briskly it was drawn (0 … 1). `up`: a dip first. */
export interface Kick { type: "pass" | "lob" | "shot"; x: number; y: number; z: number; bow: number; power: number; head?: boolean; up?: boolean }
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v)), hyp = Math.hypot, BEND = 0.34;

/** The pace that brings a ball along the grass to its end at a good pace to take, by distance. */
const RIGHT: number[] = [];
function right(d: number): number {
  if (!RIGHT.length) for (let m = 0; m <= 44; m++) {
    let lo = 4, hi = 30;
    for (let i = 0; i < 18; i++) { const v = (lo + hi) / 2, p = fly(0, R, 0, { x: 0, y: 0, z: -v }, 0, 260, (q) => -q.z >= m), e = p[p.length - 1]!; if (-e.z >= m && e.v >= 7.6 + m * 0.08) hi = v; else lo = v; }
    RIGHT.push(hi);
  }
  const i = clamp(d, 0, 43.9), n = Math.floor(i);
  return RIGHT[n]! + (RIGHT[n + 1]! - RIGHT[n]!) * (i - n);
}
/** 0.64 of the right weight for the slowest line, 1.28 for the quickest, and just right in the middle. */
export const passPace = (d: number, p: number): number => right(d) * (p < 0.5 ? 0.64 + 0.72 * clamp(p, 0, 1) : 0.72 + 0.56 * clamp(p, 0, 1));

export function strike(x: number, y: number, z: number, k: Kick): Pt[] {
  const d = hyp(k.x - x, k.z - z) || 1, lob = k.type === "lob" || !!k.up, shot = k.type === "shot" && !lob;
  const up = lob ? (k.type === "shot" ? 0.72 : ((53 - 25 * k.power) * Math.PI) / 180) : 0;
  let v0 = lob ? Math.sqrt((9.81 * d) / Math.max(0.3, Math.sin(2 * up))) * 1.05 : shot ? (k.head ? 11 + 6 * k.power : shotPace(k.power)) : passPace(d, k.power);
  let vy = shot ? ((k.y - y) * v0) / d + (9.81 * d) / (2 * v0) : 0;
  const along = lob ? Math.cos(up) : 0.88, T = d / Math.max(4, v0 * along);
  const spin = Math.abs(k.bow) < 0.12 ? 0 : clamp((-8 * k.bow) / (T * T) / (BEND * v0 * along), -1, 1), base = Math.atan2(k.x - x, k.z - z);
  let turn = 0, path: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const a = base + turn, h = lob ? v0 * Math.cos(up) : v0, u = lob ? v0 * Math.sin(up) : vy, f = shot ? v0 / hyp(h, u) : 1;
    path = fly(x, y, z, { x: Math.sin(a) * h * f, y: u * f, z: Math.cos(a) * h * f }, spin, 210);
    let j = path.findIndex((p) => hyp(p.x - x, p.z - z) >= d);
    if (j < 0) j = path.length - 1;
    const p = path[j]!, miss = Math.atan2(k.x - x, k.z - z) - Math.atan2(p.x - x, p.z - z), m = Math.atan2(Math.sin(miss), Math.cos(miss));
    turn += m;
    let ey = 0;
    if (shot) { ey = k.y - p.y; vy += ((ey * v0) / d) * 0.9; }
    if (lob) {
      const down = path.findIndex((q, n) => n > 3 && q.y <= k.y && q.y < path[n - 1]!.y), got = down > 0 ? hyp(path[down]!.x - x, path[down]!.z - z) : d * 1.3;
      ey = got - d; v0 *= clamp(Math.sqrt(d / Math.max(1, got)), 0.8, 1.25);
    }
    if (Math.abs(m) * d < 0.03 && Math.abs(ey) < 0.06) break;
  }
  return path;
}
/** Where on its path the line ends. */
export function endOf(path: Pt[], k: Kick): number {
  const a = path[0]!, d = hyp(k.x - a.x, k.z - a.z);
  let e = path.findIndex((p) => hyp(p.x - a.x, p.z - a.z) >= d - 0.05);
  if (k.type === "lob") { const n = path.findIndex((p, i) => i > 4 && p.y <= k.y && p.y < path[i - 1]!.y); if (n > 0) e = n; }
  return e < 1 ? path.length - 1 : e;
}
