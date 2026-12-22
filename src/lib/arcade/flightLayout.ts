/**
 * Flightpath's comeback (bullRev 10): the one camera that draws the meadow range (display and input mapping only; never
 * read by the sim). Three-free, so the 2D renderer, the 3D view and the checks use exactly the same numbers: the face,
 * the hoop and every arrow are the sim's own points projected through this camera (CLAUDE.md rule 3).
 *
 * Scene units are the sim's centimetres: x across (right +), y up (height above the grass), z toward the camera (the
 * range runs along scene −z; the shooting line at z 0, the face at −FP_D or −FP_D_FAR).
 */
import { cameraMatrices, project, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";
import { FP_CH, FP_D } from "./flight10";

/**
 * The range is drawn shortened along its length (display only): an 18 m range seen whole at phone size would leave the
 * face a speck or the deck a sliver, so the scene's z is the sim's range times FP_Z_SCALE while across and up stay true.
 * Every sim point (the face, the hoop, the arrow's tip) goes through the same map, so the bounds rule holds: the face is
 * still a plane at its range and the hoop at its own, and an arrow is drawn where it meets each.
 */
export const FP_Z_SCALE = 0.16;

/** A range point (x across, z along the range from the line) at height h (cm) as a scene point. */
export function fpScene(x: number, z: number, h: number): Vec3 {
  return [x, h, -z * FP_Z_SCALE];
}

/** The frame the camera was fitted in (the gallery's 390 × 688 world box) and its vertical field there. */
export const FP_FIT_ASPECT = 390 / 688;
export const FP_FOV = 64;
/**
 * Over the archer's shoulder and a little above, fitted to the signed gallery's frame 02: the face's centre a little
 * under the middle of the world at about 70 px across its 60 cm (the design's "at least as large as these pictures"),
 * the tree line above it and the far end of the deck along the bottom.
 */
export const FP_EYE_AT: Vec3 = [0, 200, 180];
export const FP_TARGET: Vec3 = [0, 90, -FP_D * FP_Z_SCALE];

export function fpPose(width: number, height: number): CameraPose {
  // A narrower box keeps the fitted frame's width and sees more above and below.
  const aspect = width / height;
  const half = Math.tan((FP_FOV * Math.PI) / 360) * FP_FIT_ASPECT;
  const fovY = aspect >= FP_FIT_ASPECT ? FP_FOV : (Math.atan(half / aspect) * 360) / Math.PI;
  return { eye: FP_EYE_AT, target: FP_TARGET, up: [0, 1, 0], fovY, near: 30, far: 20000 };
}

const cams = new Map<string, CameraMatrices>();

/** The camera's matrices for a world box of `width` × `height` px (cached per size). */
export function fpCamera(width: number, height: number): CameraMatrices {
  const key = `${Math.round(width)}x${Math.round(height)}`;
  let c = cams.get(key);
  if (!c) {
    c = cameraMatrices(fpPose(width, height), width, height);
    if (cams.size > 16) cams.clear();
    cams.set(key, c);
  }
  return c;
}

export function fpScreen(cam: CameraMatrices, p: Vec3): { x: number; y: number } {
  const s = project(cam, p);
  return { x: s.x, y: s.y };
}

/** Screen px a length `r` (cm, across) subtends at scene point p (round things: the face's rings, the hoop). */
export function fpPx(cam: CameraMatrices, p: Vec3, r: number): number {
  const a = project(cam, p);
  const b = project(cam, [p[0] + r, p[1], p[2]]);
  return Math.abs(b.x - a.x);
}

/** The face's centre at rest on the standard range (the coach and the pointer's reference). */
export function fpFaceCentre(cam: CameraMatrices, d = FP_D): { x: number; y: number } {
  return fpScreen(cam, fpScene(0, d, FP_CH));
}

/** The draw: finger px pulled down for a full draw (scaled with the world's height). */
export function fpDrawPx(height: number): number {
  return Math.max(90, Math.round(height * 0.2));
}

/** The aim: quarter centimetres on the face for each finger px once the bow is drawn (finer than the face's own scale). */
export const FP_AIM_GAIN = 1.6;
/** Finger px the aim ignores (a still finger's tremor does not reset the breath). */
export const FP_AIM_DEADZONE = 3;
