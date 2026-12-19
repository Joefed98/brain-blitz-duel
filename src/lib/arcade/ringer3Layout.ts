/**
 * Ringer's comeback (alleyRollRev 3): where the sim's lane and board stand in the 3D scene, and the one camera that
 * draws them (display and input mapping only; never read by the sim). Three-free, so the 2D renderer, the swipe
 * mapping, the 3D view and the checks all use exactly the same numbers: the 2D fallback draws the same picture as the
 * 3D view, the pointer maps the same way under both, and every drawn target is the sim's own collision shape projected
 * through this camera (CLAUDE.md rule 3; ringer3-check measures it).
 *
 * Scene units are the sim's px. The lane lies flat (scene y = 0) from the release line (z = 0) to the ramp's lip
 * (z = −640). The board leans back R3_LEAN from upright above the lip, as the gallery's cabinet; a board point (x, y)
 * at height h stands h × R3_HK off the face along its normal (the tower's terraces drawn five times their sim height so
 * they read, the ball's height in flight the same, so what catches is what is drawn).
 */
import { cameraMatrices, project, unproject, type CameraMatrices, type CameraPose, type Vec3 } from "@/lib/three/projection";
import { AR_BALL_R, AR_BOARD_D, AR_BOARD_HALF, AR_LANE_HALF, AR_RAMP_Y } from "./alleyroll";

/** The board's lean back from upright (radians; the gallery's is 0.62, stood up a little so the sim's board, deeper than wide, fills the gallery's frame). */
export const R3_LEAN = 0.45;
/** Heights off the board's face are drawn this many times their sim height. */
export const R3_HK = 5;
/** The board's origin (board x 0, y 0: just past the ramp's lip). */
export const R3_BOARD_O: Vec3 = [0, 14, -(AR_RAMP_Y + 14)];
const UP: Vec3 = [0, Math.cos(R3_LEAN), -Math.sin(R3_LEAN)];
const NORMAL: Vec3 = [0, Math.sin(R3_LEAN), Math.cos(R3_LEAN)];

/** A lane point (x across, y up the lane from the release line) at height z above the lane. */
export function r3Lane(x: number, y: number, z = 0): Vec3 {
  return [x, z, -y];
}

/** A board point (x across, y up the board) at height h above its face (sim px). */
export function r3Board(x: number, y: number, h = 0): Vec3 {
  const o = R3_BOARD_O;
  const k = h * R3_HK;
  return [o[0] + x, o[1] + y * UP[1] + k * NORMAL[1], o[2] + y * UP[2] + k * NORMAL[2]];
}

/** The board's face normal and up axis (for the 3D view's groups). */
export const R3_BOARD_UP = UP;
export const R3_BOARD_NORMAL = NORMAL;

/**
 * The camera: behind and above the release line looking up the lane to the board, fitted to the signed gallery's
 * frame (ringer3-check's composition line). Its aspect is the world box's, so the 2D and 3D pictures are one.
 */
export function r3Pose(width: number, height: number): CameraPose {
  // Fitted at 390 × 688 (the gallery's world box between the header and the controls) with a vertical field of 28°; a
  // narrower box keeps that frame's width (the lane edge to edge at the release line) and sees more above and below.
  const aspect = width / height;
  const half = Math.tan((R3_FOV * Math.PI) / 360) * R3_FIT_ASPECT;
  const fovY = aspect >= R3_FIT_ASPECT ? R3_FOV : (Math.atan(half / aspect) * 360) / Math.PI;
  return { eye: [0, 275, 900], target: [0, 125, -350], up: [0, 1, 0], fovY, near: 60, far: 4000 };
}

/** The frame the camera was fitted in (the gallery's 390 × 688 world box) and its vertical field there. */
export const R3_FIT_ASPECT = 390 / 688;
export const R3_FOV = 28;

const cams = new Map<string, CameraMatrices>();

