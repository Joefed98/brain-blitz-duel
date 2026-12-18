/**
 * Apex's 3D layout (the Sports redesign, Dec 2026; display only, never read by the sim). Pure arithmetic with no
 * three.js import: the circuit the 3D view draws, built from the sim's own track (racingTrackOf: the curvature and
 * display elevation of every segment), the lateral edges the sim collides at (the road, the kerb's outer edge, the
 * tyre wall's face, per level), the car's drawn footprint, the chase camera, and the in-world finishes. The view
 * (racing3d.ts) builds its meshes from these numbers, and three-racing-check projects the same numbers to prove the
 * bounds rule (CLAUDE.md rule 3).
 *
 * Frames. The sim has a race distance `s` (RACING_SEG units a segment) and a lateral position `x` (RACING_CAR_HALF is
 * the car's half width; +x is right). The scene is metres, y up. Segment node i (s = i × RACING_SEG) stands at
 * (px[i], py[i], pz[i]) heading hd[i] (0 is −z, a right turn adds: forward (sin h, 0, −cos h), right (cos h, 0, sin h)).
 * A point at (s, x) is the straight line between its two nodes plus x along the straight line between their right
 * normals (`pointAt`): exactly the edge of a ribbon whose vertices stand at the nodes, so a drawn edge and the edge
 * the check measures are the same line.
 *
 * Scales: the car's half width is 1.21 m (the gallery's car, its rear tyres' outer faces), so a lateral unit is
 * 1.21 / RACING_CAR_HALF m; a distance unit is the HUD's own speed scale (RACING_VMAX a tick is 300 km/h), so a
 * segment is 1.85 m and a lap 2.39 km; curvature turns the road π / 300 rad a unit a segment (a hairpin about 180°);
 * the elevation's display units are the 2D renderer's (1000 a road half width).
 */
