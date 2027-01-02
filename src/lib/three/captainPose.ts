/**
 * Captain Joulz's skeleton, in the signed master's own numbers (scripts/three-art/captain: hero.py `joints`, captain.py
 * `cape_mesh`): a pose names where his hips, chest, head, hands and feet are, two-bone reach finds the elbows and knees, and
 * the cape is one cloth of one size laid along the pose's line. x is forward, y his left, z up; he stands 2 tall. Pure
 * numbers, no three.js. Display only: nothing here is read by a sim.
 */
export type P3 = readonly [number, number, number];
type V = [number, number, number];
/** Three columns: x forward, y left, z up. */
export type Frame3 = readonly [V, V, V];

export type HandShape = "fist" | "open" | "flat" | "rest";
export interface CaptainHand {
  /** The wrist. */
  at: P3;
  /** Which way the elbow points. */
  pole: P3;
  /** Along the fingers, and the back of the hand. */
  dir: P3;
  up: P3;
  shape: HandShape;
}
export interface CaptainFoot {
  /** The ankle. */
  at: P3;
  /** Which way the knee points. */
  pole: P3;
  /** Along the toes, and up out of the boot. */
  dir: P3;
  up: P3;
}
export interface CaptainCape {
  /** The line it hangs or flies along, after the shoulders. Only its direction counts: the cloth keeps its own length. */
  pts: readonly P3[];
  phase: number;
  twist: number;
  /** The way across at the hem. */
  across?: P3;
  cup?: number;
  wrap?: number;
  /** Seen from behind (Roofbound): lower folds and a drawn-out bolt. */
  behind?: boolean;
}
export interface CaptainPose {
  /** The hips' place, then yaw, pitch (forward) and roll (to his right), degrees. */
  pelvis: readonly [P3, P3];
  chest: P3;
  head: P3;
  handL: CaptainHand;
  handR: CaptainHand;
  footL: CaptainFoot;
  footR: CaptainFoot;
  shrugL?: readonly [number, number];
  shrugR?: readonly [number, number];
  cape: CaptainCape;
}

export const THIGH = 0.462;
export const SHIN = 0.446;
export const UPPER = 0.325;
export const FORE = 0.3;

const add = (a: P3, b: P3): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: P3, b: P3): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: P3, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: P3, b: P3): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: P3): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: P3): V => mul(a, 1 / (len(a) + 1e-12));
/** A point in a frame's own axes, out in the world's. */
const out = (f: Frame3, v: P3): V => add(add(mul(f[0], v[0]), mul(f[1], v[1])), mul(f[2], v[2]));

/** Yaw about z, then forward lean, then lean to his right (degrees). */
function turn([yaw, pitch, roll]: P3): Frame3 {
  const r = Math.PI / 180;
  const [a, b, c] = [yaw * r, pitch * r, roll * r];
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return [
    [ca * cb, sa * cb, -sb],
    [ca * sb * sc - sa * cc, sa * sb * sc + ca * cc, cb * sc],
    [ca * sb * cc + sa * sc, sa * sb * cc - ca * sc, cb * cc],
  ];
}

/** x kept, z as near `up` as it can be. */
export function frameOf(x: P3, up: P3): Frame3 {
  const f = norm(x);
  let y = cross(up, f);
  if (len(y) < 1e-6) y = cross([0, 1, 0], f);
  y = norm(y);
  return [f, y, cross(f, y)];
}

/** Two bones from `a` toward a target: the middle joint and the end. */
function reach(a: P3, target: P3, l1: number, l2: number, pole: P3): [V, V] {
  const d = sub(target, a);
  const L = Math.min(len(d), (l1 + l2) * 0.998);
  const u = norm(d);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = norm(sub(pole, mul(u, dot(pole, u))));
  return [add(add(a, mul(u, x)), mul(p, h)), add(a, mul(u, L))];
}

export interface CaptainJoints {
  pelvis: V;
  waist: V;
  chest: V;
  neck: V;
  head: V;
  Rp: Frame3;
  Rc: Frame3;
  Rh: Frame3;
  L: Side;
  R: Side;
}
interface Side {
  shoulder: V;
  elbow: V;
  wrist: V;
  hip: V;
  knee: V;
  ankle: V;
  hand: Frame3;
  foot: Frame3;
}

