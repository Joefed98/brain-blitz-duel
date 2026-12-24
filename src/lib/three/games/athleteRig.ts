/**
 * The modelled athletes of the Sports 3D views (looks build, December 2026; display only, never read by a sim).
 *
 * The signed mockups' people are MakeHuman bodies (CC0) posed by a small solver (scripts/three-art/sports_c/body.py): a
 * pose says where the hips, hands and feet are and how the hips, chest and head are turned, and the limbs follow. This is
 * that solver again, so the game's athletes stand exactly as the mockups' do and move between those poses. The meshes are
 * written in the skeleton's rest pose by scripts/three-art/rigged.py, with the same bones in the same order (RIG_BONES).
 *
 * Metres; y up; an athlete faces +z and +x is their own left.
 */
import { Bone, BufferAttribute, Matrix4, Skeleton, SkinnedMesh, type BufferGeometry, type Material } from "three";

export type V3 = readonly [number, number, number];
/** A 3 × 3 rotation, row by row. */
type M3 = readonly [number, number, number, number, number, number, number, number, number];
type Q = [number, number, number, number];
type Side = "L" | "R";

export interface RigData {
  head: Readonly<Record<string, readonly number[]>>;
  hand: Readonly<Record<string, { f: readonly number[]; p: readonly number[] }>>;
  height: number;
}

/** Where a body is and how it is turned: every angle in degrees (yaw to their left, pitch forward, roll to their right on screen facing us). */
export interface Pose {
  /** The middle of the hip joints. */
  pelvis: V3;
  hips?: V3;
  chest?: V3;
  head?: V3;
  footL: V3;
  footR: V3;
  footrotL?: V3;
  footrotR?: V3;
  kneeL?: V3;
  kneeR?: V3;
  handL: V3;
  handR: V3;
  elbowL?: V3;
  elbowR?: V3;
  /** Each hand's finger direction and palm normal. */
  palmL?: readonly [V3, V3];
  palmR?: readonly [V3, V3];
}

