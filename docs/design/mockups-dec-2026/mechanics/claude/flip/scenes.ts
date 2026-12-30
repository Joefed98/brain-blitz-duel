/**
 * Roofbound's three ideas in its own cave. The picture stands still (the 30 Dec “feel” branch, flipRev 18), so the Captain is seen going
 * up a wall and off it. Units: the shaft is 5.6 square about 0,0; he runs at z 0 and the course comes at him, 0.131 a tick.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { CAPTAIN_POSES as P } from "../../../../../../src/lib/three/captain3d.data";
import { mixPose, type CaptainPose } from "../../../../../../src/lib/three/captainPose";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, rand, type G } from "../_rig/kit";

const HALF = 2.8, UNIT = (15.75 * 0.5) / 60, T0 = 1000, TALL = 1.84;
interface Me { x: number; y: number; q: number; air: number }
interface Shot {
  tick: (t: number) => number;
  me: (t: number) => Me;
  pose: (t: number, tick: number) => CaptainPose;
  course: { haz?: any[]; patches?: any[]; ways?: any[] };
  won?: (t: number) => number;
  /** The eye: where it is over the shaft's middle, how near, and where the way ahead sits on the screen. */
  eye?: (t: number, me: Me) => { x?: number; y?: number; near?: number; cy?: number };
  glow: (t: number) => number;
  /** Turns him about his own middle: forward, to his side, and round. */
  lean?: (t: number) => [number, number, number];
  secs: number;
}
const RUN = [P.roof0, P.roof1, P.roof2, P.roof3, P.roof4, P.roof5, P.roof6, P.roof7] as unknown as CaptainPose[];
const run = (tick: number) => { const b = tick / 3, i = Math.floor(b); return mixPose(RUN[i % 8]!, RUN[(i + 1) % 8]!, b - i); };
/** Poses in turn: [from this second, pose], each eased into over `d`. */
const poses = (list: [number, CaptainPose | "run", number?][]) => (t: number, tick: number): CaptainPose => {
  let p: CaptainPose = run(tick);
  for (const [at, q, d = 0.12] of list) if (t > at) p = mixPose(p, q === "run" ? run(tick) : q, ease(t, at, at + d));
  return p;
};
const tickOf = (o: Shot, t: number) => T0 + o.tick(t);
/** Which second a tick falls on (the clock always runs forward). */
const secOf = (o: Shot, tick: number) => { let a = -3, b = o.secs + 1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (tickOf(o, m) < tick) a = m; else b = m; } return (a + b) / 2; };
const z = (o: Shot, t: number, tick: number) => (tickOf(o, t) - T0 - tick) * UNIT;
const span = (w: number, a: number, b: number, more: any = {}) => ({ w, a: T0 + a, b: T0 + b, k: 0, ...more });

const hooks = (o: Shot): Scene["hooks"] => ({
  "flipCave.caveMoment": (_f, _a, t) => ({ me: o.me(t), roll: 0, pose: "TUCK", spin: 0 }),
  "flipCave.caveEye": (f, a, t) => {
    const v = f(...a), me = o.me(t), e = o.eye?.(t, me) ?? {};
    v.now = tickOf(o, t);
    v.f *= 0.86 * (e.near ?? 1);
    v.ex = e.x ?? 0.38 * me.x;
    v.ey = e.y ?? 0.3 - 0.22 * me.y;
    v.cy = v.H * (e.cy ?? 0.41);
    return v;
  },
  "flipCave.caveCourseShown": (_f, _a, t) => ({ haz: o.course.haz ?? [], patches: o.course.patches ?? [], ways: (o.course.ways ?? []).filter((w: any) => w.b > tickOf(o, t)), sink: 0, sinkTo: 0, worn: 0, won: o.won?.(t) ?? -1, on: 0 }),
  "flipCave.pastOf": (_f, _a, t) => { const k = tickOf(o, t); return Array.from({ length: 59 }, (_, i) => o.me(secOf(o, k - i))); },
  "flipCave.paintTrail": (f, [v, seen], t) => f(v, seen, o.glow(t)),
  "flipCave3d.stands": (_f, _a, t) => o.pose(t, tickOf(o, t)),
});
const edit = (o: Shot) => (s: any, t: number) => { s.tick = Math.round(tickOf(o, t)); s.flipT = 0; s.streak = 6; s.cave.crashAt = 0; s.cave.goldAt = 0; s.cave.landAt = 0; s.cave.rec = 0; s.cave.lost = 0; };