/** The camera's matrices for a world box of `width` × `height` px (cached per size). */
export function r3Camera(width: number, height: number): CameraMatrices {
  const key = `${Math.round(width)}x${Math.round(height)}`;
  let c = cams.get(key);
  if (!c) {
    c = cameraMatrices(r3Pose(width, height), width, height);
    if (cams.size > 16) cams.clear();
    cams.set(key, c);
  }
  return c;
}

/** A scene point → world-box px. */
export function r3Screen(cam: CameraMatrices, p: Vec3): { x: number; y: number } {
  const s = project(cam, p);
  return { x: s.x, y: s.y };
}

/** The lane point under a screen point (the ball's centre height), or null above the horizon. */
export function r3LaneAt(cam: CameraMatrices, x: number, y: number): { x: number; y: number } | null {
  const p = unproject(cam, x, y, AR_BALL_R);
  return p ? { x: p[0], y: -p[2] } : null;
}

/** Screen px per lane unit across, at the release line (the swipe's scale). */
export function r3ReleaseScale(cam: CameraMatrices): number {
  const a = project(cam, r3Lane(-50, 0, AR_BALL_R));
  const b = project(cam, r3Lane(50, 0, AR_BALL_R));
  return (b.x - a.x) / 100;
}

/** One of the cabinet's lamps: where it stands in the scene, its bulb's radius, its colour and its place in the chase. */
export interface R3Lamp {
  p: Vec3;
  r: number;
  colour: string;
  /** Its index along its own row (the win's chase steps along each row). */
  i: number;
}

const MARQUEE_BULB = "#ffe9a8";
const CABINET_BULB = "#ffd98a";
const LANE_LAMP = "#fff3d2";

function lampRow(out: R3Lamp[], n: number, r: number, colour: string, at: (f: number) => Vec3): void {
  for (let i = 0; i < n; i++) out.push({ p: at(i / (n - 1)), r, colour, i });
}

/**
 * The cabinet's lamps, as the signed gallery's (Joe's review of 18 Dec 2026): eleven bulbs above and eleven below the
 * RINGER sign, nine up each side of the board's frame, and twelve arcade lamps down each side of the lane on the
 * cabinet's sides. Scenery only: none stands on the lane or the board's face, so nothing here can be mistaken for
 * something the ball meets (the 2D renderer and the 3D view both draw exactly these).
 */
export const R3_LAMPS: readonly R3Lamp[] = (() => {
  const out: R3Lamp[] = [];
  // The marquee's two rows, just outside the sign box (board y 300 + 60 … 150), in front of its face.
  for (const y of [AR_BOARD_D + 56, AR_BOARD_D + 154]) lampRow(out, 11, 3.2, MARQUEE_BULB, (f) => r3Board(-140 + 280 * f, y, 3.2));
  // Up each side of the board's lacquer frame (its 16-unit border outside the 130-unit face).
  for (const sx of [-1, 1]) lampRow(out, 9, 3, CABINET_BULB, (f) => r3Board(sx * (AR_BOARD_HALF + 9), 8 + (AR_BOARD_D + 34) * f, 1.4));
  // Down each side of the lane: a string of arcade lamps over the cabinet's outer edge (the side's top is at height 26,
  // its outer edge at 144, the lane's edge at 100), rising toward the board as the gallery's do.
  for (const sx of [-1, 1]) lampRow(out, 12, 4.5, LANE_LAMP, (f) => r3Lane(sx * (AR_LANE_HALF + 40), -260 + (AR_RAMP_Y - 40 + 260) * f, 36 + 50 * f));
  return out;
})();

/** A lamp's brightness, 0…1: steady in play, chasing along its row on a win, nearly out on a loss. */
export function r3LampOn(lamp: R3Lamp, tick: number, result: number): number {
  if (result < 0) return 0.15;
  if (result > 0) return (lamp.i + Math.floor(tick / 6)) % 3 === 0 ? 1 : 0.55;
  return 0.9;
}
