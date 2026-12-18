/**
 * Cue Ball's 3D layout (the signed redesign, gallery #715 round 3, Dec 2026; poolRev 6; display only, no three.js
 * import, so three-pool-check projects the same numbers the view draws with).
 *
 * Scene units are metres, the gallery's (docs/mockups/sports-gallery/src/cueScene.js): the cloth between the cushions
 * is the gallery's 1.27 m across, so a world px is POOL3D_M (3.9 mm) and the sim's 8 px ball is 3.1 cm. The cloth lies
 * on y = 0, centred on the scene's origin: scene x = (world x − the cloth's middle) × POOL3D_M, scene z = (world y − the
 * cloth's middle) × POOL3D_M, so the player's end (the 2D view's bottom) is +z, as the gallery's.
 *
 * The bounds rule: every ball is drawn 15 % bigger than the sim's (POOL3D_DRAW_R, the gallery's round 3) about the sim
 * ball's own centre (POOL3D_BALL_Y, the sim radius above the cloth), so at the play camera its outline sits about 1.2
 * px outside the sim ball's, inside the 2 px rule (three-pool-check measures it at 375 × 667 and 390 × 844). The
 * cushions' noses stand on the sim's cushion segments, the jaws on its jaws, the pockets' wells on its pocket circles.
 *
 * The cameras follow the gallery's (cuePage.js):
 *  - play: 30° from straight down, from the player's end, field of view 40°, as near as the far rail across the screen
 *    under the HUD's top row and the near cushions above the canvas's foot allow;
 *  - the win's replay: the play view as the last shot is struck, then a camera low behind the black's line to the
 *    pocket that holds the cue ball, the black's path and the pocket together, pushing in a little as the black drops
 *    (field of view 40° → 44°).
 */
