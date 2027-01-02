/**
 * Tilt's signed look (December 2026; docs/build-dec-2026/arcade-finals.md, Tilt): a tall walnut table with a brass rim on
 * a dark bench, near-overhead, that visibly dips to the side the pad is pushed while the glass marbles roll. Render only,
 * for tiltRev 15; older stamps keep tiltArt.renderer.ts's painters.
 *
 * Two pictures share this file and one layout (tiltTable.ts): `drawTable` is the whole table on a 2D canvas (every
 * picture while the 3D view is off, and always under reduced motion, Battery saver and on slow phones), through the same
 * camera as the 3D view (lib/three/games/tiltTable3d.ts), so its table, walls and marbles stand at the same points; and
 * `drawTableOver` is what both lay on top: the light on the jewels, the par plate and the finishes. The sim is read here
 * and never written to.
 */
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { boxDim, boxDimFill, drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import type { ArenaAmbient, ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import { seaDeviceScale } from "./seas.renderer";
import { arcadeReducedLevel } from "@/lib/fx/lowEnd";
import { strategyArtVersion, strategyImage } from "./strategyArt";
import type { TiltState } from "./tilt";
import { knobAt, noteTableStage, onTable, PAR_AT, parText, pipAt, TABLE, tableMemory, tableNow, tableStage, tableView, WALL, type Lean, type TableBall, type TableMaze, type TableMemory, type TableNow, type TableStage, type TableView } from "./tiltTable";

type Ctx = CanvasRenderingContext2D;
type P = { x: number; y: number };
const TAU = Math.PI * 2;
const FONT = "'Archivo', system-ui, sans-serif";

/* design-lint-ignore-start: game art */
/** The look's own colours: the marbles, the plate and the key with their gates, the holes' pale rims. */
export const TILT_TONES = { balls: ["#1F6BFF", "#FF9A1F"], plate: "#19D98B", key: "#C05BFF", rim: "#E8D9B4" } as const;
const GOLD = "#FFC23A", PALE = "#FFF3C4", CYAN = "#7FE6FF";
/** The bench's colour past the picture's edges, and the canvas behind everything. */
export const TILT_BENCH = "#2E180D";
/* design-lint-ignore-end */

/** The finishes' lengths, ms (the signed clips' own). */
export const TILT_FINISH_MS = { win: 4000, loss: 4000 } as const;
/** The signed clips put the box up at 4.25 s: their clock is run a little quicker to fit. Every beat below is in the clip's seconds. */
const TILT_CLIP_S = 4.25;

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
function layer(w: number, h: number, opaque = false): { el: HTMLCanvasElement; c: Ctx } | null {
  if (typeof document === "undefined") return null;
  const el = document.createElement("canvas");
  el.width = Math.max(1, Math.ceil(w));
  el.height = Math.max(1, Math.ceil(h));
  const c = el.getContext("2d", opaque ? { alpha: false } : undefined);
  return c ? { el, c } : null;
}

/* ================================ The end of the round ================================ */

/** Where the finish has got to: how far (0 to 1), and how dark the room. The table stays leaned as the last moment left it. */
export interface TableEnd {
  on: boolean;
  won: boolean;
  p: number;
  dark: number;
}
const PLAYING: TableEnd = { on: false, won: false, p: 0, dark: 0 };
export const tableEndAt = (won: boolean, p: number): TableEnd => ({ on: true, won, p, dark: (won ? 0.2 : 1) * smooth(0.12, 0.42, p * TILT_CLIP_S) });
/** The live round's own end, from the shared sequence. */
export function tableEnd(s: Readonly<TiltState>): TableEnd {
  const end = s.ended ? roundEndNow("tilt") : null;
  return end ? tableEndAt(end.outcome.result === "win", end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1) : PLAYING;
}

/* ================================ The bench ================================ */

/** The dark walnut bench over a box, its lamplight pooled at (px, py). */
function paintBench(c: Ctx, x: number, y: number, w: number, h: number, px: number, py: number, reach: number): void {
  c.fillStyle = TILT_BENCH;
  c.fillRect(x, y, w, h);
  const img = strategyImage("tilt-bench");
  if (img) {
    // The rendered bench at its own size, its middle under the table's; mirrored on past its ends.
    const s = reach / 390, iw = 1170 * s, ih = 776 * s, top = py - 676.8 * s;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    const n = Math.ceil((w / iw + 1) / 2);
    for (let i = -n; i <= n; i++)
      for (const j of [0, 1]) {
        c.save();
        c.translate(px + i * iw, top + j * 2 * ih);
        c.scale(i % 2 ? -1 : 1, j ? -1 : 1);
        c.drawImage(img, -iw / 2 - 0.5, -0.5, iw + 1, ih + 1);
        c.restore();
      }
    if (top > y) {
      c.translate(0, 2 * top);
      c.scale(1, -1);
      for (let i = -n; i <= n; i++) c.drawImage(img, px + i * iw - iw / 2 - 0.5, top, iw + 1, ih);
    }
    c.restore();
  }
  const g = c.createRadialGradient(px, py - 30, 40, px, py - 30, reach * 0.95);
  /* design-lint-ignore-start: game art */
  g.addColorStop(0, "rgba(255,176,92,0.10)");
  g.addColorStop(0.35, "rgba(30,12,2,0)");
  g.addColorStop(1, "rgba(20,8,1,0.55)");
  /* design-lint-ignore-end */
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}

/** The canvas's own foot in the arena's units: it can stand above the world's (375x667). */
const stageFoot = (view: ArenaSceneView): number => (Math.abs(tableStage.width - view.worldW * view.scale) < 2 ? tableStage.height / view.scale : view.worldH);
/** The arena's scene: the bench runs on to the screen's edges, behind the 3D view and round the 2D picture alike. */
export function tiltBench(c: Ctx, view: ArenaSceneView): void {
  // The canvas fills its slot, so its height is the stage's own, not the world's: the grain must meet at its foot.
  const k = 1 / view.scale, v = tableView(view.worldW / k, stageFoot(view) / k);
  c.save();
  c.scale(k, k);
  paintBench(c, view.left / k, view.top / k, (view.right - view.left) / k, (view.bottom - view.top) / k, v.pad.x, v.pad.y, Math.max(390, v.W * 0.7));
  if (view.right > view.worldW) {
    // A computer's wide bench: the table's shadow runs on past the canvas's sides (the level table's; it moves a px or two).
    c.beginPath();
    c.rect(view.left / k, 0, -view.left / k, v.H);
    c.rect(v.W, 0, view.right / k - v.W, v.H);
    c.clip();
    const l: Lean = { x: 0, z: 0 };
    drawShadow({ c, v, l, dpr: view.scale, at: (x, y, z) => onTable(v, l, x, y, z) });
  }
  c.restore();
}

const benches = new Map<string, HTMLCanvasElement>();
/** The bench behind a table of this size, painted once (`lite`: with the level table's shadow already on it). */
function benchOf(v: TableView, play: boolean, dpr: number, lite: boolean): HTMLCanvasElement | null {
  const key = `${v.W}|${v.H}|${play}|${dpr}|${lite}|${strategyArtVersion()}`, had = benches.get(key);
  if (had) return had;
  const made = layer(v.W * dpr, v.H * dpr, true);
  if (!made) return null;
  made.c.scale(made.el.width / v.W, made.el.height / v.H);
  paintBench(made.c, 0, 0, v.W, v.H, v.pad.x, play ? v.pad.y : v.H * 0.8, Math.max(390, v.W * 0.7));
  if (lite) {
    const l: Lean = { x: 0, z: 0 };
    drawShadow({ c: made.c, v, l, dpr, at: (x, y, z) => onTable(v, l, x, y, z) });
  }
  if (benches.size > 3) benches.clear();
  benches.set(key, made.el);
  return made.el;
}

const DUSK = (dark: number): string => `rgba(10,10,31,${(0.5 * dark).toFixed(3)})`; // design-lint-ignore: game art
/** The bench past the canvas darkens with the table: when the clock runs out, and as the box comes up (outside the canvas only). */
export const tiltDusk: ArenaAmbient = {
  region: "all",
  draw: (c, view) => {
    const end = roundEndNow("tilt");
    if (!end) return;
    const at = performance.now(), dim = boxDim(end, at), { left, right, top, bottom, worldW } = view, foot = stageFoot(view);
    const dusk = DUSK(tableEndAt(end.outcome.result === "win", end.phase === "finish" ? roundEndProgress(end, at) : 1).dark);
    for (const fill of [dusk, dim > 0 ? boxDimFill(dim) : null]) {
      if (!fill) continue;
      c.fillStyle = fill;
      c.fillRect(left, foot, right - left, bottom - foot);
      c.fillRect(left, top, -left, foot - top);
      c.fillRect(worldW, top, right - worldW, foot - top);
      c.fillRect(0, top, worldW, -top);
    }
  },
};

/* ================================ The floor ================================ */

const TS = { w: TABLE.across, h: TABLE.down };
interface Floor {
  el: HTMLCanvasElement;
  key: string;
}
const floors = new WeakMap<TableMaze, Floor>();

/** Everything flat on the table's floor, painted once a maze: the wood, the ice, the walls' short shadows and the holes. */
function floorOf(t: TableMaze, px: number): HTMLCanvasElement | null {
  const key = `${Math.round(px * 4)}|${strategyArtVersion()}`, had = floors.get(t);
  if (had?.key === key) return had.el;
  // Opaque, so laying it on the table costs a slow phone a third less.
  const made = layer(TS.w * px, TS.h * px, true);
  if (!made) return null;
  const { el, c } = made;
  c.scale(px, px);
  c.translate(TS.w / 2, TS.h / 2);
  const left = -TS.w / 2, top = -TS.h / 2, q = t.q;
  /* design-lint-ignore-start: game art */
  c.fillStyle = "#8A2F0E";
  c.fillRect(left, top, TS.w, TS.h);
  // The grain: long, soft and level, the same on every phone.
  const d = dice(41);
  c.lineCap = "round";
  for (let n = 0; n < 60; n++) {
    const y = top + d() * TS.h, x = left + d() * TS.w - 3, l = 3 + d() * 7, w = 0.1 + d() * 0.42, b = (d() - 0.5) * 0.34;
    c.strokeStyle = n % 3 ? "rgba(52,14,4,0.03)" : "rgba(196,78,26,0.036)";
    for (const k of [1, 0.8, 0.6, 0.4, 0.2]) {
      c.lineWidth = w * k;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + l * 0.3, y + b, x + l * 0.7, y - b, x + l, y + b * 0.4);
      c.stroke();
    }
  }
  const lamp = c.createRadialGradient(-0.8, -1.2, 1, 0, 0, 8);
  lamp.addColorStop(0, "rgba(214,88,30,0.26)");
  lamp.addColorStop(0.6, "rgba(120,40,10,0)");
  lamp.addColorStop(1, "rgba(30,6,0,0.2)");
  c.fillStyle = lamp;
  c.fillRect(left, top, TS.w, TS.h);
  // Past the maze's own edge the floor is a step darker, so the way the marbles can go reads at a glance.
  c.fillStyle = "rgba(24,4,0,0.12)";
  c.beginPath();
  for (const [x0, z0, x1, z1] of t.beyond) c.rect(x0, z0, x1 - x0, z1 - z0);
  c.fill();
  // The ice: a pale polished floor with fine scratches.
  const s = dice(3);
  for (const [x, z] of t.ice) {
    const h = q * 0.495;
    const g = c.createLinearGradient(x - h, z - h, x + h, z + h);
    g.addColorStop(0, "#86BCD8");
    g.addColorStop(0.5, "#78B0CE");
    g.addColorStop(1, "#7DB5D3");
    c.fillStyle = g;
    c.fillRect(x - h, z - h, h * 2, h * 2);
    c.save();
    c.beginPath();
    c.rect(x - h, z - h, h * 2, h * 2);
    c.clip();
    for (let n = 0; n < 7; n++) {
      c.strokeStyle = `rgba(226,246,255,${0.12 + s() * 0.3})`;
      c.lineWidth = q * (0.006 + s() * 0.014);
      const a = x - h + s() * 2 * h, b = z - h + s() * 2 * h, l = q * (0.1 + s() * 0.34);
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(a + l, b - l * 0.8);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = "rgba(58,116,150,0.75)";
    c.lineWidth = q * 0.03;
    c.strokeRect(x - h, z - h, h * 2, h * 2);
  }
  // The lamp is almost overhead: short shadows, down and to the right.
  c.lineCap = "butt";
  const w = WALL.thick * q;
  for (const [k, a] of [[0.2, 0.2], [0.12, 0.24], [0.05, 0.2]] as const) {
    c.strokeStyle = `rgba(26,5,0,${a})`;
    c.lineWidth = w + k * q;
    c.beginPath();
    for (const [x0, z0, x1, z1] of t.walls) {
      const o = 0.055 * q, e = x1 > x0 ? w / 2 : 0, f = z1 > z0 ? w / 2 : 0;
      c.moveTo(x0 + o - e, z0 + o * 1.2 - f);
      c.lineTo(x1 + o + e, z1 + o * 1.2 + f);
    }
    c.stroke();
  }
  // The rim's shade along the top and the left of the floor.
  for (const [x1, y1] of [[1, 0], [0, 1]] as const) {
    const g = c.createLinearGradient(left, top, left + x1 * 0.34, top + y1 * 0.34);
    g.addColorStop(0, "rgba(22,4,0,0.6)");
    g.addColorStop(1, "rgba(22,4,0,0)");
    c.fillStyle = g;
    c.fillRect(left, top, x1 ? 0.34 : TS.w, y1 ? 0.34 : TS.h);
  }
  // True black holes in clear pale rims.
  for (const p of t.pits) {
    c.fillStyle = TILT_TONES.rim;
    c.beginPath();
    c.arc(p.x, p.z, p.rim, 0, TAU);
    c.fill();
    c.fillStyle = "#000000";
    c.beginPath();
    c.arc(p.x, p.z, p.hole, 0, TAU);
    c.fill();
  }
  /* design-lint-ignore-end */
  floors.set(t, { el, key });
  return el;
}

/** Lays a flat picture (`x0`..`x1`, `z0`..`z1` in TS) on the leaning table at height y, in a mesh fine enough to look true. */
function layFlat(c: Ctx, v: TableView, l: Lean, img: HTMLCanvasElement, y: number, lite: boolean): void {
  const nx = lite ? 2 : 3, nz = lite ? 4 : 6;
  const at = (i: number, j: number) => onTable(v, l, (i / nx - 0.5) * TS.w, y, (j / nz - 0.5) * TS.h);
  const w = img.width / nx, h = img.height / nz, smoothing = c.imageSmoothingEnabled;
  if (lite) c.imageSmoothingEnabled = false;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
      // The square's best flat fit: the mean of its opposite sides.
      const ux = (b.x - a.x + e.x - d.x) / 2 / w, uy = (b.y - a.y + e.y - d.y) / 2 / w, vx = (d.x - a.x + e.x - b.x) / 2 / h, vy = (d.y - a.y + e.y - b.y) / 2 / h;
      const mx = (a.x + b.x + d.x + e.x) / 4, my = (a.y + b.y + d.y + e.y) / 4;
      const sx = i * w, sy = j * h, r = 1.5, x0 = Math.max(0, sx - r), y0 = Math.max(0, sy - r), x1 = Math.min(img.width, sx + w + r), y1 = Math.min(img.height, sy + h + r);
      c.save();
      c.transform(ux, uy, vx, vy, mx, my);
      c.drawImage(img, x0, y0, x1 - x0, y1 - y0, x0 - sx - w / 2, y0 - sy - h / 2, x1 - x0, y1 - y0);
      c.restore();
    }
  c.imageSmoothingEnabled = smoothing;
}

/* ================================ Solids ================================ */

const quad = (c: Ctx, a: P, b: P, d: P, e: P): void => {
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.lineTo(d.x, d.y);
  c.lineTo(e.x, e.y);
  c.closePath();
};
interface Draw {
  c: Ctx;
  v: TableView;
  l: Lean;
  /** A point of the table on the screen. */
  at: (x: number, y: number, z: number) => P;
  /** A device px. */
  dpr: number;
}
/** Which of an upright box's four sides the camera sees, from the way its top is shifted against its foot. */
function shift(d: Draw, x: number, z: number, y0: number, y1: number): P {
  const a = d.at(x, y0, z), b = d.at(x, y1, z);
  return { x: b.x - a.x, y: b.y - a.y };
}
/** Upright boxes on the table [x0, z0, x1, z1]: the sides the camera sees, then their tops. */
function boxes(d: Draw, list: readonly (readonly [number, number, number, number])[], y0: number, y1: number, tone: { x: string; z: string; top: string }, over = 0): void {
  const { c, at } = d;
  const across: (() => void)[] = [], along: (() => void)[] = [], tops: (() => void)[] = [];
  for (const [x0, z0, x1, z1] of list) {
    const s = shift(d, (x0 + x1) / 2, (z0 + z1) / 2, y0, y1);
    const side = (ax: number, az: number, bx: number, bz: number, into: (() => void)[]) => into.push(() => quad(c, at(ax, y0, az), at(bx, y0, bz), at(bx, y1, bz), at(ax, y1, az)));
    // The top moved left: its right side shows; moved up: its near side shows.
    if (s.x < -0.05) side(x1, z0, x1, z1, across);
    else if (s.x > 0.05) side(x0, z0, x0, z1, across);
    if (s.y < -0.05) side(x0, z1, x1, z1, along);
    else if (s.y > 0.05) side(x0, z0, x1, z0, along);
    tops.push(() => quad(c, at(x0 - over, y1, z0 - over), at(x1 + over, y1, z0 - over), at(x1 + over, y1, z1 + over), at(x0 - over, y1, z1 + over)));
  }
  for (const [set, fill] of [[across, tone.x], [along, tone.z], [tops, tone.top]] as const) {
    if (!set.length) continue;
    c.fillStyle = fill;
    c.beginPath();
    for (const f of set) f();
    c.fill();
  }
}

/* design-lint-ignore-start: game art */
const BRASS = { x: "#4A3108", z: "#3A2505", top: "#AF7711" };

const wallBounds = new WeakMap<TableMaze, (readonly [number, number, number, number])[]>();
function drawWalls(d: Draw, t: TableMaze, lite: boolean): void {
  const h = (WALL.thick * t.q) / 2, high = (WALL.high + 0.045) * t.q;
  let list = wallBounds.get(t);
  if (!list) {
    list = t.walls.map(([x0, z0, x1, z1]) => [x0 - h, z0 - h, x1 + h, z1 + h] as const);
    wallBounds.set(t, list);
  }
  boxes(d, list, 0, high, BRASS, (WALL.cap * t.q) / 2);
  if (lite) return;
  // A thin light along each top's far edge, where the lamp catches it.
  const { c, at } = d;
  c.strokeStyle = "rgba(214,158,48,0.6)";
  c.lineWidth = Math.max(0.5, 0.018 * d.v.unit);
  c.beginPath();
  for (const [x0, z0, x1, z1] of list) {
    const flat = x1 - x0 > z1 - z0, a = at(x0, high, z0), b = flat ? at(x1, high, z0) : at(x0, high, z1);
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
  }
  c.stroke();
}

/** The brass-edged walnut rim: its outer band where the table is raised, its rails, beads and corner straps. */
function drawFrame(d: Draw, lite: boolean): void {
  const { c, at, v, l } = d, a = TABLE.across / 2, b = TABLE.down / 2, r = TABLE.rail, y = TABLE.high + 0.045, A = a + r, B = b + r;
  const ring = (x0: number, z0: number, x1: number, z1: number, h = y): P[] => [at(x0, h, z0), at(x1, h, z0), at(x1, h, z1), at(x0, h, z1)];
  const path = (p: P[], hole?: P[]) => {
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    c.closePath();
    hole?.slice().reverse().forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    if (hole) c.closePath();
  };
  // Outside: the table's own thickness, seen on the side that has come up.
  const out = [[A, -B, A, B, 1, 0], [-A, -B, -A, B, -1, 0], [-A, B, A, B, 0, 1], [-A, -B, A, -B, 0, -1]] as const;
  for (const [x0, z0, x1, z1, nx, nz] of out) {
    const s = shift(d, (x0 + x1) / 2, (z0 + z1) / 2, -0.5, y);
    if (s.x * nx + s.y * nz > -0.05) continue;
    c.fillStyle = nx ? "#3B1808" : "#2E1206";
    c.beginPath();
    quad(c, at(x0, -0.5, z0), at(x1, -0.5, z1), at(x1, y, z1), at(x0, y, z0));
    c.fill();
    c.fillStyle = "#8F6413";
    for (const h of [0.36, -0.3]) {
      c.beginPath();
      quad(c, at(x0, h - 0.05, z0), at(x1, h - 0.05, z1), at(x1, h + 0.05, z1), at(x0, h + 0.05, z0));
      c.fill();
    }
  }
  // Inside: the rail's face down to the floor, on the far side.
  const inn = [[a, -b, a, b, -1, 0], [-a, -b, -a, b, 1, 0], [-a, b, a, b, 0, -1], [-a, -b, a, -b, 0, 1]] as const;
  for (const [x0, z0, x1, z1, nx, nz] of inn) {
    const s = shift(d, (x0 + x1) / 2, (z0 + z1) / 2, 0, y);
    if (s.x * nx + s.y * nz > -0.05) continue;
    c.fillStyle = nx ? "#5E2A12" : "#6B3016";
    c.beginPath();
    quad(c, at(x0, 0, z0), at(x1, 0, z1), at(x1, y, z1), at(x0, y, z0));
    c.fill();
  }
  // The rails' tops.
  const o = ring(-A, -B, A, B), i = ring(-a, -b, a, b);
  const wood = c.createLinearGradient(o[0]!.x, o[0]!.y, o[2]!.x, o[2]!.y);
  wood.addColorStop(0, "#B65A35");
  wood.addColorStop(0.5, "#A24A26");
  wood.addColorStop(1, "#7E3214");
  path(o, i);
  c.fillStyle = wood;
  c.fill();
  if (lite) return;
  // Gold beads along both edges: a dark line, the bead, its light.
  const u = v.unit;
  path(ring(-a - 0.05, -b - 0.05, a + 0.05, b + 0.05), ring(-a - r + 0.05, -b - r + 0.05, a + r - 0.05, b + r - 0.05));
  for (const [w, tone] of [[0.12, "#3E2405"], [0.09, "#B87E14"], [0.034, "#F6C24A"]] as const) {
    c.strokeStyle = tone;
    c.lineWidth = w * u;
    c.stroke();
  }
  // The lamp on the brass: a warm light along the left and head rails, and its own reflection on the left one, which slides
  // along as the table leans.
  c.fillStyle = "rgba(255,196,118,0.13)";
  c.beginPath();
  quad(c, at(-A, y, -B), at(-a, y, -b), at(-a, y, b), at(-A, y, B));
  quad(c, at(-A, y, -B), at(A, y, -B), at(a, y, -b), at(-a, y, -b));
  c.fill();
  const gz = clamp(-0.27 - l.z * 3.2 - l.x * 0.4, -0.8, 0.8) * b, far = 2.6, g0 = at(-a - r, y, gz - far), g1 = at(-a - r, y, gz + far), shine = c.createLinearGradient(g0.x, g0.y, g1.x, g1.y);
  for (const [stop, alpha] of [[0, 0], [0.3, 0.16], [0.44, 0.5], [0.52, 0.86], [0.6, 0.5], [0.74, 0.16], [1, 0]] as const) shine.addColorStop(stop, `rgba(255,222,190,${alpha})`);
  c.fillStyle = shine;
  c.beginPath();
  const [z0, z1] = [Math.max(-B, gz - far), Math.min(B, gz + far)];
  quad(c, at(-A, y, z0), at(-a, y, z0), at(-a, y, z1), at(-A, y, z1));
  c.fill();
  // Corner straps, each with its stud.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) flatAt(d, sx * (a + r / 2), y + 0.03, sz * (b + r / 2), (k) => strapPic(k, u * d.dpr));
}
let strapEl: { el: HTMLCanvasElement; px: number } | null = null;
/** One corner strap (a unit is one TS), painted once at twice its size on the screen. */
function strapPic(c: Ctx, unit: number): void {
  const px = Math.max(8, Math.round(unit)) * 2;
  if (strapEl?.px !== px) {
    const made = layer(px * 0.5, px * 0.5);
    if (!made) return strapArt(c);
    made.c.translate(made.el.width / 2, made.el.height / 2);
    made.c.scale(px, px);
    strapArt(made.c);
    strapEl = { el: made.el, px };
  }
  const w = strapEl.el.width / px;
  c.drawImage(strapEl.el, -w / 2, -w / 2, w, w);
}
function strapArt(c: Ctx): void {
  const h = TABLE.rail / 2 - 0.02, g = c.createLinearGradient(-h, -h, h, h);
  g.addColorStop(0, "#F2BE5A");
  g.addColorStop(0.45, "#CF9030");
  g.addColorStop(1, "#A8701A");
  c.fillStyle = g;
  c.fillRect(-h, -h, 2 * h, 2 * h);
  c.strokeStyle = "#7A4C0E";
  c.lineWidth = 0.025;
  c.strokeRect(-h, -h, 2 * h, 2 * h);
  c.beginPath();
  c.arc(0, 0, 0.075, 0, TAU);
  c.fillStyle = "#DDA040";
  c.fill();
  c.stroke();
}

/** The table's soft shadow on the bench. */
function drawShadow(d: Draw): void {
  const { c, v, l } = d, soft = shadowPic();
  if (!soft) return;
  const A = TABLE.across / 2 + TABLE.rail, B = TABLE.down / 2 + TABLE.rail;
  // The lamp's own slant, and where each corner's shadow lands: further out where the table has come up.
  const drop = (x: number, z: number): P => {
    const up = Math.sin(l.x) * -x - Math.sin(l.z) * z + 0.4 - TABLE.bench;
    return onTable(v, { x: 0, z: 0 }, x * Math.cos(l.x) + up * 0.17, TABLE.bench, z * Math.cos(l.z) + up * 0.2);
  };
  const p = [drop(-A, -B), drop(A, -B), drop(-A, B), drop(A, B)] as const;
  const s = 200, pad = 28;
  c.save();
  // The middle is always under the table, so four bands round it (on whole device px: no seams) are all that is painted.
  const q = [d.at(-A, 0, -B), d.at(A, 0, -B), d.at(-A, 0, B), d.at(A, 0, B)] as const, on = (n: number, to: (v: number) => number) => to(n * d.dpr) / d.dpr;
  const x0 = on(Math.max(q[0].x, q[2].x) + 4, Math.ceil), x1 = on(Math.min(q[1].x, q[3].x) - 4, Math.floor), y0 = on(Math.max(q[0].y, q[1].y) + 4, Math.ceil), y1 = on(Math.min(q[2].y, q[3].y) - 4, Math.floor);
  for (const [x, y, w, h] of [[-v.W, -v.H, 3 * v.W, v.H + y0], [-v.W, y1, 3 * v.W, 2 * v.H], [-v.W, y0, v.W + x0, y1 - y0], [x1, y0, 2 * v.W, y1 - y0]] as const) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    castShadow(c, soft, p, s, pad);
    c.restore();
  }
  c.restore();
}
function castShadow(c: Ctx, soft: HTMLCanvasElement, p: readonly [P, P, P, P], s: number, pad: number): void {
  c.transform((p[1].x - p[0].x + p[3].x - p[2].x) / 2 / s, (p[1].y - p[0].y + p[3].y - p[2].y) / 2 / s, (p[2].x - p[0].x + p[3].x - p[1].x) / 2 / s, (p[2].y - p[0].y + p[3].y - p[1].y) / 2 / s, (p[0].x + p[1].x + p[2].x + p[3].x) / 4, (p[0].y + p[1].y + p[2].y + p[3].y) / 4);
  c.drawImage(soft, -s / 2 - pad, -s / 2 - pad);
}
let softEl: HTMLCanvasElement | null = null;
function shadowPic(): HTMLCanvasElement | null {
  if (softEl) return softEl;
  const made = layer(256, 256);
  if (!made) return null;
  made.c.fillStyle = "rgba(16,5,0,0.17)";
  for (let n = 0; n < 6; n++) {
    const e = 28 + 3 - n * 1.2;
    made.c.beginPath();
    made.c.roundRect(e, e, 256 - 2 * e, 256 - 2 * e, Math.max(2, 6 - n));
    made.c.fill();
  }
  return (softEl = made.el);
}

