/** How a man stands, runs, strikes, heads and dives: between the app's own signed poses (freekick10Pose.ts), and a few more. */
import { mixPose, movePose, type Pose } from "@/lib/three/games/athleteRig";
// @ts-expect-error opened by bundle.ts
import { BACK, FK10_ARMS, FK10_HEADS, FOLLOW, HIT, KEEP_LAND, KEEP_READY, READY, WATCH, ease, fk10WallPose, leapPose, mirrorPose } from "@/lib/three/games/freekick10Pose";
import type { SnapMan } from "./sim";

const D = 1 / 60;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));

/** A stride that opens up with speed: arms drive, knees lift, the body leans into it. */
export function stride(phase: number, v: number): Pose {
  const s = Math.sin(phase), c = Math.cos(phase), k = clamp(v / 8), A = 0.14 + 0.4 * k, up = 0.1 + 0.4 * k, lean = 5 + 11 * k;
  const leg = (side: 1 | -1) => {
    const f = s * side, sw = Math.max(0, c * side), back = Math.max(0, -f);
    return { foot: [0.095 * side, 0.09 + up * Math.max(sw * 0.8, back * (0.55 + 0.45 * k)), -0.1 * k + A * f - 0.05] as const, rot: [0, f > 0 ? 4 + 10 * sw : 58 * back * k + 14 * sw, 0] as const, knee: [0.06 * side, 0.12 + 0.35 * f, 1] as const };
  };
  const L = leg(1), Q = leg(-1);
  const arm = (side: 1 | -1) => { const f = -s * side * (0.45 + 0.55 * k); return [(0.23 - 0.07 * f) * side, 1.13 + 0.19 * f, 0.08 + 0.36 * f] as const; };
  return {
    pelvis: [0, 0.925 - 0.02 * k + 0.045 * k * Math.abs(c), 0], hips: [-9 * k * s, 6 * k, 0], chest: [13 * k * s, lean, 0], head: [0, 0, 0],
    footL: L.foot, footR: Q.foot, footrotL: L.rot, footrotR: Q.rot, kneeL: L.knee, kneeR: Q.knee,
    handL: arm(1), handR: arm(-1), elbowL: [0.5, -0.45 - 0.35 * s, -0.75], elbowR: [-0.5, -0.45 + 0.35 * s, -0.75],
  };
}
/** Knees bent, side on, ready to go either way. */
const JOCKEY: Pose = {
  pelvis: [0, 0.8, -0.06], hips: [10, 16, 0], chest: [6, 22, 0], head: [-6, -2, 0],
  footL: [0.27, 0.08, 0.14], footR: [-0.27, 0.08, -0.12], footrotL: [18, 0, 0], footrotR: [-30, 4, 0], kneeL: [0.35, 0, 1], kneeR: [-0.4, 0, 1],
  handL: [0.5, 1, 0.22], handR: [-0.5, 1, 0.16], elbowL: [0.7, -0.3, -0.7], elbowR: [-0.7, -0.3, -0.7],
};
/** One long leg out for the ball, the other folded, a hand down. */
const SLIDE: Pose = {
  pelvis: [0, 0.34, -0.1], hips: [-12, -26, 14], chest: [-8, -22, 10], head: [0, 6, 0],
  footL: [0.24, 0.16, -0.42], footR: [-0.1, 0.14, 0.78], footrotL: [30, 70, 0], footrotR: [0, -40, 0], kneeL: [0.8, 0.5, 0.6], kneeR: [-0.1, 1, 0.4],
  handL: [0.5, 0.16, -0.42], handR: [-0.5, 0.92, 0.2], elbowL: [0.6, 0.4, -0.6], elbowR: [-0.8, 0.2, -0.4],
};
/** The toe down to kill the ball. */
const TAKE: Pose = {
  pelvis: [0.03, 0.88, 0], hips: [-8, 8, 2], chest: [4, 16, 0], head: [0, 20, 0],
  footL: [0.13, 0.078, -0.1], footR: [-0.08, 0.17, 0.44], footrotL: [14, 0, 0], footrotR: [-24, -14, 0], kneeL: [0.2, 0, 1], kneeR: [-0.3, 0.3, 1],
  handL: [0.52, 1.1, 0.16], handR: [-0.54, 1.12, 0.02], elbowL: [0.7, 0, -0.8], elbowR: [-0.7, 0, -0.8],
};
/** Hung in the air, back arched, then through the ball with the forehead. */
const ARCH: Pose = {
  pelvis: [0, 1.0, 0.04], hips: [0, -14, 0], chest: [0, -24, 0], head: [0, -20, 0],
  footL: [0.13, 0.34, -0.34], footR: [-0.13, 0.2, -0.22], footrotL: [0, 62, 0], footrotR: [0, 56, 0], kneeL: [0.1, 0.2, 1], kneeR: [-0.1, 0.2, 1],
  handL: [0.56, 1.42, 0.12], handR: [-0.56, 1.42, 0.12], elbowL: [0.6, -0.5, -0.6], elbowR: [-0.6, -0.5, -0.6],
};
const NOD: Pose = { ...ARCH, hips: [0, 6, 0], chest: [0, 26, 0], head: [0, 34, 0], footL: [0.13, 0.22, 0.06], footR: [-0.13, 0.12, 0.12], footrotL: [0, 30, 0], footrotR: [0, 26, 0], handL: [0.5, 1.1, -0.2], handR: [-0.5, 1.1, -0.2] };
/** Struck out of the air, body over to the side. */
const VOLLEY: Pose = { ...HIT, hips: [6, -4, 20], chest: [2, 4, 24], head: [-6, 14, 12], footR: [-0.5, 0.66, 0.34], footrotR: [40, 10, 0], kneeR: [-0.8, 0.5, 0.8], handL: [0.72, 1.36, 0.1], handR: [-0.6, 1.3, -0.3] };
const HOLD: Pose = { pelvis: [0, 0.9, 0], chest: [0, 12, 0], head: [0, 8, 0], footL: [0.16, 0.078, 0.06], footR: [-0.16, 0.078, -0.06], footrotL: [12, 0, 0], footrotR: [-12, 0, 0], handL: [0.12, 1.08, 0.3], handR: [-0.12, 1.08, 0.3], elbowL: [0.8, -0.5, -0.3], elbowR: [-0.8, -0.5, -0.3], palmL: [[-0.4, 0.2, 0.8], [-0.8, 0, -0.2]], palmR: [[0.4, 0.2, 0.8], [0.8, 0, -0.2]] };
/** One arm straight up: a defender claiming offside. */
const CLAIM: Pose = { ...READY, handR: [-0.3, 2.02, 0.04], elbowR: [-1, 0, 0.1], palmR: [[0, 1, 0], [0, 0, 1]], head: [0, -8, 0] };

