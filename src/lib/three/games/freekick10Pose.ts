/**
 * Top Bins freekickRev 10's players in the 3D view (looks build, December 2026; display only, never read by the sim; no
 * three.js import). The poses are the signed mockup's (sports_c/players.py: the kicker's beats, the wall, the keeper);
 * the timing and the keeper's line from gloves to boots are the sim's own (freekickV10.pose.ts), so the save on the
 * screen is the one that counts. Metres; an athlete faces +z in his own frame, +x his left.
 */
import {
  FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OVER, FK8_SETTLE, FK8_SETUP, fk8KeeperStart, fk8Settings, fk8StrikePoint, type Fk8State,
} from "@/lib/arcade/freekickV8";
import { FK10_KEEPER_Z } from "@/lib/arcade/freekickV10";
import { FK10_RUN_TICKS, fk10KeeperJoints } from "@/lib/arcade/freekickV10.pose";
import { mixPose, movePose, type Pose, type V3 } from "./athleteRig";

const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/* ---------------------------------------------------------------- the signed poses */

const READY: Pose = {
  pelvis: [0, 0.94, 0], hips: [-6, 6, 0], chest: [-2, 9, 0], head: [-8, 2, 0],
  footL: [0.19, 0.078, 0.1], footR: [-0.19, 0.078, -0.12], footrotL: [12, 0, 0], footrotR: [-16, 0, 0], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
  handL: [0.4, 0.92, 0.05], handR: [-0.4, 0.92, 0.05], elbowL: [0.7, 0, -1], elbowR: [-0.7, 0, -1],
  palmL: [[0.12, -1, 0.15], [-1, -0.1, 0.1]], palmR: [[-0.12, -1, 0.15], [1, -0.1, 0.1]],
};
const BACK: Pose = {
  pelvis: [0.02, 0.9, -0.02], hips: [-30, 10, 5], chest: [16, 12, 4], head: [-6, 18, 0],
  footL: [0.1, 0.078, 0.12], footR: [-0.26, 0.56, -0.62], footrotL: [4, 0, 0], footrotR: [-24, 82, 0], kneeL: [0.05, 0, 1], kneeR: [-0.25, -0.35, 1],
  handL: [0.7, 1.36, 0.16], handR: [-0.46, 1.08, -0.36], elbowL: [0.1, -1, -0.5], elbowR: [-0.6, 0.1, -1],
  palmL: [[0.95, 0.2, 0.2], [0, -1, 0.1]], palmR: [[-0.6, -0.6, -0.5], [0.4, -0.8, 0.3]],
};
/** The boot on the ball: between the two beats either side of it. */
const HIT: Pose = {
  ...BACK, hips: [2, 4, 5], chest: [0, 14, 6], head: [-8, 20, 0], footR: [-0.33, 0.125, 0.02], footrotR: [-10, 34, 0], kneeR: [-0.25, 0.1, 1],
  handL: [0.66, 1.28, 0.26], handR: [-0.6, 1.16, -0.26],
};
const FOLLOW: Pose = {
  pelvis: [0.05, 0.95, 0.06], hips: [26, -12, 6], chest: [-18, 6, 6], head: [-10, -4, 0],
  footL: [0.12, 0.125, -0.1], footR: [-0.36, 0.74, 0.76], footrotL: [6, 26, 0], footrotR: [16, -12, 0], kneeL: [0.1, 0, 1], kneeR: [-0.6, 1, 0.5],
  handL: [0.44, 1.26, 0.42], handR: [-0.68, 1.3, -0.22], elbowL: [0.8, -0.8, -0.2], elbowR: [-0.1, -1, -0.5],
  palmL: [[0.2, 0.2, 1], [-0.4, -1, 0.1]], palmR: [[-0.95, 0.1, -0.25], [0, -1, 0.1]],
};
const WATCH: Pose = {
  pelvis: [0.02, 0.88, 0.04], hips: [14, 12, 0], chest: [4, 16, 0], head: [-14, -6, 0],
  footL: [0.17, 0.11, -0.34], footR: [-0.14, 0.078, 0.3], footrotL: [12, 24, 0], footrotR: [-6, 0, 0], kneeL: [0.15, 0, 1], kneeR: [-0.1, 0.1, 1],
  handL: [0.56, 1.06, 0.12], handR: [-0.56, 1.08, 0.1], elbowL: [0.7, 0, -1], elbowR: [-0.7, 0, -1],
  palmL: [[0.4, -0.6, 0.5], [-0.7, -0.7, 0]], palmR: [[-0.4, -0.6, 0.5], [0.7, -0.7, 0]],
};
export const FK10_ARMS: Pose = {
  pelvis: [0, 0.95, 0], hips: [0, -2, 0], chest: [0, -10, 0], head: [0, -14, 0],
  footL: [0.24, 0.078, 0.06], footR: [-0.24, 0.078, -0.06], footrotL: [20, 0, 0], footrotR: [-20, 0, 0], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
  handL: [0.56, 1.98, 0.02], handR: [-0.56, 2, 0.02], elbowL: [1, -0.4, 0.2], elbowR: [-1, -0.4, 0.2],
  palmL: [[0.35, 1, 0], [0, 0, 1]], palmR: [[-0.35, 1, 0], [0, 0, 1]],
};
export const FK10_HEADS: Pose = {
  pelvis: [0, 0.96, 0], chest: [0, -2, 0], head: [0, 14, 0],
  footL: [0.15, 0.078, 0.02], footR: [-0.15, 0.078, -0.03], footrotL: [12, 0, 0], footrotR: [-12, 0, 0],
  handL: [0.11, 1.8, 0.04], handR: [-0.11, 1.8, 0.04], elbowL: [1, 0, 0.25], elbowR: [-1, 0, 0.25],
  palmL: [[-0.7, 0.35, -0.2], [-0.35, -0.9, 0]], palmR: [[0.7, 0.35, -0.2], [0.35, -0.9, 0]],
};
/** A knee slide, arms wide, head back. */
export const FK10_SLIDE: Pose = {
  pelvis: [0, 0.46, -0.1], hips: [0, -12, 0], chest: [0, -20, 0], head: [0, -26, 0],
  footL: [0.21, 0.09, -0.42], footR: [-0.21, 0.09, -0.42], footrotL: [10, 110, 0], footrotR: [-10, 110, 0], kneeL: [0.35, -0.4, 1], kneeR: [-0.35, -0.4, 1],
  handL: [0.62, 1.28, 0.02], handR: [-0.62, 1.3, 0.02], elbowL: [0.2, -1, -0.3], elbowR: [-0.2, -1, -0.3],
  palmL: [[0.85, 0.4, 0.2], [0, 0.2, 1]], palmR: [[-0.85, 0.4, 0.2], [0, 0.2, 1]],
};
const KEEP_READY: Pose = {
  pelvis: [0, 0.8, -0.1], hips: [0, 24, 0], chest: [0, 30, 0], head: [0, 6, 0],
  footL: [0.34, 0.085, 0], footR: [-0.34, 0.085, 0], footrotL: [22, 6, 0], footrotR: [-22, 6, 0], kneeL: [0.55, 0, 1], kneeR: [-0.55, 0, 1],
  handL: [0.5, 1.02, 0.4], handR: [-0.5, 1.02, 0.4], elbowL: [0.8, -0.6, -0.5], elbowR: [-0.8, -0.6, -0.5],
  palmL: [[0.25, 0.45, 0.85], [-0.35, -0.6, 0.7]], palmR: [[-0.25, 0.45, 0.85], [0.35, -0.6, 0.7]],
};
/** Stretched along the grass to his left, beaten. */
const KEEP_LAND: Pose = {
  pelvis: [0, 0.2, 0], hips: [0, 14, 84], chest: [0, 4, 74], head: [-40, -12, 40],
  footL: [-0.8, 0.1, -0.12], footR: [-0.62, 0.22, -0.34], footrotL: [0, 60, 80], footrotR: [0, 60, 70], kneeL: [0, 0.1, 1], kneeR: [0, 0.7, 1],
  handL: [1, 0.09, 0.12], handR: [0.62, 0.07, 0.36], elbowL: [0, 0.3, -1], elbowR: [-0.4, 1, 0.3],
  palmL: [[1, 0, 0.1], [0, -1, 0.1]], palmR: [[0.6, -0.1, 0.8], [0, -1, 0.1]],
};
export const FK10_KEEP_KNEES: Pose = {
  pelvis: [0, 0.4, -0.12], hips: [0, 6, 0], chest: [0, 24, 0], head: [0, 46, 0],
  footL: [0.14, 0.1, -0.3], footR: [-0.14, 0.1, -0.3], footrotL: [0, 105, 0], footrotR: [0, 105, 0], kneeL: [0.25, -0.35, 1], kneeR: [-0.25, -0.35, 1],
  handL: [0.2, 0.4, 0.2], handR: [-0.2, 0.4, 0.2], elbowL: [1, 0.2, -0.4], elbowR: [-1, 0.2, -0.4],
  palmL: [[-0.2, -0.2, 1], [0, -1, -0.1]], palmR: [[0.2, -0.2, 1], [0, -1, -0.1]],
};
/** Up on a knee, the ball gathered to the chest, a fist out. */
export const FK10_KEEP_CLAIM: Pose = {
  pelvis: [0, 0.62, 0], hips: [0, 6, 0], chest: [8, 8, 0], head: [0, -8, 0],
  footL: [0.18, 0.085, 0.34], footR: [-0.16, 0.12, -0.4], footrotL: [8, 0, 0], footrotR: [-4, 70, 0], kneeL: [0.2, 0.4, 1], kneeR: [-0.3, -0.6, 0.8],
  handL: [0.15, 0.99, 0.33], handR: [-0.42, 1.72, 0.28], elbowL: [1, -0.5, -0.3], elbowR: [-1, -0.4, 0.2],
  palmL: [[-0.8, 0.15, 0.35], [-0.3, 0.2, -1]], palmR: [[0, 1, 0.1], [0.4, 0, 1]],
};
/** Where the gathered ball sits in that pose. */
export const FK10_CLAIM_BALL: V3 = [0.03, 1.02, 0.42];