import { POOL_BALL_R, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_MID_Y } from "@/lib/arcade/pool";
import { cameraMatrices, project, unproject, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";

/** The cloth's middle (world px). */
export const POOL3D_CX = (POOL_CL + POOL_CR) / 2;
export const POOL3D_CY = POOL_MID_Y;
/** Scene metres a world px: the cloth is the gallery's 1.27 m across. */
export const POOL3D_M = 1.27 / (POOL_CR - POOL_CL);
/** The sim ball's radius (m) and its centre's height over the cloth. */
export const POOL3D_BALL_R = POOL_BALL_R * POOL3D_M;
export const POOL3D_BALL_Y = POOL3D_BALL_R;
/** The drawn ball (the gallery's round 3: 15 % bigger, draw only), about the sim ball's centre. */
export const POOL3D_DRAW = 1.15;
export const POOL3D_DRAW_R = POOL3D_BALL_R * POOL3D_DRAW;
/** The cushion's height over the cloth and the rail's top (m). */
export const POOL3D_CUSHION_H = 0.04;
export const POOL3D_RAIL_TOP = 0.055;
/** The rail's width past the cushions' backs (m) and the cushions' depth (world px, the sim's jaws reach 14 px). */
export const POOL3D_RAIL_W = 0.13;
export const POOL3D_CUSHION_D = 14;

/** A world point (px) in the scene (m), at height h. */
export function pool3dPoint(x: number, y: number, h = 0): Vec3 {
  return [(x - POOL3D_CX) * POOL3D_M, h, (y - POOL3D_CY) * POOL3D_M];
}

/** A sim point (units, 1/256 px) in the scene. */
export function pool3dUnits(x: number, y: number, h = 0): Vec3 {
  return pool3dPoint(x / 256, y / 256, h);
}

/** A scene point back to world px (x, z → x, y). */
export function pool3dWorld(p: Vec3): { x: number; y: number } {
  return { x: p[0] / POOL3D_M + POOL3D_CX, y: p[2] / POOL3D_M + POOL3D_CY };
}

/** The table's outer corners (m): the rails' outer edges, what the play camera keeps in the frame. */
const OUT_X = ((POOL_CR - POOL_CL) / 2 + POOL3D_CUSHION_D) * POOL3D_M + POOL3D_RAIL_W;
const OUT_Z = ((POOL_CB - POOL_CT) / 2 + POOL3D_CUSHION_D) * POOL3D_M + POOL3D_RAIL_W;

const TILT = (30 * Math.PI) / 180;
const FOV = 40;

function playPose(dist: number, tz: number, fov = FOV): CameraPose {
  return { eye: [0, dist * Math.cos(TILT), tz + dist * Math.sin(TILT)], target: [0, 0, tz], up: [0, 1, 0], fovY: fov, near: 0.05, far: 40 };
}

/** The frame the play camera fits the table into (canvas px): the HUD's top row above, the canvas's foot below. */
export interface PoolFrame {
  /** The canvas (CSS px). */
  w: number;
  h: number;
  /** The top the far rail meets (px: under the HUD's chips) and the side margin (px). */
  top: number;
  side: number;
  bottom: number;
}

const fitCache = new Map<string, { dist: number; tz: number }>();

/**
 * The play camera for a canvas: 30° from straight down from the player's end (the gallery's round 3), as near as it
 * can be with the far rail across the screen (its outer corners inside the side margins) and its top on `top` (under
 * the HUD's chips), and the near cushions' backs on the screen (so every ball is); the near rail's outer edge may run
 * off the sides, as the mockup's does. Cached per frame size.
 */
export function pool3dPlayCamera(frame: PoolFrame): CameraMatrices {
  const key = `${frame.w}x${frame.h}:${frame.top}:${frame.side}:${frame.bottom}`;
  let fit = fitCache.get(key);
  if (!fit) {
    // The far rail's outer corners (they span the screen and meet the HUD) and the near cushions' backs (in view, the
    // whole cloth on the screen: no ball is ever off it).
    const far: Vec3[] = [
      [-OUT_X, POOL3D_RAIL_TOP, -OUT_Z],
      [OUT_X, POOL3D_RAIL_TOP, -OUT_Z],
    ];
    const NEAR_X = ((POOL_CR - POOL_CL) / 2 + POOL3D_CUSHION_D) * POOL3D_M;
    const NEAR_Z = ((POOL_CB - POOL_CT) / 2 + POOL3D_CUSHION_D) * POOL3D_M;
    const near: Vec3[] = [
      [-NEAR_X, POOL3D_RAIL_TOP, NEAR_Z],
      [NEAR_X, POOL3D_RAIL_TOP, NEAR_Z],
    ];
    const at = (dist: number, tz: number) => {
      const cam = cameraMatrices(playPose(dist, tz), frame.w, frame.h);
      const f = far.map((c) => project(cam, c));
      const n = near.map((c) => project(cam, c));
      return { top: Math.min(...f.map((q) => q.y)), width: Math.abs(f[1]!.x - f[0]!.x), bottom: Math.max(...n.map((q) => q.y)), nearW: Math.abs(n[1]!.x - n[0]!.x) };
    };
    const availW = frame.w - 2 * frame.side;
    // The aim along z that puts the far rail's top on `top` (a few Newton steps: the top moves smoothly with it).
    const pinned = (dist: number) => {
      let tz = 0;
      for (let i = 0; i < 8; i++) {
        const t0 = at(dist, tz).top;
        const per = (at(dist, tz + 0.01).top - t0) / 0.01;
        if (Math.abs(per) < 1e-6) break;
        tz += (frame.top - t0) / per;
      }
      return tz;
    };
    // The nearest camera (the biggest table) whose far rail fits across and whose near cushions stay in view.
    let lo = 1;
    let hi = 12;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const a = at(mid, pinned(mid));
      const fits = a.width <= availW && a.nearW <= availW && a.bottom <= frame.h - frame.bottom;
      if (fits) hi = mid;
      else lo = mid;
    }
    fit = { dist: hi, tz: pinned(hi) };
    if (fitCache.size > 16) fitCache.clear();
    fitCache.set(key, fit);
  }
  return cameraMatrices(playPose(fit.dist, fit.tz), frame.w, frame.h);
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (k: number) => {
  const t = clamp01(k);
  return t * t * (3 - 2 * t);
};

/**
 * The win's replay camera (the gallery's): from the play view (`move` 0) to low behind the black's line to its pocket
 * (`move` 1), pushing in towards the pocket as the black drops (`push` 0 → 1). World px in: the cue ball's start, the
 * black's start and the pocket.
 */
export function pool3dReplayCamera(frame: PoolFrame, cueFrom: { x: number; y: number }, lastFrom: { x: number; y: number }, pocket: { x: number; y: number }, move: number, push: number): CameraMatrices {
  const play = pool3dPlayCamera(frame);
  const p0 = play.pose.eye;
  const look0 = play.pose.target;
  const P1 = pool3dPoint(pocket.x, pocket.y);
  const B0 = pool3dPoint(lastFrom.x, lastFrom.y);
  const C0 = pool3dPoint(cueFrom.x, cueFrom.y);
  let dx = P1[0] - B0[0];
  let dz = P1[2] - B0[2];
  const dl = Math.hypot(dx, dz) || 1;
  dx /= dl;
  dz /= dl;
  const L0: Vec3 = [(C0[0] + P1[0]) / 2, 0, (C0[2] + P1[2]) / 2];
  const p1: Vec3 = [L0[0] - dx * 1.55, 1.75, L0[2] - dz * 1.55];
  const pIn: Vec3 = [P1[0] - dx * 1.45, 1.2, P1[2] - dz * 1.45];
  const ps = smooth(push);
  const p2 = lerp3(p1, pIn, ps);
  const ghost: Vec3 = [B0[0] - dx * 2 * POOL3D_BALL_R, 0, B0[2] - dz * 2 * POOL3D_BALL_R];
  const L = lerp3(L0, lerp3(ghost, P1, 0.55), ps * 0.7);
  const k = smooth(move);
  const pose: CameraPose = { eye: lerp3(p0, p2, k), target: lerp3(look0, L, k), up: [0, 1, 0], fovY: lerp(FOV, 44, k), near: 0.05, far: 40 };
  return cameraMatrices(pose, frame.w, frame.h);
}

/** A point on the canvas (px) back to the table (world px) on the plane of the balls' centres, or null. */
export function pool3dToWorld(cam: CameraMatrices, x: number, y: number): { x: number; y: number } | null {
  const p = unproject(cam, x, y, POOL3D_BALL_Y);
  return p ? pool3dWorld(p) : null;
}

/** The screen box (canvas px) of a sphere at a scene point, the part above the cloth (sampled over its surface). */
export function pool3dSphereBox(cam: CameraMatrices, c: Vec3, r: number): { left: number; top: number; right: number; bottom: number } {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (let i = 0; i < 24; i++)
    for (let j = 0; j <= 12; j++) {
      const th = (i / 24) * Math.PI * 2;
      const ph = (j / 12) * Math.PI;
      const y = c[1] + r * Math.cos(ph);
      // Under the cloth nothing shows (the drawn ball's lowest 15 % is hidden by the bed).
      if (y < 0) continue;
      const q = project(cam, [c[0] + r * Math.sin(ph) * Math.cos(th), y, c[2] + r * Math.sin(ph) * Math.sin(th)]);
      left = Math.min(left, q.x);
      right = Math.max(right, q.x);
      top = Math.min(top, q.y);
      bottom = Math.max(bottom, q.y);
    }
  return { left, top, right, bottom };
}