/* ------------------------------------------------------------------ the cave's own pieces, stood where an idea needs them */
const NAMES = ["floor", "wallA", "wallB", "roof", "bank", "crown", "bankM", "crownM", "row0", "row1", "row2", "row3", "row4", "row5", "lip", "side", ...[1, 2, 3, 4, 5].flatMap((k) => [`pad${k}`, `rimside${k}`, `rimend${k}`])];
let pieces: Record<string, T.InstancedMesh> = {};
const cave = (k: Three) => { if (!pieces["floor"]?.parent) pieces = Object.fromEntries(k.find((q: any) => q.isInstancedMesh).map((m, i) => [NAMES[i] ?? `x${i}`, m as T.InstancedMesh])); return pieces; };
function piece(k: Three, name: string, place: T.Matrix4, into: T.Object3D = k.group) {
  const from = cave(k)[name]!, m = new T.Mesh(from.geometry, from.material);
  m.userData.keep = true; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  m.matrixAutoUpdate = false; m.matrix.copy(place);
  into.add(m);
  return m;
}
const keep = <M extends T.Object3D>(m: M) => { m.userData.keep = true; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
const on = (w: number, at: number, x = 0, up = 0) => new T.Matrix4().makeRotationZ((w * Math.PI) / 2).multiply(new T.Matrix4().makeTranslation(x, -HALF + up, at));
const big = (m: T.Matrix4, x: number, y: number, d: number) => m.scale(new T.Vector3(x, y, d));
const pick = (n: number) => `row${[0, 3, 2, 5, 4, 1][((n % 6) + 6) % 6]}`;
/** A gate of long blades from all four walls that leaves a window `g` wide about (x, y); it draws back once he is by. */
function blades(k: Three, at: number, x: number, y: number, g: number, seed: number) {
  const back = clamp((at - 0.5) / 2.6);
  if (back >= 1 || at < -46) return;
  const reach = [HALF + y - g / 2, HALF - x - g / 2, HALF - y - g / 2, HALF + x - g / 2];
  reach.forEach((h, w) => {
    const low = back * (h + 0.3);
    for (const [i, d] of [0, 0.42].entries()) piece(k, pick(seed + w * 2 + i), big(on(w, at - d, 0, 0.05 - low), 1, h / 1.32, 1.35));
    piece(k, "lip", on(w, at + 0.5, 0, 0.1 - low));
  });
  // The way through is framed in light, as every way through is.
  const far = clamp((at + 46) / 10) * (1 - clamp((at - 0.2) / 0.8)), h = g / 2;
  if (far <= 0) return;
  for (const [bx, by, bw, bh] of [[0, -h, g, 0.06], [0, h, g, 0.06], [-h, 0, 0.06, g], [h, 0, 0.06, g]] as const) {
    const m = keep(new T.Mesh(unit, light)); m.castShadow = false;
    m.position.set(x + bx, y + by, at + 0.55); m.scale.set(bw + 0.06, bh + (bh === g ? 0.06 : 0), 0.08 * far + 0.01);
    k.group.add(m);
  }
}
const unit = new T.BoxGeometry(1, 1, 1), light = new T.MeshBasicMaterial({ color: "#E4F8FF", fog: false, toneMapped: false });
const him = (k: Three) => { const c = k.find((q) => q.name === "captain")[0]!; return { root: c, hip: c.parent!, body: c.parent!.parent! }; };
function turnHim(k: Three, l: [number, number, number]) { const { hip } = him(k); hip.rotation.set(-l[0], l[1], l[2], "YXZ"); hip.updateMatrix(); }
/** A stretch of rock laid across the shaft, its two faces the cave's own walls. */
function shelf(k: Three, from: number, to: number, top: number, thick: number) {
  for (let a = from, i = 0; a > to + 0.01; a -= 11, i++) {
    const long = Math.min(11, a - to);
    piece(k, i % 2 ? "wallA" : "wallB", new T.Matrix4().makeTranslation(0, top, a).scale(new T.Vector3(1, 1, long / 11)));
    piece(k, i % 2 ? "wallB" : "wallA", new T.Matrix4().makeTranslation(0, top - thick, a).multiply(new T.Matrix4().makeRotationZ(Math.PI)).scale(new T.Vector3(1, 1, long / 11)));
  }
}
/** Its near edge: broken basalt. */
const rough = new T.MeshStandardMaterial({ color: "#3A2C2C", roughness: 0.85, flatShading: true });
let edgeRock: T.BufferGeometry | null = null;
function brow(k: Three, at: number, top: number, thick: number) {
  if (!edgeRock) {
    edgeRock = new T.BoxGeometry(2 * HALF, 1, 0.7, 22, 4, 3);
    const p = edgeRock.getAttribute("position"), r = (a: number, b: number, c: number) => { const s = Math.sin(a * 12.99 + b * 78.2 + c * 37.7) * 43758.5; return s - Math.floor(s) - 0.5; };
    for (let i = 0; i < p.count; i++) { const [x, y, d] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, x + r(x, y, d) * 0.12, y + r(y, d, x) * 0.2, d + r(d, x, y) * 0.34); }
    edgeRock = edgeRock.toNonIndexed(); edgeRock.computeVertexNormals();
  }
  const m = keep(new T.Mesh(edgeRock, rough));
  m.position.set(0, top - thick / 2, at - 0.2); m.scale.set(1, thick * 1.02, 1);
  k.group.add(m);
}
/** Sparks thrown off the ground behind him, drawn as the streaks they are. */
function grind(g: G, o: Shot, t: number, a: number, b: number, foot: (t: number) => [number, number, number], n = 90) {
  const c = g.c, r = rand(5);
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (let i = 0; i < n * (b - a); i++) {
    const born = a + i / n, v = [(r() - 0.72) * 5, 1.2 + r() * 3.6, 2 + r() * 7], life = 0.3 + r() * 0.45, hot = r(), most = 0.35 + 0.65 * ease(born, a, b - 0.3), skip = r() > most;
    const age = t - born;
    if (skip || age < 0 || age > life) continue;
    const from = foot(born), at = (q: number) => g.at3(from[0] + v[0]! * q, Math.max(-HALF + 0.1, from[1] + v[1]! * q - 5 * q * q), from[2] + v[2]! * q);
    const p = at(age), q = at(Math.max(0, age - 0.06)), k = 1 - age / life;
    c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(p[0], p[1]);
    c.strokeStyle = hot > 0.7 ? `rgba(255,250,220,${k})` : `rgba(255,${150 + hot * 80},${50 + hot * 40},${k})`; c.lineWidth = Math.max(0.7, 0.03 * p[2] * k * (0.5 + hot)); c.stroke();
  }
  c.restore();
}

