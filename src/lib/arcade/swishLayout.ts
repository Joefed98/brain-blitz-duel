/**
 * Swish's comeback (binRev 10): the one camera that draws the boardwalk booth (display and input mapping only; never
 * read by the sim). Three-free, so the 2D renderer, the drag mapping, the 3D view and the checks use exactly the same
 * numbers: the 2D fallback draws the same picture as the 3D view, the pointer maps the same way under both, and every
 * drawn item, the bucket and the ball are the sim's own shapes projected through this camera (CLAUDE.md rule 3).
 *
 * Scene units are the sim's px: x across (right +), y up (the sim's height), z toward the camera (the sim's deck z is
 * scene −z). The ball leaves the hand at deck (0, 0); the bucket stands 240–290 px up the deck; the rail at SW_RAIL_Z.
 */
import { cameraMatrices, project, unproject, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";
import { SW_G, SW_H0, SW_RIM_H, SW_V_MAX, SW_VH0, SW_VZ_MIN } from "./swish10";

/** A deck point (x across, z up the deck) at height h (sim px) as a scene point. */
export function swScene(x: number, z: number, h = 0): Vec3 {
  return [x, h, -z];
}

/** The frame the camera was fitted in (the gallery's 390 × 680 world box) and its vertical field there. */
export const SW_FIT_ASPECT = 390 / 680;
export const SW_FOV = 48.2;
/**
 * Fitted to the signed gallery's frame 02 (swish10-check's composition line): the horizon, the bucket's rim and the ball
 * where the gallery has them, with the field a little wider than the gallery's so items beside the bucket stay in frame.
 */
export const SW_EYE: Vec3 = [0, 114.5, 156];
export const SW_TARGET: Vec3 = [0, 55.7, -340.5];

export function swPose(width: number, height: number): CameraPose {
  // A narrower box keeps the fitted frame's width and sees more above and below.
  const aspect = width / height;
  const half = Math.tan((SW_FOV * Math.PI) / 360) * SW_FIT_ASPECT;
  const fovY = aspect >= SW_FIT_ASPECT ? SW_FOV : (Math.atan(half / aspect) * 360) / Math.PI;
  return { eye: SW_EYE, target: SW_TARGET, up: [0, 1, 0], fovY, near: 20, far: 6000 };
}

const cams = new Map<string, CameraMatrices>();

/** The camera's matrices for a world box of `width` × `height` px (cached per size). */
export function swCamera(width: number, height: number): CameraMatrices {
  const key = `${Math.round(width)}x${Math.round(height)}`;
  let c = cams.get(key);
  if (!c) {
    c = cameraMatrices(swPose(width, height), width, height);
    if (cams.size > 16) cams.clear();
    cams.set(key, c);
  }
  return c;
}

export function swScreen(cam: CameraMatrices, p: Vec3): { x: number; y: number } {
  const s = project(cam, p);
  return { x: s.x, y: s.y };
}

/** Screen px a length `r` subtends at scene point p (for round things: the ball, rims). */
export function swPx(cam: CameraMatrices, p: Vec3, r: number): number {
  const a = project(cam, p);
  const b = project(cam, [p[0] + r, p[1], p[2]]);
  return Math.abs(b.x - a.x);
}

/** The deck point under a screen point at height h, or null above the horizon. */
export function swDeckAt(cam: CameraMatrices, x: number, y: number, h = 0): { x: number; z: number } | null {
  const p = unproject(cam, x, y, h);
  return p ? { x: p[0], z: -p[2] } : null;
}

/** Ticks from the hand to the rim's height coming down (no items): the drag aims where the ball comes down. */
export const SW_RIM_TICKS = (() => {
  let h = SW_H0 * 256;
  let vh = SW_VH0;
  for (let t = 1; t < 1000; t++) {
    vh -= SW_G;
    h += vh;
    if (vh < 0 && h < SW_RIM_H * 256) return t;
  }
  return 72;
})();

/** How far the aim point moves for each px dragged back (the drag is the throw reversed). */
export const SW_DRAG_GAIN = 1.7;

/**
 * The drag's throw: the point opposite the drag (from the ball's screen point, the drag reversed and scaled) read on the
 * deck at the rim's height is where the ball comes down; the pace on the deck reaches it in SW_RIM_TICKS. Integers in
 * the sim's ranges, or null for a drag that aims nowhere (behind, or above the horizon).
 */
export function swDragThrow(cam: CameraMatrices, ball: { x: number; y: number }, dx: number, dy: number): { vx: number; vz: number } | null {
  if (dy < 6) return null;
  // Past the horizon the aim stays just under it (the fastest throw straight on).
  const horizon = swScreen(cam, swScene(0, 60000, SW_EYE[1])).y;
  const at = swDeckAt(cam, ball.x - dx * SW_DRAG_GAIN, Math.max(horizon + 8, ball.y - dy * SW_DRAG_GAIN), SW_RIM_H);
  if (!at || at.z <= 0) return null;
  let vx = Math.round((at.x * 256) / SW_RIM_TICKS);
  let vz = Math.round((at.z * 256) / SW_RIM_TICKS);
  const m = Math.max(Math.abs(vx) / SW_V_MAX, vz / SW_V_MAX, 1);
  vx = Math.round(vx / m);
  vz = Math.max(SW_VZ_MIN, Math.round(vz / m));
  return { vx, vz };
}