const lowHands = (i: number): Pose => {
  const sp = 0.15 + 0.012 * i, lean = 3.6 + i, look = [6, -4, 3, -8, 0][i % 5]!, d = 0.004 * i;
  return {
    pelvis: [0, 0.955 - d, -0.02], hips: [0, 3, 0], chest: [0, lean + 2, 0], head: [look, 4, 0],
    footL: [sp, 0.078, 0.02], footR: [-sp, 0.078, -0.02], footrotL: [14, 0, 0], footrotR: [-14, 0, 0], kneeL: [0.2, 0, 1], kneeR: [-0.2, 0, 1],
    handL: [0.055, 0.93 - d, 0.215], handR: [-0.06, 0.95 - d, 0.185], elbowL: [1, 0, -0.35], elbowR: [-1, 0, -0.35],
    palmL: [[-0.45, -0.8, 0.25], [-0.15, -0.2, -1]], palmR: [[0.5, -0.78, 0.25], [0.15, -0.2, -1]],
  };
};
/** The mockup's jump less its rise (the sim's own lift is added where he stands): heels tucked, toes down, chin up. */
const jumpOf = (i: number): Pose => ({
  ...lowHands(0), pelvis: [0, 0.955, -0.02], chest: [0, -3, 0], head: [8 * ((i % 3) - 1), -14, 0],
  footL: [0.13, -0.06 + 0.05 * (i % 3), -0.24], footR: [-0.12, -0.09, -0.16 - 0.05 * (i % 3)], footrotL: [6, 48, 0], footrotR: [-6, 42, 0],
});
const WALL = [0, 1, 2, 3, 4].map(lowHands);
const JUMP = [0, 1, 2].map(jumpOf);
/** A wall man as modelled stands this tall (m, crown to soles) before he is scaled to the sim's 1.85. */
export const FK10_MAN_H = 1.79;
/** A wall man, `jump` 0 (on the grass) … 1 (the top of it). */
export const fk10WallPose = (i: number, jump: number): Pose => mixPose(WALL[i % 5]!, JUMP[i % 3]!, ease(jump * 1.6));

