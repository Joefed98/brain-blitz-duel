/**
 * Cue Ball's 3D layout (the signed redesign, gallery #715 round 3, Dec 2026; poolRev 6; display only, no three.js
 * import, so three-pool-check projects the same numbers the view draws with).
 *
 * Scene units are metres, the gallery's (docs/mockups/sports-gallery/src/cueScene.js): the cloth between the cushions
 * is the gallery's 1.27 m across, so a world px is POOL3D_M (3.9 mm) and the sim's 8 px ball is 3.1 cm (poolRev 7's
 * 8.727 px ball 3.4 cm, the gallery's own). The cloth lies
 * on y = 0, centred on the scene's origin: scene x = (world x − the cloth's middle) × POOL3D_M, scene z = (world y − the
 * cloth's middle) × POOL3D_M, so the player's end (the 2D view's bottom) is +z, as the gallery's.
 *
 * The bounds rule: every ball is drawn 15 % bigger than the sim's (POOL3D_DRAW_R, the gallery's round 3) about the sim
 * ball's own centre (POOL3D_BALL_Y, the sim radius above the cloth), so at the play camera its outline sits about 1.2
 * px outside the sim ball's, inside the 2 px rule (three-pool-check measures it at 375 × 667 and 390 × 844). The
 * cushions' noses stand on the sim's cushion segments, the jaws on its jaws, the pockets' wells on its pocket circles.
 *
 * The cameras follow the gallery's (cuePage.js):
 *  - play: 30° from straight down, from the player's end, field of view 24° (FOV below; the gallery's 40° over its
 *    whole screen is 33° over the arena slot), as near as the cloth across the screen, the far balls under the HUD's top row and the near
 *    cushions above the canvas's foot allow, the near rail run down to the foot (Joe's round-2 review);
 *  - the win's replay: the play view as the last shot is struck, then a camera low behind the black's line to the
 *    pocket that holds the cue ball, the black's path and the pocket together, pushing in a little as the black drops
 *    (field of view 40° → 44°).
 */
