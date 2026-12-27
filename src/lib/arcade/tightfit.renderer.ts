/**
 * Tight Fit's art: the signed December 2026 look (PR 986, stage 2), a steel wall coming down a lit tunnel under a night sky,
 * and a crystal of amber glass. The steel is rendered (scripts/tightfit-art, public/tightfit); the crystal, the hole and all
 * the light are drawn here in world px (390 across; `tightFitView` puts the tunnel in the play area).
 *
 * The camera is the mockup's: 60 units off and straight on, a unit 10 px, its vanishing point over the crystal. So a wall
 * keeps its shape as it comes, and at the crystal its hole is exactly the size of the crystal's front (the bounds rule).
 * The crystal leans back a little so its top shows, and squares up as the wall arrives.
 *
 * Display only: it reads the sim's state (lib/arcade/tightfit.ts) and never writes to it.
 */
import type { RoundOutcome } from "@/lib/roundEnd/types";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { artCanvas, artContext, deviceLayer, type ArtCanvas } from "./cache.renderer";
import { clamp01, easeStep, gameSheet, scatter, sheetsReady, softGlow, throwSparks, darkFoot, dimForBox, sinkFoot } from "./gameSheets.renderer";
import { HUD_PILL_FONT } from "./hudPill.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";
import {
  TF_CRASH_PAUSE,
  TF_PACE,
  TF_PASS_PAUSE,
  TF_SIDE,
  TF_TURN_TICKS,
  tfCubes,
  tfHoleSquares,
  tightFitIsOver,
  tightFitWon,
  TIGHT_FIT_LEVEL_SPECS,
  type TightFitCube,
  type TightFitLevel,
  type TightFitState,
  type TightFitWall,
} from "./tightfit";

export const TF_W = 390;
export const TF_H = 640;
/** The finishes' lengths (ms). */
export const TIGHT_FIT_FINISH_MS = { win: 3_800, loss: 3_200 } as const;
export const tightFitOutcome = (s: TightFitState): RoundOutcome => (tightFitWon(s) ? { result: "win" } : { result: "loss", cause: "crash" });

/** Every picture the game draws (preloaded by its stage). */
export const TIGHT_FIT_SHEETS: readonly string[] = ["tightfit/wall", "tightfit/rib", "tightfit/sky-win", "tightfit/sky-loss"];
export const tightFitSky = (level: TightFitLevel): string => `tightfit/sky-${level}`;

const STRIP: Readonly<Record<TightFitLevel | "loss" | "win", string>> = {
  easy: "77,140,255",
  normal: "31,214,176",
  hard: "146,104,255",
  expert: "255,47,138",
  loss: "255,64,44",
  win: "255,181,46",
};
const FAR: Readonly<Record<TightFitLevel | "loss" | "win", string>> = { easy: "#7fc8ff", normal: "#8ff0d8", hard: "#b9a4ff", expert: "#ff9ad0", loss: "#ff9a6a", win: "#ffd98a" };
const AMBER = "255,176,48";
const GOLD = "#e2c07a";
const GOLD_BRIGHT = "#ffc94a";
const CYAN = "#22e4ff";
const RED = "#ff5a72";

/** The camera's distance and a cube's side, in units; a unit is 10 px at the crystal. */
const DIST = 60;
const CUBE = 5.8;
/** The wall starts this far off. */
const DEEP = 105;
/** The crystal's middle under the vanishing point, and the floor's and the walls' tops, all in px at the crystal. */
const DROP = 325;
const FLOOR = DROP + 142;
const TOP = DROP - 332;
const SIDE = 246;
const BAY = 13;
const LEAN = 0.42;

export interface TightFitView {
  k: number;
  ox: number;
  oy: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** The vanishing point. */
  x: number;
  y: number;
}
/** The tunnel in a play area of `width` by `height` CSS px. */
export function tightFitView(width: number, height: number): TightFitView {
  const k = Math.min(width / TF_W, height / TF_H) || 1;
  const ox = (width - TF_W * k) / 2;
  const oy = (height - TF_H * k) / 2;
  const top = -oy / k;
  const bottom = (height - oy) / k;
  // The mockup's play area is 792 tall: where there is less, the sky gives up most of it.
  return { k, ox, oy, left: -ox / k, top, right: (width - ox) / k, bottom, x: TF_W / 2, y: top + 235 + (Math.min(1000, bottom - top) - 792) * 0.72 };
}
/** The size of a thing `z` units beyond the crystal's front, against its size there. */
const scaleAt = (z: number): number => DIST / Math.max(6, DIST + z);

/* ---- The tunnel ---- */

function paintSky(c: CanvasRenderingContext2D, v: TightFitView, name: string, tall: number): void {
  c.fillStyle = "#070a1c";
  c.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  const sky = gameSheet(name);
  if (!sky) return;
  const wide = Math.max(v.right - v.left, (tall * sky.naturalWidth) / sky.naturalHeight, TF_W);
  const high = (wide * sky.naturalHeight) / sky.naturalWidth;
  c.drawImage(sky, v.x - wide / 2, v.top, wide, high);
}

