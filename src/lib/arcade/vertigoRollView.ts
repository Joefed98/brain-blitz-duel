/**
 * Vertigo's rolling race laid out in the world, its ball and its camera (vertigoRev 4, 31 Dec 2026; display only, never read by
 * the sim). Three things live here, for the 2D painter, the 3D view, the reveal and replays alike:
 *
 *  - The world: every piece of the course, every way of a split at its own height, in the frame vertigoView.ts uses (x right,
 *    y ahead, z up, course units). The way a run took is also laid out as one of that module's layouts, so the gate, the islands
 *    and the finishes of the signed look are drawn through the functions they always were.
 *  - The ball: its place and the way out of the surface under it, on the road, round the edge, underneath, in the air, falling.
 *  - The camera (Joe's notes on the drawing): it looks into a bend before the ball is there and swings evenly through it, because
 *    its heading is the road's own averaged over the stretch it is looking at; it follows the ball across, up and round with
 *    weight and never past; going under, the world turns once over the whole of the edge and the road stays under the ball, so
 *    left and right stay left and right.
 */
import type { VgCamSpec, VgLaidState, VgLayout } from "./vertigoView";
import { VG_DS } from "./vertigoView";
import type { VgCourse, VgPiece, VgState } from "./vertigo";
import type { VgBallPose } from "./vertigoBall";
import { VR_BALL, VR_EDGE, VR_EV, VR_GAP, VR_HOLD, VR_SLAB, VR_U, vrCourseOf, vrHalf, vrRing, type VrState } from "./vertigoRoll";
import type { VrCourse, VrPiece } from "./vertigoRollCourse";

export type V3 = [number, number, number];
const R = VR_BALL / VR_U;
export const VR_R = R;
export const VR_ROUND = VR_EDGE / VR_U;
const uu = (n: number) => n / VR_U;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ================================ The world ================================ */

interface Laid { x: number; y: number; z: number; th: number; k: number; len: number; down: number; m0: number; m1: number; b0: number; b1: number }
export interface VrPath {
  key: string;
  /** The pieces run through, in order, and how far along each starts (units). */
  list: number[];
  from: number[];
  /** Where each piece stands in the list (-1: not on this way). */
  spot: number[];
  /** How far each piece's own middle stands right of one unbroken line down the whole way (a split sets its roads side by side). */
  set: number[];
  /** The first of each piece's own pieces in the layout, by its place in the list. */
  as: number[];
  L: VgLayout;
}
export interface VrWorld { c: VrCourse; laid: Laid[]; back: number[]; paths: Map<string, VrPath> }

const worlds = new WeakMap<VrCourse, VrWorld>();
/** A bump that leaves its near end at a slope of one and is flat and level at its far end. */
const bump = (t: number) => (t <= 0 || t >= 1 ? 0 : t * (1 - t) * (1 - t));

export function vrWorld(c: VrCourse): VrWorld {
  let w = worlds.get(c);
  if (w) return w;
  const laid: Laid[] = c.pieces.map((p) => ({ x: 0, y: 0, z: 0, th: 0, k: p.k / 65536, len: uu(p.len), down: p.down / 65536, m0: 0, m1: 0, b0: 0, b1: 0 }));
  const back = c.pieces.map(() => -1);
  c.pieces.forEach((p, i) => {
    const a = laid[i]!, end = place(a, a.len);
    for (const n of p.nx) {
      if (back[n.to]! >= 0) continue;
      back[n.to] = i;
      const off = uu(n.off), q = laid[n.to]!;
      q.x = end[0] + off * Math.cos(end[2]); q.y = end[1] - off * Math.sin(end[2]); q.th = end[2]; q.z = a.z - a.down * a.len;
    }
  });
  // The road's creases rounded off: a slope runs into the next over a unit or so either side, the lips of a gap left as they are.
  c.pieces.forEach((p, i) => {
    const a = laid[i]!, before = back[i]! >= 0 ? back[i]! : i, pb = c.pieces[before]!, nx = p.nx[0]?.to ?? i, pn = c.pieces[nx]!;
    const fork = p.nx.length > 1, join = pb.nx.length === 1 && c.pieces.filter((q) => q.nx.some((n) => n.to === i)).length > 1, on = p.nx.length ? c.pieces.filter((q) => q.nx.some((n) => n.to === nx)).length > 1 : false;
    const own = a.down;
    a.m0 = p.kind === VR_GAP || pb.kind === VR_GAP || join ? own : pb.nx.length > 1 ? laid[before]!.down : (own + laid[before]!.down) / 2;
    a.m1 = p.kind === VR_GAP || pn.kind === VR_GAP || fork ? own : on ? laid[nx]!.down : (own + laid[nx]!.down) / 2;
    a.b0 = a.b1 = Math.min(1.7, a.len / 2);
  });
  worlds.set(c, (w = { c, laid, back, paths: new Map() }));
  return w;
}
/** Along a laid piece: x, y and the heading. */
function place(a: Laid, at: number): [number, number, number] {
  const th = a.th + a.k * at;
  if (Math.abs(a.k) < 1e-7) return [a.x + Math.sin(a.th) * at, a.y + Math.cos(a.th) * at, th];
  return [a.x + (Math.cos(a.th) - Math.cos(th)) / a.k, a.y + (Math.sin(th) - Math.sin(a.th)) / a.k, th];
}
/** The road's height at a place on a piece (its middle line). */
function floor(a: Laid, at: number): number {
  return a.z - a.down * at - (a.m0 - a.down) * a.b0 * bump(at / a.b0) + (a.m1 - a.down) * a.b1 * bump((a.len - at) / a.b1);
}
/** A point: a piece, how far along it, how far across, how high over the road. */
export function vrPt(w: VrWorld, pi: number, at: number, u: number, lift = 0): V3 {
  const a = w.laid[pi]!, p = place(a, at);
  return [p[0] + u * Math.cos(p[2]), p[1] - u * Math.sin(p[2]), floor(a, at) + lift];
}
/** The worst step across, or up, between the end of a road and the start of the next (units): every joint must meet. */
export function vrSeam(c: VrCourse): number {
  const w = vrWorld(c);
  let worst = 0;
  c.pieces.forEach((p, i) => p.nx.forEach((n) => { worst = Math.max(worst, len(sub(vrPt(w, i, uu(p.len), uu(n.off)), vrPt(w, n.to, 0, 0)))); }));
  return worst;
}
export const vrHead = (w: VrWorld, pi: number, at: number): number => w.laid[pi]!.th + w.laid[pi]!.k * at;

