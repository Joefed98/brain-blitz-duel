/**
 * Draws one moment of a run on any of the three shapes, 390 x 844, in Meteor's signed look. Every frame is worked out from the
 * run and the time alone, so frames can be drawn in any order and by several workers. The run is never touched from here.
 */
import { clamp, css, easeOut, glow, hash, mix, neon, rng, shock, smooth, spark, TAU, type Ctx, type Rgb } from "@/lib/arcade/retroGlow.renderer";
import { CLOUDS, headBall, hole, lerp, lit, PAIRS, rock, rockForm, sky, star, tailColour } from "./look";
import type { Run, Star, Visit } from "./play";
import { add, AX, axOf, cross, dot, norm, type V3 } from "./worlds";

export const W = 390, H = 844, HEAD = 52;
const FONT = (w: number, px: number, wide = 100) => `${w} ${px}px Archivo${wide > 100 ? "Wide" : ""}, sans-serif`;
const LANE = "#A78BFF";
const ICE = "#8FD8FF";
const GOLD = "#FFC93D";

/* ── turning things: a rotation is three rows (right, up, towards you) ── */
type M3 = [V3, V3, V3];
type Q = [number, number, number, number];
const turnV = (m: M3, v: V3): V3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const mul = (a: M3, b: M3): M3 => { const c = (j: number): V3 => [b[0][j]!, b[1][j]!, b[2][j]!]; return a.map((r) => [dot(r, c(0)), dot(r, c(1)), dot(r, c(2))]) as M3; };
const about = (ax: V3, an: number): M3 => { const [x, y, z] = ax, c = Math.cos(an), s = Math.sin(an), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
const toQ = (m: M3): Q => {
  const [a, b, c] = m; const tr = a[0] + b[1] + c[2]; let q: Q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [s / 4, (c[1] - b[2]) / s, (a[2] - c[0]) / s, (b[0] - a[1]) / s]; }
  else if (a[0] > b[1] && a[0] > c[2]) { const s = Math.sqrt(1 + a[0] - b[1] - c[2]) * 2; q = [(c[1] - b[2]) / s, s / 4, (a[1] + b[0]) / s, (a[2] + c[0]) / s]; }
  else if (b[1] > c[2]) { const s = Math.sqrt(1 + b[1] - a[0] - c[2]) * 2; q = [(a[2] - c[0]) / s, (a[1] + b[0]) / s, s / 4, (b[2] + c[1]) / s]; }
  else { const s = Math.sqrt(1 + c[2] - a[0] - b[1]) * 2; q = [(b[0] - a[1]) / s, (a[2] + c[0]) / s, (b[2] + c[1]) / s, s / 4]; }
  return q;
};
const toM = ([w, x, y, z]: Q): M3 => [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]];
const slerp = (a: Q, b: Q, t: number): Q => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
  const th = Math.acos(d);
  const [p, q] = th < 1e-4 ? [1 - t, t] : [Math.sin((1 - t) * th) / Math.sin(th), Math.sin(t * th) / Math.sin(th)];
  const r = a.map((v, i) => v * p + b[i]! * q * s) as Q; const l = Math.hypot(...r);
  return r.map((v) => v / l) as Q;
};
const between = (a: Q, b: Q) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));

/* ── a flat measure into space ── */
export const DM = 32, DR = 20, DRAD = DM / TAU;
export function embed(kind: string, q: V3): { p: V3; n: V3 } {
  if (kind === "box") return { p: [q[0] - 4, q[1] - 4, q[2] - 4], n: [0, 1, 0] };
  if (kind === "drum") { const a = (q[0] / DM) * TAU; const n: V3 = [Math.sin(a), 0, Math.cos(a)]; return { p: [n[0] * DRAD, (DR - 1) / 2 - q[1], n[2] * DRAD], n }; }
  // The cube is let out a little towards a ball, so the faces next door show at its edges.
  const c: V3 = [q[0] / 3.5, q[1] / 3.5, q[2] / 3.5];
  const s = norm(c), k = 0.58;
  const p: V3 = [0, 1, 2].map((i) => (c[i]! * (1 - k) + s[i]! * k * 1.24) * 3.5) as V3;
  const f = c.map((v) => Math.sign(v) * Math.abs(v) ** 9) as V3;
  return { p, n: norm(add(norm(f), s, 1.1)) };
}
const bez = (a: V3, b: V3, c: V3, t: number): V3 => [0, 1, 2].map((i) => (1 - t) ** 2 * a[i]! + 2 * t * (1 - t) * b[i]! + t * t * c[i]!) as V3;

export interface Shot { run: Run; from: number; ghost?: boolean; label?: string; captions?: boolean; stats?: boolean }
interface Pose { q: Q; yaw: number; eye?: V3; spin: number }

/** How the cube rolls: how far it leans towards the head before the edge, how early it sets off (ticks), how softly it moves. */
export const ROLL = { lean: 0.46, early: 6, soft: 0.135 };

