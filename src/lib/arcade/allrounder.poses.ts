/**
 * The Captain in All-Rounder (docs/arcade-standard/allrounder.md): the signed December drawings' own poses, put onto the one
 * Captain's skeleton (../three/captainPose.ts). Pure numbers; display only.
 */
import { CAPTAIN_POSES } from "@/lib/three/captain3d.data";
import { captainJoints, mixPose, type CaptainFoot, type CaptainHand, type CaptainPose, type HandShape, type P3 } from "@/lib/three/captainPose";

type V = [number, number, number];
const unit = (a: readonly number[]): V => {
  const l = Math.hypot(a[0]!, a[1]!, a[2]!) || 1;
  return [a[0]! / l, a[1]! / l, a[2]! / l];
};
/** A hand, from its own shoulder: x ahead, y out to its side, z up; the drawings' body is a little longer in the arm. */
interface H {
  at: P3;
  pole: P3;
  dir?: P3;
  up?: P3;
  shape: HandShape;
}
interface F {
  at: P3;
  dir: P3;
  pole?: P3;
  up?: P3;
}
const fist = (x: number, y: number, z: number, pole: P3 = [-0.4, 0.8, -0.4], dir?: P3, up?: P3): H => ({ at: [x, y, z], pole, shape: "fist", ...(dir ? { dir } : {}), ...(up ? { up } : {}) });
const open = (x: number, y: number, z: number, pole: P3, dir: P3, up?: P3, shape: HandShape = "open"): H => ({ at: [x, y, z], pole, dir, shape, ...(up ? { up } : {}) });
const foot = (x: number, y: number, z: number, dir: P3, pole?: P3, up?: P3): F => ({ at: [x, y, z], dir, ...(pole ? { pole } : {}), ...(up ? { up } : {}) });

/** One of the drawings' poses on the one skeleton. `flow`: which way the cape streams, off the shoulders and at the hem. */
function pose(hips: P3, hip: P3, chest: P3, head: P3, hl: H, hr: H, fl: F, fr: F, flow: readonly [P3, P3]): CaptainPose {
  const pelvis: readonly [P3, P3] = [[hips[0] * 0.908, hips[1] * 0.908, hips[2] * 1.0424], hip];
  const side = (p: P3, s: number): V => [p[0], p[1] * s, p[2]];
  const ankle = (f: F, s: number): CaptainFoot => ({
    at: [f.at[0] * 0.908, s * (f.at[1] * 0.908 + 0.0588), 0.108 + f.at[2] * 0.908],
    pole: side(f.pole ?? [1, 0.12, 0.1], s),
    dir: side(f.dir, s),
    up: side(f.up ?? [0, 0, 1], s),
  });
  const still: CaptainHand = { at: [0, 0, 0], pole: [0, 1, 0], dir: [1, 0, 0], up: [0, 0, 1], shape: "fist" };
  const base: CaptainPose = { pelvis, chest, head, handL: still, handR: still, footL: ankle(fl, 1), footR: ankle(fr, -1), cape: { pts: [[-1, 0, 0]], phase: 0.6, twist: 1.4 } };
  const j = captainJoints(base);
  const hand = (h: H, s: number, shoulder: P3): CaptainHand => {
    const at: V = [shoulder[0] + h.at[0] * 0.625, shoulder[1] + s * h.at[1] * 0.625, shoulder[2] + h.at[2] * 0.625];
    return { at, pole: side(h.pole, s), dir: h.dir ? side(h.dir, s) : [0, 0, 0], up: side(h.up ?? [0, 1, 0.2], s), shape: h.shape };
  };
  const L = hand(hl, 1, j.L.shoulder);
  const R = hand(hr, -1, j.R.shoulder);
  // A hand with no way of its own goes on along the forearm.
  const k = captainJoints({ ...base, handL: L, handR: R });
  const along = (h: CaptainHand, s: { wrist: P3; elbow: P3 }): CaptainHand => (h.dir[0] || h.dir[1] || h.dir[2] ? h : { ...h, dir: unit([s.wrist[0] - s.elbow[0], s.wrist[1] - s.elbow[1], s.wrist[2] - s.elbow[2]]) });
  const c = j.Rc;
  const at: V = [j.chest[0] - 0.166 * c[0][0] + 0.14 * c[2][0], j.chest[1] - 0.166 * c[0][1] + 0.14 * c[2][1], j.chest[2] - 0.166 * c[0][2] + 0.14 * c[2][2]];
  const pts: V[] = [];
  for (let i = 0; i < 3; i++) {
    const t = (i + 0.5) / 3;
    const d = unit([0, 1, 2].map((n) => flow[0][n]! * (1 - t) + flow[1][n]! * t));
    for (let n = 0; n < 3; n++) at[n]! += d[n]! * 0.4;
    pts.push([...at]);
  }
  return { ...base, handL: along(L, k.L), handR: along(R, k.R), cape: { pts, phase: 0.6, twist: 1.4, across: [c[1][0], c[1][1], c[1][2]] } };
}

