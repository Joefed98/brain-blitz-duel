/**
 * Topsy-Turvy's 3D board, the light half (the Pattern redesign, 14 Dec 2026; display only, no three.js import). The
 * board is a DOM puzzle (topsyBoard.tsx), so its 3D view is laid over the board's own square box (the box the stage
 * measures and the frame centres) on a transparent canvas: the 2D board stays in the page under it, so every measure,
 * label and check reads what it always did.
 *
 * What the 3D view is told (`Topsy3dFrame`): the board, where each ball is, and when and how far each last rolled (the
 * board's own roll times, topsyBoard.tsx useRollDurations: squares × 45 ms), the last tilt's direction, and the round's
 * finish. Everything drawn is a pure function of that frame and the time (`ballAt`, `tipAt`, `finishAt`): the view
 * observes what replayTopsy decided and never decides anything itself.
 *
 * Frames (projection.ts): the board's box is the view world (S × S CSS px); the board lies on the plane y = 0 with its
 * centre at the scene's origin, x right and z toward the player, scaled by `fit.zoom`. The camera leans back
 * `TOPSY_LEAN_DEG` from straight down, so the slab reads as a real board leaning away (its near edge the widest), and
 * the board tips up to `TOPSY_TIP_DEG` toward each tilt while the balls roll.
 */
import { TOPSY_HOME, TOPSY_SIZE, type TopsyBoard } from "@/lib/duel/topsy";
import type { GravityDir } from "@/lib/duel/types";
import { cameraMatrices, project, topDownPose, type CameraMatrices, type CameraPose, type Vec3 } from "../projection";

/** The camera's lean back from straight down (degrees): the gallery's slab leans back ~20° under a strong perspective. */
export const TOPSY_LEAN_DEG = 20;
/** The camera's vertical field of view (degrees). */
export const TOPSY_FOV_DEG = 22;
/** How far the board tips toward a tilt (degrees), and a third of it for a tilt that moves nothing. */
export const TOPSY_TIP_DEG = 7;
export const TOPSY_NUDGE_TIP_DEG = 2;
/** The 2D board's tray inset round the grid (topsy.css `.topsy-measure` inset 1.6 %). */
export const TOPSY_GRID_INSET = 0.016;
/** The slab's thickness and the blocks' height, as shares of a square. */
export const TOPSY_SLAB_THICK = 1.1;
export const TOPSY_BLOCK_H = 0.5;
/** A ball's radius as a share of a square (the 2D ball is 80 % of a square across). */
export const TOPSY_BALL_R = 0.36;
/** A ball home sinks into its hole over this long after its roll ends (ms; the 2D drop's 90 ms + the kit's land). */
export const TOPSY_SINK_MS = 180;
/** The finishes' lengths (ms): the win's flare and the loss's settle and red rings. */
export const TOPSY_WIN_FLARE_MS = 900;
export const TOPSY_LOSS_RING_MS = 700;
/** The margin (px) kept between the drawn slab and the canvas's edges. */
const FIT_MARGIN = 2;

export interface TopsyMotion {
  /** The square it rolled from and to (a ball home rolls to its own hole's square). */
  from: number;
  to: number;
  /** When the roll started (performance.now ms) and how long it runs. */
  startMs: number;
  ms: number;
  /** It drops into its hole at the roll's end. */
  sinks: boolean;
}

export interface Topsy3dFrame {
  /** The board shown (its index in the round); a new one rebuilds the scene. */
  key: number;
  board: TopsyBoard;
  /** Each ball's square, or TOPSY_HOME. */
  balls: readonly number[];
  /** Each ball's latest roll (null: it has not moved on this board). */
  motions: readonly (TopsyMotion | null)[];
  /** The latest tilt: its direction, when it was made, the longest roll it caused (0 for a tilt that moves nothing). */
  tip: { dir: GravityDir; startMs: number; rollMs: number; small: boolean } | null;
  /** The round's in-world finish, once it plays. */
  finish: { kind: "win" | "loss"; startMs: number; reduced: boolean } | null;
  /** Until when something on the board moves (the draw loop stops after it). */
  busyUntil: number;
  /** gravityRev 10: the tray's quarter turns and the pivoting wall (0 as dealt, 1 turned), each with the change it is making. */
  turns?: TopsyEase;
  bar?: TopsyEase;
  /** The pivoting wall waits for a ball to leave its path. */
  barWaits?: boolean;
}