import {
  RACING_CAR_HALF,
  RACING_KERB_X,
  RACING_KMH_AT_VMAX,
  RACING_LAP,
  RACING_LAP_SEGS,
  RACING_LAPS,
  RACING_ROAD_X,
  RACING_SEC_HAIRPIN,
  RACING_SEG,
  RACING_SIGN_SEGS,
  RACING_TOTAL,
  RACING_VMAX,
  RACING_WALL_X,
  racingBalanceSpeed,
  racingCornerAdviceOf,
  racingSegAt,
  racingTrackOf,
  type RacingLevelSettings,
  type RacingSection,
  type RacingState,
  type RacingTrack,
} from "@/lib/arcade/racing";
import { cameraMatrices, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";

/* ================================ Scales ================================ */

/** The car's drawn half width (m): the gallery car's rear tyres' outer faces. */
export const CAR_HALF_M = 1.21;
/** Metres a lateral unit. */
export const LAT_M = CAR_HALF_M / RACING_CAR_HALF;
/** Metres a distance unit (RACING_VMAX a tick is RACING_KMH_AT_VMAX km/h). */
export const S_M = RACING_KMH_AT_VMAX / (3.6 * 60 * RACING_VMAX);
/** A segment's length (m). */
export const SEG_M = RACING_SEG * S_M;
/** The road's turn a curvature unit a segment (rad). */
export const ANG = Math.PI / 300;
/** Metres a display elevation unit (the 2D renderer's: 1000 to the road's half width). */
export const HILL_M = (RACING_ROAD_X * LAT_M) / 1000;
/** Nodes built before the start line (the camera behind the grid) and after the finish (the win's slide, the view ahead). */
export const NODES_BEFORE = 160;
export const NODES_AFTER = 640;
export const NODE_LAST = RACING_LAP_SEGS * RACING_LAPS + NODES_AFTER;
/** The view builds the road in chunks of this many segments. */
export const CHUNK = 24;
/** Chunks drawn behind and ahead of the car's (the road ahead out to 384 segments, about 710 m, into the fog). */
export const CHUNKS_BEHIND = 2;
export const CHUNKS_AHEAD = 16;
/**
 * The circuit is the sim's curvature laid out flat, and it does not close: other parts of it (the road after a loop,
 * lap 2 passing lap 1) cross the road the car is on. Such a part is not drawn while any of it is within HIDE_NEAR_M of
 * the car: its walls and grass would stand across the car's road (nothing there collides) or over the car itself.
 * A part counts as another one when all of its chunk is more than HIDE_GAP_NODES along the road from the car.
 */
export const HIDE_NEAR_M = 70;
export const HIDE_GAP_NODES = 48;

/** The chunks the view draws for a car at race distance `s`: the window round it, less the other parts crossing near it. */
export function racingChunksShown(path: RacingPath, s: number): { want: number[]; hidden: number[] } {
  const node = Math.floor(s / RACING_SEG);
  const cNow = Math.floor(node / CHUNK);
  const car = pointAt(path, s, 0);
  const want: number[] = [];
  const hidden: number[] = [];
  for (let c = cNow - CHUNKS_BEHIND; c <= cNow + CHUNKS_AHEAD; c++) {
    const i0 = Math.max(-NODES_BEFORE, c * CHUNK);
    const i1 = Math.min(NODE_LAST, (c + 1) * CHUNK);
    if (i1 <= i0) continue;
    want.push(c);
    const gap = node < i0 ? i0 - node : node > i1 ? node - i1 : 0;
    if (gap <= HIDE_GAP_NODES) continue;
    for (let i = i0; i <= i1; i++) {
      const k = i + NODES_BEFORE;
      if (Math.hypot(path.px[k]! - car[0], path.pz[k]! - car[2]) < HIDE_NEAR_M) {
        hidden.push(c);
        break;
      }
    }
  }
  return { want, hidden };
}

/** m/s for a sim speed. */
export function speedMs(v: number): number {
  return (v * 60) * S_M;
}

/* ================================ The path ================================ */

export interface RacingPath {
  track: RacingTrack;
  /** Node arrays, index i + NODES_BEFORE for node i. */
  px: Float64Array;
  py: Float64Array;
  pz: Float64Array;
  hd: Float64Array;
}

const paths = new WeakMap<RacingTrack, RacingPath>();

/** The track's 3D path over both laps (and the run-up and run-off), cached per track. */
export function racingPath(track: RacingTrack): RacingPath {
  let p = paths.get(track);
  if (p) return p;
  const n = NODES_BEFORE + NODE_LAST + 1;
  const px = new Float64Array(n);
  const py = new Float64Array(n);
  const pz = new Float64Array(n);
  const hd = new Float64Array(n);
  const lapIdx = (i: number) => ((i % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS;
  const o = NODES_BEFORE;
  // Forward from the start line.
  for (let i = 0; i < NODE_LAST; i++) {
    const h0 = hd[o + i]!;
    const h1 = h0 + track.curve[lapIdx(i)]! * ANG;
    const hm = (h0 + h1) / 2;
    hd[o + i + 1] = h1;
    px[o + i + 1] = px[o + i]! + SEG_M * Math.sin(hm);
    pz[o + i + 1] = pz[o + i]! - SEG_M * Math.cos(hm);
  }
  // Backward behind it (the closing straight of the lap before).
  for (let i = 0; i > -NODES_BEFORE; i--) {
    const h1 = hd[o + i]!;
    const h0 = h1 - track.curve[lapIdx(i - 1)]! * ANG;
    const hm = (h0 + h1) / 2;
    hd[o + i - 1] = h0;
    px[o + i - 1] = px[o + i]! - SEG_M * Math.sin(hm);
    pz[o + i - 1] = pz[o + i]! + SEG_M * Math.cos(hm);
  }
  for (let i = -NODES_BEFORE; i <= NODE_LAST; i++) py[o + i] = track.hill[lapIdx(i)]! * HILL_M;
  p = { track, px, py, pz, hd };
  paths.set(track, p);
  return p;
}

/** A node's index into the path arrays (clamped to the built range). */
export function nodeIndex(i: number): number {
  return Math.max(0, Math.min(NODES_BEFORE + NODE_LAST, i + NODES_BEFORE));
}

/**
 * The scene point at race distance `s` (sim units, may run past the finish) and lateral `lat` (sim units, + right),
 * `up` metres above the road: the straight line between the two nodes, plus `lat` along the straight line between their
 * right normals (exactly a ribbon's edge).
 */
export function pointAt(path: RacingPath, s: number, lat: number, up = 0): [number, number, number] {
  const f = s / RACING_SEG;
  const i = Math.floor(f);
  const k = f - i;
  const a = nodeIndex(i);
  const b = nodeIndex(i + 1);
  const ha = path.hd[a]!;
  const hb = path.hd[b]!;
  const l = lat * LAT_M;
  const rx = Math.cos(ha) + (Math.cos(hb) - Math.cos(ha)) * k;
  const rz = Math.sin(ha) + (Math.sin(hb) - Math.sin(ha)) * k;
  return [
    path.px[a]! + (path.px[b]! - path.px[a]!) * k + l * rx,
    path.py[a]! + (path.py[b]! - path.py[a]!) * k + up,
    path.pz[a]! + (path.pz[b]! - path.pz[a]!) * k + l * rz,
  ];
}

/** The road's heading at `s` (radians, interpolated between nodes). */
export function headingAt(path: RacingPath, s: number): number {
  const f = s / RACING_SEG;
  const i = Math.floor(f);
  const k = f - i;
  const a = path.hd[nodeIndex(i)]!;
  const b = path.hd[nodeIndex(i + 1)]!;
  return a + (b - a) * k;
}

/** The road's grade at `s` (rise over run). */
export function gradeAt(path: RacingPath, s: number): number {
  const i = Math.floor(s / RACING_SEG);
  return (path.py[nodeIndex(i + 1)]! - path.py[nodeIndex(i)]!) / SEG_M;
}

/* ================================ The lanes (what collides) ================================ */

export interface RacingLanes {
  /** Lateral units: the tarmac's half width, the kerb's outer edge (a wheel past it is off), the tyre wall's face. */
  road: number;
  kerb: number;
  wall: number;
}

/** A level's lanes (racingRev 4 levels carry their own; Normal's are the sim's constants). */
export function racingLanes(lv: RacingLevelSettings | null | undefined): RacingLanes {
  return lv ? { road: lv.road, kerb: lv.kerb, wall: lv.wall } : { road: RACING_ROAD_X, kerb: RACING_KERB_X, wall: RACING_WALL_X };
}

/** The drawn barrier's height (m) and its thickness behind the face (m: it stands outside the face, never over the run-off). */
export const WALL_H_M = 1.1;
export const WALL_T_M = 0.45;

/* ================================ Ribbons (shared by the view and the check) ================================ */

export interface Ribbon {
  /** Local positions (x, y, z per vertex, relative to `origin`), two vertices a node (side A then side B). */
  pos: Float32Array;
  uv: Float32Array;
  index: Uint32Array;
  origin: [number, number, number];
}

/**
 * A flat ribbon between laterals `a(i)` and `b(i)` (sim units, per node) over nodes i0 … i1, `up` m above the road;
 * vertex j × 2 is pointAt(node, a), j × 2 + 1 pointAt(node, b). `vScale` m of road is one texture repeat.
 */
export function ribbon(path: RacingPath, i0: number, i1: number, a: (i: number) => number, b: (i: number) => number, up: number, vScale: number): Ribbon {
  const n = i1 - i0;
  const origin = pointAt(path, i0 * RACING_SEG, 0);
  const pos = new Float32Array((n + 1) * 6);
  const uv = new Float32Array((n + 1) * 4);
  const index = new Uint32Array(n * 6);
  for (let j = 0; j <= n; j++) {
    const s = (i0 + j) * RACING_SEG;
    const A = pointAt(path, s, a(i0 + j), up);
    const B = pointAt(path, s, b(i0 + j), up);
    pos.set([A[0] - origin[0], A[1] - origin[1], A[2] - origin[2], B[0] - origin[0], B[1] - origin[1], B[2] - origin[2]], j * 6);
    const v = ((i0 + j) * SEG_M) / vScale;
    uv.set([0, v, 1, v], j * 4);
    if (j < n) {
      const q = j * 2;
      // Wound so the face points up whichever side is A.
      if (a(i0 + j) > b(i0 + j)) index.set([q, q + 2, q + 1, q + 1, q + 2, q + 3], j * 6);
      else index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], j * 6);
    }
  }
  return { pos, uv, index, origin };
}

/** The tyre wall on one side (+1 right, −1 left): its face at exactly `lat`, WALL_H_M tall, a top and a back. */
export function wallRibbon(path: RacingPath, i0: number, i1: number, side: 1 | -1, lat: number): Ribbon {
  const n = i1 - i0;
  const origin = pointAt(path, i0 * RACING_SEG, 0);
  const back = lat + WALL_T_M / LAT_M;
  // Per node: face bottom, face top, back top (the face is the collision plane; the top and back stand outside it).
  const pos = new Float32Array((n + 1) * 9);
  const uv = new Float32Array((n + 1) * 6);
  const index = new Uint32Array(n * 12);
  for (let j = 0; j <= n; j++) {
    const s = (i0 + j) * RACING_SEG;
    const f0 = pointAt(path, s, side * lat, 0);
    const f1 = pointAt(path, s, side * lat, WALL_H_M);
    const b1 = pointAt(path, s, side * back, WALL_H_M);
    pos.set([f0[0] - origin[0], f0[1] - origin[1], f0[2] - origin[2], f1[0] - origin[0], f1[1] - origin[1], f1[2] - origin[2], b1[0] - origin[0], b1[1] - origin[1], b1[2] - origin[2]], j * 9);
    const u = ((i0 + j) * SEG_M) / 9;
    uv.set([u, 0, u, 1, u, 1], j * 6);
    if (j < n) {
      const q = j * 3;
      const quad = (a: number, b: number, c: number, d: number) => (side > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]);
      index.set([...quad(q, q + 1, q + 3, q + 4), ...quad(q + 1, q + 2, q + 4, q + 5)], j * 12);
    }
  }
  return { pos, uv, index, origin };
}