/** The rounded slab's outline by the way round it from the middle of its top: the place, and the way out of it. */
export function vrRound(q: number, hw: number): { u: number; y: number; nu: number; ny: number } {
  const E = VR_ROUND, half = Math.PI * E, all = 4 * hw + 2 * half;
  let k = ((q % all) + all) % all;
  if (k <= hw) return { u: k, y: 0, nu: 0, ny: 1 };
  k -= hw;
  if (k <= half) { const a = k / E; return { u: hw + E * Math.sin(a), y: -E + E * Math.cos(a), nu: Math.sin(a), ny: Math.cos(a) }; }
  k -= half;
  if (k <= 2 * hw) return { u: hw - k, y: -2 * E, nu: 0, ny: -1 };
  k -= 2 * hw;
  if (k <= half) { const a = Math.PI + k / E; return { u: -hw + E * Math.sin(a), y: -E + E * Math.cos(a), nu: Math.sin(a), ny: Math.cos(a) }; }
  k -= half;
  return { u: -hw + k, y: 0, nu: 0, ny: 1 };
}
/** The surface under a place on a piece, and the way out of it. */
export function vrSkin(w: VrWorld, pi: number, at: number, u: number, lift = 0): { p: V3; n: V3 } {
  const p = w.c.pieces[pi]!;
  if (p.kind !== VR_SLAB) return { p: vrPt(w, pi, at, u, lift), n: [0, 0, 1] };
  const a = vrRound(u, uu(p.hw)), h = vrHead(w, pi, at), n: V3 = [a.nu * Math.cos(h), -a.nu * Math.sin(h), a.ny];
  return { p: add(vrPt(w, pi, at, a.u, a.y), n, lift), n };
}

/* ================================ The way a run takes ================================ */

/** The ways taken at each fork so far (the index out of it); at the fork itself, the one the ball is over. */
function chosen(c: VrCourse, s: Pick<VrState, "ways" | "pi" | "u">): number[] {
  const out: number[] = [];
  for (let w = s.ways; w > 0; w = Math.floor(w / 4)) out.unshift(w & 3);
  const p = c.pieces[s.pi]!;
  const now = p.nx.length > 1 ? p.nx.reduce((b, q, i) => (s.u >= q.lo ? i : b), 0) : -1;
  const list: number[] = [];
  let n = 0;
  for (let i = 0; i >= 0; ) {
    const q = c.pieces[i]!;
    if (q.nx.length > 1) {
      const low = q.nx.findIndex((e) => c.pieces[e.to]!.height === 0);
      const took = out[n];
      const go = took !== undefined ? (q.nx.length === 2 ? (took === 1 ? 0 : 1) : took - 1) : i === s.pi && now >= 0 ? now : Math.max(0, low);
      n++;
      list.push(go);
      i = q.nx[go]!.to;
    } else i = q.nx[0]?.to ?? -1;
  }
  return list;
}

