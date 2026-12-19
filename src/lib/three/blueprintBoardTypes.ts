/**
 * Blueprint's build (Pattern, Dec 2026; display only): the picture both views draw, the 2D canvas painter
 * (src/puzzles/blueprintScene.ts) and the three.js build (src/lib/three/games/blueprint3d.ts), and the one camera they
 * share. Types and pure arithmetic only, no three.js import.
 *
 * The camera is the signed mockup's (PR 752, docs/mockups/new-games-dec-2026/src/pages/blueprint.js): a true isometric
 * orthographic view where a cube edge is `e` px on screen and the grid corner (0, 0, 0) sits at (ox, oy):
 *   P(x, y, z) = [ox + (x − y) · 0.866 e, oy + (x + y) · 0.5 e − z · e]
 * with x toward the front (the FRONT face, lower right), y toward the side (the SIDE face, lower left) and z up. The DOM
 * overlay (the column outline, the ghost cube, the readout, the labels) and the tap mapping use `bpIso` so they sit on
 * the cubes either view draws. In three.js the grid's (x, y, z) is scene (x, z, y) and the eye looks down (−1, −1, −1).
 */
import type { CameraMatrices, Mat4 } from "./projection";

/** The plinth under the cells, in cube units: the navy plate, the walnut block under it, the block's margin. */
export const BP_PLATE = 0.22;
export const BP_PLINTH = 0.42;
export const BP_MARGIN = 0.34;
/** Three.js units → screen px is BP_ISO × e (an orthographic iso camera's scale). */
export const BP_ISO = Math.sqrt(1.5);

export type BpCubeLook = "plain" | "gold" | "graphite" | "amber";

export interface BpCubeDraw {
  x: number;
  y: number;
  z: number;
  look: BpCubeLook;
  /** A cube dropping in: cube units above its rest. */
  lift: number;
}

export interface BpBuildSpec {
  /** The board, CSS px. */
  w: number;
  h: number;
  /** A cube's edge on screen and the grid corner (0, 0, 0), CSS px. */
  e: number;
  ox: number;
  oy: number;
  n: number;
  hm: number;
  /** Back to front (the 2D painter's order). */
  cubes: BpCubeDraw[];
  light: "play" | "win" | "loss" | "reveal";
  /** The win's warm light, 0 … 1. */
  glow: number;
}

export interface BlueprintBoardView {
  draw(spec: BpBuildSpec, ratio: number): void;
  dispose(): void;
}

export interface BlueprintBoardModule {
  /** Builds the view on `canvas`; null (or a throw) means the 2D build draws. `onLost` fires on a lost context. */
  create(canvas: HTMLCanvasElement, onLost: () => void): BlueprintBoardView | null;
}

/** The mockup's projection: grid (x, y, z) → board px. */
export function bpIso(sp: Pick<BpBuildSpec, "e" | "ox" | "oy">, x: number, y: number, z: number): [number, number] {
  return [sp.ox + (x - y) * sp.e * 0.866, sp.oy + (x + y) * sp.e * 0.5 - z * sp.e];
}

/**
 * The same projection as three.js matrices (column-major): a rigid look-at along (1, 1, 1) from the grid origin with
 * scene y up, then an orthographic box whose edges are the board's. Lighting reads the rigid view; the box makes every
 * scene point land on `bpIso`'s px (scripts/blueprint-check.ts proves it on every corner of the plinth).
 */
