/**
 * The final Captain on skis and on the track bike (looks build, December 2026; display only, never read by a sim): the
 * signed mockups' own poses (docs/design/signed-dec-2026, their source scene's `soldier.py`), written as they were in metres,
 * x to his left, y up, z the way he faces, and handed to his skeleton (../captainPose.ts). Pure numbers, no three.js.
 */
import { mixPose, type CaptainCape, type CaptainHand, type CaptainPose, type P3 } from "../captainPose";
import { rigRot, type V3 } from "./athleteRig";

/** His units (2 tall) to metres: 1.84 m, a tall adult beside the other athletes. */
export const CAP_M = 0.92;
const SOLE = 0.108 * CAP_M;
const him = (v: V3): P3 => [v[2] / CAP_M, v[0] / CAP_M, v[1] / CAP_M];
const way = (v: V3): P3 => [v[2], v[0], v[1]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const spin = (r: V3, p: V3): V3 => {
  const m = rigRot(r);
  return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
};
/** Yaw to his left, pitch forward, roll to his right (degrees), as his skeleton takes them. */
const rot = ([y, p, r]: V3): P3 => [y, p, -r];

/** A fist closed round a bar at `at` running `along`, its knuckles towards `f`. */
function fist(at: V3, along: V3, f: V3, back: V3, pole: V3): CaptainHand {
  const d = norm(along), q = norm(sub(f, mul(d, dot(f, d))));
  let up = norm(cross(d, q));
  if (dot(up, back) < 0) up = mul(up, -1);
  return { at: him(sub(at, mul(sub(mul(q, 0.075), mul(up, 0.012)), 1.06 * CAP_M))), pole: way(pole), dir: way(q), up: way(up), shape: "fist" };
}
const foot = (at: V3, r: V3, knee: V3) => ({ at: him(at), pole: way(knee), dir: way(spin(r, [0, 0, 1])), up: way(spin(r, [0, 1, 0])) });
const cape = (pts: readonly V3[], phase: number, twist: number, across: V3, more: Partial<CaptainCape> = {}): CaptainCape => ({ pts: pts.map(him), phase, twist, across: way(across), ...more });

/** What a ski pose holds and stands on: each fist's place and its pole's tip, each ankle and how its boot is turned. */
export interface SkiPose {
  pose: CaptainPose;
  hand: readonly [V3, V3];
  tip: readonly [V3, V3];
  ankle: readonly [V3, V3];
  boot: readonly [V3, V3];
}
export interface SkiPlan {
  pelvis: V3;
  hips: V3;
  chest: V3;
  head: V3;
  /** Left, right: the ankle; how the boot is turned; fist, pole tip, knuckles; where the knee and elbow point. */
  ankle: readonly [V3, V3];
  boot: readonly [V3, V3];
  poles: readonly [readonly [V3, V3, V3], readonly [V3, V3, V3]];
  knee: readonly [V3, V3];
  elbow: readonly [V3, V3];
  cape: CaptainCape;
}
export function ski(p: SkiPlan): SkiPose {
  const hand = (k: 0 | 1): CaptainHand => fist(p.poles[k][0], sub(p.poles[k][1], p.poles[k][0]), p.poles[k][2], [k ? -1 : 1, 0.3, 0], p.elbow[k]);
  return {
    pose: { pelvis: [him(p.pelvis), rot(p.hips)], chest: rot(p.chest), head: rot(p.head), handL: hand(0), handR: hand(1), footL: foot(p.ankle[0], p.boot[0], p.knee[0]), footR: foot(p.ankle[1], p.boot[1], p.knee[1]), cape: p.cape },
    hand: [p.poles[0][0], p.poles[1][0]],
    tip: [p.poles[0][1], p.poles[1][1]],
    ankle: p.ankle,
    boot: p.boot,
  };
}
/** The same plan to the other side, so the bolt on his cape is never read backwards. */
export function mirror(p: SkiPlan): SkiPlan {
  const m = (v: V3): V3 => [-v[0], v[1], v[2]], r = (v: V3): V3 => [-v[0], v[1], -v[2]], two = (v: readonly [V3, V3]): [V3, V3] => [m(v[1]), m(v[0])], bar = (v: readonly [V3, V3, V3]): [V3, V3, V3] => [m(v[0]), m(v[1]), m(v[2])];
  const c = p.cape, y = (v: P3): P3 => [v[0], -v[1], v[2]], a = c.across ?? [0, 1, 0];
  return { pelvis: m(p.pelvis), hips: r(p.hips), chest: r(p.chest), head: r(p.head), ankle: two(p.ankle), boot: [r(p.boot[1]), r(p.boot[0])], poles: [bar(p.poles[1]), bar(p.poles[0])], knee: two(p.knee), elbow: two(p.elbow), cape: { ...c, pts: c.pts.map(y), across: [-a[0], a[1], -a[2]] } };
}
const FLAT: readonly [V3, V3] = [[0, 0, 0], [0, 0, 0]], KNEE: readonly [V3, V3] = [[0.1, 0, 1], [-0.1, 0, 1]];
const even = (p: { pelvis: V3; hips: number; chest: number; head: number; half: number; hand: V3; tip: V3; f: V3; elbow: V3; cape: CaptainCape }): SkiPlan => {
  const m = (v: V3): V3 => [-v[0], v[1], v[2]];
  return { pelvis: p.pelvis, hips: [0, p.hips, 0], chest: [0, p.chest, 0], head: [0, p.head, 0], ankle: [[p.half, SOLE, 0], [-p.half, SOLE, 0]], boot: FLAT, poles: [[p.hand, p.tip, p.f], [m(p.hand), m(p.tip), m(p.f)]], knee: KNEE, elbow: [p.elbow, m(p.elbow)], cape: p.cape };
};

/** `soldier.py`'s start, its hands brought in to the sim's disc (its elbows stay inside it), its cape lifted by the wind. */
const STAND = even({ pelvis: [0, 0.84, -0.16], hips: 30, chest: 44, head: 6, half: 0.14, hand: [0.27, 1.0, 0.36], tip: [0.33, 0.05, -0.5], f: [-0.3, 0, 1], elbow: [0.44, -0.2, -0.9], cape: cape([[0, 1.16, -0.42], [0.01, 1.12, -0.76], [0.02, 1.18, -1.1]], 0.4, 1.4, [1, 0, 0]) });
const TUCK = even({ pelvis: [0, 0.63, -0.2], hips: 46, chest: 70, head: 12, half: 0.16, hand: [0.12, 0.66, 0.66], tip: [0.36, 0.56, -0.74], f: [-0.5, 0.3, 0.8], elbow: [0.5, -0.8, -0.4], cape: cape([[0, 1, -0.3], [0.02, 0.98, -0.66], [0.03, 1.02, -1.06]], 0.6, 2, [1, 0, 0]) });
/** The pole push: planted ahead, then driven back past his hips. */
export const PLANT = even({ pelvis: [0, 0.88, -0.12], hips: 22, chest: 36, head: 4, half: 0.14, hand: [0.27, 1.22, 0.62], tip: [0.33, 0.02, 0.36], f: [-0.3, 0, 1], elbow: [0.5, -0.3, -0.7], cape: cape([[0, 1.14, -0.46], [0, 0.86, -0.74], [0.01, 0.62, -1.0]], 0.2, 0.8, [1, 0, 0]) });
const DRIVE = even({ pelvis: [0, 0.78, -0.24], hips: 38, chest: 60, head: 10, half: 0.14, hand: [0.28, 0.78, -0.42], tip: [0.34, 0.08, -1.2], f: [-0.2, -0.6, 0.4], elbow: [0.4, 0.5, -0.8], cape: cape([[0, 1.06, -0.4], [0, 0.94, -0.76], [0.01, 0.84, -1.12]], 0.9, 1.4, [1, 0, 0]) });
/** Stopped at the end: upright, his poles hanging at his sides. */
const REST = even({ pelvis: [0, 0.9, -0.04], hips: 8, chest: 10, head: 8, half: 0.14, hand: [0.3, 0.92, 0.2], tip: [0.34, 0.05, -0.6], f: [-0.2, -0.2, 1], elbow: [0.5, -0.2, -0.9], cape: cape([[0, 1.2, -0.4], [-0.03, 1.09, -0.66], [-0.08, 1.03, -0.9]], 0.4, 0.8, [1, 0, 0]) });
/** Leaned hard into a turn to his left, the outside leg long, the inside hand brushing the snow. */
export const LEFT: SkiPlan = (() => {
  const t = 38, up = spin([0, 0, t], [0, 1, 0]), sd = spin([0, 0, t], [1, 0, 0]);
  const ft = (k: number, z: number): V3 => add(add(mul(sd, k), mul(up, SOLE)), [0, 0, z]);
  return {
    pelvis: add(mul(up, 0.68), [0.05, 0, -0.1]), hips: [4, 22, t - 6], chest: [-10, 36, t - 20], head: [6, 12, 10],
    ankle: [add(ft(0.19, 0.1), [0.02, 0.12, 0]), ft(-0.19, -0.02)], boot: [[0, 0, t], [0, 0, t]],
    poles: [[[0.96, 0.5, 0.26], [1.4, 0.06, -0.46], [0.2, -0.4, 0.9]], [[-0.14, 1.22, 0.42], [-0.62, 0.62, -0.42], [0.2, 0, 1]]],
    knee: [[0.45, 0.1, 1], [0.35, 0, 1]], elbow: [[0.7, 0.2, -0.7], [-0.8, 0.4, -0.5]],
    cape: cape([[0.3, 1.2, -0.42], [-0.12, 1.15, -0.68], [-0.56, 1.16, -0.94]], 0.9, 2, [0.62, -0.6, -0.3]),
  };
})();
export const SKI_POSES = { stand: ski(STAND), tuck: ski(TUCK), plant: ski(PLANT), drive: ski(DRIVE), rest: ski(REST), left: ski(LEFT), right: ski(mirror(LEFT)) } as const;
export type SkiPoseName = keyof typeof SKI_POSES;
/** Part of the way from one ski pose to another, kit and all. */
export function mixSki(a: SkiPose, b: SkiPose, t: number): SkiPose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const v = (p: V3, q: V3): V3 => add(mul(p, 1 - t), mul(q, t)), two = (p: readonly [V3, V3], q: readonly [V3, V3]): [V3, V3] => [v(p[0], q[0]), v(p[1], q[1])];
  return { pose: mixPose(a.pose, b.pose, t), hand: two(a.hand, b.hand), tip: two(a.tip, b.tip), ankle: two(a.ankle, b.ankle), boot: two(a.boot, b.boot) };
}