/** The finish: the road past the line, as wide as the gate. */
const LAST = { long: 14, hw: 2.1 } as const;
export const VG_SLAB = 9;
const G = 1024;
export const vrPath = (w: VrWorld, s: Pick<VrState, "ways" | "pi" | "u">): VrPath => along(w, chosen(w.c, s));
/** The way that runs through a piece: at its own split the road it is on, the low road at every other. */
export function vrPathOf(w: VrWorld, i: number): VrPath {
  const to = w.c.pieces[i]!, take: number[] = [];
  for (let k = 0; k >= 0; ) {
    const p = w.c.pieces[k]!;
    if (p.nx.length > 1) {
      const mine = p.nx.findIndex((e) => { const q = w.c.pieces[e.to]!; return to.way > 0 && q.sec === to.sec && q.way === to.way; });
      take.push(mine >= 0 ? mine : Math.max(0, p.nx.findIndex((e) => w.c.pieces[e.to]!.height === 0)));
      k = p.nx[take[take.length - 1]!]!.to;
    } else k = p.nx[0]?.to ?? -1;
  }
  return along(w, take);
}
function along(w: VrWorld, take: readonly number[]): VrPath {
  const key = take.join("");
  let P = w.paths.get(key);
  if (P) return P;
  const c = w.c, list: number[] = [], from: number[] = [], set: number[] = [], spot = c.pieces.map(() => -1);
  let at = 0, f = 0, off = 0;
  for (let i = 0; i >= 0; ) {
    const p = c.pieces[i]!;
    spot[i] = list.length; list.push(i); from.push(at); set.push(off); at += w.laid[i]!.len;
    const n = p.nx.length > 1 ? p.nx[take[f++]!]! : p.nx[0];
    off += n ? uu(n.off) : 0;
    i = n?.to ?? -1;
  }
  const s0 = -8, n = Math.ceil((at + LAST.long + 16 - s0) / VG_DS) + 2;
  const L = { n, s0, X: new Float64Array(n), Y: new Float64Array(n), TH: new Float64Array(n), E: new Float64Array(n), k: [] as number[] };
  let j = 0;
  for (let i = 0; i < n; i++) {
    const q = s0 + i * VG_DS;
    while (j < list.length - 1 && q >= from[j + 1]!) j++;
    const a = w.laid[list[j]!]!, on = clamp(q - from[j]!, 0, a.len), over = q - from[j]! - on, p = place(a, on);
    L.X[i] = p[0] + Math.sin(p[2]) * over; L.Y[i] = p[1] + Math.cos(p[2]) * over; L.TH[i] = p[2]; L.E[i] = floor(a, on);
  }
  // The same road as the signed look's own pieces (a widening one in steps), the finish last.
  const pieces: VgPiece[] = [];
  const put = (kind: number, a: number, b: number, hw: number) => pieces.push({ kind, s1: Math.round(a * G), s2: Math.round(b * G), hw: Math.round(hw * G), turn: 0, drift: 0, strip: 0, rows: [], safe: [], rowLen: 0, swing: 0, phase: 0, nx: [pieces.length + 1] });
  const as: number[] = [];
  list.forEach((i, m) => {
    as.push(pieces.length);
    const p = c.pieces[i]!, a = from[m]!, l = w.laid[i]!.len, h0 = uu(p.hw), h1 = uu(p.hw2), steps = h0 === h1 ? 1 : 5;
    for (let q = 0; q < steps; q++) put(p.kind === VR_GAP ? 4 : p.kind === VR_SLAB ? VG_SLAB : pieces.length ? 1 : 0, a + (l * q) / steps, a + (l * (q + 1)) / steps, h0 + ((h1 - h0) * (q + 0.5)) / steps + (p.kind === VR_SLAB ? VR_ROUND : 0));
  });
  put(6, at, at + LAST.long, LAST.hw);
  delete (pieces[pieces.length - 1] as { nx?: unknown }).nx;
  const course = { level: c.level, rules: { hw: Math.round(G * 1), k: 1 }, pieces, gems: [], s0: 0, gate: Math.round(at * G), plain: 0, rev: 3, proof: [], par: c.par, draws: 1 } as unknown as VgCourse;
  P = { key, list, from, spot, set, as, L: { ...L, course } };
  if (w.paths.size > 40) w.paths.clear();
  w.paths.set(key, P);
  return P;
}

/* ================================ The ball ================================ */

export interface VrBody {
  /** The ball's middle, the way out of the surface, and the surface under it (null: nothing there). */
  p: V3;
  n: V3;
  foot: V3 | null;
  /** How high over it. */
  high: number;
  /** 0 to 1: how much of it is there (it fades in where it is set down again). */
  a: number;
}
/** Ticks since the last fall, and how long it holds. */
const fallen = (s: VrState) => { const all = VR_HOLD[Math.min(VR_HOLD.length - 1, Math.max(0, s.falls - 1))]!; return { t: Math.max(0, s.tick - s.evT), all, show: Math.round(all * 0.58) }; };
const RISE = 11;

