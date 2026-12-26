/**
 * Downhill's 3D layout (Sports, Dec 2026; display only, never read by the sim). Pure arithmetic with no three.js import:
 * where the sim's course stands in the 3D scene (metres, Joe's signed-off gallery #724), the chase camera and the
 * finishes' cameras, and every drawn size that must match a collision bound. The view (downhill3d.ts) places its meshes
 * from this, and three-downhill-check projects the same numbers to prove the bounds rule (CLAUDE.md rule 3).
 *
 * Frames: the sim is world px (x across the hill, y down it; 20 px a metre, the first half's chase view). The scene is
 * metres, three.js's y up: a point x across from the course's middle, s metres down the hill and h above the snow is
 * (x, −0.3 s + h, −s), the gallery's P(x, s, h). The course's middle is the sim's start line (DH_START_X).
 *
 * Collision, from the sim (downhill.ts): the skier is a disc of DH_SKIER_R on the snow; each gate side is solid from its
 * inner pole out along its panel to the outer pole (DH_PANEL_W), DH_POLE_R thick; a gold flag is taken within
 * DH_GOLD_R + DH_SKIER_R of its place; the snow fences hold the skier's centre DH_SKIER_R inside them. So the poles are
 * drawn DH_POLE_R thick, the outer pole stands DH_PANEL_W out, the gold flag's pole and pennant span its pickup disc,
 * and the netting stands on the sim's fence line.
 */
import {
  downhillBeat,
  DH_BEAT,
  DH_FENCE_L,
  DH_FENCE_R,
  DH_FINISH_AFTER,
  DH_GOLD_R,
  DH_PANEL_W,
  DH_POLE_R,
  DH_SKIER_R,
  DH_START_X,
  DH_W,
  type DownhillState,
} from "@/lib/arcade/downhill";
import { DV3_CAM, DV_FLAT, dv3Tip, dvFences, type DvHill } from "@/lib/arcade/downhillView";
import type { CameraPose, Vec3 } from "../projection";

/** World px a metre (the first half's chase view, downhillView.ts). */
export const DH3D_PX_PER_M = 20;
/** The hill's fall: 0.3 m down for each metre along (16.7°). */
export const DH3D_SLOPE = 0.3;

export const dh3dX = (xPx: number): number => (xPx - DH_START_X) / DH3D_PX_PER_M;
export const dh3dS = (yPx: number): number => yPx / DH3D_PX_PER_M;
/** The gallery's P(x, s, h), on a hill (downhillRev 3's changes slope; the first two stamps' is DV_FLAT). */
export const dh3dP = (x: number, s: number, h = 0, hill: DvHill = DV_FLAT): [number, number, number] => [x, hill.y(s) + h, -s];

/** A stamp's widths (m): the netting on the sim's fence line, the groomed piste inside it and the arch outside it. */
export interface Dh3dWidths {
  fence: number;
  piste: number;
  arch: number;
}
export function dh3dWidths(rev: number): Dh3dWidths {
  const fence = dvFences(rev)[1];
  return { fence, piste: fence - 0.6, arch: fence + 1.1 };
}

/** Drawn sizes in metres, each from the sim's (CLAUDE.md rule 3). */
export const DH3D = {
  /** A pole's radius: the sim's (DH_POLE_R, 0.05 m). */
  poleR: DH_POLE_R / DH3D_PX_PER_M,
  poleH: 1.85,
  /** The outer pole stands this far out from the inner one: the sim's solid span (DH_PANEL_W, 0.8 m). */
  panelW: DH_PANEL_W / DH3D_PX_PER_M,
  /** The cloth panel between the poles: its bottom and top above the snow (the gallery's 0.62 m tall at 1.38 m). */
  panelLo: 1.07,
  panelHi: 1.69,
  /** The gold flag's pickup radius (DH_GOLD_R, 0.35 m): its pole stands at −r and its pennant reaches +r. */
  goldR: DH_GOLD_R / DH3D_PX_PER_M,
  goldPoleR: 0.025,
  goldH: 1.6,
  /** The skier's disc (DH_SKIER_R, 0.4 m): Captain Joulz's widest point standing (his gloves) is this far out. */
  skierR: DH_SKIER_R / DH3D_PX_PER_M,
  /** The netting stands on the sim's fence line (the skier's centre's limit less his radius). */
  fenceL: dh3dX(DH_FENCE_L - DH_SKIER_R),
  fenceR: dh3dX(DH_FENCE_R + DH_SKIER_R),
  netH: 2.1,
  /** The groomed piste's edge, 0.6 m inside the netting (the gallery's spacing). */
  pisteHalf: dh3dX(DH_FENCE_R + DH_SKIER_R) - 0.6,
  /** The finish arch: its feet just outside the netting, 9.2 m tall. */
  archW: dh3dX(DH_FENCE_R + DH_SKIER_R) + 1.1,
  archH: 9.2,
  /** The world's half-width (the sim's 390 px: the scenery outside it is the view carried on). */
  worldHalf: DH_W / 2 / DH3D_PX_PER_M,
} as const;

