/** Grappler's three ideas on its real screen: the look's own jungle, rings, vines and Captain, set out in design px (390 across; world x runs on, the river is at 685). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { SW_X } from "../../../../../../src/lib/arcade/swing21Look.renderer";
import { __priv as P } from "../../../../../../src/lib/arcade/swing21Parts.renderer";
import { __priv as L } from "../../../../../../src/lib/arcade/swing21Look.renderer";
import { dangle } from "../../../../../../src/lib/arcade/captain2d/dangle.data";
import { hang } from "../../../../../../src/lib/arcade/captain2d/hang.data";
import { soar } from "../../../../../../src/lib/arcade/captain2d/soar.data";
import { swing } from "../../../../../../src/lib/arcade/captain2d/swing.data";
import { wall } from "../../../../../../src/lib/arcade/captain2d/wall.data";
import type { Scene } from "../_rig/mech";
import { clamp, ease, keys, mix } from "../_rig/kit";

type Pt = [number, number];
type C2 = CanvasRenderingContext2D;
const TALL = 96, H = 792;
/** Where he is: `hand` is the hand that holds (on a vine), `mid` the middle of him (flying). World design px. */
interface Him { d: any; at: Pt; by: "hand" | "mid"; turn: number; ring: number; flip?: boolean }
interface Shot {
  rings: Pt[]; peg?: number[]; blocks?: { x0: number; x1: number; y0?: number; y1?: number }[];
  him: (t: number) => Him; cam: (t: number) => number;
  /** His vine or vines, in world px. */
  rope?: (g: C2, t: number, to: (p: Pt) => Pt) => void;
  back?: (g: C2, t: number, to: (p: Pt) => Pt, ry: number) => void;
  front?: (g: C2, t: number, to: (p: Pt) => Pt) => void;
  trail?: number; quiet?: (t: number) => boolean;
}
/** Smooth through keyed points, with no stop at each (Catmull–Rom over time). */
export const flow = (t: number, k: [number, number][]) => {
  if (t <= k[0]![0]) return k[0]![1];
  if (t >= k.at(-1)![0]) return k.at(-1)![1];
  let i = 0; while (t > k[i + 1]![0]) i++;
  const s = (j: number) => { const a = k[Math.max(0, j - 1)]!, b = k[Math.min(k.length - 1, j + 1)]!; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [x0, y0] = k[i]!, [x1, y1] = k[i + 1]!, h = x1 - x0, u = (t - x0) / h, u2 = u * u, u3 = u2 * u;
  return y0 * (2 * u3 - 3 * u2 + 1) + h * s(i) * (u3 - 2 * u2 + u) + y1 * (3 * u2 - 2 * u3) + h * s(i + 1) * (u3 - u2);
};
const mid = (h: Him): Pt => { if (h.by === "mid") return h.at; const c = Math.cos(h.turn), s = Math.sin(h.turn), y = 52; return [h.at[0] - s * y, h.at[1] + c * y]; };
const edit = (o: Shot) => (s: any, t: number) => {
  const h = o.him(t), m = mid(h), X = (x: number) => Math.round((x / SW_X) * 256), Y = (y: number) => Math.round((y * 844 / H) * 256);
  Object.assign(s, { x: X(m[0]), y: Y(m[1]), rope: h.ring, camX: X(o.cam(t)), sliders: [], chaseX: 0, respawn: 0, ledgeOn: -1, ended: 0, om: 0, grabTick: s.tick - 60, extraRings: [] });
  s.anchors = o.rings.map(([x, y]) => ({ ...s.anchors[0], x: X(x), y: Y(y) }));
  s.ledges = [s.ledges[0], s.ledges.at(-1)].map((l: any, i) => ({ ...l, x: X(i ? 9000 : -4000) }));
  s.race = { ...s.race, best: Math.round(s.race.startX + 0.43 * (s.race.finishX - s.race.startX)), body: 36 * 256, blocks: (o.blocks ?? []).map((b) => ({ x0: X(b.x0), x1: X(b.x1), y0: b.y0 === undefined ? 0 : Y(b.y0), y1: b.y1 === undefined ? 844 * 256 : Y(b.y1) })) };
};
const hooks = (o: Shot): Scene["hooks"] => {
  const to = (t: number) => (p: Pt): Pt => [p[0] - o.cam(t), p[1]];
  return {
    "swing21Look.swPose": (_, __, t) => { const h = o.him(t), q = to(t)(h.at), m = L.ROUND.get(h.d) ?? [0, -230]; return { d: h.d, hold: h.by === "hand" ? h.d.at.handL : [m[0], m[1]], x: q[0], y: q[1], tall: TALL, turn: h.turn, flip: h.flip }; },
    "swing21Look.events": () => undefined,
    "swing21Look.swCame": (_, __, t) => Array.from({ length: 22 }, (_, i) => to(t)(mid(o.him(Math.max(0, t - 0.42 * (1 - i / 21)))))),
    "swing21Look.speedOf": (_, __, t) => { if (o.quiet?.(t)) return [0, 0]; const a = mid(o.him(Math.max(0, t - 0.03))), b = mid(o.him(t)); return [Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8 * (o.trail ?? 1), 0]; },
    "swing21Look.swRope": (orig, a, t) => (o.rope ? o.rope(a[0], t, to(t)) : orig(...a)),
    "swing21Parts.swHung": (orig, a) => (o.peg?.includes(a[4]) ? undefined : orig(...a)),
    "swing21Parts.swRiver": (orig, a, t) => { orig(...a); },
    "swing21Parts.swNear": (orig, a, t) => { orig(...a); o.back?.(a[0], t, to(t), a[3]); },
    "swing21Parts.swCanopy": (orig, a, t) => { orig(...a); o.front?.(a[0], t, to(t)); },
  };
};
const vine = (g: C2, pts: Pt[], seed = 5, w = 4.1, size = 0.88) => P.swVine(g, pts, seed, w, size);
/** A vine that bends behind him by `lag` px. */
const bent = (g: C2, a: Pt, b: Pt, lag: number, w = 4.1, seed = 5) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, n: Pt = [-dy / d, dx / d], q = (k: number): Pt => [a[0] + dx * k + n[0] * lag * Math.sin(Math.PI * k), a[1] + dy * k + n[1] * lag * Math.sin(Math.PI * k)]; vine(g, [a, q(0.28), q(0.58), q(0.84), b], seed, w, 0.88); };
const swingAt = (ring: Pt, r: number, th: number): Pt => [ring[0] + r * Math.sin(th), ring[1] + r * Math.cos(th)];
/** A let-go vine springing up to its ring. */
const spring = (g: C2, ring: Pt, from: Pt, age: number) => { if (age < 0 || age > 0.35) return; const q = 1 - age / 0.35; bent(g, ring, [mix(ring[0], from[0], q), mix(ring[1] + 30, from[1], q)], 26 * Math.sin(age * 40) * q, 3.4); };
const shed = (g: C2, x: number, y: number, age: number, n: number, reach: number) => { if (age >= 0 && age < 0.9) L.swLeaves(g, x, y, age / 0.9, n, reach); };
const fly = (p: Pt, v: Pt, grav: number, a: number): Pt => [p[0] + v[0] * a, p[1] + v[1] * a + (grav * a * a) / 2];
/** The flight from one point to another in T seconds. */
const arcTo = (a: Pt, b: Pt, grav: number, T: number): Pt => [(b[0] - a[0]) / T, (b[1] - a[1] - (grav * T * T) / 2) / T];
/** The middle of him as he takes a vine `r` long at `th`. */
const taking = (ring: Pt, r: number, th: number): Pt => mid({ d: dangle, at: swingAt(ring, r, th), by: "hand", turn: -th * 0.7, ring: 0 });
const lean = (v: Pt) => Math.max(-0.5, Math.min(1.5, Math.atan2(v[1], Math.abs(v[0])) + 0.75));