import { POOL_BALL_R, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_MID_Y, POOL_REV_BIG_BALL, poolBallRFor } from "@/lib/arcade/pool";
import { cameraMatrices, project, unproject, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";

/** The cloth's middle (world px). */
export const POOL3D_CX = (POOL_CL + POOL_CR) / 2;
export const POOL3D_CY = POOL_MID_Y;
/** Scene metres a world px: the cloth is the gallery's 1.27 m across. */
export const POOL3D_M = 1.27 / (POOL_CR - POOL_CL);
/** The sim ball's radius (m) and its centre's height over the cloth (poolRev 6's 8 px ball). */
export const POOL3D_BALL_R = POOL_BALL_R * POOL3D_M;
export const POOL3D_BALL_Y = POOL3D_BALL_R;
/** The drawn ball (the gallery's round 3: 15 % bigger, draw only), about the sim ball's centre. */
export const POOL3D_DRAW = 1.15;
export const POOL3D_DRAW_R = POOL3D_BALL_R * POOL3D_DRAW;
/**
 * A revision's sim ball (m; its centre sits this high over the cloth) and its drawn ball, 15 % bigger about that centre:
 * poolRev 7's bigger ball (POOL_BALL_R_V7_UNITS, 3.40 cm: the gallery's own 3.4 cm), poolRev 6's 3.12 cm.
 */
export const pool3dBallR = (rev: number): number => poolBallRFor(rev) * POOL3D_M;
export const pool3dDrawR = (rev: number): number => pool3dBallR(rev) * POOL3D_DRAW;
/** The play camera frames the table for the dealt revision's ball (poolRev 7's, the bigger: poolRev 6's fits inside it). */
const FIT_BALL_R = pool3dBallR(POOL_REV_BIG_BALL);
const FIT_DRAW_R = pool3dDrawR(POOL_REV_BIG_BALL);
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

/** The near rail's outer edge (m from the cloth's middle): the play camera runs it down to the canvas's foot. */
const OUT_Z = ((POOL_CB - POOL_CT) / 2 + POOL3D_CUSHION_D) * POOL3D_M + POOL3D_RAIL_W;

const TILT = (30 * Math.PI) / 180;
/**
 * The play camera's field of view, 24°: the gallery's 40° spans its whole phone screen (cuePage.js), about 33° over the
 * arena slot; the narrower 24° spreads the near corners less, so the fitted camera comes nearer and the balls are the
 * biggest the rules allow where the width binds (390 × 844: the cue ball's spot in the mockup measures 10.4 px drawn at
 * 24°, 10.2 px at 33°; at 375 × 667, where the height binds, 8.8 px at 24° and 9.0 px at 33°). Measured 19 Dec 2026.
 */
const FOV = 24;

function playPose(dist: number, tz: number, fov = FOV): CameraPose {
  return { eye: [0, dist * Math.cos(TILT), tz + dist * Math.sin(TILT)], target: [0, 0, tz], up: [0, 1, 0], fovY: fov, near: 0.05, far: 40 };
}

/** The frame the play camera fits the table into (canvas px): the HUD's top row above, the canvas's foot below. */
export interface PoolFrame {
  /** The canvas (CSS px). */
  w: number;
  h: number;
  /** The HUD's top row's foot (px: the chips end just above it; no ball on the far cushion rises above it). */
  top: number;
  /** The side margin (px): a ball in a near corner pocket's jaws stays inside it. */
  side: number;
  /** The margin over the canvas's foot (px) the near cushions' backs stay above. */
  bottom: number;
}

const fitCache = new Map<string, { dist: number; tz: number }>();

/**
 * The play camera for a canvas (Joe's round-2 review of #764: the table fills the view as the mockup's does, running
 * down to the power bar, the balls as big as it allows): 30° from straight down from the player's end (the gallery's
 * round 3), as near as it can be with
 *  - the near corners' balls on the screen (a ball in a near corner pocket's jaws inside the side margins; the rails
 *    past them may run off the sides, as the mockup's do), so every ball is on the screen;
 *  - the top of a ball on the far cushion a little under the HUD's top row (no ball under a chip; the far rail may run
 *    up under the chips, as the mockup's does);
 *  - the near cushions' backs above the canvas's foot (no ball under the controls);
 * and, where the table is then shorter than the canvas, slid down so the near rail's outer edge meets the canvas's
 * foot: the table runs down to the controls with no band of floor under it. Cached per frame size.
 */
export function pool3dPlayCamera(frame: PoolFrame): CameraMatrices {
  const key = `${frame.w}x${frame.h}:${frame.top}:${frame.side}:${frame.bottom}`;
  let fit = fitCache.get(key);
  if (!fit) {
    // The farthest out a ball still in play reaches at the near corners: the drawn edge of a ball at the corner
    // pocket's centre (a ball in the jaws, about to drop).
    const REACH_X = ((POOL_CR - POOL_CL) / 2 + 4) * POOL3D_M + FIT_DRAW_R;
    const REACH_Z = ((POOL_CB - POOL_CT) / 2 + 4) * POOL3D_M;
    const CLOTH_Z = ((POOL_CB - POOL_CT) / 2) * POOL3D_M;
    const BACK_Z = CLOTH_Z + POOL3D_CUSHION_D * POOL3D_M;
    const farTop = frame.top + 4;
    const at = (dist: number, tz: number) => {
      const cam = cameraMatrices(playPose(dist, tz), frame.w, frame.h);
      // The top of a ball against the far cushion; the near cloth corners at a ball's top; the near cushions' backs
      // and the near rail's outer edge.
      const far = project(cam, [0, 2 * FIT_BALL_R, -CLOTH_Z]).y;
      const nl = project(cam, [-REACH_X, FIT_BALL_R, REACH_Z]).x;
      const nr = project(cam, [REACH_X, FIT_BALL_R, REACH_Z]).x;
      const back = project(cam, [0, POOL3D_RAIL_TOP, BACK_Z]).y;
      const rail = project(cam, [0, POOL3D_RAIL_TOP, OUT_Z]).y;
      return { far, nl, nr, back, rail };
    };
    // The aim along z that puts a point's screen y on a target (a few Newton steps: it moves smoothly with the aim).
    const solve = (dist: number, read: (a: ReturnType<typeof at>) => number, want: number) => {
      let tz = 0;
      for (let i = 0; i < 10; i++) {
        const t0 = read(at(dist, tz));
        const per = (read(at(dist, tz + 0.01)) - t0) / 0.01;
        if (Math.abs(per) < 1e-6) break;
        tz += (want - t0) / per;
      }
      return tz;
    };
    // At a distance: the table down to the foot if its far balls stay under the HUD row there, else pinned under it.
    const place = (dist: number) => {
      const down = solve(dist, (a) => a.rail, frame.h);
      return at(dist, down).far >= farTop ? down : solve(dist, (a) => a.far, farTop);
    };
    let lo = 1;
    let hi = 12;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const a = at(mid, place(mid));
      const fits = a.nl >= frame.side && a.nr <= frame.w - frame.side && a.back <= frame.h - frame.bottom && a.far >= farTop - 0.01;
      if (fits) hi = mid;
      else lo = mid;
    }
    fit = { dist: hi, tz: place(hi) };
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
 * black's start and the pocket. `start` is poolRev 9's: from behind the white as the last shot was struck.
 */
export function pool3dReplayCamera(frame: PoolFrame, cueFrom: { x: number; y: number }, lastFrom: { x: number; y: number }, pocket: { x: number; y: number }, move: number, push: number, start?: CameraMatrices): CameraMatrices {
  const play = start ?? pool3dPlayCamera(frame);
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
  const ghost: Vec3 = [B0[0] - dx * 2 * FIT_BALL_R, 0, B0[2] - dz * 2 * FIT_BALL_R];
  const L = lerp3(L0, lerp3(ghost, P1, 0.55), ps * 0.7);
  const k = smooth(move);
  const pose: CameraPose = { eye: lerp3(p0, p2, k), target: lerp3(look0, L, k), up: [0, 1, 0], fovY: lerp(play.pose.fovY, 44, k), near: 0.05, far: 40 };
  return cameraMatrices(pose, frame.w, frame.h);
}

/** A point on the canvas (px) back to the table (world px) on the plane of the balls' centres (the revision's), or null. */
export function pool3dToWorld(cam: CameraMatrices, x: number, y: number, ballY: number = POOL3D_BALL_Y): { x: number; y: number } | null {
  const p = unproject(cam, x, y, ballY);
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

/* ============================== poolRev 9: behind the white, and above ============================== */

/**
 * poolRev 9's two views (Trial figures): behind the white along the aim, high up (the final mockup, camera B, sports
 * direction-fix, 23 Dec 2026; fitted to its pockets, baulk line and white within 1 px), and straight down on the whole table. `back` and `up` place the eye from the white's centre (m), `whiteAt` is where the white
 * stands down the frame (a share of its height).
 */
export const POOL9_VIEW = { back: 0.215, up: 1.1, fov: 78, whiteAt: 0.68, aboveFov: 24, aboveHalfW: 0.75, aboveHalfL: 1.365, margin: 4 } as const;

/** Where a shot's pocket must stand on the screen for the camera to stay as it is (shares of the frame), and where it is turned to. */
const POOL9_SEEN = { x: 0.03, top: 0.02, foot: 0.72 };
const POOL9_TURNED = { x: 0.16, top: 0.03, foot: 0.6 };
/**
 * How far (radians) the camera behind the white must turn about it for a pocket (world px) to be on the screen: nothing if
 * it is there already, else the least turn that brings it well in, so the finish plays from behind the white, as signed.
 */
export function pool3dTurnTo(frame: { w: number; h: number }, white: { x: number; y: number }, yaw: number, pocket: { x: number; y: number }, ballY: number): number {
  const p = pool3dPoint(pocket.x, pocket.y, 0);
  const shows = (turn: number, box: { x: number; top: number; foot: number }) => {
    const q = project(pool3dCueCamera(frame, white, yaw + turn, 0, ballY), p);
    return q.x > box.x * frame.w && q.x < (1 - box.x) * frame.w && q.y > box.top * frame.h && q.y < box.foot * frame.h;
  };
  if (shows(0, POOL9_SEEN)) return 0;
  for (let i = 1; i <= 60; i++) for (const side of [1, -1]) if (shows((side * i * Math.PI) / 60, POOL9_TURNED)) return (side * i * Math.PI) / 60;
  return 0;
}

/** A view as an orbit about a point: the look-at point, the way it faces (radians, the aim's own angle), how far down it tips. */
interface Orbit {
  at: Vec3;
  yaw: number;
  tip: number;
  dist: number;
  fov: number;
}
function orbitPose(o: Orbit): CameraPose {
  const fx = Math.cos(o.yaw);
  const fz = Math.sin(o.yaw);
  const c = Math.cos(o.tip);
  const s = Math.sin(o.tip);
  return { eye: [o.at[0] - fx * c * o.dist, o.at[1] + s * o.dist, o.at[2] - fz * c * o.dist], target: o.at, up: [s * fx, c, s * fz], fovY: o.fov, near: 0.05, far: 40 };
}

/**
 * poolRev 9's camera: `k` 0 behind the white (world px) facing along the aim (`yaw`), 1 above the whole table, in between the
 * mockup's rise: it draws back and up first, then turns the table upright.
 */
export function pool3dCueCamera(frame: { w: number; h: number }, white: { x: number; y: number }, yaw: number, k: number, ballY: number): CameraMatrices {
  const V = POOL9_VIEW;
  const half = Math.tan((V.fov * Math.PI) / 360);
  // The white's angle under the lens's middle, for its place down the frame; and under the level, from where the eye is.
  const tip = Math.atan2(V.up, V.back) - Math.atan((V.whiteAt - 0.5) * 2 * half);
  const w = pool3dPoint(white.x, white.y, ballY);
  const D = 1;
  const eye: Vec3 = [w[0] - Math.cos(yaw) * V.back, w[1] + V.up, w[2] - Math.sin(yaw) * V.back];
  const low: Orbit = { at: [eye[0] + Math.cos(yaw) * Math.cos(tip) * D, eye[1] - Math.sin(tip) * D, eye[2] + Math.sin(yaw) * Math.cos(tip) * D], yaw, tip, dist: D, fov: V.fov };
  if (k <= 0) return cameraMatrices(orbitPose(low), frame.w, frame.h);
  const t = Math.tan((V.aboveFov * Math.PI) / 360);
  const share = 1 - (2 * V.margin) / frame.h;
  const dist = Math.max(V.aboveHalfL / (t * share), V.aboveHalfW / ((t * frame.w) / frame.h));
  const n = clamp01(k);
  // Upright: facing up the table (−z). The shorter way round.
  let turn = -Math.PI / 2 - yaw;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const rise = 1 - (1 - n) * (1 - n);
  // The picture's size grows evenly: the lens narrows from wide to long on the way, and the eye draws back to suit.
  const fov = lerp(V.fov, V.aboveFov, n);
  const size = lerp(D * half, dist * t, rise);
  return cameraMatrices(
    orbitPose({
      at: lerp3(low.at, [0, 0, 0], rise),
      yaw: yaw + turn * smooth((n - 0.25) / 0.75),
      tip: lerp(tip, Math.PI / 2, rise),
      dist: size / Math.tan((fov * Math.PI) / 360),
      fov,
    }),
    frame.w,
    frame.h,
  );
}