/** A figure easing from one value to another. */
export interface TopsyEase {
  from: number;
  to: number;
  startMs: number;
  ms: number;
}
export const easeAt = (e: TopsyEase | undefined, now: number): number => (e ? e.from + (e.to - e.from) * smooth(e.ms > 0 ? (now - e.startMs) / e.ms : 1) : 0);
export const easeTo = (e: TopsyEase | undefined, to: number, now: number, ms: number): TopsyEase => ({ from: easeAt(e, now), to, startMs: now, ms });

/**
 * A switch cup's ring in a 24 x 24 box (gravityRev 10), drawn outside the hole's own: dashed for the wall's switch, a solid
 * arc for the tray's, each with an arrow head at the top pointing the way it turns.
 */
export function topsySwitchMark(kind: "bar" | "spin", dir: 1 | -1): { ring: string; dash: number[]; head: string } {
  return {
    ring: kind === "bar" ? "M12 1.2a10.8 10.8 0 1 0 0.001 0Z" : dir === 1 ? "M17.4 2.65A10.8 10.8 0 1 1 9.2 1.57" : "M6.6 2.65A10.8 10.8 0 1 0 14.8 1.57",
    dash: kind === "bar" ? [3.4, 2.3] : [],
    head: dir === 1 ? "M10.5 -2.4L17 1.4L10.5 5.2Z" : "M13.5 -2.4L7 1.4L13.5 5.2Z",
  };
}

/** A fresh frame for a board (nothing moving). */
export function topsyFrame(key: number, board: TopsyBoard, balls: readonly number[]): Topsy3dFrame {
  return { key, board, balls, motions: balls.map(() => null), tip: null, finish: null, busyUntil: 0 };
}

/** The square a ball rests on: its own, or its hole's once home. */
export function restSquare(board: TopsyBoard, balls: readonly number[], i: number): number {
  const b = balls[i]!;
  return b === TOPSY_HOME ? board.holes[i]! : b;
}

/** The board's geometry for a box of `S` px: the grid's inset, a square's size, and a square's centre on the board. */
export function boardGeometry(S: number): { inset: number; cell: number; half: number; centre: (square: number) => [number, number] } {
  const inset = S * TOPSY_GRID_INSET;
  const cell = (S - 2 * inset) / TOPSY_SIZE;
  const half = S / 2;
  return {
    inset,
    cell,
    half,
    centre: (square) => [-half + inset + ((square % TOPSY_SIZE) + 0.5) * cell, -half + inset + (Math.floor(square / TOPSY_SIZE) + 0.5) * cell],
  };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * A ball at time `now`: its place on the board (x, z), how far it has sunk into its hole (0–1), the distance rolled in
 * its latest roll so far (px, for the rolling turn) and the roll's direction. The roll runs at one constant speed, as
 * the 2D board's linear transition does, so balls in a line keep their spacing.
 */
export function ballAt(frame: Topsy3dFrame, S: number, i: number, now: number): { x: number; z: number; sink: number; rolled: number; dir: [number, number] } {
  const g = boardGeometry(S);
  const m = frame.motions[i];
  const home = frame.balls[i] === TOPSY_HOME;
  if (!m) {
    const [x, z] = g.centre(restSquare(frame.board, frame.balls, i));
    return { x, z, sink: home ? 1 : 0, rolled: 0, dir: [0, 0] };
  }
  const [ax, az] = g.centre(m.from);
  const [bx, bz] = g.centre(m.to);
  const u = m.ms > 0 ? clamp01((now - m.startMs) / m.ms) : 1;
  const len = Math.hypot(bx - ax, bz - az);
  const dir: [number, number] = len > 0 ? [(bx - ax) / len, (bz - az) / len] : [0, 0];
  const sink = m.sinks ? clamp01((now - m.startMs - m.ms) / TOPSY_SINK_MS) : home ? 1 : 0;
  return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, sink, rolled: len * u, dir };
}

/**
 * The board's tip at time `now`, as rotations about x (toward / away from the player) and z (left / right), radians:
 * up toward the tilt in 90 ms, held while the balls roll, back over 200 ms; a tilt that moves nothing nods a third as
 * far in 180 ms. A loss's finish settles the board flat at once.
 */