/* ================================ What lies on the floor ================================ */

/** Draws in the table's own plane round (x, z) at height y: one unit is one TS there. */
function flatAt(d: Draw, x: number, y: number, z: number, draw: (c: Ctx) => void, s = 1): void {
  const m = d.at(x, y, z), a = d.at(x + 0.1, y, z), b = d.at(x, y, z + 0.1);
  d.c.save();
  d.c.transform(((a.x - m.x) / 0.1) * s, ((a.y - m.y) / 0.1) * s, ((b.x - m.x) / 0.1) * s, ((b.y - m.y) / 0.1) * s, m.x, m.y);
  draw(d.c);
  d.c.restore();
}
const disc = (c: Ctx, r: number, fill: string | CanvasGradient, x = 0, y = 0): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
function mark(c: Ctx, kind: "plate" | "key", r: number): void {
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  if (kind === "plate") {
    c.moveTo(0, -r * 0.72);
    c.lineTo(r * 0.72, 0);
    c.lineTo(0, r * 0.72);
    c.lineTo(-r * 0.72, 0);
    c.closePath();
  } else {
    c.arc(0, -r * 0.22, r * 0.34, 0, TAU);
    c.moveTo(-r * 0.13, -r * 0.1);
    c.lineTo(r * 0.13, -r * 0.1);
    c.lineTo(r * 0.29, r * 0.62);
    c.lineTo(-r * 0.29, r * 0.62);
    c.closePath();
  }
  c.fill();
}
const SWIRL = [["#0A4DFF", "#2F9BFF", "#0026C8", "#0B1D5C"], ["#FF7A00", "#FFC21F", "#FF4A00", "#5A2408"]] as const;
/** A cup: a ring of its own marble's swirl round a dark well (radius 1). */
function cupArt(c: Ctx, n: number, lit: boolean): void {
  const [base, light, deep, well] = SWIRL[n]!;
  disc(c, 1.02, "rgba(20,4,0,0.45)", 0.04, 0.06);
  c.save();
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.clip();
  disc(c, 1, base);
  for (let k = 0; k < 12; k++) {
    c.rotate(TAU / 12);
    c.fillStyle = k % 2 ? light : deep;
    c.beginPath();
    c.moveTo(0.6, -0.05);
    c.quadraticCurveTo(0.81, 0.03, 1.02, 0.27);
    c.lineTo(1.02, 0.48);
    c.quadraticCurveTo(0.78, 0.27, 0.6, 0.06);
    c.closePath();
    c.fill();
  }
  c.restore();
  if (lit) disc(c, 1, "rgba(255,255,255,0.16)");
  const g = c.createRadialGradient(-0.08, 0.14, 0.1, 0, 0, 0.68);
  g.addColorStop(0, well);
  g.addColorStop(1, "#05060F");
  disc(c, 0.68, g);
  if (!lit) {
    // Pick out an empty destination among the brass studs and pressure plates.
    c.save();
    c.strokeStyle = "#FFF5C2";
    c.lineWidth = 0.1;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      c.moveTo(Math.cos(a - 0.46) * 0.89, Math.sin(a - 0.46) * 0.89);
      c.arc(0, 0, 0.89, a - 0.46, a + 0.46);
    }
    c.stroke();
    c.restore();
  }
}
const cupPics = new Map<string, HTMLCanvasElement>();
/** A cup, painted once at twice its size on the screen (`r` device px). */
function cupPic(c: Ctx, n: number, lit: boolean, r: number): void {
  const px = Math.max(8, Math.round(r)) * 2, key = `${n}|${lit}|${px}`;
  let el = cupPics.get(key);
  if (!el) {
    const made = layer(px * 2.3, px * 2.3);
    if (!made) return cupArt(c, n, lit);
    made.c.translate(made.el.width / 2, made.el.height / 2);
    made.c.scale(px, px);
    cupArt(made.c, n, lit);
    if (cupPics.size > 12) cupPics.clear();
    cupPics.set(key, (el = made.el));
  }
  const w = el.width / px;
  c.drawImage(el, -w / 2, -w / 2, w, w);
}
/** A pressure plate's dish (radius 1 at the sim's rim). */
function dishArt(c: Ctx, down: boolean): void {
  disc(c, 1.02, "rgba(16,4,0,0.45)", 0.03, 0.06);
  const g = c.createRadialGradient(-0.2, -0.3, 0.1, 0, 0, 1);
  g.addColorStop(0, down ? "#8CFFD2" : "#35EBA2");
  g.addColorStop(1, down ? "#2BF0A0" : "#12B874");
  disc(c, 1, g);
  c.strokeStyle = "#07331F";
  c.lineWidth = 0.1;
  c.beginPath();
  c.arc(0, 0, 0.74, 0, TAU);
  c.stroke();
  disc(c, 0.6, TILT_TONES.plate);
  mark(c, "plate", 0.6);
}
/** The key: a trefoil bow, a collared shaft and two teeth, lying aslant (drawn a cell wide). */
function keyArt(c: Ctx): void {
  c.rotate(-0.55);
  const draw = (tone: string, w: number, dx: number, dy: number) => {
    c.strokeStyle = tone;
    c.lineCap = "round";
    c.lineWidth = 0.085 + w;
    for (const [x, y] of [[-0.27, 0], [-0.16, 0.115], [-0.16, -0.115]] as const) {
      c.beginPath();
      c.arc(x + dx, y + dy, 0.1, 0, TAU);
      c.stroke();
    }
    c.lineWidth = 0.1 + w;
    c.beginPath();
    c.moveTo(-0.06 + dx, dy);
    c.lineTo(0.37 + dx, dy);
    c.stroke();
    c.lineCap = "butt";
    c.lineWidth = 0.085 + w;
    c.beginPath();
    c.moveTo(0.31 + dx, dy);
    c.lineTo(0.31 + dx, 0.19 + dy);
    c.moveTo(0.17 + dx, dy);
    c.lineTo(0.17 + dx, 0.15 + dy);
    c.stroke();
  };
  draw("rgba(18,3,20,0.5)", 0.02, 0.03, 0.06);
  draw("#8A32C4", 0.03, 0, 0.015);
  draw("#CB74FF", 0, 0, 0);
  draw("rgba(246,222,255,0.75)", -0.066, -0.012, -0.022);
}