/** What stands still: the sky, the dark walls and floor, and the light at the tunnel's end. */
function paintTunnel(c: CanvasRenderingContext2D, v: TightFitView, mood: TightFitLevel | "loss"): void {
  paintSky(c, v, mood === "loss" ? "tightfit/sky-loss" : tightFitSky(mood), v.y - v.top + 60);
  const far = scaleAt(DEEP + 45);
  const near = 5;
  const quad = (pts: readonly (readonly [number, number])[], fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  const floor = c.createLinearGradient(0, v.y + FLOOR * far, 0, v.bottom);
  floor.addColorStop(0, "#1c2c5c");
  floor.addColorStop(0.2, "#0b1330");
  floor.addColorStop(0.6, "#060a1b");
  floor.addColorStop(1, "#03050f");
  quad([[v.x - SIDE * far, v.y + FLOOR * far], [v.x + SIDE * far, v.y + FLOOR * far], [v.x + SIDE * near, v.y + FLOOR * near], [v.x - SIDE * near, v.y + FLOOR * near]], floor);
  for (const a of [-1, 1]) {
    const g = c.createLinearGradient(v.x + a * SIDE * far, 0, v.x + a * SIDE, 0);
    g.addColorStop(0, "#17244f");
    g.addColorStop(0.5, "#0a1129");
    g.addColorStop(1, "#050816");
    quad([[v.x + a * SIDE * far, v.y + TOP * far], [v.x + a * SIDE * near, v.y + TOP * near], [v.x + a * SIDE * near, v.y + FLOOR * near], [v.x + a * SIDE * far, v.y + FLOOR * far]], g);
  }
  const end = c.createLinearGradient(0, v.y, 0, v.y + FLOOR * far);
  end.addColorStop(0, FAR[mood]);
  end.addColorStop(1, "#16306e");
  quad([[v.x - SIDE * far, v.y + TOP * far], [v.x + SIDE * far, v.y + TOP * far], [v.x + SIDE * far, v.y + FLOOR * far], [v.x - SIDE * far, v.y + FLOOR * far]], end);
  softGlow(c, v.x, v.y + 40, 170, STRIP[mood], 0.5);
}

/** Where the rib's picture has steel, as shares of it: the two posts and the sleeper (which runs under them a little way). */
const RIB_PARTS = [[0, 0, 0.16, 1], [0.84, 0, 0.16, 1], [0.15, 0.9, 0.7, 0.075]] as const;

/** The ribs, their lit strips and the lane's dashes, `run` units further along than at the start; only those nearer than `from`. */
function drawRibs(ctx: CanvasRenderingContext2D, v: TightFitView, run: number, rgb: string, from: number, to: number): void {
  const rib = gameSheet("tightfit/rib");
  const off = ((run % BAY) + BAY) % BAY;
  const lit = `rgb(${rgb})`;
  for (let i = 11; i >= -2; i--) {
    const z = i * BAY - off;
    if (z > from || z <= to || z < -44) continue;
    const k = scaleAt(z);
    const fog = clamp01(1.15 - z / 150);
    ctx.save();
    ctx.globalAlpha = fog;
    // The lane: a dash a bay, either side.
    const k1 = scaleAt(z + 9);
    for (const a of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(v.x + a * 87 * k, v.y + (FLOOR - 9) * k);
      ctx.lineTo(v.x + a * 93 * k, v.y + (FLOOR - 9) * k);
      ctx.lineTo(v.x + a * 93 * k1, v.y + (FLOOR - 9) * k1);
      ctx.lineTo(v.x + a * 87 * k1, v.y + (FLOOR - 9) * k1);
      ctx.closePath();
      ctx.fillStyle = "#e9f1ff";
      ctx.fill();
      if (z < 60) softGlow(ctx, v.x + a * 90 * k, v.y + (FLOOR - 9) * k - 14 * k, 34 * k, rgb, 0.5);
    }
    if (rib) {
      // 60 by 54 units about the middle of the walls (9.5 units over the crystal). Only the posts and the sleeper are drawn: the
      // picture is clear between them, and a near rib would lay that over the whole screen.
      const x = v.x - 300 * k;
      const y = v.y + (DROP - 95 - 270) * k;
      const { naturalWidth: rw, naturalHeight: rh } = rib;
      for (const [px, py, pw, ph] of RIB_PARTS) ctx.drawImage(rib, px * rw, py * rh, pw * rw, ph * rh, x + px * 600 * k, y + py * 540 * k, pw * 600 * k, ph * 540 * k);
    } else {
      ctx.strokeStyle = "#2a355c";
      ctx.lineWidth = 20 * k;
      ctx.beginPath();
      ctx.moveTo(v.x - SIDE * k, v.y + TOP * k);
      ctx.lineTo(v.x - SIDE * k, v.y + FLOOR * k);
      ctx.lineTo(v.x + SIDE * k, v.y + FLOOR * k);
      ctx.lineTo(v.x + SIDE * k, v.y + TOP * k);
      ctx.stroke();
    }
    for (const a of [-1, 1]) {
      const x = v.x + a * 232 * k;
      const y0 = v.y + (TOP + 47) * k;
      const y1 = v.y + (FLOOR - 47) * k;
      ctx.globalAlpha = fog * 0.35;
      ctx.fillStyle = lit;
      ctx.fillRect(x - 7 * k, y0 - 3 * k, 14 * k, y1 - y0 + 6 * k);
      ctx.globalAlpha = fog;
      ctx.fillStyle = "#f2f6ff";
      ctx.fillRect(x - 2.4 * k, y0, 4.8 * k, y1 - y0);
    }
    ctx.restore();
  }
}

/* ---- The wall ---- */

const loops = new Map<number, (readonly [number, number])[][]>();
/** The hole's outline, in squares from its box's top left corner: its loops, corners only. */
export function tightFitHoleLoops(hole: number): (readonly [number, number])[][] {
  const known = loops.get(hole);
  if (known) return known;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < TF_SIDE && y < TF_SIDE && (hole & (1 << (y * TF_SIDE + x))) !== 0;
  // Edges that keep the hole on their right, by where they start.
  const edges = new Map<string, [number, number][]>();
  const add = (x0: number, y0: number, x1: number, y1: number) => {
    const key = `${x0},${y0}`;
    edges.set(key, [...(edges.get(key) ?? []), [x1, y1]]);
  };
  for (const { x, y } of tfHoleSquares(hole)) {
    if (!on(x, y - 1)) add(x, y, x + 1, y);
    if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!on(x - 1, y)) add(x, y + 1, x, y);
  }
  const out: (readonly [number, number])[][] = [];
  for (;;) {
    const start = [...edges].find(([, to]) => to.length)?.[0];
    if (!start) break;
    let at = start.split(",").map(Number) as [number, number];
    const path: [number, number][] = [];
    let dir: [number, number] = [0, 0];
    for (;;) {
      const next = edges.get(at.join())!;
      if (!next.length) break;
      // Where two squares touch at a corner, turn back into the same one.
      const pick = Math.max(0, next.findIndex(([x, y]) => dir[0] * (y - at[1]) - dir[1] * (x - at[0]) > 0));
      const [to] = next.splice(pick, 1);
      const go: [number, number] = [to![0] - at[0], to![1] - at[1]];
      if (go[0] !== dir[0] || go[1] !== dir[1]) path.push(at);
      dir = go;
      at = to!;
    }
    out.push(path);
  }
  loops.set(hole, out);
  return out;
}
const holeSize = (hole: number): { w: number; h: number } => {
  const squares = tfHoleSquares(hole);
  return { w: Math.max(...squares.map((q) => q.x)) + 1, h: Math.max(...squares.map((q) => q.y)) + 1 };
};

