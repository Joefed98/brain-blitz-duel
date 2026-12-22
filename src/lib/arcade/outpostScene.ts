/**
 * Outpost's 3D-SCENE numbers (Strategy, Dec 2026; Joe's signed round-4 mockup in #752, `src/pages/outpost.js`'s
 * `3D-SCENE` block and `src/3d/outpost.py`): the camera, the field insets, the model scales, the road and socket layouts
 * in the field's own space, the tower ranges and the orb sizes. Display and build-time only: the sim never imports this
 * module (it reads the integer map in outpostMap.data.ts, which scripts/outpost-map-build.ts derives from these numbers
 * at the reference field). The 2D renderer, the 3D view, the tap circles and the checks all project through `opProject`
 * with the same camera, so the rings, bars and tap circles sit on whichever renderer draws. Three-free.
 *
 * Ground units are metres, z up, the ground at z = 0 (the mockup's). The mockup laid each level out per field size; a
 * deterministic sim needs one world, so the world is the layout at the 375 × 667 play field (359 × 471, the binding
 * size), and every other field gets a camera that frames that same world (`opCamera`): at 375 × 667 it is exactly the
 * mockup's camera.
 */

/** The mockup's field sizes (CSS px) per phone width and kind of screen. */
export const OP_FIELD = {
  play: { 375: [359, 471], 390: [374, 632] },
  fin: { 375: [359, 599], 390: [374, 776] },
  reveal: { 375: [359, 426], 390: [374, 603] },
} as const;
export type OpKind = keyof typeof OP_FIELD;

/** The camera: 58° down, a 45 mm lens on a 24 mm (vertical) sensor, 6.6 m of ground across the field's middle row. */
export const OP_VIEW = { pitch: 58, yaw: 0, lens: 45, sensor: 24, span: 6.6 } as const;
/** The play area inside the field: top and bottom insets (the pills and wave strip; the finish plaque) and a side margin. */
export const OP_INSET = { play: [96, 10], fin: [80, 10], reveal: [16, 12], side: 8 } as const;
/** The road's width, the socket plate's radius, the towers' scale (across, up), the core's, the cooldown ring's radius. */
export const OP_ROADW = 0.84;
export const OP_PADR = 0.5;
export const OP_TS = 1.15;
export const OP_TZ = 1.35;
export const OP_CS = 1.0;
export const OP_CZ = 1.2;
export const OP_RING = 0.6;
/** Tower ranges (m) and special cooldowns (s), as the mockup states them (the sim holds its own integer copies). */
export const OP_TW = { bolt: { range: 2.2, cd: 12 }, frost: { range: 1.8, cd: 15 }, mortar: { range: 2.0, cd: 18 } } as const;
/** Orb radii (m): grunt, runner, armoured, flyer, shielded. */
export const OP_ORB_R = { g: 0.33, r: 0.29, a: 0.36, f: 0.31, s: 0.33 } as const;
/** A flyer's height (m) over the rock; a ground orb sits its radius plus this over it. */
export const OP_FLY_Z = 1.35;
export const OP_ORB_LIFT = 0.08;
/** Where a tap circle sits: on a socket's plate (z), and on a built tower's crystal (z, 1.35 m up, the mockup's). */
export const OP_TAP_PAD_Z = 0.3;
export const OP_TAP_TOWER_Z = 1.35;
/** Every socket and tower answers a circle this wide (CSS px). */
export const OP_TAP_PX = 48;

export type OpLevel = "easy" | "normal" | "hard" | "expert";
export const OP_LEVEL_ORDER: readonly OpLevel[] = ["easy", "normal", "hard", "expert"];