/** A running stride (`phase` radians), leaning into it: the short pass's defender and the players who run in at the end. */
export function runPose(phase: number, lean = 12, wings = false): Pose {
  const s = Math.sin(phase), c = Math.cos(phase);
  const leg = (side: 1 | -1): { foot: V3; rot: V3; knee: V3 } => {
    const f = s * side, up = Math.max(0, c * side);
    return { foot: [0.1 * side, 0.1 + 0.32 * Math.max(up, 0.5 * Math.max(0, -f)), -0.13 + 0.39 * f], rot: [0, f > 0 ? 6 + 8 * up : 52 * -f + 10 * up, 0], knee: [0.05 * side, 0.1 + 0.3 * f, 1] };
  };
  const L = leg(1), R = leg(-1);
  const arm = (side: 1 | -1): V3 => {
    const f = -s * side;
    return [(0.2 - 0.05 * f) * side, 1.17 + 0.15 * f, 0.08 + 0.32 * f];
  };
  const base: Pose = {
    pelvis: [0, 0.94 + 0.03 * Math.abs(c), 0], hips: [-6 * s, 8, 0], chest: [10 * s, lean, 0], head: [0, 0, 0],
    footL: L.foot, footR: R.foot, footrotL: L.rot, footrotR: R.rot, kneeL: L.knee, kneeR: R.knee,
    handL: arm(1), handR: arm(-1), elbowL: [0.45, -0.4 - 0.4 * s, -0.7], elbowR: [-0.45, -0.4 + 0.4 * s, -0.7],
  };
  if (!wings) return base;
  return { ...base, handL: [0.68, 1.34, -0.06], handR: [-0.68, 1.42, -0.06], elbowL: [0, -0.3, -1], elbowR: [0, -0.3, -1], palmL: [[1, 0, -0.1], [0, -1, 0.1]], palmR: [[-1, 0, -0.1], [0, -1, 0.1]] };
}
/** A leap with a fist up, `up` metres off the grass. */
export const leapPose = (up: number): Pose =>
  movePose(
    {
      pelvis: [0, 0.97, 0], hips: [0, -4, 0], chest: [-12, -8, 0], head: [-6, -16, 0],
      footL: [0.12, 0.27, -0.26], footR: [-0.12, 0.11, 0.02], footrotL: [0, 60, 0], footrotR: [0, 40, 0], kneeL: [0.1, 0.4, 1],
      handR: [-0.24, 1.87, 0.14], elbowR: [-1, 0, 0.2], palmR: [[0, 1, 0], [0.3, 0, 1]], handL: [0.42, 1.07, 0.14], elbowL: [0.6, -1, -0.4],
    },
    [0, up, 0],
  );

