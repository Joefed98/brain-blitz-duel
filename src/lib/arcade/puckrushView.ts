/**
 * Puck Rush's camera (display and touch mapping only; never read by the sim). One pinhole camera per field size, low
 * and behind your end, looking down the table to the keeper's goal: the signed mockup's SCENE block (#752,
 * docs/mockups/new-games-dec-2026/src/pages/puckrush.js `camFor`), so the 2D renderer, the 3D view and the overlays
 * all draw through the same numbers, and a touch maps back onto the table through the exact inverse.
 *
 * Frames: the sim's table (x across, y from your end to the goal, PR_U to a table unit); the 3D scene (three.js, y up):
 * table (x, y) at height h is scene (x, h, −y), in table units. Blender's z-up camera (loc, at) becomes scene
 * (loc.x, loc.z, −loc.y). A 36 mm sensor fitted horizontally: the vertical field of view follows the field's aspect.
 */
import { cameraMatrices, project, unproject, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";
import { PR_LIVE, PR_READY, PR_SERVE, PR_SERVE_TICKS, PR_U, prBodyOf, PUCKRUSH_REV_BUILD, PUCKRUSH_REV_STICK, type PrState } from "./puckrush";

export interface PrCamSpec {
  loc: readonly [number, number, number];
  at: readonly [number, number, number];
  lens: number;
}

/** Which camera: the pull-back game's play view, the reveal's, puckRev 3's play view (your whole half, for the stick), or puckRev 4's, as close as the signed picture. */
export type PrCam = "play" | "reveal" | "stick" | "near";
/** The play view of a revision. */
export const prPlayCam = (s: { rev?: number | null }): PrCam => ((s.rev ?? 1) >= PUCKRUSH_REV_BUILD ? "near" : (s.rev ?? 1) >= PUCKRUSH_REV_STICK ? "stick" : "play");
const camOf = (cam: boolean | PrCam): PrCam => (cam === true ? "reveal" : cam === false ? "play" : cam);

/** The mockup's cameras (Blender z up, table units), picked by the field's aspect. */
export function prCamSpec(width: number, height: number, view: boolean | PrCam = false): PrCamSpec {
  const a = width / height;
  const reveal = camOf(view) === "reveal";
  // puckRev 3: higher and further back, so the stick and the thumb behind it stay on the table all over your half.
  if (camOf(view) === "stick") return a < 0.62 ? { loc: [0, -2.6, 2.2], at: [0, -0.32, 0], lens: 55 } : { loc: [0, -2.6, 2.2], at: [0, -0.3, 0], lens: 50 };
  // puckRev 4: the same eye, zoomed in until the hood, the table and its lines are as large as signed.
  if (camOf(view) === "near") return { loc: [0, -2.6, 2.2], at: [0, a < 0.55 ? -0.28 : -0.27, 0], lens: a < 0.55 ? 61.6 : a < 0.62 ? 57.8 : 52.5 };
  if (reveal) return a < 0.72 ? { loc: [0, -2.9, 3.6], at: [0, -0.25, 0], lens: 46 } : { loc: [0, -2.9, 3.6], at: [0, -0.1, 0], lens: 42 };
  if (a < 0.56) return { loc: [0, -2, 1.4], at: [0, -0.33, 0], lens: 50 };
  return { loc: [0, -2.05, 1.4], at: [0, -0.38, 0], lens: 50 };
}

const cache = new Map<string, CameraMatrices>();

/** The camera in the scene's own frame. */
export function prCamPose(width: number, height: number, view: boolean | PrCam = false): CameraPose {
  const c = prCamSpec(width, height, view);
  const fovY = (2 * Math.atan((18 / c.lens) * (height / width)) * 180) / Math.PI;
  const eye: Vec3 = [c.loc[0], c.loc[2], -c.loc[1]];
  const target: Vec3 = [c.at[0], c.at[2], -c.at[1]];
  return { eye, target, up: [0, 1, 0], fovY, near: 0.05, far: 40 };
}

/** The camera's matrices for a field of `width` × `height` CSS px. */
export function prCamera(width: number, height: number, view: boolean | PrCam = false): CameraMatrices {
  const key = `${width}x${height}:${camOf(view)}`;
  let cam = cache.get(key);
  if (!cam) {
    cam = cameraMatrices(prCamPose(width, height, view), width, height);
    if (cache.size > 32) cache.clear();
    cache.set(key, cam);
  }
  return cam;
}

/** A table point (table units) at height h → screen px. */
export function prAt(cam: CameraMatrices, tx: number, ty: number, h = 0): { x: number; y: number } {
  const p = project(cam, [tx, h, -ty]);
  return { x: p.x, y: p.y };
}

/** A sim point (sim units) at height h (table units) → screen px. */
export function prAtSim(cam: CameraMatrices, x: number, y: number, h = 0): { x: number; y: number } {
  return prAt(cam, x / PR_U, y / PR_U, h);
}

/** Pixels per table unit across, at a table point (for sizing round things drawn flat on the table). */
export function prScaleAt(cam: CameraMatrices, tx: number, ty: number, h = 0): number {
  const a = prAt(cam, tx - 0.05, ty, h);
  const b = prAt(cam, tx + 0.05, ty, h);
  return Math.hypot(b.x - a.x, b.y - a.y) / 0.1;
}

/** A screen point → the table point under it (table units, on the surface), or null above the horizon. */
export function prTableAt(cam: CameraMatrices, sx: number, sy: number): { tx: number; ty: number } | null {
  const p = unproject(cam, sx, sy, 0);
  return p ? { tx: p[0], ty: -p[2] } : null;
}

/** How far ahead of the thumb the stick sits (table units), so the thumb never covers it; a mouse holds it by its centre. */
export const PR_STICK_AHEAD = 0.2;

/** puckRev 3's touch mapping: the table point (sim units) the stick should go to for a finger or mouse at a screen point. */
export function prStickTarget(width: number, height: number, sx: number, sy: number, mouse: boolean, rev: number = PUCKRUSH_REV_STICK): { a: number; b: number } | null {
  const p = prTableAt(prCamera(width, height, prPlayCam({ rev })), sx, sy);
  if (!p) return null;
  const { stickX, stickLow, stickHigh } = prBodyOf({ rev });
  const x = Math.max(-stickX, Math.min(stickX, Math.round(p.tx * PR_U)));
  const y = Math.max(stickLow, Math.min(stickHigh, Math.round((p.ty + (mouse ? 0 : PR_STICK_AHEAD)) * PR_U)));
  return { a: x, b: y };
}

/** A circle on the table (centre, radius in table units, height h) as screen points (for outlines and rings). */
export function prRing(cam: CameraMatrices, tx: number, ty: number, r: number, h = 0, n = 40): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(prAt(cam, tx + r * Math.cos(a), ty + r * Math.sin(a), h));
  }
  return out;
}

/** The bar's clock as it is drawn: the sim's while a puck is in play; on puckRev 3 it glides on through the show, and into
 *  its start as the next puck comes down. */
export function prBarClock(s: PrState): number {
  if (s.phase === PR_LIVE || s.phase === PR_READY) return s.tick - s.readyTick;
  if (s.rev < PUCKRUSH_REV_STICK) return 0;
  return s.phase === PR_SERVE ? Math.min(0, s.tick - s.phaseTick - PR_SERVE_TICKS) : s.tick - s.readyTick;
}
/** How high the puck is off the table (table units): puckRev 3 drops each serve onto its spot. */
export function prPuckLift(s: PrState): number {
  if (s.rev < PUCKRUSH_REV_STICK || s.phase !== PR_SERVE) return 0;
  const k = Math.min(1, (s.tick - s.phaseTick) / PR_SERVE_TICKS);
  return 0.5 * (1 - k * k);
}