/** The finish's distance down the hill (m) for a course: the sim's finish line. */
export const dh3dFinishS = (finishPx: number): number => dh3dS(finishPx);
export const DH3D_FINISH_AFTER_M = DH_FINISH_AFTER / DH3D_PX_PER_M;

/* ================================ Cameras ================================ */

/** The play camera (the gallery's): back and up from him, looking 17 m ahead, fov 58° (+6° on tall phones). */
export const DH3D_CAM = {
  back: 12.5,
  /** Tucked: the camera comes in (he is smaller folded up), the lens widens. */
  backTuck: 8.6,
  /** A pole push: the camera comes in a little while he stands to push. */
  backPush: 10.5,
  up: 5.4,
  ahead: 17,
  fov: 58,
  fovTuck: 68,
  fovPushPulse: 4,
  fovTall: 6,
  /** Aspect (width ÷ height) under which a phone counts as tall. */
  tallAspect: 0.5,
  /** The camera's turn with his heading (the gallery's 0.55). */
  headingK: 0.55,
  near: 0.1,
  far: 1400,
} as const;

/**
 * downhillRev 3's play camera (the signed drawing, sports direction-fix/downhill, 23 Dec 2026): the 2D view's own
 * (DV3_CAM, dv3Tip), so both show the snow line in the top quarter and the slope ahead across the middle. A tuck brings
 * it in and widens the lens a little, a push gives the lens a small kick; the tip follows the lens, so neither moves the
 * snow line.
 */
export const DH3D_CAM3 = { backTuck: 5.2, upTuck: 5.3, fovTuck: 5, fovPush: 3 } as const;
const fovOf = (focal: number): number => (2 * Math.atan(DV3_CAM.cy / focal) * 180) / Math.PI;
function dh3dPlayPose3(x: number, s: number, h: number, ease: DownhillCamEase, hill: DvHill): CameraPose {
  const back = DV3_CAM.back + (DH3D_CAM3.backTuck - DV3_CAM.back) * ease.tuck;
  const up = DV3_CAM.up + (DH3D_CAM3.upTuck - DV3_CAM.up) * ease.tuck;
  const fov = fovOf(DV3_CAM.focal) + DH3D_CAM3.fovTuck * ease.tuck + DH3D_CAM3.fovPush * ease.push;
  const t = dv3Tip(s, back, up, DV3_CAM.cy / Math.tan((fov * Math.PI) / 360), hill);
  const hc = h * DH3D_CAM.headingK;
  const ahead = DH3D_CAM.ahead;
  const ex = x - Math.sin(hc) * back * 0.9;
  return { eye: [ex, t.eye, back - s], target: [x + Math.sin(hc) * 7, t.eye - Math.tan(t.tip) * (back + ahead), -(s + ahead)], up: [0, 1, 0], fovY: fov, near: DH3D_CAM.near, far: DH3D_CAM.far };
}

/** The display memory a view keeps for the camera (eased with real time, never read by the sim). */
export interface DownhillCamEase {
  /** 0 … 1: how tucked the camera is. */
  tuck: number;
  /** 0 … 1: the push pulse (1 at a push, decaying). */
  push: number;
}

/** His heading (radians, + to his right) from the sim's speeds. */
export function dh3dHeading(vx: number, vy: number): number {
  return vy > 0 ? Math.atan2(vx, vy) : 0;
}

/** The play camera's pose for a skier at (x, s) metres with heading h, from the eased tuck and push, at an aspect. */
export function dh3dPlayPose(x: number, s: number, h: number, ease: DownhillCamEase, aspect: number, hill: DvHill = DV_FLAT): CameraPose {
  if (hill !== DV_FLAT) return dh3dPlayPose3(x, s, h, ease, hill);
  const back = DH3D_CAM.back + (DH3D_CAM.backTuck - DH3D_CAM.back) * ease.tuck + (DH3D_CAM.backPush - DH3D_CAM.back) * ease.push * (1 - ease.tuck);
  let fov = DH3D_CAM.fov + (DH3D_CAM.fovTuck - DH3D_CAM.fov) * ease.tuck + DH3D_CAM.fovPushPulse * ease.push;
  if (aspect < DH3D_CAM.tallAspect) fov += DH3D_CAM.fovTall;
  const hc = h * DH3D_CAM.headingK;
  const eye = dh3dP(x - Math.sin(hc) * back * 0.9, s - back, DH3D_CAM.up, hill);
  const target = dh3dP(x + Math.sin(hc) * 7, s + DH3D_CAM.ahead, 0, hill);
  return { eye, target, up: [0, 1, 0], fovY: fov, near: DH3D_CAM.near, far: DH3D_CAM.far };
}

/** Round 5's win: he stops WIN_STOP m past the arch, WIN_SIDE m to the side; the camera stands WIN_CAM_D m below him. */
export const DH3D_WIN = { stop: 13, side: 2.0, camD: 6, camH: 8, tau: 13 / 18 } as const;