/** Every joint of a pose. */
export function captainJoints(p: CaptainPose): CaptainJoints {
  const [Rp, Rc, Rh] = [turn(p.pelvis[1]), turn(p.chest), turn(p.head)];
  const pelvis: V = [...p.pelvis[0]];
  const mid = norm(add(Rp[2], Rc[2]));
  const waist = add(pelvis, mul(Rp[2], 0.155));
  const chest = add(waist, add(mul(mid, 0.105), mul(Rc[2], 0.125)));
  const neck = add(chest, out(Rc, [0, 0, 0.225]));
  const head = add(add(neck, mul(norm(add(Rc[2], Rh[2])), 0.038)), out(Rh, [0.03, 0, 0.128]));
  const side = (s: "L" | "R"): Side => {
    const sy = s === "L" ? 1 : -1;
    const shrug = (s === "L" ? p.shrugL : p.shrugR) ?? [0, 0];
    const h = s === "L" ? p.handL : p.handR;
    const f = s === "L" ? p.footL : p.footR;
    const shoulder = add(chest, out(Rc, [-0.012 + shrug[0], sy * 0.238, 0.135 + shrug[1]]));
    const hip = add(pelvis, out(Rp, [0, sy * 0.098, -0.04]));
    const [elbow, wrist] = reach(shoulder, h.at, UPPER, FORE, h.pole);
    const [knee, ankle] = reach(hip, f.at, THIGH, SHIN, f.pole);
    return { shoulder, elbow, wrist, hip, knee, ankle, hand: frameOf(h.dir, h.up), foot: frameOf(f.dir, f.up) };
  };
  return { pelvis, waist, chest, neck, head, Rp, Rc, Rh, L: side("L"), R: side("R") };
}

/** Each joint of the model's skeleton (captain3d.data.ts CAPTAIN_BONES order): where it is and how it is turned. */
export function captainBones(j: CaptainJoints): { at: V; frame: Frame3 }[] {
  const mid = frameOf(norm(add(j.Rp[0], j.Rc[0])), add(j.Rp[2], j.Rc[2]));
  /** A limb turns with its own hinge: its line and the plane its two bones bend in. */
  const limb = (a: P3, m: P3, b: P3, straight: P3): [Frame3, Frame3] => {
    const [u, w] = [norm(sub(m, a)), norm(sub(b, m))];
    // The way the joint points; a straight limb has none, so it borrows its body's front, eased in so nothing snaps.
    const bend = sub(u, w);
    const k = Math.min(1, len(bend) / 0.25);
    const face = add(mul(bend, k / (len(bend) + 1e-9)), mul(straight, 1 - k));
    return [frameOf(u, face), frameOf(w, face)];
  };
  const side = (s: Side, sy: number) => {
    const [upper, fore] = limb(s.shoulder, s.elbow, s.wrist, mul(j.Rc[0], -1));
    const [thigh, shin] = limb(s.hip, s.knee, s.ankle, j.Rp[0]);
    // The shoulder plate looks out and up, and an arm raised overhead takes it round; the bracer turns half as far as the hand.
    const [arm, away, rise] = [upper[0], mul(j.Rc[1], sy), j.Rc[2]];
    const r = Math.max(0, Math.min(1, dot(arm, rise) + 0.15));
    const face = norm(sub(add(mul(away, 0.98), mul(sub(mul(rise, 0.55), mul(arm, 0.3)), 1 - r)), mul(arm, dot(away, arm) * r)));
    const plate = frameOf(norm(sub(arm, mul(face, dot(arm, face)))), face);
    const bracer = frameOf(fore[0], add(fore[2], s.hand[2]));
    return [
      { at: s.shoulder, frame: plate },
      { at: s.shoulder, frame: upper },
      { at: s.elbow, frame: fore },
      { at: s.elbow, frame: bracer },
      { at: s.wrist, frame: s.hand },
      { at: s.hip, frame: thigh },
      { at: s.knee, frame: shin },
      { at: s.ankle, frame: s.foot },
    ];
  };
  return [{ at: j.pelvis, frame: j.Rp }, { at: j.waist, frame: mid }, { at: j.chest, frame: j.Rc }, { at: j.neck, frame: j.Rh }, ...side(j.L, 1), ...side(j.R, -1)];
}

// ------------------------------------------------------------------------------------------------ the cape

/** The one cape: its size, folds and points are the cloth's own. */
const CAPE = { top: [-0.166, 0, 0.14] as V, tuck: [0.06, 0, 0.042] as V, shoulder: 0.196, length: 1.22, width: 0.43, folds: 5, amp: 0.055, hem: 0.055, points: 3, calm: 0.8, rise: 0.02, boltz: 1, boltup: 0 };
/** Seen from behind and above: the folds start lower and the bolt is drawn out along the cloth. */
const BEHIND = { ...CAPE, folds: 4, calm: 2.4, boltz: 1.45, boltup: -0.05, rise: 0 };
/** The bolt printed on his back: its outline, in the cape's own measure (`capeSheet`'s `print`). */
export const CAPE_BOLT = ([[0.036, 0.15], [-0.084, -0.018], [-0.016, -0.018], [-0.052, -0.158], [0.086, 0.036], [0.018, 0.036], [0.082, 0.15]] as const).map(([x, y]) => [x * 1.75, y * 1.75] as const);

