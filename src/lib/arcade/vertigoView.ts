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
import { VG_FALL, VG_GAP, VG_MOVER, VG_START, VG_FINISH, VG_U, vgDealOf, vgHopH, type VgCourse, type VgPiece, type VgRoute, type VgState } from "./vertigo";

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
  /** vertigoRev 2: each route's own layout (its middle is across 0), and each apron's (index: the piece). */
  routes?: readonly VgLayout[];
  aprons?: ReadonlyMap<number, VgLayout>;
  /** A route's place in the shared course's frame, for the camera's hand-over; the ground the camera rides (a bridge's step ramped). */
  route?: VgRoute;
  G?: Float64Array;
  /** Where a high bridge starts (its floor steps up there). */
  step?: number;
  /** Its islands, where the course has laid them itself (vertigoRev 4: clear of every one of its roads). */
  isles?: { w: readonly [number, number, number]; i: number; k: number; R: number; flip: boolean; pier?: number | null | undefined }[];
}

const layouts = new WeakMap<VgCourse, VgLayout>();

/** The course laid out in the world (cached per course). */
export function vgLayout(c: VgCourse): VgLayout {
  const hit = layouts.get(c);
  if (hit) return hit;
  if (c.routes) {
    const race = raceLayout(c);
    layouts.set(c, race);
    return race;
  }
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

/** The bend whose road is `long` ÷ 100 of the straight one: its heading swings evenly to ±this (radians). */
function swingFor(long: number): number {
  let lo = 0;
  let hi = 1.4;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (Math.log(1 / Math.cos(m) + Math.tan(m)) / m < long / 100) lo = m;
    else hi = m;
  }
  return lo;
}

/**
 * vertigoRev 2's course: the shared pieces laid as rev 1's (the splits' stretch is straight), and for every route a layout
 * of its own over the same distances, so a route is drawn, flown and watched through the same functions as the course. The
 * wide route swings out and back (its road as long as the sim's `long`); a high bridge stands on its floor and slopes down
 * to the rejoin.
 */