/* A: over the top. */
const PEG: Pt = [205, 352], FAR: Pt = [1130, 290], GO = 2.62, CATCH = 4.05;
const thA = (t: number) => flow(t, [[-0.1, -0.7], [0.4, -1.5], [0.85, -0.15], [1.08, 1.35], [1.42, 3.0], [1.7, 4.6], [1.9, 6.3], [2.08, 7.95], [2.24, 9.5], [2.38, 11.0], [2.5, 12.35], [GO, 13.42]]);
const rA = (t: number) => mix(150, 52, clamp((thA(t) - 0.6) / 12.8));
const offA = swingAt(PEG, rA(GO), thA(GO)), fromA = mid({ d: hang, at: offA, by: "hand", turn: -thA(GO), ring: 0 }), flyA = (t: number): Pt => { const a = t - GO, T = CATCH - GO, g = 800; return fly(fromA, arcTo(fromA, taking(FAR, 72, -0.95), g, T), g, a); };
const thA2 = (t: number) => flow(t, [[CATCH, -0.95], [CATCH + 0.4, 0.05], [CATCH + 0.75, 0.75]]);
const himA = (t: number): Him => {
  if (t < GO) { const th = thA(t); return { d: th < -0.1 ? dangle : th < 1.6 ? swing : hang, at: swingAt(PEG, rA(t), th), by: "hand", turn: -th * (th < 1 ? 0.82 : 1) + (th < 1 ? 0 : 0.0), ring: 0 }; }
  if (t < CATCH) { const p = flyA(t), q = flyA(t + 0.02); return { d: soar, at: p, by: "mid", turn: lean([q[0] - p[0], q[1] - p[1]]), ring: -1 }; }
  const th = thA2(t); return { d: th < 0 ? dangle : swing, at: swingAt(FAR, 72, th), by: "hand", turn: -th * 0.7, ring: 3 };
};
const A: Shot = {
  rings: [PEG, [560, 440], [800, 470], FAR], peg: [0], him: himA, blocks: [{ x0: 418, x1: 446, y0: 360 }, { x0: 690, x1: 716, y0: 400 }],
  cam: (t) => (t < 2.5 ? mix(-72, 6, ease(t, 0.55, 1.1)) : mix(6, mid(himA(t))[0] - 150, ease(t, 2.6, 3.3))),
  back(g, _, to, ry) {
    const [x, y] = to(PEG); if (x < -80) return;
    P.swTree(g, x, 44, H, ry);
    // The peg the ring turns on: a sawn stub standing out of the trunk.
    g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = "#1C120C"; g.fill(); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = "#E0B274"; g.fill(); g.beginPath(); g.arc(x, y, 4, 0, 7); g.strokeStyle = "#A87646"; g.lineWidth = 1.6; g.stroke();
  },
  rope(g, t, to) {
    const h = himA(t);
    if (h.ring === 3) return bent(g, to(FAR), to(h.at), -6 * Math.cos(thA2(t)));
    const ring = to(PEG), hand = to(h.at), th = thA(t), end = th - Math.acos(clamp(19 / rA(t))), pts: Pt[] = [];
    for (let a = 0.2; a < end; a += 0.32) { const r = 17 + (a / 6.283) * 3.4; pts.push([ring[0] + r * Math.sin(a), ring[1] + r * Math.cos(a)]); }
    if (pts.length < 3) return bent(g, ring, hand, (th < 0.2 ? -8 : 8) * clamp(Math.abs(thA(t + 0.05) - th) * 3));
    vine(g, pts, 9, 4.4, 0.5);
    const from = pts.at(-1)!; bent(g, from, hand, 5, 4.1);
  },
  front(g, t, to) {
    const [x, y] = to(PEG);
    shed(g, x - 10, y - 235, t - 1.36, 14, 74); shed(g, x + 6, y - 190, t - 2.2, 9, 60);
    if (t >= GO) spring(g, [x, y], to(offA), t - GO);
  },
};