const spline = (a: P3, b: P3, c: P3, d: P3, f: number): V => {
  const g = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
  return [g(0), g(1), g(2)];
};

/**
 * The cape's sheet for a pose, `nu` across and `nv` down, row by row: places (`at`, three a corner), and where each corner
 * lies on the bolt's print (`print`, two a corner). `sway` moves its folds on: a game adds its own time to it.
 */
export function capeSheet(j: CaptainJoints, cape: CaptainCape, nu: number, nv: number, at: Float32Array, print: Float32Array, sway = 0): void {
  const c = cape.behind ? BEHIND : CAPE;
  drape(c.length, j, cape, nu, nv, at, print, sway);
  // Where the cape curls hard (the brace out of a skid) its middle takes the inside of the bend and comes out short: let out.
  const down = middleRun(nu, nv, at);
  const least = c.length * CAPE_LEAST;
  if (down < least) drape((c.length * least) / down, j, cape, nu, nv, at, print, sway);
}

/** The least of the cloth's length a pose may show down its middle, folds and all. */
const CAPE_LEAST = 0.92;

/** How long the sheet is down its middle column. */
function middleRun(nu: number, nv: number, at: Float32Array): number {
  let run = 0;
  for (let i = 1; i < nv; i++) {
    const [a, b] = [((i - 1) * nu + (nu >> 1)) * 3, (i * nu + (nu >> 1)) * 3];
    run += Math.hypot(at[b]! - at[a]!, at[b + 1]! - at[a + 1]!, at[b + 2]! - at[a + 2]!);
  }
  return run;
}

function drape(length: number, j: CaptainJoints, cape: CaptainCape, nu: number, nv: number, at: Float32Array, print: Float32Array, sway: number): void {
  const c = cape.behind ? BEHIND : CAPE;
  const top = add(j.chest, out(j.Rc, c.top));
  const tuck = add(top, out(j.Rc, c.tuck));
  const along = (k: number): V[] => {
    const p = [tuck, top, ...cape.pts.map((q) => add(top, mul(sub(q, top), k)))];
    return [sub(mul(p[0]!, 2), p[1]!), ...p, sub(mul(p.at(-1)!, 2), p.at(-2)!)];
  };
  const long = (k: number): number => {
    const q = along(k);
    let sum = 0;
    let was: V | null = null;
    for (let i = 1; i < q.length - 2; i++)
      for (let s = 0; s <= 12; s++) {
        const now = spline(q[i - 1]!, q[i]!, q[i + 1]!, q[i + 2]!, s / 12);
        if (was) sum += len(sub(now, was));
        was = now;
      }
    return sum;
  };
  let [lo, hi] = [0.3, 4];
  for (let i = 0; i < 14; i++) {
    const k = (lo + hi) / 2;
    if (long(k) < length) lo = k;
    else hi = k;
  }
  const pts = along((lo + hi) / 2);
  const seg = pts.length - 3;
  const centre = (t: number): V => {
    const x = Math.min(t * seg, seg - 1e-6);
    const i = Math.floor(x);
    const f = x - i;
    const [a, b, d, e] = [pts[i]!, pts[i + 1]!, pts[i + 2]!, pts[i + 3]!];
    if (i > 0) return spline(a, b, d, e, f);
    // The short tuck under the collar: no overshoot into the long first fall.
    const m0 = mul(sub(d, a), 0.5);
    const m1 = mul(sub(e, b), 0.5 * Math.min(1, len(sub(d, b)) / (len(sub(e, d)) || 1)));
    const [f2, f3] = [f * f, f * f * f];
    return add(add(mul(b, 2 * f3 - 3 * f2 + 1), mul(m0, f3 - 2 * f2 + f)), add(mul(d, 3 * f2 - 2 * f3), mul(m1, f3 - f2)));
  };
  const C = Array.from({ length: nv }, (_, i) => centre(i / (nv - 1)));
  const T = C.map((_, i) => norm(sub(C[Math.min(nv - 1, i + 1)]!, C[Math.max(0, i - 1)]!)));
  let run = 0;
  for (let i = 1; i < nv; i++) run += len(sub(C[i]!, C[i - 1]!));
  const w0 = j.Rc[1];
  const w1 = norm(cape.across ?? w0);
  const row = (i: number) => {
    const v = i / (nv - 1);
    const e = Math.min(1, v * 1.6);
    let W = norm(add(mul(w0, 1 - e), mul(w1, e)));
    W = norm(sub(W, mul(T[i]!, dot(W, T[i]!))));
    return { v, W, n: cross(W, T[i]!), w: c.shoulder + (c.width - c.shoulder) * v ** 0.85 };
  };
  const rows = C.map((_, i) => row(i));
  const point = (i: number, u: number): V => {
    const { v, W, n, w } = rows[i]!;
    const lift = c.amp * v ** c.calm * Math.cos(Math.PI * c.folds * u + cape.phase + sway + v * cape.twist) - ((cape.wrap ?? 0.05) * u * u * (1 - v) ** 2 * 1.2 + (cape.cup ?? 0.03) * u * u * v);
    return add(add(add(C[i]!, mul(W, u * w)), mul(n, lift)), mul(T[i]!, -c.rise * (1 - u * u) * (1 - v) ** 3));
  };
  for (let k = 0; k < nu; k++) {
    const u = (k / (nu - 1)) * 2 - 1;
    // A pointed hem: each column ends a little higher between the points.
    const tri = Math.abs(((((u + 1) / 2) * c.points) % 1) - 0.5) * 2;
    const end = 1 - c.hem * (1 - tri ** 1.3);
    for (let i = 0; i < nv; i++) {
      const t = i * end;
      const i0 = Math.min(Math.floor(t), nv - 2);
      const f = t - i0;
      const [p, q] = [point(i0, u), point(i0 + 1, u)];
      const o = i * nu + k;
      for (let a = 0; a < 3; a++) at[o * 3 + a] = p[a as 0] * (1 - f) + q[a as 0] * f;
      const v = (i / (nv - 1)) * end;
      print[o * 2] = u * (c.shoulder + (c.width - c.shoulder) * v ** 0.85);
      print[o * 2 + 1] = ((0.46 - v) * run + c.boltup) / c.boltz;
    }
  }
}