/** The pose seen in a mirror (his left for his right). */
export function mirrorPose(p: Pose): Pose {
  const x = (v: V3 | undefined, k: V3 = [-1, 1, 1]): V3 | undefined => v && [v[0] * k[0], v[1] * k[1], v[2] * k[2]];
  const turn: V3 = [-1, 1, -1];
  const palm = (v: readonly [V3, V3] | undefined): readonly [V3, V3] | undefined => v && [x(v[0])!, x(v[1])!];
  const o: Partial<Record<keyof Pose, unknown>> = {
    pelvis: x(p.pelvis), hips: x(p.hips, turn), chest: x(p.chest, turn), head: x(p.head, turn),
    footL: x(p.footR), footR: x(p.footL), footrotL: x(p.footrotR, turn), footrotR: x(p.footrotL, turn), kneeL: x(p.kneeR), kneeR: x(p.kneeL),
    handL: x(p.handR), handR: x(p.handL), elbowL: x(p.elbowR), elbowR: x(p.elbowL), palmL: palm(p.palmR), palmR: palm(p.palmL),
  };
  for (const k of Object.keys(o) as (keyof Pose)[]) if (o[k] === undefined) delete o[k];
  return o as unknown as Pose;
}

/* ---------------------------------------------------------------- where they are, tick by tick */