/* B: slingshot. */
const R1: Pt = [118, 262], R2: Pt = [300, 262], TAKE = 0.62, PULL = 1.15, FIRE = 2.15, B2: Pt = [1096, 250];
const pulled: Pt = [-30, 450], held: Pt = [208, 372];
const thB = (t: number) => flow(t, [[-0.1, -1.1], [0.3, -0.2], [TAKE, 0.72]]);
const offB = swingAt(R1, 118, 0.72);
const gB = 760, HITB = FIRE + 1.24;
const thB2 = (t: number) => flow(t, [[HITB, -0.9], [HITB + 0.35, 0.1], [HITB + 0.7, 0.8]]);
const fromB = mid({ d: hang, at: pulled, by: "hand", turn: 0.78, ring: 0 }), vB = arcTo(fromB, taking(B2, 78, -0.9), gB, HITB - FIRE);
const himB = (t: number): Him => {
  if (t < TAKE) { const th = thB(t); return { d: th < 0 ? dangle : swing, at: swingAt(R1, 118, th), by: "hand", turn: -th * 0.8, ring: 0 }; }
  if (t < FIRE) {
    const s = t - TAKE, a: Pt = [mix(offB[0], held[0], ease(s, 0, 0.35)), mix(offB[1], held[1], ease(s, 0, 0.35)) + 9 * Math.sin(s * 14) * Math.exp(-s * 5)], k = ease(t, PULL, 1.95), sh = t > 1.9 ? 1.1 * Math.sin(t * 90) : 0;
    return { d: k > 0.12 ? hang : dangle, at: [mix(a[0], pulled[0], k) + sh, mix(a[1], pulled[1], k)], by: "hand", turn: mix(-0.72 * 0.8 * (1 - ease(s, 0, 0.35)), 0.78, k), ring: 0 };
  }
  if (t < HITB) { const p = fly(fromB, vB, gB, t - FIRE), q = fly(fromB, vB, gB, t - FIRE + 0.02); return { d: soar, at: p, by: "mid", turn: lean([q[0] - p[0], q[1] - p[1]]), ring: -1 }; }
  const th = thB2(t); return { d: th < 0 ? dangle : swing, at: swingAt(B2, 78, th), by: "hand", turn: -th * 0.7, ring: 4 };
};
const B: Shot = {
  rings: [R1, R2, [470, 450], [800, 480], B2], him: himB, trail: 1.1, quiet: (t) => t > TAKE + 0.1 && t < FIRE, blocks: [{ x0: 606, x1: 634, y0: 372 }, { x0: 606, x1: 634, y1: 196 }, { x0: 900, x1: 926, y0: 400 }],
  cam: (t) => { const a = mix(-20, -140, ease(t, 0.7, 1.7)); return t < FIRE ? a : mix(a, mid(himB(t))[0] - 140, ease(t, FIRE + 0.06, FIRE + 0.6)); },
  rope(g, t, to) {
    const h = himB(t), hand = to(h.at);
    if (h.ring === 4) return bent(g, to(B2), hand, -6);
    if (t < TAKE) return bent(g, to(R1), hand, -7);
    const c = Math.cos(h.turn), s = Math.sin(h.turn), k = TALL / 400, dx = (h.d.at.handR[0] - h.d.at.handL[0]) * k, dy = (h.d.at.handR[1] - h.d.at.handL[1]) * k, k2 = ease(t, PULL, 1.95);
    // Two vines from two rings, one to each hand; pulled back they run thin and tight.
    const other: Pt = k2 > 0.12 ? [hand[0] + 3, hand[1] + 5] : [hand[0] + dx * c - dy * s, hand[1] + dx * s + dy * c], slack = (1 - k2) * 9;
    bent(g, to(R2), other, slack * (t < TAKE + 0.2 ? 2 : 1), mix(4.1, 3, k2), 8); bent(g, to(R1), hand, -slack, mix(4.1, 3, k2), 5);
    if (k2 > 0.5) L.actionGlow?.(g, hand[0], hand[1], 26, "#FFE7A0", 0.7 * k2);
  },
  front(g, t, to) { for (const r of [R1, R2]) spring(g, to(r), to([mix(pulled[0], r[0], 0.55), mix(pulled[1], r[1] + 40, 0.55)]), t - FIRE - 0.12); shed(g, ...(to([R1[0] - 6, 92]) as [number, number]), t - FIRE - 0.05, 12, 60); shed(g, ...(to([R2[0], 92]) as [number, number]), t - FIRE - 0.08, 12, 60); },
};