/* ================================================================== A: let go of the wall */
const FLOAT: CaptainPose = { ...(P.soar as unknown as CaptainPose), handL: { at: [0.42, 0.82, 1.98], pole: [-0.2, 0.8, -0.3], dir: [0.4, 0.8, 0.45], up: [-0.4, 0, 0.9], shape: "open" }, handR: { at: [0.3, -0.86, 1.95], pole: [-0.2, -0.8, -0.3], dir: [0.3, -0.85, 0.4], up: [-0.4, 0, 0.9], shape: "open" } };
const mid = { x: [[0.72, -HALF], [1.25, -0.55], [1.62, -0.35], [2.35, 0.75], [3.05, -0.1], [3.3, 0.05], [3.66, 0]] as [number, number][], y: [[0.72, 0], [1.25, 0.5], [1.62, 0.7], [2.35, -0.6], [3.05, 0.15], [3.3, 0.35], [3.66, HALF]] as [number, number][] };
const GATES = [{ t: 1.62, x: -0.35, y: 0.7 }, { t: 2.35, x: 0.75, y: -0.6 }, { t: 3.05, x: -0.1, y: 0.15 }];
const A: Shot = {
  secs: 4.3,
  tick: (t) => t * 60,
  // (x, y) is his middle in the air; his boots lie half his height under it, whichever way up he is.
  me: (t) => {
    const q = keys(t, [[0.72, -1], [1.3, 0], [3.24, 0], [3.62, 2]]), own = (q * Math.PI) / 2, off = clamp(ease(t, 0.72, 1.0) - ease(t, 3.36, 3.66)) * TALL * 0.5;
    const x = lin(t, mid.x) * 0.35 + keys(t, mid.x) * 0.65, y = lin(t, mid.y) * 0.35 + keys(t, mid.y) * 0.65 + (t > 1.2 && t < 3.3 ? Math.sin(t * 9) * 0.04 : 0);
    return { x: x + Math.sin(own) * off, y: y - Math.cos(own) * off, q, air: t > 0.75 && t < 3.66 ? 1 : 0 };
  },
  pose: poses([[0.62, P.push as any, 0.1], [0.86, FLOAT, 0.3], [3.28, P.tuck as any, 0.12], [3.54, P.landed as any, 0.1], [3.86, "run", 0.16]]),
  lean: (t) => [keys(t, [[0.8, 0], [1.25, 0.42], [3.2, 0.42], [3.4, 0]]), 0, keys(t, [[1.3, 0], [1.6, 0.12], [2, -0.6], [2.35, -0.15], [2.7, 0.55], [3.05, 0]])],
  course: {
    haz: [0, 1, 2, 3].flatMap((w) => [span(w, 80, w === 2 ? 206 : 214), ...(w === 1 ? [] : [span(w, 292, 306)]), ...(w === 0 ? [] : [span(w, 340, 372)])]),
    patches: [span(2, 210, 262, { k: 1, gold: true })],
    ways: [span(2, 210, 262, { gold: true }), span(1, 292, 306), span(0, 340, 372)],
  },
  won: (t) => (t > 3.66 ? T0 + 210 : -1),
  glow: (t) => 0.3 + 0.35 * ease(t, 0.75, 1.1) - 0.2 * ease(t, 3.7, 4.2),
};
/** The store of float: a ring of light round the thumb that runs down while he holds. */
const store = (g: G, x: number, y: number, k: number) => {
  const c = g.c; c.save(); c.lineCap = "round"; c.lineWidth = 6; c.strokeStyle = "rgba(6,10,18,.6)"; c.beginPath(); c.arc(x, y, 36, 0, 7); c.stroke();
  c.strokeStyle = k < 0.3 ? "#FFB03A" : "#5FD8FF"; c.lineWidth = 4; c.shadowColor = c.strokeStyle; c.shadowBlur = 9; c.beginPath(); c.arc(x, y, 36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); c.restore();
};