/** A run made ready to draw: its path as a smooth line, and the camera worked out once at 60 a second. */
export class Film {
  readonly kind: "box" | "cube" | "drum";
  poses: Pose[] = [];
  frames: { f: V3; u: V3 }[] = [];
  mats: M3[] = [];
  readonly holds: { t: number; to: number }[];
  constructor(readonly run: Run) {
    this.kind = run.o.world.kind;
    this.holds = (run as any).holds ?? [];
    this.track();
    this.film();
  }
  /** Where the head is along its own path at a tick: whole numbers are square centres. `w` is how far through a wormhole. */
  s(t: number): { s: number; k: number; w: number } {
    const v = this.run.visits;
    let lo = 0, hi = v.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (v[m]!.t0 <= t) lo = m; else hi = m - 1; }
    const n = v[lo]!;
    if (t >= n.t1) return { s: lo, k: lo, w: -1 };
    if (n.warp === undefined) return { s: lo - 1 + (t - n.t0) / (n.t1 - n.t0), k: lo, w: -1 };
    const wt = this.run.o.warpTicks, b = n.t1 - n.t0 - wt, x = t - n.t0;
    if (x < b / 2) return { s: lo - 1 + x / b, k: lo, w: -1 };
    if (x < b / 2 + wt) { const w = (x - b / 2) / wt; return { s: w < 0.5 ? lo - 0.501 : lo - 0.5, k: lo, w }; }
    return { s: lo - 0.5 + (x - wt - b / 2) / b, k: lo, w: -1 };
  }
  flat(s: number, visits: Visit[] = this.run.visits): V3 {
    const world = this.run.o.world;
    const k = clamp(Math.floor(s + 0.5), 0, visits.length - 1), u = clamp(s + 0.5 - k);
    const v = visits[k]!, nx = visits[k + 1], C = world.at(v.cell);
    const vec = (pair: number[] | undefined, h: number): V3 => (pair ? add(world.dir(v.cell, pair[0]!), world.dir(v.cell, pair[1]!)) : world.dir(v.cell, h));
    const A = v.warp !== undefined ? C : add(C, vec((v as any).cutIn, v.hIn), -0.5);
    const B = add(C, vec((v as any).cutOut, v.hOut), nx?.warp !== undefined && this.kind !== "cube" ? 0.95 : 0.5);
    return bez(A, C, B, u);
  }
  at(s: number, visits?: Visit[]) { return embed(this.kind, this.flat(s, visits)); }
  len(t: number): number { let n = 1; for (const l of this.run.lens) { if (l.t > t) break; n = l.len; } return n; }

  /** Which way up the player is after every square: the box turns the pilot, the cube rolls, the drum never tips. */
  private track() {
    const { visits, o } = this.run, world = o.world;
    if (this.kind === "box") {
      let f = AX[visits[0]!.hIn]!, u: V3 = Math.abs(f[1]) > 0.5 ? [0, 0, 1] : [0, 1, 0];
      for (const v of visits) {
        const nf = AX[v.hOut]!;
        if (dot(nf, f) < 0.5) { if (dot(nf, u) > 0.5) u = [-f[0], -f[1], -f[2]]; else if (dot(nf, u) < -0.5) u = f; f = nf; }
        this.frames.push({ f, u });
      }
    } else if (this.kind === "cube") {
      const face = (world as any).face as (c: number) => number;
      const n0 = AX[face(visits[0]!.cell)]!, up = AX[visits[0]!.hIn]!;
      let m: M3 = [cross(up, n0), up, n0];
      visits.forEach((v, i) => {
        const pv = visits[i - 1];
        if (pv && v.warp !== undefined) { const s = turnV(m, AX[v.hIn ^ 1]!); m = mul(about(norm(cross(s, [0, 0, 1])), Math.PI), m); /* over a mouth past the edge the face can differ: put it square on */ }
        if (pv && AX[face(v.cell)]! && turnV(m, AX[face(v.cell)]!)[2] < 0.5) { const s = turnV(m, AX[face(v.cell)]!); m = mul(about(norm(cross(s, [0, 0, 1])), s[2] < -0.5 ? Math.PI : Math.PI / 2), m); }
        this.mats.push(m);
      });
    }
  }
  /** The way a swipe goes on the screen for the turn into square `k`. */
  swipe(k: number): [number, number] {
    const v = this.run.visits[k]!, pv = this.run.visits[k - 1]!;
    if (this.kind === "drum") return [[0, -1], [1, 0], [0, 1], [-1, 0]][pv.hOut] as [number, number];
    if (this.kind === "cube") { const s = turnV(this.mats[k - 1]!, AX[pv.hOut]!); return [Math.round(s[0]), -Math.round(s[1])]; }
    const { f, u } = this.frames[k - 2 < 0 ? 0 : k - 2]!; void v; const n = AX[pv.hOut]!;
    return [Math.round(dot(n, cross(f, u))), -Math.round(dot(n, u))];
  }
  private film() {
    const last = this.run.visits.at(-1)!.t1;
    let q1: Q | null = null, q2: Q = [1, 0, 0, 0], yaw = 0, v = 0, aim: number | null = null, eye: V3 = [0, 0, 0], prevW = -1;
    for (let t = 0; t <= last; t++) {
      const now = this.s(t);
      const cut = now.w >= 0.5 && prevW < 0.5 && prevW >= 0; prevW = now.w;
      let want: Q = [1, 0, 0, 0];
      const before: Q = q2;
      if (this.kind === "box") {
        // The view sets off with the swipe, a tenth of a second before the corner.
        const a = this.s(t + 6); const fr = this.frames[Math.max(0, a.k - 1)]!;
        want = toQ([cross(fr.f, fr.u), fr.u, [-fr.f[0], -fr.f[1], -fr.f[2]]]);
      } else if (this.kind === "cube") {
        const a = now.w >= 0 ? now : this.s(t + ROLL.early); const k = clamp(Math.floor(a.s + 0.5), 0, this.mats.length - 1);
        const m = this.mats[k]!;
        const e = turnV(m, this.flat(a.s));
        const L = ROLL.lean * (Math.PI / 4) / 3.5;
        want = toQ(mul(mul(about([1, 0, 0], clamp(e[1], -3.5, 3.5) * L), about([0, 1, 0], -clamp(e[0], -3.5, 3.5) * L)), m));
      } else {
        const vis = this.run.visits[Math.max(0, now.k - 1)]!;
        const c = this.flat(now.s)[0] + (vis.hOut === 1 ? 1.6 : vis.hOut === 3 ? -1.6 : 0);
        if (aim === null || cut) { aim = c; yaw = c; v = 0; }
        while (c - aim > DM / 2) aim += DM; while (aim - c > DM / 2) aim -= DM;
        let to = c; while (to - yaw > DM / 2) to -= DM; while (yaw - to > DM / 2) to += DM;
        // A soft spring: it leans into the way you are going and never snaps.
        const w0 = 6.2, dt = 1 / 60; v += (w0 * w0 * (to - yaw) - 2 * w0 * v) * dt; yaw += v * dt;
        this.poses.push({ q: want, yaw, spin: Math.abs(v) * (360 / DM) });
        continue;
      }
      if (!q1 || cut || t === 0) { q1 = want; q2 = want; }
      const k = this.kind === "box" ? 0.17 : ROLL.soft;
      q1 = slerp(q1, want, k); q2 = slerp(q2, q1, k);
      const pose: Pose = { q: q2, yaw: 0, spin: cut || t === 0 ? 0 : (between(before, q2) * 60 * 180) / Math.PI };
      if (this.kind === "box") {
        const m = toM(q2); const hp = this.at(now.s).p;
        if (t === 0 || cut) eye = hp; eye = add(eye, add(hp, eye, -1), 0.42);
        // Near a wall the view keeps to the middle of the box, so the picture is mostly box and not mostly glass.
        const side = dot(eye, m[0]), lift = dot(eye, m[1]);
        pose.eye = add(add(add(eye, m[2], 4.1), m[1], 1.6 - lift * 0.38), m[0], -side * 0.42);
      }
      this.poses.push(pose);
    }
  }
}

/* ── putting a point on the screen ── */
interface Pt { x: number; y: number; s: number; z: number }
interface Cam { put(p: V3): Pt | null; eye: V3; m: M3 }
function camera(f: Film, t: number): Cam {
  const i = clamp(Math.floor(t), 0, f.poses.length - 2), k = t - i, a = f.poses[i]!, b = f.poses[i + 1]!;
  const jump = f.kind !== "drum" && between(a.q, b.q) > 0.5;
  const m = toM(slerp(a.q, b.q, jump ? 0 : k));
  if (f.kind === "box") {
    const e = add(a.eye!, add(b.eye!, a.eye!, -1), Math.hypot(...add(b.eye!, a.eye!, -1)) > 1.5 ? 0 : k);
    const F = 285, tilt = 0.26, c = Math.cos(tilt), s = Math.sin(tilt);
    return { eye: e, m, put(p) { const v = turnV(m, add(p, e, -1)); const y = v[1] * c - v[2] * s, z = -(v[1] * s + v[2] * c); void y; const d = -v[2] * c - v[1] * s, yy = v[1] * c - v[2] * s; void z; return d < 0.25 ? null : { x: W / 2 + (F * v[0]) / d, y: 452 - (F * yy) / d, s: F / d, z: d }; } };
  }
  if (f.kind === "cube") {
    const D = 21, F = 790, back = turnV([[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]], [0, 0, D]);
    return { eye: back, m, put(p) { const v = turnV(m, p); const d = D - v[2]; return { x: W / 2 + (F * v[0]) / d, y: 432 - (F * v[1]) / d, s: F / d, z: d }; } };
  }
  let y1 = b.yaw; if (Math.abs(y1 - a.yaw) > 3) y1 = a.yaw;
  const yaw = ((lerp(a.yaw, y1, k)) / DM) * TAU, D = 34, F = 1056, c = Math.cos(yaw), s = Math.sin(yaw);
  return { eye: [s * D, 0, c * D], m, put(p) { const x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c; const d = D - z; return { x: W / 2 + (F * x) / d, y: 450 - (F * p[1]) / d, s: F / d, z: d }; } };
}

