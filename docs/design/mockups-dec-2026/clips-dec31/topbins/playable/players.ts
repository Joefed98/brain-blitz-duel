/**
 * The made-up players, and a play from start to finish without a picture. Each looks, thinks, and draws with a finger on the same glass,
 * through the same camera, as a person would; the finger slips by so many px, bows by accident, and is never quite at the speed he meant.
 */
import { Eye, inRange, wide } from "./eye";
import { draw, fits, glass, read, type Pt2 } from "./hand";
import { rng } from "./deals";
import { LEVELS, clone, deal, doKick, eta, offsideLine, step, type Man, type Spec, type World } from "./rules";
import { DT, R, type Kick } from "./strike";
import type { CameraMatrices } from "@/lib/three/projection";

export interface Player { name: string; mind: "sees all" | "sees some" | "sees him"; early: number; see: number; think: number; slip: number; bend: number; pace: number; corner: number }
export const BEGINNER: Player = { name: "beginner", mind: "sees him", early: 0, see: 1, think: 0.75, slip: 15, bend: 7, pace: 0.3, corner: 0.15 };
export const REGULAR: Player = { name: "regular", mind: "sees some", early: 0.5, see: 0.7, think: 0.45, slip: 10, bend: 4.5, pace: 0.2, corner: 0.5 };
export const MASTER: Player = { name: "master", mind: "sees all", early: 1, see: 0.42, think: 0.25, slip: 5, bend: 2, pace: 0.1, corner: 1 };
const hyp = Math.hypot, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
type V3 = { x: number; y: number; z: number };