/* ================================================================== B: spark slide */
const SLIDE: CaptainPose = {
  pelvis: [[-0.05, 0, 0.36], [0, -48, 10]], chest: [-14, -30, 8], head: [0, 6, 0],
  handL: { at: [-0.5, 0.62, 0.16], pole: [-0.4, 0.5, 0.8], dir: [-0.5, 0.5, -0.6], up: [0, 0.2, 1], shape: "open" },
  handR: { at: [0.18, -0.7, 1.02], pole: [-0.5, -0.8, 0.2], dir: [0.6, -0.6, 0.5], up: [-0.4, 0, 0.8], shape: "open" },
  footL: { at: [0.3, 0.42, 0.14], pole: [0.6, 1, 0.5], dir: [0.5, 0.75, 0.2], up: [-0.3, 0.3, 1] },
  footR: { at: [0.86, -0.12, 0.13], pole: [0.3, -0.2, 1], dir: [0.75, 0, 0.65], up: [-0.6, 0, 0.75] },
  cape: { pts: [[-0.75, 0.1, 0.72], [-1.2, 0.16, 0.62], [-1.68, 0.2, 0.42]], phase: 1, twist: 1.6, across: [0.1, 0.94, 0.3], behind: true },
};
const LOW = { from: 78, to: 214, top: -0.85, thick: 0.5 };
const B: Shot = {
  secs: 4.3,
  tick: (t) => t * 60 + 62 * ease(t, 0.9, 2.9) * Math.max(0, t - 0.9) * 0.5 + (t > 2.9 ? (t - 2.9) * 20 : 0),
  me: (t) => {
    const up = clamp((t - 2.72) / 0.72), q = 2 * ease(t, 2.76, 3.36), own = (q * Math.PI) / 2, off = up > 0 && up < 1 ? Math.sin(Math.PI * up) * 0.95 : 0;
    const y = mix(-HALF, HALF, up), x = 0.3 * Math.sin(t * 3) * ease(t, 1, 1.4) * (1 - ease(t, 2.5, 2.8));
    return { x: x + Math.sin(own) * off, y: y - Math.cos(own) * off, q, air: up > 0 && up < 1 ? 1 : 0 };
  },
  pose: poses([[0.72, SLIDE, 0.2], [2.62, P.crouch as any, 0.1], [2.74, P.spring as any, 0.12], [2.98, P.tuck as any, 0.14], [3.3, P.landed as any, 0.12], [3.62, "run", 0.16]]),
  lean: (t) => [0, 0.34 * (ease(t, 0.75, 1) - ease(t, 2.55, 2.7)), 0],
  course: {
    haz: [...[1, 3].map((w) => span(w, LOW.from, LOW.to)), ...[0, 1, 3].map((w) => span(w, 226, 300)), ...[1, 2, 3].map((w) => span(w, 372, 386)), ...[0, 1, 2].map((w) => span(w, 430, 444))],
    patches: [span(2, 256, 296, { k: 1, gold: true })],
    ways: [span(2, 256, 296, { gold: true }), span(0, 372, 386), span(3, 430, 444)],
  },
  won: (t) => (t > 3.45 ? T0 + 256 : -1),
  eye: (t, me) => { const k = ease(t, 0.45, 1.05) - ease(t, 2.6, 3.0); return { y: mix(0.3 - 0.22 * me.y, -1.78, k), x: 0.38 * me.x - 0.5 * k, near: 1 + 0.22 * k + 0.1 * (ease(t, 1.5, 2.4) - ease(t, 2.6, 3)), cy: mix(0.41, 0.45, k) }; },
  glow: (t) => 0.35 + 0.5 * ease(t, 2.7, 3) - 0.35 * (ease(t, 0.8, 1) - ease(t, 2.6, 2.8)),
};

