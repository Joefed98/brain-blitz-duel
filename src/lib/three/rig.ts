/**
 * Camera rigs for the 3D engine (14 Dec 2026; display only). Each rig turns what the game shows (a target point, a
 * heading, a steering amount) into a `CameraPose` (projection.ts). Rigs that move keep a small smoothing memory of
 * their own (`RigMemory`), stepped by the frame's age in ms, never by the sim: the camera observes the sim and never
 * writes to it, and two frames of the same state may be drawn from slightly different poses.
 *
 *  - `fixedRig`: a still camera (topDownPose's numbers), for boards seen whole (Curl Champ's house, Cue Ball).
 *  - `followRig`: looks at a moving target from a fixed offset, eased (Orbit's rocket, Downhill).
 *  - `chaseRig`: sits behind a heading and looks ahead along it, eased (Apex, Slipstream, Rally's ball).
 *  - `leanRig`: a fixed top-down camera leaned back a few degrees, rolling a little with the steering (Tilt).
 * No pure rig reads `Math.random` or the wall clock; time comes in as `dtMs`.
 */
import { topDownPose, type CameraPose, type Vec3 } from "./projection";

export interface RigMemory {
  /** The eased values, keyed by name; absent until the first frame. */
  v: Record<string, number>;
}

export function rigMemory(): RigMemory {
  return { v: {} };
}

/** Eases memory value `key` toward `to` with time constant `tauMs` (first frame: straight there). */
export function ease(mem: RigMemory, key: string, to: number, dtMs: number, tauMs: number): number {
  const from = mem.v[key];
  if (from === undefined || !Number.isFinite(from) || tauMs <= 0) {
    mem.v[key] = to;
    return to;
  }
  const k = 1 - Math.exp(-Math.max(0, Math.min(250, dtMs)) / tauMs);
  const now = from + (to - from) * k;
  mem.v[key] = now;
  return now;
}

export function fixedRig(W: number, H: number, opts: { fovY?: number; leanDeg?: number } = {}): CameraPose {
  return topDownPose(W, H, opts);
}

export function followRig(
  mem: RigMemory,
  target: Vec3,
  offset: Vec3,
  dtMs: number,
  opts: { fovY?: number; tauMs?: number } = {},
): CameraPose {
  const tau = opts.tauMs ?? 180;
  const t: Vec3 = [ease(mem, "tx", target[0], dtMs, tau), ease(mem, "ty", target[1], dtMs, tau), ease(mem, "tz", target[2], dtMs, tau)];
  return { eye: [t[0] + offset[0], t[1] + offset[1], t[2] + offset[2]], target: t, up: [0, 1, 0], fovY: opts.fovY ?? 50 };
}

export function chaseRig(
  mem: RigMemory,
  target: Vec3,
  headingRad: number,
  dtMs: number,
  opts: { back?: number; height?: number; ahead?: number; fovY?: number; tauMs?: number } = {},
): CameraPose {
  const tau = opts.tauMs ?? 220;
  // Unwrap the heading so easing never takes the long way round.
  const prev = mem.v["h"];
  let h = headingRad;
  if (prev !== undefined) while (h - prev > Math.PI) h -= Math.PI * 2;
  if (prev !== undefined) while (h - prev < -Math.PI) h += Math.PI * 2;
  const hh = ease(mem, "h", h, dtMs, tau);
  const back = opts.back ?? 90;
  const height = opts.height ?? 40;
  const ahead = opts.ahead ?? 60;
  const dx = Math.sin(hh);
  const dz = -Math.cos(hh);
  return {
    eye: [target[0] - dx * back, target[1] + height, target[2] - dz * back],
    target: [target[0] + dx * ahead, target[1], target[2] + dz * ahead],
    up: [0, 1, 0],
    fovY: opts.fovY ?? 55,
  };
}

/**
 * The lean rig: a top-down camera over the W × H view world, leaned back `leanDeg` (the Strategy gallery's 6.5°, #714)
 * and rolled up to `maxRollDeg` with the steering (`steer`, −1 … 1, eased), so the board feels the push without the
 * camera ever turning the maze away from the player (a push up still rolls up the screen).
 */
export function leanRig(
  mem: RigMemory,
  W: number,
  H: number,
  steer: number,
  dtMs: number,
  opts: { leanDeg?: number; maxRollDeg?: number; fovY?: number; tauMs?: number; still?: boolean } = {},
): CameraPose {
  const max = opts.maxRollDeg ?? 1.6;
  const want = opts.still ? 0 : Math.max(-1, Math.min(1, steer)) * max;
  const roll = ease(mem, "roll", want, dtMs, opts.tauMs ?? 140);
  return topDownPose(W, H, { leanDeg: opts.leanDeg ?? 6.5, rollDeg: roll, ...(opts.fovY !== undefined ? { fovY: opts.fovY } : {}) });
}