function drawGate(d: Draw, t: TableMaze, i: number, open: number, locked: boolean): void {
  const g = t.gates[i]!, q = t.q, hue = g.kind === "plate" ? TILT_TONES.plate : TILT_TONES.key, e = open * open * (3 - 2 * open);
  const deep = g.kind === "plate" ? "#0C8A56" : "#7A2FB4", gold = locked && open > 0.8;
  const { c } = d, high = 0.66 * q;
  // Along the gate (u) and across it (w), in cells.
  const spot = (u: number, w: number): [number, number] => (g.down ? [g.x + w * q, g.z - u * q] : [g.x + u * q, g.z + w * q]);
  const bar = (u0: number, w0: number, u1: number, w1: number, wide: number, y: number, tone: string, foot: string) => {
    const [ax, az] = spot(u0, w0), [bx, bz] = spot(u1, w1);
    for (const [h, col, w] of [[0.05 * q, foot, wide], [y * 0.5, foot, wide], [y, tone, wide]] as const) {
      const a = d.at(ax, h, az), b = d.at(bx, h, bz);
      c.strokeStyle = col;
      c.lineWidth = w * q * d.v.unit;
      c.lineCap = "butt";
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
  };
  const badge = (y: number, r: number) => flatAt(d, g.x, y, g.z, (k) => {
    if (gold) {
      disc(k, r * 1.46, "rgba(40,14,0,0.5)", 0.02, 0.05);
      disc(k, r * 1.42, "#FFC61E");
      disc(k, r * 1.1, "#4A2A06");
    }
    disc(k, r * 1.04, deep);
    disc(k, r, hue);
    mark(k, g.kind, r);
  }, q);
  if (e > 0.5) badge(0.03 * q, 0.27);
  for (const s of [-1, 1]) {
    // A door: hinged at its post, shut across the gap or swung right back.
    const hinge = s * (0.46 - 0.09 * e), a = e * (locked ? 1.5 : 1.12);
    bar(hinge, 0, hinge - s * Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.17, high * 0.9, hue, deep);
  }
  if (e < 0.35) bar(-0.42, 0, 0.42, 0, 0.24, high, hue, deep);
  for (const s of [-1, 1]) {
    const [x, z] = spot(s * 0.46, 0);
    flatAt(d, x, high, z, (k) => {
      const r = 0.125, tone = k.createRadialGradient(-0.04, -0.05, 0.01, 0, 0, r);
      tone.addColorStop(0, "#FFFFFF");
      tone.addColorStop(0.35, gold ? "#FFD15A" : hue);
      tone.addColorStop(1, gold ? "#A26A08" : deep);
      disc(k, r, tone);
    }, q);
  }
  if (e <= 0.5) badge(high + 0.1 * q, 0.25);
}
/* design-lint-ignore-end */

/* ================================ The marbles ================================ */

const TEX_W = 128, TEX_H = 64;
const glassTex: (Uint8ClampedArray | null)[] = [null, null];
/** The glass's swirl, wrapped round the ball: bands of light and deep colour, blurred at their edges. */
function texOf(n: number): Uint8ClampedArray {
  let out = glassTex[n];
  if (out) return out;
  out = new Uint8ClampedArray(TEX_W * TEX_H * 3);
  const rgb = SWIRL[n]!.slice(0, 3).map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const d = dice(8), wide = Array.from({ length: 7 }, () => 9 + d() * 22);
  for (let y = 0; y < TEX_H; y++)
    for (let x = 0; x < TEX_W; x++) {
      let col = rgb[0]!.slice();
      const X = x * 4, Y = y * 4;
      for (let k = 0; k < 7; k++) {
        const mid = 30 + k * 32 + Math.sin(X / 81.5 + k * 1.3) * 26;
        const a = 1 - smooth(wide[k]! / 2 - 5, wide[k]! / 2 + 6, Math.abs(Y - mid));
        if (a > 0) col = col.map((v, i) => lerp(v, rgb[k % 2 ? 1 : 2]![i]!, a));
      }
      out.set(col, (y * TEX_W + x) * 3);
    }
  return (glassTex[n] = out);
}
const ballEls: ({ el: HTMLCanvasElement; c: Ctx; img: ImageData; s: number } | null)[] = [null, null];
/** A glass marble as it has rolled, drawn a pixel at a time (about 60 across): the swirl turns with it, the lamp's light stays. */
function glassBall(b: TableBall, size: number): HTMLCanvasElement | null {
  const n = b.blue ? 0 : 1, s = Math.max(8, Math.min(110, Math.round(size)));
  let e = ballEls[n]!;
  if (!e || e.s !== s) {
    const made = layer(s, s);
    if (!made) return null;
    e = ballEls[n] = { ...made, img: made.c.createImageData(s, s), s };
  }
  const tex = texOf(n), px = e.img.data, R = s / 2, [x, y, z, w] = b.roll;
  // The turn's inverse, as a matrix: from the ball as seen to the ball as painted.
  const m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  for (let j = 0; j < s; j++)
    for (let i = 0; i < s; i++) {
      const o = (j * s + i) * 4, nx = (i + 0.5 - R) / R, nz = (j + 0.5 - R) / R, d2 = nx * nx + nz * nz;
      const edge = (1 - Math.sqrt(d2)) * R + 0.5;
      if (edge <= 0) {
        px[o + 3] = 0;
        continue;
      }
      const ny = Math.sqrt(Math.max(0, 1 - d2));
      const px3 = m[0]! * nx + m[1]! * ny + m[2]! * nz, py3 = m[3]! * nx + m[4]! * ny + m[5]! * nz, pz3 = m[6]! * nx + m[7]! * ny + m[8]! * nz;
      // The swirl's poles lie level at the start (TiltTableView's `SWIRL_AXIS`), so its bands show from above.
      const pole = (px3 + pz3) * Math.SQRT1_2, side = (px3 - pz3) * Math.SQRT1_2;
      const u = ((Math.atan2(side, py3) / TAU + 0.5) * TEX_W) | 0, t = Math.min(TEX_H - 1, (Math.acos(clamp(pole, -1, 1)) / Math.PI) * TEX_H | 0);
      const q = (t * TEX_W + Math.min(TEX_W - 1, u)) * 3;
      // Lit from the upper left; darker towards the edge, with a thin bright rim where the glass bends the light.
      const lit = 0.86 + 0.42 * Math.max(0, -0.32 * nx + 0.86 * ny - 0.4 * nz), rim = Math.pow(1 - ny, 3);
      const spot = Math.pow(Math.max(0, -0.4 * nx + 0.78 * ny - 0.48 * nz), 90) * 1.3;
      const low = Math.pow(Math.max(0, 0.42 * nx + 0.72 * ny + 0.55 * nz), 30) * 0.32;
      const k = lit * (1 - 0.42 * rim), add = 255 * (spot + low + rim * 0.12);
      px[o] = tex[q]! * k + add;
      px[o + 1] = tex[q + 1]! * k + add;
      px[o + 2] = tex[q + 2]! * k + add;
      px[o + 3] = 255 * Math.min(1, edge);
    }
  e.c.putImageData(e.img, 0, 0);
  return e.el;
}
function drawBall(d: Draw, b: TableBall): void {
  if (b.sunk >= 1) return;
  const { c, v } = d, p = d.at(b.x, b.y, b.z), top = d.at(b.x, b.y + 1, b.z);
  // Nearer the camera is a touch bigger, as the 3D view draws it.
  const r = b.r * v.unit * (1 + (b.y * 0.02) + Math.hypot(top.x - p.x, top.y - p.y) * 0);
  if (!b.home && !b.sunk) {
    const f = d.at(b.x + b.r * 0.2, 0, b.z + b.r * 0.26);
    const g = c.createRadialGradient(f.x, f.y, r * 0.3, f.x, f.y, r * 1.18);
    g.addColorStop(0, "rgba(14,2,0,0.62)"); // design-lint-ignore: game art
    g.addColorStop(1, "rgba(14,2,0,0)"); // design-lint-ignore: game art
    c.fillStyle = g;
    c.fillRect(f.x - r * 1.2, f.y - r * 1.2, r * 2.4, r * 2.4);
  }
  const img = glassBall(b, 2 * r * d.dpr);
  if (!img) {
    c.fillStyle = TILT_TONES.balls[b.blue ? 0 : 1];
    c.beginPath();
    c.arc(p.x, p.y, r, 0, TAU);
    c.fill();
    return;
  }
  c.save();
  if (b.sunk) c.globalAlpha = 1 - smooth(0.55, 1, b.sunk);
  c.drawImage(img, p.x - r, p.y - r, 2 * r, 2 * r);
  c.restore();
}

/* ================================ The pad ================================ */

/** The brass-ringed pad on the bench, its gold ball pushed the way the table leans. */
function drawPad(c: Ctx, v: TableView, s: Readonly<TiltState>): void {
  const { x, y, r } = v.pad;
  if (!r) return;
  const img = strategyImage("tilt-pad"), ball = strategyImage("tilt-knob");
  /* design-lint-ignore-start: game art */
  if (img) c.drawImage(img, x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5);
  else {
    disc(c, r * 1.04, "rgba(16,5,0,0.5)", x + 3, y + 5);
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, "#FFC96E");
    g.addColorStop(1, "#C07A1E");
    disc(c, r, g, x, y);
    const w = c.createRadialGradient(x, y - r * 0.1, 4, x, y, r * 0.9);
    w.addColorStop(0, "#5A3A22");
    w.addColorStop(1, "#2A1408");
    disc(c, r * 0.92, w, x, y);
    c.strokeStyle = "#F2B366";
    c.lineWidth = 1.6;
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      c.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
      c.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75);
    }
    c.stroke();
  }
  const [kx, ky] = knobAt(s), bx = x + kx * r, by = y + ky * r, br = r * 0.29;
  if (ball) c.drawImage(ball, bx - br * 1.5, by - br * 1.5, br * 3, br * 3);
  else {
    const g = c.createRadialGradient(bx - br * 0.3, by - br * 0.4, br * 0.1, bx, by, br);
    g.addColorStop(0, "#FFE9A0");
    g.addColorStop(0.45, "#C98F1E");
    g.addColorStop(1, "#5E3A06");
    disc(c, br, g, bx, by);
  }
  /* design-lint-ignore-end */
}

