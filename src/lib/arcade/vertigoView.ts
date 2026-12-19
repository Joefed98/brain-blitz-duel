/**
 * Vertigo's world layout and chase camera (display only; never read by the sim). The sim runs on the course's distance
 * `s` and the deck's across `u`; this module lays the same pieces out in the world from a bending heading (each turn
 * piece bends by the level's curvature, a gentle downhill run, a small drop across each gap), exactly as the signed
 * mockup's buildCourse (#752, docs/mockups/new-games-dec-2026/src/pages/vertigo.js and src/3d/vertigo.py), so the 2D
 * renderer, the 3D view and the reveal all draw through the same numbers.
 *
 * Frames: course units (VG_U sim units to one); the mockup's Blender world (x right, y ahead, z up); the 3D scene
 * (three.js, y up): Blender (x, y, z) is scene (x, z, −y). The chase camera is the mockup's CAM: 2.0 behind, 0.9 up,
 * looking 3.4 ahead (0.1 up), 70° vertical field of view, banking into turns.
 */
import { cameraMatrices, project, type CameraMatrices, type Vec3 } from "@/lib/three/projection";
import { VG_FALL, VG_GAP, VG_MOVER, VG_START, VG_FINISH, VG_U, vgHopH, type VgCourse, type VgState } from "./vertigo";

export const VG_DS = 0.05;
const S_BEFORE = 8;
const S_AFTER = 16;

export interface VgLayout {
  course: VgCourse;
  n: number;
  s0: number;
  X: Float64Array;
  Y: Float64Array;
  TH: Float64Array;
  E: Float64Array;
  /** Each piece's bend (radians a unit). */
  k: readonly number[];
}

const layouts = new WeakMap<VgCourse, VgLayout>();

/** The course laid out in the world (cached per course). */
export function vgLayout(c: VgCourse): VgLayout {
  const hit = layouts.get(c);
  if (hit) return hit;
  const fin = c.pieces[c.pieces.length - 1]!;
  const end = fin.s2 / VG_U + S_AFTER;
  const s0 = -S_BEFORE;
  const n = Math.ceil((end - s0) / VG_DS) + 2;
  const X = new Float64Array(n);
  const Y = new Float64Array(n);
  const TH = new Float64Array(n);
  const E = new Float64Array(n);
  const k = c.pieces.map((p) => (p.turn * c.rules.k) / 1000);
  let x = 0;
  let y = s0;
  let th = 0;
  let e = 0;
  let pi = 0;
  for (let i = 0; i < n; i++) {
    const s = s0 + i * VG_DS;
    while (pi < c.pieces.length - 1 && c.pieces[pi]!.s2 / VG_U <= s) pi++;
    const p = c.pieces[pi]!;
    X[i] = x;
    Y[i] = y;
    TH[i] = th;
    E[i] = e;
    const kk = s < 0 || s > fin.s2 / VG_U ? 0 : k[pi]!;
    th += kk * VG_DS;
    x += Math.sin(th) * VG_DS;
    y += Math.cos(th) * VG_DS;
    const len = (p.s2 - p.s1) / VG_U;
    const de = s < 0 ? 0 : p.kind === VG_GAP || p.kind === VG_MOVER ? -0.13 / len : p.kind === VG_FINISH || p.kind === VG_START ? 0 : -0.012;
    e += de * VG_DS;
  }
  const out: VgLayout = { course: c, n, s0, X, Y, TH, E, k };
  layouts.set(c, out);
  return out;
}

function at(L: VgLayout, a: Float64Array, s: number): number {
  const f = Math.min(Math.max((s - L.s0) / VG_DS, 0), L.n - 1.001);
  const i = Math.floor(f);
  return a[i]! + (a[i + 1]! - a[i]!) * (f - i);
}

/** The heading (radians; 0 straight ahead, right positive) at a distance (course units). */
export function vgHeading(L: VgLayout, s: number): number {
  return at(L, L.TH, s);
}

/** A course point (course units: distance, across, height above the deck) in Blender's frame (x right, y ahead, z up). */
export function vgPt(L: VgLayout, s: number, u: number, lift = 0): [number, number, number] {
  const th = at(L, L.TH, s);
  return [at(L, L.X, s) + u * Math.cos(th), at(L, L.Y, s) - u * Math.sin(th), at(L, L.E, s) + lift];
}

/** The same point in the 3D scene (three.js, y up). */
export function vgScenePt(L: VgLayout, s: number, u: number, lift = 0): Vec3 {
  const p = vgPt(L, s, u, lift);
  return [p[0], p[2], -p[1]];
}

/** The bend of the piece at a distance (radians a unit). */
export function vgBendAt(L: VgLayout, s: number): number {
  const c = L.course;
  const sim = s * VG_U;
  for (let i = 0; i < c.pieces.length; i++) if (c.pieces[i]!.s2 > sim) return L.k[i]!;
  return 0;
}

/**
 * The Dart's bank into its steering (radians, display only), held small so its banked span stays within 2 px of the sim's
 * box (VG_DART_HW) at the chase camera's distance: at the wing tips (0.2 units behind the Dart's centre, about 1.8
 * from the camera on a 390-px field) 0.3 × (1 − cos 0.2) units is under 1.8 px.
 */
