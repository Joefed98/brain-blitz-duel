/**
 * Crazy Golf's three ideas on its own pier: its holes built by its own builder, its ball, club, power ring, windmill and lights, with the
 * camera moved to follow each idea. Hole points are world px (x across, y towards the tee); the 3D scene is 0.017 m a px.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { MG_AIM, MG_INPUT_PUTT, MG_PAUSE, MG_POWER_MAX, MG_ROLL, MG_SWING } from "../../../../../../src/lib/arcade/minigolf";
import { MG_PRESENT } from "../../../../../../src/lib/arcade/minigolfV5.renderer";
import { Batch, glows, paints, pierCanvases, stripes, type Paints } from "../../../../../../src/lib/three/games/minigolf3dPier";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, type G } from "../_rig/kit";

type P2 = [number, number];
type V = [number, number, number];
const M = 0.017, BALL = 5 * M, U = 256;
const at = (x: number, y: number, h = 0): V => [x * M, h, y * M];
/** The game's own paints (its cream, red, brass, turf), for the pieces a hole does not have yet. */
const P: Paints = typeof document === "undefined" ? (null as any) : paints(await pierCanvases(), []);

interface Stroke { from: number; hit: number; dir: P2; power: number }
interface Shot { hole: (h: any) => void; id: number; pos: (t: number) => P2; lift?: (t: number) => number; strokes: Stroke[]; holed: number; eye: (t: number) => V; target: (t: number) => V; native?: number; fov?: (t: number) => number }
const TICKS = 6 / 60;
const edit = (o: Shot) => (s: any, t: number) => {
  s.hole = 1; s.strokes = 1; s.pauseUntil = 0; s.holed = [1, 0, 0, 0, 0]; s.taken = [3, 0, 0, 0, 0]; s.over = 0;
  const h = s.course[1]; o.hole(h); h.holeId = o.id;
  const [x, y] = o.pos(t); s.x = Math.round(x * U); s.y = Math.round(y * U);
  if (t >= o.holed) { s.x = 195 * U; s.y = 119 * U; }
  const now = o.strokes.find((q) => t >= q.from && t < q.hit), last = [...o.strokes].reverse().find((q) => t >= q.hit);
  MG_PRESENT.aim = null; MG_PRESENT.trail = []; MG_PRESENT.juice = []; MG_PRESENT.seen.strokes = 1;
  s.sw = null; s.air = s.hop = 0; s.phase = MG_AIM; s.rollTicks = 0;
  if (now) {
    const swing = t > now.hit - TICKS, a = now.dir;
    if (swing) { s.phase = MG_SWING; s.fromX = s.x; s.fromY = s.y; s.sw = { k: MG_INPUT_PUTT, a: a[0] * 4096, b: a[1] * 4096, c: Math.round(now.power * MG_POWER_MAX), at: s.tick + (now.hit - t) * 60 }; }
    else MG_PRESENT.aim = { dx: a[0], dy: a[1], power: now.power * ease(t, Math.max(now.from + 0.05, now.hit - 0.72), now.hit - TICKS - 0.06), chip: false } as any;
  } else if (last) {
    const f = o.pos(last.hit); s.phase = MG_ROLL; s.rollTicks = Math.round((t - last.hit) * 60); s.fromX = f[0] * U; s.fromY = f[1] * U;
    s.sw = { k: MG_INPUT_PUTT, a: last.dir[0] * 4096, b: last.dir[1] * 4096, c: Math.round(last.power * MG_POWER_MAX), at: s.tick - (t - last.hit) * 60 };
    const cups: { x: number; y: number }[] = [];
    if (t < o.holed && !o.lift) for (let u = Math.max(last.hit, t - 0.55); u < t; u += 0.02) { const q = o.pos(u); cups.push({ x: q[0] * U, y: q[1] * U }); }
    MG_PRESENT.trail = cups;
  }
  if (t >= o.holed) { s.phase = MG_PAUSE; s.holed[1] = 1; s.taken[1] = 2; s.sw = null; s.holedTick = s.tick - Math.round((t - o.holed) * 60); s.pauseUntil = s.tick + 60; MG_PRESENT.trail = []; }
};
const hooks = (o: Shot): Scene["hooks"] => ({
  "minigolf3dLayout.mg3dPose": (f, a, t) => { const p = f(...a), k = o.native ? ease(t, o.native - 0.5, o.native) : 1; if (o.native && t < o.native - 0.5) return p; const e = o.eye(t), g = o.target(t), m = (u: V, v: V) => u.map((q, i) => mix(q, v[i]!, k)) as V; return { ...p, eye: m(p.eye, e), target: m(p.target, g), fovY: mix(p.fovY, o.fov?.(t) ?? 58, k) }; },
  "minigolf3dLayout.mg3dBallLift": (_f, _a, t) => o.lift?.(t) ?? 0,
});
const bare = (h: any) => { h.windmills = []; h.gates = []; h.tunnels = []; h.pads = []; h.loops = []; h.logs = []; h.rocks = []; h.towers = []; h.planters = []; h.sands = []; h.sandGroups = undefined; h.segs = h.segs.filter((q: any) => q.r === 0); h.tall = []; };
const lay = (h: any, walls: any[]) => { h.logs = walls; h.segs.push(...walls); };
const wall = (ax: number, ay: number, bx: number, by: number, r = 5) => ({ ax: ax * U, ay: ay * U, bx: bx * U, by: by * U, r: r * U });
const circle = (x: number, y: number, r: number) => ({ x: x * U, y: y * U, r: r * U });
/** A point along a line of points, by share of its length. */
const along = (pts: V[], k: number): V => { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1]! + Math.hypot(...pts[i]!.map((v, j) => v - pts[i - 1]![j]!))); const w = clamp(k) * d.at(-1)!; let i = 1; while (i < d.length - 1 && d[i]! < w) i++; const u = (w - d[i - 1]!) / (d[i]! - d[i - 1]!); return pts[i]!.map((v, j) => mix(pts[i - 1]![j]!, v, u)) as V; };
const roll = (from: P2, to: P2, k: number): P2 => [mix(from[0], to[0], k), mix(from[1], to[1], k)];
/** A putt slowing down: most of the way early. */
const slow = (k: number, p = 1.5) => 1 - (1 - clamp(k)) ** p;
const keep = (g: T.Object3D) => { g.traverse((o) => { o.userData.keep = true; if ((o as any).isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const ballOn = (g: G, o: Shot, t: number, up = 0): V => { const [x, y] = o.pos(t); return g.at3(x * M, BALL + (o.lift?.(t) ?? 0) + up, y * M) as unknown as V; };
/** Grass cut up by a ball or a club: short blades and a little dust. */
function turf(g: G, p: V, age: number, n = 14) {
  if (age < 0 || age > 0.5) return;
  const [x, y, k] = g.at3(...p), c = g.c; c.save();
  for (let i = 0; i < n; i++) { const a = -0.3 - 2.5 * ((i * 0.618) % 1), v = (0.5 + ((i * 0.37) % 1)) * k * 0.9, px = x + Math.cos(a) * v * age, py = y + Math.sin(a) * v * age + 1.6 * k * age * age; c.strokeStyle = `rgba(${i % 2 ? "120,190,70" : "70,140,45"},${1 - age / 0.5})`; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(a) * 5, py - Math.sin(a) * 6); c.stroke(); }
  c.restore();
}

/* ------------------------------------------------------------------ A: catch a lift */
const HUB_Y = 430, HUB_H = 1.3, R = 0.98, HANG = 0.27, SEATS = 6, OMEGA = 74, ON = 1.32, TAP = 2.74, LAND = 2.98, CUP_A = 4.1;
const phi = (t: number) => OMEGA * (t - ON);
const seat = (deg: number): [number, number] => { const a = (deg * Math.PI) / 180; return [HUB_Y - (R / M) * Math.sin(a), HUB_H - R * Math.cos(a)]; };
/** The high road's bed, from its mouth down to the green. */
const ROAD: V[] = [[195, 360, 1.12], [195, 345, 1.1], [199, 322, 0.99], [207, 292, 0.78], [211, 258, 0.52], [207, 226, 0.29], [199, 196, 0.12], [195, 172, 0.03], [195, 156, 0.004]];
const bed = new T.CatmullRomCurve3(ROAD.map((p) => new T.Vector3(p[0] * M, p[2], p[1] * M)));
const A: Shot = {
  id: 9101, holed: CUP_A,
  hole: (h) => { bare(h); lay(h, [wall(84, 392, 365, 392)]); h.sands = [circle(262, 322, 26), circle(140, 330, 22)]; h.sandGroups = [0, 1]; h.towers = [circle(84, 392, 15)]; h.planters = h.towers; },
  strokes: [{ from: 0, hit: 0.5, dir: [0, -1], power: 0.62 }],
  pos: (t) => {
    if (t < 0.5) return [195, 599];
    if (t < ON) return roll([195, 599], [195, HUB_Y], slow((t - 0.5) / (ON - 0.5), 1.2));
    if (t < TAP) return [195, seat(phi(t))[0]];
    if (t < LAND) { const [y] = seat(phi(TAP)); return [195, mix(y, 346, (t - TAP) / (LAND - TAP))]; }
    const k = clamp((t - LAND) / (CUP_A - LAND)) ** 1.25, whole = bed.getLength() + 37 * M, d = 0.06 * whole + k * 0.94 * whole;
    if (d < bed.getLength()) { const q = bed.getPointAt(d / bed.getLength()); return [q.x / M, q.z / M]; }
    return [195, 156 - (d - bed.getLength()) / M];
  },
  lift: (t) => {
    if (t < ON) return 0;
    if (t < TAP) return Math.max(0, seat(phi(t))[1] - HANG);
    const from = seat(phi(TAP))[1] - HANG;
    if (t < LAND) { const k = (t - TAP) / (LAND - TAP); return mix(from, 1.11, k ** 1.9); }
    const k = clamp((t - LAND) / (CUP_A - LAND)) ** 1.25, L = bed.getLength(), d = (0.06 + 0.94 * k) * (L + 37 * M);
    return (d < L ? bed.getPointAt(d / L).y + 0.012 : 0) + 0.09 * Math.exp(-(t - LAND) * 9) * Math.abs(Math.sin((t - LAND) * 16));
  },
  native: 0.95,
  eye: (t) => { const s = ease(t, 0.45, 1.5); return t < 2.9 ? [mix(3.4, 6.05, s), mix(1.55, 1.75, s), mix(11.4, 9.25, s)] : [keys(t, [[2.9, 6.05], [3.55, 6.2], [4.2, 4.35]]), keys(t, [[2.9, 1.75], [4.2, 0.95]]), lin(ease(t, 2.9, 4.2), [[0, 9.25], [1, 0.25]])]; },
  target: (t) => {
    const s = ease(t, 0.45, 1.5);
    if (t < 2.9) return [3.3, mix(0.7, 1.08, s), mix(7.0, 6.65, s)];
    const e = ease(t, 2.9, 4.2), k = 0.85 * ease(t, 2.9, 3.3) * (1 - ease(t, 3.75, 4.2)), [x, y] = A.pos(t), to: V = [mix(3.3, 3.2, e), mix(1.08, 0.5, e), mix(6.65, 3.4, e)];
    return [mix(to[0], x * M, k), mix(to[1], A.lift!(t) + 0.1, k), mix(to[2], y * M, k)];
  },
};
let lift: { frame: T.Group; turn: T.Group; seats: T.Group[] } | null = null;
function wheel(k: Three, t: number) {
  if (!lift) {
    const x0 = 195 * M, z0 = HUB_Y * M, frame = new T.Group(), turn = new T.Group(), rim = new Batch(), legs = new Batch(), lights: any[] = [];
    const ring = (r: number, w: number, x: number, m: T.Material) => rim.add(new T.TorusGeometry(r, w, 8, 72), m, [x, 0, 0], [0, Math.PI / 2, 0]);
    for (const x of [-0.24, 0.24]) {
      ring(R, 0.02, x, P.cream); ring(R * 0.84, 0.012, x, P.brass); ring(0.16, 0.02, x, P.red);
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; rim.rod([x, 0.1 * Math.cos(a), 0.1 * Math.sin(a)], [x, R * Math.cos(a), R * Math.sin(a)], i % 2 ? 0.008 : 0.013, i % 2 ? P.brass : P.cream, 6); }
      for (let i = 0; i < 30; i++) { const a = (i * Math.PI) / 15, q: V = [x + Math.sign(x) * 0.03, R * Math.cos(a), R * Math.sin(a)]; rim.add(new T.SphereGeometry(0.018, 8, 6), P.bulb, q); lights.push({ at: q, size: 0.17, color: i % 2 ? "#ffd486" : "#fff2d6", op: 0.5 }); }
      const f = x * 1.62;
      for (const z of [-0.42, 0.42]) { legs.rod([f, 0, z], [f * 0.92, HUB_H, 0], 0.03, P.cream, 10, 0.022).add(new T.CylinderGeometry(0.06, 0.07, 0.05, 14), P.brass, [f, 0.025, z]); }
      legs.rod([f * 0.97, HUB_H * 0.42, -0.25], [f * 0.97, HUB_H * 0.42, 0.25], 0.016, P.red, 8);
      legs.add(new T.SphereGeometry(0.075, 18, 12), P.brass, [f * 0.95, HUB_H, 0]);
    }
    rim.rod([-0.4, 0, 0], [0.4, 0, 0], 0.035, P.brass, 12);
    rim.into(turn, []); turn.add(glows(lights, [])); turn.position.set(0, HUB_H, 0);
    legs.into(frame, []); frame.add(turn);
    const colour = [P.red, P.navy, P.copper], top = [["#c0344a", "#f6ecd9"], ["#2b4f9e", "#f6ecd9"], ["#2f8f86", "#f6ecd9"]].map(([a, b]) => new T.MeshStandardMaterial({ map: stripes(a!, b!, 12, []), roughness: 0.55 }));
    const seats = Array.from({ length: SEATS }, (_, i) => {
      const g = new T.Group(), b = new Batch(), m = colour[i % 3]!;
      b.rod([-0.25, 0, 0], [0.25, 0, 0], 0.012, P.brass, 8).add(new T.ConeGeometry(0.2, 0.13, 20), top[i % 3]!, [0, 0.075, 0]).add(new T.SphereGeometry(0.02, 10, 8), P.brass, [0, 0.15, 0]).add(new T.TorusGeometry(0.195, 0.011, 6, 24), P.brass, [0, 0.012, 0], [Math.PI / 2, 0, 0]);
      b.add(new T.CylinderGeometry(0.15, 0.13, 0.028, 22), m, [0, -HANG + 0.0, 0]).add(new T.TorusGeometry(0.15, 0.009, 6, 24), P.brass, [0, -HANG + 0.014, 0], [Math.PI / 2, 0, 0]);
      for (const x of [-1, 1]) { b.add(new T.BoxGeometry(0.014, 0.075, 0.19), m, [x * 0.137, -HANG + 0.05, 0]); for (const z of [-0.08, 0.08]) b.rod([x * 0.137, -HANG + 0.02, z], [x * 0.13, 0.02, z], 0.0065, P.brass, 6); }
      b.into(g, []); frame.add(g); return g;
    });
    frame.position.set(x0, 0, z0);
    // The high road: turf on cream rails, red and cream boards under it, a striped tower holding up its mouth.
    const road = new Batch(), n = 80, w = 0.36, pos: number[] = [], uv: number[] = [], ix: number[] = [], e1: T.Vector3[] = [], e2: T.Vector3[] = [], side = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const c = bed.getPointAt(i / n), d = bed.getTangentAt(i / n); side.set(-d.z, 0, d.x).normalize();
      const a = c.clone().addScaledVector(side, -w / 2), b = c.clone().addScaledVector(side, w / 2); e1.push(a.clone().setY(a.y + 0.03)); e2.push(b.clone().setY(b.y + 0.03)); pos.push(...a.toArray(), ...b.toArray()); uv.push(0, (i / n) * 5, w, (i / n) * 5);
      if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      if (i % 4 === 0 && i < n - 8) { const rx = Math.atan2(-d.y, Math.hypot(d.x, d.z)); road.addM(new T.BoxGeometry(w + 0.08, 0.026, 0.06), i % 8 ? P.red : P.cream, new T.Matrix4().makeTranslation(c.x, c.y - 0.028, c.z).multiply(new T.Matrix4().makeRotationY(Math.atan2(d.x, d.z))).multiply(new T.Matrix4().makeRotationX(rx))); }
    }
    const top0 = new T.BufferGeometry(); top0.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); top0.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); top0.setIndex(ix); top0.computeVertexNormals(); road.add(top0, P.ribbon);
    for (const e of [e1, e2]) { road.add(new T.TubeGeometry(new T.CatmullRomCurve3(e), 100, 0.024, 8), P.cream); road.add(new T.SphereGeometry(0.04, 12, 10), P.brass, e[0]!.toArray() as V); }
    road.add(new T.CylinderGeometry(0.15, 0.17, 1.06, 24), P.tower, at(195, 345, 0.53)).add(new T.TorusGeometry(0.155, 0.014, 6, 28), P.brass, at(195, 345, 1.05), [Math.PI / 2, 0, 0]);
    for (const [y, h] of [[292, 0.75], [246, 0.42]] as const) for (const s of [-1, 1]) { const x = (y > 270 ? 207 : 211) + s * 9; road.rod(at(x, y, 0), at(x, y, h), 0.017, P.cream, 8).add(new T.CylinderGeometry(0.035, 0.045, 0.03, 12), P.brass, at(x, y, 0.015)); }
    const holder = new T.Group(); road.into(holder, []); holder.position.set(-x0, 0, -z0); frame.add(holder);
    keep(frame); lift = { frame, turn, seats };
  }
  lift.turn.rotation.x = (phi(t) * Math.PI) / 180;
  lift.seats.forEach((g, i) => { const [y, h] = seat(phi(t) - i * (360 / SEATS)); g.position.set(0, h, (y - HUB_Y) * M); g.rotation.x = i === 0 ? -0.32 * ease(t, TAP - 0.02, TAP + 0.12) * (1 - ease(t, TAP + 0.4, TAP + 0.9)) : 0.05 * Math.sin(t * 3 + i); });
  k.group.add(lift.frame);
}

