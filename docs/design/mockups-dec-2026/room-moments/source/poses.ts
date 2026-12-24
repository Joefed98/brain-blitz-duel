/** Captain Joulz's hosting poses, as approved on the TV show round 2 sheets (tv-show/source/poses.ts), plus the landing. */
import { CAPTAIN_POSES } from "@/lib/three/captain3d.data";
import { mixPose, type CaptainPose } from "@/lib/three/captainPose";
const B = CAPTAIN_POSES as unknown as Record<string, CaptainPose>;
const base = B.ease!;
const cape = {
  pts: [
    [-0.25, 0, 1.02],
    [-0.29, 0, 0.42],
  ],
  phase: 0.4,
  twist: 0.3,
};
const hipR = {
  at: [0.16, -0.3, 1.1],
  pole: [-0.35, -1, 0.05],
  dir: [0.35, 0.8, -0.45],
  up: [0.7, -0.5, 0.5],
  shape: "fist",
};
const hipL = {
  at: [0.16, 0.3, 1.1],
  pole: [-0.35, 1, 0.05],
  dir: [0.35, -0.8, -0.45],
  up: [0.7, 0.5, 0.5],
  shape: "fist",
};
const p = (o: object) => ({ ...base, cape, ...o }) as unknown as CaptainPose;
export const HOST: Record<string, CaptainPose> = {
  stand: base,
  welcome: p({
    chest: [0, -5, 0],
    head: [0, -5, 0],
    handL: {
      at: [0.3, 0.7, 1.36],
      pole: [-0.5, 0.3, -1],
      dir: [0.45, 0.8, 0.3],
      up: [0.2, 0.2, -1],
      shape: "open",
    },
    handR: {
      at: [0.3, -0.7, 1.36],
      pole: [-0.5, -0.3, -1],
      dir: [0.45, -0.8, 0.3],
      up: [0.2, -0.2, -1],
      shape: "open",
    },
  }),
  present: p({
    chest: [12, -3, -3],
    head: [26, -2, 2],
    handL: {
      at: [0.22, 0.8, 1.5],
      pole: [-0.5, 0.1, -1],
      dir: [0.25, 1, 0.14],
      up: [-0.9, 0.2, 0.5],
      shape: "open",
    },
    handR: hipR,
  }),
  count: p({
    chest: [-4, -6, 4],
    head: [0, -10, 0],
    handR: {
      at: [0.1, -0.4, 2.1],
      pole: [-0.2, -1, 0.1],
      dir: [0.02, -0.06, 1],
      up: [-1, 0, 0],
      shape: "fist",
    },
    handL: hipL,
  }),
};
const ease = (t: number) => t * t * (3 - 2 * t);
/** The landing: he drops in, takes it in the knees, and puts the fist up. t in seconds, 0 to 1.6. */
export function landing(t: number): { pose: CaptainPose; lift: number } {
  const soar = B.soar!,
    crouch = B.crouch!,
    count = HOST.count!;
  if (t < 0.32)
    return {
      pose: mixPose(soar, crouch, ease(t / 0.32) * 0.55),
      lift: 2.6 * (1 - (t / 0.32) ** 2),
    };
  if (t < 0.42) return { pose: mixPose(soar, crouch, 0.55 + 0.45 * ((t - 0.32) / 0.1)), lift: 0 };
  if (t < 0.8) return { pose: crouch, lift: 0 };
  return { pose: mixPose(crouch, count, ease(Math.min(1, (t - 0.8) / 0.42))), lift: 0 };
}
