/** Moon Climb's three ideas in its own shaft: the state's pieces set out, the game's own walls, blades, moon and Captain. Heights are the sim's px over BASE. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rgba } from "../_rig/kit";
import { mcX, MC_Z } from "@/lib/arcade/ricochet9Look.renderer";
import { __priv as P, MC_L, MC_R } from "@/lib/arcade/ricochet9Parts.renderer";
import { drawActionCaptain } from "@/lib/arcade/actionCaptain.renderer";
import { coil } from "@/lib/arcade/captain2d/coil.data";
import { hang } from "@/lib/arcade/captain2d/hang.data";
import { ready } from "@/lib/arcade/captain2d/ready.data";
import { run } from "@/lib/arcade/captain2d/run.data";
import { soar } from "@/lib/arcade/captain2d/soar.data";
import { victor } from "@/lib/arcade/captain2d/victor.data";
import { wall } from "@/lib/arcade/captain2d/wall.data";

type C2 = CanvasRenderingContext2D;
type Pt = [number, number];
/** A pose: the drawing, which of its points stands at (x, h), how it is turned; x in design px, h over BASE. */
interface Pose { d: any; at: string | readonly [number, number]; x: number; h: number; turn?: number; flip?: boolean; tall?: number; crouch?: number }
interface Shot {
  base: number;
  /** The height the camera holds (over base). */
  cam: (t: number) => number;
  pose: (t: number) => Pose;
  under?: (g: C2, y: (h: number) => number, t: number) => void;
  over?: (g: C2, y: (h: number) => number, t: number) => void;
  swords?: [number, number][]; patches?: [number, number, number, number][]; stars?: { y0: number; dy: number; period: number; phase: number }[]; ledges?: [number, number, number][];
}
const TALL = 68;
const edit = (o: Shot) => (s: any, t: number) => {
  const at = (h: number) => o.base + h;
  Object.assign(s, { y: Math.round(at(o.cam(t)) * 256), best: Math.round(at(o.cam(t)) * 256), x: 195, mode: 1, vy: 0, hang: 0, dj: 0, stun: 0, safe: 0, ride: 0, ended: 0, ledge: -1, gotSky: [1, 1, 1, 1] });
  s.tower = { ...s.tower, katanas: (o.swords ?? []).map(([w, h]) => ({ wall: w, y: at(h) })), patches: (o.patches ?? []).map(([w, kind, lo, hi]) => ({ wall: w, kind, lo: at(lo), hi: at(hi) })), ledges: (o.ledges ?? []).map(([x, lo, hi]) => ({ x, lo: at(lo), hi: at(hi) })), shurikens: (o.stars ?? []).map((q) => ({ ...q, y0: at(q.y0) })) };
};
const hooks = (o: Shot): Scene["hooks"] => ({
  "ricochet9Look.under": (_, [g, , sy], t) => { o.under?.(g, (h) => sy(o.base + h), t); },
  "ricochet9Look.mcPose": (_, __, t) => { const p = o.pose(t); return { d: p.d, hold: typeof p.at === "string" ? p.d.at[p.at] : p.at, x: p.x, h: o.base + p.h, tall: p.tall ?? TALL, flip: p.flip ?? false, turn: p.turn ?? 0, crouch: p.crouch }; },
  "ricochet9Look.mcDraw": (orig, a, t) => { orig(...a); o.over?.(a[0], (h) => a[1](o.base + h), t); },
});
/** Where a point of the drawn pose is (design px, height over base). */
const part = (p: Pose, name: string): Pt => {
  const k = (p.tall ?? TALL) / 390, h = typeof p.at === "string" ? p.d.at[p.at] : p.at, q = p.d.at[name], u = (q[0] - h[0]) * k * (p.flip ? -1 : 1), v = (q[1] - h[1]) * k * (p.crouch ?? 1), c = Math.cos(p.turn ?? 0), s = Math.sin(p.turn ?? 0);
  return [p.x + u * c - v * s, p.h - (u * s + v * c) / MC_Z];
};
function ribbon(g: C2, pts: Pt[], colour: string, w: number, a: number) {
  // One tapering shape, soft edge and bright middle, so nothing beads where its pieces meet.
  const long = pts.reduce((v, p, i) => (i ? v + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) : 0), 0);
  if (long < 6) return;
  const side = pts.map((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)]!, o = pts[Math.max(i - 1, 0)]!, dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l] as Pt; });
  g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "butt";
  for (const [m, o] of [[2.6, 0.22], [1, 0.8]] as const) for (let i = 1; i < pts.length; i++) {
    const k0 = (i - 1) / (pts.length - 1), k1 = i / (pts.length - 1), A0 = pts[i - 1]!, A1 = pts[i]!, n0 = side[i - 1]!, n1 = side[i]!, w0 = (w * m * k0) / 2, w1 = (w * m * k1) / 2;
    g.beginPath(); g.moveTo(A0[0] + n0[0] * w0, A0[1] + n0[1] * w0); g.lineTo(A1[0] + n1[0] * w1, A1[1] + n1[1] * w1); g.lineTo(A1[0] - n1[0] * w1, A1[1] - n1[1] * w1); g.lineTo(A0[0] - n0[0] * w0, A0[1] - n0[1] * w0); g.closePath();
    g.fillStyle = rgba(colour, a * o * k1 * k1); g.fill();
  }
  g.restore();
}
const way = (t: number, secs: number, f: (u: number) => Pt, y: (h: number) => number, from = 0): Pt[] => Array.from({ length: 30 }, (_, i) => { const p = f(Math.max(from, t - secs * (1 - i / 29))); return [p[0], y(p[1])]; });
function glow(g: C2, x: number, y: number, r: number, c: string, a: number) { g.save(); g.globalCompositeOperation = "lighter"; const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, rgba(c, a)); f.addColorStop(0.4, rgba(c, a * 0.35)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
function chips(g: C2, x: number, y: number, age: number, dir: number, n = 9, c = "#DCE6FF") {
  if (age < 0 || age > 0.5) return;
  const q = age / 0.5; g.save(); g.lineCap = "round";
  for (let i = 0; i < n; i++) { const a = ((i * 0.618) % 1) * 2.4 - 1.2, v = 26 + ((i * 0.377) % 1) * 46, px = x + dir * Math.cos(a) * v * q, py = y + Math.sin(a) * v * q + 46 * q * q; g.beginPath(); g.moveTo(px, py); g.lineTo(px - dir * Math.cos(a) * 6 * (1 - q), py - Math.sin(a) * 6 * (1 - q)); g.strokeStyle = rgba(c, 1 - q); g.lineWidth = 2.2 * (1 - q) + 0.4; g.stroke(); }
  g.restore();
}
/** A leap between two holds: up and across, over the top of an arc. */
const arc = (t: number, t0: number, t1: number, a: Pt, b: Pt, rise: number): Pt => { const k = clamp((t - t0) / (t1 - t0)); return [mix(a[0], b[0], k), mix(a[1], b[1], k) + rise * 4 * k * (1 - k)]; };

/* A: carry your ladder. */
/** His own throwing blade, point first in the wall: the grip is the step. Blue where the tower's swords are red. `dir` 1 points right. */
const INK = "#0A0D20", LONG = 44;
function knife(g: C2, x: number, y: number, turn: number, light = 0) {
  g.save(); g.translate(x, y); g.rotate(turn);
  // (0, 0) is where the blade meets the wall; the grip lies back along −x.
  const poly = (p: Pt[], f: string, s?: string, w = 1.4) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = w; g.lineJoin = "round"; g.stroke(); } };
  if (light > 0) glow(g, -LONG / 2, 0, 40, "#6FE3FF", 0.5 * light);
  poly([[-4, -5.5], [10, -4.4], [24, 0], [10, 4.4], [-4, 5.5]], "#F6FAFF", INK, 1.6);
  poly([[-3, 0], [22, 0], [9, 3.6], [-3, 4.4]], "#93A3C4");
  g.beginPath(); g.roundRect(-LONG, -4.6, LONG - 6, 9.2, 3); g.fillStyle = "#1B4C96"; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
  for (let i = 0; i < 4; i++) poly([[-LONG + 4 + i * 8.4, -3.6], [-LONG + 8 + i * 8.4, -3.6], [-LONG + 11 + i * 8.4, 0], [-LONG + 8 + i * 8.4, 3.6], [-LONG + 4 + i * 8.4, 3.6], [-LONG + 7 + i * 8.4, 0]], "#59C6F2");
  g.beginPath(); g.roundRect(-8, -9.5, 6, 19, 2.4); g.fillStyle = "#F2C04A"; g.fill(); g.stroke();
  g.fillStyle = "#FFF0B4"; g.fillRect(-6.8, -8, 1.7, 16);
  g.beginPath(); g.arc(-LONG - 5, 0, 5, 0, 7); g.strokeStyle = INK; g.lineWidth = 4.2; g.stroke(); g.strokeStyle = "#F2C04A"; g.lineWidth = 2.2; g.stroke();
  g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(-LONG + 2, -3.8, LONG - 12, 1.1);
  g.restore();
}
/** Each blade's life: stuck from … to, in which wall and how high; thrown just before, drawn back just after. */
interface Stick { w: 0 | 1; h: number; thrown: number; in: number; out?: number; home?: number }
const STICKS: Stick[] = [{ w: 0, h: 0, thrown: -9, in: -9, out: 1.62, home: 1.92 }, { w: 1, h: 168, thrown: 0.42, in: 0.62, out: 2.95, home: 3.22 }, { w: 0, h: 344, thrown: 2.1, in: 2.3 }, { w: 1, h: 520, thrown: 3.42, in: 3.6 }, { w: 0, h: 668, thrown: 3.62, in: 3.84 }];
const GRIP = 26, tip = (q: Stick): Pt => [q.w ? MC_R - GRIP : MC_L + GRIP, q.h];
const stand = (q: Stick, d: any = ready, extra: Partial<Pose> = {}): Pose => ({ d, at: d === ready ? [-20, 4] : [0, 6], x: tip(q)[0], h: q.h + 5, flip: q.w === 1, ...extra });
const flying = (t: number, t0: number, t1: number, a: Stick, b: Stick, rise: number): Pose => { const p = arc(t, t0, t1, [tip(a)[0], a.h + 34], [tip(b)[0], b.h - 26], rise), k = clamp((t - t0) / (t1 - t0)); return { d: soar, at: "chest", x: p[0], h: p[1], flip: b.w === 0, turn: (b.w ? 1 : -1) * mix(-0.25, 0.1, k) }; };
const hung = (q: Stick, t: number): Pose => ({ d: hang, at: "handL", x: tip(q)[0], h: q.h, flip: q.w === 0, turn: (q.w ? -1 : 1) * 0.35 * Math.exp(-t * 5) * Math.cos(t * 13) });
/** Pulled up from hanging to standing: a coil on the way. */
const up = (q: Stick, k: number): Pose => k < 0.5 ? { d: coil, at: "hip", x: tip(q)[0], h: q.h + mix(-26, 14, k * 2), flip: q.w === 0, turn: 0 } : stand(q);
const A: Shot = {
  base: 2400, swords: [[1, 60], [0, 200], [1, 330], [0, 505], [1, 660]], patches: [[1, 2, 96, 300], [0, 2, 226, 470], [1, 2, 356, 625], [0, 2, 530, 790]],
  cam: (t) => keys(t, [[0, 60], [0.8, 80], [1.35, 200], [2.35, 230], [3, 378], [3.7, 420], [4.4, 590]]),
  pose: (t) => {
    const [a, b, c, d] = STICKS as [Stick, Stick, Stick, Stick, Stick];
    if (t < 0.8) return stand(a, t > 0.36 && t < 0.62 ? victor : ready, t > 0.36 && t < 0.62 ? { turn: 0.18 } : {});
    if (t < 1.1) return flying(t, 0.8, 1.1, a, b, 26);
    if (t < 1.36) return hung(b, t - 1.1);
    if (t < 1.52) return up(b, (t - 1.36) / 0.16);
    if (t < 2.45) return stand(b, t > 2.02 && t < 2.3 ? victor : ready, t > 2.02 && t < 2.3 ? { turn: -0.18 } : t > 1.6 && t < 1.95 ? { turn: 0.1 } : {});
    if (t < 2.76) return flying(t, 2.45, 2.76, b, c, 26);
    if (t < 2.98) return hung(c, t - 2.76);
    if (t < 3.14) return up(c, (t - 2.98) / 0.16);
    if (t < 3.95) return stand(c, t > 3.34 && t < 3.8 ? victor : ready, t > 3.34 && t < 3.8 ? { turn: 0.18 } : {});
    if (t < 4.25) return flying(t, 3.95, 4.25, c, d, 26);
    return hung(d, t - 4.25);
  },
  under(g, y, t) {
    const p = A.pose(t), hand = part(p, "handL"), low = part(p, "handR");
    for (const q of STICKS) {
      const e = q.w ? 1 : -1, wallX = q.w ? MC_R : MC_L, lie = q.w ? 0 : Math.PI;
      if (t < q.thrown) continue;
      if (t < q.in) {
        const k = (t - q.thrown) / (q.in - q.thrown), a = part(A.pose(q.thrown), "handL"), x = mix(a[0], wallX, k), h = mix(a[1], q.h, k), dir = Math.atan2(-(q.h - a[1]) * MC_Z, wallX - a[0]);
        ribbon(g, [0.45, 0.6, 0.75, 0.9, 1].map((m) => [mix(a[0], x, Math.max(0, m - 0.0) * 1), y(mix(a[1], h, m))] as Pt), "#BFEFFF", 3, 0.7);
        knife(g, x, y(h), dir, 0.7);
      } else if (q.out === undefined || t < q.out) {
        const age = t - q.in, load = Math.abs((A.pose(t).h ?? 0) - q.h) < 12 ? 0.06 : 0;
        knife(g, wallX, y(q.h), lie + e * (load + (age < 0.5 ? 0.16 * Math.exp(-age * 9) * Math.cos(age * 60) : 0)), Math.max(0.25, 1 - age * 2));
        chips(g, wallX, y(q.h), age, -e, 10, "#BFEFFF");
      } else if (t < q.home!) {
        const k = (t - q.out) / (q.home! - q.out), m = k * k, x = mix(wallX - e * 24, low[0], m), h = mix(q.h, low[1], m) + 24 * Math.sin(Math.PI * k);
        knife(g, x, y(h), lie + e * k * 9.4, 0.7);
      }
      // The cord he tugs it home with.
      if (q.out !== undefined && t > q.out - 0.16 && t < q.home!) {
        const k = clamp((t - q.out) / (q.home! - q.out)), m = k * k, x = t < q.out ? wallX - e * (LONG + 6) : mix(wallX - e * 24, low[0], m), h = t < q.out ? q.h : mix(q.h, low[1], m) + 24 * Math.sin(Math.PI * k), sag = mix(10, 0, clamp((t - q.out + 0.16) / 0.1));
        g.save(); g.beginPath(); g.moveTo(low[0], y(low[1])); g.quadraticCurveTo((x + low[0]) / 2, y((h + low[1]) / 2) + sag, x, y(h)); g.strokeStyle = "rgba(10,13,32,.7)"; g.lineWidth = 3; g.stroke(); g.strokeStyle = "#9FE6FF"; g.lineWidth = 1.4; g.stroke(); g.restore();
        chips(g, wallX, y(q.h), t - q.out, -e, 8);
      }
    }
    if ((t > 0.8 && t < 1.2) || (t > 2.45 && t < 2.86) || t > 3.95) ribbon(g, way(t, 0.3, (u) => part(A.pose(u), "hip"), y, t < 2 ? 0.8 : t < 3.5 ? 2.45 : 3.95), "#FFC54A", 6, 0.55);
    // The one still in his hand.
    const armed = (t > 0.05 && t < 0.42) || (t > 1.92 && t < 2.1) || (t > 3.22 && t < 3.42) || (t > 3.45 && t < 3.62);
    if (armed && p.d !== soar) knife(g, hand[0] + (p.flip ? -4 : 4), y(hand[1]), p.flip ? -2.2 : -0.9, 0.3);
  },
};

