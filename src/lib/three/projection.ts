/**
 * The 3D engine's projection, both ways (14 Dec 2026; display and input mapping only, never read by a sim).
 *
 * Pure arithmetic with no three.js import, so the light parts of the app (the stage, the gate) and the checks in Bun use
 * exactly the numbers the renderer draws with: the host copies `CameraMatrices` into its three.js camera
 * (`applyToThreeCamera` in host.ts), never the other way round.
 *
 * Frames:
 *  - **view world**: the arena's own world units (the box ArcadeArenaSlot sizes to the game's world, x right, y down),
 *    the same units the 2D renderer draws in and the stage's pointer mapping (tapMapping.ts arcadeWorldPoint) returns.
 *  - **scene**: three.js's right-handed space, y up. The ground plane is y = 0 and a view-world point (x, y) on it is
 *    scene (x, 0, y), so a top-down camera with no lean draws the plane exactly as the 2D renderer does.
 *
 * `project` takes a scene point to view-world px (and its depth); `unproject` takes a view-world point back to the scene
 * point it shows on any horizontal plane y = h (a ray cast through the camera; the exact inverse of `project` for points
 * on that plane, like Iron Wall's btWorldX / btWorldY). A game whose taps aim at drawn objects maps the finger through
 * `unproject`; a game whose input is a drag measured on the screen (Tilt) keeps the arena-box mapping, unchanged.
 */

export type Vec3 = readonly [number, number, number];
/** A 4 × 4 matrix, column-major (three.js's `Matrix4.elements` order). */
export type Mat4 = Float64Array;

export interface CameraPose {
  /** Eye and look-at target in scene units. */
  eye: Vec3;
  target: Vec3;
  /** The camera's up vector (default scene −z: the top of the screen is the far side of the plane). */
  up?: Vec3;
  /** Vertical field of view, degrees. */
  fovY: number;
  near?: number;
  far?: number;
  /**
   * Where the lens's centre ray meets the screen, as a share of the height from the top (default 0.5: the middle).
   * Orbit's chase camera (the Action gallery's) looks down a ray that lands at 0.62 of the height: a shifted lens, not
   * a tipped one.
   */
  centreDown?: number;
}

export interface CameraMatrices {
  /** World → camera. */
  view: Mat4;
  /** Camera → clip. */
  proj: Mat4;
  /** proj · view. */
  viewProj: Mat4;
  /** (proj · view)⁻¹. */
  invViewProj: Mat4;
  /** The view world the projection lands in (px across and down). */
  width: number;
  height: number;
  pose: CameraPose;
}

const sub = (a: Vec3, b: Vec3): [number, number, number] => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: Vec3): [number, number, number] => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function mul(a: Mat4, b: Mat4): Mat4 {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!;
      o[c * 4 + r] = s;
    }
  return o;
}

export function invert(m: Mat4): Mat4 {
  const a = Array.from(m);
  const inv = new Float64Array(16);
  // Gauss–Jordan on the 4 × 4 (row-major view of the column-major array).
  const g = (r: number, c: number) => a[c * 4 + r]!;
  const M = [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => g(r, c)).concat([0, 1, 2, 3].map((c) => (c === r ? 1 : 0))));
  for (let col = 0; col < 4; col++) {
    let piv = col;
    for (let r = col + 1; r < 4; r++) if (Math.abs(M[r]![col]!) > Math.abs(M[piv]![col]!)) piv = r;
    [M[col], M[piv]] = [M[piv]!, M[col]!];
    const p = M[col]![col]!;
    if (Math.abs(p) < 1e-12) throw new Error("singular camera matrix");
    for (let k = 0; k < 8; k++) M[col]![k]! /= p;
    for (let r = 0; r < 4; r++) {
      if (r === col) continue;
      const f = M[r]![col]!;
      if (f) for (let k = 0; k < 8; k++) M[r]![k]! -= f * M[col]![k]!;
    }
  }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) inv[c * 4 + r] = M[r]![4 + c]!;
  return inv;
}

function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const z = norm(sub(eye, target));
  let x = norm(cross(up, z));
  if (!Number.isFinite(x[0]) || Math.hypot(...x) < 1e-9) x = [1, 0, 0];
  const y = cross(z, x);
  const m = new Float64Array(16);
  m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[12] = -dot(x, eye);
  m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[13] = -dot(y, eye);
  m[2] = z[0]; m[6] = z[1]; m[10] = z[2]; m[14] = -dot(z, eye);
  m[15] = 1;
  return m;
}

function perspective(fovY: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovY * Math.PI) / 360);
  const m = new Float64Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