function raceLayout(c: VgCourse): VgLayout {
  const main: { p: VgPiece; i: number }[] = [];
  for (let i = 0; i < c.pieces.length; i++) if (!c.pieces[i]!.route) main.push({ p: c.pieces[i]!, i });
  const fin = c.pieces[c.pieces.length - 1]!;
  const end = fin.s2 / VG_U + S_AFTER;
  const s0 = -S_BEFORE;
  const n = Math.ceil((end - s0) / VG_DS) + 2;
  const arrays = () => ({ X: new Float64Array(n), Y: new Float64Array(n), TH: new Float64Array(n), E: new Float64Array(n), G: new Float64Array(n) });
  const base = arrays();
  const k = c.pieces.map((p) => (p.route ? 0 : (p.turn * c.rules.k) / 1000));
  let x = 0;
  let y = s0;
  let th = 0;
  let e = 0;
  let at = 0;
  for (let i = 0; i < n; i++) {
    const s = s0 + i * VG_DS;
    while (at < main.length - 1 && main[at]!.p.s2 / VG_U <= s) at++;
    const { p, i: pi } = main[at]!;
    base.X[i] = x;
    base.Y[i] = y;
    base.TH[i] = th;
    base.E[i] = base.G[i] = e;
    const inside = s >= p.s1 / VG_U && s <= fin.s2 / VG_U;
    th += (inside ? k[pi]! : 0) * VG_DS;
    x += Math.sin(th) * VG_DS;
    y += Math.cos(th) * VG_DS;
    const len = (p.s2 - p.s1) / VG_U;
    const de = s < 0 ? 0 : inside && (p.kind === VG_GAP || p.kind === VG_MOVER) ? -0.13 / len : p.kind === VG_FINISH || p.kind === VG_START ? 0 : -0.012;
    e += de * VG_DS;
  }
  /** The shared course moved across by `c0` + `off(s)`, turned by `turn(s)`, lifted by `up(s)`. */
  const shifted = (c0: number, off?: (s: number) => number, turn?: (s: number) => number, up?: (s: number) => number, ground?: (s: number) => number): VgLayout => {
    const a = arrays();
    for (let i = 0; i < n; i++) {
      const s = s0 + i * VG_DS;
      const u = c0 + (off?.(s) ?? 0);
      const h = base.TH[i]!;
      a.X[i] = base.X[i]! + u * Math.cos(h);
      a.Y[i] = base.Y[i]! - u * Math.sin(h);
      a.TH[i] = h + (turn?.(s) ?? 0);
      a.E[i] = base.E[i]! + (up?.(s) ?? 0);
      a.G[i] = base.E[i]! + (ground?.(s) ?? 0);
    }
    return { course: c, n, s0, ...a, k };
  };
  const routes = c.routes!.map((r, ri): VgLayout => {
    const a = r.s1 / VG_U;
    const b = r.s2 / VG_U;
    if (r.kind === "wide") {
      const max = swingFor(r.long);
      const q = (b - a) / 4;
      const kk = max / q;
      // The heading: out to `max`, back through 0 to −max, and home; the offset is its tangent summed.
      const head = (s: number) => {
        const d = Math.min(Math.max(s - a, 0), b - a);
        return d < q ? kk * d : d < 3 * q ? max - kk * (d - q) : kk * (d - 4 * q);
      };
      const off = (s: number) => {
        const d = Math.min(Math.max(s - a, 0), b - a);
        const f = (h: number) => -Math.log(Math.cos(h)) / kk;
        const peak = f(max);
        if (d <= q) return f(kk * d);
        if (d <= 3 * q) return 2 * peak - f(Math.abs(head(s)));
        return f(Math.abs(head(s)));
      };
      const swung = (s: number) => {
        const d = Math.min(Math.max(s - a, 0), b - a);
        // Out over the first half, back over the second: mirrored about the middle.
        const m = d <= 2 * q ? d : 4 * q - d;
        return m <= q ? off(a + m) : 2 * off(a + q) - off(a + 2 * q - m);
      };
      return { ...shifted(r.c / VG_U, (s) => r.side * swung(s), (s) => r.side * head(s)), route: r };
    }
    const top = c.pieces.find((p) => p.route === ri + 1 && p.fl);
    if (!top) return { ...shifted(r.c / VG_U), route: r };
    // The high bridge: its floor up from its first deck, level, then down over its last deck; the camera climbs over the gap.
    const last = [...c.pieces].reverse().find((p) => p.route === ri + 1)!;
    const up = top.fl! / VG_U;
    const t1 = top.s1 / VG_U;
    const down = (s: number) => (s < last.s1 / VG_U ? up : up * Math.max(0, 1 - (s - last.s1 / VG_U) / (b - last.s1 / VG_U)));
    return { ...shifted(r.c / VG_U, undefined, undefined, (s) => (s < t1 ? 0 : down(s)), (s) => (s < a ? 0 : s < t1 ? (up * (s - a)) / (t1 - a) : down(s))), route: r, step: t1 };
  });
  const aprons = new Map<number, VgLayout>();
  c.pieces.forEach((p, i) => {
    if (p.cx) aprons.set(i, shifted(p.cx / VG_U));
  });
  return { course: c, n, s0, ...base, k, routes, aprons };
}

/** The layout a piece is drawn through: its route's, an apron's own middle, or the course's. */
export function vgPieceLayout(L: VgLayout, i: number): VgLayout {
  const r = L.course.pieces[i]!.route;
  return (r ? L.routes?.[r - 1] : L.aprons?.get(i)) ?? L;
}

/** The layout the Dart flies through at a state. */
export function vgStateLayout(L: VgLayout, s: { route?: number | undefined }): VgLayout {
  return (s.route ? L.routes?.[s.route - 1] : null) ?? L;
}

