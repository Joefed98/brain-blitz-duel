/**
 * Curl Champ's 3D layout (the signed redesign, gallery #715 round 3, Dec 2026; display only, no three.js import, so
 * checks read the same numbers the view draws with).
 *
 * Scene units are metres. The sheet lies on y = 0: scene x = −(sim x) / 100 (the cameras look down +z, so the sim's +x
 * is the screen's right), scene z = (HOG_NEAR − sim y) / 100 (the near hog line at z 0, the far tee at z 28.35). A stone
 * is drawn at the sim's own radius (STONE_R, 14.5 cm; the gallery drew it 1.35 times larger, which would break the
 * bounds rule), its lathe profile never wider than that radius.
 *
 * The cameras follow the gallery's (curlPage.js), chosen from the sim's state alone (observe only):
 *  - aim: low behind the waiting stone, looking down the sheet past the house;
 *  - throw: from the thrower's side, easing in behind the running stone (curlPage's 0.9 … 2.3 s ease);
 *  - house: the overhead house camera, cut to as the stone passes the far hog line or after CURL3D_CUT_TICKS (4.2 s),
 *    and held for the red team's turn and the end.
 */
import {
  CU,
  CURL_AIM,
  CURL_TRAVEL,
  HOG_FAR,
  HOG_NEAR,
  SHEET_HALF_W,
  STONE_R,
  type CurlingState,
} from "@/lib/arcade/curling";
import { cameraMatrices, project, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";

/** The far tee's z (m): 28.35, the gallery's TEE. */
export const CURL3D_TEE = HOG_NEAR / 100;
/** The far hog line's z (m). */
export const CURL3D_FAR_HOG = (HOG_NEAR - HOG_FAR) / 100;
/** The sheet's width (m), wall to wall: the sim's. */
export const CURL3D_W = (SHEET_HALF_W * 2) / 100;
/** The drawn stone's radius (m): the sim's collision radius exactly. */
export const CURL3D_STONE_R = STONE_R / 100;
export const CURL3D_STONE_H = 0.114;
/** The throw camera cuts to the house camera after this long (ticks; the gallery's 4.2 s), or at the far hog line. */
export const CURL3D_CUT_TICKS = 252;

/**
 * The stone's lathe profile (radius, height) in metres: a puck with rounded edges, its widest point (the running
 * band's line) at exactly CURL3D_STONE_R.
 */
export function curl3dStoneProfile(): [number, number][] {
  const r = CURL3D_STONE_R;
  const h = CURL3D_STONE_H;
  const pts: [number, number][] = [[0, 0.004], [r * 0.55, 0.004]];
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI;
    pts.push([r - 0.02 + Math.cos(a) * 0.02, h / 2 + Math.sin(a) * (h / 2 - 0.004)]);
  }
  pts.push([r * 0.6, h], [0, h + 0.002]);
  return pts;
}

/** A sheet point (sim cm) in the scene (m), at height h. */
export function curl3dPoint(xCm: number, yCm: number, h = 0): Vec3 {
  return [-xCm / 100, h, (HOG_NEAR - yCm) / 100];
}

/** Stone i's centre on the ice (scene m). */
export function curl3dStoneAt(s: Pick<CurlingState, "x" | "y">, i: number): Vec3 {
  return curl3dPoint(s.x[i]! / CU, s.y[i]! / CU);
}

export type Curl3dShot = "aim" | "throw" | "house";

/** Which camera a state is seen through. */
export function curl3dShot(s: Pick<CurlingState, "phase" | "active" | "live" | "travelTicks" | "y" | "over">): Curl3dShot {
  if (s.over) return "house";
  if (s.phase === CURL_AIM) return "aim";
  if (s.phase === CURL_TRAVEL && s.active >= 0 && s.live[s.active] && s.travelTicks < CURL3D_CUT_TICKS && s.y[s.active]! / CU > HOG_FAR) return "throw";
  return "house";
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (k: number) => {
  const t = clamp01(k);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The camera's pose for a state (world box aspect `aspect` = width ÷ height); `startX` the waiting stone's start (cm). */
export function curl3dPose(s: CurlingState, aspect: number, startX: number): CameraPose {
  const shot = curl3dShot(s);
  const near = 0.08;
  const far = 140;
  if (shot === "aim") {
    const p = curl3dPoint(startX, HOG_NEAR);
    return { eye: [p[0] - 0.3, 2.2, p[2] - 4.2], target: [p[0] + 0.1, 0, p[2] + 4.6], up: [0, 1, 0], fovY: aspect < 0.6 ? 52 : 44, near, far };
  }
  if (shot === "throw") {
    const p = curl3dStoneAt(s, s.active);
    const k = smooth((s.travelTicks / 60 - 0.9) / (2.3 - 0.9));
    return {
      eye: [p[0] + lerp(2.5, 0.2, k), lerp(1.45, 1.0, k), p[2] - lerp(3.3, 2.6, k)],
      // Aimed 0.4 m to the stone's far side (the gallery's 0.25) so Captain Joulz's trailing boot stays inside the
      // frame through the slide (Joe's review of #764); the ease behind the stone after the release is the gallery's.
      target: [p[0] - lerp(0.4, 0.1, k), lerp(0.25, 0.1, k), p[2] + lerp(-0.35, 5, k)],
      up: [0, 1, 0],
      fovY: aspect < 0.6 ? 54 : 46,
      near,
      far,
    };
  }
  const zoom = aspect < 0.5 ? 1.08 : 1;
  return { eye: [0, 5.3 * zoom, CURL3D_TEE - 4.3 * zoom], target: [0, 0, CURL3D_TEE + 0.35], up: [0, 1, 0], fovY: 44, near, far };
}

/** The camera's matrices for a state on a world box of `width` × `height` px. */
export function curl3dCamera(s: CurlingState, width: number, height: number, startX: number): CameraMatrices {
  return cameraMatrices(curl3dPose(s, width / height, startX), width, height);
}

/**
 * The bounds rule's measure: the screen boxes (px) of a stone's collision circle (the sim's radius, on the ice and at
 * the band's height), of the drawn stone's whole outline (its lathe profile turned round the same centre; its top rises
 * above the circle on screen, its sides must not reach past it) and of its footprint (the widest ring), through `cam`.
 */
export function curl3dStoneBoxes(cam: CameraMatrices, centre: Vec3): { collision: Box; drawn: Box; foot: Box } {
  const ring = (r: number, h: number): Vec3[] => {
    const pts: Vec3[] = [];
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      pts.push([centre[0] + Math.cos(a) * r, centre[1] + h, centre[2] + Math.sin(a) * r]);
    }
    return pts;
  };
  const profile = curl3dStoneProfile();
  const band = profile.reduce((m, p) => (p[0] > m[0] ? p : m), profile[0]!);
  const collision = boxOf(cam, [...ring(CURL3D_STONE_R, 0), ...ring(CURL3D_STONE_R, band[1])]);
  const drawn = boxOf(cam, profile.flatMap(([r, h]) => ring(r, h)).concat(ring(band[0], 0)));
  // The drawn stone's footprint: its widest ring on the ice and at the band (what sits on the collision circle).
  const foot = boxOf(cam, [...ring(band[0], 0), ...ring(band[0], band[1])]);
  return { collision, drawn, foot };
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function boxOf(cam: CameraMatrices, pts: readonly Vec3[]): Box {
  const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const p of pts) {
    const q = project(cam, p);
    b.left = Math.min(b.left, q.x);
    b.right = Math.max(b.right, q.x);
    b.top = Math.min(b.top, q.y);
    b.bottom = Math.max(b.bottom, q.y);
  }
  return b;
}