const SIDE_BONES = ["upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot", "clavicle", "shoulder01", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist"];
/** The bones, in the meshes' own order (rigged.py's BONES). */
export const RIG_BONES: readonly string[] = [
  "root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head",
  ...(["L", "R"] as const).flatMap((s) => SIDE_BONES.map((n) => `${n}.${s}`)),
];

/* ---------------------------------------------------------------- arithmetic */

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => mul(a, 1 / (len(a) + 1e-12));
const I: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mm = (a: M3, b: M3): M3 => [
  a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
];
const tr = (a: M3): M3 => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const mv = (a: M3, v: V3): V3 => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
/** Columns → matrix. */
const cols = (a: V3, b: V3, c: V3): M3 => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
const D2R = Math.PI / 180;

/** body.py's `rot`: yaw turns to their left, pitch leans forward, roll tips toward +x. */
export function rigRot(v: V3 = [0, 0, 0]): M3 {
  const [y, p, r] = [v[0] * D2R, v[1] * D2R, v[2] * D2R];
  const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
  return mm(mm([cy, 0, sy, 0, 1, 0, -sy, 0, cy], [1, 0, 0, 0, cp, -sp, 0, sp, cp]), [cr, sr, 0, -sr, cr, 0, 0, 0, 1]);
}

function qOf(m: M3): Q {
  const t = m[0] + m[4] + m[8];
  let q: Q;
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    q = [s / 4, (m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s];
  } else {
    const d = [m[0], m[4], m[8]];
    const i = d[0]! >= d[1]! && d[0]! >= d[2]! ? 0 : d[1]! >= d[2]! ? 1 : 2;
    const j = (i + 1) % 3, k = (i + 2) % 3;
    const at = (r: number, c: number) => m[r * 3 + c]!;
    const s = Math.sqrt(Math.max(1e-12, 1 + at(i, i) - at(j, j) - at(k, k))) * 2;
    q = [0, 0, 0, 0];
    q[0] = (at(k, j) - at(j, k)) / s;
    q[i + 1] = s / 4;
    q[j + 1] = (at(j, i) + at(i, j)) / s;
    q[k + 1] = (at(k, i) + at(i, k)) / s;
  }
  const n = Math.hypot(...q) || 1;
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}
function mOf([w, x, y, z]: Q): M3 {
  return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
}
function slerp(a: M3, b: M3, t: number): M3 {
  const p = qOf(a);
  let q = qOf(b);
  let d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3];
  if (d < 0) (q = [-q[0], -q[1], -q[2], -q[3]]), (d = -d);
  let u = 1 - t, v = t;
  if (d <= 0.9995) {
    const th = Math.acos(d), s = Math.sin(th);
    (u = Math.sin((1 - t) * th) / s), (v = Math.sin(t * th) / s);
  }
  const r: Q = [p[0] * u + q[0] * v, p[1] * u + q[1] * v, p[2] * u + q[2] * v, p[3] * u + q[3] * v];
  const n = Math.hypot(...r);
  return mOf([r[0] / n, r[1] / n, r[2] / n, r[3] / n]);
}
/** The shortest turn from direction a to direction b. */
function swing(a0: V3, b0: V3): M3 {
  const a = norm(a0), b = norm(b0), c = dot(a, b);
  if (c < -0.9999) {
    const x = norm(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]));
    return [2 * x[0] * x[0] - 1, 2 * x[0] * x[1], 2 * x[0] * x[2], 2 * x[1] * x[0], 2 * x[1] * x[1] - 1, 2 * x[1] * x[2], 2 * x[2] * x[0], 2 * x[2] * x[1], 2 * x[2] * x[2] - 1];
  }
  const v = cross(a, b);
  const K: M3 = [0, -v[2], v[1], v[2], 0, -v[0], -v[1], v[0], 0];
  const KK = mm(K, K);
  return I.map((e, i) => e + K[i]! + KK[i]! / (1 + c)) as unknown as M3;
}
/** A share t of R's twist about an axis. */
function twist(R: M3, axis: V3, t: number): M3 {
  let q = qOf(R);
  if (q[0] < 0) q = [-q[0], -q[1], -q[2], -q[3]];
  const a = norm(axis);
  const h = Math.atan2(q[1] * a[0] + q[2] * a[1] + q[3] * a[2], q[0]) * t;
  const s = Math.sin(h);
  return mOf([Math.cos(h), s * a[0], s * a[1], s * a[2]]);
}
function frame(d0: V3, h0: V3): M3 {
  const d = norm(d0);
  const h = norm(sub(h0, mul(d, dot(h0, d))));
  return cols(d, h, cross(d, h));
}
/** The middle joint (and the end it can reach) of a two-bone limb from a to c, bending toward `pole`. */
function twoBone(a: V3, c0: V3, l1: number, l2: number, pole0: V3): [V3, V3] {
  const pole = norm(pole0);
  const d = len(sub(c0, a));
  const u = mul(sub(c0, a), 1 / (d + 1e-9));
  const d2 = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), (l1 + l2) * 0.997);
  const x = (l1 * l1 - l2 * l2 + d2 * d2) / (2 * d2);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let n = sub(pole, mul(u, dot(pole, u)));
  n = len(n) > 1e-6 ? norm(n) : norm(cross(u, [1, 0, 0]));
  return [add(add(a, mul(u, x)), mul(n, h)), add(a, mul(u, d2))];
}

/* ---------------------------------------------------------------- the solver */

const SPINE: readonly (readonly [string, number])[] = [["spine05", 0.12], ["spine04", 0.35], ["spine03", 0.62], ["spine02", 0.88], ["spine01", 1]];
const NECK: readonly (readonly [string, number])[] = [["neck01", 0.3], ["neck02", 0.55], ["neck03", 0.8], ["head", 1]];

/** A person's skeleton: `solve` gives every bone's turn and place for a pose. */
export class Rig {
  private readonly h: Readonly<Record<string, V3>>;
  private readonly rest: Record<Side, { hip: V3; knee: V3; ankle: V3; sh: V3; el: V3; wr: V3; f: V3; p: V3; thigh: M3; shin: M3; upper: M3; fore: M3; palm: M3 }>;
  readonly height: number;
  constructor(d: RigData) {
    this.h = d.head as unknown as Record<string, V3>;
    this.height = d.height;
    const one = (s: Side) => {
      const h = this.h;
      const r = { hip: h[`upperleg01.${s}`]!, knee: h[`lowerleg01.${s}`]!, ankle: h[`foot.${s}`]!, sh: h[`upperarm01.${s}`]!, el: h[`lowerarm01.${s}`]!, wr: h[`wrist.${s}`]!, f: d.hand[s]!.f as unknown as V3, p: d.hand[s]!.p as unknown as V3 };
      const u = sub(r.el, r.sh), w = sub(r.wr, r.el);
      return { ...r, thigh: tr(frame(sub(r.knee, r.hip), [1, 0, 0])), shin: tr(frame(sub(r.ankle, r.knee), [1, 0, 0])), upper: tr(frame(u, cross(u, [0, 0, 1]))), fore: tr(frame(w, cross(w, [0, 0, 1]))), palm: tr(frame(r.f, r.p)) };
    };
    this.rest = { L: one("L"), R: one("R") };
  }

