/**
 * From a finger to a kick, the way today's drawn shot reads it (freekickRev 11): the sight stands 54 px over the fingertip, the end of the
 * line is where the ball goes, its bow is the bend, how briskly it was drawn is the pace. A small dip under the ball first lifts it.
 * `draw` is the way back, for the made-up players: they use a finger on the glass like anybody else.
 */
import { cameraMatrices, project, unproject, type CameraMatrices } from "@/lib/three/projection";
import { poseOf, type Seat } from "../prototype/camera";
import { R, type Kick } from "./strike";
export interface Pt2 { x: number; y: number; at: number }
type V = { x: number; y: number }; type V3 = { x: number; y: number; z: number };
const hyp = Math.hypot, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const W = 390, H = 792, LIFT = 54, GRAB = 96, ARM = 40, SLOW = 0.7, FAST = 3.4, GAIN = 1.25, DIP = 15;
export const glass = (s: Seat, push = 1): CameraMatrices => cameraMatrices({ ...poseOf(s, push), near: 0.5, far: 1200, up: [0, 1, 0] }, W, H);
let memo: { s: Seat; c: CameraMatrices } | null = null;
export function onGlassOf(s: Seat, p: V3): V { if (memo?.s !== s || s.yaw !== (memo as unknown as { yaw?: number }).yaw) memo = Object.assign({ s, c: glass(s) }, { yaw: s.yaw }); return project(memo!.c, [p.x, p.y, p.z]); }
const sightOf = (b: V, tip: V): V => ({ x: tip.x, y: tip.y - LIFT * clamp(hyp(tip.x - b.x, tip.y - b.y) / 130, 0, 1) });
function tipOf(b: V, s: V): V { let y = s.y; for (let i = 0; i < 30; i++) y = s.y + LIFT * clamp(hyp(s.x - b.x, y - b.y) / 130, 0, 1); return { x: s.x, y }; }
/** Where the ray under a point of the glass meets the goal's own plane. */
function onGoal(c: CameraMatrices, x: number, y: number): V | null {
  const e = c.pose.eye, g = unproject(c, x, y, 0) ?? unproject(c, x, y, 60); if (!g) return null;
  const dz = g[2] - e[2]; if (Math.abs(dz) < 1e-6) return null; const u = -e[2] / dz; return u > 0 ? { x: e[0] + (g[0] - e[0]) * u, y: e[1] + (g[1] - e[1]) * u } : null;
}
export interface Line { kick: Kick; sight: V; dip: boolean }
/** The line a finger has drawn so far, or null while it is still at the ball (lifting there calls it off). */
export function read(c: CameraMatrices, from: V3, pts: readonly Pt2[]): Line | null {
  const tip = pts[pts.length - 1]; if (!tip || pts.length < 2) return null;
  const b = project(c, [from.x, from.y, from.z]), start = pts[0]!;
  // The dip: down under where it landed, and back up, before the line.
  let low = start.y, li = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i]!; if (hyp(p.x - start.x, p.y - start.y) > 85) break; if (p.y > low) { low = p.y; li = i; } }
  const dip = low - start.y >= DIP && tip.y < low - 45 && tip.y < start.y - 12, way = dip ? pts.slice(li) : pts;
  const chord = hyp(tip.x - b.x, tip.y - b.y); if (chord < ARM) return null;
  const s = sightOf(b, tip), g = unproject(c, s.x, s.y, R), goal = onGoal(c, s.x, s.y), far = hyp(from.x, from.z);
  const bar = project(c, [0, 2.44, 0]), foot = project(c, [0, 0, 0]);
  /* How briskly: from leaving the ball to the last real move. */
  let long = 0, last = way[0]!, t0 = last.at, t1 = last.at, off = 0, oi = 0;
  way.forEach((p, i) => { const out = hyp(p.x - b.x, p.y - b.y), d = hyp(p.x - last.x, p.y - last.y), o = ((p.x - b.x) * -(tip.y - b.y) + (p.y - b.y) * (tip.x - b.x)) / chord; if (out > 24 && Math.abs(o) > Math.abs(off)) { off = o; oi = i; } if (out < 24) { t0 = p.at; long = 0; } else if (d >= 1.5) { long += d; t1 = p.at; } last = p; });
  const power = clamp((long / W / (Math.max(30, t1 - t0) / 1000) - SLOW) / (FAST - SLOW), 0, 1);
  const pastLine = !g || g[2] < 0.25, atGoal = goal && Math.abs(goal.x) < 5.6 && goal.y < 4.6 && s.y < foot.y + 3 && s.y > bar.y - 70;
  if (pastLine && atGoal && far < 34) {
    // A shot. A line that ends just outside a post or over the bar is let in, and a top corner pulls a little, as today.
    let { x, y } = goal!; y = Math.max(R, y);
    if (Math.abs(x) > 3.4 && Math.abs(x) < 3.9) x = Math.sign(x) * 3.4; if (y > 2.2 && y < 2.62) y = 2.2;
    const cx = Math.sign(x) * 2.96, d = hyp(x - cx, y - 1.74); if (d < 0.75) { const k = d / 0.75; x = cx + (x - cx) * k; y = 1.74 + (y - 1.74) * k; }
    const m = project(c, [(from.x + x) / 2, 0.9, from.z / 2]), m1 = project(c, [(from.x + x) / 2 + 1, 0.9, from.z / 2]), bow = clamp((off / hyp(m1.x - m.x, m1.y - m.y)) * GAIN, -3, 3);
    return { sight: s, dip, kick: { type: "shot", x, y, z: 0, bow: Math.abs(bow) < 0.2 ? 0 : bow, power, ...(dip ? { up: true } : {}) } };
  }
  const e = g && g[2] > -2 && hyp(g[0] - from.x, g[2] - from.z) < 46 ? g : [clamp(goal?.x ?? 0, -20, 20), 0, 1] as const;
  const x = clamp(e[0], -25, 25), z = clamp(e[2], 0.8, 52), d = hyp(x - from.x, z - from.z) || 1;
  // The bow on the grass: where the line strays most, beside the straight way.
  const p = way[oi]!, sp = sightOf(b, p), q = unproject(c, sp.x, sp.y, R); let bow = 0;
  if (q && Math.abs(off) > 4) bow = (-(q[0] - from.x) * (z - from.z) + (q[2] - from.z) * (x - from.x)) / d * GAIN;
  bow = clamp(bow, -d * 0.3, d * 0.3); if (Math.abs(bow) < Math.max(0.4, d * 0.05)) bow = 0;
  return { sight: s, dip, kick: dip ? { type: "lob", x, y: 1.85, z, bow, power } : { type: "pass", x, y: R, z, bow, power } };
}
/** A finger's path for a kick: `slip` px at the end, `bend` px in the bow, `pace` a factor on the speed. Times in ms from 0. */
export function draw(c: CameraMatrices, from: V3, k: Kick, slip: V = { x: 0, y: 0 }, bend = 0, pace = 1): Pt2[] {
  const b = project(c, [from.x, from.y, from.z]), lob = k.type === "lob" || !!k.up, e = project(c, [k.x, k.type === "shot" ? k.y : R, k.z]), tip = tipOf(b, { x: e.x + slip.x, y: e.y + slip.y });
  const d = hyp(k.x - from.x, k.z - from.z) || 1, nx = -(k.z - from.z) / d, nz = (k.x - from.x) / d, mx = (from.x + k.x) / 2, mz = (from.z + k.z) / 2, chord = hyp(tip.x - b.x, tip.y - b.y) || 1, px = -(tip.y - b.y) / chord, py = (tip.x - b.x) / chord;
  let bow = bend;
  if (k.bow) { if (k.type === "shot") { const m = project(c, [mx, 0.9, mz]), m1 = project(c, [mx + 1, 0.9, mz]); bow += (k.bow / GAIN) * hyp(m1.x - m.x, m1.y - m.y); } else { const m = project(c, [mx, R, mz]), q = project(c, [mx + (nx * k.bow) / GAIN, R, mz + (nz * k.bow) / GAIN]); bow += (q.x - m.x) * px + (q.y - m.y) * py; } }
  const speed = clamp((SLOW + (FAST - SLOW) * k.power) * pace, 0.35, 5) * W, out: Pt2[] = [], n = 18; let at = 0;
  if (lob) for (let i = 0; i <= 8; i++) { const u = i / 8; out.push({ x: b.x, y: b.y + 30 * Math.sin(Math.PI * u), at }); at += 16; }
  let last: V = b; for (let i = out.length ? 1 : 0; i <= n; i++) { const u = i / n, o = 4 * u * (1 - u) * bow, p = { x: b.x + (tip.x - b.x) * u + px * o, y: b.y + (tip.y - b.y) * u + py * o }; at += (hyp(p.x - last.x, p.y - last.y) / speed) * 1000; out.push({ ...p, at }); last = p; }
  return out;
}
/** Whether a finger could draw it: its end, and the finger under it, have to be on the glass. */
export function fits(c: CameraMatrices, from: V3, k: Kick): boolean {
  const b = project(c, [from.x, from.y, from.z]), e = project(c, [k.x, k.type === "shot" ? k.y : R, k.z]), t = tipOf(b, e);
  return e.x > 14 && e.x < W - 14 && e.y > 44 && t.y < H - 26 && hyp(t.x - b.x, t.y - b.y) > ARM + 6;
}