function at(L: VgLayout, a: Float64Array, s: number): number {
  const f = Math.min(Math.max((s - L.s0) / VG_DS, 0), L.n - 1.001);
  const i = Math.floor(f);
  return a[i]! + (a[i + 1]! - a[i]!) * (f - i);
}

/** The floor's height at a distance (a high bridge's front is a step, not a slope). */
function floorAt(L: VgLayout, s: number): number {
  if (L.step !== undefined) {
    const i = Math.floor((s - L.s0) / VG_DS);
    if (i === Math.floor((L.step - 1e-9 - L.s0) / VG_DS) && i >= 0 && i < L.n - 1) return L.E[s < L.step ? i : i + 1]!;
  }
  return at(L, L.E, s);
}

/** The heading (radians; 0 straight ahead, right positive) at a distance (course units). */
export function vgHeading(L: VgLayout, s: number): number {
  return at(L, L.TH, s);
}

/** A course point (course units: distance, across, height above the deck) in Blender's frame (x right, y ahead, z up). */
export function vgPt(L: VgLayout, s: number, u: number, lift = 0): [number, number, number] {
  const th = at(L, L.TH, s);
  return [at(L, L.X, s) + u * Math.cos(th), at(L, L.Y, s) - u * Math.sin(th), floorAt(L, s) + lift];
}

/** The same point in the 3D scene (three.js, y up). */
export function vgScenePt(L: VgLayout, s: number, u: number, lift = 0): Vec3 {
  const p = vgPt(L, s, u, lift);
  return [p[0], p[2], -p[1]];
}

/** The bend of the piece at a distance (radians a unit). */
export function vgBendAt(L: VgLayout, s: number): number {
  // vertigoRev 2: the heading's turn over three units, so the camera's bank eases in and out through a split's bends.
  if (L.G) return (at(L, L.TH, s + 1.5) - at(L, L.TH, s - 1.5)) / 3;
  const c = L.course;
  const sim = s * VG_U;
  for (let i = 0; i < c.pieces.length; i++) if (c.pieces[i]!.s2 > sim) return L.k[i]!;
  return 0;
}

/** The height the camera, the trail and the gems ride at above the deck (course units); the ball itself sits on the deck (vertigoBall.ts). */
export const VG_HOVER = 0.16;

/**
 * A state that brings its own laid-out course, camera and world with it (the rolling race, vertigoRev 4: vertigoRollView.ts), so
 * the look's gate, islands and finishes are drawn on it by the same functions.
 */
export type VgLaidState = VgState & { laid?: VgLayout; eye?: VgCamSpec; world?: (v: never, gate: never, from: number, to: number, shown?: (p: VgPiece) => boolean) => void };
/** The course a state is drawn on, and the camera it is seen through. */
export const vgLaid = (s: VgState): VgLayout => (s as VgLaidState).laid ?? vgLayout(vgDealOf(s));
export const vgSeen = (L: VgLayout, s: VgState, aspect: number): VgCamSpec => (s as VgLaidState).eye ?? vgCamSpec(L, s, aspect);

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
  if (s.rev >= 2) return { s: s.s / VG_U, u: s.u / VG_U, lift: VG_HOVER + s.h / VG_U };
  return { s: s.s / VG_U, u: s.u / VG_U, lift: VG_HOVER + vgHopH(s.air) / VG_U };
}

/**
 * vertigoRev 2: a camera point `ahead` of the Dart, `share` of the way out to it. Just inside a route the camera is still the
 * shared course's (the same place as a tick before the split) and eases to the route's own over four units, and back again
 * before the rejoin, so it never jumps. A high bridge's step is climbed over its gap (G), not in one frame.
 */