interface WallLook {
  /** Units beyond the crystal's front (less than 0: past it). */
  z: number;
  alpha: number;
  rgb: string;
  /** The hole's light: white hot as a rule, red after a crash. */
  hot: string;
  hotRgb: string;
}

/** The wall's steel at the picture's corner: night on it, then the strips' colour from either side. */
function paintSteel(c: CanvasRenderingContext2D, wide: number, high: number, rgb: string): void {
  const steel = gameSheet("tightfit/wall");
  if (steel) c.drawImage(steel, 0, 0, wide, high);
  else {
    const g = c.createLinearGradient(0, 0, 0, high);
    g.addColorStop(0, "#9aa6c8");
    g.addColorStop(1, "#28345e");
    c.fillStyle = g;
    c.fillRect(0, 0, wide, high);
  }
  c.fillStyle = "rgba(4,6,30,0.26)";
  c.fillRect(0, 0, wide, high);
  c.globalCompositeOperation = "lighter";
  for (const a of [0, 1]) {
    const g = c.createLinearGradient(a ? wide : 0, 0, a ? wide * 0.68 : wide * 0.32, 0);
    g.addColorStop(0, `rgba(${rgb},0.5)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, wide, high);
  }
  c.globalCompositeOperation = "source-over";
}
const steels = new Map<string, ArtCanvas>();
/** The same, painted once a colour and kept; null until the picture is in, or where there is no canvas to keep it on. */
function litSteel(rgb: string): ArtCanvas | null {
  const known = steels.get(rgb);
  if (known) return known;
  const steel = gameSheet("tightfit/wall");
  const canvas = steel && artCanvas(steel.naturalWidth, steel.naturalHeight);
  const c = canvas && artContext(canvas);
  if (!c) return null;
  paintSteel(c as CanvasRenderingContext2D, canvas.width, canvas.height, rgb);
  steels.set(rgb, canvas);
  return canvas;
}

function drawWall(ctx: CanvasRenderingContext2D, v: TightFitView, wall: TightFitWall, o: WallLook): void {
  if (o.alpha <= 0) return;
  const { w, h } = holeSize(wall.hole);
  const side = CUBE * 10;
  const at = (z: number) => {
    const k = scaleAt(z);
    return { k, x: (n: number) => v.x + (n - w / 2) * side * k, y: (n: number) => v.y + (DROP + (n - h / 2) * side) * k };
  };
  const front = at(o.z);
  const back = at(o.z + 3);
  const { k } = front;
  const x0 = v.x - 230 * k;
  const y0 = v.y + (DROP - 330) * k;
  const wide = 460 * k;
  const high = 470 * k;
  const outline = (p: typeof front) => {
    for (const loop of tightFitHoleLoops(wall.hole)) {
      loop.forEach(([x, y], i) => (i ? ctx.lineTo(p.x(x), p.y(y)) : ctx.moveTo(p.x(x), p.y(y))));
      ctx.closePath();
    }
  };
  ctx.save();
  ctx.globalAlpha = o.alpha;
  ctx.lineJoin = "round";
  // The wall's thickness, seen through the hole.
  ctx.save();
  ctx.beginPath();
  outline(front);
  ctx.clip();
  for (const loop of tightFitHoleLoops(wall.hole))
    loop.forEach(([x, y], i) => {
      const [p, q] = loop[(i + 1) % loop.length]!;
      const flat = y === q;
      ctx.fillStyle = flat ? "#a9bdee" : "#6d84c4";
      ctx.beginPath();
      ctx.moveTo(front.x(x), front.y(y));
      ctx.lineTo(front.x(p), front.y(q));
      ctx.lineTo(back.x(p), back.y(q));
      ctx.lineTo(back.x(x), back.y(y));
      ctx.closePath();
      ctx.fill();
    });
  ctx.restore();
  // The steel, with the hole left out.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, wide, high);
  outline(front);
  ctx.clip("evenodd");
  const lit = litSteel(o.rgb);
  if (lit) ctx.drawImage(lit, x0, y0, wide, high);
  else {
    ctx.translate(x0, y0);
    paintSteel(ctx, wide, high, o.rgb);
    ctx.translate(-x0, -y0);
  }
  // The seams of the squares left in, so a hole's size can be counted.
  ctx.strokeStyle = "rgba(4,8,24,0.75)";
  ctx.lineWidth = Math.max(0.8, 1.6 * k);
  ctx.beginPath();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(wall.hole & (1 << (y * TF_SIDE + x)))) ctx.rect(front.x(x), front.y(y), side * k, side * k);
  ctx.stroke();
  ctx.restore();
  // The lit edge: its middle line stands on the hole's own edge.
  softGlow(ctx, v.x, v.y + DROP * k, side * 1.9 * k, o.hotRgb, 0.5);
  ctx.beginPath();
  outline(front);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = `rgba(${o.hotRgb},0.22)`;
  ctx.lineWidth = 13 * k + 2;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${o.hotRgb},0.4)`;
  ctx.lineWidth = 7 * k + 1.2;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = o.hot;
  ctx.lineWidth = 3.4 * k + 0.8;
  ctx.stroke();
  ctx.restore();
}

/* ---- The crystal ---- */

type P3 = [number, number, number];
const FACES: readonly { n: P3; c: readonly P3[] }[] = [
  { n: [1, 0, 0], c: [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]] },
  { n: [-1, 0, 0], c: [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]] },
  { n: [0, 1, 0], c: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
  { n: [0, -1, 0], c: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], c: [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1]] },
  { n: [0, 0, -1], c: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]] },
];
/** x right, y down, z away: turned about an axis by `a`. */
const about = (axis: number, a: number, [x, y, z]: P3): P3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return axis === 0 ? [x, y * c - z * s, y * s + z * c] : axis === 1 ? [x * c + z * s, y, -x * s + z * c] : [x * c - y * s, x * s + y * c, z];
};
/** The axis and the way of each turn, matching the sim's matrices. */
const TURN_AXIS: readonly (readonly [number, number])[] = [
  [1, 1],
  [1, -1],
  [0, -1],
  [0, 1],
  [2, 1],
  [2, -1],
];

