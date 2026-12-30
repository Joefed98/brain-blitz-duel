/**
 * Ringer's three ideas on its own 3D cabinet: its wheel, cups, balls and lights, set where an idea needs them. The view leans in as on the
 * 30 Dec “feel” branch (alleyRollRev 5). Board points are the sim's px (x across, y up the board; the wheel's middle is 0, 254).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { cameraMatrices, project, type Vec3 } from "../../../../../../src/lib/three/projection";
import { rlBoard, rlLane } from "../../../../../../src/lib/arcade/ringerLook.renderer";
import type { Scene, Three } from "../_rig/mech";
import { clamp, ease, keys, lin, mix, type G } from "../_rig/kit";

const CY = 254, BALL = 9 / 132, RAD = Math.PI / 180;
interface Ball { p: Vec3; over?: boolean; board?: [number, number]; lane?: [number, number]; trail?: Vec3[]; hue?: string }
interface Shot {
  /** The wheel's turn (degrees), and each ring's first cup. */
  turn: (t: number) => number;
  first: [number, number];
  gold: (t: number) => number;
  lit: (t: number) => number[];
  balls: (t: number) => Ball[];
  /** How far in the view leans (0 to 1), on what, and any view of its own. */
  lean: (t: number) => number;
  look: (t: number) => [number, number];
  low?: (t: number) => number;
  used: (t: number) => number[];
  pocket?: (t: number, side: number) => number;
}
const cupAt = (o: Shot, i: number, t: number): [number, number] => { const a = (o.turn(t) + o.first[i < 6 ? 0 : 1] + (i % 6) * 60) * RAD, r = i < 6 ? 36 : 58; return [r * Math.cos(a), CY + r * Math.sin(a)]; };
const inCup = (o: Shot, i: number, t: number, since: number): Ball => { const [x, y] = cupAt(o, i, t), k = (t - since) * 60; return { p: rlBoard(x, y, 12, BALL * (0.5 * Math.abs(Math.sin(k * 0.5)) * Math.exp(-k / 5) - 0.3 * clamp(k / 7))), over: true }; };
const V = (a: Vec3, b: Vec3, k: number): Vec3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
function cam(o: Shot, t: number) {
  const [x, y] = o.look(t), k = o.lean(t), to = rlBoard(x, y, 12), near: Vec3 = [to[0], to[1] + 0.4 * 4.5, to[2] + 0.917 * 4.5];
  let eye = V([0, 4.6, 5.1], near, k), target = V([0, 0.94, -1.36], rlBoard(x, y - 34, 12), k);
  const l = o.low?.(t) ?? 0;
  if (l) { eye = V(eye, [0.55, 1.75, 2.3], l); target = V(target, [0.06, 0.2, -1.05], l); }
  return cameraMatrices({ eye, target, up: [0, 1, 0], fovY: 33.8, near: 0.1, far: 60 }, 390, 792);
}
const hooks = (o: Shot): Scene["hooks"] => ({
  "ringerLook.rlAt": (_f, [f, p], t) => { const q = project(cam(o, t), p); return { x: f.x + q.x * f.k, y: f.y + q.y * f.k }; },
  "ringerLook.rlPx": (_f, [f, p, r], t) => { const c = cam(o, t); return Math.abs(project(c, [p[0] + r, p[1], p[2]]).x - project(c, p).x) * f.k; },
  "ringerLook.chevrons": () => undefined,
  "ringerLook.rlFacts": (_f, [s]) => ({ mem: { cup: [], seed: s.r3.seed }, fin: null, on: 0, turned: s.tick, last: undefined, showing: false, after: 0, cup: -1, inCup: null, ninth: false }),
  "ringerLook.rlChevrons": (_f, [, ring], t) => { const v = (o.turn(t + 0.02) - o.turn(t - 0.02)) / 0.04, go = Math.floor(o.turn(t) / 6); return { turn: (o.turn(t) + o.first[ring as 0 | 1]) * RAD, dir: v < 0 ? -1 : 1, warn: false, colour: (i: number) => (Math.abs(v) > 6 && ((i - go) % 4 + 4) % 4 < 2 ? "#ffe63c" : "") }; },
  "ringerLook.rlCupsNow": (_f, _a, t) => { const gold = o.gold(t), lit = o.lit(t); return Array.from({ length: 12 }, (_, i) => { const [x, y] = cupAt(o, i, t); return { x, y, gold: i === gold, lit: lit[i] ?? 0 }; }); },
  "ringerLook.rlPocketLit": (_f, [, side], t) => o.pocket?.(t, side) ?? 0,
  "ringerLook.rlBallsNow": (_f, _a, t) => o.balls(t).map((b) => ({
    p: b.p, k: 1, alpha: 1, over: b.over,
    ...(b.lane ? { shade: { p: ((g) => [g[0] + BALL * 0.16, g[1] + 0.008, g[2]] as Vec3)(rlLane(...b.lane)), r: BALL * 1.55, a: 0.72, board: false } } : b.board ? { shade: { p: rlBoard(b.board[0], b.board[1] - 3, 0, 0.02), r: BALL * 1.4, a: 0.4, board: true } } : {}),
    ...(b.trail ? { glows: b.trail.map((p, i) => ({ p, r: BALL * (1.5 - i * 0.16), colour: b.hue ?? "#5a9bff", a: 0.42 * (1 - i / b.trail!.length) })) } : {}),
  })),
});
/** The cabinet's camera, moved (its lens and frame stay the look's own). */
const view = (o: Shot) => (k: Three, t: number) => {
  const c = k.camera;
  c.matrixWorldInverse.fromArray(cam(o, t).view as any);
  c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.matrix.copy(c.matrixWorld);
  c.matrixWorld.decompose(c.position, c.quaternion, c.scale);
};
const edit = (o: Shot) => (s: any, t: number) => {
  s.phase = 0; s.ended = 0; s.phaseTick = 0; s.tick = Math.round(300 + t * 60); s.r3.pulse = 0; s.r3.pinX = null;
  s.balls = o.used(t).map((points) => ({ release: 0, points, x: 0, y: 0 }));
};
/** A ball rolled and thrown: along the wood to the hump, then over the board to where it comes down. */
interface Throw { at: number; roll: number; fly: number; lane: (k: number) => [number, number]; to: [number, number]; high?: number; land?: number }
function thrown(q: Throw, t: number): Ball | null {
  const at = (u: number): { p: Vec3; lane?: [number, number]; board?: [number, number] } => {
    const a = clamp((u - q.at) / q.roll);
    if (u < q.at + q.roll) { const l = q.lane(a); return { p: rlLane(l[0], l[1], BALL), lane: l }; }
    const k = clamp((u - q.at - q.roll) / q.fly), from = q.lane(1), x = mix(from[0], q.to[0], k), y = mix(0, q.to[1], k), h = (q.land ?? 12) * k + (q.high ?? 26) * 4 * k * (1 - k);
    return { p: rlBoard(x, y, h, BALL), board: [x, y] };
  };
  if (t > q.at + q.roll + q.fly) return null;
  const now = at(t);
  return { ...now, over: !!now.board, ...(t > q.at + 0.05 ? { trail: [1, 2, 3, 4].map((k) => at(Math.max(q.at, t - k * 0.022)).p) } : {}) };
}
const waiting = (x: number, y = 0): Ball => ({ p: rlLane(x, y, BALL), lane: [x, y] });
const onScreen = (g: G, p: Vec3) => { const q = g.at3(...p); return [q[0], q[1]] as [number, number]; };
/** The thumb on the ball, then the swipe that throws it. */
function swipe(g: G, t: number, at: number, x: number, bend = 0, long = 1) {
  const [bx, by] = onScreen(g, rlLane(x, 0, BALL)), k = ease(t, at - 0.16, at + 0.04), px = (u: number): [number, number] => [bx + bend * Math.sin(u * 1.5) * 46, by + 8 - 150 * long * u];
  if (t < at + 0.05) { const p = px(k); g.thumb(p[0], p[1], { from: k > 0.05 ? [0, 0.25, 0.5, 0.75].map((u) => px(u * k)) : undefined }); }
  else if (t < at + 0.45) { const p = px(1); g.thumb(p[0], p[1], { down: false, from: [0, 0.25, 0.5, 0.75].map(px) }); }
}
/** The light a ball's landing throws up out of its cup. */
function landed(g: G, p: Vec3, age: number, colour: string, seed = 3) {
  if (age < 0 || age > 0.8) return;
  const [x, y, k] = g.at3(...p);
  g.glow(x, y, 0.62 * k, colour, 0.75 * (1 - age / 0.8));
  g.sparks(x, y, age, colour, 20, 190, seed);
}