/** The signed sky's four colours laid over a shape by where a point is, on near-black navy. */
const LIGHTS: [V3, string][] = [[norm([-0.6, 0.7, 0.4]), CLOUDS[0][3]], [norm([0.9, 0.1, -0.3]), CLOUDS[1][3]], [norm([-0.1, -0.9, 0.35]), CLOUDS[2][3]], [norm([0.1, 0.5, -0.85]), CLOUDS[3][3]]];
function tint(d: V3): Rgb {
  let r = 11, g = 8, b = 34;
  const n = 0.75 + 0.5 * Math.sin(d[0] * 5.1 + 1.3) * Math.sin(d[1] * 4.3 + 0.4) * Math.cos(d[2] * 4.7);
  for (const [l, col] of LIGHTS) { const k = Math.max(0, dot(d, l)) ** 1.7 * 0.62 * n; const c = mix(col, col, 0); r += c[0] * k; g += c[1] * k; b += c[2] * k; }
  return [Math.min(255, r), Math.min(255, g), Math.min(255, b)];
}
const poly = (ctx: Ctx, pts: (Pt | null)[]) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y))); ctx.closePath(); };

/** Lays a drawing flat on the surface at a square: in it, one square is 40 across. */
function lay(ctx: Ctx, cam: Cam, f: Film, cell: number, h: number, fn: () => void) {
  const w = f.run.o.world, C = w.at(cell), a = w.dir(cell, h), other = w.turns(cell, h)[0]!, b = w.dir(cell, other);
  const o = cam.put(embed(f.kind, C).p), x = cam.put(embed(f.kind, add(C, b, 0.4)).p), y = cam.put(embed(f.kind, add(C, a, 0.4)).p);
  if (!o || !x || !y) return;
  ctx.save();
  ctx.transform((x.x - o.x) / 16, (x.y - o.y) / 16, (y.x - o.x) / 16, (y.y - o.y) / 16, o.x, o.y);
  fn();
  ctx.restore();
}
const lineTo3 = (ctx: Ctx, cam: Cam, a: V3, b: V3, n = 8) => {
  let on = false; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const p = cam.put(add(a, add(b, a, -1), i / n)); if (!p) { on = false; continue; } if (on) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); on = true; }
};

const TIMER = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"];
function header(ctx: Ctx, f: Film, t: number) {
  ctx.fillStyle = "#04050B"; ctx.fillRect(0, 0, W, HEAD);
  const left = clamp(1 - t / (f.run.o.seconds * 60)), col = TIMER[Math.min(4, Math.floor((1 - left) * 4))]!;
  ctx.lineWidth = 4; ctx.strokeStyle = "#1E2640"; ctx.beginPath(); ctx.arc(31, 26, 20, 0, TAU); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(31, 26, 20, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
  ctx.save(); ctx.translate(20, 15); ctx.scale(0.9, 0.9); ctx.fillStyle = "#22E4FF";
  ctx.beginPath(); ctx.arc(16.5, 7.5, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(12.4, 10.2); ctx.lineTo(2, 21.5); ctx.lineTo(19.2, 11.5); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#EEF2FF"; ctx.font = FONT(800, 20); ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.fillText("Meteor", 64, 27);
  let pts = 0; for (const s of f.run.score) { if (s.t > t) break; pts = s.v; }
  ctx.fillStyle = "#E2C07A"; ctx.font = FONT(800, 24, 120); ctx.textAlign = "right"; ctx.fillText(String(pts), W - 22, 27);
}
const SAY: Record<string, string> = { lane: "Speed lane", warp: "Through a wormhole", tail: "The tail is across the short way: round it", tookgold: "Gold star", crash: "Crash", goldgone: "The gold has gone", skim: "Skim: past a rock or the tail, a burst of speed", cut: "Corner cut: an early swipe takes the diagonal" };
function caption(ctx: Ctx, f: Film, t: number) {
  let best: { t: number; text: string } | null = null;
  for (const n of f.run.notes) {
    if (n.t > t) break;
    const text = SAY[n.kind] ?? (/^(gold|star)$/.test(n.kind) ? "" : n.kind);
    if (!text) continue;
    const big = n.kind.length > 8;
    if (best && n.t - best.t < 62 && !big) continue;
    best = { t: n.t, text };
  }
  if (!best || t - best.t > 105) return;
  const a = smooth(0, 6, t - best.t) * (1 - smooth(92, 105, t - best.t));
  ctx.save(); ctx.globalAlpha = a; ctx.font = FONT(700, 15); const w = ctx.measureText(best.text).width + 28;
  ctx.fillStyle = "rgba(4,5,12,0.78)"; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 800, w, 30, 15); ctx.fill();
  ctx.fillStyle = "#EEF2FF"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(best.text, W / 2, 815.5); ctx.restore();
}
/** The thumb, so the clip shows what the player did. */
function thumb(ctx: Ctx, f: Film, t: number) {
  const now = f.s(t).k;
  for (let k = Math.max(1, now - 5); k <= now + 1; k++) {
    const v = f.run.visits[k]; if (!v?.turn) continue;
    const age = (t - (v.t0 - 7)) / 15; if (age < 0 || age > 1.5) continue;
    const [dx, dy] = f.swipe(k), e = easeOut(Math.min(1, age)), a = 1 - smooth(0.9, 1.5, age), x = W / 2 - dx * 32, y = 726 - dy * 32;
    ctx.save(); ctx.lineCap = "round";
    const g = ctx.createLinearGradient(x, y, x + dx * 64 * e, y + dy * 64 * e); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,255,255,${0.5 * a})`);
    ctx.strokeStyle = dx || dy ? g : "transparent"; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * 64 * e + 0.01, y + dy * 64 * e + 0.01); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.75 * a})`; ctx.beginPath(); ctx.arc(x + dx * 64 * e, y + dy * 64 * e, 13, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
const label = (ctx: Ctx, s: string, x: number, y: number, px = 13, col = "#EEF2FF", a = 1) => {
  ctx.save(); ctx.globalAlpha = a; ctx.font = FONT(800, px); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(4,5,12,0.85)"; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
};
function arrow(ctx: Ctx, x: number, y: number, ang: number, col: string, a = 1, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(size, size); glow(ctx, 0, 0, 26, col, 0.7 * a);
  ctx.globalAlpha = a; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [w, c] of [[8, "#05030F"], [4.5, col]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(6, 0); ctx.lineTo(-6, 11); ctx.stroke(); }
  ctx.restore();
}
/** Squares to a place by the plain way, no wormhole: the number the marker shows. */
const far = new Map<string, number>();
function squares(f: Film, a: number, b: number): number {
  const w = f.run.o.world, id = `${w.kind}:${a}:${b}`; const hit = far.get(id); if (hit !== undefined) return hit;
  const seen = new Set([a]); let ring = [a], n = 0;
  while (ring.length && !seen.has(b)) { n++; const next: number[] = []; for (const c of ring) for (let h = 0; h < (w.kind === "drum" ? 4 : 6); h++) { if (w.kind === "cube" && h >> 1 === (w as any).face(c) >> 1) continue; const m = w.go(c, h); if (m && !seen.has(m.cell)) { seen.add(m.cell); next.push(m.cell); } } ring = next; }
  far.set(id, n); return n;
}
export const live = (f: Film, t: number): Star[] => f.run.stars.filter((s) => s.from <= t && t < s.to);
function goldRing(ctx: Ctx, x: number, y: number, r: number, s: Star, t: number, a = 1) {
  const k = clamp((s.to === t ? 0 : (s.from + s.life! - t) / s.life!)); const col = k < 0.3 ? "#FF5A3C" : GOLD;
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = "round"; ctx.strokeStyle = "rgba(5,3,15,0.7)"; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); ctx.restore();
}

/* ── one moment ── */
export function paint(ctx: Ctx, f: Film, t: number, opt: { captions?: boolean; ghost?: boolean; bare?: boolean } = {}) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  ctx.fillStyle = "#04050B"; ctx.fillRect(0, 0, W, H);
  const cam = camera(f, t), now = f.s(t);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, HEAD, W, H - HEAD); ctx.clip();
  // Into a wormhole and out of the other end: the picture flies at the mouth, never spins.
  if (now.w >= 0) {
    const v = f.run.visits[now.k]!, w = f.run.o.world;
    const spot = cam.put(embed(f.kind, now.w < 0.5 ? w.at(v.warp!) : w.at(v.cell)).p) ?? { x: W / 2, y: 450 };
    const z = now.w < 0.5 ? 1 + (now.w * 2) ** 2 * 7 : 1 + ((1 - now.w) * 2) ** 2 * 7;
    ctx.translate(spot.x, spot.y); ctx.scale(z, z); ctx.translate(-spot.x, -spot.y);
  }
  if (f.kind === "box") boxScene(ctx, f, t, cam, opt); else skinScene(ctx, f, t, cam, opt);
  ctx.restore();
  if (now.w >= 0) {
    const v = f.run.visits[now.k]!, i = f.run.warps.indexOf(v.warp!), col = PAIRS[(i >> 1) % 3]![0], a = Math.sin(Math.PI * now.w) ** 0.7;
    ctx.save(); ctx.beginPath(); ctx.rect(0, HEAD, W, H - HEAD); ctx.clip();
    ctx.fillStyle = `rgba(10,4,24,${0.9 * a})`; ctx.fillRect(0, HEAD, W, H - HEAD);
    for (let j = 0; j < 9; j++) { const k = ((j / 9 + now.w * 1.3) % 1) ** 2.2; neon(ctx, (c) => c.arc(W / 2, 450, 14 + 480 * k, 0, TAU), col, 2 + 9 * k, { a: a * (1 - k * 0.6) }); }
    ctx.restore();
  }
  if (!opt.bare) thumb(ctx, f, t);
  if (opt.captions) caption(ctx, f, t);
  header(ctx, f, t);
  ctx.restore();
}