export interface CrystalLook {
  /** The screen place of its middle where it stands, and the vanishing point. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** px a cube at its front. */
  side: number;
  lean?: number;
  /** A turn still showing: the turn and how much of it is left (1 to 0). */
  turn?: { k: number; left: number };
  spin?: number;
  grow?: number;
  /** Flying apart, 0 to 1. */
  split?: number;
  alpha?: number;
}

const FACE_LIGHT: readonly (readonly [string, string])[] = [
  // Sides, tops, undersides, fronts: near corner to far corner.
  ["#ffa024", "#c85c06"],
  ["#ffd75a", "#ffac1c"],
  ["#c2600a", "#843c04"],
  ["#ffae30", "#f27c0a"],
];

/** A crystal of joined glass cubes, its front plane on the picture's own plane (so its outline there is exactly its squares). */
export function drawCrystal(ctx: CanvasRenderingContext2D, cubes: readonly TightFitCube[], o: CrystalLook): void {
  const mid = [0, 1, 2].map((k) => (Math.min(...cubes.map((c) => c[k]!)) + Math.max(...cubes.map((c) => c[k]!))) / 2);
  const split = o.split ?? 0;
  const grow = o.grow ?? 1;
  const has = new Set(cubes.map((c) => c.join()));
  const place = (p: P3): P3 => {
    let q = p;
    if (o.turn) q = about(TURN_AXIS[o.turn.k]![0], (-TURN_AXIS[o.turn.k]![1] * o.turn.left * Math.PI) / 2, q);
    if (o.spin) q = about(1, o.spin, q);
    return about(0, o.lean ?? 0, q);
  };
  const cells = cubes.map((c, i) => {
    const m: P3 = [c[0] - mid[0]!, c[1] - mid[1]!, c[2] - mid[2]!];
    const throwBy = (n: number) => (scatter(n, i * 7 + 3) - 0.5) * 2;
    const at = split ? ([m[0] * (1 + split * 0.5) + throwBy(1) * split * 0.85, m[1] * (1 + split * 0.5) + throwBy(2) * split * 0.85, m[2] - split * scatter(3, i)] as P3) : m;
    const turn: P3 = split ? [throwBy(4) * split * 1.1, throwBy(5) * split * 1.1, throwBy(6) * split * 1.2] : [0, 0, 0];
    const corner = (p: P3): P3 => {
      let q: P3 = [p[0] / 2, p[1] / 2, p[2] / 2];
      if (split) q = about(2, turn[2], about(1, turn[1], about(0, turn[0], q)));
      return place([at[0] + q[0], at[1] + q[1], at[2] + q[2]]);
    };
    return { c, faces: FACES.filter((f) => split > 0 || !has.has([c[0] + f.n[0], c[1] + f.n[1], c[2] + f.n[2]].join())).map((f) => ({ f, pts: f.c.map(corner) })), mid: place(at) };
  });
  // Everything stands behind the front plane.
  let front = Infinity;
  for (const cell of cells) for (const { pts } of cell.faces) for (const p of pts) front = Math.min(front, p[2]);
  const size = o.side * grow;
  const deep = (z: number) => DIST / (DIST + (z - front) * CUBE);
  const screen = (p: P3): [number, number] => {
    const k = deep(p[2]);
    return [o.vx + (o.x - o.vx + p[0] * size) * k, o.vy + (o.y - o.vy + p[1] * size) * k];
  };
  // The eye, in cubes, from the crystal's middle.
  const eye: P3 = [(o.vx - o.x) / size, (o.vy - o.y) / size, front - DIST / CUBE];
  const away = (p: P3) => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
  cells.sort((a, b) => away(b.mid) - away(a.mid));
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.lineJoin = "round";
  softGlow(ctx, o.x, o.y, size * 2.6, AMBER, 0.42);
  for (const cell of cells)
    for (const { pts } of cell.faces) {
      const [a, b, , d] = pts as [P3, P3, P3, P3];
      const u: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const w: P3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const mid3: P3 = [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2, (b[2] + d[2]) / 2];
      let n: P3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      // Outward is away from its cube's middle.
      const out = n[0] * (mid3[0] - cell.mid[0]) + n[1] * (mid3[1] - cell.mid[1]) + n[2] * (mid3[2] - cell.mid[2]);
      if (out < 0) n = [-n[0], -n[1], -n[2]];
      if (n[0] * (eye[0] - mid3[0]) + n[1] * (eye[1] - mid3[1]) + n[2] * (eye[2] - mid3[2]) <= 0.001) continue;
      const s = pts.map(screen);
      const light = -n[1] > 0.62 ? 1 : n[1] > 0.62 ? 2 : Math.abs(n[0]) > 0.62 ? 0 : 3;
      const [near, far] = FACE_LIGHT[light]!;
      const xs = s.map((p) => p[0]);
      const ys = s.map((p) => p[1]);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const y0 = Math.min(...ys);
      const y1 = Math.max(...ys);
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, near);
      g.addColorStop(1, far);
      const face = () => {
        ctx.beginPath();
        s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
      };
      face();
      ctx.fillStyle = g;
      ctx.fill();
      // The core's light through the glass, and one hard glint.
      ctx.save();
      ctx.clip();
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.72);
      core.addColorStop(0, light === 1 ? "rgba(255,240,150,0.6)" : "rgba(255,206,90,0.4)");
      core.addColorStop(1, "rgba(255,190,60,0)");
      ctx.fillStyle = core;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (light === 3) {
        ctx.fillStyle = "rgba(255,255,240,0.4)";
        ctx.fillRect(x0 + (x1 - x0) * 0.12, y0 + (y1 - y0) * 0.1, (x1 - x0) * 0.5, Math.max(1, size * 0.05));
      }
      ctx.restore();
      face();
      ctx.strokeStyle = "rgba(255,214,110,0.45)";
      ctx.lineWidth = size * 0.1;
      ctx.stroke();
      ctx.strokeStyle = "#fff3c4";
      ctx.lineWidth = Math.max(1, size * 0.042);
      ctx.stroke();
    }
  ctx.restore();
}