/* B: run out the wall. */
/** Each run: which wall, from when to when he runs, from and to what height. The leap leaves at its very top. */
const RUNS = [{ w: 0, a: 0.2, b: 0.95, lo: 0, hi: 178 }, { w: 1, a: 1.3, b: 2.05, lo: 262, hi: 440 }, { w: 0, a: 2.42, b: 3.17, lo: 532, hi: 712 }, { w: 1, a: 3.55, b: 4.4, lo: 815, hi: 1000 }] as const;
const wx = (w: number) => (w ? MC_R : MC_L);
const climbAt = (r: (typeof RUNS)[number], t: number) => { const k = clamp((t - r.a) / (r.b - r.a)); return mix(r.lo, r.hi, 1 - (1 - k) ** 2); };
const bPose = (t: number): Pose => {
  for (let i = 0; i < RUNS.length; i++) {
    const r = RUNS[i]!, e = r.w ? 1 : -1;
    if (t < r.a) {
      if (!i) { const p = arc(t, -0.2, r.a, [200, -70], [wx(0) + 34, 0], 6); return { d: soar, at: "chest", x: p[0], h: p[1], flip: true }; }
      const q = RUNS[i - 1]!, p = arc(t, q.b, r.a, [wx(q.w) + (q.w ? -34 : 34), q.hi], [wx(r.w) - e * 34, r.lo], 16), k = (t - q.b) / (r.a - q.b);
      return { d: soar, at: "chest", x: p[0], h: p[1], flip: r.w === 0, turn: (r.w ? 1 : -1) * mix(-0.45, -0.05, k) };
    }
    if (t < r.b) {
      const k = (t - r.a) / (r.b - r.a), step = Math.floor((1 - (1 - k) ** 1.6) * 7) % 2, h = climbAt(r, t);
      if (k > 0.93) return { d: coil, at: "soleL", x: wx(r.w), h, flip: r.w === 0, turn: -e * 0.25 };
      return { d: step ? run : ready, at: step ? [40, -66] : [0, 2], x: wx(r.w) + (step ? 0 : e * 0), h, flip: r.w === 0, turn: -e * (Math.PI / 2 - 0.12), tall: step ? 70 : 74 };
    }
  }
  return { d: soar, at: "chest", x: 260, h: 1100 };
};
const B: Shot = {
  base: 1500, swords: [[0, 268], [1, 200], [1, 528], [0, 466], [0, 806], [1, 750], [1, 1095]], stars: [{ y0: 640, dy: 20, period: 144, phase: 20 }],
  cam: (t) => keys(t, [[0, 60], [0.9, 170], [1.35, 280], [2.05, 420], [2.5, 550], [3.2, 700], [3.65, 830], [4.3, 960]]),
  pose: bPose,
  under(g, y, t) {
    for (const r of RUNS) {
      const e = r.w ? 1 : -1, x = wx(r.w);
      // His steps, still warm on the brick.
      for (let i = 0; i < 7; i++) {
        const when = r.a + (r.b - r.a) * (1 - (1 - i / 7) ** (1 / 1.6)), age = t - when;
        if (age < 0 || age > 0.7) continue;
        const h = climbAt(r, when), a = 1 - age / 0.7;
        g.save(); g.fillStyle = `rgba(255,214,120,${0.85 * a})`; g.beginPath(); g.roundRect(x - (r.w ? 0 : 3), y(h) - 7, 3, 15, 1.5); g.fill(); g.restore();
        glow(g, x, y(h), 17, "#FFC54A", 0.55 * a);
        chips(g, x, y(h), age, -e, 5);
      }
      // Off the top of the run, at the moment it stops rising.
      const age = t - r.b;
      if (age >= 0 && age < 0.42) { const q = age / 0.42, py = y(r.hi); glow(g, x, py, 90, "#FFE08A", 0.85 * (1 - q)); chips(g, x, py, age, -e, 16, "#FFE6A8"); g.save(); g.globalCompositeOperation = "lighter"; for (const m of [1, 0.62]) { g.beginPath(); g.ellipse(x, py, (8 + 26 * Math.sqrt(q)) * m, (14 + 56 * Math.sqrt(q)) * m, 0, r.w ? Math.PI / 2 : -Math.PI / 2, r.w ? Math.PI * 1.5 : Math.PI / 2); g.strokeStyle = `rgba(255,240,196,${0.9 * (1 - q)})`; g.lineWidth = 3 * (1 - q) + 0.5; g.stroke(); } g.restore(); }
    }
    ribbon(g, way(t, 0.55, (u) => { const r = RUNS.find((q) => u >= q.a && u < q.b); return r ? [wx(r.w) + (r.w ? -26 : 26), climbAt(r, u)] : part(bPose(u), "hip"); }, y, 0), "#FFC54A", 7, 0.5);
  },
};