/** What is common to the head: its light, the lane's streaks, the burst's ring. */
function headAt(ctx: Ctx, f: Film, t: number, x: number, y: number, r: number) {
  const v = f.run.visits[f.s(t).k]!;
  const held = f.holds.some((o) => t >= o.t && t < o.to);
  if (held && Math.floor(t / 8) % 2) ctx.globalAlpha *= 0.35;
  if (v.boost || v.lane) glow(ctx, x, y, r * 9, v.boost ? "#FFFFFF" : LANE, 0.55);
  headBall(ctx, x, y, r);
  ctx.globalAlpha = 1;
}
function pops(ctx: Ctx, f: Film, t: number, cam: Cam) {
  for (const s of f.run.stars) if (s.taken && t >= s.to && t < s.to + 45) {
    const p = cam.put(embed(f.kind, f.run.o.world.at(s.cell)).p); if (!p) continue;
    const k = (t - s.to) / 45, u = clamp(p.s / 30, 0.8, 2), col = s.gold ? "#FFC24A" : ICE;
    if (k < 0.5) { shock(ctx, p.x, p.y, lerp(9, 34, easeOut(k * 2)) * u, col, 2.4 * u, 0.9 * (1 - k * 2)); for (let i = 0; i < 7; i++) { const q = (i * TAU) / 7 + 0.35, d = lerp(8, 34 + 8 * hash(i, 2), easeOut(k * 2)) * u; spark(ctx, p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, lerp(6, 2, k * 2) * u, col, 1 - k * 2); } }
    label(ctx, `+${s.pts}`, clamp(p.x, 30, W - 30), clamp(p.y - 26 - 22 * easeOut(k), HEAD + 20, H - 80), s.gold ? 22 : 17, s.gold ? GOLD : "#FFFFFF", 1 - smooth(0.6, 1, k));
  }
  for (const c of f.run.crashes) if (t >= c.t && t < c.t + 40) {
    const p = cam.put(f.at(f.s(t).s).p); if (!p) continue; const k = (t - c.t) / 40;
    glow(ctx, p.x, p.y, 120 * (1 - k), "#FF2430", 1 - k); shock(ctx, p.x, p.y, 12 + 70 * easeOut(k), "#FF5A4A", 4, 1 - k);
    for (let i = 0; i < 12; i++) { const q = (i * TAU) / 12, d = 14 + 60 * easeOut(k) * (0.6 + hash(i, 5)); spark(ctx, p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, 7 * (1 - k) + 1, "#FF8A4A", 1 - k); }
  }
}
function lead(ctx: Ctx, f: Film, t: number, cam: Cam) {
  for (const g of f.run.ghosts) {
    const s = f.run.stars.find((x) => !x.gold && x.taken && x.from <= g.t0 && x.to >= g.t0);
    if (!s || t < s.to || t > s.to + 60 || f.run.ghosts.some((o) => o.t0 > g.t0 && o.t0 <= s.to)) continue;
    const secs = (g.end - s.to) / 60; if (secs < 0.12) continue;
    const p = cam.put(embed(f.kind, f.run.o.world.at(s.cell)).p); if (!p) continue;
    label(ctx, `${secs.toFixed(1)} s sooner`, clamp(p.x, 62, W - 62), clamp(p.y + 34, HEAD + 40, H - 90), 16, "#8CFFC2", 1 - smooth(45, 60, t - s.to));
  }
}
const ghostS = (visits: Visit[], t: number) => { let k = 0; while (k < visits.length - 1 && visits[k + 1]!.t0 <= t) k++; const v = visits[k]!; return k === 0 ? 0 : k - 1 + clamp((t - v.t0) / (v.t1 - v.t0)); };