/* ------------------------------------------------------------------ A: the wheel is free */
const T1 = 1.42, T2 = 4.2;
/** A weight let go at the side of a wheel: it falls to the foot, swings by a little and settles. */
const settle = (u: number, w = 3.6, d = 2.1) => (u <= 0 ? 0 : 1 - Math.exp(-d * u) * (Math.cos(w * u) + (d / w) * Math.sin(w * u)));
const A: Shot = {
  turn: (t) => -110 * settle(t - T1) - 30 * settle(t - T2, 4.2, 2.4),
  first: [50, 20],
  gold: () => 7, // outer ring, second cup: at the top to begin with
  lit: (t) => { const l: number[] = []; l[6] = clamp((t - T1) * 8); l[7] = clamp((t - T2) * 8); return l; },
  balls: (t) => {
    const list: Ball[] = [];
    if (t < T1) list.push(thrown(A1, t) ?? waiting(38)); else list.push(inCup(A, 6, t, T1));
    if (t >= T2) list.push(inCup(A, 7, t, T2));
    else if (t > 2.75) list.push(t < A2.at ? waiting(26, mix(-110, 0, ease(t, 2.75, 3.05))) : thrown(A2, t)!);
    return list;
  },
  lean: (t) => ease(t, 0.95, 1.5) - ease(t, 2.6, 3.05) + ease(t, 3.8, 4.25),
  look: (t) => [lin(t, [[0, 14], [3, 10]]), 238],
  used: (t) => [12, 20, ...(t > T1 ? [12] : []), ...(t > T2 ? [24] : [])],
};
const A1: Throw = { at: 0.5, roll: 0.5, fly: T1 - 1.0, lane: (k) => [mix(38, 46, k), 640 * k ** 0.92], to: [58 * Math.cos(20 * RAD), CY + 58 * Math.sin(20 * RAD)] };
const A2: Throw = { at: 3.36, roll: 0.46, fly: T2 - 3.82, lane: (k) => [mix(26, 40, k), 640 * k ** 0.92], to: [58 * Math.cos(-30 * RAD), CY + 58 * Math.sin(-30 * RAD)] };