/** Plays it on with this line waiting to be struck, until somebody has it or it is dead. */
export function ahead(w0: World, k: Kick, max = 230): World {
  const w = clone(w0), touch = w.touch + 1; w.queued = k;
  for (let i = 0; i < max && !w.over; i++) { step(w); if (w.touch >= touch && w.holder >= 0 && !w.shot) break; }
  return w;
}
const GOALS: [number, number][] = [[-2.96, 1.74], [2.96, 1.74], [-3.1, 0.35], [3.1, 0.35], [-2.4, 1], [2.4, 1]];
/** How often a shot from here would go in, drawn by this hand. */
function shotOdds(w: World, k: Kick, n: number, slip: number): { p: number; top: number } {
  let p = 0, top = 0; const m = slip * 0.024 * (hyp(w.meet?.z ?? w.ball.z, 0) < 30 ? 1 : 1.3);
  for (const [a, b] of [[0, 0], [1, 0.3], [-1, -0.3], [0.4, -1], [-0.4, 1]].slice(0, n)) { const r = ahead(w, { ...k, x: k.x + a! * m, y: Math.max(R, k.y + b! * m) }, 150); if (r.over === "goal") { p += 1 / n; if (r.shot!.corner) top += 1 / n; } }
  return { p, top };
}
export function bestShot(w: World, slip: number, full: boolean, ok: (k: Kick) => boolean): { k: Kick; s: number } | null {
  let best: { k: Kick; s: number } | null = null; const first: { k: Kick; s: number }[] = [];
  for (const [x, y] of GOALS) for (const bow of full ? [0, 0.7, -0.7, 1.3, -1.3] : [0, 0.7, -0.7]) for (const power of full ? [0.5, 0.85] : [0.6]) { const k: Kick = { type: "shot", x, y, z: 0, bow, power }; if (!ok(k)) continue; const r = ahead(w, k, 150); if (r.over === "goal") first.push({ k, s: 1 + (r.shot!.corner ? 0.2 : 0) - Math.abs(bow) * 0.03 }); }
  if (full) for (const x of [-1.5, 1.5]) { const k: Kick = { type: "shot", x, y: 1, z: 0, bow: 0, power: 0.5, up: true }; if (ok(k) && ahead(w, k, 170).over === "goal") first.push({ k, s: 0.95 }); }
  for (const o of first.sort((a, b) => b.s - a.s).slice(0, full ? 9 : 4)) { const q = shotOdds(w, o.k, 5, slip); const s = q.p + q.top * 0.25; if (!best || s > best.s) best = { k: o.k, s }; }
  return best;
}
const room = (r: World): number => { const h = r.men[r.holder]!; let n = 2; for (const m of r.men) if (m.team === 1 && !m.down) n = Math.min(n, eta(m, h.x, h.z)); return n; };
/** What it is worth to have the ball there. */
function worth(w: World, r: World): number {
  if (r.over || r.holder < 0) return r.over === "goal" ? 9 : -3;
  const h = r.men[r.holder]!, d0 = hyp(w.ball.x, w.ball.z), d = hyp(h.x, h.z), rm = room(r), near = inRange(h.x, h.z) ? 2.2 + clamp((20 - d) * 0.14, 0, 1.6) - Math.abs(h.x) * 0.1 : wide(h.x, h.z) && h.z < 15 ? 1.1 : 0;
  let goalSide = 0; for (const m of r.men) if (m.team === 1 && !m.down && m.z < h.z - 0.3 && Math.abs(m.x - h.x) < 9) goalSide++;
  return near + (d0 - d) * 0.07 + rm * 1.3 - goalSide * 0.28 - r.stun * 1.2 - (r.t - w.t) * DT * 0.35 + (r.how !== "feet" ? (h.z < 8.5 ? 0.4 : -1) : 0);
}
/** Where a man's run takes him if it is left alone. */
function way(w: World, j: number): V3[] {
  const v = clone(w); v.queued = null; if (v.holder < 0) while (v.t < w.meetT && !v.over) step(v);
  const out: V3[] = []; for (let i = 0; i <= 120 && !v.over; i++) { if (i % 12 === 0) out.push({ x: v.men[j]!.x, y: R, z: v.men[j]!.z }); step(v); } return out;
}
export interface Plan { k: Kick; s: number; to: number }
/** The same line as his own finger might really draw it: so many px out, so much quicker. */
type Hand = (k: Kick, sx: number, sy: number, pace: number) => Kick | null;
export function passes(w: World, full: boolean, ok: (k: Kick) => boolean, slip: number, hand?: Hand): Plan[] {
  const at = w.holder >= 0 ? w.ball : w.meet!, out: Plan[] = [], mine = w.holder >= 0 ? w.holder : w.recv, cross = wide(at.x, at.z) && at.z < 20;
  w.men.forEach((m, j) => {
    if (m.team !== 0 || j === mine || m.z > at.z + 7 || m.job === "still") return;
    const ps = way(w, j), rough: Plan[] = [];
    for (let i = 0; i < ps.length; i++) for (const type of (cross && ps[i]!.z < 12 ? ["lob", "pass"] : ["pass"]) as Kick["type"][]) for (const power of full ? [0.2, 0.55, 0.9] : [0.45]) {
      const k: Kick = { type, x: ps[i]!.x, y: type === "lob" ? 1.85 : R, z: ps[i]!.z, bow: 0, power }; if (!ok(k)) continue;
      rough.push({ k, to: j, s: worth(w, ahead(w, k)) });
    }
    rough.sort((a, b) => b.s - a.s); out.push(...rough.slice(0, full ? 3 : 2));
    // Nothing straight is on: round somebody, then.
    if (full) for (let i = 1; i < ps.length; i += 2) for (const u of [0.11, -0.11, 0.2, -0.2]) { const d = hyp(ps[i]!.x - at.x, ps[i]!.z - at.z), k: Kick = { type: "pass", x: ps[i]!.x, y: R, z: ps[i]!.z, bow: d * u, power: 0.6 }; if (!ok(k)) continue; const s = worth(w, ahead(w, k)) - 0.15; if (s > 0) out.push({ k, to: j, s }); }
  });
  out.sort((a, b) => b.s - a.s);
  const top = out.slice(0, full ? 7 : 4);
  for (const o of top) {
    // A pass that only works to the inch is not a good pass.
    const m = slip * 0.06; let n = 0, good = 0;
    for (const [a, b, p] of full ? [[m, 0, 0.1], [-m, 0, -0.1], [0, m * 1.5, 0.1], [0, -m * 1.5, -0.1]] : [[m, 0, 0.1], [-m, 0, -0.1]]) { const t = hand ? hand(o.k, Math.sign(a!) * slip * 1.2, Math.sign(b!) * slip * 1.2, 1 + Math.sign(p!) * 0.12) : { ...o.k, x: o.k.x + a!, z: o.k.z + b!, power: clamp(o.k.power + p!, 0, 1) }; n++; if (!t) continue; const r = ahead(w, t); if (!r.over || r.over === "goal") good++; }
    o.s = (o.s * good) / n - (1 - good / n) * 2;
    if (full && good) { const r = ahead(w, o.k); if (!r.over && r.holder >= 0 && inRange(r.men[r.holder]!.x, r.men[r.holder]!.z)) { const v = clone(w); v.queued = o.k; while (!v.over && !(v.touch > w.touch && v.recv >= 0)) step(v); if (v.meet && !v.over) { let b = 0; for (const [x, y] of GOALS) for (const bow of [0, 0.7, -0.7]) if (ahead(v, { type: "shot", x, y, z: 0, bow, power: 0.8 }, 220).over === "goal") b++; o.s += Math.min(6, b) * 0.35; } } }
  }
  return top.sort((a, b) => b.s - a.s);
}
/** The beginner: plays it to the man he can see running, more or less where he is. */
function simple(w: World, q: () => number, ok: (k: Kick) => boolean): Kick {
  const at = w.holder >= 0 ? w.ball : w.meet!, mine = w.holder >= 0 ? w.holder : w.recv; let best: { m: Man; s: number } | null = null;
  for (const [i, m] of w.men.entries()) {
    if (m.team !== 0 || i === mine || m.z > at.z + 3 || m.job === "still") continue;
    const d = hyp(m.x - at.x, m.z - at.z); let way = 9; for (const t of w.men) if (t.team === 1) { const u = clamp(((t.x - at.x) * (m.x - at.x) + (t.z - at.z) * (m.z - at.z)) / (d * d), 0, 0.92); way = Math.min(way, hyp(at.x + (m.x - at.x) * u - t.x, at.z + (m.z - at.z) * u - t.z)); }
    const s = (m.tell > 0.5 ? 2 : 0) + clamp(way, 0, 1.6) * 1.5 - Math.abs(d - 11) * 0.09 + (at.z - m.z) * 0.06 + q() * 1.2; if (!best || s > best.s) best = { m, s };
  }
  if (!best) return { type: "pass", x: at.x, y: R, z: at.z - 8, bow: 0, power: 0.5 };
  const m = best.m, d = hyp(m.x - at.x, m.z - at.z), t = d / 13, lob = wide(at.x, at.z) && m.z < 13 && q() < 0.6;
  let k: Kick = { type: lob ? "lob" : "pass", x: m.x + m.vx * t * 0.7, y: lob ? 1.85 : R, z: Math.max(3, m.z + m.vz * t * 0.7), bow: 0, power: 0.5 };
  for (let i = 0; i < 12 && !ok(k); i++) k = { ...k, x: at.x + (k.x - at.x) * 0.93, z: at.z + (k.z - at.z) * 0.93 };
  return k;
}