/* ================================================================== C: break the crystal */
const KICK: CaptainPose = {
  pelvis: [[0.05, 0, 1.2], [0, -34, -8]], chest: [16, -14, -6], head: [-6, 4, 0],
  handL: { at: [-0.45, 0.6, 1.62], pole: [-0.6, 0.7, 0.2], dir: [-0.6, 0.6, 0.3], up: [0, 0, 1], shape: "fist" },
  handR: { at: [0.3, -0.52, 1.72], pole: [-0.3, -0.8, -0.3], dir: [0.3, 0.1, 0.9], up: [-0.8, 0, 0.3], shape: "fist" },
  footL: { at: [0.28, 0.2, 0.86], pole: [0.8, 0.5, 0.8], dir: [0.3, 0, -0.95], up: [0.9, 0, 0.3] },
  footR: { at: [0.92, -0.1, 1.36], pole: [0.2, -0.3, 1], dir: [0.35, 0, 0.95], up: [-0.95, 0, 0.35] },
  cape: { pts: [[-0.6, 0.1, 1.55], [-1.1, 0.12, 1.75], [-1.62, 0.14, 1.72]], phase: 0.8, twist: 2, across: [0.1, 0.85, 0.5], behind: true },
};
const WALL = 96, END = 236, SHELF = { top: -0.42, thick: 0.56 };
const hitAt = 1.6;
const C: Shot = {
  secs: 4.2,
  // The world hangs for a moment on the kick.
  tick: (t) => lin(t, [[0, 0], [1.52, 91], [1.9, 104], [4.2, 254]]),
  me: (t) => {
    const x = keys(t, [[0.85, -HALF], [1.45, -0.1], [4.2, 0]]), q = keys(t, [[0.85, -1], [1.35, 0], [3.24, 0], [3.6, 2]]);
    const land = SHELF.top + 0.16, y = lin(t, [[0.85, 0], [1.2, 0.55], [1.55, 0.42], [1.95, 0.2], [2.25, land], [3.24, land], [3.62, HALF], [4.2, HALF]]);
    const own = (q * Math.PI) / 2, off = TALL * 0.5 * (ease(t, 0.85, 1.1) - ease(t, 1.15, 1.35) + ease(t, 3.24, 3.38) - ease(t, 3.44, 3.62));
    return { x: x + Math.sin(own) * off, y: y - Math.cos(own) * off, q, air: (t > 0.88 && t < 2.24) || (t > 3.26 && t < 3.6) ? 1 : 0 };
  },
  pose: poses([[0.72, P.push as any, 0.1], [0.98, P.tuck as any, 0.14], [1.24, KICK, 0.2], [1.98, P.tuck as any, 0.14], [2.2, P.landed as any, 0.08], [2.42, "run", 0.16], [3.22, P.tuck as any, 0.12], [3.52, P.landed as any, 0.08], [3.86, "run", 0.14]]),
  lean: (t) => [0, -0.62 * (ease(t, 1.2, 1.45) - ease(t, 1.95, 2.2)), 0],
  course: {
    haz: [...[0, 1, 3].map((w) => span(w, 104, 116)), ...[0, 1].map((w) => span(w, 136, 148)), ...[0, 3].map((w) => span(w, 166, 178)), ...[1, 3].map((w) => span(w, 252, 268)), span(0, 252, 268), ...[0, 1, 3].map((w) => span(w, 318, 332))],
    patches: [span(2, 196, 256, { k: 1, gold: true })],
    ways: [span(2, 196, 256, { gold: true }), span(2, 318, 332)],
  },
  won: (t) => (t > 3.6 ? T0 + 196 : -1),
  eye: (t, me) => ({ x: 0.38 * me.x + 0.35 * (ease(t, 1.0, 1.4) - ease(t, 1.9, 2.4)), y: keys(t, [[0.8, 0.3], [1.4, 0.5], [2.2, 1.1], [3.2, 1.1], [3.7, 1.0]]), near: 1 + 0.16 * (ease(t, 1.1, 1.5) - ease(t, 1.9, 2.5)) }),
  glow: (t) => 0.4 + 0.5 * ease(t, 0.9, 1.2),
};
/** The crystal: plates cut to fit one another, as the cave's own crystal floor is. */
interface Shard { geo: T.BufferGeometry; x: number; y: number; r: number; tone: number }
let shards: Shard[] | null = null;
function cut(x0: number, y0: number, x1: number, y1: number, nx: number, ny: number): Shard[] {
  const r = rand(77), seeds: [number, number][] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) seeds.push([x0 + ((i + 0.5 + (r() - 0.5) * 0.85) * (x1 - x0)) / nx, y0 + ((j + 0.5 + (r() - 0.5) * 0.85) * (y1 - y0)) / ny]);
  return seeds.map(([sx, sy]) => {
    let poly: [number, number][] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (const [ox, oy] of seeds) {
      if (ox === sx && oy === sy) continue;
      const nxx = ox - sx, nyy = oy - sy, d = ((ox * ox + oy * oy) - (sx * sx + sy * sy)) / 2 - 0.022 * Math.hypot(nxx, nyy), side = (p: [number, number]) => p[0] * nxx + p[1] * nyy - d;
      const out: [number, number][] = [];
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]!, a = side(p), b = side(q); if (a <= 0) out.push(p); if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
      poly = out;
    }
    const s = new T.Shape(poly.map(([x, y]) => new T.Vector2((x - sx) * 0.95, (y - sy) * 0.95)));
    const geo = new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.07, bevelSegments: 1 });
    return { geo, x: sx, y: sy, r: Math.max(...poly.map(([x, y]) => Math.hypot(x - sx, y - sy))), tone: r() };
  });
}
const glass = Array.from({ length: 5 }, (_, i) => new T.MeshPhysicalMaterial({ color: ["#0E4FD0", "#1668EA", "#2A8CFF", "#0B3FB4", "#55B4FF"][i]!, emissive: ["#04185E", "#062A8A", "#0B4CC0", "#031250", "#1F7CE0"][i]!, emissiveIntensity: 0.95, roughness: 0.1, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 3, flatShading: true, transparent: true, opacity: 0.86, side: T.DoubleSide }));
function crystal(k: Three, t: number, at: number) {
  shards ??= cut(-HALF + 0.08, SHELF.top + 0.02, HALF - 0.08, HALF - 0.1, 7, 4);
  const age = (tickOf(C, t) - tickOf(C, hitAt)) / 60 * 1.5, r = rand(31), hx = 0.05, hy = 1.15;
  for (const s of shards) {
    const m = keep(new T.Mesh(s.geo, glass[Math.floor(s.tone * 4.99)]!)), a = r(), b = r(), c = r(), dx = s.x - hx, dy = s.y - hy, d = Math.hypot(dx, dy) + 0.2;
    const go = Math.max(0, age - d * 0.035);
    if (age > 0) {
      const v = 3.6 / (0.5 + d * 0.55), out = 1 - Math.exp(-go * 2.4);
      const px = s.x + (dx / d) * v * out * 1.3, py = s.y + ((dy / d) * v + 1.1) * out * 0.9 - 3.4 * go * go;
      m.position.set(px, Math.max(SHELF.top + 0.1, py), at - (v * 1.6 + b * 2) * out);
      const w = go * (3 + 7 * a);
      m.rotation.set(w * (b - 0.5) * 2, w * (c - 0.5) * 2, w * (a - 0.5));
      m.scale.setScalar(1 - 0.45 * clamp(go * 1.4));
    } else { m.position.set(s.x, s.y, at - 0.1); m.rotation.set((a - 0.5) * 0.13, (b - 0.5) * 0.13, 0); }
    if (m.position.z < 9) k.group.add(m);
  }
  // Splinters.
  if (age > 0 && age < 1.3) for (let i = 0; i < 90; i++) {
    const a = r() * 6.283, v = 1 + r() * 5, s = 0.03 + 0.09 * r() * r(), out = 1 - Math.exp(-age * 2.6);
    const m = keep(new T.Mesh(chip, glass[i % 5]!));
    m.position.set(hx + Math.cos(a) * v * out, Math.max(SHELF.top + 0.05, hy + Math.sin(a) * v * out * 0.8 - 3 * age * age), at + (r() - 0.7) * 7 * out);
    m.rotation.set(age * 9 * r(), age * 9 * r(), 0); m.scale.set(s, s * (1 + 2 * r()), s);
    k.group.add(m);
  }
}
const chip = new T.OctahedronGeometry(1, 0);
/** A stretch of the cave's own crystal, laid at any height. */
let fastPad: T.InstancedMesh | null = null;
function crystalFloor(k: Three, from: number, to: number, y: number) {
  const c = cave(k);
  if (!fastPad) {
    const g = c["pad1"]!.geometry.clone();
    g.setAttribute("cut", new T.InstancedBufferAttribute(new Float32Array(8), 2));
    fastPad = keep(new T.InstancedMesh(g, c["pad1"]!.material, 4));
  }
  const cuts = fastPad.geometry.getAttribute("cut") as T.BufferAttribute;
  let n = 0;
  for (let a = from; a > to + 0.1 && n < 4; a -= 11, n++) { cuts.setXY(n, a, Math.min(11, a - to)); fastPad.setMatrixAt(n, new T.Matrix4().makeTranslation(0, y - 0.32, a)); }
  fastPad.count = n; cuts.needsUpdate = true; fastPad.instanceMatrix.needsUpdate = true;
  k.group.add(fastPad);
}
const lamp = (k: Three, colour: string, power: number, far: number, x: number, y: number, at: number) => { const l = new T.PointLight(colour, power, far, 1.6); l.position.set(x, y, at); k.group.add(l); };