/* ------------------------------------------------------------------ B: knock it on */
const HIT = 2.52, STOP: [number, number] = [14, 512];
const toLane = (a: [number, number], b: [number, number], p = 1) => (k: number): [number, number] => [mix(a[0], b[0], k ** p), mix(a[1], b[1], k ** p)];
const B1: Throw = { at: HIT, roll: 0.24, fly: 0.46, lane: toLane(STOP, [49, 640], 0.9), to: [114, 252], land: 0, high: 24 };
const B2: Throw = { at: HIT, roll: 0.36, fly: 0.52, lane: toLane([9, 495], [-6, 640], 0.95), to: [58 * Math.cos(218 * RAD), CY + 58 * Math.sin(218 * RAD)], high: 26 };
const TB1 = HIT + 0.7, TB2 = HIT + 0.88;
const B: Shot = {
  turn: () => 0,
  first: [10, 38],
  gold: () => 9,
  lit: (t) => { const l: number[] = []; l[9] = clamp((t - TB2) * 8); return l; },
  balls: (t) => {
    const list: Ball[] = [], first = (u: number): [number, number] => { const k = clamp((u - 0.35) / 1.15); return [mix(6, STOP[0], k), STOP[1] * (1 - (1 - k) ** 2.4)]; };
    if (t < 0.35) list.push(waiting(6));
    else if (t < HIT) list.push({ ...waiting(...first(t)), ...(t < 0.9 ? { trail: [1, 2, 3].map((k) => rlLane(...first(t - k * 0.025), BALL)) } : {}) });
    else if (t < TB1) list.push(thrown(B1, t)!);
    if (t > 1.35 && t < 2.12) list.push(waiting(9, mix(-110, 0, ease(t, 1.35, 1.65))));
    else if (t >= 2.12 && t < HIT) { const at = (u: number): [number, number] => [9, 495 * clamp((u - 2.12) / (HIT - 2.12)) ** 0.95]; list.push({ ...waiting(...at(t)), hue: "#82f0ff", trail: [1, 2, 3].map((k) => rlLane(...at(t - k * 0.022), BALL)) }); }
    else if (t >= HIT && t < TB2) list.push(thrown(B2, t)!);
    else if (t >= TB2) list.push(inCup(B, 9, t, TB2));
    return list;
  },
  low: (t) => ease(t, 1.3, 1.9) * 0.55 - 0.55 * ease(t, HIT + 0.1, HIT + 0.6),
  lean: (t) => ease(t, HIT + 0.15, HIT + 0.75),
  look: () => [22, 236],
  used: (t) => [12, 24, ...(t > 0.35 ? [0] : []), ...(t > 2.12 ? [0] : []), ...(t > TB1 ? [44] : [])],
  pocket: (t, side) => (side > 0 ? clamp((t - TB1) * 7) : 0),
};

