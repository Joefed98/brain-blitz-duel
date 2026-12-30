/** Slipstream's three ideas on its own velodrome, with its own riders: the held race set out by hand, metres round and up the boards. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, type G } from "../_rig/kit";
import { SS_RUN_TICKS } from "../../../../../../src/lib/arcade/slipstream";
import { ss3dFrame } from "../../../../../../src/lib/three/games/slipstream3dLayout";
import { dayOn } from "../../../../../../src/lib/three/games/slipstreamDayLayout";
import { __priv as CAP } from "../../../../../../src/lib/three/games/sportsCaptainPose";

type V = [number, number, number];
type F = (t: number) => number;
/** A rider: metres ahead of the line the shot follows, metres up the banking. */
interface Rider { ds: F; e: F; up?: F; }
interface Shot { s: F; you: Rider; others: Record<number, Rider>; energy: F; sprint?: (t: number) => boolean; draft?: (t: number) => number; cam?: (t: number, base: any, s: number, e: number) => any; fromHigh?: boolean; lean?: F }
const BASE = 480, LAP = 250, far: Rider = { ds: () => 200, e: () => 1.5 };
const lat = (e: number) => Math.round(((e - 1.5) / 1.8) * 256);
const groups: Record<string, THREE.Object3D> = {};
let who = -1;
const edit = (o: Shot) => (s: any, t: number) => {
  const at = o.s(t) + LAP, k = s.tick, n = SS_RUN_TICKS + 1;
  s.rivals = { ...s.rivals, pos: s.rivals.pos.slice(), lat: s.rivals.lat.slice(), v: s.rivals.v.slice() };
  for (let i = 0; i < 5; i++) { const r = o.others[i] ?? far; s.rivals.pos[i * n + k] = Math.round((at + r.ds(t)) * 256); s.rivals.lat[i * n + k] = lat(r.e(t)); s.rivals.v[i * n + k] = (r.up?.(t) ?? 0) > 0.5 ? 80 : 50; }
  Object.assign(s, { pos: Math.round((at + o.you.ds(t)) * 256), lat: lat(o.you.e(t)), height: 0, up: 0, sprint: o.sprint?.(t) ? 1 : 0, energy: Math.round(1000 * o.energy(t)), draft: o.draft?.(t) ?? -1, boost: 0, v: 62, ended: 0, pops: [] });
};
const slope = (f: F, t: number) => (f(t + 0.04) - f(t - 0.04)) / 0.08;
const hooks = (o: Shot, more: Scene["hooks"] = {}): Scene["hooks"] => ({
  "slipstreamDayView.stand": (orig, a, t) => {
    const [g, s, e, rock] = a, line = o.s(t) + LAP; who = -1; let r: Rider = o.you;
    if (Math.abs(s - line - o.you.ds(t)) > 0.02 || Math.abs(e - o.you.e(t)) > 0.03) for (let i = 0; i < 5; i++) { const q = o.others[i]; if (q && Math.abs(s - line - q.ds(t)) < 0.02 && Math.abs(e - q.e(t)) < 0.03) { who = i; r = q; } }
    groups[who] = g;
    // A bike changing its line leans the way it goes and points there.
    const v = slope(r.e, t); orig(g, s, e, rock + clamp(v * 0.055, -0.42, 0.42) + (who < 0 ? (o.lean?.(t) ?? 0) : 0));
    const yaw = new THREE.Matrix4().makeRotationY(-clamp(v / 14, -0.35, 0.35)); g.matrix.multiply(yaw); g.matrixWorldNeedsUpdate = true;
  },
  "slipstreamDayLayout.dayPose": (orig, a, t) => { const base = orig(...a); return o.cam ? o.cam(t, base, a[0], a[1]) : base; },
  "slipstreamHud.slipstreamOpenAttack": () => null,
  ...more,
});
/** Every rider solid: the camera moves here, so nobody needs to thin out in front of it. */
const solid = () => { for (const [i, g] of Object.entries(groups)) if (+i >= 0) g.traverse((q: any) => { const m = q.material; if (m?.vertexColors) { m.opacity = 1; if (m.transparent) { m.transparent = false; m.needsUpdate = true; } } }); };
/** The same camera, looking round the bend at a point of the boards. */
const round = (s: number, e: number, eye: V, ahead: number, up: number, h: number, fov: number, base: any) => ({ ...seen(s, e, eye, [1, 0, 0], fov, base), target: dayOn(s + ahead, Math.max(0.05, e + up), h) });
/** A camera hung on the track by a point of it: metres along, up the boards and off them. */
const seen = (s: number, e: number, eye: V, look: V, fov: number, base: any) => { const f = ss3dFrame(s, e), p = dayOn(s, e, 0), at = (v: V) => p.map((q, i) => q + f.fwd[i]! * v[0] + f.across[i]! * v[1] + f.normal[i]! * v[2]) as V; return { ...base, eye: at(eye), target: at(look), fovY: fov }; };
const blend = (a: any, b: any, k: number) => { const m = (x: V, y: V) => x.map((v, i) => mix(v, y[i]!, k)) as V; return { ...a, eye: m(a.eye, b.eye), target: m(a.target, b.target), up: m(a.up, b.up), fovY: mix(a.fovY, b.fovY, k) }; };
/** Air torn past a rider: the game's own wind, as thin light streaks. */
function wind(k: Three, a: number, s: number, e: number, t: number, colour = "#eafcff") {
  if (a < 0.02) return;
  const p: number[] = [];
  for (let i = 0; i < 34; i++) { const r = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1, b = Math.abs(Math.sin((i + 1) * 78.233) * 12345.678) % 1, f = (t * (2.2 + b) + r) % 1, x = s + 4 - f * 9, u = e + (i % 2 ? 1 : -1) * (0.45 + r * 1.3), h = 0.25 + b * 1.6, l = 0.6 + 1.5 * a * r; p.push(...dayOn(x, Math.max(0.05, u), h), ...dayOn(x + l, Math.max(0.05, u), h)); }
  const g = new k.T.BufferGeometry(); g.setAttribute("position", new k.T.Float32BufferAttribute(p, 3));
  const m = new k.T.LineSegments(g, new k.T.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.8 * a, blending: k.T.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 7; k.group.add(m);
}
const TEAM = 4;
const tint = (on: boolean) => groups[TEAM]?.traverse((q: any) => { if (q.isSkinnedMesh && q.material?.map) q.material.color.set(on ? "#ffbe2e" : "#ffffff"); });

/* ---- A: the hand-sling. The partner (in your gold) races; you wait up the banking and drop to the hand. ---- */
const GRAB = 1.75, THROW = 2.25, meetE = 2.4, meetP = 1.42;
const A: Shot = {
  s: (t) => 196 + 12.6 * t,
  you: { ds: (t) => keys(t, [[0, 1.6], [GRAB, 0.05], [THROW, 0.4], [3.1, 5.6], [4.6, 13.6]]), e: (t) => keys(t, [[0, 6], [0.35, 5.95], [1.5, meetE], [THROW, meetE], [3.0, 2.8], [4.6, 2.6]]) },
  others: {
    [TEAM]: { ds: (t) => keys(t, [[0, -2.6], [1.2, -0.4], [GRAB, 0.0], [THROW, 0.35], [2.75, 0.0], [3.6, -2.5], [4.6, -7]]), e: (t) => keys(t, [[0, 1.5], [1.2, meetP], [THROW, meetP], [2.8, 1.8], [3.8, 4.6], [4.6, 5.9]]), up: (t) => (t < THROW ? 1 : 0) },
    0: { ds: (t) => 2.4 + 0.5 * t, e: () => 1.55, up: () => 0 }, 1: { ds: (t) => 4.9 + 0.5 * t, e: () => 1.5 }, 2: { ds: (t) => 7.3 + 0.55 * t, e: () => 1.55 }, 3: { ds: (t) => 9.8 + 0.6 * t, e: () => 1.5 },
  },
  energy: (t) => lin(t, [[0, 0.62], [1.5, 0.98], [2.4, 0.98], [4.6, 0.5]]),
  sprint: (t) => t > THROW,
  cam: (t, base, s, e) => {
    const line = s - A.you.ds(t), k = 1 - ease(t, 2.5, 3.4), z = 1 - ease(t, 0.5, 1.35);
    void e; return blend(base, seen(line, 2.0, [-3.3 - 2.6 * z, 0.25 + 1.2 * z, 2.35 + 1.7 * z], [3.6, 0.05 + 1.35 * z, 0.15], 57 + 6 * z, base), k);
  },
};
/** The shared grip, metres off the partner's and your own bikes. */
const grip = (t: number) => { const swing = ease(t, GRAB, THROW); return { ds: mix(0.22, 0.62, swing), h: mix(0.98, 1.02, swing) }; };
const reachK = (t: number) => ease(t, 1.0, GRAB - 0.08) * (1 - ease(t, THROW + 0.04, THROW + 0.4));
const aHooks = hooks(A, {
  "sportsCaptainPose.ridePoseCaptain": (orig, a, t) => {
    const p = orig(...a), k = reachK(t); if (k <= 0) return p;
    const q = grip(t), x = (A.you.e(t) - A.others[TEAM]!.e(t)) / 2, z = A.others[TEAM]!.ds(t) + q.ds - A.you.ds(t);
    const to = CAP.fist([mix(0.45, x, clamp(k * 1.05)), q.h, z], [0, 0.3, 1], [1, -0.15, 0.1], [0, 1, 0], [0.4, -0.7, -0.6]);
    const m = (u: number[], v: number[]) => u.map((w, i) => mix(w, v[i]!, k));
    return { ...p, handL: { ...to, at: m(p.handL.at, to.at), pole: m(p.handL.pole, to.pole), dir: m(p.handL.dir, to.dir), up: m(p.handL.up, to.up) }, chest: [p.chest[0] + 10 * k, p.chest[1] - 12 * k, p.chest[2]], head: [p.head[0] + 26 * k * (1 - ease(t, GRAB, THROW)), p.head[1], p.head[2]] };
  },
  "slipstreamRiders.ridePose": (orig, a, t) => {
    const p = orig(...a), k = reachK(t); if (who !== TEAM || k <= 0) return p;
    const q = grip(t), x = -(A.you.e(t) - A.others[TEAM]!.e(t)) / 2, m = (u: V, v: V) => u.map((w, i) => mix(w, v[i]!, k)) as V;
    return { ...p, handR: m(p.handR, [mix(-0.45, x, clamp(k * 1.05)) + 0.02, q.h - 0.02, q.ds]), elbowR: m(p.elbowR, [-0.5, -0.5, -0.7]), palmR: [m(p.palmR[0], [-1, 0.05, 0.2]), m(p.palmR[1], [0, -0.2, 1])], chest: [p.chest[0] - 14 * k * (1 - ease(t, GRAB, THROW)) + 10 * ease(t, GRAB, THROW) * k, p.chest[1] - 12 * k, p.chest[2]], head: [-24 * k * (1 - ease(t, GRAB, THROW)), p.head[1], p.head[2]] };
  },
});

/* ---- B: pull them up the track. ---- */
const B: Shot = {
  s: (t) => 186 + 12.4 * t,
  you: { ds: (t) => keys(t, [[0, -2.4], [0.8, -0.95], [1.9, -0.75], [2.35, -0.6], [3.2, 2.2], [4.4, 7.2]]), e: (t) => keys(t, [[0, 1.6], [0.5, 1.5], [1.95, 4.95], [2.3, 5.1], [3.2, 1.6], [4.4, 1.55]]) },
  others: {
    1: { ds: (t) => keys(t, [[0, 0.1], [2.3, 0.2], [3.2, -0.6], [4.4, -3.2]]), e: (t) => keys(t, [[0, 2.0], [0.7, 2.7], [2.0, 6.15], [3.0, 6.3], [4.4, 4.8]]) },
    0: { ds: (t) => 7.4 + 0.75 * t, e: () => 1.5 }, 3: { ds: (t) => 9.9 + 0.8 * t, e: () => 1.55 }, 2: { ds: (t) => 12.6 + 0.8 * t, e: () => 1.5 },
  },
  energy: (t) => lin(t, [[0, 0.7], [2.2, 0.5], [2.4, 0.5], [3.2, 0.8], [4.4, 0.86]]),
  draft: (t) => (t < 0.7 ? 1 : t > 4 ? 0 : -1),
  cam: (t, base, s) => {
    const line = s - B.you.ds(t), up = keys(t, [[0, 2.4], [0.7, 2.5], [2.05, 5.0], [2.6, 4.4], [3.3, 3.4], [4.4, 2.8]]), go = ease(t, 2.4, 3.2), k = ease(t, 0.2, 0.9) * (1 - ease(t, 3.4, 4.3));
    return blend(base, round(line, up, [-4.3 - 0.9 * go, 0.1 + 0.5 * go, 2.5 + 0.5 * go], 5.5 + go, 0.95 - 1.1 * go, 0.3, 60, base), k);
  },
};

/* ---- C: half a wheel. ---- */
const TOUCH = 1.55, NEAR = 1.8;
const C: Shot = {
  s: (t) => 126 + 12 * t,
  you: { ds: (t) => keys(t, [[0, -3.9], [0.9, -2.5], [TOUCH, -1.64], [1.9, -2.35], [2.55, -NEAR], [3.3, -NEAR + 0.03], [3.65, -1.4], [4.6, 5.4]]), e: (t) => keys(t, [[0, 1.55], [3.3, 1.55], [3.8, 2.85], [4.6, 2.9]]) },
  others: { 1: { ds: () => 0, e: () => 1.5 }, 0: { ds: () => 2.5, e: () => 1.55 }, 2: { ds: () => 5.1, e: () => 1.5 }, 3: { ds: () => 7.7, e: () => 1.55 } },
  energy: (t) => lin(t, [[0, 0.22], [0.9, 0.27], [TOUCH, 0.42], [1.65, 0.3], [2.4, 0.34], [3.3, 0.96], [4.6, 0.6]]),
  sprint: (t) => t > 3.35,
  draft: (t) => (t > 0.3 && t < TOUCH ? 1 : t > 2 && t < 3.45 ? 1 : -1),
  lean: (t) => { const a = t - TOUCH; return a > 0 && a < 0.75 ? 0.42 * Math.sin(a * 17) * Math.exp(-a * 2.8) : 0; },
  cam: (t, base, s) => { const line = s - C.you.ds(t), k = 1 - ease(t, 3.4, 4.2), z = ease(t, 2.0, 2.8), w = 1 - ease(t, 0.3, 1.2); return blend(base, seen(line - 1.1 - 0.7 * w, 1.55, [-2.5 - 0.9 * w + 0.9 * z, 2.5 + 0.7 * w - 0.35 * z, 1.35 + 0.3 * w - 0.45 * z], [0.6 - 0.35 * z, -0.25, 0.55 - 0.1 * z], 58, base), k); },
};
/** The tow: threads of the game's light air, thicker and brighter as the gap shuts. */
function tow(k: Three, a: number, s: number, e: number, gap: number, t: number) {
  if (a < 0.02) return;
  const pos: number[] = [], col: number[] = [], idx: number[] = [], N = 26, S = 26, len = gap + 1.9;
  for (let i = 0; i < N; i++) { const r = Math.abs(Math.sin((i + 1) * 91.7) * 437.5) % 1, side = i % 2 ? 1 : -1; for (let j = 0; j <= S; j++) { const u = j / S, x = s - 0.45 - u * len, w = side * (0.16 + 0.3 * r) * (0.5 + Math.sin(u * 3.1) * 0.9), h = 0.3 + r * 1.05 + 0.05 * Math.sin(u * 9 - t * 16 + i), p = dayOn(x, Math.max(0.05, e + w), h), q = dayOn(x, Math.max(0.05, e + w), h + (0.007 + 0.009 * a) * (1 - u)), l = Math.sin(u * Math.PI) * a * (0.12 + 0.5 * Math.max(0, Math.sin(u * 7 + t * 14 + i * 2))); pos.push(...p, ...q); col.push(0.45 * l, 0.92 * l, l, 0.45 * l, 0.92 * l, l); if (j < S) { const b = (i * (S + 1) + j) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } }
  const g = new k.T.BufferGeometry(); g.setAttribute("position", new k.T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new k.T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new k.T.Mesh(g, new k.T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: k.T.AdditiveBlending, depthWrite: false, side: k.T.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 6; k.group.add(m);
}

const yourAt = (o: Shot, t: number) => [o.s(t) + LAP + o.you.ds(t), o.you.e(t)] as const;
const base = { settle: 12, tick: (t: number) => BASE + Math.round(t * 60) };
const TH = [300, 690] as const;
const swipe = (g: G, t: number, from: number, to: number, dx: number, dy: number) => { const k = ease(t, from, to); g.thumb(TH[0] + dx * k, TH[1] + dy * k, { down: true, from: k > 0.05 ? [[TH[0], TH[1]], [TH[0] + dx * k * 0.5, TH[1] + dy * k * 0.5]] : [] }); };
export default [
  {
    ...base, id: "a", secs: 4.6, stills: [0.25, 1.25, 1.85, 2.24, 2.75, 3.7], edit: edit(A), hooks: aHooks,
    three(k, t) { tint(true); solid(); wind(k, ease(t, THROW, THROW + 0.2) * (1 - ease(t, 3.5, 4.5)), ...yourAt(A, t), t); },
    art(g, t) { if (t < 0.2) g.thumb(...TH, { down: false }); else if (t < 0.75) swipe(g, t, 0.25, 0.6, 0, 74); else if (t < GRAB - 0.1) g.thumb(TH[0], TH[1] + 74, { down: false }); else if (t < THROW) g.thumb(TH[0], TH[1], { down: true }); else g.thumb(TH[0], TH[1], { down: t > THROW + 0.25 }); },
  },
  {
    ...base, id: "b", secs: 4.4, stills: [0.2, 1.1, 1.95, 2.72, 3.25, 4.3], edit: edit(B), hooks: hooks(B),
    three(k, t) { tint(false); solid(); wind(k, ease(t, 2.45, 2.8) * (1 - ease(t, 3.5, 4.2)), ...yourAt(B, t), t); },
    art(g, t) { if (t < 0.4) g.thumb(...TH, { down: false }); else if (t < 2.1) swipe(g, t, 0.45, 1.6, 26, -120); else if (t < 2.4) g.thumb(TH[0] + 26, TH[1] - 120, { down: true }); else if (t < 3.0) { const u = ease(t, 2.4, 2.75); g.thumb(TH[0] + 26 - 70 * u, TH[1] - 120 + 170 * u, { down: true, from: [[TH[0] + 26, TH[1] - 120], [TH[0] - 9, TH[1] - 35]] }); } else g.thumb(TH[0] - 44, TH[1] + 50, { down: false }); },
  },
  {
    ...base, id: "c", secs: 4.6, stills: [0.35, 1.3, 1.67, 2.95, 3.68, 4.5], edit: edit(C), hooks: hooks(C),
    three(k, t) { tint(false); solid(); const gap = -C.you.ds(t); tow(k, (C.draft!(t) === 1 ? 1 : 0) * clamp(1.25 - (gap - NEAR) / 2.2, 0.12, 1) * (t < TOUCH ? 1 : ease(t, 2, 2.4)), C.s(t) + LAP, 1.5, gap, t); wind(k, ease(t, 3.45, 3.7) * (1 - ease(t, 4.3, 4.6) * 0.5), ...yourAt(C, t), t); },
    art(g, t) {
      const a = t - TOUCH; if (a > 0 && a < 0.7) { const [x, y] = g.at3(...dayOn(C.s(t) + LAP - 0.76, 1.52, 0.3)); g.sparks(x, y, a, "#FFD98A", 26, 210, 5); g.glow(x, y, 46, "#FFE9B0", 0.8 * (1 - a / 0.3)); }
      const down = (t > 0.15 && t < TOUCH) || (t > 2.0 && t < 3.3); if (t >= 3.3 && t < 3.8) swipe(g, t, 3.32, 3.55, 74, 0); else g.thumb(...TH, { down: down || t > 3.95 });
    },
  },
] satisfies Scene[];