export interface Placed { pose: Pose; x: number; y: number; z: number; yaw: number; up?: number; px?: number; pz?: number }

export function manPose(m: SnapMan, sec: number): Placed {
  const b = Math.sin(sec * 2.2 + m.i * 1.7), at = { x: m.x, y: 0, z: m.z, yaw: m.yaw };
  if (m.team === 2) return keeper(m, sec, at);
  const idle: Pose = mixPose({ ...READY, pelvis: [0, 0.94 + 0.006 * b, 0] }, JOCKEY, m.low);
  let p = mixPose(idle, stride(m.phase, m.speed), clamp((m.speed - 0.3) / 1.4));
  if (m.wall) { const j = m.act?.k === "jump" ? Math.max(0, 4 * 0.42 * (m.act.t * D / 0.58) * (1 - (m.act.t * D) / 0.58)) : 0; return { pose: fk10WallPose(m.i, j / 0.42), ...at, y: j, up: j }; }
  const a = m.act;
  if (a) {
    const t = a.t * D, side = (q: Pose): Pose => (a.left ? mirrorPose(q) : q);
    if (a.k === "shoot" || a.k === "pass") {
      const k = a.k === "pass" ? 0.62 : 1;
      if (t < 0) p = mixPose(p, side(BACK), ease((t + 0.2) / 0.12) * k), t > -0.07 && (p = mixPose(p, side(HIT), ease((t + 0.07) / 0.07)));
      else p = t < 0.12 ? mixPose(side(HIT), side(a.k === "pass" ? mixPose(HIT, FOLLOW, 0.55) : FOLLOW), ease(t / 0.12)) : mixPose(side(a.k === "pass" ? mixPose(HIT, FOLLOW, 0.55) : FOLLOW), m.speed > 1.5 ? p : side(WATCH), ease((t - 0.14) / 0.26));
    } else if (a.k === "volley") {
      if (t < 0) p = mixPose(p, side(BACK), ease((t + 0.24) / 0.14)), t > -0.1 && (p = mixPose(p, side(VOLLEY), ease((t + 0.1) / 0.1)));
      else p = mixPose(side(VOLLEY), side(FOLLOW), ease(t / 0.14)), t > 0.2 && (p = mixPose(p, side(WATCH), ease((t - 0.2) / 0.3)));
    } else if (a.k === "head") {
      const u = (t + 0.3) / 0.62, up = u > 0 && u < 1 ? 4 * u * (1 - u) * clamp(((a.y ?? 1.9) - 1.62), 0.12, 0.62) : 0;
      if (t < 0) p = mixPose(p, ARCH, ease((t + 0.3) / 0.16)), t > -0.08 && (p = mixPose(p, NOD, ease((t + 0.08) / 0.09)));
      else p = mixPose(NOD, WATCH, ease((t - 0.1) / 0.24));
      return { pose: p, ...at, y: up, up };
    } else if (a.k === "take") p = mixPose(p, TAKE, Math.sin(Math.PI * clamp((t + 0.12) / 0.36)));
    else if (a.k === "cut" || a.k === "block") p = mixPose(p, TAKE, Math.sin(Math.PI * clamp((t + 0.15) / 0.5)));
    else if (a.k === "tackle") p = mixPose(p, SLIDE, ease((t + 0.16) / 0.16) * (1 - ease((t - 0.55) / 0.3)));
    else if (a.k === "stop") p = mixPose(p, FK10_HEADS, ease((t - 0.3) / 0.3));
  }
  if (m.mood) p = mixPose(p, m.mood === 1 ? FK10_ARMS : m.mood === 2 ? FK10_HEADS : CLAIM, ease((m.moodT - (m.mood === 2 ? 0.3 : 0.12)) / 0.28));
  return { pose: p, ...at };
}