/* ------------------------------------------------------------------ C: round the rail */
const RAIL = 89.5, RIDE = 81.5, UPON = 0.36, IN = 1.32, OFF = 3.0, DOWN = 3.24, GATES = [62, 140, 222];
const ride = (t: number) => { const k = clamp((t - IN) / (OFF - IN)); return -35 + (222 + 35) * (1 - (1 - k) ** 1.45); };
const onRail = (a: number, r = RIDE, up = UPON): Vec3 => rlBoard(r * Math.cos(a * RAD), CY + r * Math.sin(a * RAD), 0, up);
const C1: Throw = { at: 0.5, roll: 0.5, fly: IN - 1.0, lane: (k) => [mix(4, 52, k ** 2.4) , 640 * k ** 0.92], to: [RIDE * Math.cos(-35 * RAD), CY + RIDE * Math.sin(-35 * RAD)], high: 9, land: 9 };
const C: Shot = {
  turn: (t) => 8 * (t - DOWN),
  first: [12, 42],
  gold: () => 9, // it comes under the last gate as the ball does
  lit: (t) => { const l: number[] = []; l[9] = clamp((t - DOWN) * 8); return l; },
  balls: (t) => {
    if (t < IN) return [thrown(C1, t) ?? waiting(4)].map((b) => (t < 0.5 ? waiting(4) : b));
    if (t < OFF) return [{ p: onRail(ride(t)), over: true, hue: "#8fd0ff", trail: Array.from({ length: 6 }, (_, k) => onRail(ride(Math.max(IN, t - (k + 2) * 0.034)))) }];
    if (t < DOWN) { const k = (t - OFF) / (DOWN - OFF), [cx, cy] = cupAt(C, 9, t), a = 222 * RAD; return [{ p: V(rlBoard(RIDE * Math.cos(a), CY + RIDE * Math.sin(a), 0, UPON), rlBoard(cx, cy, 12, BALL), k ** 1.4).map((v, i) => v + (i === 1 ? 0.09 : i === 2 ? 0.1 : 0) * 4 * k * (1 - k)) as Vec3, over: true }]; }
    return [inCup(C, 9, t, DOWN)];
  },
  lean: (t) => ease(t, 0.9, 1.5) * 0.92,
  look: () => [0, 236],
  used: (t) => [12, 20, 4, ...(t > DOWN ? [24] : [])],
};
/** The rail: a brass tube on posts, open at the foot where the ball comes in, with a low lip inside it that has three gates. */
let railParts: T.Object3D[] | null = null;
class Arc extends T.Curve<T.Vector3> { constructor(readonly r: number, readonly a: number, readonly b: number, readonly up: number, readonly flare = 0) { super(); } getPoint(k: number) { const a = mix(this.a, this.b, k), f = this.flare * clamp((this.a + 14 - a) / 14) ** 2; return new T.Vector3(...onRail(a, this.r + f, this.up)); } }
function rail(k: Three) {
  if (!railParts) {
    const brass = new T.MeshPhysicalMaterial({ color: "#ffc458", roughness: 0.16, metalness: 1, clearcoat: 1 }), red = new T.MeshPhysicalMaterial({ color: "#c01034", roughness: 0.25, clearcoat: 1 });
    const tube = (a: number, b: number, r: number, w: number, up: number, m: T.Material, flare = 0) => new T.Mesh(new T.TubeGeometry(new Arc(r, a, b, up, flare), Math.ceil((b - a) / 3), w, 12), m);
    const parts: T.Object3D[] = [tube(-32, 262, RAIL + 1.5, 0.026, UPON + 0.03, brass, 10), tube(-26, 258, RIDE, 0.02, UPON - BALL - 0.012, red)];
    // The lip, cut at each gate, with a post either side.
    const cuts = [-20, ...GATES.flatMap((g) => [g - 9, g + 9]), 250];
    for (let i = 0; i < cuts.length; i += 2) parts.push(tube(cuts[i]!, cuts[i + 1]!, 74, 0.014, UPON + 0.005, brass));
    const [post, knob] = [new T.CylinderGeometry(0.014, 0.018, 0.34, 12), new T.SphereGeometry(0.031, 18, 12)], n = new T.Vector3(0, Math.cos(52 * RAD), Math.sin(52 * RAD));
    const stand = (a: number, r: number) => { const m = new T.Mesh(post, brass); m.position.set(...onRail(a, r, UPON - 0.16)); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); parts.push(m); };
    for (const a of [-28, 12, 52, 92, 132, 172, 212, 256]) stand(a, RAIL + 1.5);
    for (const g of GATES) for (const d of [-9, 9]) { const m = new T.Mesh(knob, brass); m.position.set(...onRail(g + d, 74, UPON + 0.02)); parts.push(m); }
    // Its shadow on the board.
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!; x.translate(256, 256); x.scale(1, 0.98); x.filter = "blur(5px)"; x.strokeStyle = "rgba(60,20,6,.75)"; x.lineWidth = 15; x.beginPath(); x.arc(0, 0, 200, -Math.PI * 262 / 180, Math.PI * 32 / 180); x.stroke();
    const map = new T.CanvasTexture(c), wide = (2 * 92 * 256) / 200 / 132, sh = new T.Mesh(new T.PlaneGeometry(wide, wide), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    sh.position.set(...rlBoard(3, CY - 11, 0, 0.012)); sh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(1, 0, 0), new T.Vector3(0, Math.sin(52 * RAD), -Math.cos(52 * RAD)), n)); sh.renderOrder = 1;
    parts.push(sh);
    railParts = parts;
    for (const m of parts) { m.userData.keep = true; m.frustumCulled = false; }
  }
  k.group.add(...railParts);
}