  solve(P: Pose): { G: Record<string, M3>; pos: Record<string, V3> } {
    const { h, rest } = this;
    const RP = rigRot(P.hips), RC = rigRot(P.chest), RH = rigRot(P.head);
    const mid = mul(add(rest.L.hip, rest.R.hip), 0.5);
    const G: Record<string, M3> = { root: RP };
    const pos: Record<string, V3> = { root: add(P.pelvis, mv(RP, sub(h["root"]!, mid))) };
    const place = (n: string, p: string) => (pos[n] = add(pos[p]!, mv(G[p]!, sub(h[n]!, h[p]!))));
    let prev = "root";
    for (const [n, t] of SPINE) place(n, prev), (G[n] = slerp(RP, RC, t)), (prev = n);
    for (const [n, t] of NECK) place(n, prev), (G[n] = slerp(RC, RH, t)), (prev = n);
    for (const s of ["L", "R"] as const) {
      const r = rest[s];
      // The leg.
      const B = (n: string) => `${n}.${s}`;
      const hip = place(B("upperleg01"), "root");
      const pole = P[`knee${s}`] ?? ([0, 0, 1] as const);
      const [knee, foot] = twoBone(hip, P[`foot${s}`], len(sub(r.knee, r.hip)), len(sub(r.ankle, r.knee)), pole);
      const t = norm(sub(knee, hip)), sh = norm(sub(foot, knee));
      const hinge = cross(t, mul(pole, -1));
      const Rt = mm(frame(t, hinge), r.thigh);
      const Rs = mm(frame(sh, hinge), r.shin);
      const sw = mm(swing(mv(RP, sub(r.knee, r.hip)), sub(knee, hip)), RP);
      G[B("upperleg01")] = mm(twist(mm(Rt, tr(sw)), t, 0.45), sw);
      G[B("upperleg02")] = Rt;
      G[B("lowerleg01")] = Rs;
      const RF = rigRot(P[`footrot${s}`]);
      G[B("lowerleg02")] = mm(twist(mm(RF, tr(Rs)), sh, 0.4), Rs);
      place(B("upperleg02"), B("upperleg01"));
      place(B("lowerleg01"), B("upperleg02"));
      place(B("lowerleg02"), B("lowerleg01"));
      place(B("foot"), B("lowerleg02"));
      G[B("foot")] = RF;
      // The arm: the collar bone follows it a little.
      const cl = place(B("clavicle"), "spine01");
      const a1 = len(sub(r.el, r.sh)), a2 = len(sub(r.wr, r.el));
      const ep = P[`elbow${s}`] ?? ([0, 0, -1] as const);
      const hand = P[`hand${s}`];
      let Rc = RC;
      let want = I;
      const upper = sub(r.el, r.sh);
      for (let i = 0; i < 2; i++) {
        const shp = add(cl, mv(Rc, sub(r.sh, h[B("clavicle")]!)));
        const [e] = twoBone(shp, hand, a1, a2, ep);
        want = swing(mv(RC, upper), sub(e, shp));
        Rc = mm(slerp(I, want, 0.22), RC);
      }
      G[B("clavicle")] = Rc;
      place(B("shoulder01"), B("clavicle"));
      G[B("shoulder01")] = mm(slerp(I, want, 0.35), RC);
      const shp = place(B("upperarm01"), B("shoulder01"));
      const [el, hd] = twoBone(shp, hand, a1, a2, ep);
      const u = norm(sub(el, shp)), fo = norm(sub(hd, el));
      const hg = cross(u, mul(ep, -1));
      const Ru = mm(frame(u, hg), r.upper);
      const Rf = mm(frame(fo, hg), r.fore);
      const sa = mm(swing(mv(RC, upper), sub(el, shp)), RC);
      G[B("upperarm01")] = mm(twist(mm(Ru, tr(sa)), u, 0.4), sa);
      G[B("upperarm02")] = Ru;
      const pl = P[`palm${s}`];
      const Rh = pl ? mm(frame(pl[0], pl[1]), r.palm) : Rf;
      const tw = mm(Rh, tr(Rf));
      G[B("lowerarm01")] = mm(twist(tw, fo, 0.2), Rf);
      G[B("lowerarm02")] = mm(twist(tw, fo, 0.65), Rf);
      G[B("wrist")] = Rh;
      place(B("upperarm02"), B("upperarm01"));
      place(B("lowerarm01"), B("upperarm02"));
      place(B("lowerarm02"), B("lowerarm01"));
      place(B("wrist"), B("lowerarm02"));
    }
    return { G, pos };
  }