/* ------------------------------------------------------------------ B: hit it on the move */
const HIT1 = 0.5, HIT2 = 2.06, HIT3 = 2.92, CUP_B = 3.62, SIDE: P2 = [359, 541], MID: P2 = [129, 462], GAP: P2 = [131, 236];
const B: Shot = {
  id: 9102, holed: CUP_B,
  hole: (h) => { h.pads = []; h.tunnels = []; },
  strokes: [{ from: 0, hit: HIT1, dir: [0.943, -0.333], power: 0.75 }, { from: 1.3, hit: HIT2, dir: [0, -1], power: 0.8 }, { from: 2.36, hit: HIT3, dir: [0.48, -0.877], power: 0.55 }],
  pos: (t) => {
    if (t < HIT1) return [195, 599];
    if (t < HIT2) { const k = slow((t - HIT1) / (HIT2 - HIT1 + 0.35), 1.7) / slow(1.56 / 1.91, 1.7), d = k * (174 + 243); return d < 174 ? roll([195, 599], SIDE, d / 174) : roll(SIDE, MID, (d - 174) / 243); }
    if (t < HIT3) return roll(MID, GAP, slow((t - HIT2) / (HIT3 - HIT2 + 0.12), 1.5) / slow(0.86 / 0.98, 1.5));
    return roll(GAP, [195, 119], slow((t - HIT3) / (CUP_B - HIT3 + 0.1), 1.3) / slow(0.7 / 0.8, 1.3));
  },
  native: 1.0,
  eye: (t) => { const [x, y] = B.pos(t - 0.09), end = ease(t, 3.1, 3.7), by = ease(t, 2.18, 2.42) * (1 - ease(t, 2.66, 2.92)); return [mix(x * M + 0.12 + 1.75 * by, 195 * M + 0.75, end), mix(1.28 + 0.75 * by, 0.95, end), mix(y * M + 1.95, 119 * M + 1.75, end)]; },
  target: (t) => { const [x, y] = B.pos(t - 0.05), end = ease(t, 3.1, 3.7); return [mix(x * M - 0.02, 195 * M, end), mix(0.12, 0.0, end), mix(y * M - 1.35, 119 * M - 0.3, end)]; },
};