export function tipAt(frame: Topsy3dFrame, now: number): { rx: number; rz: number } {
  const t = frame.tip;
  if (!t || (frame.finish?.kind === "loss" && now >= frame.finish.startMs)) return { rx: 0, rz: 0 };
  const age = now - t.startMs;
  let a: number;
  if (t.small) {
    a = age < 0 || age > 180 ? 0 : Math.sin((Math.PI * age) / 180);
  } else {
    const up = 90, hold = Math.max(up, t.rollMs), down = 200;
    if (age < 0 || age > hold + down) a = 0;
    else if (age < up) a = smooth(age / up);
    else if (age < hold) a = 1;
    else a = 1 - smooth((age - hold) / down);
  }
  const deg = (t.small ? TOPSY_NUDGE_TIP_DEG : TOPSY_TIP_DEG) * a;
  const r = (deg * Math.PI) / 180;
  // Up tips the far side down (−x rotation), Down the near side; Left the left side down (+z), Right the right.
  if (t.dir === "U") return { rx: -r, rz: 0 };
  if (t.dir === "D") return { rx: r, rz: 0 };
  if (t.dir === "L") return { rx: 0, rz: r };
  if (t.dir === "R") return { rx: 0, rz: -r };
  return { rx: 0, rz: 0 };
}

function smooth(u: number): number {
  const v = clamp01(u);
  return v * v * (3 - 2 * v);
}

/**
 * The finish's light at time `now` (0 → 1 → its resting level): the win's hole rings flare twice and stay lit; the
 * loss's red rings grow in and stay. Reduced motion: straight to the resting level after a short fade.
 */
export function finishAt(frame: Topsy3dFrame, now: number): { win: number; loss: number } {
  const f = frame.finish;
  if (!f || now < f.startMs) return { win: 0, loss: 0 };
  const age = now - f.startMs;
  if (f.reduced) {
    const v = clamp01(age / 240) * 0.75;
    return f.kind === "win" ? { win: v, loss: 0 } : { win: 0, loss: clamp01(age / 240) };
  }
  if (f.kind === "win") {
    const u = clamp01(age / TOPSY_WIN_FLARE_MS);
    // Two flares, then the steady glow (0.75).
    const pulse = u < 1 ? Math.abs(Math.sin(u * Math.PI * 2)) : 0;
    return { win: Math.max(0.75 * smooth(u * 3), pulse), loss: 0 };
  }
  return { win: 0, loss: smooth(age / TOPSY_LOSS_RING_MS) };
}

/**
 * The camera, and the zoom that fits the whole slab (at any tip) across the board's S px width. A leaned slab is drawn
 * shorter than it is wide, so the 3D view's box is only `height` tall (the slab's drawn height at any tip, plus its
 * margins): the camera is the S × S fit's own, its field of view cut to that height round the same centre, so every
 * point lands on the same pixel row relative to the centre (the same scale) and the ring row sits just above the slab.
 */
export interface TopsyFit {
  zoom: number;
  /** The 3D view's box height (px; its width is S). */
  height: number;
  pose: CameraPose;
  cam: CameraMatrices;
}

/** A board point (x, y up, z) → the scene, tipped and zoomed. */
export function boardToScene(p: Vec3, zoom: number, rx = 0, rz = 0): Vec3 {
  // Rotate about z (left / right), then about x (toward / away), about the board's centre.
  const [x0, y0, z0] = p;
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const x1 = x0 * cz - y0 * sz, y1 = x0 * sz + y0 * cz;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y2 = y1 * cx - z0 * sx, z2 = y1 * sx + z0 * cx;
  return [x1 * zoom, y2 * zoom, z2 * zoom];
}

/** The slab's corners (top face and underside) on a box of S px. */
function slabCorners(S: number): Vec3[] {
  const h = S / 2, cell = boardGeometry(S).cell, d = cell * TOPSY_SLAB_THICK, top = cell * TOPSY_BLOCK_H;
  const out: Vec3[] = [];
  for (const x of [-h, h]) for (const z of [-h, h]) for (const y of [top, -d]) out.push([x, y, z]);
  return out;
}

const fits = new Map<number, TopsyFit>();