  /** The pose as the skeleton's bone matrices (rest space → the athlete's own frame). */
  apply(P: Pose, sk: Skeleton): ReturnType<Rig["solve"]> {
    const o = this.solve(P);
    RIG_BONES.forEach((n, i) => {
      const g = o.G[n]!;
      const t = sub(o.pos[n]!, mv(g, this.h[n]!));
      sk.bones[i]!.matrixWorld.set(g[0], g[1], g[2], t[0], g[3], g[4], g[5], t[1], g[6], g[7], g[8], t[2], 0, 0, 0, 1);
    });
    return o;
  }
}

/** A skeleton whose bones `Rig.apply` places by hand (they are never in the scene). */
export function rigSkeleton(): Skeleton {
  const bones = RIG_BONES.map(() => {
    const b = new Bone();
    b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false;
    return b;
  });
  return new Skeleton(bones, bones.map(() => new Matrix4()));
}

/** One of an athlete's parts on a shared skeleton, drawn in the athlete's own frame. */
export function rigMesh(g: BufferGeometry, m: Material, sk: Skeleton, shadows: boolean): SkinnedMesh {
  const x = new SkinnedMesh(g, m);
  x.bindMode = "detached";
  x.bind(sk, new Matrix4());
  x.frustumCulled = false;
  x.castShadow = x.receiveShadow = shadows;
  return x;
}

/** sRGB hex → linear 0…1. */
const linear = (hex: string): V3 =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }) as unknown as V3;

/**
 * The prop with its colours painted in: a rigged prop's COLOR_0 is the baked occlusion (r) and the part's index (g),
 * so `paint(index)` picks each part's colour, and textured parts pass none (white).
 */
export function rigPaint(g: BufferGeometry, paint: (part: number) => string | null): BufferGeometry {
  const out = g.clone();
  const c = g.getAttribute("color")!;
  const a = new Uint8Array(c.count * 3);
  const seen = new Map<number, V3>();
  for (let i = 0; i < c.count; i++) {
    const p = Math.round(c.getY(i) * 255);
    let k = seen.get(p);
    if (!k) seen.set(p, (k = linear(paint(p) ?? "#ffffff"))); // design-lint-ignore: 3D game art (untinted)
    const ao = c.getX(i);
    for (let j = 0; j < 3; j++) a[i * 3 + j] = Math.round(k[j]! * ao * 255);
  }
  out.setAttribute("color", new BufferAttribute(a, 3, true));
  return out;
}

/* ---------------------------------------------------------------- between poses */

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ZERO: V3 = [0, 0, 0];
const DEFAULTS: Readonly<Partial<Record<keyof Pose, V3>>> = { hips: ZERO, chest: ZERO, head: ZERO, footrotL: ZERO, footrotR: ZERO, kneeL: [0, 0, 1], kneeR: [0, 0, 1], elbowL: [0, 0, -1], elbowR: [0, 0, -1] };
const KEYS = ["pelvis", "hips", "chest", "head", "footL", "footR", "footrotL", "footrotR", "kneeL", "kneeR", "handL", "handR", "elbowL", "elbowR"] as const;

/** Between two poses (every target moves in a straight line). */
export function mixPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o: Record<string, unknown> = {};
  for (const k of KEYS) o[k] = lerp3((a[k] ?? DEFAULTS[k])!, (b[k] ?? DEFAULTS[k])!, t);
  for (const k of ["palmL", "palmR"] as const) {
    const p = a[k] ?? b[k], q = b[k] ?? a[k];
    if (p && q) o[k] = [lerp3(p[0], q[0], t), lerp3(p[1], q[1], t)];
  }
  return o as unknown as Pose;
}

/** The pose moved bodily (hips, hands and feet together). */
export function movePose(p: Pose, d: V3): Pose {
  return { ...p, pelvis: add(p.pelvis, d), footL: add(p.footL, d), footR: add(p.footR, d), handL: add(p.handL, d), handR: add(p.handR, d) };
}
