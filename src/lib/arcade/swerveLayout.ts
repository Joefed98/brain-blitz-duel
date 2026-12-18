/**
 * Swerve's comeback (swerveRev 2): the one chase camera that draws the rock field (display and input mapping only; never
 * read by the sim). Three-free, so the 2D renderer, the 3D view and the checks use exactly the same numbers: every rock,
 * shard cloud, bolt and the ship are the sim's own points projected through this camera (CLAUDE.md rule 3).
 *
 * Scene units are the sim's units: x across (right +), y up, z toward the camera. The ship flies at scene z 0; a rock
 * `d` units ahead of it along the track stands at scene z −d × SV_Z_SCALE (the track is drawn shortened, display only:
 * two seconds of field seen whole at phone size would leave the far rocks specks). Across and up stay true, so a rock
 * passing the ship is drawn at its true radius exactly where it touches (or misses) the ship's circle.
 */
import { cameraMatrices, project, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";

/** The track's shortening (scene z for each unit along the track). */
export const SV_Z_SCALE = 0.3;
/** How far ahead (u along the track) the field is drawn: two seconds of flight. */
export const SV_SEE = 1440;

/** The frame the camera was fitted in (the gallery's 390 × 688 world box) and its vertical field there. */
export const SV_FIT_ASPECT = 390 / 688;
export const SV_FOV = 64;
/** How much of the ship's move the camera follows (the rest moves the ship on screen). */
export const SV_FOLLOW = 0.75;
/** The eye behind and above the ship, and the point it looks at ahead (scene units, relative to the followed point). */
export const SV_EYE_BACK = 72;
export const SV_EYE_UP = 22;
export const SV_LOOK_AHEAD = 300;
export const SV_LOOK_UP = 16;

/** A sim point (x, y in u across and up; `ahead` u along the track beyond the ship) as a scene point. */
export function svScene(x: number, y: number, ahead: number): Vec3 {
  return [x, y, -ahead * SV_Z_SCALE];
}

export function svPose(width: number, height: number, shipX: number, shipY: number): CameraPose {
  const aspect = width / height;
  const half = Math.tan((SV_FOV * Math.PI) / 360) * SV_FIT_ASPECT;
  const fovY = aspect >= SV_FIT_ASPECT ? SV_FOV : (Math.atan(half / aspect) * 360) / Math.PI;
  const fx = shipX * SV_FOLLOW;
  const fy = shipY * SV_FOLLOW;
  return { eye: [fx, fy + SV_EYE_UP, SV_EYE_BACK], target: [fx, fy + SV_LOOK_UP, -SV_LOOK_AHEAD], up: [0, 1, 0], fovY, near: 4, far: 4000 };
}

const cams = new Map<string, CameraMatrices>();

/** The camera for a world box of `width` × `height` px with the ship at (shipX, shipY) u (cached per size and place). */
export function svCamera(width: number, height: number, shipX: number, shipY: number): CameraMatrices {
  const key = `${Math.round(width)}x${Math.round(height)}:${Math.round(shipX * 4)}:${Math.round(shipY * 4)}`;
  let c = cams.get(key);
  if (!c) {
    c = cameraMatrices(svPose(width, height, shipX, shipY), width, height);
    if (cams.size > 64) cams.clear();
    cams.set(key, c);
  }
  return c;
}

export function svScreen(cam: CameraMatrices, p: Vec3): { x: number; y: number; depth: number } {
  return project(cam, p);
}

/** Screen px a length `r` (u, across) subtends at scene point p (a rock's radius, the ship's circle). */
export function svPx(cam: CameraMatrices, p: Vec3, r: number): number {
  const a = project(cam, p);
  const b = project(cam, [p[0] + r, p[1], p[2]]);
  return Math.abs(b.x - a.x);
}

/** The drag: units of steering for each finger px (relative drag; about two thirds of the box for a 160 px sweep). */
export const SV_DRAG_GAIN = 0.9;
/** Finger px the drag ignores between sends (a still thumb's tremor sends nothing). */
export const SV_DRAG_DEADZONE = 2;
/** The keys: units each arrow press moves the steering target. */
export const SV_KEY_STEP = 14;