export interface Placed {
  pose: Pose;
  x: number;
  z: number;
  /** Radians about y: 0 faces the camera's side (+z). */
  yaw: number;
}

/** Back from the ball and to its left (m), beat by beat: waiting, planted, through it, watching. */
const AT = { wait: [0.52, 0.58], plant: [0.22, 0.37], through: [0.02, 0.34], watch: [-0.42, 0.6] } as const;
/** Ticks: the leg through the ball, and landed after it. */
const THROUGH_T = 8;
const LAND_T = 26;

/** The number 10: he waits, runs up as the finger lands, strikes as it lifts, and watches it go. */
export function fk10HeroPlaced(s: Readonly<Fk8State>): Placed {
  const p = fk8StrikePoint(s as Fk8State);
  const bx = p.x / 1000, bz = p.z / 1000, d = Math.hypot(bx, bz) || 1, hx = -bx / d, hz = -bz / d;
  const struck = s.fly != null;
  const t = struck ? s.tick - s.kickTick : 0;
  const run = !struck && (s.runAt ?? -1) >= 0 && s.phase !== FK8_SETUP ? s.tick - s.runAt! : -1;
  let pose: Pose;
  let at: readonly [number, number];
  const mix = (a: readonly [number, number], b: readonly [number, number], k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  if (struck) {
    pose = t < THROUGH_T ? mixPose(HIT, FOLLOW, ease(t / THROUGH_T)) : mixPose(FOLLOW, WATCH, ease((t - THROUGH_T - 3) / (LAND_T - THROUGH_T - 3)));
    at = t < THROUGH_T ? mix(AT.plant, AT.through, ease(t / THROUGH_T)) : mix(AT.through, AT.watch, ease((t - THROUGH_T) / (LAND_T - THROUGH_T)));
    if (s.phase === FK8_SETTLE || s.phase === FK8_OVER) {
      const scored = s.outs[Math.min(s.k, FK8_KICKS - 1)] === FK8_OUT_GOAL;
      const since = s.phase === FK8_OVER ? 99 : s.tick - s.phaseTick;
      pose = mixPose(pose, scored ? FK10_ARMS : FK10_HEADS, ease((since - (scored ? 0 : 10)) / 16));
    }
  } else if (run >= 0) {
    const go = Math.min(1, run / FK10_RUN_TICKS);
    pose = mixPose(mixPose(READY, runPose(1.2 + run * 0.62, 14), ease(run / 3)), BACK, ease((run - 5) / 5));
    at = mix(AT.wait, AT.plant, 1 - (1 - go) ** 1.7);
  } else {
    // Weight forward, arms loose: a slow breath.
    const b = Math.sin(s.tick / 26);
    pose = { ...READY, pelvis: [0, 0.94 + 0.004 * b, 0], chest: [-2, 9 - 0.8 * b, 0], handL: [0.4, 0.92 + 0.008 * b, 0.05], handR: [-0.4, 0.92 + 0.008 * b, 0.05] };
    at = AT.wait;
  }
  // Ahead is (hx, hz); his left is (hz, −hx).
  return { pose, x: bx - hx * at[0] + hz * at[1], z: bz - hz * at[0] - hx * at[1], yaw: Math.atan2(hx, hz) };
}

const deg = (x: number, y: number): number => (Math.atan2(x, y) * 180) / Math.PI;
/** The wrist sits this far behind the glove's middle, and the boot's middle this far under the ankle (m). */
export const FK10_GLOVE_BACK = 0.09;

/** The keeper, in the world (x and z are 0): crouched, then on the sim's own line from gloves to boots, then down. */
export function fk10KeeperPose(s: Readonly<Fk8State>): Pose {
  const z = FK10_KEEPER_Z / 1000;
  const f = s.fly ?? null;
  const k0 = (f ? f.k0 : fk8KeeperStart(s.level, s.sides, s.freekickRev)) / 1000;
  const L = fk8Settings(s.level, s.freekickRev);
  const sway = f ? 0 : Math.sin(s.tick / 11);
  const ready = movePose({ ...KEEP_READY, pelvis: [0.02 * sway, 0.8 + 0.012 * Math.cos(s.tick / 5.5), -0.1] }, [k0, 0, z]);
  if (!f) return ready;
  const j = fk10KeeperJoints(s);
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const hipsUp = sub(j.chest, j.pelvis);
  const up = sub(j.head, j.chest);
  const hand = (h: V3, sh: V3): { at: V3; dir: V3 } => {
    const d = sub(h, sh), l = Math.hypot(d[0], d[1], d[2]) || 1, u: V3 = [d[0] / l, d[1] / l, d[2] / l];
    return { at: [h[0] - u[0] * FK10_GLOVE_BACK, h[1] - u[1] * FK10_GLOVE_BACK, h[2] - u[2] * FK10_GLOVE_BACK], dir: u };
  };
  const hl = hand(j.haL, j.shL), hr = hand(j.haR, j.shR);
  const roll = deg(up[0], up[1]);
  const lie = Math.min(1, Math.abs(roll) / 70);
  const side: V3 = [Math.cos((roll * Math.PI) / 180), -Math.sin((roll * Math.PI) / 180), 0];
  const going: Pose = {
    pelvis: [(j.hipL[0] + j.hipR[0]) / 2, (j.hipL[1] + j.hipR[1]) / 2, z - 0.04], hips: [0, 6, deg(hipsUp[0], hipsUp[1])], chest: [6 * Math.sign(roll), 6 - 12 * lie, roll], head: [12 * Math.sign(roll) * lie, -8, roll * 0.94],
    footL: j.footL, footR: j.footR, footrotL: [8 * (1 - lie), 8 + 47 * lie, deg(hipsUp[0], hipsUp[1])], footrotR: [-8 * (1 - lie), 8 + 54 * lie, deg(hipsUp[0], hipsUp[1])],
    kneeL: [0.3 * (1 - lie), 0.1, 1], kneeR: [-0.3 * (1 - lie), 0.2, 1],
    handL: hl.at, handR: hr.at, elbowL: [side[0], side[1], -0.6], elbowR: [-side[0], -side[1], -0.6], palmL: [[hl.dir[0], hl.dir[1], hl.dir[2] + 0.1], [0, 0, 1]], palmR: [[hr.dir[0], hr.dir[1], hr.dir[2] + 0.1], [0, 0, 1]],
  };
  let pose = mixPose(ready, going, ease((f.t - L.react + 1) / 5));
  // Down: stretched along the grass once he has fallen, or up on a knee with the ball he has gathered.
  const out = s.outs[Math.min(s.k, FK8_KICKS - 1)] ?? -1;
  const done = (s.phase === FK8_SETTLE || s.phase === FK8_OVER) && f.outT ? (s.phase === FK8_OVER ? 99 : f.t - f.outT) : -1;
  if (done > 0) {
    if (lie > 0.55) {
      const land = movePose(roll > 0 ? KEEP_LAND : mirrorPose(KEEP_LAND), [j.pelvis[0], 0, z]);
      pose = mixPose(pose, land, ease((done - 14) / 18));
    } else if (out !== FK8_OUT_SAVED) pose = mixPose(pose, movePose(KEEP_READY, [j.pelvis[0], 0, z]), ease((done - 10) / 20));
  }
  return pose;
}
