/**
 * Downhill's signed look (downhillRev 3; looks build, December 2026): where its mountain stands and how its finishes run.
 * Display only, never read by the sim, and no three.js import. The course, its gates and the chase camera stay
 * downhill3dLayout.ts's; what is here is the ground past the finish line, the arches, and the skier's last metres.
 */
import { DV3_CAM, type DvHill } from "@/lib/arcade/downhillView";
import { dh3dPlayPose } from "./downhill3dLayout";
import type { CameraPose } from "../projection";

/** Metres past the finish line over which the hill runs out level into the village. */
const RUN_OUT = 120;
/** The hill with its run-out: the sim's own to the finish line, easing level past it (nothing is played there). */
export function mtnHill(hill: DvHill, finishS: number): DvHill {
  const y0 = hill.y(finishS), g = hill.slope(finishS);
  return {
    y: (s) => (s <= finishS ? hill.y(s) : y0 - g * RUN_OUT * (1 - Math.exp(-(s - finishS) / RUN_OUT))),
    slope: (s) => (s <= finishS ? hill.slope(s) : g * Math.exp(-(s - finishS) / RUN_OUT)),
  };
}

/** The red arch stands this far past the line; a timing arch this far past its split's gate, so its time can be read. */
export const MTN_ARCH = 58;
/** The start gate he leaves: a lamp post each side of him this far out, this tall and this thick (m); its lamps up it, and the red wand's height. In the race (downhillRev 5) it stands `raceBack` behind the row, clear of the five beside him. */
export const MTN_START = { x: 1.2, tall: 1.3, r: 0.13, lamps: [1.06, 0.84, 0.62], wand: 0.5, raceBack: 0.8 } as const;
export const MTN_SPLIT_AHEAD = 52;
/**
 * How high a timing arch's beam stands over the snow at `s` (m): above the chase camera's own path as it rides under, so
 * the board never crosses the course. The hill's bends lift the camera, so each arch has its own height.
 */
export function mtnBeam(hill: DvHill, s: number): number {
  let eye = 0;
  for (let d = -10; d <= 10; d += 2) eye = Math.max(eye, dh3dPlayPose(0, s + DV3_CAM.back + d, 0, { tuck: 0, push: 0 }, 0.5, hill).eye[1] - hill.y(s));
  return eye + 1.2;
}

/** The truss past the red arch, in both views: metres past it, how high its beam stands, how big its bolt board is. */
export const MTN_TRUSS = { past: 14, tall: 10.4, board: 1.6 } as const;
/** Half the depth of the chequered line, and its squares across the course, in both views. */
export const MTN_LINE = { half: 0.21, n: 90 } as const;
/** How high up the two flag poles the flat view's gold light stands at the win (m). */
export const MTN_GOLD = 3;
/** The win's two striped flags: metres to each side of him, tall, and the lean that stands them upright in a picture taken from above. */
export const MTN_MARK = { x: 2.3, tall: 4.1, lean: 0.16, cloth: [1.1, 0.95], stripes: 6 } as const;
/** The win's camera draws back along its own line as he stops, so he stands as small as signed between his flags: metres `t` s in. */
export const mtnWinBack = (t: number): number => {
  const p = Math.max(0, Math.min(1, t / 0.6));
  return 2.2 * p * p * (3 - 2 * p);
};

/** How paint pales with each gate after the next one (0 = the next gate, full colour). */
export const MTN_PALE = [0, 0.3, 0.46, 0.58, 0.66] as const;
export const mtnPale = (after: number): number => (after <= 0 ? 0 : (MTN_PALE[Math.min(after, MTN_PALE.length - 1)] ?? 0));

/** The world box's camera on the whole play area: the same lens, so the same scale, with more above and below. */
export function mtnFill(pose: CameraPose, boxH: number, areaH: number): CameraPose {
  const half = Math.tan((pose.fovY * Math.PI) / 360);
  return { ...pose, fovY: (Math.atan((half * areaH) / boxH) * 360) / Math.PI };
}