export function vrBody(w: VrWorld, s: VrState): VrBody {
  if (s.phase === 2) {
    const f = fallen(s);
    if (s.hold <= RISE) {
      const g = vrSkin(w, s.pi, uu(s.at), 0), k = clamp(s.hold / RISE);
      return { p: add(g.p, g.n, R + 0.5 * k * k), n: g.n, foot: g.p, high: 0.5 * k * k, a: 1 - k * 0.45 };
    }
    // On out over the edge and down, the way it was going.
    const c = w.c.pieces[s.fp]!, hit = s.ev === VR_EV.wall, g = vrSkin(w, s.fp, uu(s.fa), uu(s.fu), uu(s.fh)), h = vrHead(w, s.fp, uu(s.fa)), q = f.t / 60;
    const on = uu(s.fv) * 60, side = uu(s.fvu) * 60, a = c.kind === VR_SLAB ? vrRound(uu(s.fu), uu(c.hw)) : { nu: 0, ny: 1 };
    const v: V3 = [Math.sin(h) * on + Math.cos(h) * side * a.ny, Math.cos(h) * on - Math.sin(h) * side * a.ny, -side * a.nu];
    const from = add(g.p, g.n, R);
    if (hit) { const k = 1 - (1 - clamp(q / 0.32)) ** 2; return { p: add([from[0], from[1], from[2] - 5.4 * Math.max(0, q - 0.1) ** 2], [Math.sin(h), Math.cos(h), 0], -0.42 * k), n: g.n, foot: null, high: 9, a: 1 }; }
    return { p: [from[0] + v[0] * q * 0.8, from[1] + v[1] * q * 0.8, from[2] + Math.min(0.6, v[2]) * q * 0.5 - 6.4 * q * q], n: g.n, foot: null, high: 9, a: 1 };
  }
  const h = uu(s.h), g = vrSkin(w, s.pi, uu(s.at), uu(s.u), h), gap = w.c.pieces[s.pi]!.kind === VR_GAP, foot = gap ? null : vrSkin(w, s.pi, uu(s.at), uu(s.u)).p;
  return { p: add(g.p, g.n, R), n: g.n, foot, high: Math.max(0, h), a: 1 };
}

/* ================================ The drawing's memory: the camera, the roll, the line behind ================================ */

export interface VrView {
  key: string;
  tick: number;
  /** The camera's place across and along the way (each with how fast it is moving), a hop's height, its heading and its lens. */
  cu: number; cuv: number; cs: number; csv: number; ch: number; chv: number; yaw: number; yawv: number; look: number; lookv: number; fov: number;
  pi: number; at: number;
  /** Where the camera stood and how it was turned, how fast that went, and what of it is still to settle after a change of road or a fall. */
  way: string; phase: number; foot: V3 | null; footv: V3; tilt: number; tiltv: number; owed: V3; owedv: V3; lean: number; leanv: number;
  /** The ball as it has rolled: its own right, ahead and up. */
  axle: V3; ahead: V3; up: V3;
  last: V3 | null;
  landed: number; hard: number;
  /** The line it has rolled. */
  trail: { t: number; p: V3; n: V3; v: number }[];
}
export const vrNewView = (): VrView => ({ key: "", tick: -1, cu: 0, cuv: 0, cs: 0, csv: 0, ch: 0, chv: 0, yaw: 0, yawv: 0, look: 0, lookv: 0, fov: 62, pi: 0, at: 0, way: "", phase: 0, foot: null, footv: [0, 0, 0], tilt: 0, tiltv: 0, owed: [0, 0, 0], owedv: [0, 0, 0], lean: 0, leanv: 0, axle: [1, 0, 0], ahead: [0, 0.92, 0.39], up: [0, -0.39, 0.92], last: null, landed: -99, hard: 0, trail: [] });

/** The camera's own numbers (course units, radians, seconds). */
export const VR_CAM = {
  back: 3.35, up: 2.15, ahead: 4.4, low: 0.35, fov: 62, wide: 7,
  /** How much of the ball's way across it goes with; of a hop's height. */
  across: 0.72, hop: 0.35,
  /** It follows a ball that has left the road this far past its edge, no further. */
  off: 0.4,
  /** The stretch of road its place and its look are turned to (behind and ahead of the ball). */
  eyeFrom: -1.6, eyeTo: 5, lookFrom: 0.4, lookTo: 7.6,
  /** It never looks further into a bend than this past the line it stands on (radians): the ball stays well inside the picture. */
  into: 0.2,
  /** How quickly each settles (higher is quicker). */
  sideW: 9, alongW: 7, hopW: 10, turnW: 9, lensW: 3, heldW: 5.5, settleW: 5.5,
  /** It looks this much further ahead (seconds of road) for each unit of speed over `fast`, so a bend taken at speed swings no quicker. */
  fast: 5.5, more: 0.55,
} as const;