/* ── the cube and the drum: a board on a surface ── */
function skinScene(ctx: Ctx, f: Film, t: number, cam: Cam, opt: { ghost?: boolean }) {
  const { run, kind } = f, w = run.o.world, now = f.s(t);
  sky(ctx, W, H);
  ctx.fillStyle = "rgba(4,3,16,0.42)"; ctx.fillRect(0, 0, W, H);
  const mid = cam.put([0, 0, 0])!;
  glow(ctx, mid.x, mid.y, kind === "cube" ? 300 : 340, "#6B4BFF", 0.32);
  const facing = (e: { p: V3; n: V3 }) => dot(norm(add(cam.eye, e.p, -1)), e.n);
  const stars = live(f, t);
  const boxOf = (c: number) => { const C = w.at(c); const hs = kind === "drum" ? [0, 1] : [0, 2, 4].filter((h) => h >> 1 !== (w as any).face(c) >> 1); const a = w.dir(c, hs[0]!), b = w.dir(c, hs[1]!); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(C, a, i! * 0.5), b, j! * 0.5)); };
  if (!(f as any).tiles) (f as any).tiles = Array.from({ length: w.n }, (_, c) => { const e = embed(kind, w.at(c)); const at = w.at(c); return { c, e, pts: boxOf(c).map((q) => embed(kind, q).p), col: tint(kind === "drum" ? norm([e.p[0] / DRAD, e.p[1] / 9, e.p[2] / DRAD]) : norm(e.p)), odd: (Math.round(at[0]) + Math.round(at[1]) + Math.round(at[2] === 0 ? 0 : at[2])) & 1, lane: w.laneCells().includes(c) }; });
  const tiles = (f as any).tiles as { c: number; e: { p: V3; n: V3 }; pts: V3[]; col: Rgb; odd: number; lane: boolean }[];

  /* The far side, seen dimly through the glass. */
  for (const q of tiles) if (facing(q.e) <= 0) {
    poly(ctx, q.pts.map((p) => cam.put(p))); ctx.fillStyle = css(mix(q.col, "#05030F", 0.45), 0.6); ctx.fill();
    if (q.lane) { ctx.fillStyle = css(LANE, 0.13); ctx.fill(); }
  }
  const mouths = run.warps.map((c, i) => ({ c, i, e: embed(kind, w.at(c)) }));
  for (let i = 0; i < mouths.length; i += 2) {
    // The bore between two mouths.
    const a = cam.put(mouths[i]!.e.p)!, b = cam.put(mouths[i + 1]!.e.p)!, col = PAIRS[(i >> 1) % 3]![0];
    neon(ctx, (c) => { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }, col, 5, { a: 0.35, core: null });
  }
  for (const m of mouths) if (facing(m.e) <= 0) { const p = cam.put(m.e.p)!; glow(ctx, p.x, p.y, 20, PAIRS[(m.i >> 1) % 3]![0], 0.5); }
  const L = f.len(t);
  const beads: { s: number; i: number; e: { p: V3; n: V3 }; pt: Pt; d: number }[] = [];
  for (let i = L - 1; i >= 0; i--) { const s = now.s - i; if (s < 0) continue; const e = f.at(s); beads.push({ s, i, e, pt: cam.put(add(e.p, e.n, 0.34))!, d: facing(e) }); }
  for (const b of beads) if (b.d <= 0) lit(ctx, b.pt.x, b.pt.y, b.pt.s * 0.4, mix(tailColour(b.i, L), "#0B0626", 0.45), 0, 0.5);

  /* The near side: dark glass with the signed sky's colours in it. */
  const front = tiles.filter((q) => facing(q.e) > 0);
  const glass = kind === "drum" ? 0.66 : 0.74;
  for (const q of front) {
    const k = facing(q.e), shade = 0.34 + 0.72 * Math.min(1, k) ** 0.8;
    poly(ctx, q.pts.map((p) => cam.put(p)));
    ctx.fillStyle = css(mix("#05030F", mix(q.col, "#FFFFFF", q.odd ? 0.045 : 0), shade), glass); ctx.fill();
    ctx.strokeStyle = `rgba(190,180,255,${0.1 * shade + 0.03})`; ctx.lineWidth = 0.7; ctx.stroke();
  }
  for (const s of stars) { const e = embed(kind, w.at(s.cell)); if (facing(e) <= 0.02) { const p = cam.put(e.p)!; star(ctx, p.x, p.y, p.s * 0.8, s.gold, 0.5, 0.5); } }
  /* Edges that mark the shape. */
  if (kind === "cube") {
    for (let a = 0; a < 3; a++) for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const [u, v] = [0, 1, 2].filter((x) => x !== a) as [number, number];
      const line = Array.from({ length: 15 }, (_, k) => { const p: V3 = [0, 0, 0]; p[a] = (k / 14 - 0.5) * 7; p[u] = i * 3.5; p[v] = j * 3.5; return embed(kind, p); });
      const vis = line.map((e) => facing(e) > 0.02);
      if (!vis.some(Boolean)) continue;
      neon(ctx, (c) => { let on = false; line.forEach((e, k) => { if (!vis[k]) { on = false; return; } const p = cam.put(e.p)!; if (on) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); on = true; }); }, "#9C8CFF", 1.6, { a: 0.62, bloom: 0.8, core: "#E9E4FF" });
    }
  } else for (const y of [DR / 2, -DR / 2]) neon(ctx, (c) => { for (let k = 0; k <= 60; k++) { const a = (k / 60) * TAU; const p = cam.put([Math.sin(a) * DRAD, y, Math.cos(a) * DRAD])!; if (k) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } }, "#9C8CFF", 1.4, { a: 0.6, bloom: 0.7, core: "#E9E4FF" });

  /* Lanes: a lit road with arrows that run both ways out of nowhere, because either way along it is quick. */
  for (const q of front) if (q.lane) {
    const k = clamp(facing(q.e) * 1.6);
    poly(ctx, q.pts.map((p) => cam.put(p))); ctx.fillStyle = css(LANE, 0.24 * k); ctx.fill();
    for (const h of [0, 1, 2, 3, 4, 5]) {
      if (kind === "drum" && h > 3) continue;
      if (kind === "cube" && h >> 1 === (w as any).face(q.c) >> 1) continue;
      if (!w.lane(q.c, h)) continue;
      const first = kind === "drum" ? h < 2 : h % 2 === 0;
      if (!first) continue;
      lay(ctx, cam, f, q.c, h, () => {
        const pulse = 0.4 + 0.6 * Math.max(0, Math.sin(t / 9 - (w.at(q.c)[0] + w.at(q.c)[1] + w.at(q.c)[2]) * 0.9));
        ctx.strokeStyle = css("#D9CCFF", 0.75 * k * pulse); ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round";
        for (const o of [-9, 9]) { ctx.beginPath(); ctx.moveTo(-7, o - Math.sign(o) * 4); ctx.lineTo(0, o + Math.sign(o) * 3); ctx.lineTo(7, o - Math.sign(o) * 4); ctx.stroke(); }
        ctx.strokeStyle = css(LANE, 0.8 * k); ctx.lineWidth = 1.6; for (const o of [-19, 19]) { ctx.beginPath(); ctx.moveTo(o, -20); ctx.lineTo(o, 20); ctx.stroke(); }
      });
    }
  }
  for (const m of mouths) { const k = facing(m.e); if (k > 0.05) lay(ctx, cam, f, m.c, kind === "drum" ? 0 : [0, 2, 4].find((h) => h >> 1 !== (w as any).face(m.c) >> 1)!, () => hole(ctx, 0, 0, 47, m.i, (m.i % 2 ? -t : t) / 90, clamp(k * 2.5))); }
  /* What stands on it. */
  for (const r of run.rocks) {
    if (r.land - 120 > t) continue;
    const e = embed(kind, w.at(r.cell)), k = facing(e); if (k <= 0) continue;
    const p = cam.put(add(e.p, e.n, 0.3))!, a = clamp(k * 3);
    if (r.land > t) { const q = clamp(1 - (r.land - t) / 120); neon(ctx, (c) => c.arc(p.x, p.y, lerp(p.s * 0.9, p.s * 0.48, q), 0, TAU), "#FF2430", 2.6, { core: "#FF9A90", a }); glow(ctx, p.x, p.y, p.s * 1.3, "#FF2430", 0.6 * a); }
    else rock(ctx, p.x, p.y, p.s * 1.06, rockForm(r.cell), a);
  }
  for (const s of stars) {
    const e = embed(kind, w.at(s.cell)), k = facing(e); if (k <= 0.02) continue;
    const p = cam.put(add(e.p, e.n, 0.34))!, pulse = 1 + 0.07 * Math.sin(t / 8), born = easeOut((t - s.from) / 14);
    if (t - s.from < 26) shock(ctx, p.x, p.y, lerp(p.s * 1.9, p.s * 0.6, easeOut((t - s.from) / 26)), s.gold ? GOLD : ICE, 2.4, 1 - (t - s.from) / 26);
    star(ctx, p.x, p.y, p.s * (s.gold ? 1.2 : 1.02) * pulse * born, s.gold, 1, 1.5);
    if (s.gold) goldRing(ctx, p.x, p.y, p.s * 0.82, s, t);
  }
  /* A stream of light down the lane behind a quick head. */
  for (const b of beads.filter((x) => x.d > 0).sort((a, b) => b.pt.z - a.pt.z || b.i - a.i)) {
    if (b.i === 0) continue;
    lit(ctx, b.pt.x, b.pt.y, b.pt.s * 0.46, tailColour(b.i, L), lerp(1.1, 0.35, b.i / L), clamp(b.d * 4));
    const v = run.visits[Math.round(b.s)]; if (v && (v as any).skim && b.i < 6) glow(ctx, b.pt.x, b.pt.y, b.pt.s * 1.5, "#FFFFFF", 0.5 * (1 - b.i / 6));
  }
  if (opt.ghost) ghosts(ctx, f, t, cam, facing);
  const hd = beads.find((b) => b.i === 0)!;
  /* The burst: sparks thrown from the side it passed. */
  if (run.visits[now.k]!.boost) for (let j = 0; j < 7; j++) { const b = f.at(Math.max(0, now.s - 0.3 - j * 0.35)); const p = cam.put(add(b.p, b.n, 0.4))!; spark(ctx, p.x + (hash(j, Math.floor(t / 2)) - 0.5) * 26, p.y + (hash(j, Math.floor(t / 2), 3) - 0.5) * 26, 5.5 - j * 0.6, "#EAF6FF", 0.9 - j * 0.1); }
  headAt(ctx, f, t, hd.pt.x, hd.pt.y, hd.pt.s * 0.5);
  pops(ctx, f, t, cam);
  if (opt.ghost) lead(ctx, f, t, cam);
  if (now.w >= 0) return;

  /* Where a star out of sight is: an arrow at the shape's edge, the way round to it, and the squares it takes. */
  const headCell = run.visits[now.k]!.cell;
  for (const s of stars) {
    const e = embed(kind, w.at(s.cell)), k = facing(e), p = cam.put(e.p)!, col = s.gold ? GOLD : ICE;
    if (k > (kind === "drum" ? 0.3 : 0.36)) continue;
    const n = squares(f, headCell, s.cell);
    let x: number, y: number, ang: number;
    if (kind === "drum") {
      const hx = f.flat(now.s)[0]; let d = w.at(s.cell)[0] - hx; while (d > DM / 2) d -= DM; while (d < -DM / 2) d += DM;
      ang = d > 0 ? 0 : Math.PI; x = d > 0 ? W - 17 : 17; y = clamp(p.y, HEAD + 34, H - 110);
      if (k <= 0) { ctx.save(); ctx.setLineDash([3, 5]); ctx.strokeStyle = css(col, 0.8); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, TAU); ctx.stroke(); ctx.restore(); }
    } else {
      const v: [number, number] = [p.x - mid.x, p.y - mid.y], l = Math.hypot(...v);
      if (k <= 0) { ctx.save(); ctx.setLineDash([3, 5]); ctx.strokeStyle = css(col, 0.8); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, TAU); ctx.stroke(); ctx.restore(); }
      // Nearly straight through: every way round is as long, so it only shows the number.
      if (l < 34 && k < 0) { label(ctx, `far side ${n}`, p.x, p.y + 29, 13, col); continue; }
      ang = Math.atan2(v[1], v[0]); const big = Math.max(Math.abs(Math.cos(ang)), Math.abs(Math.sin(ang)));
      const R = Math.min(186 / big, 200); x = clamp(mid.x + Math.cos(ang) * R, 18, W - 18); y = mid.y + Math.sin(ang) * R;
    }
    const near = kind === "cube" && Math.abs(Math.sin(ang)) > 0.7;
    arrow(ctx, x, y, ang, col, 0.75 + 0.25 * Math.sin(t / 7));
    label(ctx, String(n), near ? x + 24 : x, near ? y : y + 25, 15, col);
  }
}
function ghosts(ctx: Ctx, f: Film, t: number, cam: Cam, facing: (e: { p: V3; n: V3 }) => number) {
  const g = [...f.run.ghosts].reverse().find((x) => x.t0 <= t); if (!g || t > g.end + 30) return;
  const s = ghostS(g.visits, t), fade = (1 - smooth(g.end, g.end + 30, t)) * smooth(g.t0, g.t0 + 8, t);
  for (let i = 5; i >= 0; i--) {
    const e = f.at(Math.max(0, s - i * 0.6), g.visits); if (facing(e) <= 0) continue; const p = cam.put(add(e.p, e.n, 0.36))!;
    ctx.save(); ctx.globalAlpha = fade * (i ? 0.45 - i * 0.07 : 1); ctx.fillStyle = "rgba(235,240,255,0.55)"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (i ? 0.3 : 0.44), 0, TAU); ctx.fill(); if (!i) ctx.stroke(); ctx.restore();
  }
}