/* ================================ The light over it ================================ */

const glows = new Map<string, HTMLCanvasElement | null>();
/** A soft round light of one colour. */
function glow(c: Ctx, x: number, y: number, r: number, hex: string, a: number): void {
  if (a <= 0.01 || r <= 0) return;
  let el = glows.get(hex);
  if (el === undefined) {
    const made = layer(64, 64);
    if (made) {
      const g = made.c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, rgba(hex, 0.95));
      g.addColorStop(0.3, rgba(hex, 0.45));
      g.addColorStop(1, rgba(hex, 0));
      made.c.fillStyle = g;
      made.c.fillRect(0, 0, 64, 64);
    }
    glows.set(hex, (el = made?.el ?? null));
  }
  if (!el) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = Math.min(1, a);
  c.drawImage(el, x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
/** A four-pointed spark. */
function spark(c: Ctx, x: number, y: number, r: number, tone: string, a: number): void {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha = Math.min(1, a);
  c.fillStyle = tone;
  c.beginPath();
  for (let k = 0; k < 8; k++) {
    const q = (k * Math.PI) / 4, l = k % 2 ? r * 0.2 : r;
    c.lineTo(x + Math.sin(q) * l, y - Math.cos(q) * l);
  }
  c.closePath();
  c.fill();
  c.restore();
}
/** A line of light: a wide soft pass, a bright one and a white heart. */
function beam(c: Ctx, pts: readonly P[], tone: string, w: number, a: number): void {
  if (pts.length < 2 || a <= 0.01) return;
  c.save();
  c.globalAlpha = Math.min(1, a);
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.globalCompositeOperation = "lighter";
  for (const [k, o] of [[4.4, 0.1], [2.8, 0.18], [1.7, 0.4]] as const) {
    c.strokeStyle = rgba(tone, o);
    c.lineWidth = w * k;
    c.stroke();
  }
  c.globalCompositeOperation = "source-over";
  c.strokeStyle = tone;
  c.lineWidth = w;
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.85)";
  c.lineWidth = w * 0.42;
  c.stroke();
  c.restore();
}
/** The points of a line from `a` to `b` of its length (0 to 1). */
function part(p: readonly P[], a: number, b: number): P[] {
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1]! + Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.y - p[i - 1]!.y));
  const L = cum[cum.length - 1]!, A = clamp(a) * L, B = clamp(b) * L;
  if (B <= A) return [];
  const pt = (d: number): P => {
    const i = Math.max(1, cum.findIndex((q) => q >= d)), t = (d - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
    return { x: lerp(p[i - 1]!.x, p[i]!.x, t), y: lerp(p[i - 1]!.y, p[i]!.y, t) };
  };
  return [pt(A), ...p.filter((_, i) => cum[i]! > A && cum[i]! < B), pt(B)];
}
const bow = (a: P, b: P, bend: number, n = 26): P[] => {
  const dx = b.x - a.x, dy = b.y - a.y, m = { x: (a.x + b.x) / 2 - dy * bend, y: (a.y + b.y) / 2 + dx * bend };
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, y: u * u * a.y + 2 * u * t * m.y + t * t * b.y };
  });
};
/** A marble's ring of light. */
function halo(c: Ctx, p: P, r: number, tone: string, a: number, u: number): void {
  if (a <= 0.01) return;
  const pts = Array.from({ length: 37 }, (_, i) => ({ x: p.x + Math.cos((i / 36) * TAU) * r, y: p.y + Math.sin((i / 36) * TAU) * r }));
  beam(c, pts, tone, 2.1 * u, a);
}