const BACK: P3 = [0.45, 0, -0.89];
export const AR_POSES = {
  /** Flat out: front knee high, back leg long, elbows square. */
  sprint: pose([0.04, 0, 0.965], [9, 16, 0], [-22, 22, 0], [4, 0, 0], fist(0.52, -0.1, 0.02, [-0.1, 0.5, -0.9]), fist(-0.5, 0.22, -0.34, [-0.8, 0.3, 0.7], [0.45, 0, -0.9]), foot(-0.8, 0.02, 0.3, BACK, [1, 0, -0.1]), foot(0.46, 0.02, 0.4, [0.95, 0, -0.1], [1, 0.1, 0.7]), [[-1, 0.04, -0.42], [-1, 0, -0.02]]),
  dip: pose([0, 0, 0.94], [8, 34, 0], [-10, 54, 0], [2, 8, 0], fist(-0.42, 0.3, -0.16, [-0.6, 0.6, 0.5], [-0.9, 0.2, -0.2]), fist(-0.52, 0.3, 0.06, [-0.6, 0.6, 0.5], [-0.9, 0.2, 0.2]), foot(-0.86, 0.02, 0.26, [0.5, 0, -0.87], [1, 0, -0.1]), foot(0.4, 0.02, 0.16, [0.97, 0, 0.12], [1, 0.1, 0.6]), [[-1, 0.04, -0.1], [-1, 0, 0.02]]),
  takeoff: pose([0.02, 0, 1.1], [6, 2, 0], [-16, -4, 0], [6, -14, 0], fist(0.34, 0.02, 0.46, [-0.3, 0.9, -0.2], [0.3, 0, 0.95]), fist(-0.4, 0.34, -0.24, [-0.7, 0.5, 0.3], [-0.4, 0.2, -0.9]), foot(-0.52, 0.03, 0.13, [0.42, 0, -0.9], [1, 0, 0.1]), foot(0.4, 0.02, 0.66, [0.72, 0, -0.69], [1, 0.1, 0.8]), [[-1, 0.05, -0.6], [-1, 0, -0.2]]),
  hang: pose([0, 0, 1.2], [0, -8, 0], [0, -20, 0], [0, -10, 0], open(-0.08, 0.16, 0.72, [-0.6, 0.8, 0], [-0.2, 0.1, 1], [-1, 0, 0]), open(0.14, 0.2, 0.71, [-0.6, 0.8, 0], [0.1, 0.2, 1], [-1, 0, 0]), foot(-0.46, 0.08, 0.5, [0.1, 0, -1], [1, 0.1, -0.3]), foot(-0.2, 0.06, 0.34, [0.5, 0, -0.86], [1, 0.1, 0.1]), [[-1, 0.05, 0.05], [-1, 0, 0.3]]),
  land: pose([0, 0, 0.74], [0, 14, 0], [0, 36, 0], [0, -6, 0], open(0.55, 0.1, -0.1, [-0.2, 0.9, -0.3], [1, 0, -0.1]), open(0.55, 0.14, -0.06, [-0.2, 0.9, -0.3], [1, 0, -0.1]), foot(0.74, 0.12, 0.42, [0.55, 0, 0.83], [0.4, 0.2, 1]), foot(0.7, 0.12, 0.36, [0.55, 0, 0.83], [0.4, 0.2, 1]), [[-0.9, 0.05, 0.5], [-0.7, 0, 0.8]]),
  arch: pose([0, 0, 1], [0, -84, 0], [0, -124, 0], [0, -140, 0], open(0.44, 0.2, -0.06, [0.1, 1, -0.4], [1, 0.2, -0.1]), open(0.46, 0.16, -0.02, [0.1, 1, -0.4], [1, 0.2, -0.1]), foot(0.62, 0.16, 0.6, [0.62, 0.1, -0.78], [0.3, 0.3, 1]), foot(0.6, 0.1, 0.54, [0.62, 0.1, -0.78], [0.3, 0.3, 1]), [[-0.35, 0.4, -0.85], [-0.05, 0.45, -0.9]]),
  curve: pose([0.04, 0, 0.955], [6, 8, 0], [-16, 8, 0], [10, -4, 0], fist(0.44, -0.04, 0.1, [-0.1, 0.6, -0.9]), fist(-0.44, 0.26, -0.36, [-0.8, 0.3, 0.6], [0.4, 0, -0.9]), foot(-0.7, 0.02, 0.24, BACK, [1, 0, -0.1]), foot(0.44, 0.02, 0.46, [0.95, 0, -0.15], [1, 0.1, 0.8]), [[-1, 0.1, -0.5], [-1, 0.1, -0.08]]),
  spin: pose([-0.1, 0, 0.84], [0, -10, 0], [0, -8, 0], [0, 0, 0], fist(0.7, -0.215, -0.08, [-0.1, 0.8, -0.6], [1, 0, 0.1], [0, 0, 1]), fist(0.7, -0.215, -0.04, [-0.1, 0.8, -0.6], [1, 0, 0.1], [0, 0, 1]), foot(0.2, 0.24, 0, [0.95, 0.3, 0], [1, 0.3, 0.3]), foot(-0.02, 0.28, 0.02, [0.9, 0.42, 0], [1, 0.4, 0.3]), [[-0.75, 0.25, -0.75], [-0.8, 0.8, -0.2]]),
  release: pose([0, 0, 1.03], [0, -10, 0], [8, -20, 0], [0, -22, 0], open(0.28, 0.04, 0.68, [-0.4, 0.9, 0], [0.4, 0, 0.95], [-1, 0, 0.3]), open(0.32, 0.08, 0.66, [-0.4, 0.9, 0], [0.4, 0, 0.95], [-1, 0, 0.3]), foot(0.16, 0.16, 0.05, [0.93, 0.2, -0.3]), foot(-0.12, 0.2, 0.08, [0.85, 0.3, -0.42]), [[-0.5, 0.1, -1], [-0.6, 0.3, -0.8]]),
  rock: pose([0, 0, 1], [0, -98, 0], [0, -78, 0], [0, -52, 0], fist(0.62, -0.17, 0.26, [-0.4, 0.9, 0], [0.8, 0, 0.6], [0, 0, 1]), fist(0.42, -0.17, 0.54, [-0.4, 0.9, 0], [0.5, 0, 0.85], [-1, 0, 0.4]), foot(0.3, 0.09, 1.62, [0.2, 0, 0.98], [1, 0.1, 0.3], [-1, 0, 0]), foot(0.42, 0.09, 1.44, [0.2, 0, 0.98], [1, 0.1, 0.2], [-1, 0, 0]), [[-0.75, 0.05, -0.85], [-0.7, 0.1, -0.8]]),
  fling: pose([0, 0, 1], [0, 150, 0], [0, 138, 0], [0, 110, 0], open(-0.1, 0.2, -0.6, [-0.4, 0.8, 0], [0, 0.1, -1], [1, 0, 0]), fist(0.3, 0.1, -0.5, [-0.4, 0.8, 0], [0.4, 0, -0.9], [1, 0, 0]), foot(0.6, 0.08, 1.52, [0.62, 0, 0.78], [-0.4, 0.1, 0.8]), foot(0.44, 0.1, 1.6, [0.62, 0, 0.78], [-0.4, 0.1, 0.8]), [[-0.6, 0.1, -0.5], [-1, 0.1, -0.2]]),
  sat: pose([0, 0, 0.17], [0, -14, 0], [0, 26, 0], [0, 42, 0], open(0.4, 0.02, -0.16, [-0.1, 1, -0.2], [0.8, -0.2, -0.5], undefined, "rest"), open(0.4, 0.02, -0.16, [-0.1, 1, -0.2], [0.8, -0.2, -0.5], undefined, "rest"), foot(0.58, 0.2, 0, [0.95, 0.3, 0], [0.3, 0.3, 1]), foot(0.5, 0.22, 0, [0.95, 0.3, 0], [0.3, 0.3, 1]), [[-0.9, 0.05, -0.45], [-1, 0.1, -0.03]]),
  /** On his marks, and set. */
  blocks: pose([-0.1, 0, 0.86], [0, 62, 0], [0, 78, 0], [0, 40, 0], fist(0.12, 0.04, -0.94, [-0.2, 0.9, 0.3], [0.2, 0, -1]), fist(0.12, 0.04, -0.94, [-0.2, 0.9, 0.3], [0.2, 0, -1]), foot(-0.42, 0.02, 0.1, [0.5, 0, -0.87], [1, 0, 0]), foot(-0.78, 0.02, 0.14, [0.5, 0, -0.87], [1, 0, 0]), [[-1, 0.04, -0.5], [-0.5, 0, -0.9]]),
  /** Stood at the top of the run-up, one foot back. */
  ready: pose([0, 0, 0.97], [4, 6, 0], [-4, 10, 0], [0, 0, 0], fist(0.18, 0.12, -0.66, [-0.6, 0.6, 0]), fist(0.1, 0.16, -0.7, [-0.6, 0.6, 0]), foot(0.22, 0.04, 0, [1, 0.1, 0]), foot(-0.3, 0.06, 0.06, [0.9, 0.2, -0.35]), [[-0.5, 0.05, -0.9], [-0.4, 0.05, -1]]),
  /** The pole carried at his hip on the run, and hung from as it takes his weight. */
  carry: pose([0.04, 0, 0.965], [6, 8, 0], [-18, 8, 0], [10, 0, 0], fist(0.46, -0.1, -0.2, [-0.2, 0.9, -0.5], [0.9, -0.3, 0.3]), fist(-0.3, 0.16, -0.42, [-0.9, 0.5, 0.2], [0.7, 0, -0.5]), foot(-0.8, 0.02, 0.3, BACK, [1, 0, -0.1]), foot(0.46, 0.02, 0.4, [0.95, 0, -0.1], [1, 0.1, 0.7]), [[-1, 0.04, -0.42], [-1, 0, -0.02]]),
  swing: pose([-0.1, 0, 1.05], [0, -30, 0], [0, -14, 0], [0, -10, 0], fist(0.42, -0.16, 0.62, [-0.3, 0.9, 0], [0.5, 0, 0.85], [-1, 0, 0.4]), fist(0.24, -0.16, 0.8, [-0.3, 0.9, 0], [0.3, 0, 0.95], [-1, 0, 0.4]), foot(0.34, 0.06, 0.5, [0.7, 0, -0.7], [1, 0.1, 0.7]), foot(-0.3, 0.06, 0.14, [0.5, 0, -0.87], [1, 0.1, 0.1]), [[-0.9, 0.05, -0.55], [-0.9, 0.1, -0.35]]),
  cheer: pose([0, 0, 0.985], [0, -4, 0], [0, -10, 0], [0, -16, 0], fist(0.02, 0.44, 0.74, [-0.5, 0.8, -0.2], [0, 0.25, 1], [-1, 0, 0]), fist(0.02, 0.44, 0.74, [-0.5, 0.8, -0.2], [0, 0.25, 1], [-1, 0, 0]), foot(0.02, 0.24, 0, [1, 0.35, 0]), foot(0.02, 0.24, 0, [1, 0.35, 0]), [[-0.35, 0, -1], [-0.3, 0.1, -1]]),
} satisfies Record<string, CaptainPose>;
export type ArPoseName = keyof typeof AR_POSES;