/** The road's heading averaged over a stretch of the way, the middle counting most. */
function heading(L: VgLayout, a: number, b: number): number {
  let sum = 0, n = 0;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, f = clamp((a + (b - a) * t - L.s0) / VG_DS, 0, L.n - 1.001), j = Math.floor(f), k = 0.15 + Math.sin(Math.PI * t);
    sum += (L.TH[j]! + (L.TH[j + 1]! - L.TH[j]!) * (f - j)) * k; n += k;
  }
  return sum / n;
}
function sample(L: VgLayout, a: Float64Array, s: number): number {
  const f = clamp((s - L.s0) / VG_DS, 0, L.n - 1.001), j = Math.floor(f);
  return a[j]! + (a[j + 1]! - a[j]!) * (f - j);
}
/** That unbroken line at a place along the way: x, y and its heading. */
function spine(w: VrWorld, P: VrPath, s: number): [number, number, number] {
  let j = 0;
  while (j < P.list.length - 1 && s >= P.from[j + 1]!) j++;
  const a = w.laid[P.list[j]!]!, q = s - P.from[j]!, on = clamp(q, 0, a.len), p = place(a, on), o = P.set[j]!, over = q - on;
  return [p[0] - o * Math.cos(p[2]) + Math.sin(p[2]) * over, p[1] + o * Math.sin(p[2]) + Math.cos(p[2]) * over, p[2]];
}
/** The road's height, evened out a little so that the camera rides over a crease. */
const rise = (L: VgLayout, s: number) => { let z = 0; for (const d of [-1.2, -0.6, 0, 0.6, 1.2]) z += sample(L, L.E, s + d); return z / 5; };

/** What the camera is with: the ball, or the place it went over, then the place it is set down. */
function subject(s: VrState): { pi: number; at: number; u: number; h: number; v: number } {
  if (s.phase === 2) {
    const f = fallen(s);
    return f.t < f.show ? { pi: s.fp, at: uu(s.fa), u: uu(s.fu), h: 0, v: 0 } : { pi: s.pi, at: uu(s.at), u: 0, h: 0, v: 0 };
  }
  return { pi: s.pi, at: uu(s.at), u: uu(s.u), h: Math.max(-0.4, uu(s.h)), v: uu(s.v) * 60 };
}
/** The camera's own way round a slab: less than the ball's on top, the whole of it underneath. */
function round(u: number, hw: number): number {
  const g = 4 * hw + 2 * Math.PI * VR_ROUND, n = Math.round(u / g), r = u - n * g, a = Math.abs(r), top = VR_CAM.across * hw;
  return n * g + Math.sign(r) * (a <= hw ? a * VR_CAM.across : top + ((a - hw) * (g / 2 - top)) / (g / 2 - hw));
}

export interface VrFrame {
  s: VrState;
  w: VrWorld;
  path: VrPath;
  /** How far along the way taken (units). */
  sp: number;
  body: VrBody;
  cam: VgCamSpec;
  pose: VgBallPose;
  /** 0 on top, 1 underneath. */
  under: number;
  /** The same moment as the signed look's own state: for its gate, its islands and its finishes. */
  race: VrRace;
}
export type VrRace = VgState & { laid: VgLayout; eye: VgCamSpec; frame?: VrFrame; world?: VgLaidState["world"] };

const spring = (x: number, v: number, to: number, w: number): [number, number] => { const h = 1 / 60, a = w * w * (to - x) - 2 * w * v; v += a * h; return [x + v * h, v]; };
/** Turns a vector about an axis (length 1). */
const turned = (a: V3, e: V3, q: number): V3 => { const c = Math.cos(q), n = Math.sin(q), d = (a[0] * e[0] + a[1] * e[1] + a[2] * e[2]) * (1 - c), x = cross(e, a); return [a[0] * c + x[0] * n + e[0] * d, a[1] * c + x[1] * n + e[1] * d, a[2] * c + x[2] * n + e[2] * d]; };