/* ------------------------------------------------------------------ C: put side on it */
const HIT = 1.3, CUSH = 2.0, CUP_C = 3.15, TEE: P2 = [195, 599], RAIL: P2 = [30.5, 420], WAY: P2 = [-0.677, -0.736];
const sideOn = (t: number) => 0.72 * ease(t, 0.12, 0.5);
const C: Shot = {
  id: 9103, holed: CUP_C,
  hole: (h) => { bare(h); lay(h, [wall(112, 392, 365, 392), wall(146, 255, 365, 255)]); h.towers = [circle(112, 392, 16), circle(146, 255, 15)]; h.planters = h.towers; },
  strokes: [{ from: 0, hit: HIT, dir: WAY, power: 0.7 }],
  pos: (t) => (t < HIT ? TEE : t < CUSH ? roll(TEE, RAIL, slow((t - HIT) / (CUSH - HIT + 0.3), 1.3) / slow(0.7, 1.3)) : roll(RAIL, [195, 119], slow((t - CUSH) / (CUP_C - CUSH + 0.15), 1.35) / slow(1.15 / 1.3, 1.35))),
  eye: (t) => {
    const [x, y] = C.pos(t - 0.07), b = 1.02 + 0.5 * ease(t, 0.5, 1.1), low: V = [TEE[0] * M - WAY[0] * b, 0.44 + 0.3 * ease(t, 0.5, 1.1), TEE[1] * M - WAY[1] * b], k = ease(t, HIT + 0.05, CUSH - 0.05), end = ease(t, 2.6, 3.25);
    const by = ease(t, CUSH - 0.1, 2.15) * (1 - ease(t, 2.5, 2.8)), chase: V = [x * M + 1.0 - 1.35 * by, 1.3 + 0.35 * by, y * M + 1.75], fin: V = [195 * M - 0.7, 0.95, 119 * M + 1.75];
    return low.map((v, i) => mix(mix(v, chase[i]!, k), fin[i]!, end)) as V;
  },
  target: (t) => {
    const [x, y] = C.pos(t - 0.03), low: V = [TEE[0] * M + WAY[0] * 0.75, 0.02, TEE[1] * M + WAY[1] * 0.75], k = ease(t, HIT + 0.05, CUSH - 0.05), end = ease(t, 2.6, 3.25);
    const chase: V = [x * M + 0.18, 0.05, y * M - 0.75], fin: V = [195 * M, 0, 119 * M - 0.25];
    return low.map((v, i) => mix(mix(v, chase[i]!, k), fin[i]!, end)) as V;
  },
};
let spin: { band: T.Mesh; dot: T.Mesh; halo: T.Object3D } | null = null;
function side(k: Three, t: number) {
  if (!spin) {
    const band = new T.Mesh(new T.TorusGeometry(BALL * 1.0, 0.0075, 10, 48), new T.MeshStandardMaterial({ color: "#c0344a", roughness: 0.35 }));
    const dot = new T.Mesh(new T.SphereGeometry(0.017, 20, 14), new T.MeshStandardMaterial({ color: "#ffc93c", emissive: "#ff9d00", emissiveIntensity: 0.7, roughness: 0.3 }));
    const halo = glows([{ at: [0, 0, 0], size: 0.13, color: "#ffc93c", op: 0.75 }] as any, []);
    spin = { band, dot, halo }; for (const o of [band, dot, halo]) keep(o);
  }
  const [x, y] = C.pos(t), c = new T.Vector3(x * M, BALL, y * M), a = t < HIT ? 0 : 26 * (1 - Math.exp(-(t - HIT) * 0.9));
  // A red band round the ball, upright: the side makes it whirl like a coin.
  if (t < CUP_C) { spin.band.position.copy(c); spin.band.rotation.set(0.25, a + 0.6, 0, "YXZ"); k.group.add(spin.band); }
  if (t < HIT) {
    const s = sideOn(t), back = new T.Vector3(-WAY[0], 0, -WAY[1]), right = new T.Vector3(-WAY[1], 0, WAY[0]), p = c.clone().addScaledVector(back, BALL * Math.sqrt(1 - s * s) * 0.98).addScaledVector(right, BALL * s).setY(BALL * 1.12);
    spin.dot.position.copy(p); spin.halo.position.copy(p); k.group.add(spin.dot, spin.halo);
  }
  // The club follows the dot: its face meets the ball off the middle.
  for (const g of k.find((o) => o.rotation.order === "YXZ" && o.type === "Group" && o.children.length === 2)) { const s = sideOn(t) * BALL; g.position.x += -WAY[1] * s; g.position.z += WAY[0] * s; g.updateMatrixWorld(true); if (t < 0.56) g.visible = false; }
}