// ------------------------------------------------------------------------------------------------ between poses

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: P3, b: P3, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Part of the way from one pose to another (0 to 1). The cape's folds take the short way round. */
export function mixPose(a: CaptainPose, b: CaptainPose, t: number): CaptainPose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const hand = (p: CaptainHand, q: CaptainHand): CaptainHand => ({ at: mix3(p.at, q.at, t), pole: mix3(p.pole, q.pole, t), dir: mix3(p.dir, q.dir, t), up: mix3(p.up, q.up, t), shape: t < 0.5 ? p.shape : q.shape });
  const foot = (p: CaptainFoot, q: CaptainFoot): CaptainFoot => ({ at: mix3(p.at, q.at, t), pole: mix3(p.pole, q.pole, t), dir: mix3(p.dir, q.dir, t), up: mix3(p.up, q.up, t) });
  const [ca, cb] = [a.cape, b.cape];
  const n = Math.max(ca.pts.length, cb.pts.length);
  const pt = (c: CaptainCape, i: number): P3 => {
    if (c.pts.length === n) return c.pts[i]!;
    const x = (i / (n - 1)) * (c.pts.length - 1);
    const k = Math.min(Math.floor(x), c.pts.length - 2);
    return k < 0 ? c.pts[0]! : mix3(c.pts[k]!, c.pts[k + 1]!, x - k);
  };
  const turnBy = ((((cb.phase - ca.phase) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const left = turn(a.chest)[1];
  return {
    pelvis: [mix3(a.pelvis[0], b.pelvis[0], t), mix3(a.pelvis[1], b.pelvis[1], t)],
    chest: mix3(a.chest, b.chest, t),
    head: mix3(a.head, b.head, t),
    handL: hand(a.handL, b.handL),
    handR: hand(a.handR, b.handR),
    footL: foot(a.footL, b.footL),
    footR: foot(a.footR, b.footR),
    shrugL: [mix(a.shrugL?.[0] ?? 0, b.shrugL?.[0] ?? 0, t), mix(a.shrugL?.[1] ?? 0, b.shrugL?.[1] ?? 0, t)],
    shrugR: [mix(a.shrugR?.[0] ?? 0, b.shrugR?.[0] ?? 0, t), mix(a.shrugR?.[1] ?? 0, b.shrugR?.[1] ?? 0, t)],
    cape: {
      pts: Array.from({ length: n }, (_, i) => mix3(pt(ca, i), pt(cb, i), t)),
      phase: ca.phase + turnBy * t,
      twist: mix(ca.twist, cb.twist, t),
      across: mix3(ca.across ?? left, cb.across ?? turn(b.chest)[1], t),
      cup: mix(ca.cup ?? 0.03, cb.cup ?? 0.03, t),
      wrap: mix(ca.wrap ?? 0.05, cb.wrap ?? 0.05, t),
      ...((t < 0.5 ? ca : cb).behind ? { behind: true } : {}),
    },
  };
}