/* ================================ The ground beyond the walls ================================ */

/** How far the ground beyond a wall reaches from the centre line at most (m). */
export const OUTFIELD_M = 90;
/** The reach's step (m). */
const REACH_STEP_M = 5;
/** Nodes this close along the road count as the same part of it (a hairpin's other leg is 25+ nodes round). */
const SELF_NODES = 6;
const GRID_M = 12;

interface NodeGrid {
  cells: Map<number, number[]>;
}
const grids = new WeakMap<RacingPath, NodeGrid>();
const cellKey = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);

function nodeGrid(path: RacingPath): NodeGrid {
  let g = grids.get(path);
  if (g) return g;
  const cells = new Map<number, number[]>();
  for (let k = 0; k < path.px.length; k++) {
    const key = cellKey(Math.floor(path.px[k]! / GRID_M), Math.floor(path.pz[k]! / GRID_M));
    let list = cells.get(key);
    if (!list) cells.set(key, (list = []));
    list.push(k - NODES_BEFORE);
  }
  g = { cells };
  grids.set(path, g);
  return g;
}

/** Whether a node of another part of the circuit (more than SELF_NODES from node i) is nearer than `r` m to (x, z). */
export function otherPartWithin(path: RacingPath, i: number, x: number, z: number, r: number): boolean {
  const { cells } = nodeGrid(path);
  const c0x = Math.floor((x - r) / GRID_M), c1x = Math.floor((x + r) / GRID_M);
  const c0z = Math.floor((z - r) / GRID_M), c1z = Math.floor((z + r) / GRID_M);
  const r2 = r * r;
  for (let cx = c0x; cx <= c1x; cx++)
    for (let cz = c0z; cz <= c1z; cz++) {
      const list = cells.get(cellKey(cx, cz));
      if (!list) continue;
      for (const j of list) {
        if (Math.abs(j - i) <= SELF_NODES) continue;
        const k = j + NODES_BEFORE;
        const dx = path.px[k]! - x;
        const dz = path.pz[k]! - z;
        if (dx * dx + dz * dz < r2) return true;
      }
    }
  return false;
}