/** A line from his gloves through his body to his boots, laid out toward where the ball crosses. */
function keeper(m: SnapMan, sec: number, at: { x: number; y: number; z: number; yaw: number }): Placed {
  const sway = Math.sin(sec * 5.4), ready: Pose = { ...KEEP_READY, pelvis: [0.02 * sway, 0.8, -0.1] };
  let p = mixPose(ready, stride(m.phase, m.speed), clamp((m.speed - 2.2) / 2.2) * 0.85);
  const a = m.act;
  if (a?.k === "gather") return { pose: mixPose(p, HOLD, ease((a.t * D + 0.1) / 0.2)), ...at };
  if (a?.k !== "dive") return { pose: p, ...at };
  const t = a.t * D, dx = a.x! - m.x, y = a.y!, w = Math.sign(dx) || 1, far = Math.abs(dx);
  const u = ease(t / 0.42), fall = clamp((t - 0.42) / 0.3);
  const gy = y + 0.25 * 0 - (y - 0.16) * fall * fall, gx = dx * u;
  // How far over he is: upright for one at him, flat for one in the corner.
  const tilt = clamp(far / 1.9) * (0.35 + 0.65 * clamp(1.9 - y, 0, 1)) * 84 * u + fall * (84 - 0) * clamp(far / 1.2) * 0.15;
  const roll = Math.min(86, tilt) * w, r = (roll * Math.PI) / 180, ux = Math.sin(r), uy = Math.cos(r);
  const hands = [gx, 0.95 + (gy - 0.95) * u] as const, sh = [hands[0] - ux * 0.62, hands[1] - uy * 0.62] as const, pel = [sh[0] - ux * 0.52, Math.max(0.18, sh[1] - uy * 0.52)] as const, ft = [pel[0] - ux * 0.86, Math.max(0.1, pel[1] - uy * 0.86)] as const;
  const dive: Pose = {
    pelvis: [pel[0], pel[1], -0.02], hips: [0, 4, roll], chest: [6 * w * u, 0, roll], head: [10 * w * u, -8, roll * 0.9],
    footL: [ft[0] + 0.1, ft[1] + (w < 0 ? 0.24 * u : 0), -0.1], footR: [ft[0] - 0.1, ft[1] + (w > 0 ? 0.24 * u : 0), -0.1], footrotL: [0, 48 * u, roll], footrotR: [0, 48 * u, roll], kneeL: [0.1, 0.3, 1], kneeR: [-0.1, 0.3, 1],
    handL: [hands[0] + 0.09 * uy, hands[1] - 0.09 * ux, 0.16], handR: [hands[0] - 0.09 * uy, hands[1] + 0.09 * ux, 0.16], elbowL: [uy, -ux, -0.6], elbowR: [-uy, ux, -0.6], palmL: [[ux, uy, 0.15], [0, 0, 1]], palmR: [[ux, uy, 0.15], [0, 0, 1]],
  };
  p = mixPose(p, dive, ease((t + 0.02) / 0.12));
  if (far > 0.8) p = mixPose(p, movePose(w > 0 ? KEEP_LAND : mirrorPose(KEEP_LAND), [dx - w * 0.95, 0, 0]), ease((t - 0.62) / 0.24));
  return { pose: p, x: m.x, y: 0, z: m.z, yaw: 0, px: m.x + pel[0], pz: m.z, up: clamp(pel[1] - 0.8, 0, 1) };
}