/** The camera's matrices for a view world of `width` × `height` px (the arena's world; its aspect is the camera's). */
export function cameraMatrices(pose: CameraPose, width: number, height: number): CameraMatrices {
  const view = lookAt(pose.eye, pose.target, pose.up ?? [0, 0, -1]);
  const dist = Math.hypot(...sub(pose.eye, pose.target));
  const proj = perspective(pose.fovY, width / height, pose.near ?? Math.max(1, dist * 0.05), pose.far ?? dist * 4);
  // A shifted lens: every point moves down the screen by the same share (clip y gains shift·w, w = −z in view space).
  if (pose.centreDown !== undefined && pose.centreDown !== 0.5) proj[9] = proj[9]! + (pose.centreDown * 2 - 1);
  const viewProj = mul(proj, view);
  return { view, proj, viewProj, invViewProj: invert(viewProj), width, height, pose };
}

/** A scene point → view-world px (x right, y down) and its normalised depth (−1 near … 1 far). */
export function project(cam: CameraMatrices, p: Vec3): { x: number; y: number; depth: number } {
  const m = cam.viewProj;
  const x = m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!;
  const y = m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!;
  const z = m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!;
  const w = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!;
  return { x: ((x / w + 1) / 2) * cam.width, y: ((1 - y / w) / 2) * cam.height, depth: z / w };
}

/**
 * A view-world point (px) → the scene point it shows on the plane y = h, or null when the ray misses it (above the
 * horizon). The exact inverse of `project` for points on that plane.
 */
export function unproject(cam: CameraMatrices, x: number, y: number, h = 0): [number, number, number] | null {
  const nx = (x / cam.width) * 2 - 1;
  const ny = 1 - (y / cam.height) * 2;
  const m = cam.invViewProj;
  const at = (z: number): [number, number, number] => {
    const X = m[0]! * nx + m[4]! * ny + m[8]! * z + m[12]!;
    const Y = m[1]! * nx + m[5]! * ny + m[9]! * z + m[13]!;
    const Z = m[2]! * nx + m[6]! * ny + m[10]! * z + m[14]!;
    const W = m[3]! * nx + m[7]! * ny + m[11]! * z + m[15]!;
    return [X / W, Y / W, Z / W];
  };
  const a = at(-1);
  const b = at(1);
  const dy = b[1] - a[1];
  if (Math.abs(dy) < 1e-12) return null;
  const t = (h - a[1]) / dy;
  if (t < 0) return null;
  return [a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t];
}

/** The screen box (view-world px) of a set of scene points: the bounds rule's measure (check scripts). */
export function screenBox(cam: CameraMatrices, points: readonly Vec3[]): { left: number; top: number; right: number; bottom: number } {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const p of points) {
    const s = project(cam, p);
    left = Math.min(left, s.x);
    right = Math.max(right, s.x);
    top = Math.min(top, s.y);
    bottom = Math.max(bottom, s.y);
  }
  return { left, top, right, bottom };
}

/**
 * A top-down camera over a view world (W × H), leaned back by `leanDeg` about the target (the eye moves toward the
 * screen's bottom, so the far side of the plane is seen slightly from in front) and rolled `rollDeg` about its line of
 * sight. At lean 0 and roll 0 the plane y = 0 is drawn 1:1 like the 2D world (the target at the world's centre).
 */
export function topDownPose(W: number, H: number, opts: { fovY?: number; leanDeg?: number; rollDeg?: number; target?: Vec3 } = {}): CameraPose {
  const fovY = opts.fovY ?? 24;
  const target: Vec3 = opts.target ?? [W / 2, 0, H / 2];
  const dist = H / 2 / Math.tan((fovY * Math.PI) / 360);
  const lean = ((opts.leanDeg ?? 0) * Math.PI) / 180;
  const roll = ((opts.rollDeg ?? 0) * Math.PI) / 180;
  const eye: Vec3 = [target[0], target[1] + dist * Math.cos(lean), target[2] + dist * Math.sin(lean)];
  // Up: the screen's top is the plane's far side (−z), tilted with the lean, then rolled about the line of sight.
  const up0: Vec3 = [0, Math.sin(lean), -Math.cos(lean)];
  const right: Vec3 = [1, 0, 0];
  const up: Vec3 = [
    up0[0] * Math.cos(roll) + right[0] * Math.sin(roll),
    up0[1] * Math.cos(roll) + right[1] * Math.sin(roll),
    up0[2] * Math.cos(roll) + right[2] * Math.sin(roll),
  ];
  return { eye, target, up, fovY };
}