type UV = readonly [number, number];
/** Every level in the play area's own coordinates (u 0..1 across, v 0..1 down); roads run from a gate to the core. */
export const OP_LAY: Readonly<Record<OpLevel, { roads: readonly (readonly UV[])[]; pads: readonly UV[] }>> = {
  easy: {
    roads: [[[0.1, 0.13], [0.35, 0.08], [0.7, 0.1], [0.9, 0.22], [0.86, 0.38], [0.6, 0.47], [0.3, 0.51], [0.12, 0.63], [0.16, 0.79], [0.4, 0.85], [0.66, 0.84]]],
    pads: [[0.3, 0.25], [0.56, 0.27], [0.88, 0.58], [0.47, 0.63], [0.1, 0.37], [0.28, 0.67], [0.76, 0.28], [0.11, 0.93]],
  },
  normal: {
    roads: [[[0.1, 0.11], [0.35, 0.06], [0.7, 0.07], [0.9, 0.16], [0.88, 0.31], [0.66, 0.38], [0.32, 0.39], [0.11, 0.47], [0.11, 0.6], [0.32, 0.68], [0.62, 0.69], [0.8, 0.74], [0.79, 0.85]]],
    pads: [[0.26, 0.23], [0.5, 0.23], [0.71, 0.22], [0.35, 0.53], [0.58, 0.53], [0.84, 0.53], [0.18, 0.84], [0.44, 0.85]],
  },
  hard: {
    roads: [
      [[0.1, 0.1], [0.4, 0.07], [0.72, 0.08], [0.9, 0.18], [0.88, 0.32], [0.66, 0.39], [0.36, 0.4], [0.15, 0.46], [0.1, 0.57]],
      [[0.07, 0.95], [0.05, 0.76], [0.1, 0.57]],
      [[0.1, 0.57], [0.24, 0.67], [0.5, 0.69], [0.7, 0.7], [0.8, 0.85]],
    ],
    pads: [[0.08, 0.26], [0.28, 0.24], [0.48, 0.24], [0.68, 0.24], [0.38, 0.54], [0.56, 0.54], [0.74, 0.54], [0.91, 0.54], [0.24, 0.87], [0.45, 0.87]],
  },
  expert: {
    roads: [
      [[0.1, 0.1], [0.4, 0.07], [0.72, 0.08], [0.9, 0.18], [0.88, 0.32], [0.66, 0.39], [0.36, 0.4], [0.15, 0.46], [0.1, 0.57]],
      [[0.07, 0.95], [0.05, 0.76], [0.1, 0.57]],
      [[0.1, 0.57], [0.24, 0.67], [0.5, 0.69], [0.7, 0.7], [0.8, 0.85]],
      [[0.88, 0.32], [0.95, 0.5], [0.9, 0.7], [0.8, 0.85]],
    ],
    pads: [[0.08, 0.26], [0.28, 0.24], [0.48, 0.24], [0.68, 0.24], [0.4, 0.54], [0.58, 0.54], [0.76, 0.54], [0.2, 0.87], [0.36, 0.87], [0.52, 0.87]],
  },
};
/** The roads that start at a gate (portal), per level. */
export const OP_GATES: Readonly<Record<OpLevel, readonly number[]>> = { easy: [0], normal: [0], hard: [0, 1], expert: [0, 1] };

/**
 * The Crossing (outpostRev 2, 22 Dec 2026; docs/gameplay/games/outpost.md Stage 1), in the same coordinates: the west road,
 * the east road, their shared road from the junction to the core, and Expert's branch off the east road that misses the
 * junction. `pads` are every socket the map can have; the sim deals one of OP_CROSSING_SETS (outpostCrossing.ts).
 */
export const OP_CROSSING_LAY: { roads: readonly (readonly UV[])[]; pads: readonly UV[] } = {
  roads: [
    [[0.07, 0.07], [0.25, 0.06], [0.35, 0.16], [0.27, 0.29], [0.1, 0.34], [0.08, 0.45], [0.24, 0.53], [0.5, 0.55]],
    [[0.93, 0.07], [0.75, 0.06], [0.65, 0.16], [0.73, 0.29], [0.9, 0.34], [0.92, 0.45], [0.76, 0.53], [0.5, 0.55]],
    [[0.5, 0.55], [0.5, 0.65], [0.34, 0.72], [0.16, 0.77], [0.14, 0.88], [0.3, 0.96], [0.55, 0.95], [0.78, 0.88]],
    [[0.92, 0.45], [0.96, 0.6], [0.94, 0.76], [0.78, 0.88]],
  ],
  pads: [
    [0.5, 0.125], [0.5, 0.385], [0.15, 0.195], [0.28, 0.41], [0.85, 0.195], [0.72, 0.41],
    [0.09, 0.64], [0.7, 0.67], [0.9, 0.65], [0.41, 0.82], [0.6, 0.79],
  ],
};

/** The reference field the world is laid out in: the 375 × 667 play field. */
export const OP_REF = { w: 359, h: 471, kind: "play" as OpKind };

/* ================================ The camera ================================ */