/* C: swing the pillar. */
/** Pillars end on, each on its beam: centre (design px), height, and his turn round it. Angles run clockwise on the screen from +x. */
const R0 = 17, REACH = 46;
const PILLARS = [{ x: 205, h: 120, a: 0.62, b: 1.5, from: 2.6, to: 2.6 + 6.9, dir: 1 }, { x: 186, h: 520, a: 2.12, b: 2.95, from: 0.75, to: 0.75 - 7.2, dir: -1 }] as const;
const spin = (q: (typeof PILLARS)[number], t: number) => { const k = clamp((t - q.a) / (q.b - q.a)); return mix(q.from, q.to, 0.55 * k + 0.45 * k * k); };
const body = (q: (typeof PILLARS)[number], t: number, r = R0 + REACH): Pt => { const f = spin(q, t); return [q.x + Math.cos(f) * r, q.h - (Math.sin(f) * r) / MC_Z]; };
const HAND = Math.atan2(soar.at.hip![1]! - soar.at.handL![1]!, soar.at.hip![0]! - soar.at.handL![0]!);
const LAST: Pt = [MC_R - 30, 905];
const cPose = (t: number): Pose => {
  const [p, q] = PILLARS;
  if (t < 0.12) return { d: wall, at: [160, -63], x: MC_L - 1.5, h: 14, flip: true };
  const whirl = (o: (typeof PILLARS)[number]): Pose => { const f = spin(o, t); return { d: soar, at: "handL", x: o.x + Math.cos(f) * R0, h: o.h - (Math.sin(f) * R0) / MC_Z, flip: o.dir < 0, turn: f - (o.dir < 0 ? Math.PI - HAND : HAND) }; };
  const fly = (a: Pt, b: Pt, t0: number, t1: number, rise: number): Pose => { const k = clamp((t - t0) / (t1 - t0)), m = arc(t, t0, t1, a, b, rise), n = arc(t + 0.02, t0, t1 + 1e-6, a, b, rise), left = b[0] < a[0], dir = Math.atan2(-(n[1] - m[1]) * MC_Z, n[0] - m[0]), lean = left ? Math.PI - Math.abs(dir) : dir; return { d: soar, at: "hip", x: m[0], h: m[1], flip: left, turn: k > 0.97 ? 0 : clamp(left ? Math.PI * 0.27 - (Math.PI - Math.abs(dir)) * 1 + (Math.PI * 0.5 - (Math.PI - Math.abs(dir))) * 0 : dir + Math.PI * 0.27, -0.9, 0.9) * (left ? -1 : 1) * (left ? -1 : 1) + lean * 0 }; };
  if (t < p.a) return fly([MC_L + 34, 30], body(p, p.a), 0.12, p.a, 34);
  if (t < p.b) return whirl(p);
  if (t < q.a) return fly(body(p, p.b), body(q, q.a), p.b, q.a, 46);
  if (t < q.b) return whirl(q);
  if (t < 3.62) return fly(body(q, q.b), LAST, q.b, 3.62, 60);
  return { d: wall, at: [160, -63], x: MC_R + 1.5, h: LAST[1] - 20 - 10 * ease(t, 3.65, 4.4), crouch: mix(0.92, 1.05, ease(t, 3.62, 3.8)) };
};
/** The pillar's own round end, banded like the tower's hanging stones, on the dark beam that carries it. */
function pillar(g: C2, x: number, y: number, warm: number, turn: number) {
  const f = g.createLinearGradient(0, y - 11, 0, y + 11); f.addColorStop(0, "#56638F"); f.addColorStop(0.18, "#39456D"); f.addColorStop(1, "#1B2138");
  g.save(); g.fillStyle = f; g.strokeStyle = INK; g.lineWidth = 1.6; g.fillRect(MC_L, y - 9, MC_R - MC_L, 18); g.beginPath(); g.moveTo(MC_L, y - 9); g.lineTo(MC_R, y - 9); g.moveTo(MC_L, y + 9); g.lineTo(MC_R, y + 9); g.stroke();
  g.fillStyle = "rgba(226,234,255,.5)"; g.fillRect(MC_L, y - 8, MC_R - MC_L, 1.2); g.fillStyle = "rgba(13,19,48,.45)"; for (let i = 0; i < 5; i++) g.fillRect(MC_L + 24 + i * 56, y - 8, 1.6, 16);
  for (const bx of [MC_L, MC_R - 12]) { g.beginPath(); g.roundRect(bx, y - 13, 12, 26, 3); g.fillStyle = "#C98A22"; g.fill(); g.stroke(); g.fillStyle = "#FFD766"; g.fillRect(bx + 2, y - 11, 8, 4); }
  if (warm > 0) glow(g, x, y, 60, "#FFC54A", 0.8 * warm);
  const disc = (r: number, c: string | CanvasGradient, line = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } };
  g.fillStyle = "rgba(8,11,30,.5)"; g.beginPath(); g.ellipse(x + 3, y + 6, R0 + 3, R0 + 3, 0, 0, 7); g.fill();
  disc(R0, "#C98A22", 1.8); g.beginPath(); g.arc(x, y, R0 - 2, Math.PI * 1.05, Math.PI * 1.85); g.strokeStyle = "#FFE08A"; g.lineWidth = 2.6; g.stroke();
  const s = g.createRadialGradient(x - 4, y - 5, 1, x, y, 13); s.addColorStop(0, "#66749F"); s.addColorStop(1, "#333C5A"); disc(12, s, 1.4);
  g.strokeStyle = "rgba(13,19,48,.6)"; g.lineWidth = 1.2; for (const r of [8, 4.4]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  for (let i = 0; i < 6; i++) { const a = turn * 0 + (i * Math.PI) / 3; g.beginPath(); g.arc(x + Math.cos(a) * 14.4, y + Math.sin(a) * 14.4, 1.2, 0, 7); g.fillStyle = "#7A4C0E"; g.fill(); }
  g.restore();
}
const C: Shot = {
  base: 3300, swords: [[1, 60], [0, 235], [1, 300], [0, 640], [1, 700], [0, 800]], patches: [[1, 1, 840, 1010]], stars: [{ y0: 390, dy: 14, period: 144, phase: 60 }],
  cam: (t) => keys(t, [[0, 60], [0.6, 110], [1.45, 170], [2.15, 480], [2.9, 560], [3.6, 850], [4.2, 890]]),
  pose: cPose,
  under(g, y, t) {
    for (const q of PILLARS) pillar(g, q.x, y(q.h), t > q.a && t < q.b ? 0.45 + 0.55 * clamp((t - q.a) / (q.b - q.a)) : t >= q.b ? 0.9 * clamp(1 - (t - q.b) / 0.4) : 0, 0);
    const since = [0.12, ...PILLARS.flatMap((q) => [q.a, q.b])].filter((v) => v <= t).at(-1) ?? t, turning = PILLARS.find((q) => t >= q.a && t < q.b);
    if (turning) { ribbon(g, way(t, 0.42, (u) => body(turning, u, R0 + 66), y, since), "#FFC54A", 9, 0.75); ribbon(g, way(t, 0.3, (u) => body(turning, u, R0 + 30), y, since), "#FFF1C4", 3, 0.5); }
    else if (t < 3.62) { const src = PILLARS.find((q) => q.b === since); ribbon(g, way(t, 0.5, (u) => (src && u < src.b ? body(src, u) : part(cPose(u), "hip")), y, src ? src.b - 0.16 : 0.12), "#FFC54A", 9, 0.7); }
    for (const q of PILLARS) { const age = t - q.b; if (age >= 0 && age < 0.4) { const b = body(q, q.b, R0 + 6); glow(g, b[0], y(b[1]), 70, "#FFE08A", 0.8 * (1 - age / 0.4)); chips(g, b[0], y(b[1]), age, q.dir, 14, "#FFE6A8"); } }
    chips(g, MC_R, y(LAST[1] - 40), t - 3.62, -1, 10, "#BEE896");
  },
};
void lin; void P; void mcX; void drawActionCaptain;
const tap = (t: number, at: number[], len = 0.14) => at.some((a) => t >= a - 0.05 && t < a + len);