/** One picture's worth: takes the state into the memory and says where everything stands. `still`: reduced motion. */
export function vrFrame(s: VrState, m: VrView, aspect: number, still = false): VrFrame {
  const c = vrCourseOf(s), w = vrWorld(c), path = vrPath(w, s.phase === 2 ? { ...s, pi: s.pi } : s), body = vrBody(w, s);
  const q = subject(s), piece = c.pieces[q.pi]!, slab = piece.kind === VR_SLAB, hw = uu(vrHalf(piece, Math.min(piece.len, q.at * VR_U)));
  const j = Math.max(0, path.spot[q.pi]!), sp = path.from[j]! + q.at, L = path.L;
  const set = path.set[j]!, toU = set + (slab ? round(q.u, hw) : clamp(q.u, -hw - VR_CAM.off, hw + VR_CAM.off) * VR_CAM.across);
  const key = `${s.seed}:${s.lv}`, dt = s.tick - m.tick, fresh = m.key !== key || dt < 0 || dt > 40 || m.tick < 0;
  if (fresh || dt > 0) {
    const far = VR_CAM.more * Math.max(0, m.csv - VR_CAM.fast), eyeTo = heading(L, sp + VR_CAM.eyeFrom - far, sp + VR_CAM.eyeTo + far), lookTo = heading(L, sp + VR_CAM.lookFrom - far, sp + VR_CAM.lookTo + far), lens = VR_CAM.fov + VR_CAM.wide * smooth(5, 8.5, q.v);
    if (fresh) Object.assign(m, vrNewView(), { key, cu: toU, cs: sp, csv: q.v, ch: q.h * VR_CAM.hop, yaw: eyeTo, look: lookTo, fov: lens, pi: q.pi, at: q.at });
    else {
      // A whole turn round a slab is no way across.
      const a = path.spot[m.pi]!;
      const old = c.pieces[m.pi]!, g = 4 * uu(old.kind === VR_SLAB ? old.hw : piece.hw) + 2 * Math.PI * VR_ROUND;
      if (old.kind === VR_SLAB && m.pi !== q.pi) m.cu -= g * Math.round((m.cu - path.set[Math.max(0, a)]!) / g);
      // Set down on a plain road after going over a slab's edge: from here on it is across that the camera has to come, not round.
      if (old.kind === VR_SLAB && !slab && a >= 0 && Math.abs(m.cu - path.set[a]!) > uu(old.hw)) { m.cu = path.set[a]! + vrRound(m.cu - path.set[a]!, uu(old.hw)).u; m.cuv = 0; }
      if (slab && Math.abs(m.cu - toU) > g / 2 + 0.6) m.cu += g * Math.round((toU - m.cu) / g);
      // Set back down after a fall, it comes over without hurry.
      const held = s.phase === 2, sideW = held ? VR_CAM.heldW : slab ? VR_CAM.sideW * 1.5 : VR_CAM.sideW, alongW = held ? VR_CAM.heldW : VR_CAM.alongW;
      for (let i = 0; i < dt; i++) {
        [m.cu, m.cuv] = spring(m.cu, m.cuv, toU, sideW);
        // Along the road it runs at the ball's own pace, and takes a sudden stop, a gain or a jump with weight.
        m.csv += (alongW ** 2 * (sp - (q.v * (dt - 1 - i)) / 60 - m.cs) + 2 * alongW * (q.v - m.csv)) / 60;
        m.cs += m.csv / 60;
        [m.ch, m.chv] = spring(m.ch, m.chv, q.h * VR_CAM.hop, VR_CAM.hopW);
        [m.yaw, m.yawv] = spring(m.yaw, m.yawv, eyeTo, VR_CAM.turnW);
        [m.look, m.lookv] = spring(m.look, m.lookv, lookTo, VR_CAM.turnW);
        m.fov += (lens - m.fov) * (VR_CAM.lensW / 60);
      }
    }
    m.pi = q.pi; m.at = q.at;
    // It rolls by the ground it covers, about its own axle; in the air it turns as it was spun.
    const h = vrHead(w, s.pi, uu(s.at)), right: V3 = [Math.cos(h), -Math.sin(h), 0];
    if (!fresh && m.last && s.phase !== 0) {
      const d = sub(body.p, m.last), far = len(d);
      let axis: V3 = [0, 0, 1], a = 0;
      if (s.phase === 2) { axis = right; a = -0.16 * dt; }
      else if (s.air && s.spin) { axis = s.spin > 2 ? body.n : right; a = (s.spin === 1 ? -0.62 : s.spin === 2 ? 0.5 : s.spin === 3 ? 0.55 : -0.55) * dt; }
      else if (far > 1e-6 && far < 1) { const e = cross(body.n, d), l = len(e); if (l > 1e-6) { axis = [e[0] / l, e[1] / l, e[2] / l]; a = l / R; } }
      if (s.phase === 1 && s.bite > 60) a *= -0.35;
      if (a) { m.axle = unit(turned(m.axle, axis, a)); m.ahead = turned(m.ahead, axis, a); m.up = unit(cross(m.axle, m.ahead)); m.ahead = cross(m.up, m.axle); }
      if (s.phase === 1 && s.hook > 0) { const t = 0.3 * -s.side * (s.hook / 48) * dt; m.axle = turned(m.axle, body.n, t); m.ahead = turned(m.ahead, body.n, t); m.up = turned(m.up, body.n, t); }
    }
    m.last = body.p;
    if (!s.air && s.phase === 1 && s.tick - s.evT < dt + 1 && (s.ev === VR_EV.land || s.ev === VR_EV.back || s.ev === VR_EV.hook || s.ev === VR_EV.run)) {
      m.landed = s.evT; m.hard = clamp((s.ev === VR_EV.run ? 4 : uu(s.evN) * 60) / 6, 0.25, 1);
      if (!still) m.chv -= 1.1 * m.hard;
    }
    // A kerb shot or a run on is a gain: the lens opens with it for a moment.
    if (!still && !fresh && s.phase === 1 && s.tick - s.evT < dt && (s.ev === VR_EV.shot || s.ev === VR_EV.run)) m.fov += Math.min(4, 3.4 * uu(s.evN) * 60);
    if (s.phase !== 1 || s.air || !body.foot) m.trail.length = 0;
    else { m.trail.push({ t: s.tick, p: add(body.foot, body.n, 0.02), n: body.n, v: uu(s.v) * 60 }); while (m.trail.length > 34) m.trail.shift(); }
    m.key = key; m.tick = s.tick;
  }
  // Where the camera is, from the memory alone.
  const cs = clamp(m.cs, -6, L.n * VG_DS - 20), [x, y, th] = spine(w, path, cs), z = rise(L, cs);
  let foot: V3, under = 0, tilt = 0;
  if (slab) {
    const g = 4 * hw + 2 * Math.PI * VR_ROUND, cu = m.cu - set, r = cu - g * Math.round(cu / g), a = vrRound(cu, hw), out = hw * 0.55;
    under = still ? (Math.abs(vrRing(s.u, piece.hw)) > piece.hw + (Math.PI * VR_EDGE) / 2 ? 1 : 0) : smooth(out, g / 2 - out, Math.abs(r)) * lip(w, path, q);
    tilt = Math.PI * under * (Math.sign(r) || 1);
    foot = [x + (set + a.u) * Math.cos(th), y - (set + a.u) * Math.sin(th), z + a.y];
  } else foot = [x + m.cu * Math.cos(th), y - m.cu * Math.sin(th), z];
  // A fall, a set down or another road is a new place to be: it goes there from where it was, at the pace it had, and settles. It never cuts.
  const wrap = (v: number) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI)), way = `${path.key}/${slab ? 1 : 0}`, stage = s.phase === 2 && fallen(s).t >= fallen(s).show ? 3 : s.phase;
  if (fresh || still || !m.foot) { m.owed = [0, 0, 0]; m.owedv = [0, 0, 0]; m.lean = m.leanv = 0; m.footv = [0, 0, 0]; }
  else if (dt > 0) {
    if (m.way !== way || m.phase !== stage) {
      m.owed = sub(add(m.foot, m.footv, dt / 60), foot);
      m.lean = wrap(m.tilt + (m.tiltv * dt) / 60 - tilt);
      m.owedv = [0, 0, 0]; m.leanv = m.way.endsWith("1") === slab ? 0 : m.tiltv;
    } else for (let i = 0; i < dt; i++) {
      const w = VR_CAM.settleW;
      for (const k of [0, 1, 2] as const) [m.owed[k], m.owedv[k]] = spring(m.owed[k], m.owedv[k], 0, w);
      [m.lean, m.leanv] = spring(m.lean, m.leanv, 0, w);
    }
  }
  foot = add(foot, m.owed); tilt += m.lean;
  if (fresh || dt > 0) { m.footv = m.foot && !fresh ? add([0, 0, 0], sub(foot, m.foot), 60 / Math.max(1, dt)) : [0, 0, 0]; m.tiltv = m.foot && !fresh ? (wrap(tilt - m.tilt) * 60) / Math.max(1, dt) : 0; m.foot = foot; m.tilt = tilt; m.way = way; m.phase = stage; }
  under = still ? under : Math.abs(wrap(tilt)) / Math.PI;
  const n: V3 = [Math.sin(tilt) * Math.cos(th), -Math.sin(tilt) * Math.sin(th), Math.cos(tilt)];
  const C = VR_CAM, flat = 1 - under, climb = (rise(L, cs + C.ahead) - z) * 0.8, dip = (z - rise(L, cs - C.back)) * 0.8;
  const eye = add(add(foot, [Math.sin(m.yaw), Math.cos(m.yaw), 0], -C.back), n, C.up + m.ch);
  const look = m.yaw + C.into * Math.tanh((m.look - m.yaw) / C.into);
  const target = add(add(foot, [Math.sin(look), Math.cos(look), 0], C.ahead), n, m.ch * 0.6 - C.low);
  eye[2] -= dip * (flat > 0.5 ? 1 : 0.6); target[2] += climb;
  const fovY = aspect > 0.75 ? (2 * Math.atan(Math.tan((m.fov * Math.PI) / 360) * (0.75 / aspect)) * 180) / Math.PI : m.fov;
  const scene = (p: V3): V3 => [p[0], p[2], -p[1]];
  const cam: VgCamSpec = { eye: scene(eye), target: scene(target), up: scene(n), fovY };
  // It gives a little as it lands: only its height, and only on top.
  const age = s.tick - m.landed, flatten = still || s.phase !== 1 || age < 0 || age >= 10 || body.n[2] < 0.9 ? 0 : 0.2 * m.hard * (1 - age / 10) ** 2;
  const pose: VgBallPose = { centre: [body.p[0], body.p[1], body.p[2] - R * flatten], axle: m.axle, ahead: m.ahead, up: m.up, squash: 1 - flatten, roll: 0, yaw: 0, lean: 0, height: body.high, shadow: null };
  const mine = path.spot[s.pi]!, along = (mine >= 0 ? path.from[mine]! : 0) + uu(s.at);
  const race = asRace(s, c, path, along, cam), frame: VrFrame = { s, w, path, sp: along, body, cam, pose, under, race };
  race.frame = frame;
  return frame;
}