export const VG_BANK_MAX = 0.2;

/** The Dart's hover above the deck (course units) and its drawn size: its half span is the sim's box (vertigo.ts VG_DART_HW). */
export const VG_HOVER = 0.16;

/** Where the Dart is drawn (course units): distance, across, lift (hover + hop, or its fall). */
export function vgDartAt(s: VgState): { s: number; u: number; lift: number } {
  if (s.phase === VG_FALL) {
    // The tumble drawn (display only): the sim's own fall (on along the course at half speed, 12 a tick sideways, down
    // 6·k a tick) held where it is 0.37 s in, so the drop camera keeps the Dart big in frame to the run's end and never
    // pitches past the sky.
    const k = s.tick - s.fallTick;
    const kc = Math.min(k, 22);
    const back = k - kc;
    const ds = k > 0 ? ((s.s - s.fs) * kc) / k : 0;
    const h = s.h + 3 * k * (k + 1) - 3 * kc * (kc + 1);
    return { s: (s.fs + ds) / VG_U, u: (s.u - s.fallSide * 12 * back) / VG_U, lift: VG_HOVER + h / VG_U };
  }
  return { s: s.s / VG_U, u: s.u / VG_U, lift: VG_HOVER + vgHopH(s.air) / VG_U };
}

export interface VgCamSpec {
  eye: Vec3;
  target: Vec3;
  up: Vec3;
  fovY: number;
}

/** The camera's kind: the chase camera, the win's wider chase, the loss's drop camera beside the course, the reveal's high view. */
export type VgCamKind = "chase" | "win" | "drop";

/** The mockup's camera numbers. */
export const VG_CAM = { back: 2.0, up: 0.9, ahead: 3.4, look: 0.1, fovY: 70 } as const;

/** The camera for a state (display only). `boost` widens the view; a fall switches to the drop camera beside the course. */
export function vgCamSpec(L: VgLayout, st: VgState, aspect: number): VgCamSpec {
  const d = vgDartAt(st);
  const hop = st.phase === VG_FALL ? 0 : vgHopH(st.air) / VG_U;
  // A portrait field: the mockup's 70° vertical view; a wider field keeps the same horizontal view.
  const fov0 = st.boost > 0 ? 76 : VG_CAM.fovY;
  const fovY = aspect > 0.75 ? (2 * Math.atan(Math.tan((fov0 * Math.PI) / 360) * (0.75 / aspect)) * 180) / Math.PI : fov0;
  if (st.phase === VG_FALL) {
    // The drop camera: beside the course where it went over, looking past the edge and down.
    const es = st.fs / VG_U;
    const side = st.fallSide || 1;
    const p = L.course.pieces[st.pi]!;
    const eu = (side * p.hw) / VG_U;
    const eye = vgScenePt(L, es - 0.9, eu + side * 1.7, 0.85);
    // Aimed between the edge it went over and the Dart, and below the Dart, so the red rail and the tumbling Dart share
    // the frame's upper half, clear of the finish plaque in the middle.
    const target = vgScenePt(L, (es + 0.55 + d.s) / 2, (eu + side * 0.35 + d.u) / 2, d.lift - 0.55);
    return { eye, target, up: [0, 1, 0], fovY: Math.min(fovY, 60) };
  }
  if (st.ended === 1) {
    const sb = Math.min(d.s, L.course.gate / VG_U - 0.7);
    const eye = vgScenePt(L, sb - 3.0, 0, 0.85);
    const target = vgScenePt(L, sb + 6.0, 0, VG_CAM.look);
    return { eye, target, up: [0, 1, 0], fovY: fovY + 4 };
  }
  const eye = vgScenePt(L, d.s - VG_CAM.back, d.u * 0.8, VG_CAM.up + hop * 0.35);
  const target = vgScenePt(L, d.s + VG_CAM.ahead, d.u * 0.3, VG_CAM.look + hop * 0.2);
  // Bank into the turn just ahead (the mockup's roll −k × 0.9).
  const roll = -vgBendAt(L, d.s + 2.0) * 0.9;
  const f = norm(sub(target, eye));
  const right = norm(cross(f, [0, 1, 0]));
  const up0 = cross(right, f);
  const up: Vec3 = [up0[0] * Math.cos(roll) - right[0] * Math.sin(roll), up0[1] * Math.cos(roll) - right[1] * Math.sin(roll), up0[2] * Math.cos(roll) - right[2] * Math.sin(roll)];
  return { eye, target, up, fovY };
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** The camera's matrices for a state and a field of `width` × `height` CSS px. */
export function vgCamera(L: VgLayout, st: VgState, width: number, height: number): CameraMatrices {
  const c = vgCamSpec(L, st, width / Math.max(1, height));
  return cameraMatrices({ eye: c.eye, target: c.target, up: c.up, fovY: c.fovY, near: 0.05, far: 160 }, width, height);
}

/** A course point → screen px (and depth: < 0 or tiny behind the camera). */
export function vgAt(cam: CameraMatrices, L: VgLayout, s: number, u: number, lift = 0): { x: number; y: number; depth: number } {
  return project(cam, vgScenePt(L, s, u, lift));
}