const holedRing = (g: G, t: number, when: number) => { const age = t - when; if (age < 0 || age > 0.8) return; const [x, y, k] = g.at3(195 * M, 0.05, 119 * M); g.glow(x, y, 0.5 * k * (0.6 + age), "#ffd486", 0.7 * (1 - age / 0.8)); g.sparks(x, y, age, "#ffd486", 18, 170, 4); };
export default [
  {
    id: "a", secs: 4.9, stills: [0.36, 1.36, 2.1, 2.7, 3.42, 4.5], tick: (t) => 300 + t * 60, settle: 12, edit: edit(A), hooks: hooks(A), three: wheel,
    art(g, t) {
      const [x, y] = ballOn(g, A, Math.min(t, 0.4));
      if (t < 0.42) g.thumb(x + 4, y + 52 + 62 * ease(t, 0.05, 0.36), { from: [[x + 4, y + 52]] });
      else if (t < 0.9) g.thumb(199, y + 114, { down: false });
      else { const tap = t > TAP - 0.12 && t < TAP + 0.12; g.thumb(196, 748, { down: tap }); if (t > TAP && t < TAP + 0.35) g.ring(196, 748, 26 + 90 * (t - TAP), "#ffffff", 2, 0.7 * (1 - (t - TAP) / 0.35)); }
      holedRing(g, t, CUP_A);
    },
  },
  {
    id: "b", secs: 4.4, stills: [0.36, 1.12, 1.9, 2.17, 2.8, 3.85], tick: (t) => 520 + t * 60, settle: 12, edit: edit(B), hooks: hooks(B),
    art(g, t) {
      for (const q of B.strokes) {
        const a = q.from, e = q.hit - TICKS; if (t < a || t > q.hit + 0.25) continue;
        const p = 70 + 90 * ease(t, a + 0.05, e - 0.06), sx = -q.dir[0] * p, sy = -q.dir[1] * p, bx = 195, by = 640;
        g.thumb(bx + sx, by + sy, { down: t < e, from: t < e ? [[bx + sx * 0.45, by + sy * 0.45], [bx + sx * 0.7, by + sy * 0.7]] : undefined });
        turf(g, at(...B.pos(q.hit)), t - q.hit);
      }
      holedRing(g, t, CUP_B);
    },
  },
  {
    id: "c", secs: 4.2, stills: [0.48, 1.1, 1.6, 2.04, 2.5, 3.4], tick: (t) => 300 + t * 60, settle: 12, edit: edit(C), hooks: hooks(C), three: side,
    art(g, t) {
      const [bx, by, k] = ballOn(g, C, Math.min(t, HIT)), dx = sideOn(t) * BALL * k;
      if (t < 0.55) g.thumb(bx + dx + 8, by + 44, { r: 17, from: [[bx + 8, by + 44]] });
      else if (t < HIT - TICKS) g.thumb(bx + dx + 8, by + 44 + 110 * ease(t, 0.55, 1.12), { from: [[bx + dx + 8, by + 60]] });
      turf(g, at(...TEE), t - HIT); turf(g, at(RAIL[0], RAIL[1], 0.04), t - CUSH, 20);
      if (t > CUSH && t < CUSH + 0.3) { const p = g.at3(...at(RAIL[0] - 3, RAIL[1], BALL)); g.glow(p[0], p[1], 0.35 * p[2], "#ffd486", 0.8 * (1 - (t - CUSH) / 0.3)); }
      holedRing(g, t, CUP_C);
    },
  },
] satisfies Scene[];