function camPoint(course: VgLayout, L: VgLayout, d: { s: number; u: number }, ahead: number, share: number, lift: number): Vec3 {
  const on = (M: VgLayout, u: number): Vec3 => vgScenePt(M, d.s + ahead, u * share, lift + (M.G ? at(M, M.G, d.s + ahead) - floorAt(M, d.s + ahead) : 0));
  const own = on(L, d.u);
  const r = L.route;
  if (!r) return own;
  const near = Math.max(0, Math.min(1, 1 - Math.min(d.s - r.s1 / VG_U, r.s2 / VG_U - d.s) / 4));
  if (near <= 0) return own;
  const w = near * near * (3 - 2 * near);
  // The Dart's own place in the shared course's frame (its route may have swung away from it).
  const h = vgHeading(course, d.s);
  const a = vgPt(L, d.s, d.u);
  const b = vgPt(course, d.s, 0);
  const sh = on(course, (a[0] - b[0]) * Math.cos(h) - (a[1] - b[1]) * Math.sin(h));
  return [own[0] + (sh[0] - own[0]) * w, own[1] + (sh[1] - own[1]) * w, own[2] + (sh[2] - own[2]) * w];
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
/** The race's (the signed look, 24 Dec 2026): further back and higher, looking down the road at the ball. */
export const VG_CAM_RACE = { back: 3.0, up: 1.8, ahead: 4.2, look: -0.39, fovY: 62 } as const;

/** The camera for a state (display only). `boost` widens the view; a fall switches to the drop camera beside the course. */
export function vgCamSpec(course: VgLayout, st: VgState, aspect: number): VgCamSpec {
  const L = vgStateLayout(course, st);
  const d = vgDartAt(st);
  // The hop's height (over a high bridge's gap, above the ground the camera climbs).
  const hop = st.phase === VG_FALL ? 0 : L.G ? st.h / VG_U + floorAt(L, d.s) - at(L, L.G, d.s) : vgHopH(st.air) / VG_U;
  const race = Boolean(L.G);
  const CAM = race ? VG_CAM_RACE : VG_CAM;
  // A portrait field: the mockup's vertical view; a wider field keeps the same horizontal view.
  const fov0 = st.boost > 0 ? CAM.fovY + 6 : CAM.fovY;
  const fovY = aspect > 0.75 ? (2 * Math.atan(Math.tan((fov0 * Math.PI) / 360) * (0.75 / aspect)) * 180) / Math.PI : fov0;
  if (st.phase === VG_FALL) {
    // The drop camera: beside the course where it went over, looking past the edge and down.
    const es = st.fs / VG_U;
    const side = st.fallSide || 1;
    const p = L.course.pieces[st.pi]!;
    const eu = ((p.cx ?? 0) + side * p.hw) / VG_U;
    if (race) {
      // The signed fall: from just behind and outside the edge, the ball going down past it into the valley.
      const eye = vgScenePt(L, es - 1.9, eu + side * 0.3, 0.75);
      return { eye, target: vgScenePt(L, d.s + 0.3, d.u - side * 0.25, d.lift + 0.2), up: [side * 0.14, 1, 0], fovY: Math.min(fovY + 4, 66) };
    }
    const eye = vgScenePt(L, es - 0.9, eu + side * 1.7, 0.85);
    // Aimed between the edge it went over and the Dart, and below the Dart, so the red rail and the tumbling Dart share
    // the frame's upper half, clear of the finish plaque in the middle.
    const target = vgScenePt(L, (es + 0.55 + d.s) / 2, (eu + side * 0.35 + d.u) / 2, d.lift - 0.55);
    return { eye, target, up: [0, 1, 0], fovY: Math.min(fovY, 60) };
  }
  if (st.ended === 1 && !race) {
    const sb = Math.min(d.s, L.course.gate / VG_U - 0.7);
    const eye = vgScenePt(L, sb - 3.0, 0, 0.85);
    const target = vgScenePt(L, sb + 6.0, 0, VG_CAM.look);
    return { eye, target, up: [0, 1, 0], fovY: fovY + 4 };
  }
  const eye = camPoint(course, L, d, -CAM.back, race ? 0.62 : 0.8, CAM.up + hop * 0.35);
  const target = camPoint(course, L, d, CAM.ahead, race ? 0.62 : 0.3, CAM.look + hop * 0.2);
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