/** The fitted camera for a box of `S` px (cached by size): the slab at rest and at every full tip inside the box. */
export function topsyFit(S: number): TopsyFit {
  const key = Math.round(S * 4);
  const cached = fits.get(key);
  if (cached) return cached;
  const tip = (TOPSY_TIP_DEG * Math.PI) / 180;
  const tips: [number, number][] = [[0, 0], [tip, 0], [-tip, 0], [0, tip], [0, -tip]];
  const corners = slabCorners(S);
  let zoom = 1, shiftZ = 0;
  let pose = topDownPose(S, S, { leanDeg: TOPSY_LEAN_DEG, fovY: TOPSY_FOV_DEG, target: [0, 0, 0] });
  let cam = cameraMatrices(pose, S, S);
  for (let pass = 0; pass < 8; pass++) {
    pose = topDownPose(S, S, { leanDeg: TOPSY_LEAN_DEG, fovY: TOPSY_FOV_DEG, target: [0, 0, shiftZ] });
    cam = cameraMatrices(pose, S, S);
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const [rx, rz] of tips)
      for (const c of corners) {
        const s = project(cam, boardToScene(c, zoom, rx, rz));
        l = Math.min(l, s.x); r = Math.max(r, s.x); t = Math.min(t, s.y); b = Math.max(b, s.y);
      }
    const k = Math.min((S - 2 * FIT_MARGIN) / (r - l), (S - 2 * FIT_MARGIN) / (b - t));
    zoom *= k;
    // Centre the drawn slab vertically: move the camera's target along z by the screen offset (≈ px per unit at zoom).
    const off = (t + b) / 2 - S / 2;
    shiftZ += off * 0.9;
  }
  // The drawn height at every tip, and the camera cut to it (the same eye and target, a narrower field of view).
  let t = Infinity, b = -Infinity;
  for (const [rx, rz] of tips)
    for (const c of corners) {
      const p = project(cam, boardToScene(c, zoom, rx, rz));
      t = Math.min(t, p.y); b = Math.max(b, p.y);
    }
  const height = Math.min(S, Math.ceil(b - t + 2 * FIT_MARGIN));
  const half = (TOPSY_FOV_DEG * Math.PI) / 360;
  const fovY = (2 * Math.atan(Math.tan(half) * (height / S)) * 180) / Math.PI;
  const cut = topDownPose(S, height, { leanDeg: TOPSY_LEAN_DEG, fovY, target: [0, 0, shiftZ] });
  const fit = { zoom, height, pose: cut, cam: cameraMatrices(cut, S, height) };
  fits.set(key, fit);
  return fit;
}

/** The drawn slab's screen box at rest (px in the S × height view), for the checks. */
export function topsyDrawnBox(S: number): { left: number; top: number; right: number; bottom: number } {
  const { cam, zoom } = topsyFit(S);
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (const c of slabCorners(S)) {
    const s = project(cam, boardToScene(c, zoom));
    l = Math.min(l, s.x); r = Math.max(r, s.x); t = Math.min(t, s.y); b = Math.max(b, s.y);
  }
  return { left: l, top: t, right: r, bottom: b };
}

/**
 * The balls' and holes' marks (topsyBoard.tsx MARKS, the same shapes in a 24 × 24 box as SVG path data), drawn on the
 * 3D board's holes and over each ball, so a colour is never the only way to tell two balls apart.
 */
export const TOPSY_MARK_PATHS: readonly string[] = [
  "M12 7.8a4.2 4.2 0 1 0 0.001 0Z",
  "M12 6.5 L17.5 16.5 H6.5 Z",
  "M8.5 7.5h7a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z",
  "M12 5.5 L18.5 12 L12 18.5 L5.5 12 Z",
  "M10.2 6h3.6v4.2H18v3.6h-4.2V18h-3.6v-4.2H6v-3.6h4.2z",
  "M6.5 10h11a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z",
  "M12 18 C5 13.5 5.5 7.5 9.2 7.5 C10.7 7.5 11.6 8.4 12 9.3 C12.4 8.4 13.3 7.5 14.8 7.5 C18.5 7.5 19 13.5 12 18 Z",
  "M15.5 5.8 A6.6 6.6 0 1 0 15.5 18.2 A7.5 7.5 0 0 1 15.5 5.8 Z",
];