const flip = (p: P3): V => [p[0], -p[1], p[2]];
const spun = (p: P3): V => [-p[0], p[1], -p[2]];
/** The same pose the other way round. */
export function mirrorPose(p: CaptainPose): CaptainPose {
  const hand = (h: CaptainHand): CaptainHand => ({ ...h, at: flip(h.at), pole: flip(h.pole), dir: flip(h.dir), up: flip(h.up) });
  const step = (f: CaptainFoot): CaptainFoot => ({ at: flip(f.at), pole: flip(f.pole), dir: flip(f.dir), up: flip(f.up) });
  const across = p.cape.across ?? [0, 1, 0];
  return {
    pelvis: [flip(p.pelvis[0]), spun(p.pelvis[1])], chest: spun(p.chest), head: spun(p.head), handL: hand(p.handR), handR: hand(p.handL), footL: step(p.footR), footR: step(p.footL),
    ...(p.shrugR ? { shrugL: p.shrugR } : {}), ...(p.shrugL ? { shrugR: p.shrugL } : {}),
    cape: { ...p.cape, pts: p.cape.pts.map(flip), across: [-across[0], across[1], -across[2]] },
  };
}

const CYCLE = Array.from({ length: 8 }, (_, i) => CAPTAIN_POSES[`cycle${i}` as "cycle0"] as unknown as CaptainPose);
/** Where in the run's round a boot comes down (the right one; the left half a round later). */
export const RUN_LAND = 0.125;
/** Him running: `u` goes up by 1 for two strides, and his right boot lands at whole numbers. */
export function runPose(u: number): CaptainPose {
  const at = (((u + RUN_LAND) % 1) + 1) % 1 * 8;
  const i = Math.floor(at);
  const p = mixPose(CYCLE[i % 8]!, CYCLE[(i + 1) % 8]!, at - i);
  // The signed cape, flying out behind him, on the run's own rise and fall.
  const [a, b] = [AR_POSES.sprint, p.pelvis[0][2] - AR_POSES.sprint.pelvis[0][2]];
  return { ...p, cape: { ...a.cape, pts: a.cape.pts.map((q) => [q[0], q[1], q[2] + b] as V) } };
}
/** Running with his arms at something else (the pole): the legs of `runPose`, the hands and shoulders of `p`. */
export function runWith(u: number, p: CaptainPose): CaptainPose {
  const r = runPose(u);
  const dz = r.pelvis[0][2] - p.pelvis[0][2];
  const up = (h: CaptainHand): CaptainHand => ({ ...h, at: [h.at[0], h.at[1], h.at[2] + dz] });
  return { ...r, chest: p.chest, head: p.head, handL: up(p.handL), handR: up(p.handR) };
}
export { mixPose };