/**
 * How far (sim lateral units from the centre line) the ground beyond the wall reaches at node `i` on a side (+1 right,
 * −1 left): out to OUTFIELD_M, but only while the ground stays nearer this part of the circuit than any other (the
 * inside of a hairpin, where an offset would fold back over the road, and lap 2 crossing near lap 1). Never less than
 * `from` (the wall's back). Ground drawn at this road's height over another part of the circuit would hide that road.
 */
export function outfieldReach(path: RacingPath, i: number, side: 1 | -1, from: number): number {
  // The ground's edge eases in and out at REACH_SLOPE_M a node where another part cuts it short (a min-filter on the
  // raw reach, so never past it): a sharp step would fold the ribbon's quad back over itself.
  const w = Math.ceil(OUTFIELD_M / REACH_SLOPE_M);
  let m = Infinity;
  for (let k = -w; k <= w; k++) {
    const j = i + k;
    if (j < -NODES_BEFORE || j > NODE_LAST) continue;
    m = Math.min(m, rawReach(path, j, side, from) * LAT_M + Math.abs(k) * REACH_SLOPE_M);
  }
  return Math.max(from, m / LAT_M);
}

/** The ground's edge eases at most this many metres a node. */
const REACH_SLOPE_M = 1.5;
const reachMemo = new WeakMap<RacingPath, Map<string, Float64Array>>();

function rawReach(path: RacingPath, i: number, side: 1 | -1, from: number): number {
  let byKey = reachMemo.get(path);
  if (!byKey) reachMemo.set(path, (byKey = new Map()));
  const key = `${side}:${from}`;
  let arr = byKey.get(key);
  if (!arr) byKey.set(key, (arr = new Float64Array(path.px.length).fill(Number.NaN)));
  const k = i + NODES_BEFORE;
  const got = arr[k]!;
  if (!Number.isNaN(got)) return got;
  const r = rawReachOf(path, i, side, from);
  arr[k] = r;
  return r;
}