/** The track bike's own places (the mockups' gear.py BIKE), metres. */
const BIKE = { bb: 0.285, crank: 0.165 } as const;
/**
 * On the drops with the crank at `a` radians, his cape low along his back; `up` 0…1 out of the saddle; `sit` 0…1 sat up at
 * the end with his hands on the tops; `wind` moves the cape.
 */
export function ridePoseCaptain(a: number, up = 0, sit = 0, wind = 0): CaptainPose {
  const L = (p: number, q: number, r: number) => p + (q - p) * up + (r - p) * sit;
  const side = (x: 1 | -1) => {
    const q = a + (x < 0 ? Math.PI : 0), toe = 14 + 10 * Math.sin(q), ankle = add([0.125 * x, BIKE.bb - Math.sin(q) * BIKE.crank, Math.cos(q) * BIKE.crank], spin([0, toe, 0], [0, SOLE + 0.012, -0.125]));
    const grip: V3 = [0.19 * x, L(0.725, 0.725, 0.84), L(0.645, 0.645, 0.52)];
    return { foot: foot(ankle, [0, toe, 0], [0.05 * x, 0.3, 1]), hand: fist(grip, [0, -0.93, -0.36], [-0.12 * x, -0.4, 1], [x, 0, 0], [0.55 * x, -0.1, -0.8]) };
  };
  const l = side(1), r = side(-1), sway = Math.sin(a) * (0.012 + 0.03 * up) * (1 - sit), y = L(1.075, 1.16, 1.075), z = L(-0.15, 0.06, -0.15), top = L(1.335, 1.4, 1.52);
  return {
    pelvis: [him([-sway, y, z]), [0, L(50, 46, 20), 0]], chest: [0, L(74, 64, 30), 0], head: [0, L(16, 10, 20), 0],
    handL: l.hand, handR: r.hand, footL: l.foot, footR: r.foot,
    cape: cape([[0, top, z + 0.01], [0.01, L(1.235, 1.3, 1.16) + 0.02 * Math.sin(wind), z - 0.25], [0.02, L(1.1, 1.18, 0.86) - 0.02 * Math.sin(wind + 1), L(-0.64, -0.46, -0.52)]], 1.9, 1.6, [1, 0, 0], { cup: 0, wrap: 0.1 }),
  };
}
