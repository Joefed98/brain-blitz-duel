/**
 * Apex racingRev 6's flat view (looks build, December 2026; display only): the signed low chase camera and the three
 * circuits for a phone without the 3D view, and for reduced motion. The road, its walls and the other road are drawn
 * along the sim's own circuit through the 3D view's camera (racing3dLayout.ts, racing6Layout.ts: no three.js in either);
 * the car, the rivals, the sky and the trees are pictures of the 3D view's own (scripts/shots/flat-cuts/racing.ts), one
 * sheet a circuit.
 *
 * Bounds rule: every edge a car meets (kerb, wall, divider) is the sim's lateral through the same projection, and the
 * car's picture is as wide across its rear tyres as the sim's car at its own place on the road.
 */
import { drawGhostFigure, drawGhostTag, type CourseGhostView } from "./courseGhosts.renderer";
import { flatSheet, drawCut, type FlatCut } from "./flatSheet";
import { RACING_CAR_MARKS, RACING_FLAT, RACING_FLAT_URL } from "./racingFlat.data";
import {
  RACING_CAR_HALF, RACING_LAP, RACING_LAP_SEGS, RACING_LAPS, RACING_SEG, RACING_V6_TRIAL, racingAltMouth, racingAltOf, racingAltZone, racingCircuitOf, racingLightsOn, racingTrackOf, type RacingState,
} from "./racing";
import {
  cornerSideAt, headingAt, LAT_M, onOwnGround, otherPartWithin, outfieldReach, pointAt, racingCamera, racingCornerFurniture, racingLanes, racingLineAt, racingPath, S_M, SEG_M, speedMs, type RacingPath,
} from "@/lib/three/games/racing3dLayout";
import { CAR6_SCALE, CAR6_YAW_MAX, car6Attitude, chase6Pose, RACING6_LINE, RACING6_SQUARES } from "@/lib/three/games/racing6Layout";
import { project, type CameraMatrices } from "@/lib/three/projection";
import type { CarPaint } from "./skins/racing.skins";

type Ctx = CanvasRenderingContext2D;
type RGB = readonly [number, number, number];
export interface FlatRival {
  s: number;
  x: number;
  alpha: number;
  /** The signed finishes' blue car is smaller than a player's; 1 in play. */
  size?: number;
  /** Its owner's bought paint, or none. */
  paint?: CarPaint | null;
  /** Another player in a live race: their colour on the road under them, and their name. */
  live?: CourseGhostView;
  /** A ranked race's opponent: the car washed in their colour and see-through, with no shadow. */
  ghost?: CourseGhostView;
}
export interface Flat6View {
  /** The whole play area in world units: its size, and where the world's box starts in it. */
  w: number;
  h: number;
  ox: number;
  oy: number;
}
export interface Flat6Out {
  /** The player's car on the screen: its middle, the ground under it, its width; and the horizon's row. */
  carX: number;
  carY: number;
  carW: number;
  horizon: number;
  /** Where each rival's name goes. */
  tags: { x: number; y: number }[];
}

/* ------------------------------------------------------------------ the three places */