function rawReachOf(path: RacingPath, i: number, side: 1 | -1, from: number): number {
  const fromM = from * LAT_M;
  // On a corner's inside the edge stops short of the centre of the turn (where an offset curve folds back): at most
  // 85 % of the tightest radius within SELF_NODES (a positive curvature turns right, so its inside is the right).
  const lapIdx = (j: number) => ((j % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS;
  let tight = 0;
  for (let j = i - SELF_NODES; j <= i + SELF_NODES; j++) {
    const c = path.track.curve[lapIdx(j)]!;
    if (Math.sign(c) === side) tight = Math.max(tight, Math.abs(c));
  }
  const cap = tight > 0 ? (0.85 * SEG_M) / (tight * ANG) : Infinity;
  const clear = (m: number) => {
    const p = pointAt(path, i * RACING_SEG, (side * m) / LAT_M);
    return !otherPartWithin(path, i, p[0], p[2], m);
  };
  let good = fromM;
  let bad = Infinity;
  for (let m = Math.ceil(fromM / REACH_STEP_M) * REACH_STEP_M; m <= OUTFIELD_M; m += REACH_STEP_M) {
    if (m > cap) {
      bad = Math.max(cap, good);
      good = Math.max(fromM, Math.min(good, cap));
      break;
    }
    if (!clear(m)) {
      bad = m;
      break;
    }
    good = m;
  }
  // Where another part stops it, the edge is found to within REACH_STEP_M / 16 (the last metre or so of the step).
  if (bad !== Infinity)
    for (let k = 0; k < 4; k++) {
      const m = (good + bad) / 2;
      if (clear(m)) good = m;
      else bad = m;
    }
  return Math.max(from, good / LAT_M);
}

/** Whether a point `latM` m out on a side of node `i` is on this part's own ground (inside its outfield reach). */
export function onOwnGround(path: RacingPath, i: number, side: 1 | -1, latM: number, from: number): boolean {
  return latM <= outfieldReach(path, Math.round(i), side, from) * LAT_M;
}

/* ================================ Corners, boards, strips ================================ */

/** Segments before a corner's start: the advisory sign (the sim's), and the 150 / 100 / 50 boards (the 2D renderer's). */
export const BOARD_SEGS: readonly [number, number, number] = [24, 16, 8];
/** The braking strip: 12 m across the road ending level with the 50 board, where braking starts. */
export const STRIP_SEGS = Math.round(12 / SEG_M);

export interface CornerFurniture {
  corner: RacingSection;
  /** The sign's speed (km/h, the sim's racingCornerAdvice). */
  kmh: number;
  /** The outside of the corner (−1 left of the road, +1 right): boards and the sign stand there, behind the wall. */
  outside: 1 | -1;
  /** Race distance (sim units) of the sign, the boards (150, 100, 50) and the strip's start and end, for each lap. */
  laps: { sign: number; boards: [number, number, number]; strip: [number, number] }[];
}

/** A state's corner furniture: every advisory sign the sim gives (racingCornerAdviceOf), on both laps. */
export function racingCornerFurniture(state: Pick<RacingState, "seed" | "rev"> & { lv?: RacingLevelSettings }): CornerFurniture[] {
  return racingCornerAdviceOf(state).map((sign) => {
    const c = sign.corner;
    const laps = [];
    for (let lap = 0; lap < RACING_LAPS; lap++) {
      const base = lap * RACING_LAP + c.start * RACING_SEG;
      const at = (segs: number) => base - segs * RACING_SEG;
      laps.push({
        sign: at(RACING_SIGN_SEGS),
        boards: [at(BOARD_SEGS[0]), at(BOARD_SEGS[1]), at(BOARD_SEGS[2])] as [number, number, number],
        strip: [at(BOARD_SEGS[2] + STRIP_SEGS), at(BOARD_SEGS[2])] as [number, number],
      });
    }
    return { corner: c, kmh: sign.kmh, outside: (c.dir > 0 ? -1 : 1) as 1 | -1, laps };
  });
}

/** Whether a lap segment lies in or near a corner (kerbs drawn, gravel on its outside): its section's own side, or 0. */
export function cornerSideAt(track: RacingTrack, seg: number): { inCorner: boolean; dir: number; hairpin: boolean } {
  const i = ((seg % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS;
  for (const c of track.corners) {
    if (i >= c.start - 10 && i < c.start + c.len + 14) return { inCorner: true, dir: c.dir, hairpin: c.kind === RACING_SEC_HAIRPIN };
  }
  return { inCorner: false, dir: 0, hairpin: false };
}

/**
 * Easy's faint racing line (display only; never Normal, Hard or Expert): out, in, out, a lateral offset led by the
 * coming curvature (the gallery's: the curvature smoothed over ±60 segments, scaled, kept 1.6 m inside the road).
 */
export function racingLineAt(track: RacingTrack, seg: number, road: number): number {
  let s = 0;
  let w = 0;
  for (let j = -60; j <= 60; j += 2) {
    const ww = Math.exp(-(j * j) / (2 * 26 * 26));
    s += track.curve[(((seg + j) % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS]! * ww;
    w += ww;
  }
  const lim = road - 1.6 / LAT_M;
  // A right-hander (+curve) takes its apex on the right: the line leads into the turn's side.
  return Math.max(-lim, Math.min(lim, (s / w) * 0.9 / LAT_M));
}

/* ================================ The car ================================ */

/**
 * The car's plan footprint (m, model frame: x right, z forward): the outer corners of what reaches furthest out (the
 * tyres, the front wing's end plates, the rear wing's end plates, the side pods). The car is drawn with its width scaled
 * (`carFit`) so its extremes at any drawn yaw are exactly ±CAR_HALF_M about a shifted centre: the whole keeps the sim's
 * collision width, as the 2D renderer's turning car does.
 */
export const CAR_FOOTPRINT: readonly (readonly [number, number])[] = (() => {
  const pts: [number, number][] = [];
  const box = (x0: number, x1: number, z0: number, z1: number) => {
    for (const x of [x0, x1]) for (const z of [z0, z1]) pts.push([x, z]), pts.push([-x, z]);
  };
  box(0.8, 1.16, 1.21, 1.89); // front tyres (r 0.34, 0.36 wide at x 0.98)
  box(0.75, 1.21, -1.73, -0.97); // rear tyres (r 0.38, 0.46 wide)
  box(0.98, 1.02, 2.65, 3.3); // front wing end plates
  box(0.755, 0.805, -2.33, -1.57); // rear wing end plates
  box(0.45, 0.995, -1.3, 0.6); // side pods
  return pts;
})();
/**
 * The front wheels' drawn steer in the race (rad): a front tyre (0.34 m radius, 0.36 m wide, centred 0.98 m out) turned
 * this far reaches 0.98 + 0.18 cos θ + 0.34 sin θ ≤ 1.21 m, inside the car's collision half-width.
 */
export const WHEEL_STEER_MAX = 0.12;
/** The front tyres' corners at a wheel steer (model frame), for the fit and the check. */
export function frontTyreCorners(steer: number): [number, number][] {
  const out: [number, number][] = [];
  const c = Math.cos(steer);
  const s = Math.sin(steer);
  for (const side of [-1, 1])
    for (const dx of [-0.18, 0.18])
      for (const dz of [-0.34, 0.34]) out.push([side * 0.98 + dx * c + dz * s, 1.55 - dx * s + dz * c]);
  return out;
}
/** The car's drawn yaw is capped here (rad; the 2D renderer's RACING_CAR_TURN_MAX), so the fit's squeeze stays small. */
export const CAR_YAW_MAX = 0.087;

/** What the fit keeps inside: the footprint and the front tyres turned either way as far as they go. */
const FIT_POINTS: readonly (readonly [number, number])[] = [...CAR_FOOTPRINT, ...frontTyreCorners(-WHEEL_STEER_MAX), ...frontTyreCorners(WHEEL_STEER_MAX)];

/** The width scale and lateral shift (m) that keep a car drawn at `yaw` exactly CAR_HALF_M each side of the sim's x. */
export function carFit(yaw: number): { k: number; shift: number } {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const ext = (k: number) => {
    let r = -Infinity;
    let l = -Infinity;
    for (const [x, z] of FIT_POINTS) {
      // The point's lateral offset when the car turns `yaw` to the right (nose right).
      const lat = k * x * c + z * s;
      r = Math.max(r, lat);
      l = Math.max(l, -lat);
    }
    return { r, l };
  };
  let lo = 0.3;
  let hi = 1.0;
  for (let it = 0; it < 40; it++) {
    const mid = (lo + hi) / 2;
    const e = ext(mid);
    if (e.r + e.l > 2 * CAR_HALF_M) hi = mid;
    else lo = mid;
  }
  const k = lo;
  const e = ext(k);
  return { k, shift: (e.l - e.r) / 2 };
}

/**
 * The car's drawn yaw for a state (display only): the front wheels' steer and, past the grip limit (the sim's balance
 * speed for the curvature), the rear stepping out into the turn; capped at CAR_YAW_MAX. Also the slide's share 0 … 1
 * (the smoke).
 */
export function carAttitude(state: Pick<RacingState, "s" | "v" | "wheel" | "steer" | "rev" | "seed"> & { lv?: RacingLevelSettings }): { yaw: number; slide: number } {
  const track = racingTrackOf(state);
  const c = track.curve[racingSegAt(Math.min(state.s, RACING_TOTAL - 1))]!;
  const over = state.v - racingBalanceSpeed(c);
  const slide = c !== 0 && over > 0 ? Math.min(1, over / 220) : 0;
  const steer = (state.rev >= 2 ? state.wheel : state.steer) / 100;
  const yaw = Math.max(-CAR_YAW_MAX, Math.min(CAR_YAW_MAX, steer * 0.05 + Math.sign(c) * slide * 0.06));
  return { yaw, slide };
}

/* ================================ The chase camera ================================ */

/** The chase camera (the gallery's round 2: a little higher, the road ahead filling the lower third). */
export const CHASE = { back: 10, up: 5.6, ahead: 11, lookUp: 0.2, fovTall: 62, fovWide: 52, near: 0.3, far: 1600 } as const;

/** The camera's vertical field of view for a canvas's aspect. */
export function chaseFov(width: number, height: number): number {
  return width / height < 0.6 ? CHASE.fovTall : CHASE.fovWide;
}

/**
 * The chase pose for a car at (s, x): behind it along the road's heading (the mean of here and 6 segments on, as the
 * gallery's), looking ahead. `heading` overrides the road's (the view's eased heading).
 */
export function chasePose(path: RacingPath, s: number, x: number, width: number, height: number, heading?: number): CameraPose {
  const p = pointAt(path, s, x);
  const h = heading ?? (headingAt(path, s) + headingAt(path, s + 6 * RACING_SEG)) / 2;
  const fx = Math.sin(h);
  const fz = -Math.cos(h);
  return {
    eye: [p[0] - fx * CHASE.back, p[1] + CHASE.up, p[2] - fz * CHASE.back],
    target: [p[0] + fx * CHASE.ahead, p[1] + CHASE.lookUp, p[2] + fz * CHASE.ahead],
    up: [0, 1, 0],
    fovY: chaseFov(width, height),
    near: CHASE.near,
    far: CHASE.far,
  };
}

/** The camera's matrices on a canvas of width × height CSS px (the 3D canvas, which may be larger than the world box). */
export function racingCamera(pose: CameraPose, width: number, height: number): CameraMatrices {
  return cameraMatrices(pose, width, height);
}

/* ================================ The finishes (display only, after the sim has ended) ================================ */

const smooth = (k: number) => {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
};
export const easeIn = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

export interface FinishPose {
  /** Race distance past the end (sim units, s may run past RACING_TOTAL) and lateral (sim units). */
  s: number;
  x: number;
  /** Extra yaw (rad, + nose right) and the front wheels' steer (rad). */
  yaw: number;
  steer: number;
  /** The car's speed (m/s) for the HUD and the smoke share (0 … 1). */
  speed: number;
  smoke: number;
  camera: CameraPose;
}

/** The win (the gallery's apex-4/5): under the flag the car slides past the line; a drone orbits from behind to the front. */
export const WIN = { dec: 26, slideEnd: 1.4, latTo: 2.2, orbitFrom: 0, orbitTo: 2.6, juiceTo: 1.6, gapAt: 0.2, bankedAt: 2.9, holdMs: 4000 } as const;
/** The loss (apex-6/7, round 3): TIME; the car rolls off to the run-off by the barrier; the camera settles behind it. */
/**
 * The loss (time out). The gallery's stop is 9 m/s² (4.4 s from 40 m/s); here it is kept within 2.4 s so RUN BANKED shows
 * inside the round's 3.5 s after the run's last tick (RACING_TIME_MS 99 s against the 95.5 s run), a faster car braking harder.
 */
export const LOSS = { minStop: 1.6, maxStop: 2.4, juiceFrom: 0.5, juiceTo: 2.9, rainFrom: 0.8, bankedAfter: 0.3, tail: 0.7 } as const;

/** The loss's stopping time (s) for a speed (m/s): the gallery's 9 m/s², kept between 1.6 and 2.4 s. */
export function lossStopTime(v0: number): number {
  return Math.max(LOSS.minStop, Math.min(LOSS.maxStop, v0 / 9));
}

/** How long the stage holds an ended run for the 3D finish to play (ms). */
export function racing3dHoldMs(state: Pick<RacingState, "finishTick" | "v">): number {
  if (state.finishTick > 0) return WIN.holdMs;
  const tS = lossStopTime(speedMs(state.v));
  return Math.round((tS + LOSS.bankedAfter + LOSS.tail) * 1000);
}

/** A scene point's lateral place (sim units, + right) by the nearest centre-line node within ±60 nodes of `s`. */
export function lateralOf(path: RacingPath, s: number, q: Vec3): number {
  const i0 = Math.round(s / RACING_SEG);
  let best = Infinity;
  let lat = 0;
  for (let i = i0 - 60; i <= i0 + 60; i++) {
    const c = pointAt(path, i * RACING_SEG, 0);
    const d = (q[0] - c[0]) ** 2 + (q[2] - c[2]) ** 2;
    if (d < best) {
      best = d;
      const h = headingAt(path, i * RACING_SEG);
      lat = ((q[0] - c[0]) * Math.cos(h) + (q[2] - c[2]) * Math.sin(h)) / LAT_M;
    }
  }
  return lat;
}

/** Pulls a camera eye in towards its target until it stands inside the tyre walls (1 m in), so no wall comes between. */
export function eyeInside(path: RacingPath, s: number, eye: Vec3, target: Vec3, wall: number): Vec3 {
  const limit = wall - 1 / LAT_M;
  if (Math.abs(lateralOf(path, s, eye)) <= limit) return eye;
  let lo = 0;
  let hi = 1;
  for (let it = 0; it < 14; it++) {
    const k = (lo + hi) / 2;
    const e: Vec3 = [target[0] + (eye[0] - target[0]) * k, eye[1], target[2] + (eye[2] - target[2]) * k];
    if (Math.abs(lateralOf(path, s, e)) <= limit) lo = k;
    else hi = k;
  }
  return [target[0] + (eye[0] - target[0]) * lo, eye[1], target[2] + (eye[2] - target[2]) * lo];
}

export function winPose(path: RacingPath, end: Pick<RacingState, "s" | "x" | "v">, t: number, width: number, height: number, lanes?: RacingLanes): FinishPose {
  const v0 = Math.max(8, speedMs(end.v));
  const tStop = v0 / WIN.dec;
  const tt = Math.min(t, tStop);
  const d = v0 * tt - 0.5 * WIN.dec * tt * tt;
  const s = end.s + d / S_M;
  const x = end.x + (WIN.latTo / LAT_M - end.x) * easeIn(t, 0, 3.0);
  const yaw = 0.55 * easeIn(t, 0, WIN.slideEnd);
  const speed = Math.max(0, v0 - WIN.dec * t);
  const p = pointAt(path, s, x);
  const h = headingAt(path, s);
  const k = easeIn(t, WIN.orbitFrom, WIN.orbitTo);
  const ang = Math.PI + k * Math.PI * 0.92;
  const r = 8.5 + 2 * k;
  const base = h;
  const orbit: Vec3 = [p[0] + Math.sin(base + ang) * r, p[1] + 2.7 + 1.5 * Math.sin(k * Math.PI) + k * 0.4, p[2] - Math.cos(base + ang) * r];
  // On a narrow or bending stretch the orbit would pass behind a tyre wall: the drone stays inside them.
  const eye = lanes ? eyeInside(path, s, orbit, [p[0], p[1] + 0.8, p[2]], lanes.wall) : orbit;
  return {
    s,
    x,
    yaw,
    steer: 0.35 * easeIn(t, 0, 0.5),
    speed,
    smoke: 0.45 * Math.max(0, Math.min(1, (tStop - t) / 1.6)) * easeIn(t, 0, 0.3),
    camera: { eye, target: [p[0], p[1] + 0.8, p[2]], up: [0, 1, 0], fovY: chaseFov(width, height), near: CHASE.near, far: CHASE.far },
  };
}

export function lossPose(path: RacingPath, end: Pick<RacingState, "s" | "x" | "v">, lanes: RacingLanes, t: number, width: number, height: number): FinishPose {
  const v0 = speedMs(end.v);
  const tS = lossStopTime(v0);
  const dec = v0 / tS;
  const tt = Math.min(t, tS);
  const d = v0 * tt - 0.5 * dec * tt * tt;
  const s = end.s + d / S_M;
  // Off to the nearer side, stopping on the run-off with its flank 0.3 m from the barrier's face.
  const side = end.x >= 0 ? 1 : -1;
  const stopX = side * (lanes.wall - RACING_CAR_HALF - 0.3 / LAT_M);
  const x = end.x + (stopX - end.x) * easeIn(t, 0.4, tS);
  const yaw = side * (0.25 * easeIn(t, 0.4, tS * 0.7) - 0.15 * easeIn(t, tS * 0.7, tS));
  const p = pointAt(path, s, x);
  const h = headingAt(path, end.s);
  const fx = Math.sin(h);
  const fz = -Math.cos(h);
  // The camera stops following and settles close behind and beside the car, its rain light in view.
  const hold = easeIn(t, 0.3, 2.6);
  const f = pointAt(path, s, end.x + (x - end.x) * 0.4 * hold);
  const follow: Vec3 = [f[0] - fx * 9.6, f[1] + 5.6, f[2] - fz * 9.6];
  const cy = Math.cos(h + yaw);
  const sy = Math.sin(h + yaw);
  const rx = Math.cos(h);
  const rz = Math.sin(h);
  const close: Vec3 = [p[0] - sy * 7.2 - side * rx * 1.2, p[1] + 2.6, p[2] + cy * 7.2 - side * rz * 1.2];
  const eye: Vec3 = [follow[0] + (close[0] - follow[0]) * hold, follow[1] + (close[1] - follow[1]) * hold, follow[2] + (close[2] - follow[2]) * hold];
  return {
    s,
    x,
    yaw,
    steer: -side * 0.3 * (easeIn(t, 0.3, 1.2) - easeIn(t, 2.6, 4)),
    speed: Math.max(0, v0 - dec * t),
    smoke: 0,
    camera: { eye, target: [p[0], p[1] + 0.6, p[2]], up: [0, 1, 0], fovY: chaseFov(width, height), near: CHASE.near, far: CHASE.far },
  };
}

/** The loss's rain light: off until it starts, then a bright blink and a low glow (never dark), 2.6 times a second. */
export function rainLight(t: number): number {
  if (t <= LOSS.rainFrom) return 0;
  return Math.floor(t * 2.6) % 2 === 0 ? 1 : 0.32;
}

/* ================================ Time and distance, as the chips write them ================================ */

/** A race time (ticks) as m:ss.s. */
export function lapClock(ticks: number): string {
  const tenths = Math.max(0, Math.round(ticks / 6));
  const m = Math.floor(tenths / 600);
  const sec = (tenths % 600) / 10;
  return `${m}:${sec.toFixed(1).padStart(4, "0")}`;
}

/** A gap (ticks) as −0.34 / +0.12 (a real minus sign). */
export function gapText(ticks: number): string {
  const v = Math.abs(ticks) / 60;
  return `${ticks < 0 ? "\u2212" : "+"}${v.toFixed(2)}`;
}

/** The distance driven (m) for the RUN BANKED line. */
export function distanceM(s: number): number {
  return Math.round(Math.min(s, RACING_TOTAL) * S_M);
}

export { RACING_LAP, RACING_TOTAL };