/** Where a road runs into a rounded slab and out of it the picture is level, and turns with the ball from there: 0 at the joint. */
function lip(w: VrWorld, P: VrPath, q: { pi: number; at: number; u: number }): number {
  const slab = (i: number) => i >= 0 && i < P.list.length && w.c.pieces[P.list[i]!]!.kind === VR_SLAB, j = P.spot[q.pi]!, len = w.laid[q.pi]!.len, hw = uu(w.c.pieces[q.pi]!.hw);
  const into = slab(j - 1) ? 1 : smooth(0, 1.6, q.at), over = smooth(hw, hw + Math.PI * VR_ROUND, Math.abs(uu(vrRing(Math.round(q.u * VR_U), w.c.pieces[q.pi]!.hw))));
  return into * (slab(j + 1) ? 1 : 1 - (1 - over) * (1 - smooth(0, 1.6, len - q.at)));
}

/** The state as the race before it would have it. */
function asRace(s: VrState, c: VrCourse, P: VrPath, sp: number, eye: VgCamSpec): VrRace {
  const at = Math.round(sp * G), fp = c.pieces[s.fp]!, over = P.spot[s.fp]! >= 0 ? P.from[P.spot[s.fp]!]! + uu(s.fa) : sp, pieces = P.L.course.pieces;
  const find = (q: number) => { const i = pieces.findIndex((p) => q < p.s2); return i < 0 ? pieces.length - 1 : i; };
  const side = fp.kind === VR_GAP || s.ev === VR_EV.wall ? 0 : Math.sign(fp.kind === VR_SLAB ? vrRing(s.fu, fp.hw) : s.fu);
  const u = c.pieces[s.pi]!.kind === VR_SLAB ? Math.max(-1, Math.min(1, vrRing(s.u, c.pieces[s.pi]!.hw) / VR_U)) : uu(s.u);
  return {
    tick: s.tick, rev: 3, seed: s.seed, lv: s.lv, phase: 1, s: at, u: Math.round(u * G), tu: 0, air: 0, h: Math.round(uu(s.h) * G), pi: find(at), boost: 0, cells: 0, sp: -1, prog: 0, paid: 0, weakT: 0, gi: 0, gems: 0, got: [],
    fs: Math.round(over * G), fallTick: s.evT, fallSide: side, hops: s.hops, boosts: 0, gemTick: -999, cellTick: -999, acted: s.acted, rejects: 0, ended: s.ended, endTick: s.endTick, std: 1, route: 0, hb: 0, best: at, cp: 0, falls: s.falls,
    laid: P.L, eye,
  };
}