function drawPar(c: Ctx, p: P, k: number, words: string, gone: boolean): void {
  const w = 40 * k, h = 17 * k;
  /* design-lint-ignore-start: game art */
  c.fillStyle = "rgba(20,6,0,0.45)";
  c.beginPath();
  c.roundRect(p.x - w / 2 - 0.5 * k, p.y - h / 2 + 1.5 * k, w + k, h + k, 5.5 * k);
  c.fill();
  const g = c.createLinearGradient(0, p.y - h / 2, 0, p.y + h / 2);
  (gone ? ["#C9B384", "#A88348", "#7C5424"] : ["#FFE9AE", "#E2A33C", "#B8731C"]).forEach((q, i) => g.addColorStop(i / 2, q));
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(p.x - w / 2, p.y - h / 2, w, h, 5 * k);
  c.fill();
  c.strokeStyle = gone ? "rgba(255,240,200,0.35)" : "rgba(255,246,214,0.8)";
  c.lineWidth = 0.9 * k;
  c.beginPath();
  c.roundRect(p.x - w / 2 + k, p.y - h / 2 + k, w - 2 * k, h - 2 * k, 4 * k);
  c.stroke();
  c.fillStyle = gone ? "rgba(58,26,4,0.72)" : "#3A1A04";
  /* design-lint-ignore-end */
  c.font = `700 ${12.5 * k}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText(words, p.x, p.y + 4.5 * k);
}

/**
 * What both pictures lay over the table: the lit jewels, the light on an open gate and a held plate, the par plate at the
 * rim's head, and the end of the round. `end` null: the live round's own (the shared sequence).
 */
export function drawTableOver(c: Ctx, s: Readonly<TiltState>, size: CanvasSize, v: TableView, now: TableNow, _over3d = false, given: TableEnd | null = null): void {
  const end = given ?? tableEnd(s), l = now.lean;
  // The loaded side of the brass rim catches the light. The pad stays
  // legible even with a thumb covering the centre of the knob.
  if (!end.on && v.pad.r) {
    const [dx, dy] = knobAt(s);
    const load = Math.min(1, Math.hypot(dx, dy) / 0.62);
    if (load > 0.04) {
      const a = Math.atan2(dy, dx), { x, y, r } = v.pad;
      c.save();
      c.lineCap = "round";
      c.strokeStyle = PALE;
      c.globalAlpha *= load;
      c.lineWidth = r * 0.045;
      c.beginPath();
      c.arc(x, y, r * 0.965, a - load * 0.48, a + load * 0.48);
      c.stroke();
      if (!arcadeReducedLevel()) glow(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.36, GOLD, 0.48 * load);
      c.restore();
    }
  }
  const at = (x: number, y: number, z: number) => onTable(v, l, x, y, z), k = v.unit / 38, t = now.t, all = s.list.length;
  t.gates.forEach((g, i) => {
    const o = now.gates[i]!;
    if (o.open < 0.8) return;
    for (const w of [-1, 1]) {
      const p = at(g.x + (g.down ? 0 : w * 0.46 * t.q), 0.66 * t.q, g.z + (g.down ? w * 0.46 * t.q : 0));
      glow(c, p.x, p.y, 13 * k, o.locked ? GOLD : g.kind === "plate" ? TILT_TONES.plate : TILT_TONES.key, 0.42 * (1 - end.dark * 0.5));
    }
  });
  t.dishes.forEach((d, i) => {
    if (!now.down[i]) return;
    const p = at(d.x, 0, d.z);
    glow(c, p.x, p.y, 34 * k * t.q, TILT_TONES.plate, 0.5);
  });
  if (end.dark > 0) {
    // The lamp goes down over the whole room; what was won keeps its light.
    c.fillStyle = DUSK(end.dark);
    c.fillRect(-1, -1, size.width + 2, size.height + 2);
  }
  const won = end.on && end.won, sec = end.p * TILT_CLIP_S, lastLit = won ? smooth(1.4, 1.6, sec) : 1;
  if (end.on) {
    if (won) rimLight(c, at, k, clamp((sec - 0.3) / 1.1), 0.5 + 0.5 * (1 - smooth(1.5, 2.1, sec)), true);
    else rimLight(c, at, k, 1 - clamp((sec - 0.3) / 1.2), smooth(0, 0.1, sec), false);
    // The marbles keep their light whatever the room does.
    const d: Draw = { c, v, l, dpr: seaDeviceScale(c), at };
    for (const b of now.balls) {
      const q = at(b.x, b.y, b.z);
      glow(c, q.x, q.y, 24 * k * t.q, b.blue ? CYAN : GOLD, 0.5 * smooth(0.25, 0.6, sec));
      drawBall(d, b);
    }
    (won ? winLight : lossLight)(c, s, now, at, k, sec);
  }
  for (let n = 0; n < Math.min(all, s.mazes); n++) {
    const q = pipAt(n, all), g = at(...q), on = won && n === all - 1 ? lastLit : 1;
    glow(c, g.x, g.y, (13 + (won ? 5 * smooth(1.4, 1.7, sec) : 0)) * k, end.on ? "#F2DC62" : GOLD, (won ? 0.6 : 0.8) * on); // design-lint-ignore: game art
    if (!end.on || on <= 0) continue;
    if (!won) disc(c, 2.6 * k, `rgba(255,243,196,${0.9 * on})`, g.x, g.y); // design-lint-ignore: game art
    else {
      // A set jewel: a gold stone in a thin bright ring, with a white star on it.
      disc(c, 4.2 * k, `rgba(236,190,66,${0.85 * on})`, g.x, g.y); // design-lint-ignore: game art
      c.strokeStyle = `rgba(255,231,122,${0.85 * on})`; // design-lint-ignore: game art
      c.lineWidth = 0.9 * k;
      c.beginPath();
      c.arc(g.x, g.y, 3.9 * k, 0, TAU);
      c.stroke();
      star4(c, g.x, g.y, 3.7 * k, on);
    }
  }
  if (won) {
    const q = at(0, 0.7, TABLE.down / 2 + TABLE.rail * 0.52);
    star4(c, q.x, q.y, 6.6 * k, lastLit);
  }
  drawPar(c, at(...PAR_AT), Math.max(0.55, k), parText(s), parText(s) === "—");
}

/** A soft white four-pointed star. */
function star4(c: Ctx, x: number, y: number, r: number, a: number): void {
  c.fillStyle = `rgba(255,253,232,${a})`; // design-lint-ignore: game art
  c.beginPath();
  c.moveTo(x, y - r);
  for (const [px, py] of [[r, 0], [0, r], [-r, 0], [0, -r]] as const) {
    const last = px ? [Math.sign(px), -Math.sign(px)] : [-Math.sign(py), Math.sign(py)];
    c.quadraticCurveTo(x + last[0]! * r * 0.16, y + last[1]! * r * 0.16, x + px, y + py);
  }
  c.fill();
}

type At = (x: number, y: number, z: number) => P;
/** The rim's middle line from the head down one side to the foot's middle (`side` −1 left, 1 right). */
function rimPath(at: At, side: number): P[] {
  const w = TABLE.across / 2 + TABLE.rail * 0.5, h = TABLE.down / 2 + TABLE.rail * 0.5, y = 0.7, out: P[] = [];
  const line = (x0: number, z0: number, x1: number, z1: number, n: number) => {
    for (let i = 0; i <= n; i++) out.push(at(lerp(x0, x1, i / n), y, lerp(z0, z1, i / n)));
  };
  line(0, -h, side * w, -h, 4);
  line(side * w, -h, side * w, h, 10);
  line(side * w, h, 0, h, 4);
  return out;
}

/** The rim's gold, from its head down both sides as far as `far`; sparks at its ends while it runs out. */
function rimLight(c: Ctx, at: At, k: number, far: number, a: number, sparks: boolean): void {
  if (far <= 0) return;
  for (const side of [-1, 1]) {
    const pts = part(rimPath(at, side), 0, far), head = pts[pts.length - 1];
    const on = Math.min(1, far * 1.6);
    if (pts.length > 1 && on > 0.01) {
      // The rail warms to gold from edge to edge, with one fine bright line along its middle.
      c.save();
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      /* design-lint-ignore-start: game art */
      for (const [tone, w, o] of [["#E0AC3E", 8.6, 0.34 * on], ["#F3CE6A", 4.4, 0.42 * on], ["#FFF1B4", 1.5, 0.94 * on]] as const) {
        c.strokeStyle = rgba(tone, o);
        c.lineWidth = w * k;
        c.stroke();
      }
      /* design-lint-ignore-end */
      c.restore();
    }
    // While it runs, and for a moment after, it glows.
    beam(c, pts, "#FFCB66", 2.5 * k, on * clamp(a * 2 - 1)); // design-lint-ignore: game art
    if (head && far < 1) {
      if (sparks) glow(c, head.x, head.y, 20 * k, GOLD, 0.8);
      spark(c, head.x, head.y, 9 * k, PALE, 1);
    }
  }
}

/**
 * Every maze done: each marble is ringed where it settled in its cup, light runs round the brass rim from the head both
 * ways and lights the last jewel in the foot, then a thread of each marble's light runs to that jewel and holds; the rim
 * stays lit. `t` is the clip's seconds.
 */
function winLight(c: Ctx, s: Readonly<TiltState>, now: TableNow, at: At, k: number, t: number): void {
  const all = s.list.length, foot = at(...pipAt(all - 1, all)), fade = 1 - smooth(3.5, 3.85, t);
  const qs = now.balls.map((b) => at(b.x, b.y, b.z));
  // Two cups side by side: their threads swing wider apart, one to each side.
  const near = qs.length > 1 && Math.hypot(qs[0]!.x - qs[1]!.x, qs[0]!.y - qs[1]!.y) < 90 * k;
  now.balls.forEach((b, i) => {
    const q = qs[i]!, r = now.t.cups[i]!.r * k * 38 * 1.04, on = smooth(0.25, 0.45, t), tone = b.blue ? CYAN : "#FFD978"; // design-lint-ignore: game art
    halo(c, q, r, tone, on, k);
    spark(c, q.x + r * 0.8, q.y - r * 0.85, 5 * k, "#FFFFFF", on * (0.6 + 0.4 * Math.sin(t * 9 + i * 2))); // design-lint-ignore: game art
    const path = bow(q, foot, (b.blue ? 0.22 : -0.22) * (near ? 1.5 : 1)), reach = part(path, 0, clamp((t - 1.9) / (b.blue ? 1.1 : 0.9)));
    beam(c, reach, tone, 2 * k, fade);
    const head = reach[reach.length - 1];
    if (head && t < (b.blue ? 3 : 2.8)) spark(c, head.x, head.y, 8 * k, PALE, 1);
  });
  const flash = Math.max(smooth(1.35, 1.5, t) * (1 - smooth(1.65, 2, t)), smooth(2.7, 3, t) * fade);
  glow(c, foot.x, foot.y, 40 * k, GOLD, flash);
  spark(c, foot.x, foot.y, 14 * k, PALE, flash);
}

/**
 * The clock ran out: the room darkens, the rim's gold draws back up to its head and goes, and a cold line runs down the rim
 * and in to the marble that never got home. Threads of gold then carry each cleared maze's light up to the marble that did.
 */
function lossLight(c: Ctx, s: Readonly<TiltState>, now: TableNow, at: At, k: number, t: number): void {
  const w = TABLE.across / 2 + TABLE.rail * 0.5, h = TABLE.down / 2 + TABLE.rail * 0.5;
  const out = now.balls.filter((b) => !b.home), home = now.balls.filter((b) => b.home);
  const cold = clamp((t - 0.95) / 0.75);
  out.forEach((b, i) => {
    // The nearer side of the rim; two marbles out take a side each.
    const side = out.length > 1 ? (i === (out[0]!.x <= out[1]!.x ? 0 : 1) ? -1 : 1) : b.x > 1.2 ? 1 : -1;
    const q = at(b.x, b.y, b.z), r = b.r * k * 38 * 1.14, edge = at(b.x + side * b.r * 1.14, b.y, b.z);
    const pts = part([at(side * w, 0.7, -h), at(side * w, 0.7, b.z), edge], 0, cold), head = pts[pts.length - 1];
    beam(c, pts, CYAN, 1.9 * k, 0.95);
    if (head && cold > 0 && cold < 1) spark(c, head.x, head.y, 8 * k, "#E9FBFF", 1); // design-lint-ignore: game art
    halo(c, q, r, "#D9F8FF", smooth(0.25, 0.45, t), k); // design-lint-ignore: game art
  });
  const done = Math.min(s.mazes, s.list.length), one = home[0];
  if (one) {
    const cup = now.t.cups[one.blue ? 0 : 1]!, q = at(one.x, one.y, one.z), r = cup.r * k * 38 * 1.04, on = smooth(0.25, 0.45, t), fade = 1 - smooth(3.55, 3.85, t);
    for (let n = 0; n < done; n++) {
      const foot = at(...pipAt(n, s.list.length)), from = 1.85 + n * 0.15, far = clamp((t - from) / 0.95);
      const pts = part(bow(foot, q, (n - (done - 1) / 2) * 0.2 || 0.02), 0, far), head = pts[pts.length - 1];
      beam(c, pts, "#FFD978", 1.8 * k, fade); // design-lint-ignore: game art
      if (head && far < 1) spark(c, head.x, head.y, 7 * k, PALE, 1);
      glow(c, foot.x, foot.y, 22 * k, GOLD, 0.6 * smooth(from - 0.1, from + 0.2, t) * fade);
    }
    const lift = done ? smooth(2.6, 3, t) * fade : 0;
    glow(c, q.x, q.y, r * 2.2, "#FFC25A", 0.3 * lift * on); // design-lint-ignore: game art
    halo(c, q, r, "#FFD978", on, k); // design-lint-ignore: game art
    spark(c, q.x + r * 0.8, q.y - r * 0.85, 5 * k, "#FFFFFF", on); // design-lint-ignore: game art
  }
}

/* ================================ The whole picture ================================ */

const memories = new WeakMap<HTMLCanvasElement | OffscreenCanvas | object, TableMemory>();
const memoryOf = (c: Ctx): TableMemory => {
  const key = (c.canvas as object | null) ?? c;
  let m = memories.get(key);
  if (!m) memories.set(key, (m = tableMemory()));
  return m;
};

export interface TablePicture {
  /** The pad on the bench below the table (the live stage), or the table alone in its box. */
  play?: boolean;
  /** The bench behind it (false: whatever is already there). */
  bench?: boolean;
  end?: TableEnd | null;
  /** No memory between frames: the table drawn as the state says it stands. */
  still?: boolean;
}
/** Everything under the gates and the rolling marbles: the bench, the pad, the floor and what lies on it, the rim and the walls. */
function paintTable(d: Draw, s: Readonly<TiltState>, size: CanvasSize, now: TableNow, play: boolean, onBench: boolean): void {
  const { c, v, l, dpr } = d, { t } = now;
  // Reduced effects (a slow phone): the shadow is part of the bench and no longer moves with the lean, and the floor's mesh is coarser.
  const lite = play && onBench && arcadeReducedLevel() > 0;
  if (onBench) {
    const bench = benchOf(v, play, dpr, lite);
    if (bench) c.drawImage(bench, 0, 0, size.width, size.height);
    else paintBench(c, 0, 0, size.width, size.height, v.pad.x, v.pad.y, Math.max(390, v.W * 0.7));
  }
  if (!lite) drawShadow(d);
  drawPad(c, v, s);
  const floor = floorOf(t, v.unit * dpr);
  if (floor) layFlat(c, v, l, floor, 0, lite);
  t.dishes.forEach((p, i) => flatAt(d, p.x, 0.02, p.z, (k) => dishArt(k, now.down[i]!), t.dish));
  t.cups.forEach((p, i) => flatAt(d, p.x, 0.04, p.z, (k) => cupPic(k, i, !!now.balls[i]?.home, p.r * v.unit * dpr), p.r));
  t.keys.forEach((p, i) => {
    const u = now.keys[i]!;
    if (u < 1) flatAt(d, p.x, (0.1 + 1.4 * u) * t.q, p.z, keyArt, 1.12 * t.q * (1 - u * u));
  });
  for (const b of now.balls) if (b.sunk) drawBall(d, b);
  drawFrame(d, lite);
  drawWalls(d, t, lite);
}

interface Steady {
  /** What the last frame's table looked like, and the picture kept of it (`had`: what that picture shows). */
  last: string;
  had: string;
  t: TableMaze | null;
  pic: { el: HTMLCanvasElement; c: Ctx } | null;
}
const steadies = new WeakMap<object, Steady>();
/**
 * While the table is held still (level, or leaned and settled) only the marbles move, so from its second still frame the
 * rest is one kept picture. A slow phone's frame then costs a fraction. False: this frame has to be painted.
 */
function steadyTable(d: Draw, s: Readonly<TiltState>, size: CanvasSize, now: TableNow): boolean {
  const { c, v, l, dpr } = d, on = c.canvas as object | null;
  if (!on || typeof document === "undefined" || now.balls.some((b) => b.sunk > 0 && b.sunk < 1)) return false;
  let m = steadies.get(on);
  if (!m) steadies.set(on, (m = { last: "", had: "", t: null, pic: null }));
  // A ten-thousandth of a radian moves the table's edge 0.03 px.
  const key = [v.W, v.H, dpr, arcadeReducedLevel(), strategyArtVersion(), Math.round(l.x * 1e4), Math.round(l.z * 1e4), s.lx, s.ly, now.down, now.keys, now.balls.map((b) => b.home)].join("|");
  const still = key === m.last && now.t === m.t;
  m.last = key;
  m.t = now.t;
  if (!still) {
    m.had = "";
    return false;
  }
  if (m.had !== key) {
    const w = Math.round(v.W * dpr), h = Math.round(v.H * dpr);
    if (!m.pic || m.pic.el.width !== w || m.pic.el.height !== h) m.pic = layer(w, h, true);
    if (!m.pic) return false;
    m.pic.c.setTransform(w / v.W, 0, 0, h / v.H, 0, 0);
    paintTable({ ...d, c: m.pic.c }, s, size, now, true, true);
    m.had = key;
  }
  c.drawImage(m.pic!.el, 0, 0, size.width, size.height);
  return true;
}

/** The whole table on a 2D canvas, `size` px. */
export function drawTable(c: Ctx, s: Readonly<TiltState>, size: CanvasSize, o: TablePicture = {}): void {
  const play = o.play !== false, v = tableView(size.width, size.height, play), end = o.end ?? PLAYING;
  const now = tableNow(s, memoryOf(c), o.still || reducedMotion() && play === false);
  const l = now.lean;
  const dpr = seaDeviceScale(c);
  const d: Draw = { c, v, l, dpr, at: (x, y, z) => onTable(v, l, x, y, z) };
  c.save();
  c.lineJoin = "miter";
  const { t } = now;
  if (!play || o.bench === false || !steadyTable(d, s, size, now)) paintTable(d, s, size, now, play, o.bench !== false);
  t.gates.forEach((_, i) => drawGate(d, t, i, now.gates[i]!.open, now.gates[i]!.locked));
  for (const b of now.balls) if (!b.sunk) drawBall(d, b);
  // The jewels' seats in the rim's foot.
  const all = s.list.length;
  for (let n = 0; n < all; n++) {
    const p = d.at(...pipAt(n, all)), r = 0.135 * v.unit, lit = n < s.mazes;
    /* design-lint-ignore-start: game art */
    disc(c, r * 1.25, "#4A2C06", p.x, p.y);
    disc(c, r * 1.12, "#C28A1E", p.x, p.y);
    disc(c, r * 0.82, lit ? "#FFD766" : n === s.mazes ? "#7A5A22" : "#1A120C", p.x, p.y);
    disc(c, r * 0.26, lit ? "#FFFBE6" : "rgba(255,236,190,0.5)", p.x - r * 0.24, p.y - r * 0.26);
    /* design-lint-ignore-end */
  }
  drawTableOver(c, s, size, v, now, false, end);
  c.restore();
}

/** tiltRev 15's game as the stage draws it: the table and the pad filling the slot, its finish on the same table. */
export function tableStageGame(game: ArcadeGame<TiltState, ArcadeInputEvent | null>, stage: TableStage): ArcadeGame<TiltState, ArcadeInputEvent | null> {
  return {
    ...game,
    draw: (c, s, size) => {
      noteTableStage(stage, size, s);
      // The bench is painted here just as the arena's scene paints it past this canvas's edges.
      drawTable(c, s, size, { end: tableEnd(s) });
      drawBoxDim(c, "tilt", performance.now());
    },
  };
}
