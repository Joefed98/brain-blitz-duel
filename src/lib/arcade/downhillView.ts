/**
 * Downhill's chase view (Dec 2026, Joe: "the camera just behind and above Captain Joulz skiing down the mountain";
 * docs/arcade-standard/downhill.md). Display and measurement only: the renderer draws through it and the skill-band
 * bots and the oracle ask it what the camera shows. Never imported by the sim or the server replay, so the sim stays
 * exactly as it was (integer, deterministic, seeded).
 *
 * The course in metres: the sim's world px at 20 px a metre. x across (0 at the course's centre line, the sim's x 195),
 * z down the hill (the sim's y), y up; the slope falls DV_SLOPE metres for every metre down the hill (about 17°).
 * The camera sits DV_CAM_BACK metres behind the skier and DV_CAM_UP above the snow, looking at a point DV_CAM_LOOK
 * metres ahead (a steep look down the slope, about 50°, as Apex's chase camera, so the course ahead spreads
 * down the picture instead of bunching at the horizon), partway across toward the skier's side and turned a little toward where the skis are heading. It is set
 * from the state alone (place and speeds), so a still, a replay and a bot see the same picture.
 */
import { chaseCam, chaseOnScreen, project, type ChaseCam, type V3 } from "./chaseCam";
import { DH_FENCE_L, DH_FENCE_R, DH_H, DH_SKIER_R, DH_START_X, DH_W } from "./downhill";

export const DV_W = DH_W;
export const DV_H = DH_H;
/** The slim HUD strip at the top of the world (px). */
export const DV_HUD_H = 46;

/** World px to metres. */
export const DV_PX_PER_M = 20;
/** The slope: metres down for every metre down the hill. */
export const DV_SLOPE = 0.3;

/** Across (m) of a sim x (1/1 px), and along (m) of a sim y (px). */
export const dvX = (xPx: number): number => (xPx - DH_START_X) / DV_PX_PER_M;
export const dvZ = (yPx: number): number => yPx / DV_PX_PER_M;
/** The snow's height at `z` metres down the hill. */
export const dvSnowY = (z: number): number => -z * DV_SLOPE;
/** A point on (or `up` metres above) the snow at sim px (x, y). */
export function dvPoint(xPx: number, yPx: number, up = 0): V3 {
  const z = dvZ(yPx);
  return { x: dvX(xPx), y: dvSnowY(z) + up, z };
}

/** The fence lines (m across): where the skier's edge stops. */
export const DV_FENCE_L = dvX(DH_FENCE_L - DH_SKIER_R);
export const DV_FENCE_R = dvX(DH_FENCE_R + DH_SKIER_R);

/** The camera. */
export const DV_CAM_BACK = 7;
export const DV_CAM_UP = 10;
export const DV_CAM_LOOK = 9;
export const DV_CAM_LOOK_UP = 0;
/** The camera's share of the skier's place across (the rest keeps the course's centre in the picture). */
export const DV_CAM_FOLLOW = 0.7;
/** How far the look turns toward the skis' heading (m at the look point per unit of across ÷ down speed). */
export const DV_CAM_YAW = 2;
/** The picture leans with the skier's carve (radians at full sideways speed). */
export const DV_CAM_ROLL = 0.07;
export const DV_FOCAL = 400;
export const DV_CX = DV_W / 2;
export const DV_CY = 400;
/** The farthest the view draws (m ahead of the camera): past it the slope fades into the night. */
export const DV_FAR = 70;

/** The camera for a skier at sim (px, py) in 1/256 px, with speeds (vx, vy) and the level's full sideways speed. */
export function downhillCam(px256: number, py256: number, vx: number, vy: number, latMax: number): ChaseCam {
  const x = dvX(px256 / 256);
  const z = dvZ(py256 / 256);
  const cx = x * DV_CAM_FOLLOW;
  const heading = vy > 0 ? Math.max(-1, Math.min(1, vx / vy)) : 0;
  const pos: V3 = { x: cx, y: dvSnowY(z - DV_CAM_BACK) + DV_CAM_UP, z: z - DV_CAM_BACK };
  const at: V3 = { x: cx + (x - cx) * 0.35 + heading * DV_CAM_YAW, y: dvSnowY(z + DV_CAM_LOOK) + DV_CAM_LOOK_UP, z: z + DV_CAM_LOOK };
  const roll = latMax > 0 ? -DV_CAM_ROLL * Math.max(-1, Math.min(1, vx / latMax)) : 0;
  return chaseCam(pos, at, roll, DV_FOCAL, DV_CX, DV_CY, 0.3);
}

/** Whether the camera shows a thing at sim px (x, y), `up` metres above the snow (on the world's picture under the HUD). */
export function downhillSees(cam: ChaseCam, xPx: number, yPx: number, up = 0.9): boolean {
  return chaseOnScreen(cam, dvPoint(xPx, yPx, up), 0, DV_HUD_H, DV_W, DV_H, DV_FAR);
}

/** How far down the hill (px from the skier) the camera shows the course's centre line ahead: the view's reach. */
export function downhillReachPx(cam: ChaseCam, py256: number, xPx = DH_START_X): number {
  const y0 = py256 / 256;
  let reach = 0;
  for (let d = 0; d <= DV_FAR * DV_PX_PER_M; d += 10) {
    const p = project(cam, dvPoint(xPx, y0 + d, 0));
    if (p && p.y >= DV_HUD_H && p.y <= DV_H && p.z <= DV_FAR) reach = d;
  }
  return reach;
}