/* ── inside the box ── */
const DUST = (() => { const r = rng(77); return Array.from({ length: 260 }, () => { const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z); return { d: [q * Math.cos(a), z, q * Math.sin(a)] as V3, k: r() }; }); })();
const WALLS: { n: V3; col: string }[] = [{ n: [1, 0, 0], col: "#D0358F" }, { n: [-1, 0, 0], col: "#3A6BE8" }, { n: [0, 1, 0], col: "#8A45F8" }, { n: [0, -1, 0], col: "#12B5A0" }, { n: [0, 0, 1], col: "#6A4BE8" }, { n: [0, 0, -1], col: "#E8803A" }];
function boxScene(ctx: Ctx, f: Film, t: number, cam: Cam, opt: { ghost?: boolean }) {
  const { run } = f, w = run.o.world, now = f.s(t), G = 4.5;
  const g = ctx.createLinearGradient(0, HEAD, 0, H); g.addColorStop(0, "#0E0730"); g.addColorStop(1, "#070B1C"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sky3 = (d: V3) => cam.put(add(cam.eye, d, 60));
  for (const q of WALLS) { const p = sky3(q.n); if (p) glow(ctx, p.x, p.y, 330, q.col, 0.42); }
  for (const s of DUST) { const p = sky3(s.d); if (!p) continue; const z = s.k > 0.85 ? 2.4 : 1.4; ctx.fillStyle = `rgba(220,226,255,${0.3 + 0.5 * s.k})`; ctx.fillRect(p.x, p.y, z, z); }
  /* The glass: only the walls you can see the inside of. */
  const hp = f.at(now.s).p, fr = f.frames[Math.max(0, now.k - 1)]!, right = cross(fr.f, fr.u);
  for (const q of WALLS) {
    const inside = G - dot(cam.eye, q.n) > 0; if (!inside) continue;
    const [a, b] = AX.filter((_, i) => i % 2 === 0 && Math.abs(dot(AX[i]!, q.n)) < 0.5) as [V3, V3];
    const at = (i: number, j: number): V3 => add(add([q.n[0] * G, q.n[1] * G, q.n[2] * G], a, i), b, j);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
      const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => cam.put(at(i + x! - G, j + y! - G))); if (c.some((p) => !p)) continue;
      const z = c[0]!.z, k = clamp(1.25 - z / 15);
      poly(ctx, c); ctx.fillStyle = css(q.col, (0.1 + ((i + j) & 1 ? 0.05 : 0)) * k + 0.02); ctx.fill(); ctx.strokeStyle = css(mix(q.col, "#FFFFFF", 0.5), 0.3 * k + 0.04); ctx.lineWidth = 0.8; ctx.stroke();
    }
    for (const [x0, y0, x1, y1] of [[-G, -G, G, -G], [G, -G, G, G], [G, G, -G, G], [-G, G, -G, -G]] as const) { lineTo3(ctx, cam, at(x0, y0), at(x1, y1), 24); ctx.strokeStyle = css(mix(q.col, "#FFFFFF", 0.55), 0.75); ctx.lineWidth = 1.8; ctx.stroke(); }
  }
  const stars = live(f, t), aim = stars.find((s) => !s.gold) ?? stars[0];
  /* Level with the star: a hoop of light round the four walls at its depth. Fly to the hoop, then swipe to the star. */
  for (const s of stars) {
    const sp = embed("box", w.at(s.cell)).p, d = dot(add(sp, hp, -1), fr.f), col = s.gold ? GOLD : ICE;
    if (d > -0.6) {
      const c: V3 = add([0, 0, 0], fr.f, dot(sp, fr.f)), near = clamp(1 - Math.abs(d) / 6);
      const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(c, right, i! * G), fr.u, j! * G));
      for (let i = 0; i < 4; i++) for (const [lw, a] of [[9, 0.14], [2.4, 0.9]] as const) { lineTo3(ctx, cam, cs[i]!, cs[(i + 1) % 4]!, 14); ctx.strokeStyle = css(col, a * (0.3 + 0.7 * near) * (s.gold ? 0.6 : 1)); ctx.lineWidth = lw * (0.7 + near); ctx.stroke(); }
    }
    // Light spots on the three walls it faces: ahead, and the two to its sides.
    for (const n of [fr.f, dot(sp, right) > 0 ? right : (right.map((v) => -v) as V3), dot(sp, fr.u) > 0 ? fr.u : (fr.u.map((v) => -v) as V3)]) {
      const p = cam.put(add(sp, n, G - dot(sp, n) - 0.02)); if (!p) continue;
      glow(ctx, p.x, p.y, p.s * 0.9, col, 0.8); ctx.strokeStyle = css(col, 0.9); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.34, 0, TAU); ctx.stroke();
    }
  }
  /* My own spot on the wall ahead, and the squares between it and the star's. */
  const mine = cam.put(add(hp, fr.f, G - dot(hp, fr.f) - 0.02));
  if (mine) { ctx.strokeStyle = css("#FFB52E", 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mine.x, mine.y, mine.s * 0.38, 0, TAU); ctx.moveTo(mine.x - mine.s * 0.62, mine.y); ctx.lineTo(mine.x + mine.s * 0.62, mine.y); ctx.moveTo(mine.x, mine.y - mine.s * 0.62); ctx.lineTo(mine.x, mine.y + mine.s * 0.62); ctx.stroke(); }
  if (mine && aim) {
    const sp = embed("box", w.at(aim.cell)).p, on = add(hp, fr.f, G - dot(hp, fr.f) - 0.02), dx = dot(add(sp, hp, -1), right), corner = add(on, right, dx), end = add(sp, fr.f, G - dot(sp, fr.f) - 0.02);
    ctx.setLineDash([4, 5]); ctx.strokeStyle = css(ICE, 0.7); ctx.lineWidth = 1.6; lineTo3(ctx, cam, on, corner); ctx.stroke(); lineTo3(ctx, cam, corner, end); ctx.stroke(); ctx.setLineDash([]);
  }
  /* Lanes as tubes. */
  if (!(f as any).tubes) { const cells = w.laneCells(); (f as any).tubes = cells.map((c) => { const h = [0, 2, 4].find((k) => w.lane(c, k))!; return { p: embed("box", w.at(c)).p, h, i: w.at(c)[h >> 1]! }; }); }
  type D = { z: number; fn: () => void }; const list: D[] = [];
  for (const q of (f as any).tubes as { p: V3; h: number; i: number }[]) {
    const [a, b] = [0, 2, 4].filter((k) => k !== q.h).map((k) => AX[k]!) as [V3, V3], mid = cam.put(q.p); if (!mid) continue;
    const ring = (o: number) => Array.from({ length: 9 }, (_, k) => cam.put(add(add(add(q.p, AX[q.h]!, o), a, Math.cos((k / 8) * TAU + 0.39) * 0.56), b, Math.sin((k / 8) * TAU + 0.39) * 0.56)));
    list.push({ z: mid.z + 0.3, fn: () => {
      const r0 = ring(-0.5), r1 = ring(0.5); if (r0.some((p) => !p) || r1.some((p) => !p)) return;
      const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(t / 7 - q.i * 0.9)), k = clamp((mid.z - 0.8) / 2);
      for (let j = 0; j < 8; j++) { poly(ctx, [r0[j]!, r0[j + 1]!, r1[j + 1]!, r1[j]!]); ctx.fillStyle = css(LANE, 0.055 * k); ctx.fill(); }
      poly(ctx, r0); ctx.strokeStyle = css(mix(LANE, "#FFFFFF", 0.35), (0.35 + 0.6 * pulse) * k); ctx.lineWidth = clamp(mid.s * 0.05, 1, 4); ctx.stroke();
      if (q.i === 8) { poly(ctx, r1); ctx.stroke(); }
      for (const j of [0, 2, 4, 6]) { ctx.strokeStyle = css(LANE, 0.4 * k); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(r0[j]!.x, r0[j]!.y); ctx.lineTo(r1[j]!.x, r1[j]!.y); ctx.stroke(); }
    } });
  }
  const near = cam.put(hp)?.z ?? 4, open = (z: number) => 0.12 + 0.88 * smooth(near - 1.9, near - 0.35, z);
  run.warps.forEach((c, i) => { const p = cam.put(embed("box", w.at(c)).p); if (p) list.push({ z: p.z, fn: () => { const k = open(p.z); hole(ctx, p.x, p.y, p.s * 1.25, i, (i % 2 ? -t : t) / 90, k); } }); });
  for (const r of run.rocks) {
    if (r.land - 120 > t) continue; const p = cam.put(embed("box", w.at(r.cell)).p); if (!p) continue; const k = open(p.z);
    list.push({ z: p.z, fn: () => { if (r.land > t) { const q = clamp(1 - (r.land - t) / 120); neon(ctx, (c) => c.arc(p.x, p.y, lerp(p.s, p.s * 0.5, q), 0, TAU), "#FF2430", 2.6, { core: "#FF9A90", a: k }); } else rock(ctx, p.x, p.y, p.s * 1.05, rockForm(r.cell), k); } });
  }
  for (const s of stars) { const p = cam.put(embed("box", w.at(s.cell)).p); if (p) list.push({ z: p.z, fn: () => { const born = easeOut((t - s.from) / 14); star(ctx, p.x, p.y, Math.max(13, p.s * (s.gold ? 1.15 : 0.95)) * born, s.gold, 1, 1.6); if (s.gold) goldRing(ctx, p.x, p.y, Math.max(13, p.s * 0.78), s, t); } }); }
  const L = f.len(t), hz = cam.put(hp)!.z, clear = (z: number) => 0.13 + 0.87 * smooth(hz - 1.15, hz - 0.05, z);
  for (let i = L - 1; i > 0; i--) { const s = now.s - i; if (s < 0) continue; const p = cam.put(f.at(s).p); if (!p) continue; const k = clear(p.z); list.push({ z: p.z, fn: () => lit(ctx, p.x, p.y, p.s * 0.42, tailColour(i, L), lerp(0.9, 0.3, i / L) * k, k) }); }
  const h0 = cam.put(hp)!;
  list.push({ z: h0.z, fn: () => headAt(ctx, f, t, h0.x, h0.y, h0.s * 0.4) });
  if (opt.ghost) list.push({ z: h0.z, fn: () => ghosts(ctx, f, t, cam, () => 1) });
  list.sort((a, b) => b.z - a.z).forEach((d) => d.fn());
  const v = run.visits[now.k]!;
  if (v.lane || v.boost) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let j = 0; j < 26; j++) { const q = hash(j, 9) * TAU, k = (hash(j, 4) + t / 16) % 1, r0 = 70 + 420 * k; ctx.strokeStyle = css(v.boost ? "#FFFFFF" : LANE, 0.5 * k); ctx.lineWidth = 1.5 + 2 * k; ctx.beginPath(); ctx.moveTo(h0.x + Math.cos(q) * r0, h0.y - 60 + Math.sin(q) * r0); ctx.lineTo(h0.x + Math.cos(q) * r0 * 1.16, h0.y - 60 + Math.sin(q) * r0 * 1.16); ctx.stroke(); } ctx.restore(); }
  pops(ctx, f, t, cam);
  if (opt.ghost) lead(ctx, f, t, cam);
  if (now.w >= 0) return;
  /* A star out of the picture: an arrow at the screen's edge the way to swipe, with the squares. Behind you says so. */
  const taken: number[] = [];
  for (const s of stars) {
    const sp = embed("box", w.at(s.cell)).p, p = cam.put(sp), col = s.gold ? GOLD : ICE, n = squares(f, run.visits[now.k]!.cell, s.cell);
    if (p && p.x > 14 && p.x < W - 14 && p.y > HEAD + 14 && p.y < H - 50 && p.z > 0.8) { label(ctx, String(n), p.x, p.y + Math.max(16, p.s * 0.75) + 8, 15, col); continue; }
    const d = add(sp, hp, -1), vx = turnV(cam.m, d), ang = Math.atan2(-vx[1], vx[0]), behind = dot(d, fr.f) < -0.5;
    const c = Math.cos(ang), q = Math.sin(ang), R = Math.min(172 / Math.max(0.01, Math.abs(c)), 250 / Math.max(0.01, Math.abs(q)));
    const x = W / 2 + c * R; let y = 440 + q * R; while (taken.some((o) => Math.abs(o - y) < 44)) y += 46; taken.push(y);
    arrow(ctx, x, y, ang, col, 1, 1.15); if (behind) arrow(ctx, x - c * 13, y - q * 13, ang, col, 0.8, 1.15);
    label(ctx, behind ? `behind ${n}` : String(n), clamp(x - c * 34, 40, W - 40), y - q * 30 + (Math.abs(q) < 0.5 ? 26 : 0), 15, col);
  }
  void axOf;
}
/** What share of the time the wanted star is plainly in the picture, and how fast the picture turns: measured, not guessed. */
export function facts(f: Film, from: number, to: number) {
  let seen = 0, all = 0, top = 0, first = 0, firsts = 0; const spins: number[] = [];
  for (let t = from; t < to; t++) {
    const cam = camera(f, t), s = live(f, t).find((x) => !x.gold); top = Math.max(top, f.poses[t]?.spin ?? 0); spins.push(f.poses[t]?.spin ?? 0);
    if (!s) continue; all++;
    const isNew = t - s.from === 2; if (isNew) firsts++;
    const e = embed(f.kind, f.run.o.world.at(s.cell)), p = cam.put(e.p);
    if (p && p.x > 4 && p.x < W - 4 && p.y > HEAD && p.y < H - 40 && (f.kind === "box" || dot(norm(add(cam.eye, e.p, -1)), e.n) > 0.12)) { seen++; if (isNew) first++; }
  }
  spins.sort((a, b) => a - b);
  return { seen: seen / Math.max(1, all), atOnce: first / Math.max(1, firsts), fast: spins.filter((x) => x > 120).length / spins.length, p99: spins[Math.floor(spins.length * 0.99)], top, mean: spins.reduce((a, b) => a + b, 0) / spins.length };
}