/** The win camera: on the slope below the finish looking back up the hill, the arch just filling the width. */
export function dh3dWinPose(finishS: number, aspect: number, hill: DvHill = DV_FLAT): CameraPose {
  const eye = dh3dP(0, finishS + DH3D_WIN.stop + DH3D_WIN.camD, DH3D_WIN.camH, hill);
  const target = dh3dP(0, finishS, aspect < 0.55 ? -2 : 0, hill);
  const fov = (2 * Math.atan(0.6 / aspect) * 180) / Math.PI;
  return { eye, target, up: [0, 1, 0], fovY: fov, near: DH3D_CAM.near, far: DH3D_CAM.far };
}

/** The loss camera, k (0 … 1) of the way from the play camera to low behind him. */
export function dh3dLossPose(play: CameraPose, x: number, s: number, k: number, aspect: number, hill: DvHill = DV_FLAT): CameraPose {
  const tall = aspect < 0.55;
  const toEye = dh3dP(x - 0.6, s - (tall ? 4.6 : 5.6), 2.8, hill);
  const toAt = dh3dP(x, s + 14, tall ? 3.8 : 2.4, hill);
  const lerp3 = (a: Vec3, b: Vec3): [number, number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  return { ...play, eye: lerp3(play.eye, toEye), target: lerp3(play.target, toAt) };
}

/** The reveal's picture: the course from high above the start, looking down it (the gallery's reveal). */
export function dh3dRevealPose(finishS: number, hill: DvHill = DV_FLAT): CameraPose {
  return { eye: dh3dP(0, -62 * (finishS / 389), 70 * (finishS / 389), hill), target: dh3dP(0, finishS * 0.5, 0, hill), up: [0, 1, 0], fovY: 46, near: 0.5, far: 4000 };
}

/* ================================ The finishes (display timelines) ================================ */

export const smoothK = (k: number): number => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
export const easeK = (t: number, a: number, b: number): number => smoothK((t - a) / (b - a));

/** His speed down the hill in m/s from the sim's (1/256 px a tick, 60 ticks a second). */
export const dh3dMps = (vy: number): number => (vy / 256) * 60 / DH3D_PX_PER_M;

/** After the finish line (t seconds since he crossed it at x, speed v m/s): where he is through the hockey stop. */
export function dh3dWinPlace(finishS: number, x0: number, v0: number, t: number): { x: number; s: number; v: number } {
  const tau = Math.max(0.3, DH3D_WIN.stop / Math.max(6, v0));
  const s = finishS + DH3D_WIN.stop * (1 - Math.exp(-t / tau));
  const k = easeK(s, finishS, finishS + DH3D_WIN.stop);
  const side = x0 >= 0 ? DH3D_WIN.side : -DH3D_WIN.side;
  return { x: x0 * (1 - k) + side * k, s, v: v0 * Math.exp(-t / tau) };
}

/** After the buzzer (t seconds): he stands up and snowploughs to a stop from speed v0. */
export function dh3dLossPlace(s0: number, x0: number, v0: number, t: number): { x: number; s: number; v: number } {
  return { x: x0, s: s0 + v0 * 0.9 * (1 - Math.exp(-t / 0.9)), v: v0 * Math.exp(-t / 0.9) };
}

/* ================================ The pole push's rings ================================ */

/**
 * The rhythm rings round his boots while the skis run flat (the sim's beat: downhillBeat): the approach ring closes on
 * the gold target ring, meeting it on each beat. Returns the approach ring's scale (2.6 far … 1 at the beat), or null
 * when the skis aren't flat (no push counts then).
 */
export function dh3dRing(state: Pick<DownhillState, "flat">): { scale: number; off: number } | null {
  if (state.flat <= 0) return null;
  const { off } = downhillBeat(state.flat);
  // Ticks to the next meeting (off ≤ 0: this beat's; just past it, the next one's), the ring closing over a beat.
  const toNext = off <= 0 ? -off : DH_BEAT - off;
  return { scale: 1 + 1.6 * Math.min(1, toNext / DH_BEAT), off };
}

/* ================================ Collision bounds (the check's measure) ================================ */

export interface Dh3dPiece {
  kind: "pole" | "gold" | "skier";
  /** The collision bound: a prism over a footprint (x0 … x1 across, s0 … s1 down the hill, metres), h tall. */
  bound: { x0: number; x1: number; s0: number; s1: number; h: number };
}

/** A gate side's bound: its solid span from the inner pole out along the panel, DH_POLE_R thick all round. */
export function dh3dGateSide(innerPx: number, out: -1 | 1, gateYPx: number): Dh3dPiece {
  const r = DH3D.poleR;
  const xi = dh3dX(innerPx);
  const xo = xi + out * DH3D.panelW;
  const s = dh3dS(gateYPx);
  return { kind: "pole", bound: { x0: Math.min(xi, xo) - r, x1: Math.max(xi, xo) + r, s0: s - r, s1: s + r, h: DH3D.poleH } };
}

/** A gold flag's bound: its pickup disc's square, as tall as the flag. */
export function dh3dGoldPiece(xPx: number, yPx: number): Dh3dPiece {
  const r = DH3D.goldR;
  const x = dh3dX(xPx);
  const s = dh3dS(yPx);
  return { kind: "gold", bound: { x0: x - r, x1: x + r, s0: s - r, s1: s + r, h: DH3D.goldH } };
}