export default [
  {
    id: "a", secs: 5.3, stills: [0.4, 1.3, 1.62, 2.45, 3.3, 4.75], tick: (t) => 300 + t * 60, settle: 12, edit: edit(A), hooks: hooks(A), three: view(A),
    art(g, t) {
      swipe(g, t, A1.at, 38); if (t > 3.0) swipe(g, t, A2.at, 26);
      const at = (i: number) => rlBoard(...cupAt(A, i, t), 12);
      landed(g, at(6), t - T1, "#FFD98A"); landed(g, at(7), t - T2, "#FFC23A", 5);
    },
  },
  {
    id: "b", secs: 4.6, stills: [0.32, 1.25, 2.02, 2.56, 3.1, 3.5], tick: (t) => 300 + t * 60, settle: 12, edit: edit(B), hooks: hooks(B), three: view(B),
    art(g, t) {
      swipe(g, t, 0.35, 6, 0, 0.42); if (t > 1.6) swipe(g, t, 2.12, 9, 0, 1.15);
      const [x, y, k] = g.at3(...rlLane(11.5, 504, BALL)), age = t - HIT;
      if (age >= 0 && age < 0.5) { g.glow(x, y, 0.45 * k * (1 + age), "#BFE8FF", 0.6 * (1 - age / 0.5)); g.sparks(x, y, age, "#9FD8FF", 22, 210, 7); }
      if (t >= TB1) { const p = g.at3(...rlBoard(114, 252)); g.ring(p[0], p[1], 20 + 60 * (t - TB1), "#23FFB0", 3, clamp(1 - (t - TB1) * 1.6)); }
      landed(g, rlBoard(...cupAt(B, 9, t), 12), t - TB2, "#FFC23A", 5);
    },
  },
  {
    id: "c", secs: 4.4, stills: [0.52, 1.28, 1.62, 2.1, 2.72, 3.4], tick: (t) => 300 + t * 60, settle: 12, edit: edit(C), hooks: hooks(C), three(k, t) { view(C)(k, t); rail(k); },
    art(g, t) {
      swipe(g, t, C1.at, 4, 1);
      if (t > IN && t < OFF) { const p = g.at3(...onRail(ride(t), RAIL)); g.glow(p[0], p[1], 0.2 * p[2], "#FFE2A0", 0.18); }
      // The gates' lamps: gold on the one the gold cup is coming to.
      GATES.forEach((q, i) => { for (const d of [-9, 9]) { const p = g.at3(...onRail(q + d, 74, UPON + 0.03)); g.glow(p[0], p[1], 0.11 * p[2], i === 2 ? "#FFC23A" : "#5FE8FF", i === 2 ? 0.8 : 0.25); } });
      landed(g, rlBoard(...cupAt(C, 9, t), 12), t - DOWN, "#FFC23A", 5);
    },
  },
] satisfies Scene[];