export default [
  {
    id: "a", secs: 4.6, stills: [0.3, 0.55, 1.14, 1.78, 3.74, 4.3], settle: 40, tick: (t) => 300 + t * 60, edit: edit(A), hooks: hooks(A),
    art(g, t) {
      const flick = (at: number, dx: number) => { const k = clamp((t - at + 0.16) / 0.18), x = 195 + dx * k, y = 760 - 88 * k; return t > at - 0.22 && t < at + 0.14 ? (g.thumb(x, y, { down: t < at + 0.05, from: k > 0.1 ? [[195, 760], [195 + dx * k * 0.5, 760 - 44 * k]] : [] }), true) : false; };
      if (flick(0.42, 62) || flick(2.1, -62) || flick(3.42, 62) || flick(3.62, -62)) return;
      for (const a of [1.62, 2.95]) if (t > a - 0.2 && t < a + 0.16) { const k = clamp((t - a + 0.14) / 0.16); return g.thumb(195, 690 + 80 * k, { down: t < a + 0.06, from: k > 0.1 ? [[195, 690], [195, 690 + 40 * k]] : [] }); }
      g.thumb(195, 730, { down: tap(t, [0.8, 1.36, 2.45, 3.95]) });
    },
  },
  {
    id: "b", secs: 4.5, stills: [0.12, 0.56, 0.93, 1.16, 2.9, 3.32], settle: 40, tick: (t) => 300 + t * 60, edit: edit(B), hooks: hooks(B),
    art(g, t) { g.thumb(195, 740, { down: RUNS.some((r) => t > r.a - 0.04 && t < r.b) }); },
  },
  {
    id: "c", secs: 4.3, stills: [0.4, 0.66, 1.2, 1.78, 2.75, 3.3], settle: 40, tick: (t) => 300 + t * 60, edit: edit(C), hooks: hooks(C),
    art(g, t) { g.thumb(195, 745, { down: tap(t, [0.12]) || PILLARS.some((q) => t > q.a - 0.06 && t < q.b) }); },
  },
] satisfies Scene[];
