/**
 * Rally's court as the Retro redesign draws it (rallyRev 16, 18 Dec 2026; Joe's gallery #711, signed 14 Dec 2026;
 * display only, never read by the sim). Pure arithmetic with no three.js import: the 2D renderer
 * (rallyCourt.renderer.ts), the 3D view (lib/three/games/rally3d.ts) and the bounds check (three-rally-check) all
 * project through these numbers, so what is drawn and what collides are the same.
 *
 * The camera: a tilt-shift view of the court. The eye stands behind and above the near edge and looks straight down the
 * court (its image plane upright, so walls and posts stay upright on screen), with the frustum shifted down onto the
 * court. That is a true pinhole camera with square pixels, so a ball is drawn round. It is fitted to the arena's box
 * (the slot's own size; the box fills the screen to the controls, edge to edge):
 *
 *  - the paddle's line spans the box exactly, so the finger's world x (the box's width mapped to the court's, the
 *    stage's mapping, unchanged) is the paddle's drawn x;
 *  - the far end is RALLY_COURT_FAR_SHARE of the paddle line's width (the mockup's 0.87): the eye's distance from the
 *    near edge is the court's length over RALLY_COURT_DEPTH;
 *  - the far wall's foot sits RALLY_COURT_FAR_Y of the box's height down (under the HUD chips and the standing far
 *    wall) and the near edge RALLY_COURT_NEAR_GAP px above the box's foot; the eye's height is what puts them there.
 *
 * Scene frame (three.js's, y up): a court point (x, y) in sim px is scene (x, 0, y); a height h above the court is
 * scene y = h. The view world is the box in CSS px (x right, y down).
 */
import { invert, mul, type CameraMatrices, type Mat4 } from "@/lib/three/projection";
import { RALLY_HUD_H, RALLY_PADDLE_LIFT, RALLY_WALL } from "./rally";

/** The perspective's strength: the far end's width is 1 / (1 + DEPTH) of the near edge's (the mockup's 0.15). */
export const RALLY_COURT_DEPTH = 0.15;
/** The far end's width over the paddle line's, as drawn. */
export const RALLY_COURT_FAR_SHARE = 1 / (1 + RALLY_COURT_DEPTH);
/** Where the far wall's foot sits, as a share of the box's height from its top (the mockup's 102 of 776). */
export const RALLY_COURT_FAR_Y = 0.13;
/** The near edge's gap above the box's foot, px (the mockup's front bulbs). */
export const RALLY_COURT_NEAR_GAP = 10;
/** The standing far wall's height, sim px (its pink pads are painted on it). */
export const RALLY_FAR_WALL_H = 52;
/** The side rails' height, sim px. */
export const RALLY_RAIL_H = 10;
/** The paddle's height above the court, sim px (a capsule its own depth tall). */
export const RALLY_PADDLE_LIFT_3D = 6;

export interface RallyCourtCam {
  /** The court's width and length (sim px): the far wall's foot at `yF`, the near edge at `yN`. */
  W: number;
  yF: number;
  yN: number;
  /** The box, CSS px. */
  bw: number;
  bh: number;
  /** Focal length (px), the eye's distance behind the near edge and its height (sim px), the horizon's screen y. */
  f: number;
  D0: number;
  Hc: number;
  horizon: number;
}

/** The court's camera for a world `W` × `worldH` (sim px) shown in a box `bw` × `bh` (CSS px). */
export function rallyCourtCam(W: number, worldH: number, bw: number, bh: number): RallyCourtCam {
  const yF = RALLY_HUD_H + RALLY_WALL;
  const yN = worldH;
  const L = yN - yF;
  const D0 = L / RALLY_COURT_DEPTH;
  const paddleY = worldH - RALLY_PADDLE_LIFT;
  // The paddle's line (its top edge) spans the box: f / D(paddle) = bw / W.
  const f = (bw / W) * (D0 + (yN - paddleY));
  const farS = bh * RALLY_COURT_FAR_Y;
  const nearS = bh - RALLY_COURT_NEAR_GAP;
  const Hc = (nearS - farS) / (f * (1 / D0 - 1 / (D0 + L)));
  const horizon = nearS - (f * Hc) / D0;
  return { W, yF, yN, bw, bh, f, D0, Hc, horizon };
}

/** A court point (sim px) at height `h` → the box (CSS px), with `s` the px per sim px at that depth. */
export function courtAt(cam: RallyCourtCam, x: number, y: number, h = 0): { x: number; y: number; s: number } {
  const D = cam.D0 + (cam.yN - y);
  const s = cam.f / D;
  return { x: cam.bw / 2 + (x - cam.W / 2) * s, y: cam.horizon + (cam.Hc - h) * s, s };
}

/** A box x on the paddle's line → the court's x (the finger's mapping: exactly the box's width over the court's). */
export function courtXAtPaddle(cam: RallyCourtCam, boxX: number): number {
  return (boxX / cam.bw) * cam.W;
}

/** The camera's matrices (projection.ts's form, for host.setCamera), from the same numbers. */
export function rallyCourtMatrices(cam: RallyCourtCam): CameraMatrices {
  const near = 50;
  const far = (cam.D0 + (cam.yN - cam.yF)) * 4;
  const eye: [number, number, number] = [cam.W / 2, cam.Hc, cam.yN + cam.D0];
  const view = new Float64Array(16);
  view[0] = view[5] = view[10] = view[15] = 1;
  view[12] = -eye[0];
  view[13] = -eye[1];
  view[14] = -eye[2];
  // Off-axis: x centred; y shifted so the horizon lands at its screen y. A view-space point (x', y', z') with D = −z'
  // lands at (bw/2 + f x'/D, horizon − f y'/D).
  const proj = new Float64Array(16);
  proj[0] = (2 * cam.f) / cam.bw;
  proj[5] = (2 * cam.f) / cam.bh;
  proj[9] = (2 * cam.horizon) / cam.bh - 1;
  proj[10] = -(far + near) / (far - near);
  proj[11] = -1;
  proj[14] = (-2 * far * near) / (far - near);
  const viewProj = mul(proj as Mat4, view as Mat4);
  return {
    view,
    proj,
    viewProj,
    invViewProj: invert(viewProj),
    width: cam.bw,
    height: cam.bh,
    pose: { eye, target: [cam.W / 2, cam.Hc, cam.yF], up: [0, 1, 0], fovY: (2 * Math.atan(cam.bh / 2 / cam.f) * 180) / Math.PI, near, far },
  };
}