export default [
  {
    id: "a", secs: A.secs, stills: [0.45, 0.98, 1.6, 2.3, 3.02, 3.74], tick: (t) => tickOf(A, t), edit: edit(A), hooks: hooks(A),
    three(k, t) {
      GATES.forEach((q, i) => blades(k, z(A, t, q.t * 60), q.x, q.y, 1.95, i * 3 + 1));
      turnHim(k, A.lean!(t));
      const me = A.me(t), f = ease(t, 0.8, 1.1) - ease(t, 3.4, 3.6);
      if (f > 0.01) lamp(k, "#7CCBFF", 9 * f, 5, me.x, me.y - 0.1, 1.2);
    },
    art(g, t) {
      const down = t > 0.66 && t < 3.3, x = keys(t, [[0.6, 92], [0.8, 150], [1.35, 172], [1.62, 160], [2.35, 236], [3.05, 178]]), y = keys(t, [[0.8, 690], [1.35, 668], [1.62, 656], [2.35, 726], [3.05, 690]]);
      if (down) store(g, x, y, lin(t, [[0.7, 1], [3.3, 0.12]]));
      g.thumb(x, y, { down, from: t > 0.66 && t < 1.05 ? [[92, 692], [118, 691]] : undefined });
    },
  },
  {
    id: "b", secs: B.secs, stills: [0.4, 0.95, 1.6, 2.35, 2.98, 3.5], tick: (t) => tickOf(B, t), edit: edit(B), hooks: hooks(B),
    three(k, t) {
      const a = z(B, t, LOW.from), b = z(B, t, LOW.to);
      if (b < 13) {
        shelf(k, a, b, LOW.top, LOW.thick); brow(k, a, LOW.top, LOW.thick);
        const roof = -(LOW.top - LOW.thick) - HALF;
        for (let d = a - 0.5, i = 0; d > b; d -= 0.95, i++) if (d < 6.8) piece(k, pick(i * 5 + 2), big(new T.Matrix4().makeRotationZ(Math.PI).multiply(new T.Matrix4().makeTranslation(0, -(LOW.top - LOW.thick) + 0.02, d)), 1.12, 0.5, 1));
        void roof;
      }
      turnHim(k, B.lean!(t));
      const s = ease(t, 0.85, 1) - ease(t, 2.66, 2.74), me = B.me(t);
      if (s > 0.01) lamp(k, "#FF9A3C", (14 + 14 * ease(t, 1, 2.5) + 5 * Math.sin(t * 61)) * s, 7, me.x - 0.3, -HALF + 0.35, 0.7);
      if (s > 0.01) lamp(k, "#FF7A2C", 22 * s, 9, 0, -2, 5.5);
    },
    art(g, t) {
      const foot = (u: number): [number, number, number] => [B.me(u).x - 0.45, -HALF + 0.12, 0.35];
      const me = foot(t), p = g.at3(...me);
      if (t > 0.88 && t < 2.68) g.glow(p[0], p[1], 46 + 6 * Math.sin(t * 47), "#FFC25A", 0.85);
      grind(g, B, t, 0.88, 2.68, foot, 420);
      const down = t > 0.68 && t < 2.72;
      g.thumb(276, 700 - 92 * ease(t, 2.72, 2.86) + 92 * ease(t, 3.3, 3.6), { down: down || (t >= 2.72 && t < 2.9), from: t >= 2.72 && t < 3.06 ? [[276, 700], [277, 660]] : undefined });
    },
  },
  {
    id: "c", secs: C.secs, stills: [0.5, 1.08, 1.5, 1.74, 2.75, 3.66], tick: (t) => tickOf(C, t), edit: edit(C), hooks: hooks(C),
    three(k, t) {
      const a = z(C, t, WALL), b = z(C, t, END);
      if (b < 13) { shelf(k, a + 0.2, b, SHELF.top, SHELF.thick); brow(k, a + 0.5, SHELF.top, SHELF.thick); brow(k, b + 0.2, SHELF.top, SHELF.thick); crystalFloor(k, a - 0.1, b + 0.6, SHELF.top + 0.2); }
      crystal(k, t, a);
      turnHim(k, C.lean!(t));
      const hit = tickOf(C, t) - tickOf(C, hitAt), f = hit < 0 ? 0 : Math.exp(-hit / 9);
      lamp(k, "#6FC4FF", 26 * (t < hitAt ? 0.8 : 0.4) + 60 * f, 11, 0, 1.4, a - 1.4);
      for (let d = 9; d < 16 && b < -d; d += 6) lamp(k, "#4FA8FF", 18, 9, 0, 1.2, a - d);
    },
    art(g, t) {
      const age = (tickOf(C, t) - tickOf(C, hitAt)) / 60 * 1.4;
      if (age >= 0 && age < 0.8) { const p = g.at3(0.05, 1.05, z(C, t, WALL)); g.glow(p[0], p[1], 190 * (1 - age * 0.6), "#9ADFFF", 0.85 * (1 - age / 0.8) ** 2); g.sparks(p[0], p[1], age, "#A8E6FF", 26, 300, 4); }
      const kick = t > 0.72 && t < 0.98, drive = t > 1.3 && t < 1.72;
      if (kick) g.thumb(mix(110, 210, ease(t, 0.72, 0.9)), 690, { from: [[110, 690], [140, 690]] }); else g.thumb(210, 690, { down: drive });
    },
  },
] satisfies Scene[];