/* ================================ What stands in the way ================================ */

/**
 * How much of each way of a split shows, from the ball's place alone: all of them up to the split; once a road is taken the
 * others are gone within four units, and come back only as the roads meet again. So nothing over, under or beside the ball's own
 * road is ever between it and the eye.
 */
export function vrShown(c: VrCourse, s: Pick<VrState, "pi" | "at" | "phase" | "fp" | "fa">, i: number): number {
  const here = s.phase === 2 ? s.fp : s.pi, a = c.pieces[here]!, p: VrPiece = c.pieces[i]!;
  if (p.way === 0 || a.sec !== p.sec || a.way === 0 || a.way === p.way) return 1;
  let from = uu(s.phase === 2 ? s.fa : s.at), left = uu(a.len) - from;
  for (let j = here - 1; j >= 0 && c.pieces[j]!.way === a.way && c.pieces[j]!.sec === a.sec; j--) from += uu(c.pieces[j]!.len);
  for (let j = here + 1; j < c.pieces.length && c.pieces[j]!.way === a.way && c.pieces[j]!.sec === a.sec; j++) left += uu(c.pieces[j]!.len);
  return Math.max(1 - smooth(0.4, 4, from), 1 - smooth(1, 5, left));
}
/** The wall's: it thins once the ball is through it, or under it, while the eye is still behind it. */
export function vrWallShown(sp: number, wall: number, under: number): number {
  const past = sp - wall;
  return past < -0.9 ? 1 - 0.85 * under * smooth(-6, -2, past) : Math.max(0.12, 1 - smooth(-0.9, 0.5, past)) ;
}