/* C: kick off the trunk. */
const RC: Pt = [150, 330], TX = 262, KICK = 0.62, LET = 2.2, C2: Pt = [1012, 556], HITC = LET + 0.86;
const thC = (t: number) => (t < KICK ? flow(t, [[-0.2, -1.05], [0.25, -0.25], [KICK, 0.66]]) : flow(t, [[KICK + 0.07, 0.66], [0.95, -0.55], [1.25, -1.5], [1.5, -1.86], [1.72, -1.55], [1.95, -0.75], [LET, 0.2]]));
const rC = (t: number) => (t < 1.5 ? 150 : mix(150, 238, ease(t, 1.5, 2.0)));
const offC = swingAt(RC, 238, 0.2), fromC = mid({ d: swing, at: offC, by: "hand", turn: -0.2 * 0.82, ring: 0 }), v0 = arcTo(fromC, taking(C2, 62, -0.95), -60, HITC - LET);
const thC2 = (t: number) => flow(t, [[HITC, -0.95], [HITC + 0.32, 0.1], [HITC + 0.62, 0.8]]);
const himC = (t: number): Him => {
  if (t < LET) { const th = thC(t), foot = ease(t, 0.36, 0.58) * (1 - ease(t, KICK + 0.12, KICK + 0.3)); return { d: foot > 0.4 ? wall : t > KICK && t < 1.5 ? hang : t >= 1.5 && th > -0.5 ? swing : dangle, at: swingAt(RC, rC(t), th), by: "hand", turn: foot > 0.4 ? 0 : -th * 0.82, ring: 0 }; }
  if (t < HITC) { const p = fly(fromC, v0, -60, t - LET); return { d: soar, at: p, by: "mid", turn: mix(0.5, 0.86, ease(t, LET, LET + 0.12)), ring: -1 }; }
  const th = thC2(t); return { d: th < 0 ? dangle : swing, at: swingAt(C2, 62, th), by: "hand", turn: -th * 0.7, ring: 3 };
};
const C: Shot = {
  rings: [RC, [470, 330], [720, 300], C2], him: himC, trail: 1.1, blocks: [{ x0: TX, x1: TX + 34, y1: 540 }],
  cam: (t) => { const a = mix(-20, -128, ease(t, 0.7, 1.3)); return mix(a, mid(himC(t))[0] - 140, ease(t, 1.86, 2.42)); },
  rope(g, t, to) { const h = himC(t); bent(g, to(h.ring === 3 ? C2 : RC), to(h.at), 12 * clamp(((h.ring === 3 ? thC2 : thC)(t - 0.03) - (h.ring === 3 ? thC2 : thC)(t)) * 6, -1, 1)); },
  front(g, t, to) {
    const [x, y] = to([TX, 492]), a = t - KICK;
    // Bark and dust off the trunk where his feet struck it.
    if (a >= 0 && a < 0.6) { const q = a / 0.6; for (let i = 0; i < 12; i++) { const s = i / 11 - 0.5, r = 14 + 74 * Math.sqrt(q) * (0.5 + ((i * 37) % 10) / 14); g.beginPath(); g.arc(x - r * Math.cos(s * 1.9), y + r * Math.sin(s * 1.9) + 40 * q * q, 3.5 + 7 * q, 0, 7); g.fillStyle = `rgba(233,214,170,${0.5 * (1 - q) * clamp(a * 9)})`; g.fill(); g.save(); g.translate(x - r * 1.15 * Math.cos(s * 2.4), y + r * 1.15 * Math.sin(s * 2.4) + 90 * q * q); g.rotate(i + q * 7); g.fillStyle = `rgba(107,69,38,${1 - q})`; g.fillRect(-4, -1.5, 8, 3); g.restore(); } }
    shed(g, x + 14, 96, t - KICK - 0.03, 14, 70);
    // The river answers as he goes by low.
    for (let i = 0; i < 9; i++) { const u = LET + 0.16 + i * 0.075, age = t - u; if (age > 0 && age < 0.6 && u < HITC - 0.1) { const p = to(mid(himC(u))); P.swSplash(g, p[0] - 20, 751, age, 20 + i * 1.5); } }
    if (t >= LET) spring(g, to(RC), to(offC), t - LET);
  },
};
const press = (g: any, x: number, y: number, down: boolean, from?: Pt[]) => g.thumb(x, y, { down, from });