const NAMES = ["park", "harbour", "ridge"] as const;
interface Look {
  fog: RGB;
  near: number;
  far: number;
  /** Ground past the wall, inside it, what lies below everything; the road, its verge, the gravel, the other road. */
  out: readonly [RGB, RGB];
  base: RGB;
  road: RGB;
  apron: RGB;
  gravel: RGB;
  lane: RGB;
  joint: RGB;
  line: RGB;
  amber: RGB;
  red: RGB;
  white: RGB;
  gold: RGB;
  navy: RGB;
  shadow: string;
  /** Which way the car's shadow falls (car widths across, back). */
  cast: readonly [number, number];
}
const LOOK: readonly Look[] = [
  { fog: [222, 142, 106], near: 60, far: 520, out: [[132, 108, 48], [112, 96, 40]], base: [104, 86, 48], road: [112, 76, 84], apron: [96, 66, 76], gravel: [226, 146, 106], lane: [236, 148, 108], joint: [178, 98, 68], line: [250, 214, 190], amber: [244, 146, 44], red: [196, 24, 38], white: [248, 214, 196], gold: [214, 140, 44], navy: [34, 28, 84], shadow: "48,18,58", cast: [0.12, 0.1] },
  { fog: [185, 216, 234], near: 90, far: 620, out: [[150, 160, 172], [138, 148, 160]], base: [44, 118, 158], road: [96, 104, 119], apron: [110, 118, 132], gravel: [182, 178, 166], lane: [216, 206, 184], joint: [164, 154, 134], line: [240, 240, 236], amber: [244, 174, 58], red: [208, 34, 50], white: [246, 242, 234], gold: [222, 172, 72], navy: [28, 48, 104], shadow: "18,28,60", cast: [0.2, 0.05] },
  { fog: [62, 64, 118], near: 60, far: 460, out: [[42, 52, 70], [34, 43, 60]], base: [30, 38, 58], road: [90, 88, 118], apron: [76, 76, 104], gravel: [96, 94, 118], lane: [186, 172, 190], joint: [142, 128, 150], line: [218, 214, 230], amber: [250, 170, 92], red: [176, 26, 50], white: [214, 208, 224], gold: [206, 152, 66], navy: [22, 32, 84], shadow: "10,10,36", cast: [-0.12, 0.08] },
];
const FOGS = 28;
const tones = new Map<string, string[]>();
/** The last tones looked up for a colour, by the colour itself: a frame asks for the same few over and over. */
const toneOf = new WeakMap<RGB, { place: number; k: number; t: string[] }>();
/** A colour by how far into the haze it lies. */
function tone(place: number, c: RGB, d: number, k = 1): string {
  const L = LOOK[place]!, u = Math.max(0, Math.min(1, (d - L.near) / (L.far - L.near))), had = toneOf.get(c);
  if (had && had.place === place && had.k === k) return had.t[Math.round(u * FOGS)]!;
  const key = `${place}|${c[0]},${c[1]},${c[2]}|${k}`;
  let t = tones.get(key);
  if (!t) {
    const f = LOOK[place]!.fog;
    t = Array.from({ length: FOGS + 1 }, (_, i) => `rgb(${c.map((v, j) => Math.round(Math.min(255, v * k) + (f[j]! - Math.min(255, v * k)) * (i / FOGS))).join(",")})`);
    if (tones.size > 700) tones.clear();
    tones.set(key, t);
  }
  toneOf.set(c, { place, k, t });
  return t[Math.round(u * FOGS)]!;
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lapSeg = (i: number): number => ((i % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS;
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** A steady random number for a pair of whole numbers, 0…1. */
function dice(a: number, b: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const U = (m: number): number => m / LAT_M;

/* ------------------------------------------------------------------ small painted tiles */

function tile(w: number, h: number, paint: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  paint(g);
  // Read back once: a tile stays pixels, never the hundreds of strokes that made it replayed at every draw.
  g.putImageData(g.getImageData(0, 0, w, h), 0, 0);
  return c;
}
const tiles = new Map<string, HTMLCanvasElement>();
const tileOf = (key: string, make: () => HTMLCanvasElement): HTMLCanvasElement => tiles.get(key) ?? (tiles.set(key, make()), tiles.get(key)!);
const crowdTile = () => tileOf("crowd", () => tile(192, 96, (g) => {
  const shirts = ["#C8102E", "#E9EDF6", "#1B3F9C", "#D8A63C", "#39415A", "#C8102E", "#2D7D74"], skin = ["#8A5A3C", "#E2B190", "#C98F68", "#5B3A28", "#F0C5A4"]; // design-lint-ignore: game art (crowd)
  g.fillStyle = "#3D4162"; // design-lint-ignore: game art (stand)
  g.fillRect(0, 0, 192, 96);
  for (let r = 0; r < 8; r++) for (let i = 0; i < 24; i++) {
    if (dice(r, i) < 0.08) continue;
    const x = i * 8 + (r & 1) * 4, y = r * 12 + 2;
    g.fillStyle = shirts[Math.floor(dice(r + 20, i) * 7)]!;
    g.fillRect(x, y + 4, 6.5, 7);
    g.fillStyle = skin[Math.floor(dice(r + 40, i) * 5)]!;
    g.beginPath();
    g.arc(x + 3.2, y + 2.6, 2.3, 0, 7);
    g.fill();
  }
}));
const pitTile = () => tileOf("pits", () => tile(256, 64, (g) => {
  g.fillStyle = "#F1E8D8"; // design-lint-ignore: game art (pits)
  g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 8; i++) for (const [c, x, y, w, h] of [["#1B2443", 4, 26, 24, 38], ["#D79A5C", 5.5, 28, 21, 36], ["#C8102E", 0, 19, 32, 3.5], ["#41548A", 2, 3, 28, 12]] as const) { // design-lint-ignore: game art (pits)
    g.fillStyle = c;
    g.fillRect(i * 32 + x, y, w, h);
  }
}));

/* ------------------------------------------------------------------ a circuit's own things, worked out once */

interface Tree {
  i: number;
  x: number;
  h: number;
  kind: number;
}
interface Stack {
  i: number;
  x: number;
  n: number;
  colours: readonly number[];
}
interface Lane {
  side: 1 | -1;
  zone: (i: number) => 0 | 1 | 2;
  a: number;
  b: number;
  c: number;
}
interface Course {
  key: string;
  path: RacingPath;
  place: number;
  road: number;
  kerb: number;
  wall: number;
  lane: Lane | null;
  sea: 1 | -1;
  aids: number;
  line: Float32Array;
  corner: Int8Array;
  trees: Map<number, Tree[]>;
  stacks: Map<number, Stack[]>;
  reach: Map<number, number>;
  posts: { i: number; x: number; kind: "board" | "sign"; v: number }[];
}
let kept: Course | null = null;
function courseOf(state: Readonly<RacingState>): Course {
  const track = racingTrackOf(state), key = `${state.seed}|${state.rev}|${JSON.stringify(state.lv ?? null)}`;
  if (kept?.key === key) return kept;
  const L = racingLanes(state.lv), place = racingCircuitOf(state.seed), path = racingPath(track), plan = racingAltOf(state), mouth = racingAltMouth(state);
  const road = L.road * LAT_M, kerb = L.kerb * LAT_M, wall = L.wall * LAT_M, aids = state.lv ? state.lv.aids : 1;
  const line = new Float32Array(RACING_LAP_SEGS), corner = new Int8Array(RACING_LAP_SEGS);
  for (let i = 0; i < RACING_LAP_SEGS; i++) {
    line[i] = racingLineAt(track, i, L.road) * LAT_M;
    const c = cornerSideAt(track, i);
    corner[i] = c.inCorner ? c.dir || 2 : 0;
  }
  const posts: Course["posts"] = [];
  for (const f of racingCornerFurniture(state)) for (const lap of f.laps) {
    if (aids >= 1) lap.boards.forEach((s, k) => posts.push({ i: s / RACING_SEG, x: f.outside * (wall + 1.25), kind: "board", v: 3 - k }));
    posts.push({ i: lap.sign / RACING_SEG, x: f.outside * (wall + 1.25), kind: "sign", v: f.kmh });
  }
  const lane: Lane | null = plan ? { side: plan.side as 1 | -1, zone: (i) => racingAltZone(plan, mouth, lapSeg(i)), a: kerb, b: kerb + RACING_V6_TRIAL.divider * LAT_M, c: wall } : null;
  if (lane && aids >= 1) for (let lap = 0; lap < RACING_LAPS; lap++) for (let i = 0; i < RACING_LAP_SEGS; i++) if (lane.zone(i) === 1 && lane.zone(i - 1) === 0) posts.push({ i: lap * RACING_LAP_SEGS + i - 2, x: -(wall + 1.15), kind: "board", v: 2 });
  return (kept = { key, path, place, road, kerb, wall, lane, sea: path.winding > 0 ? -1 : 1, aids, line, corner, trees: new Map(), stacks: new Map(), reach: new Map(), posts });
}
function reachOf(c: Course, i: number, side: 1 | -1): number {
  const k = lapSeg(i) * 2 + (side > 0 ? 1 : 0), had = c.reach.get(k);
  if (had !== undefined) return had;
  const w = c.wall + 0.45, r = outfieldReach(c.path, lapSeg(i), side, U(w)) * LAT_M, v = Math.min(150, c.place === 1 && side === c.sea ? Math.min(r, w + 34) : r);
  c.reach.set(k, v);
  return v;
}
const CHUNK = 24;
const startOf = (i: number): boolean => lapSeg(i) < 46 || lapSeg(i) > RACING_LAP_SEGS - 40;
function clear(c: Course, i: number, x: number, r: number): boolean {
  const p = pointAt(c.path, i * RACING_SEG, U(x));
  for (let j = Math.floor(i) - 8; j <= i + 8; j++) {
    const q = pointAt(c.path, j * RACING_SEG, 0);
    if ((q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 < r * r) return false;
  }
  return !otherPartWithin(c.path, Math.round(i), p[0], p[2], r);
}
/** The trees of one piece of the lap, on its own ground and clear of every road. */
function treesOf(c: Course, chunk: number): Tree[] {
  const had = c.trees.get(chunk);
  if (had) return had;
  const out: Tree[] = [], want = c.place === 0 ? 30 : 22, from = c.wall + (c.place === 0 ? 5.5 : 6);
  for (let t = 0; t < want * 3 && out.length < want; t++) {
    const R = (n: number) => dice(chunk * 131 + t, n + 60), i = (chunk + R(1)) * CHUNK, side = R(2) < 0.5 ? -1 : 1, d = from + R(3) ** 1.6 * 74;
    if (startOf(Math.round(i)) && d < c.wall + 17) continue;
    if (c.lane && c.lane.side === side && c.lane.zone(Math.round(i)) > 0 && d < (c.place === 2 ? 80 : c.wall + 6)) continue;
    if (d + 3 > reachOf(c, Math.round(i), side) || !clear(c, i, side * d, c.wall + 4.6)) continue;
    out.push({ i, x: side * d, h: c.place === 0 ? 8 + R(4) * 8 : 5 + R(4) * 7, kind: Math.floor(R(5) * (c.place === 0 ? 4 : 2)) });
  }
  c.trees.set(chunk, out);
  return out;
}
/** Harbour Run's containers behind the walls of one piece of the lap. */
function stacksOf(c: Course, chunk: number): Stack[] {
  const had = c.stacks.get(chunk);
  if (had) return had;
  const out: Stack[] = [];
  for (let i = chunk * CHUNK + 3; i < (chunk + 1) * CHUNK - 2; i += 7) for (const side of [1, -1] as const) {
    if (startOf(i)) continue;
    const rows = side === c.sea ? 1 : 3;
    for (let r = 0; r < rows; r++) {
      const x = c.wall + 3.6 + r * 2.75 + (side === c.sea ? 1 : 0), R = (n: number) => dice(i * 7 + r, n + side * 13);
      if (R(1) < (r === 0 ? 0.3 : 0.12) || x + 3 > reachOf(c, i, side) || !clear(c, i, side * x, c.wall + 2.2)) continue;
      const n = 1 + Math.floor(R(2) * (r === 0 ? 2.4 : 4));
      out.push({ i, x: side * x, n, colours: Array.from({ length: n }, (_, l) => Math.floor(R(3 + l) * 8)) });
    }
  }
  c.stacks.set(chunk, out);
  return out;
}
const BOXES: readonly RGB[] = [[181, 64, 46], [31, 95, 143], [216, 212, 200], [201, 138, 43], [45, 125, 116], [38, 55, 95], [140, 49, 64], [109, 127, 141]];

/* ------------------------------------------------------------------ the picture */

/** A cross-section of the circuit ready to project: any point (x metres right, y metres up) of it is a sum. */
interface Row {
  i: number;
  c: readonly [number, number, number];
  n: readonly [number, number, number];
}
const sheetOf = (place: number): HTMLCanvasElement | null => flatSheet(RACING_FLAT_URL[NAMES[place]!]);
/** Asks for a circuit's pictures ahead of the lights. */
export const loadRacingFlat = (seed: number): void => void sheetOf(racingCircuitOf(seed));

/** Each circuit's still backdrop beside the capped world on the computer layout, kept by size. */
let behindWorld: { key: string; c: HTMLCanvasElement } | null = null;
/** The dealt circuit's sky over its own ground, standing still: `w` by `h` px, its horizon `horizon` px down. */
export function racing6Backdrop(place: number, w: number, h: number, horizon: number): HTMLCanvasElement | null {
  const img = sheetOf(place), L = LOOK[place]!, key = `${place}|${w}x${h}|${horizon.toFixed(1)}|${img ? 1 : 0}`;
  if (behindWorld?.key === key) return behindWorld.c;
  if (typeof document === "undefined" || w < 1 || h < 1) return null;
  const [r, g0, b] = L.fog;
  const c = tile(w, h, (g) => {
    g.fillStyle = `rgb(${r},${g0},${b})`;
    g.fillRect(0, 0, w, h);
    if (img) {
      const [sx, sy, sw, sh, , ay] = (RACING_FLAT[NAMES[place]!] as Record<string, FlatCut>)["sky"]! as unknown as readonly [number, number, number, number, number, number];
      // The strip's own top row runs on up; its foot goes under the ground.
      const k = Math.max(w / (sw * 0.45), horizon / ay), cut = Math.min(sw, w / k);
      g.drawImage(img, sx + sw * 0.1, sy + 0.5, cut, sh - 1, 0, horizon - ay * k, w, sh * k);
    }
    const q = g.createLinearGradient(0, horizon, 0, h);
    q.addColorStop(0, tone(place, L.out[0], 300));
    q.addColorStop(0.3, tone(place, L.out[0], 40));
    q.addColorStop(1, tone(place, L.out[1], 0));
    g.fillStyle = q;
    g.fillRect(0, horizon, w, h - horizon);
  });
  behindWorld = { key, c };
  return c;
}
let kick = 0, kickTick = -1;
/** The camera this frame, as the 3D view's (racing6View.ts), without its small easings. */
export function flat6Camera(state: Readonly<RacingState>, w: number, h: number, over = false, still = false): CameraMatrices {
  const c = courseOf(state), i = Math.floor(state.s / RACING_SEG), L = c.lane;
  let dip = 0, mid = state.x;
  if (c.place === 2 && L && Math.sign(state.x) === L.side && Math.abs(state.x) * LAT_M > c.kerb) {
    let n = 0;
    for (let k = -3; k < 9; k++) if (L.zone(i + k) === 2) n++;
    dip = smooth(0, 12, n);
    mid = U(L.side * ((L.b + L.c) / 2));
  }
  if (state.tick < kickTick || state.tick > kickTick + 90) kick = 0;
  const want = !over && state.push ? 1 : 0;
  for (let t = Math.max(0, Math.min(12, state.tick - kickTick)); t > 0; t--) kick += (want - kick) * (want ? 0.14 : 0.045);
  kickTick = state.tick;
  if (still) kick = 0;
  return racingCamera(chase6Pose(c.path, state.s, state.x, w, h, { heading: (headingAt(c.path, state.s) + headingAt(c.path, state.s + 6 * RACING_SEG)) / 2, dip, dipX: mid, kick, turn: c.place === 2 ? -0.4 * (1 - dip) : 0 }), w, h);
}

/** How far behind the car's middle its rear tyres are at their widest on the screen (m). */
const REAR6 = 2.3;
export interface Flat6Car {
  /** Which of the car's five pictures (0 turned full left … 4 full right), its anchor on the screen, px to a metre there. */
  pic: number;
  x: number;
  y: number;
  k: number;
  yaw: number;
  /** Where the picture's edge is on a side (the outside of its rear tyre), and how far back that tyre is (m). */
  edge: (side: 1 | -1) => { x: number; back: number };
}
/**
 * The player's car on the screen: the picture nearest to how it is turned, as wide as the sim's car is where its rear
 * tyres stand, and between the same two edges.
 */
export function flat6Car(state: Readonly<RacingState>, cam: CameraMatrices, over = false): Flat6Car {
  const c = courseOf(state), h = headingAt(c.path, state.s), eye = cam.pose.eye, look = Math.atan2(cam.pose.target[0] - eye[0], -(cam.pose.target[2] - eye[2]));
  const yaw = over ? 0 : car6Attitude(state as RacingState).yaw, lean = Math.atan2(Math.sin(h - look), Math.cos(h - look)), pic = Math.round((Math.max(-1, Math.min(1, (yaw + lean) / CAR6_YAW_MAX)) + 1) * 2);
  const o = pointAt(c.path, state.s, state.x), at = (across: number, back: number) => project(cam, [o[0] + Math.cos(h) * across - Math.sin(h) * back, o[1], o[2] + Math.sin(h) * across + Math.cos(h) * back]);
  const cut = (RACING_FLAT[NAMES[c.place]!] as Record<string, FlatCut>)[`car${pic}`]!, half = RACING_CAR_HALF * LAT_M, L = at(-half, REAR6).x, R = at(half, REAR6).x, q = (R - L) / cut[2]!;
  return { pic, x: L + cut[4]! * q, y: at(0, 0).y, k: q * cut[6]!, yaw, edge: (side) => ({ x: side < 0 ? L : L + cut[2]! * q, back: REAR6 }) };
}

/**
 * Paints the world under the marks into `g` (its units are the play area's, origin at its corner); null until the
 * circuit's pictures have arrived. `coarse` is a slow phone's: fewer cross-sections, no grain.
 */
export function drawRacing6Flat(g: Ctx, state: Readonly<RacingState>, v: Flat6View, rivals: readonly FlatRival[], o: { over: boolean; coarse: boolean; still?: boolean; paint?: CarPaint | null }): Flat6Out | null {
  const course = courseOf(state), { place, path, road, kerb, wall, lane } = course, img = sheetOf(place);
  if (!img || typeof document === "undefined") return null;
  const CUT = RACING_FLAT[NAMES[place]!] as Record<string, FlatCut>, L = LOOK[place]!, W = v.w, H = v.h, cam = flat6Camera(state, W, H, o.over, o.still), m = cam.viewProj, eye = cam.pose.eye;
  const T = (c: RGB, d: number, k = 1) => tone(place, c, d, k);
  const clip = (p: readonly number[]): [number, number, number] => [m[0]! * p[0]! + m[4]! * p[1]! + m[8]! * p[2]! + m[12]!, m[1]! * p[0]! + m[5]! * p[1]! + m[9]! * p[2]! + m[13]!, m[3]! * p[0]! + m[7]! * p[1]! + m[11]! * p[2]! + m[15]!];
  const nodes = new Map<number, Row>();
  const nodeRow = (i: number): Row => {
    let r = nodes.get(i);
    if (!r) {
      const a = clip(pointAt(path, i * RACING_SEG, 0)), b = clip(pointAt(path, i * RACING_SEG, U(1)));
      nodes.set(i, (r = { i, c: a, n: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] }));
    }
    return r;
  };
  /** Between two of the path's nodes a cross-section is the straight blend of theirs (pointAt), so only the nodes are worked out. */
  const rowAt = (i: number): Row => {
    const f = Math.floor(i), a = nodeRow(f), t = i - f;
    if (t === 0) return a;
    const b = nodeRow(f + 1), { c, n } = a, C = b.c, N = b.n;
    return { i, c: [c[0] + (C[0] - c[0]) * t, c[1] + (C[1] - c[1]) * t, c[2] + (C[2] - c[2]) * t], n: [n[0] + (N[0] - n[0]) * t, n[1] + (N[1] - n[1]) * t, n[2] + (N[2] - n[2]) * t] };
  };
  const NEAR = 0.7;
  /** A point of a row on the screen; its third part is how far off it is (below NEAR: behind the lens). */
  const at = (r: Row, x: number, y = 0): [number, number, number] => {
    const w = r.c[2] + x * r.n[2] + y * m[7]!, q = Math.max(0.05, w);
    return [(((r.c[0] + x * r.n[0] + y * m[4]!) / q + 1) / 2) * W, ((1 - (r.c[1] + x * r.n[1] + y * m[5]!) / q) / 2) * H, w];
  };
  /** Screen px to a metre across the road at a row. */
  const ppm = (r: Row, x = 0): number => (Math.abs(m[0]! * Math.cos(cam0) + m[8]! * Math.sin(cam0)) * W) / 2 / Math.max(0.05, r.c[2] + x * r.n[2]);
  const cam0 = Math.atan2(cam.pose.target[0] - eye[0], -(cam.pose.target[2] - eye[2]));
  const raw = (r: Row, x: number, y = 0): [number, number, number] => [r.c[0] + x * r.n[0] + y * m[4]!, r.c[1] + x * r.n[1] + y * m[5]!, r.c[2] + x * r.n[2] + y * m[7]!];
  /** A shape that reaches behind the lens, cut off just in front of it. */
  const poly = (pts: readonly (readonly [number, number, number])[], fill: string) => {
    const cut: (readonly [number, number, number])[] = [];
    pts.forEach((a, k) => {
      const b = pts[(k + 1) % pts.length]!, t = (0.25 - a[2]) / (b[2] - a[2]);
      if (a[2] >= 0.25) cut.push(a);
      if (a[2] >= 0.25 !== b[2] >= 0.25) cut.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), 0.25]);
    });
    if (cut.length < 3) return;
    g.fillStyle = fill;
    g.beginPath();
    cut.forEach(([x, y, w], k) => (k ? g.lineTo(((x / w + 1) / 2) * W, ((1 - y / w) / 2) * H) : g.moveTo(((x / w + 1) / 2) * W, ((1 - y / w) / 2) * H)));
    g.fill();
  };
  /** The ink of the shape now open (`along`): pieces of one ink that follow on are laid in one fill. */
  let inked: string | null = null;
  const quad = (a: Row, b: Row, x0: number, x1: number, X0: number, X1: number, fill: string, y0 = 0, y1 = 0, join = false) => {
    const p = at(a, x0, y0), q = at(a, x1, y1), r = at(b, X1, y1), s = at(b, X0, y0);
    if (p[2] < NEAR || q[2] < NEAR || r[2] < NEAR || s[2] < NEAR) return flush(), void poly([raw(a, x0, y0), raw(a, x1, y1), raw(b, X1, y1), raw(b, X0, y0)], fill);
    if ((p[0] < -4 && q[0] < -4 && r[0] < -4 && s[0] < -4) || (p[0] > W + 4 && q[0] > W + 4 && r[0] > W + 4 && s[0] > W + 4)) return;
    if (!join || inked !== fill) {
      flush();
      g.fillStyle = fill;
      g.beginPath();
    }
    g.moveTo(p[0], p[1]);
    g.lineTo(q[0], q[1]);
    g.lineTo(r[0], r[1]);
    g.lineTo(s[0], s[1]);
    if (join) inked = fill;
    else g.fill();
  };
  const flush = (): void => {
    if (inked) g.fill();
    inked = null;
  };

  /* The sky and the far hills, a strip at a time round the picture. */
  const sky = CUT["sky"]!, f = sky[6]!, dir = (az: number, e: number) => project(cam, [eye[0] + Math.sin(az) * 1000, eye[1] + Math.tan(e) * 1000, eye[2] - Math.cos(az) * 1000]);
  const horizon = dir(cam0, 0).y, full = Math.PI * 2, step = o.coarse ? 0.2 : 0.1, upA = sky[5]! / f, downA = (sky[3]! - sky[5]!) / f;
  g.fillStyle = T(L.out[0], 9e9);
  g.fillRect(0, 0, W, H);
  g.imageSmoothingQuality = "low";
  for (let az = Math.floor((cam0 - 1.2) / step) * step; az < cam0 + 1.2; az += step) {
    if (Math.abs(az + step / 2 - cam0) > 1.25) continue;
    const a = dir(az, 0), b = dir(az + step, 0);
    if (b.x < -2 || a.x > W + 2 || a.depth > 1 || b.x <= a.x) continue;
    const u = (((az % full) + full) % full) / full, sx = sky[0]! + Math.min(sky[2]! - step * f, u * sky[2]!);
    // In bands, each at its own height: a flat picture of the sky stretches towards its top.
    for (let n = 0, e1 = -downA; n < 5; n++) {
      const e0 = e1, y0 = dir(az + step / 2, e0).y;
      e1 = -downA + ((n + 1) / 5) * (upA + downA);
      const y1 = dir(az + step / 2, e1).y;
      if (y0 < 0) break;
      g.drawImage(img, sx, sky[1]! + (upA - e1) * f + (n === 4 ? 0.5 : 0), step * f, (e1 - e0) * f - (n === 0 || n === 4 ? 0.5 : 0), a.x, y1 - 0.4, b.x - a.x + 0.8, y0 - y1 + 0.8);
    }
  }
  /* What lies below everything: far ground, or the sea. */
  {
    const q = g.createLinearGradient(0, horizon + 2, 0, horizon + H * 0.25);
    q.addColorStop(0, T(L.base, place === 1 ? 420 : 380));
    q.addColorStop(1, T(L.base, 0));
    const from = horizon + (place === 1 ? 2 : 6), even = Math.ceil(horizon + H * 0.25);
    g.fillStyle = q;
    g.fillRect(0, from, W, even - from);
    g.fillStyle = T(L.base, 0);
    g.fillRect(0, even, W, H);
    if (!o.coarse && place === 1) {
      g.fillStyle = "rgba(230,246,255,0.35)";
      for (let i = 0; i < 46; i++) {
        const t = dice(i, 5) ** 1.8, y = horizon + 4 + t * H * 0.2, x = (((dice(i, 6) - cam0 * 0.9) % 1) + 1) % 1;
        g.fillRect(x * (W + 80) - 40, y, 8 + 46 * t, 0.7 + 1.6 * t);
      }
    }
  }

  /* The circuit's cross-sections, nearest first. */
  const here = state.s / RACING_SEG, rows: Row[] = [];
  {
    let a = rowAt(Math.floor(here) - 6), k = Math.floor(here) - 5;
    for (; k < here + 6; k++) {
      const b = rowAt(k);
      if (b.c[2] > NEAR + 0.3) {
        const t = a.c[2] < NEAR + 0.3 ? (NEAR + 0.3 - a.c[2]) / (b.c[2] - a.c[2]) : 0;
        // One more behind the lens, for a road that crosses the picture's foot at a slant.
        rows.push(rowAt(k - 5 + t), rowAt(k - 1 + t));
        break;
      }
      a = b;
    }
    const z = o.coarse ? 2 : 1;
    for (const [to, by] of [[here + 70 / z, z], [here + 150, 2 * z], [here + 330, 4 * z]] as const) for (; k < to; k += by) rows.push(rowAt(k));
  }
  /** How high on the screen the road already reaches: what lies lower is behind a crest. */
  const top: number[] = [];
  let lift = Infinity;
  for (const r of rows) top.push((lift = r.c[2] < NEAR ? Infinity : Math.min(lift, at(r, 0)[1])));
  const near = rows[0]!.i, last = rows[rows.length - 1]!.i;
  const hidden = (r: Row, slack = 1.5): boolean => {
    let lo = 0, hi = rows.length - 1;
    while (lo < hi) {
      const k = (lo + hi + 1) >> 1;
      if (rows[k]!.i <= r.i) lo = k;
      else hi = k - 1;
    }
    return at(r, 0)[1] > top[lo]! + slack;
  };
  const zone = (i: number): 0 | 1 | 2 => (lane ? lane.zone(Math.floor(i)) : 0);

  /*
   * The ground and the road, far to near. Where the ground only comes nearer down the picture no piece hides another, so a
   * run of pieces is laid layer by layer, one fill for all that share an ink; a crest starts a new run.
   */
  const layers: [Row, Row, number, number, number, number, string][][] = [[], [], [], [], []];
  const put = (n: number, ...q: [Row, Row, number, number, number, number, string]): void => void layers[n]!.push(q);
  const laid = (): void => {
    for (const l of layers) {
      for (const [a, b, x0, x1, X0, X1, ink] of l) quad(a, b, x0, x1, X0, X1, ink, 0, 0, true);
      flush();
      l.length = 0;
    }
  };
  for (let k = rows.length - 2; k >= 0; k--) {
    const a = rows[k]!, far = rows[k + 1]!, d = a.c[2], i = Math.floor(a.i), seg = lapSeg(i);
    if (far.c[2] < 0.25) continue;
    if (a.c[2] < NEAR || at(a, 0)[1] <= at(far, 0)[1] + 0.05) laid();
    // Each piece reaches a hair past its far edge, under the one behind.
    const b: Row = { ...far, c: [far.c[0], far.c[1] + 0.0016 * far.c[2], far.c[2]] };
    const band = Math.floor(i / (place === 1 ? 5 : 6)) & 1, G = T(L.out[band]!, d), cap = Math.min(150, 26 + d * 1.6);
    const far0 = (i2: number, side: 1 | -1) => side * Math.max(wall, Math.min(cap, reachOf(course, i2, side)));
    put(0, a, b, far0(i, -1), far0(i, 1), far0(Math.floor(b.i), -1), far0(Math.floor(b.i), 1), G);
    const cn = course.corner[seg]!, z = zone(i);
    if (cn === 1 || cn === -1) {
      const side = -cn as 1 | -1;
      if (!(lane && lane.side === side && z)) {
        const wide = (n: number) => {
          let e = 0;
          while (e < 6 && course.corner[lapSeg(n - e - 1)] === cn && course.corner[lapSeg(n + e + 1)] === cn) e++;
          return side * lerp(wall, kerb, smooth(0, 5, e));
        };
        put(1, a, b, wide(i), side * wall, wide(Math.floor(b.i)), side * wall, T(L.gravel, d));
      }
    }
    if (lane && z) put(2, a, b, lane.side * lane.a, lane.side * lane.c, lane.side * lane.a, lane.side * lane.c, T(L.lane, d));
    put(3, a, b, -kerb, kerb, -kerb, kerb, T(L.apron, d));
    put(4, a, b, -road, road, -road, road, T(L.road, d));
  }
  laid();
  /* The road's grain, the grass's clumps and the other road's joints: flat shapes on the ground, a few fills in all. */
  const base = g.getTransform(), grainFrom = rows[Math.min(1, rows.length - 1)]!.i;
  const flatTo = (p: Path2D, i0: number, i1: number, x0: number, x1: number, y0: number, y1: number) => {
    const a = rowAt(i0), b = rowAt(i1), q = [at(a, x0), at(a, x1), at(b, y1), at(b, y0)];
    if (q.some((v) => v[2] < 0.35) || (q[0]![0] > W && q[3]![0] > W) || (q[1]![0] < 0 && q[2]![0] < 0)) return;
    q.forEach((v, k) => (k ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1])));
    p.closePath();
  };
  /** Scattered marks lying along a band of the ground, each at a place of its own on the lap; nearer ones stronger. */
  const strew = (seed: number, cell: number, each: number, to: number, x0: number, x1: number, long: readonly [number, number], wide: readonly [number, number], light: string, dark: string, on: (i: number) => boolean) => {
    const lots = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let c = Math.floor(grainFrom / cell) - 1; c * cell < here + to; c++) for (let n = 0; n < each; n++) {
      const key = lapSeg(c * cell) * 64 + n, R = (q: number) => dice(key, seed + q), from = (c + R(1)) * cell, len = lerp(long[0], long[1], R(2)) / SEG_M, i0 = Math.max(grainFrom, from), i1 = from + len;
      if (i1 <= i0 + 0.05 || !on(from)) continue;
      const w = lerp(wide[0], wide[1], R(3)) / 2, x = lerp(x0, x1, R(4));
      flatTo(lots[(R(5) < 0.5 ? 0 : 1) + (from - here > to * 0.4 ? 2 : 0)]!, i0, i1, x - w, x + w, x - w, x + w);
    }
    lots.forEach((p, k) => {
      g.globalAlpha = k > 1 ? 0.5 : 1;
      g.fillStyle = k & 1 ? dark : light;
      g.fill(p);
    });
    g.globalAlpha = 1;
  };
  /** One long band along the road. */
  const band = (x0: number, x1: number, fill: string, on: (i: number) => boolean) => {
    const p = new Path2D();
    for (let k = 0; k < rows.length - 1 && rows[k]!.i < here + 60; k++) if (rows[k]!.i >= grainFrom && on(rows[k]!.i)) flatTo(p, rows[k]!.i, rows[k + 1]!.i, x0, x1, x0, x1);
    g.fillStyle = fill;
    g.fill(p);
  };
  const always = () => true, onLane = (i: number) => zone(i) > 0;
  if (!o.coarse) {
    const [bright, deep] = place === 0 ? ["rgba(214,176,70,0.16)", "rgba(40,44,16,0.2)"] : place === 1 ? ["rgba(255,255,255,0.12)", "rgba(40,54,74,0.12)"] : ["rgba(120,150,150,0.1)", "rgba(6,10,26,0.26)"];
    for (const side of [1, -1] as const) strew(100 + side, 8, 14, 44, side * (wall + 0.5), side * (wall + 26), [0.5, 2.6], [0.5, 2.4], bright, deep, (i) => !(lane && lane.side === side && zone(i)));
  }
  const worn = "rgba(14,8,26,0.13)";
  band(-road * 0.19, -road * 0.08, worn, always);
  band(road * 0.08, road * 0.19, worn, always);
  if (!o.coarse) strew(20, 5, 52, 60, -kerb, kerb, [2, 8], [0.02, 0.09], "rgba(255,240,240,0.1)", "rgba(12,6,22,0.17)", always);
  if (lane) {
    const S = lane.side, a = lane.b - 0.3, w = lane.c - a;
    band(S * (a + w * 0.24), S * (a + w * 0.38), "rgba(40,16,16,0.16)", onLane);
    band(S * (a + w * 0.62), S * (a + w * 0.76), "rgba(40,16,16,0.16)", onLane);
    const joints = new Path2D(), dim = new Path2D(), pitch = place === 0 ? 0.4 : 4, cols = place === 0 ? 5 : 2, e = pitch / SEG_M;
    if (!o.coarse) for (let r = Math.ceil(grainFrom / e); r * e < here + (place === 0 ? 14 : 50); r++) {
      const i = r * e;
      if (!onLane(i)) continue;
      flatTo(joints, i, i + (place === 0 ? 0.05 : 0.09) / SEG_M, S * lane.a, S * lane.c, S * lane.a, S * lane.c);
      if (place !== 0 && r % 1 === 0) flatTo(joints, i, i + e, S * (a + w / 2) - 0.04, S * (a + w / 2) + 0.04, S * (a + w / 2) - 0.04, S * (a + w / 2) + 0.04);
      else if (place === 0) for (let c = 0; c < cols; c++) {
        const x = S * (lane.a + ((c + (r & 1) / 2) / cols) * (lane.c - lane.a));
        flatTo(joints, i, i + e, x - 0.02, x + 0.02, x - 0.02, x + 0.02);
        if (dice(lapSeg(Math.round(i)) * 8 + (r & 7), c + 90) < 0.22) flatTo(dim, i, i + e, x, x + (S * (lane.c - lane.a)) / cols, x, x + (S * (lane.c - lane.a)) / cols);
      }
    }
    g.fillStyle = "rgba(96,40,26,0.1)";
    g.fill(dim);
    g.fillStyle = `rgba(${L.joint.join(",")},0.7)`;
    g.fill(joints);
  }

  /* Paint on the road: its edges, the racing line, the kerbs, the finish line, the grid. */
  const along = (from: number, to: number, x0: (i: number) => number, x1: (i: number) => number, c: RGB, up = 0.02) => {
    for (let k = rows.length - 2; k >= 0; k--) {
      const a = rows[k]!, b = rows[k + 1]!;
      if (b.i <= from || a.i >= to || b.c[2] < 0.25 || at(b, 0)[1] > top[k]! + 1) continue;
      quad(a, b, x0(a.i), x1(a.i), x0(b.i), x1(b.i), T(c, a.c[2]), up, up, true);
    }
    flush();
  };
  const lineAt = (i: number) => {
    const k = Math.floor(i), u = i - k;
    return lerp(course.line[lapSeg(k)]!, course.line[lapSeg(k + 1)]!, u);
  };
  for (const side of [1, -1]) along(near, last, () => side * (road - 0.32), () => side * (road - 0.1), L.line);
  if (course.aids >= 1) along(near, last, (i) => lineAt(i) - 0.19, (i) => lineAt(i) + 0.19, L.amber, 0.03);
  /** Blocks of two colours along a strip, `len` metres each; past `to` segments they blur into one. */
  const blocks = (len: number, to: number, on: (i: number) => boolean, draw: (a: Row, b: Row, k: number, d: number) => void) => {
    const e = len / SEG_M, end = Math.min(last, here + to);
    // One colour, then the other: they lie side by side, so each colour is a few fills in all.
    for (const odd of [0, 1]) for (let k = Math.floor(end / e); k * e > near; k--) {
      if ((k & 1) !== odd || !on(k * e + e / 2)) continue;
      const a = rowAt(Math.max(near, k * e)), b = rowAt((k + 1) * e);
      if (b.c[2] < NEAR || hidden(b)) continue;
      draw(a, b, k & 1, a.c[2]);
    }
    flush();
  };
  const inCorner = (i: number) => course.corner[lapSeg(Math.floor(i))] !== 0, laneOn = (side: number, i: number) => (lane && lane.side === side ? zone(i) : 0);
  for (const side of [1, -1]) {
    blocks(1.3, 90, (i) => inCorner(i) && laneOn(side, i) !== 1, (a, b, k, d) => {
      quad(a, b, side * road, side * kerb, side * road, side * kerb, T(k ? L.red : L.white, d), 0.02, 0.07, true);
    });
    if (lane && lane.side === side) blocks(1.3, 90, (i) => zone(i) === 1, (a, b, k, d) => quad(a, b, side * (lane.a - 0.44), side * lane.a, side * (lane.a - 0.44), side * lane.a, T(k ? L.gold : L.navy, d), 0.03, 0.05, true));
  }
  for (let lap = 0; lap <= RACING_LAPS; lap++) {
    const i0 = lap * RACING_LAP_SEGS;
    if (i0 < near || i0 > here + 200) continue;
    const across = [0, 1, 2].map((j) => rowAt(i0 + (j * RACING6_LINE) / 2 / SEG_M)), a = across[0]!, b = across[2]!;
    if (hidden(a)) continue;
    quad(a, b, -road, road, -road, road, T([246, 243, 236], a.c[2]), 0.03, 0.03);
    for (let c = 0; c < RACING6_SQUARES; c++) for (const j of [0, 1]) if ((c + j) & 1) {
      const w = (2 * road) / RACING6_SQUARES, x = -road + c * w, x1 = x + w;
      quad(across[j]!, across[j + 1]!, x, x1, x, x1, T([21, 23, 31], a.c[2]), 0.032, 0.032, true);
    }
    flush();
  }
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 2.4 : -2.4, n = -(1.2 + i * 5.2) / SEG_M;
    if (n + 1 < near) continue;
    const a = rowAt(Math.max(near, n)), b = rowAt(n + 0.14 / SEG_M), back = rowAt(Math.max(near, n - 1.6 / SEG_M));
    quad(a, b, x - 1.3, x + 1.3, x - 1.3, x + 1.3, T(L.line, a.c[2]));
    for (const q of [-1.3, 1.16]) quad(back, b, x + q, x + q + 0.14, x + q, x + q + 0.14, T(L.line, a.c[2]));
  }

  /* What stands: laid out by distance, drawn far to near. */
  const list: { i: number; draw: () => void }[] = [];
  const stand = (i: number, draw: (r: Row) => void) => {
    if (i <= near || i >= last) return;
    list.push({ i, draw: () => draw(rowAt(i)) });
  };
  const upright = (r: Row, x: number, cut: FlatCut, tall: number, flip = false) => {
    const p = at(r, x), k = ppm(r, x);
    if (p[2] < 2) return;
    const w = (cut[2]! / cut[3]!) * tall * k;
    if (p[0] + w < 0 || p[0] - w > W) return;
    const low = hidden(r, 3);
    if (low) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, Math.min(H, at(r, 0)[1] - (at(r, 0)[1] - lift)));
      g.clip();
    }
    drawCut(g, img, cut, p[0], p[1], (tall * k * cut[6]!) / cut[5]!, 0, flip);
    if (low) g.restore();
  };
  const c0 = Math.floor(near / CHUNK), c1 = Math.floor(Math.min(last, here + 240) / CHUNK), lapChunks = RACING_LAP_SEGS / CHUNK;
  for (let ch = c0; ch <= c1; ch++) {
    // The lap's own pieces, wherever on the race this one stands.
    const own = ((Math.floor(ch % lapChunks) % lapChunks) + lapChunks) % lapChunks, k = Math.floor(own), shift = ch * CHUNK - k * CHUNK;
    if (place === 1) for (const s of stacksOf(course, k)) stand(s.i + shift, (r) => stackOf(r, s));
    else treesOf(course, k).forEach((t, n) => {
      if (o.coarse && (n % 4 || t.i + shift > here + 80)) return;
      if (t.i + shift > here + 120 && n % 3) return;
      stand(t.i + shift, (r) => upright(r, t.x, CUT[`tree${t.kind}`]!, t.h, (n & 2) > 0));
    });
  }
  const box3 = (a: Row, b: Row, x0: number, x1: number, y0: number, y1: number, c: RGB, ribs: number) => {
    const d = a.c[2], toward = Math.abs(x0) < Math.abs(x1) ? x0 : x1;
    // Its top if we look down on it, the side towards the road, then its near end.
    if (y1 < eye[1] - pointAt(path, a.i * RACING_SEG, 0)[1]) quad(a, b, x0, x1, x0, x1, T(c, d, 1.18), y1, y1);
    const wallOf = (p: Row, q: Row, xa: number, xb: number, k: number) => {
      const A = at(p, xa, y0), B = at(q, xb, y0), C = at(q, xb, y1), D = at(p, xa, y1);
      if (A[2] < NEAR || B[2] < NEAR) return;
      g.fillStyle = T(c, d, k);
      g.beginPath();
      g.moveTo(A[0], A[1]);
      g.lineTo(B[0], B[1]);
      g.lineTo(C[0], C[1]);
      g.lineTo(D[0], D[1]);
      g.fill();
      if (d > 70) return;
      g.strokeStyle = "rgba(10,16,34,0.22)";
      g.lineWidth = Math.max(0.5, 5 / d);
      g.beginPath();
      for (let j = 1; j < ribs; j++) {
        const t = j / ribs;
        g.moveTo(lerp(A[0], B[0], t), lerp(A[1], B[1], t));
        g.lineTo(lerp(D[0], C[0], t), lerp(D[1], C[1], t));
      }
      g.stroke();
    };
    wallOf(a, b, toward, toward, 0.78);
    wallOf(a, a, x0, x1, 1);
  };
  function stackOf(r: Row, s: Stack): void {
    const a = rowAt(r.i - 3.3), b = rowAt(r.i + 3.3);
    if (a.c[2] < 1.2 || hidden(r)) return;
    for (let l = 0; l < s.n; l++) box3(a, b, s.x - 1.22, s.x + 1.22, l * 2.62, l * 2.62 + 2.58, BOXES[s.colours[l]!]!, 9);
  }
  if (place === 1) {
    for (let k = Math.ceil(near / 48) * 48 + 12; k < here + 330; k += 48) {
      const x = reachOf(course, k, course.sea) - 8.5;
      if (!startOf(k) && x > wall + 9) stand(k, (r) => upright(r, course.sea * x, CUT["crane"]!, 40, course.sea < 0));
    }
    for (let k = Math.ceil((near + 60) / 190) * 190; k < here + 330; k += 190) stand(k, (r) => upright(r, course.sea * 92, CUT["ship"]!, 31, course.sea < 0));
    for (let k = Math.ceil(near / 5) * 5; k < here + 80; k += 5) stand(k, (r) => {
      const p = at(r, course.sea * (reachOf(course, k, course.sea) - 0.8), 0.6), q = ppm(r, course.sea * 20);
      g.fillStyle = T([240, 179, 43], p[2]);
      g.fillRect(p[0] - 0.34 * q, p[1], 0.68 * q, 0.6 * q);
    });
  }
  /* The tyre walls, and the other road's low kerbs. */
  const wallPiece = (a: Row, b: Row, x: number, side: number, h: number, c: RGB, d: number) => {
    quad(a, b, side * (x + 0.02), side * (x + 0.45), side * (x + 0.02), side * (x + 0.45), T(c, d, 1.12), h, h);
    if (o.coarse) {
      // Keep all four corners of the wall. A single face replaces the two-tone paint.
      quad(a, b, side * x, side * x, side * x, side * x, T(c, d), 0, h);
      return;
    }
    const A = at(a, side * x), B = at(b, side * x), C = at(b, side * x, h), D = at(a, side * x, h);
    if (A[2] < NEAR || B[2] < NEAR || C[2] < NEAR || D[2] < NEAR) {
      for (const [y0, k] of [[0, 0.8], [h / 2, 1]] as const) poly([raw(a, side * x, y0), raw(b, side * x, y0), raw(b, side * x, h), raw(a, side * x, h)], T(c, d, k));
      return;
    }
    if ([A, B, C, D].every((q) => q[0] < 0) || [A, B, C, D].every((q) => q[0] > W)) return;
    for (const [y0, y1, k] of [[0, 1, 0.8], [0.5, 1, 1]] as const) {
      g.fillStyle = T(c, d, k);
      g.beginPath();
      g.moveTo(lerp(A[0], D[0], y0), lerp(A[1], D[1], y0));
      g.lineTo(lerp(B[0], C[0], y0), lerp(B[1], C[1], y0));
      g.lineTo(lerp(B[0], C[0], y1), lerp(B[1], C[1], y1));
      g.lineTo(lerp(A[0], D[0], y1), lerp(A[1], D[1], y1));
      g.fill();
    }
  };
  const run = (len: number, from: number, to: number, on: (i: number) => boolean, draw: (a: Row, b: Row, k: number, d: number) => void) => {
    const e = len / SEG_M;
    for (let k = Math.floor(from / e); (k + 1) * e < to; k++) {
      if ((k + 1) * e <= near || !on(k * e + e / 2)) continue;
      const i = Math.max(near, k * e);
      list.push({ i: i + 0.02, draw: () => {
        const a = rowAt(i), b = rowAt((k + 1) * e);
        if (b.c[2] > NEAR && !hidden(b, 4)) draw(a, b, k & 1, a.c[2]);
      } });
    }
  };
  const blur = mixRgb(L.red, L.white, 0.5), blurL = mixRgb(L.gold, L.navy, 0.5);
  for (const side of [1, -1]) {
    run(3.2, near, here + 110, (i) => laneOn(side, i) === 0, (a, b, k, d) => wallPiece(a, b, wall, side, 0.92, k ? L.red : L.white, d));
    run(9, here + 110, here + 320, (i) => laneOn(side, i) === 0, (a, b, k, d) => wallPiece(a, b, wall, side, 0.92, mixRgb(blur, k ? L.red : L.white, 0.3), d));
  }
  if (lane) {
    const S = lane.side;
    run(1.3, near, here + 80, (i) => zone(i) > 0, (a, b, k, d) => wallPiece(a, b, lane.c, S, 0.42, k ? L.gold : L.navy, d));
    run(7, here + 80, here + 300, (i) => zone(i) > 0, (a, b, _k, d) => wallPiece(a, b, lane.c, S, 0.42, blurL, d));
    const divider = (a: Row, b: Row, c: RGB, d: number) => {
      const from = state.x * LAT_M * S < lane.a ? lane.a : lane.b;
      quad(a, b, S * lane.a, S * lane.b, S * lane.a, S * lane.b, T(c, d, 1.12), 0.42, 0.42);
      quad(a, b, S * from, S * from, S * from, S * from, T(c, d, 0.84), 0, 0.42);
    };
    run(1.3, near, here + 80, (i) => zone(i) === 2, (a, b, k, d) => divider(a, b, k ? L.gold : L.navy, d));
    run(7, here + 80, here + 300, (i) => zone(i) === 2, (a, b, _k, d) => divider(a, b, blurL, d));
    /* Lamps on its kerbs, the drum where it leaves, its gate. */
    const lamp = (r: Row, x: number, y: number, size: number) => {
      const p = at(r, x, y), k = ppm(r, x);
      if (p[2] < NEAR || p[0] < -30 || p[0] > W + 30) return;
      g.globalCompositeOperation = "lighter";
      const w = size * k * 1.1;
      // Far lamps run together: each gives less.
      g.globalAlpha = Math.min(0.7, 9 / p[2]);
      g.drawImage(glow(), p[0] - w, p[1] - w, w * 2, w * 2);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#FFE9B8"; // design-lint-ignore: game art (lane lamps)
      g.beginPath();
      g.arc(p[0], p[1], Math.max(0.5, 0.14 * k), 0, 7);
      g.fill();
    };
    for (let i = Math.ceil(near); i < here + 130; i++) {
      const z = zone(i);
      if (z && lapSeg(i) % 2 === 0 && (i < here + 60 || lapSeg(i) % 4 === 0)) stand(i, (r) => {
        if (hidden(r)) return;
        lamp(r, S * (lane.c + 0.22), 0.45, 0.9);
        if (z === 2) lamp(r, S * ((lane.a + lane.b) / 2), 0.45, 0.9);
        else lamp(r, S * (lane.a - 0.2), 0.08, 0.7);
      });
      if (z === 2 && zone(i - 1) !== 2) {
        const mid = S * ((lane.a + lane.b) / 2), w = lane.b - lane.a;
        stand(i + 0.3, (r) => {
          const p = at(r, mid), k = ppm(r, mid);
          if (p[2] < 1.5) return;
          for (let j = 0; j < 4; j++) {
            g.fillStyle = T(j & 1 ? L.navy : L.gold, p[2]);
            g.fillRect(p[0] - (w * k) / 2, p[1] - (1.1 * (j + 1) * k) / 4, w * k, (1.1 * k) / 4 + 0.5);
          }
          g.fillStyle = T([244, 236, 220], p[2]);
          g.fillRect(p[0] - (w * k) / 2, p[1] - 1.2 * k, w * k, 0.12 * k);
        });
        if (place === 0) for (const [x, wide] of [[mid, w], [S * (lane.c + 0.95), 1]] as const) stand(i + 3, (r) => {
          const p = at(r, x), k = ppm(r, x);
          if (p[2] < 1.5) return;
          g.fillStyle = T([170, 118, 110], p[2]);
          g.fillRect(p[0] - (wide * k) / 2, p[1] - 3.4 * k, wide * k, 3.4 * k);
          g.fillStyle = "rgba(60,20,30,0.28)";
          for (let j = 0; j < 9; j++) for (const o2 of [0, 0.5]) g.fillRect(p[0] - (wide * k) / 2 + ((o2 + (j & 1) * 0.25) % 1) * wide * k, p[1] - ((j + 1) * 3.4 * k) / 9, wide * k * 0.25, (3.2 * k) / 9);
          g.fillStyle = T([252, 222, 196], p[2]);
          g.fillRect(p[0] - wide * 0.52 * k, p[1] - 3.6 * k, wide * 1.04 * k, 0.22 * k);
          lamp(r, x, 3.92, 2.6);
        });
      }
    }
    if (place === 2) mountain(list, near, Math.min(last, here + 300));
  }
  /* Ridge Loop's rock with the lit tunnel through it. */
  function mountain(to: typeof list, from: number, end: number): void {
    const { side: S, a: A, b: B, c: C } = lane!;
    const bore = (grow: number): [number, number][] => {
      const x0 = (A + B) / 2 - grow, x1 = C + 0.25 + grow, cx = (x0 + x1) / 2, r = (x1 - x0) / 2, high = Math.max(5, r + 2.4) + grow, y0 = high - r * 1.05, out: [number, number][] = [[x0, 0]];
      for (let i = 0; i <= 10; i++) out.push([cx + Math.cos(Math.PI * (1 - i / 10)) * r, y0 + Math.sin(Math.PI * (1 - i / 10)) * r * 1.05]);
      out.push([x1, 0]);
      return out;
    };
    const inner = bore(0), roof = bore(0.5), high = roof.reduce((h, p) => Math.max(h, p[1]), 0), x0 = roof[0]![0] + 0.18;
    const ends = (i: number) => {
      let a = 0, b = 0;
      while (a < 14 && zone(i - a - 1) === 2) a++;
      while (b < 14 && zone(i + b + 1) === 2) b++;
      return smooth(0, 14, Math.min(a, b));
    };
    const prof = (i: number): [number, number][] => {
      const k = ends(i), q = Math.round(i / 2), n = (j: number) => (dice(q, j) - 0.5) * 2;
      const steps: [number, number][] = [[x0, 0], [x0 + 0.02, high * 0.5], [x0 + 0.3, high * 0.92], [x0 + 1.6, high + 2.2], [x0 + 3.4, high + 7], [x0 + 7, high + 13], [x0 + 12, high + 19], [x0 + 20, high + 25], [x0 + 32, high + 24]];
      return steps.map(([x, y], j) => (j < 3 ? [x, y] : [x + n(j) * 1.4 * Math.min(1, (j - 2) / 3), Math.max(high + 0.7, lerp(high + (y - high) * 0.4, y, k) + n(j + 20) * 1.8)]));
    };
    const inside = Math.sign(state.x) === S && Math.abs(state.x) * LAT_M > A;
    const e = 2;
    for (let i = Math.floor(from / e) * e; i < end; i += e) {
      if (zone(i) !== 2 && zone(i + e - 1) !== 2) continue;
      const i0 = Math.max(from, i), i1 = i + e;
      to.push({ i: i0 + 0.01, draw: () => {
        const a = rowAt(i0), b = rowAt(i1), d = a.c[2];
        if (d < NEAR && b.c[2] < NEAR) return;
        const pa = inner.map(([x, y]) => at(a, S * x, y)), pb = inner.map(([x, y]) => at(b, S * x, y));
        const face = (p: number[][], q: number[][], j: number, fill: string) => {
          if (p[j]![2]! < NEAR || p[j + 1]![2]! < NEAR || q[j]![2]! < NEAR || q[j + 1]![2]! < NEAR) return;
          g.fillStyle = g.strokeStyle = fill;
          g.lineWidth = 0.7;
          g.beginPath();
          g.moveTo(p[j]![0]!, p[j]![1]!);
          g.lineTo(p[j + 1]![0]!, p[j + 1]![1]!);
          g.lineTo(q[j + 1]![0]!, q[j + 1]![1]!);
          g.lineTo(q[j]![0]!, q[j]![1]!);
          g.closePath();
          g.closePath();
        g.fill();
        // Its panels meet with no seam of sky between them.
        g.stroke();
          g.stroke();
        };
        const ring = lapSeg(i) % 6 === 0;
        for (let j = 0; j < inner.length - 1; j++) face(pa, pb, j, ring ? "#FFE3AC" : T([232, 158, 88], 0, 0.72 + 0.28 * Math.sin(((j + 0.5) / 12) * Math.PI) + (dice(i, j) - 0.5) * 0.06)); // design-lint-ignore: game art (tunnel lights)
        if (inside && d < 60) return;
        const R0 = prof(i), R1 = prof(i1), ra = R0.map(([x, y]) => at(a, S * x, y)), rb = R1.map(([x, y]) => at(b, S * x, y));
        for (let j = R0.length - 2; j >= 0; j--) face(ra, rb, j, T([112, 100, 128], d, (0.52 + 0.42 * dice(Math.round(i / 2), j + 50)) * (j < 3 ? 0.72 : 1)));
      } });
      if (zone(i) !== 2 || (zone(i0 - 1) === 2 && zone(i - e) === 2)) continue;
      /* The way in: the rock's face round it, then its pale ring and the light inside. */
      let mouth = i;
      while (zone(mouth) !== 2) mouth++;
      to.push({ i: Math.max(from, mouth) - 0.02, draw: () => {
        const r = rowAt(mouth), d = r.c[2];
        if (d < 1.5) return;
        const trace = (p: readonly (readonly [number, number])[], rev: boolean) => (rev ? [...p].reverse() : p).forEach(([x, y], j) => {
          const q = at(r, S * x, y);
          if (j) g.lineTo(q[0], q[1]);
          else g.moveTo(q[0], q[1]);
        });
        const O = prof(mouth), feet: [number, number][] = [...O, [O[O.length - 1]![0] + 10, 0]];
        g.fillStyle = T([124, 110, 136], d, 0.78);
        g.beginPath();
        trace(feet, false);
        g.closePath();
        trace(bore(0.2), true);
        g.closePath();
        g.fill("evenodd");
        const k = ppm(r, S * (B + C) / 2);
        // Cracks and faces in the rock.
        for (let j = 0; j < 60; j++) {
          const x = lerp(x0 - 0.2, x0 + 30, dice(j, 71) ** 1.4), y = lerp(0.5, high + 22, dice(j, 72)), in2 = x < C + 1.4 && y < high + 1.2;
          const roofY = O.reduce((h, p, n) => (n && x >= O[n - 1]![0] && x <= p[0] ? lerp(O[n - 1]![1], p[1], (x - O[n - 1]![0]) / Math.max(0.01, p[0] - O[n - 1]![0])) : h), x > O[O.length - 1]![0] ? O[O.length - 1]![1] : high);
          if (in2 || y > roofY - 1) continue;
          const q = at(r, S * x, y), w = (0.8 + dice(j, 73) * 2.4) * k, h = (0.5 + dice(j, 74) * 1.5) * k;
          g.fillStyle = dice(j, 75) < 0.5 ? "rgba(20,16,44,0.3)" : "rgba(190,176,214,0.2)";
          g.beginPath();
          g.moveTo(q[0] - w / 2, q[1]);
          g.lineTo(q[0] + w * (dice(j, 76) - 0.4), q[1] - h);
          g.lineTo(q[0] + w / 2, q[1] + h * 0.3);
          g.fill();
        }
        g.strokeStyle = T([236, 228, 214], d);
        g.lineWidth = 0.44 * k;
        g.lineJoin = "round";
        g.beginPath();
        trace(bore(0.2), false);
        g.stroke();
        const c = at(r, S * ((B + C) / 2), 2.6), w = 6 * k;
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 0.5;
        g.drawImage(glow(), c[0] - w, c[1] - w, w * 2, w * 2);
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      } });
    }
  }
  /* Ridge Loop's road lamps. */
  if (place === 2 && lane) for (let i = Math.ceil(near / 12) * 12; i < here + 200; i += 12) stand(i, (r) => {
    const side = -lane.side, x = side * (wall + 1.1), a = at(r, x), b = at(r, x, 7), c = at(r, side * (wall - 1.7), 7.2), k = ppm(r, x);
    if (a[2] < 1.2) return;
    g.strokeStyle = T([38, 43, 61], a[2]);
    g.lineWidth = Math.max(0.6, 0.18 * k);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(c[0], c[1]);
    g.stroke();
    const pool = at(r, side * (wall - 5)), w = 6.5 * k, d = 2.4 * k;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.3;
    g.drawImage(glow(), pool[0] - w, pool[1] - d, w * 2, d * 2);
    g.globalAlpha = 0.9;
    g.drawImage(glow(), c[0] - 2 * k, c[1] - 2 * k, 4 * k, 4 * k);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  });
  /* Braking boards and speed signs. */
  for (const p of course.posts) if (p.i > near && p.i < here + 130) stand(p.i, (r) => {
    const a = at(r, p.x), k = ppm(r, p.x), d = a[2];
    if (d < 1.5 || hidden(r)) return;
    g.fillStyle = T([38, 43, 61], d);
    if (p.kind === "board") {
      const q = 1.25, w = 0.95 * q * k, h = 1.4 * q * k, x = a[0] - w / 2, y = a[1] - 2.25 * q * k;
      for (const o2 of [-0.3, 0.3]) g.fillRect(a[0] + (o2 * q - 0.04) * k, y + h, 0.08 * k, a[1] - y - h);
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.fillStyle = T([247, 243, 234], d);
      g.fill();
      g.strokeStyle = T([200, 16, 46], d);
      g.lineWidth = 0.2 * h;
      g.beginPath();
      for (let j = 0; j < p.v; j++) {
        const cy = y + h / 2 + (j - (p.v - 1) / 2) * 0.27 * h;
        g.moveTo(x - w * 0.1, cy + 0.33 * w);
        g.lineTo(x + w * 1.1, cy - 0.33 * w);
      }
      g.lineWidth = 0.13 * h;
      g.stroke();
      g.restore();
      return;
    }
    const y = a[1] - 2.75 * k, rad = 0.78 * k;
    g.fillRect(a[0] - 0.05 * k, y, 0.1 * k, a[1] - y);
    for (const [c, s] of [[[200, 16, 46], 1], [[247, 243, 234], 0.78]] as const) {
      g.fillStyle = T(c as unknown as RGB, d);
      g.beginPath();
      g.arc(a[0], y, rad * s, 0, 7);
      g.fill();
    }
    if (rad < 5) return;
    g.fillStyle = "#11152A"; // design-lint-ignore: game art (speed signs)
    g.font = `800 ${(rad * 0.8).toFixed(1)}px Archivo, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(p.v), a[0], y + rad * 0.06);
  });
  /* The pit straight: the stand on the right, the pits on the left, the gantry over the line. */
  const sheet4 = (pic: HTMLCanvasElement, sx: number, sw: number, tl: number[], tr: number[], bl: number[], br: number[]) => {
    const h = pic.height;
    // Two halves, each laid true to its own three corners.
    for (const [p, q, r, a, b, c, d, e, f2] of [
      [tl, tr, bl, tr[0]! - tl[0]!, tr[1]! - tl[1]!, bl[0]! - tl[0]!, bl[1]! - tl[1]!, tl[0]!, tl[1]!],
      [br, bl, tr, br[0]! - bl[0]!, br[1]! - bl[1]!, br[0]! - tr[0]!, br[1]! - tr[1]!, tr[0]! + bl[0]! - br[0]!, tr[1]! + bl[1]! - br[1]!],
    ] as const) {
      g.save();
      g.beginPath();
      g.moveTo(p[0]!, p[1]!);
      g.lineTo(q[0]!, q[1]!);
      g.lineTo(r[0]!, r[1]!);
      g.closePath();
      g.clip();
      g.transform(a / sw, b / sw, c / h, d / h, e, f2);
      g.drawImage(pic, sx, 0, sw, h, 0, 0, sw, h);
      g.restore();
    }
  };
  for (let lap = 0; lap <= RACING_LAPS; lap++) {
    const b0 = lap * RACING_LAP_SEGS, back = wall + 0.45, own = (n: number, side: 1 | -1, deep: number) => onOwnGround(path, lapSeg(n), side, back + deep, U(back));
    for (let i = b0 - 34; !o.coarse && i < b0 + 40; i += 2) {
      if (i + 2 <= near || i > here + 260) continue;
      const i0 = Math.max(near, i);
      if (own(i, 1, 15)) list.push({ i: i0 + 0.03, draw: () => {
        const a = rowAt(i0), b = rowAt(i + 2), d = a.c[2], P = (r: Row, x: number, y: number) => at(r, back + x, y);
        if (P(a, 1.2, 0)[2] < NEAR || P(a, 13, 0)[2] < NEAR) return;
        quad(a, b, back + 1.2, back + 1.2, back + 1.2, back + 1.2, T([27, 37, 71], d), 0, 1.7);
        const sx = (((i - b0 + 34) / 2) % 4) * 48;
        sheet4(crowdTile(), sx, 47, P(b, 12.4, 7.9), P(a, 12.4, 7.9), P(b, 1.9, 1.5), P(a, 1.9, 1.5));
        const u = [P(b, 1.8, 11.6), P(a, 1.8, 11.6), P(a, 13.6, 12.8), P(b, 13.6, 12.8)];
        g.fillStyle = g.strokeStyle = T([232, 200, 172], d, place === 1 ? 1.2 : 1);
        g.lineWidth = 0.7;
        g.beginPath();
        u.forEach((q, n) => (n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
        g.fill();
        if (i % 6 === 0) quad(a, a, back + 12.5, back + 12.5, back + 12.9, back + 12.9, T([27, 37, 71], d), 7.8, 12.6);
      } });
      if (own(i, -1, 13)) list.push({ i: i0 + 0.03, draw: () => {
        const a = rowAt(i0), b = rowAt(i + 2), d = a.c[2], x = -(back + 3);
        if (at(a, x)[2] < NEAR || at(a, -(back + 13), 7.4)[2] < NEAR) return;
        sheet4(pitTile(), (((i - b0 + 34) / 2) % 8) * 32, 32, at(a, x, 7.2), at(b, x, 7.2), at(a, x), at(b, x));
        quad(a, b, -(back + 13), -(back + 1.6), -(back + 13), -(back + 1.6), T([236, 220, 206], d), 7.4, 7.4);
      } });
    }
    const at0 = b0 + (lap === 0 ? 22 / SEG_M : 0);
    stand(at0, (r) => {
      const p = at(r, 0), k = ppm(r), G = CUT["gantry"]!;
      // Close over the camera it is a blur across the sky: it fades out as the car goes under.
      const clear = Math.min(1, (p[2] - 9) / 4);
      if (clear <= 0) return;
      g.globalAlpha = clear;
      drawCut(g, img, G, p[0], p[1], k);
      g.globalAlpha = 1;
      const lit = lap === 0 ? racingLightsOn(state.rev, state.tick) : 0;
      for (let j = 0; j < lit; j++) for (const y of [6.22, 5.55]) {
        const x = p[0] + (j - 2) * 1.15 * k, yy = p[1] - y * k;
        g.fillStyle = "#FF3B2A"; // design-lint-ignore: game art (start lights)
        g.beginPath();
        g.arc(x, yy, 0.27 * k, 0, 7);
        g.fill();
        g.globalCompositeOperation = "lighter";
        const q = g.createRadialGradient(x, yy, 0, x, yy, 1.1 * k);
        q.addColorStop(0, "rgba(255,60,40,0.75)");
        q.addColorStop(1, "rgba(255,40,30,0)");
        g.fillStyle = q;
        g.fillRect(x - 1.1 * k, yy - 1.1 * k, 2.2 * k, 2.2 * k);
        g.globalCompositeOperation = "source-over";
      }
    });
  }

  /* The cars. */
  const out: Flat6Out = { carX: 0, carY: 0, carW: 0, horizon, tags: [] };
  const shade = (p: readonly number[], w: number) => {
    // Its dark patch, and the longer shadow the light throws.
    for (const [dx, dy, sx, sy, a] of [[0, -0.4, 0.56, 0.66, 0.5], [L.cast[0], -0.4 + L.cast[1], 0.6, 0.68, 0.36]] as const) {
      g.save();
      g.translate(p[0]! + dx * w, p[1]! + dy * w);
      g.scale(sx * w, sy * w);
      const q = g.createRadialGradient(0, 0, 0.35, 0, 0, 1);
      q.addColorStop(0, `rgba(${L.shadow},${a})`);
      q.addColorStop(1, `rgba(${L.shadow},0)`);
      g.fillStyle = q;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
  };
  rivals.forEach((rv, n) => {
    const i = rv.s / RACING_SEG;
    out.tags[n] = { x: -99, y: -99 };
    if (i < near + 0.4 || i > here + 200) return;
    list.push({ i: i + 0.05, draw: () => {
      const r = rowAt(i), x = rv.x * LAT_M, p = at(r, x), k = ppm(r, x) * (rv.size ?? 1), ahead = (rv.s - state.s) * S_M, right = rv.x > state.x;
      if (p[2] < 1) return;
      const t = at(r, x, 1.75);
      out.tags[n] = { x: t[0], y: t[1] };
      const pic = ahead < 0 ? "r0" : ahead < 2 ? "r1" : ahead < 4.5 ? "r2" : ahead < 9 ? "r3" : "r4";
      if (rv.ghost) return drawGhostFigure(g, rv.ghost, { x: p[0] - 1.6 * k, y: p[1] - 1.9 * k, w: 3.2 * k, h: 2.6 * k }, (c) => painted(c, img, place, pic, CUT[pic]!, null, p[0], p[1], k, right));
      g.globalAlpha = rv.alpha;
      shade(p, 2.42 * k);
      if (rv.live) {
        g.fillStyle = rv.live.colour;
        g.beginPath();
        g.ellipse(p[0], p[1], 1.5 * k, 0.45 * k, 0, 0, Math.PI * 2);
        g.fill();
      }
      painted(g, img, place, pic, CUT[pic]!, rv.paint, p[0], p[1], k, right);
      g.globalAlpha = 1;
      if (rv.live) drawGhostTag(g, rv.live, { x: t[0], y: t[1], w: 0, h: 0 });
    } });
  });
  {
    const { pic, x: px, y: py, k, yaw } = flat6Car(state, cam, o.over), p = [px, py] as const;
    out.carX = p[0];
    out.carY = p[1];
    out.carW = 2.42 * k;
    // Its shadow lies on the road, under every wall; the car itself is drawn at its rear wheels' place.
    shade(p, out.carW);
    const face = headingAt(path, state.s) + yaw, foot = pointAt(path, state.s, state.x), sn = Math.sin(face), cs = Math.cos(face);
    /** A point of the car on the screen: metres back from its middle, across it, up. */
    const part = (back: number, across: number, up: number): [number, number, number] => {
      const [cx, cy, cw] = clip([foot[0] - sn * back + cs * across, foot[1] + up, foot[2] + cs * back + sn * across]), q = Math.max(0.05, cw);
      return [((cx / q + 1) / 2) * W, ((1 - cy / q) / 2) * H, cw];
    };
    list.push({ i: here - (1.6 * CAR6_SCALE) / SEG_M, draw: () => {
      painted(g, img, place, `car${pic}`, CUT[`car${pic}`]!, o.paint, p[0], p[1], k);
      const M = RACING_CAR_MARKS[`car${pic}` as "car0"], tail = [p[0] + M[0] * k, p[1] + M[1] * k] as const, brake = state.pedal < 0 && !o.over ? 1 : 0;
      const w = (0.55 + brake * 0.8) * k;
      g.globalCompositeOperation = "lighter";
      const q = g.createRadialGradient(tail[0], tail[1], 0, tail[0], tail[1], w);
      q.addColorStop(0, `rgba(255,70,50,${0.6 + 0.35 * brake})`);
      q.addColorStop(1, "rgba(255,40,30,0)");
      g.fillStyle = q;
      g.fillRect(tail[0] - w, tail[1] - w, w * 2, w * 2);
      g.globalCompositeOperation = "source-over";
      // The air off the wing's tips at speed.
      const quick = o.over ? 0 : smooth(34, 62, speedMs(state.v));
      if (quick > 0.02) for (const side of [-1, 1]) {
        const n = side < 0 ? 2 : 4, a0 = [p[0] + M[n as 2]! * k, p[1] + M[(n + 1) as 3]! * k] as const, b0 = part(4.4 * CAR6_SCALE, side * 0.6 * CAR6_SCALE, 1.1 * CAR6_SCALE);
        if (b0[2] < 0.3) continue;
        const q2 = g.createLinearGradient(a0[0], a0[1], b0[0], b0[1]);
        q2.addColorStop(0, `rgba(255,255,255,${(0.75 * quick).toFixed(3)})`);
        q2.addColorStop(1, `rgba(255,255,255,${(0.35 * quick).toFixed(3)})`);
        g.strokeStyle = q2;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(a0[0], a0[1]);
        g.lineTo(b0[0], b0[1]);
        g.stroke();
      }
    } });
  }
  list.sort((p, q) => q.i - p.i);
  for (const e of list) e.draw();
  return out;
}
/** A bought paint's body and its marks. */
const PAINTS: Readonly<Record<CarPaint, readonly [RGB, RGB]>> = { stripes: [[32, 80, 216], [255, 255, 255]], gold: [[242, 193, 78], [255, 243, 196]], neon: [[255, 61, 203], [34, 228, 255]] };
const sprayed = new Map<string, HTMLCanvasElement>();
/** Draws a car's picture; in a bought paint, its body re-coloured (light, shade and shine kept), its flames in the paint's second colour. */
function painted(g: Ctx, img: HTMLCanvasElement, place: number, name: string, cut: FlatCut, paint: CarPaint | null | undefined, x: number, y: number, ppm: number, flip = false): void {
  if (!paint) return drawCut(g, img, cut, x, y, ppm, 0, flip);
  const key = `${place}|${name}|${paint}`, [sx, sy, w, h, ax, ay, m] = cut as unknown as [number, number, number, number, number, number, number];
  let c = sprayed.get(key);
  if (!c) {
    c = tile(w, h, (q) => q.drawImage(img, sx, sy, w, h, 0, 0, w, h));
    const q = c.getContext("2d")!, d = q.getImageData(0, 0, w, h), a = d.data, [body, mark] = PAINTS[paint], own = name.startsWith("car");
    for (let i = 0; i < a.length; i += 4) {
      const R = a[i]!, G = a[i + 1]!, B = a[i + 2]!, hi = Math.max(R, G, B), lo = Math.min(R, G, B);
      if (hi - lo < 46) continue;
      const to = own ? (R === hi ? (G - B > 0.34 * (hi - lo) ? mark : body) : null) : B === hi ? body : null;
      if (!to) continue;
      for (let j = 0; j < 3; j++) a[i + j] = lo + ((hi - lo) * to[j]!) / 255;
    }
    q.putImageData(d, 0, 0);
    if (sprayed.size > 40) sprayed.clear();
    sprayed.set(key, c);
  }
  const k = ppm / m;
  g.save();
  g.translate(x, y);
  g.scale(flip ? -k : k, k);
  g.drawImage(c, -ax, -ay);
  g.restore();
}
let soft: HTMLCanvasElement | null = null;
/** A soft warm light. */
function glow(): HTMLCanvasElement {
  return (soft ??= tile(64, 64, (g) => {
    const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, "rgba(255,190,96,0.95)");
    q.addColorStop(0.35, "rgba(255,160,60,0.32)");
    q.addColorStop(1, "rgba(255,150,50,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
  }));
}