export interface Stroke { t0: number; t1: number; struck: number; kick: Kick; from: V3; early: boolean; moving: number; still: number; x: number; z: number }
export interface Result { over: string; t: number; touches: number; corner: boolean; first: boolean; strokes: Stroke[]; beaten: number; w: World; drift: number }
export interface Ask { spec: Spec; level: string; player: Player; seed: number; see?: (w: World, e: Eye, pts: Pt2[] | null) => void; lines?: { t: number; k: Kick }[] }
export function playOut(a: Ask): Result {
  const P = a.player, w = deal(a.spec, LEVELS[a.level]!), eye = new Eye(w), q = rng(a.seed * 977 + a.spec.seed * 31 + 5), full = P.mind === "sees all", strokes: Stroke[] = [];
  const gauss = (): number => { const u = Math.max(1e-6, q()), v = q(); return clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v), -2.4, 2.4); };
  let at = a.spec.free ? 40 : Math.round((0.35 + P.think) * 60), live: { pts: Pt2[]; s: Stroke; c: CameraMatrices } | null = null, touch = 0, had = true, waits = 0, drift = 0, stillFor = 0;
  while (w.t < 60 * 24 && !(w.over && w.t > w.overT + 5)) {
    const can = !w.over && !w.shot && !w.queued && (w.holder >= 0 || (w.recv >= 0 && w.meet !== null && w.path !== null));
    if (can && !live && w.t >= at) {
      const early = w.holder < 0, from: V3 = early ? { ...w.meet! } : { ...w.ball }, c = glass(eye.seat), ok = (k: Kick): boolean => fits(c, from, k);
      if (early && eye.drift > 2 && w.meetT - w.t > 24) at = w.t + 2;
      else {
        const near = hyp(from.x, from.z), shootable = a.spec.free || inRange(from.x, from.z); let k: Kick | null = null, hold = false;
        const press = w.near >= 0 && !a.spec.free ? hyp(w.men[w.near]!.x - from.x, w.men[w.near]!.z - from.z) : 9;
        if (P.mind === "sees him") {
          if (shootable && (near < 17 || press < 3.5 || a.spec.free)) { const g = w.men.find((m) => m.team === 2)!, x = (g.x > 0.25 ? -1 : g.x < -0.25 ? 1 : q() < 0.5 ? -1 : 1) * (q() < P.corner ? 2.9 : 2.3); k = { type: "shot", x, y: q() < P.corner ? 1.7 : 0.9, z: 0, bow: 0, power: 0.55 }; }
          else if (!early && press > 3 && waits < 4 && !w.men.some((m) => m.team === 0 && m.tell > 0.6)) hold = true; // nobody is going yet
          else k = simple(w, q, ok);
        } else {
          // Drawing takes a quarter of a second: he plays what will be there when the line is done.
          const then = clone(w); if (!early && !a.spec.free) for (let i = 0; i < 15 && !then.over; i++) step(then); const now = then.over ? w : then;
          const sh = shootable ? bestShot(now, P.slip, full, ok) : null, ps = a.spec.free ? [] : passes(now, full, ok, P.slip, full ? (k, sx, sy, p) => read(c, from, draw(c, from, k, { x: sx, y: sy }, 0, p))?.kick ?? null : undefined);
          if (!full) for (const p of ps) p.s += gauss() * 0.7;
          ps.sort((x, y) => y.s - x.s); const pb = ps[0];
          const goal = sh ? sh.s * 4.6 : -9; // a chance now against a better one later
          if (sh && (goal > (pb?.s ?? -9) * 0.8 || sh.s > 0.95)) k = sh.k; else if (pb && (pb.s > 1.4 || early === false && press < 2.2 || waits > 9)) k = pb.k; else if (sh && sh.s > 0.35 && press < 2.4) k = sh.k; else hold = true;
          if (hold && !early && (press < 1.9 || waits > 14)) { hold = false; k = pb?.k ?? sh?.k ?? simple(w, q, ok); }
        }
        if (hold || !k) { waits++; at = w.t + (early ? 5 : 9); }
        else {
          if (k.type === "shot" && P.mind === "sees some" && q() > P.corner) k = { ...k, x: k.x * 0.86, y: Math.min(k.y, 1.2) };
          const pts = draw(c, from, k, { x: gauss() * P.slip, y: gauss() * P.slip }, gauss() * P.bend, Math.exp(gauss() * P.pace)), s: Stroke = { t0: w.t, t1: w.t + Math.max(4, Math.round(pts[pts.length - 1]!.at * 0.06)), struck: 0, kick: k, from, early, moving: eye.drift, still: stillFor, x: from.x, z: from.z };
          live = { pts, s, c }; strokes.push(s); waits = 0;
        }
      }
    }
    const was = eye.seat;
    if (live && w.t >= live.s.t1 && can) { const r = read(live.c, live.s.from, live.pts); if (r) { live.s.kick = r.kick; w.queued = r.kick; if (live.s.from.y > 1.25) w.queued.head = true; } live = null; }
    step(w);
    eye.tick(w, live !== null || (w.queued !== null));
    stillFor = eye.still ? stillFor + 1 : 0;
    if (live && eye.seat !== was) drift++;
    a.see?.(w, eye, live ? live.pts : null);
    if (w.touch !== touch) { touch = w.touch; const s = strokes.at(-1); if (s && !s.struck) s.struck = w.t; live = null; waits = 0; at = q() < P.early ? w.t + Math.round(P.see * 60) : 1e9; }
    if (w.holder >= 0 && !had) at = Math.min(at < 1e8 ? Math.max(at, w.t) : 1e9, w.t + Math.round(P.think * 60));
    had = w.holder >= 0;
  }
  void offsideLine; void doKick;
  return { over: w.over || "none", t: w.overT / 60, touches: w.touch, corner: w.over === "goal" && !!w.shot?.corner, first: w.over === "goal" && w.first && !a.spec.free, strokes, beaten: w.beaten, w, drift };
}