export default [
  { id: "a", secs: 4.8, stills: [0.36, 0.98, 1.44, 2.2, 2.86, 3.36], tick: (t) => 300 + t * 60, settle: 14, edit: edit(A), hooks: hooks(A), art(g, t) { press(g, 312, 716, t < GO || t >= CATCH); } },
  { id: "b", secs: 4.1, stills: [0.3, 0.98, 1.6, 2.1, 2.5, 2.98], tick: (t) => 300 + t * 60, settle: 14, edit: edit(B), hooks: hooks(B), art(g, t) {
    const k = ease(t, PULL, 1.95), at = (x: number): Pt => [x - 74 * k, 690 + 46 * k], tail = (x: number): Pt[] | undefined => (k > 0.05 && t < FIRE ? [[x, 690], [x - 37 * k, 690 + 23 * k]] : undefined);
    const two = t > TAKE && t < FIRE, a: Pt = t < FIRE ? at(130) : [130, 690], b: Pt = t < FIRE ? at(296) : [296, 690];
    press(g, a[0], a[1], t < FIRE, tail(130)); press(g, b[0], b[1], two || t >= HITB, two ? tail(296) : undefined);
  } },
  { id: "c", secs: 3.8, stills: [0.2, 0.66, 1.42, 1.98, 2.34, 2.82], tick: (t) => 300 + t * 60, settle: 14, edit: edit(C), hooks: hooks(C), art(g, t) { press(g, 316, 716, t < LET || t >= HITC); if (t < 1.2) press(g, 84, 716, t > KICK - 0.05 && t < KICK + 0.16); } },
] satisfies Scene[];