export type Vec3 = readonly [number, number, number];
export interface OpCam {
  loc: Vec3;
  target: Vec3;
  lens: number;
  sensor: number;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** The camera's forward, right and up vectors (z up, no roll). */
export function opBasis(cam: OpCam): { f: Vec3; r: Vec3; u: Vec3 } {
  const f = norm(sub(cam.target, cam.loc));
  const r = norm(cross(f, [0, 0, 1]));
  return { f, r, u: cross(r, f) };
}

/** Pixels per unit of tangent at this field height (the vertical sensor fit). */
function focalPx(cam: OpCam, h: number): number {
  return h / 2 / (cam.sensor / 2 / cam.lens);
}

/** A world point to field px (x, y) and its depth along the view. The mockup's pinhole maths, as Blender's camera. */
export function opProject(cam: OpCam, w: number, h: number, p: Vec3): [number, number, number] {
  const B = opBasis(cam);
  const d = sub(p, cam.loc);
  const z = dot(d, B.f);
  const k = focalPx(cam, h);
  return [w / 2 + (dot(d, B.r) / z) * k, h / 2 - (dot(d, B.u) / z) * k, z];
}

/** The ground point (z = `z0`, default 0) under a field point. */
export function opUnproject(cam: OpCam, w: number, h: number, sx: number, sy: number, z0 = 0): [number, number] {
  const B = opBasis(cam);
  const k = focalPx(cam, h);
  const d = add(B.f, add(mul(B.r, (sx - w / 2) / k), mul(B.u, -(sy - h / 2) / k)));
  const t = (z0 - cam.loc[2]) / d[2];
  return [cam.loc[0] + d[0] * t, cam.loc[1] + d[1] * t];
}

/** The mockup's own camera for a field: aimed at the ground under the play area's middle row, `span` m across there. */
export function opMockCamera(w: number, h: number, kind: OpKind, span: number = OP_VIEW.span): OpCam {
  const [top, bot] = OP_INSET[kind];
  const k = h / 2 / (OP_VIEW.sensor / 2 / OP_VIEW.lens);
  const dist = (k * span) / w;
  const pt = (OP_VIEW.pitch * Math.PI) / 180;
  const yw = (OP_VIEW.yaw * Math.PI) / 180;
  const o: Vec3 = [Math.sin(yw) * Math.cos(pt), -Math.cos(yw) * Math.cos(pt), Math.sin(pt)];
  const cam0: OpCam = { loc: [o[0] * dist, o[1] * dist, o[2] * dist], target: [0, 0, 0], lens: OP_VIEW.lens, sensor: OP_VIEW.sensor };
  const midY = (top + h - bot) / 2;
  const g = opUnproject(cam0, w, h, w / 2, midY);
  return {
    loc: [r3(cam0.loc[0] + g[0]), r3(cam0.loc[1] + g[1]), r3(cam0.loc[2])],
    target: [r3(g[0]), r3(g[1]), 0],
    lens: OP_VIEW.lens,
    sensor: OP_VIEW.sensor,
  };
}

/** The reference camera the world is laid out under (the 375 × 667 play field's). */
export const OP_REF_CAM: OpCam = opMockCamera(OP_REF.w, OP_REF.h, OP_REF.kind);

/**
 * The camera for any field: the mockup's pitch and lens, aimed so the reference play area's middle (the world's middle)
 * sits in the middle of this field's play area, at the distance that shows OP_VIEW.span m across (the mockup's scale),
 * pulled back only as far as needed for the whole map (`bounds`: the ground extents of everything a player touches) to
 * fit inside the play area. At the reference field this is exactly OP_REF_CAM.
 */
export function opCamera(w: number, h: number, kind: OpKind, bounds?: readonly [number, number, number, number]): OpCam {
  const [top, bot] = OP_INSET[kind];
  const side = OP_INSET.side;
  const midY = (top + h - bot) / 2;
  const ref = OP_REF_CAM.target;
  const pt = (OP_VIEW.pitch * Math.PI) / 180;
  const o: Vec3 = [0, -Math.cos(pt), Math.sin(pt)];
  const k = h / 2 / (OP_VIEW.sensor / 2 / OP_VIEW.lens);
  const make = (span: number): OpCam => {
    const dist = (k * span) / w;
    const cam0: OpCam = { loc: [o[0] * dist, o[1] * dist, o[2] * dist], target: [0, 0, 0], lens: OP_VIEW.lens, sensor: OP_VIEW.sensor };
    const g = opUnproject(cam0, w, h, w / 2, midY);
    // shift so the ground under the play area's middle row is the reference camera's target
    const dx = ref[0] - g[0];
    const dy = ref[1] - g[1];
    return { loc: [cam0.loc[0] + dx, cam0.loc[1] + dy, cam0.loc[2]], target: [dx, dy, 0], lens: OP_VIEW.lens, sensor: OP_VIEW.sensor };
  };
  let span: number = OP_VIEW.span;
  if (Math.abs(w - OP_REF.w) < 0.5 && Math.abs(h - OP_REF.h) < 0.5 && kind === OP_REF.kind) return OP_REF_CAM;
  let cam = make(span);
  if (!bounds) return cam;
  const [X0, X1, Y0, Y1] = bounds;
  /** The map's screen box: [left, right, top, bottom]. */
  const box = (c: OpCam, cw: number, ch: number): [number, number, number, number] => {
    const pts = [opProject(c, cw, ch, [X0, Y0, 0]), opProject(c, cw, ch, [X1, Y0, 0]), opProject(c, cw, ch, [X0, Y1, 0]), opProject(c, cw, ch, [X1, Y1, 0])];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  };
  const extent = (c: OpCam, cw: number, ch: number): [number, number] => {
    const b = box(c, cw, ch);
    return [b[1] - b[0], b[3] - b[2]];
  };
  // The mockup lets the map run a little past its own play area (the roads off the sides, the core's dais at the foot):
  // any field may run past its play area by the same share, and no further, and sits in it as the mockup's map sits in
  // its own (its box's middle the same share of the play area off the play area's middle).
  const rbx = box(OP_REF_CAM, OP_REF.w, OP_REF.h);
  const [rx, ry] = [rbx[1] - rbx[0], rbx[3] - rbx[2]];
  const [rt, rb] = OP_INSET[OP_REF.kind];
  const allowX = Math.max(1, rx / (OP_REF.w - 2 * side));
  const allowY = Math.max(1, ry / (OP_REF.h - rt - rb));
  const offX = ((rbx[0] + rbx[1]) / 2 - OP_REF.w / 2) / (OP_REF.w - 2 * side);
  const offY = ((rbx[2] + rbx[3]) / 2 - (rt + OP_REF.h - rb) / 2) / (OP_REF.h - rt - rb);
  const place = (c0: OpCam): OpCam => {
    let c = c0;
    for (let j = 0; j < 4; j++) {
      const b = box(c, w, h);
      const want: [number, number] = [w / 2 + offX * (w - 2 * side), midY + offY * (h - top - bot)];
      const G = opUnproject(c, w, h, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2);
      const H = opUnproject(c, w, h, want[0], want[1]);
      const d: Vec3 = [G[0] - H[0], G[1] - H[1], 0];
      c = { ...c, loc: add(c.loc, d), target: add(c.target, d) };
    }
    return c;
  };
  cam = place(cam);
  for (let i = 0; i < 24; i++) {
    const [ex, ey] = extent(cam, w, h);
    const over = Math.max(ex / ((w - 2 * side) * allowX), ey / ((h - top - bot) * allowY));
    if (over <= 1.0005) break;
    span *= Math.min(1.5, over);
    cam = place(make(span));
  }
  return cam;
}

/* ============================ The layout (build time) ============================ */

/** Catmull-Rom through field points, sampled about every 5 px, then dropped onto the ground (the mockup's). */
function sampleRoad(P: readonly (readonly [number, number])[], cam: OpCam, w: number, h: number): [number, number][] {
  const out: [number, number][] = [];
  const n = P.length;
  const at = (i: number) => P[Math.max(0, Math.min(n - 1, i))]!;
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const steps = Math.max(3, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push([P[n - 1]![0], P[n - 1]![1]]);
  return out.map((q) => opUnproject(cam, w, h, q[0], q[1]));
}

/** A level's layout on the ground (metres, floats), under the reference camera: roads, gates, core and sockets. */
export function opLayout(level: OpLevel): OpGroundLayout {
  return opLayoutOf(OP_LAY[level], OP_GATES[level]);
}
export interface OpGroundLayout {
  roads: [number, number][][];
  pads: [number, number][];
  core: [number, number];
  gates: [number, number][];
}
/** Any layout in the play area's own coordinates, on the ground (outpostRev 2's maps too); the last road ends at the core. */
export function opLayoutOf(lay: { roads: readonly (readonly UV[])[]; pads: readonly UV[] }, gateRoads: readonly number[], coreRoad = lay.roads.length - 1): OpGroundLayout {
  const { w, h, kind } = OP_REF;
  const cam = OP_REF_CAM;
  const [top, bot] = OP_INSET[kind];
  const sd = OP_INSET.side;
  const S = (q: UV): [number, number] => [sd + q[0] * (w - 2 * sd), top + q[1] * (h - top - bot)];
  const roads = lay.roads.map((R) => sampleRoad(R.map(S), cam, w, h));
  const last = roads[coreRoad]!;
  const core = last[last.length - 1]!;
  const gates = gateRoads.map((i) => roads[i]![0]!);
  const pads = lay.pads.map((q) => {
    const p = S(q);
    return opUnproject(cam, w, h, p[0], p[1]);
  });
  return { roads, pads, core, gates };
}

/* ================================ Decor ================================ */

/** The mockup's seeded decor stream (mulberry32; display only, never the sim). */
export function opRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
