/**
 * Curl Champ's 3D layout (the signed redesign, gallery #715 round 3, Dec 2026; display only, no three.js import, so
 * checks read the same numbers the view draws with).
 *
 * Scene units are metres. The sheet lies on y = 0: scene x = −(sim x) / 100 (the cameras look down +z, so the sim's +x
 * is the screen's right), scene z = (HOG_NEAR − sim y) / 100 (the near hog line at z 0, the far tee at z 28.35). A stone
 * is drawn at the sim's own radius (STONE_R, 14.5 cm; the gallery drew it 1.35 times larger, which would break the
 * bounds rule), its lathe profile never wider than that radius.
 *
 * The cameras (aim, throw, house) are the 2D view's own (src/lib/arcade/curlingView.ts), chosen from the sim's state
 * alone (observe only).
 */
import {
  CU,
  HOG_FAR,
  HOG_NEAR,
  SHEET_HALF_W,
  STONE_R,
  type CurlingState,
} from "@/lib/arcade/curling";
import { curlPose } from "@/lib/arcade/curlingView";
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

export { curlShot as curl3dShot, type CurlShot as Curl3dShot } from "@/lib/arcade/curlingView";

/** The camera's pose for a state, in the scene (its x runs the other way). */
export function curl3dPose(s: CurlingState): CameraPose {
  const p = curlPose(s);
  return { eye: [-p.eye.x, p.eye.h, p.eye.z], target: [-p.at.x, p.at.h, p.at.z], up: [0, 1, 0], fovY: p.fovY, near: 0.08, far: 140 };
}

/** The camera's matrices for a state on a world box of `width` × `height` px. */
export function curl3dCamera(s: CurlingState, width: number, height: number, _startX = 0): CameraMatrices {
  return cameraMatrices(curl3dPose(s), width, height);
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