/* ---- Light, words and the line at the top ---- */

function drawStreaks(ctx: CanvasRenderingContext2D, v: TightFitView, run: number, strong: number): void {
  if (strong <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const a = scatter(i, 1) * Math.PI * 2;
    const u = (scatter(i, 2) + run / 60) % 1;
    const d = 110 + u * u * 420;
    const l = (24 + 80 * scatter(i, 3)) * (0.4 + u);
    ctx.strokeStyle = `rgba(200,220,255,${(0.06 + 0.2 * scatter(i, 4)) * strong * Math.sin(Math.PI * u)})`;
    ctx.lineWidth = 0.7 + 1.5 * scatter(i, 5) * u;
    ctx.beginPath();
    ctx.moveTo(v.x + Math.cos(a) * d, v.y + 60 + Math.sin(a) * d * 1.3);
    ctx.lineTo(v.x + Math.cos(a) * (d + l), v.y + 60 + Math.sin(a) * (d + l) * 1.3);
    ctx.stroke();
  }
  ctx.restore();
}

function litRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [w, a] of [[15, 0.07], [8, 0.16], [4, 0.45]] as const) {
    ctx.strokeStyle = `rgba(${rgb},${a * alpha})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(255,255,255,${0.9 * alpha})`;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function shield(ctx: CanvasRenderingContext2D, x: number, y: number, on: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= on ? 1 : 0.45;
  ctx.beginPath();
  ctx.moveTo(0, -8.5);
  ctx.quadraticCurveTo(4.5, -6.2, 7.3, -6.2);
  ctx.quadraticCurveTo(7.9, 4, 0, 9);
  ctx.quadraticCurveTo(-7.9, 4, -7.3, -6.2);
  ctx.quadraticCurveTo(-4.5, -6.2, 0, -8.5);
  ctx.fillStyle = on ? GOLD_BRIGHT : "#33405f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawTop(ctx: CanvasRenderingContext2D, s: TightFitState, v: TightFitView): void {
  const spec = TIGHT_FIT_LEVEL_SPECS[s.level];
  noteHud({ label: "Walls", value: `${s.passed} / ${s.walls.length}`, main: true, gold: s.passed === s.walls.length });
  noteHud({ label: "Shields", value: `${s.shields} / ${spec.shields}` });
  if (!hudInWorld()) return;
  const y = v.top + 21;
  for (let i = 0; i < spec.shields; i++) shield(ctx, 18 + i * 20, y, i < s.shields);
  // A light a wall, in the order they came: lit where the crystal fitted, red where it crashed.
  const n = s.walls.length;
  const step = Math.min(12, 200 / n);
  const r = Math.min(3.4, step * 0.33);
  for (let i = 0; i < n; i++) {
    const x = TF_W - 14 - (n - 1 - i) * step;
    const done = s.done[i];
    if (done?.ok) softGlow(ctx, x, y, r * 3.2, "34,228,255", 0.6);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = done ? (done.ok ? CYAN : RED) : "rgba(140,155,200,0.5)";
    ctx.fill();
  }
}

function shout(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, age: number, life: number): void {
  const alpha = easeStep(age, 0, 0.12) * (1 - easeStep(age, life - 0.18, 0.18));
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y - 12 * easeStep(age, 0, life));
  const pop = 1 + 0.3 * (1 - easeStep(age, 0, 0.14));
  ctx.scale(pop, pop);
  ctx.globalAlpha = alpha;
  if ("fontStretch" in ctx) (ctx as unknown as { fontStretch: string }).fontStretch = "expanded";
  ctx.font = `900 30px ${HUD_PILL_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(3,6,18,0.8)";
  ctx.lineWidth = 6;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/* ---- A frame ---- */

export interface TightFitDrawOptions {
  end?: { outcome: RoundOutcome["result"]; s: number };
  size?: { width: number; height: number };
  still?: boolean;
}

/** Units of tunnel gone by: a whole number of bays a wall, so the ribs run on from one wall to the next. */
const WALL_RUN = 8 * BAY;
const PASS_RUN = 2 * BAY;

/** The tunnel carried on past the play area (the arena scene; display only, painted once a size). */
export function tightFitScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, level: TightFitLevel): void {
  const top = view.boxTop ?? view.top;
  const bottom = Math.max(TF_H, view.bottom);
  const v: TightFitView = { ...tightFitView(TF_W, (view.boxBottom ?? view.bottom) - top || TF_H), left: view.left, right: view.right, top: view.top, bottom };
  paintTunnel(ctx, { ...v, y: top + 235 + (Math.min(1000, (view.boxBottom ?? view.bottom) - top) - 792) * 0.72 }, level);
  darkFoot(ctx, view.left, view.right, bottom);
}

/** Draws one frame of the run, in the context's own CSS px. */
export function drawTightFit(ctx: CanvasRenderingContext2D, s: TightFitState, opts: TightFitDrawOptions = {}): void {
  const size = opts.size ?? { width: TF_W, height: TF_H };
  const v = tightFitView(size.width, size.height);
  const over = tightFitIsOver(s);
  ctx.save();
  ctx.translate(v.ox, v.oy);
  ctx.scale(v.k, v.k);
  if (over) {
    const end = opts.end ?? { outcome: tightFitOutcome(s).result, s: 9 };
    if (end.outcome === "win") drawWin(ctx, s, v, end.s);
    else drawLoss(ctx, s, v, end.s);
    sinkFoot(ctx, v.left, v.right, v.bottom);
    drawTop(ctx, s, v);
    if (!opts.still) dimForBox(ctx, v, end.s, TIGHT_FIT_FINISH_MS[end.outcome]);
    ctx.restore();
    return;
  }
  const wall = s.walls[s.i]!;
  const total = TIGHT_FIT_LEVEL_SPECS[s.level].arrive * TF_PACE;
  const met = s.pause > 0 ? s.done.at(-1)! : null;
  const long = met?.ok ? TF_PASS_PAUSE : TF_CRASH_PAUSE;
  const past = met ? long - s.pause : 0;
  const near = 1 - s.z / total;
  const age = (total - s.z) / TF_PACE;
  const run = s.i * (WALL_RUN + PASS_RUN) + near * WALL_RUN + (met ? PASS_RUN * (met.ok ? past / long : easeStep(past, 0, long)) : 0);
  const rgb = STRIP[s.level];
  if (met && !met.ok && !opts.still) {
    const k = Math.max(0, 1 - past / 16) * 5;
    ctx.translate((scatter(past, 1) - 0.5) * 2 * k, (scatter(past, 2) - 0.5) * 2 * k);
  }
  deviceLayer(ctx, `tightfit:${s.level}:${sheetsReady([tightFitSky(s.level)])}`, (c) => paintTunnel(c, v, s.level));
  // The wall slows into view, keeps an even pace, and once met rushes by.
  const wz = met ? -past * (met.ok ? 2.3 : 0) : DEEP * (s.z / total);
  const gone = met ? (met.ok ? 1 - easeStep(past, 6, 10) : 1 - easeStep(past, 26, 14)) : clamp01(age / 14);
  drawRibs(ctx, v, run, rgb, 200, wz);
  const look: WallLook = { z: wz, alpha: gone, rgb, hot: "#ffffff", hotRgb: "150,215,255" };
  if (met && !met.ok) Object.assign(look, { hot: "#ffd0c4", hotRgb: "255,74,58" });
  if (!met) drawWall(ctx, v, wall, look);
  drawRibs(ctx, v, run, rgb, wz, -100);
  if (!opts.still) drawStreaks(ctx, v, run, s.charge ? 1 : 0.45);
  const cy = v.y + DROP;
  const turning = s.turned && s.tick - s.turned.tick < TF_TURN_TICKS && !opts.still ? s.turned : null;
  const lean = met ? 0 : LEAN * (1 - easeStep(near, 0.78, 0.2));
  const base = { x: v.x, y: cy, vx: v.x, vy: v.y, side: CUBE * 10 };
  const cubes = tfCubes(wall.cubes, s.way);
  const crystal = () =>
    drawCrystal(ctx, cubes, {
      ...base,
      lean,
      // The turn has been made in the sim: what is left of it is drawn back.
      ...(turning ? { turn: { k: turning.k, left: 1 - easeStep(s.tick - turning.tick, 0, TF_TURN_TICKS) } } : {}),
      grow: met ? (met.ok ? 1 - 0.75 * easeStep(past, 10, 10) : 1) : opts.still ? 1 : 0.35 + 0.65 * easeStep(age, 0, 12),
      split: met && !met.ok ? easeStep(past, 0, 30) : 0,
      alpha: met ? (met.ok ? 1 - easeStep(past, 12, 8) : 1 - easeStep(past, 28, 16)) : opts.still ? 1 : easeStep(age, 0, 8),
    });
  if (met && !met.ok) {
    drawWall(ctx, v, wall, look);
    crystal();
    const k = 1 - easeStep(past, 0, 30);
    softGlow(ctx, v.x, cy, 190, "255,240,192", 0.8 * k);
    throwSparks(ctx, v.x, cy, { n: 44, r: 230, t: clamp01(past / 34), seed: s.i, colours: ["#fff0c8", "#ffc35a", "#ff8a4a"], width: 2.2, fall: 40 });
    litRing(ctx, v.x, cy, 40 + 130 * easeStep(past, 0, 26), "255,138,90", k);
    shout(ctx, "Crash", v.x, cy - 205, RED, past / 60, long / 60);
  } else {
    crystal();
    if (met) {
      drawWall(ctx, v, wall, look);
      const k = 1 - past / long;
      const neat = met.turns <= wall.par;
      softGlow(ctx, v.x, cy, 170, neat ? "255,215,140" : "150,215,255", 0.7 * k);
      litRing(ctx, v.x, cy, 70 + 130 * easeStep(past, 0, long), neat ? "255,206,122" : "120,210,255", 0.8 * k);
      if (neat) shout(ctx, "Perfect", v.x, cy - 190, GOLD, past / 60, long / 60);
    }
  }
  if (s.charge && !met) softGlow(ctx, v.x, cy + 60, 180, rgb, 0.4);
  sinkFoot(ctx, v.left, v.right, v.bottom);
  drawTop(ctx, s, v);
  ctx.restore();
}

const lastWall = (s: TightFitState): { wall: TightFitWall; way: number } => {
  const n = Math.max(0, s.done.length - 1);
  return { wall: s.walls[n] ?? s.walls[0]!, way: s.done[n]?.way ?? 0 };
};

function drawLoss(ctx: CanvasRenderingContext2D, s: TightFitState, v: TightFitView, e: number): void {
  deviceLayer(ctx, `tightfit:loss:${sheetsReady(["tightfit/sky-loss"])}`, (c) => paintTunnel(c, v, "loss"));
  const { wall, way } = lastWall(s);
  const cy = v.y + DROP;
  const z = 5 + 5.5 * easeStep(e, 0, 0.8);
  drawRibs(ctx, v, 0, STRIP.loss, 200, z);
  drawWall(ctx, v, wall, { z, alpha: 1, rgb: STRIP.loss, hot: "#ffffff", hotRgb: "255,74,58" });
  drawRibs(ctx, v, 0, STRIP.loss, z, -100);
  const blow = easeStep(e, 0, 0.9);
  drawCrystal(ctx, tfCubes(wall.cubes, way), { x: v.x, y: cy, vx: v.x, vy: v.y, side: CUBE * 10, lean: 0.1, split: 0.35 + 0.65 * blow + 0.06 * Math.min(3, e), spin: 0.2 * blow });
  softGlow(ctx, v.x, cy, 190, "255,122,58", 0.55);
  softGlow(ctx, v.x, cy, 130, "255,240,192", 0.35 + 0.6 * (1 - easeStep(e, 0, 0.7)));
  litRing(ctx, v.x, cy - 12, 60 + 90 * easeStep(e, 0, 0.6), "255,138,90", 0.8);
  // The sparks slow and hang, so the settled picture keeps them.
  throwSparks(ctx, v.x, cy - 12, { n: 90, r: 270, t: 0.62 * easeStep(e, 0, 1.6), seed: 7, colours: ["#fff0c8", "#ffd27a", "#ff9a5a"], width: 2 });
}

function drawWin(ctx: CanvasRenderingContext2D, s: TightFitState, v: TightFitView, e: number): void {
  deviceLayer(ctx, `tightfit:win:${sheetsReady(["tightfit/sky-win"])}`, (c) => {
    paintSky(c, v, "tightfit/sky-win", v.bottom - v.top);
    // The tunnel's mouth, left behind.
    const lip = v.bottom - 142;
    const g = c.createLinearGradient(0, lip, 0, v.bottom);
    g.addColorStop(0, "#0a1024");
    g.addColorStop(1, "#03050e");
    c.fillStyle = g;
    c.fillRect(v.left, lip, v.right - v.left, v.bottom - lip);
    c.fillStyle = "#3a4a80";
    c.fillRect(v.left, lip + 80, v.right - v.left, 3);
    for (const a of [-1, 1]) {
      c.fillStyle = "#fff2d4";
      c.beginPath();
      c.moveTo(v.x + a * 87, lip + 2);
      c.lineTo(v.x + a * 91, lip + 2);
      c.lineTo(v.x + a * 108, lip + 72);
      c.lineTo(v.x + a * 102, lip + 72);
      c.closePath();
      c.fill();
      softGlow(c, v.x + a * 94, lip + 30, 40, STRIP.win, 0.7);
    }
  });
  const { wall, way } = lastWall(s);
  const y = v.top + (v.bottom - v.top) * 0.52;
  const out = easeStep(e, 0.1, 1.1);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 60; i++) {
    const a = scatter(i, 1) * Math.PI * 2;
    const d = 60 + scatter(i, 2) * 120;
    const l = (160 + scatter(i, 3) * 340) * out;
    const fade = 0.34 * (0.75 + 0.25 * Math.sin(e * 2 + i));
    const x0 = v.x + Math.cos(a) * d;
    const y0 = y + Math.sin(a) * d;
    const x1 = v.x + Math.cos(a) * (d + l);
    const y1 = y + Math.sin(a) * (d + l);
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(255,240,190,0)");
    g.addColorStop(0.5, `rgba(255,240,200,${fade})`);
    g.addColorStop(1, "rgba(255,240,190,0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.8 + scatter(i, 4) * 4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
  softGlow(ctx, v.x, y, 260, "255,154,74", 0.5);
  const r = Math.min(176, (v.right - v.left) * 0.45);
  litRing(ctx, v.x, y, r * easeStep(e, 0.15, 0.7), "255,206,150", 0.95);
  throwSparks(ctx, v.x, y, { n: 80, r: 330, t: 0.6 * easeStep(e, 0.15, 1.9), seed: 21, colours: ["#ffffff", "#ffe8b0", "#d9c8ff"], width: 1.9 });
  const up = easeStep(e, 0, 0.9);
  drawCrystal(ctx, tfCubes(wall.cubes, way), { x: v.x, y: v.y + DROP + (y - v.y - DROP) * up, vx: v.x, vy: v.y + (y - 200 - v.y) * up, side: CUBE * (10 - 2.2 * up), lean: LEAN + 0.25 * up, spin: 0.62 * up + 0.12 * Math.sin(e * 0.9) * up });
  // Out of the tunnel into the light.
  const flash = 1 - easeStep(e, 0, 0.55);
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,250,236,${0.9 * flash})`;
    ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  }
}

/** The reveal's small wall: its hole, and the crystal the way round it met it. */
export function drawTightFitReveal(ctx: CanvasRenderingContext2D, wall: TightFitWall, way: number, x: number, y: number, side: number): void {
  drawCrystal(ctx, tfCubes(wall.cubes, way), { x, y, vx: x, vy: y - side * 5.6, side, lean: LEAN });
}