export function bpCamera(sp: Pick<BpBuildSpec, "w" | "h" | "e" | "ox" | "oy" | "n" | "hm">): CameraMatrices {
  const s = BP_ISO * sp.e;
  const r3 = 1 / Math.sqrt(3), r2 = 1 / Math.sqrt(2), r6 = 1 / Math.sqrt(6);
  // Camera axes in scene space: right (1, 0, −1)/√2, up (−1, 2, −1)/√6, back toward the eye (1, 1, 1)/√3.
  const xr = [r2, 0, -r2], yu = [-r6, 2 * r6, -r6], zb = [r3, r3, r3];
  const D = 4 * (sp.n + sp.hm + 2);
  const eye = [zb[0]! * D, zb[1]! * D, zb[2]! * D];
  const dot = (a: number[], b: number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  const view: Mat4 = new Float64Array(16);
  view[0] = xr[0]!; view[4] = xr[1]!; view[8] = xr[2]!; view[12] = -dot(xr, eye);
  view[1] = yu[0]!; view[5] = yu[1]!; view[9] = yu[2]!; view[13] = -dot(yu, eye);
  view[2] = zb[0]!; view[6] = zb[1]!; view[10] = zb[2]!; view[14] = -dot(zb, eye);
  view[15] = 1;
  const l = -sp.ox / s, r = (sp.w - sp.ox) / s, t = sp.oy / s, b = -(sp.h - sp.oy) / s;
  const near = 0.1, far = 2 * D;
  const proj: Mat4 = new Float64Array(16);
  proj[0] = 2 / (r - l);
  proj[5] = 2 / (t - b);
  proj[10] = -2 / (far - near);
  proj[12] = -(r + l) / (r - l);
  proj[13] = -(t + b) / (t - b);
  proj[14] = -(far + near) / (far - near);
  proj[15] = 1;
  const viewProj = mulMat(proj, view);
  return {
    view,
    proj,
    viewProj,
    invViewProj: invertAffine(viewProj),
    width: sp.w,
    height: sp.h,
    pose: { eye: [eye[0]!, eye[1]!, eye[2]!], target: [0, 0, 0], up: [0, 1, 0], fovY: 0, near, far },
  };
}

function mulMat(a: Mat4, b: Mat4): Mat4 {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let v = 0;
      for (let k = 0; k < 4; k++) v += a[k * 4 + r]! * b[c * 4 + k]!;
      o[c * 4 + r] = v;
    }
  return o;
}

/** The inverse of an affine 4 × 4 (an orthographic camera's view-projection has no perspective row). */
function invertAffine(m: Mat4): Mat4 {
  const a = m[0]!, b = m[4]!, c = m[8]!, d = m[1]!, e = m[5]!, f = m[9]!, g = m[2]!, h = m[6]!, i = m[10]!;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  const inv = new Float64Array(16);
  const k = 1 / det;
  const r = [
    [A * k, -(b * i - c * h) * k, (b * f - c * e) * k],
    [B * k, (a * i - c * g) * k, -(a * f - c * d) * k],
    [C * k, -(a * h - b * g) * k, (a * e - b * d) * k],
  ];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) inv[col * 4 + row] = r[row]![col]!;
  const tx = m[12]!, ty = m[13]!, tz = m[14]!;
  for (let row = 0; row < 3; row++) inv[12 + row] = -(r[row]![0]! * tx + r[row]![1]! * ty + r[row]![2]! * tz);
  inv[15] = 1;
  return inv;
}

/** The cubes' and the plinth's colours, both views (game art, DESIGN.md section 9; never page chrome). */
export const BP_ART = {
  ice: "#eef5ff", // design-lint-ignore: game art (an ice-white ceramic cube)
  iceTop: "#ffffff", // design-lint-ignore: game art (a cube's lit top)
  iceLeft: "#cfdcf0", // design-lint-ignore: game art (a cube's key-lit side)
  iceRight: "#9fb1cf", // design-lint-ignore: game art (a cube's shaded side)
  gold: "#e8b94a", // design-lint-ignore: game art (the win's gold cube)
  goldTop: "#ffe39a", // design-lint-ignore: game art (a gold cube's top)
  goldLeft: "#d9a234", // design-lint-ignore: game art (a gold cube's lit side)
  goldRight: "#a8741a", // design-lint-ignore: game art (a gold cube's shade)
  graphite: "#3a3f4a", // design-lint-ignore: game art (the loss's graphite cube)
  graphiteTop: "#5a6070", // design-lint-ignore: game art (a graphite cube's top)
  graphiteLeft: "#434957", // design-lint-ignore: game art (a graphite cube's side)
  graphiteRight: "#2a2e37", // design-lint-ignore: game art (a graphite cube's shade)
  amber: "#ffb43a", // design-lint-ignore: game art (the reveal's spare cube, amber glass)
  navy: "#122a5c", // design-lint-ignore: game art (the base plate's navy lacquer)
  navyEdge: "#0a1a3d", // design-lint-ignore: game art (the plate's side)
  engrave: "#4f78c4", // design-lint-ignore: game art (the plate's engraved grid)
  brass: "#c9a456", // design-lint-ignore: game art (the plate's brass trim)
  walnut: "#4a2c17", // design-lint-ignore: game art (the walnut block)
  walnutLeft: "#5a361c", // design-lint-ignore: game art (the walnut's lit side)
  walnutRight: "#2e1a0c", // design-lint-ignore: game art (the walnut's shade)
  red: "#ff5a6e", // design-lint-ignore: game art (the loss's red light)
  warm: "#ffd27a", // design-lint-ignore: game art (the win's warm light)
} as const;
