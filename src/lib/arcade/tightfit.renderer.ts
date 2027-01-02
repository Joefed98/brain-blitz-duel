/**
 * Tight Fit's art: the signed December 2026 look (PR 986, stage 2), carved jade walls coming down a cave of jade and
 * turquoise crystal, and a crystal of amber glass (Joe's settings, 27 Dec 2026). The rock and the jade are rendered
 * (scripts/tightfit-art, public/tightfit); the amber crystal, the hole and all the light are drawn here in world px (390 across;
 * `tightFitView` puts the cave in the play area).
 *
 * The camera is the mockup's: 60 units off and straight on, a unit 10 px, its vanishing point over the crystal. So a wall
 * keeps its shape as it comes, and at the crystal its hole is exactly the size of the crystal's front (the bounds rule).
 * The crystal leans back a little so its top shows, and squares up as the wall arrives.
 *
 * Display only: it reads the sim's state (lib/arcade/tightfit.ts) and never writes to it.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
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
  tfArrive,
  tfCubes,
  tfHoleSquares,
  tfNeat,
  tfOutline,
  tightFitIsOver,
  tightFitWon,
  tightFitSpec,
  type TightFitRev,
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
export const TIGHT_FIT_SHEETS: readonly string[] = ["tightfit/wall", "tightfit/cave", "tightfit/arch-0", "tightfit/arch-1", "tightfit/arch-2", "tightfit/sky-win"];

/** The light in the cave: pale turquoise, jade, deep lagoon, and a dark cave of bright mint; embers of amber once it is lost. */
const LIGHT: Readonly<Record<TightFitLevel | "loss" | "win", string>> = {
  easy: "104,236,224",
  normal: "38,220,160",
  hard: "20,186,214",
  expert: "150,255,176",
  loss: "255,112,60",
  win: "255,206,122",
};
/** How dark the cave falls away from its daylight. */
const SHADE: Readonly<Record<TightFitLevel, number>> = { easy: 0.5, normal: 0.62, hard: 0.7, expert: 0.82 };
/** The hole's lit edge. */
const HOLE = "160,255,226";
const AMBER = "255,176,48";
const GOLD = "#e2c07a";
const GOLD_BRIGHT = "#ffc94a";
const MINT = "#7dffe0";
const RED = "#ff5a72";
/** What the foot of the screen and the light behind a box go down to. */
const SHADOW = "2,14,12";

/** The camera's distance and a cube's side, in units; a unit is 10 px at the crystal. */
const DIST = 60;
const CUBE = 5.8;
/** The cave runs on this far past where a wall comes into view; and a wall starts this far off, near enough for its hole to be read. */
const FAR = 105;
const DEEP = 92;
/** The crystal's middle under the vanishing point, and the floor, in px at the crystal. */
const DROP = 325;
const FLOOR = DROP + 142;
const BAY = 22;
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
/** The cave in a play area of `width` by `height` CSS px. */
export function tightFitView(width: number, height: number): TightFitView {
  const k = Math.min(width / TF_W, height / TF_H) || 1;
  const ox = (width - TF_W * k) / 2;
  const oy = (height - TF_H * k) / 2;
  const top = -oy / k;
  const bottom = (height - oy) / k;
  // The mockup's play area is 792 tall: where there is less, the roof gives up most of it.
  return { k, ox, oy, left: -ox / k, top, right: (width - ox) / k, bottom, x: TF_W / 2, y: top + 235 + (Math.min(1000, bottom - top) - 792) * 0.72 };
}
/** The size of a thing `z` units beyond the crystal's front, against its size there. */
const scaleAt = (z: number): number => DIST / Math.max(6, DIST + z);

/* ---- The cave ---- */

type Mood = TightFitLevel | "loss";
/** What stands still: the cave running on to the daylight, its picture scaled about its own vanishing point to cover the screen. */
function paintCave(c: CanvasRenderingContext2D, v: TightFitView, mood: Mood): void {
  c.fillStyle = "#03110f";
  c.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  const cave = gameSheet("tightfit/cave");
  const far = scaleAt(FAR + 45);
  if (cave) {
    // The picture is 390 by 792 with its vanishing point 235 down.
    const k = Math.max((v.right - v.left) / TF_W, (v.y - v.top) / 235, (v.bottom - v.y) / 557);
    c.drawImage(cave, v.x - (TF_W / 2) * k, v.y - 235 * k, TF_W * k, 792 * k);
  } else {
    const g = c.createRadialGradient(v.x, v.y + 40, 20, v.x, v.y + 40, 460);
    g.addColorStop(0, "#1c8f80");
    g.addColorStop(0.3, "#0c4640");
    g.addColorStop(1, "#04161a");
    c.fillStyle = g;
    c.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  }
  // Each level's own light in the same cave, from the daylight outward; the rest falls into shade, so what moves stands out.
  const shade = c.createRadialGradient(v.x, v.y + 30, 60, v.x, v.y + 30, 560);
  shade.addColorStop(0, "rgba(1,14,13,0)");
  shade.addColorStop(1, mood === "loss" ? "rgba(8,4,4,0.86)" : `rgba(1,14,13,${SHADE[mood]})`);
  c.fillStyle = shade;
  c.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  c.save();
  c.globalCompositeOperation = "soft-light";
  c.fillStyle = `rgba(${LIGHT[mood]},0.55)`;
  c.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  c.restore();
  softGlow(c, v.x, v.y + 20, 190, LIGHT[mood], 0.55);
  softGlow(c, v.x, v.y + (DROP - 40) * far, 70, "225,255,244", 0.6);
}

/** A picture painted here and finished with: a fixed bitmap where the browser can make one, since drawing from a live canvas copies it each time. */
type Painted = ArtCanvas | ImageBitmap;
const finished = (canvas: ArtCanvas): Painted => ("transferToImageBitmap" in canvas ? canvas.transferToImageBitmap() : canvas);

let backdrop: { key: string; picture: Painted; e: number; f: number } | null = null;
/** The cave behind the run, painted once for a level and a canvas size; a shake moves the finished picture. */
function drawCave(ctx: CanvasRenderingContext2D, v: TightFitView, mood: Mood): void {
  const at = (ctx as { canvas?: { width: number; height: number } }).canvas;
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  if (!at || !m || m.b || m.c || at.width < 1 || at.height < 1) return paintCave(ctx, v, mood);
  const key = `${mood}:${sheetsReady(["tightfit/cave"])}:${at.width}x${at.height}:${m.a},${m.d}:${v.left},${v.top},${v.right},${v.bottom}`;
  if (backdrop?.key !== key) {
    const canvas = artCanvas(at.width, at.height);
    const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
    if (!canvas || !c) return paintCave(ctx, v, mood);
    c.setTransform(m.a, 0, 0, m.d, m.e, m.f);
    paintCave(c, v, mood);
    if (backdrop && "close" in backdrop.picture) backdrop.picture.close();
    backdrop = { key, picture: finished(canvas), e: m.e, f: m.f };
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(backdrop.picture, m.e - backdrop.e, m.f - backdrop.f);
  ctx.restore();
}

/** Where each arch's picture has rock, in bands down it: each band's foot, and how far in its left and right sides reach (as shares). */
const ARCH_BANDS = [0.08, 0.15, 0.22, 0.36, 0.71, 0.93, 1] as const;
const ARCH_ROCK = [
  [[0.5, 0.5], [0.45, 0.63], [0.42, 0.73], [0.2, 0.79], [0.14, 0.84], [0.17, 0.81], [0.5, 0.5]],
  [[0.5, 0.5], [0.38, 0.51], [0.25, 0.76], [0.24, 0.79], [0.13, 0.86], [0.2, 0.74], [0.5, 0.5]],
  [[0.5, 0.5], [0.48, 0.59], [0.48, 0.75], [0.29, 0.78], [0.14, 0.84], [0.17, 0.6], [0.5, 0.5]],
] as const;

const arches = new Map<string, Painted>();
/**
 * An arch with the level's light on its rock, thrown by the big crystals at its feet: painted once a colour and kept, at the
 * picture's size, half and a quarter. The far arches draw from the small ones: shrinking the big one each frame is slow.
 */
function litArch(n: number, rgb: string, wide: number): Painted | HTMLImageElement | null {
  const arch = gameSheet(`tightfit/arch-${n}`);
  if (!arch) return null;
  const size = wide > arch.naturalWidth * 0.55 ? 1 : wide > arch.naturalWidth * 0.28 ? 2 : 4;
  const known = arches.get(`${n}:${rgb}:${size}`);
  if (known) return known;
  const canvas = artCanvas(Math.round(arch.naturalWidth / size), Math.round(arch.naturalHeight / size));
  const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
  if (!canvas || !c) return arch;
  const { width: w, height: h } = canvas;
  c.imageSmoothingQuality = "high";
  c.drawImage(arch, 0, 0, w, h);
  // Added light, then cut back to the rock's own shape.
  c.globalCompositeOperation = "lighter";
  for (const x of [0.08, 0.92]) {
    const g = c.createRadialGradient(w * x, h * 0.86, 0, w * x, h * 0.86, w * 0.34);
    g.addColorStop(0, `rgba(${rgb},0.62)`);
    g.addColorStop(0.5, `rgba(${rgb},0.26)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, h * 0.4, w, h * 0.6);
  }
  c.globalCompositeOperation = "destination-in";
  c.drawImage(arch, 0, 0, w, h);
  // Its outer edges melt into the arch behind, where a wide screen shows them.
  const edge = c.createLinearGradient(0, 0, w, 0);
  for (const [at, alpha] of [
    [0, 0],
    [0.07, 1],
    [0.93, 1],
    [1, 0],
  ] as const)
    edge.addColorStop(at, `rgba(0,0,0,${alpha})`);
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);
  const lit = finished(canvas);
  arches.set(`${n}:${rgb}:${size}`, lit);
  return lit;
}

/** The arches, the light in their crystals and the studs of the path, `run` units further along than at the start; only those nearer than `from`. */
function drawArches(ctx: CanvasRenderingContext2D, v: TightFitView, run: number, rgb: string, from: number, to: number): void {
  const lean = arcadeReducedEffects();
  const bay = Math.floor(run / BAY);
  const off = run - bay * BAY;
  // Canvas pixels to a world px, for the size of picture to draw from.
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const dense = m?.a || 2;
  const lift = m?.f ?? 0;
  for (let i = 6; i >= -2; i--) {
    const z = i * BAY - off;
    if (z > from || z <= to || z < -44 || (lean && (z > 46 || (bay + i) % 2 !== 0))) continue;
    const k = scaleAt(z);
    const fog = clamp01(1.15 - z / 135);
    const nth = bay + i;
    ctx.save();
    ctx.globalAlpha = fog;
    // The path: two cut stones to a bay set in the floor, either side; the near ones throw a little light.
    if (!lean) for (const far of [z + BAY / 2, z]) {
      const k0 = scaleAt(far);
      const k1 = scaleAt(far + 7);
      const k2 = scaleAt(far + 3.5);
      const y = FLOOR - 9;
      for (const a of [-1, 1]) {
        if (far < 34) softGlow(ctx, v.x + a * 90 * k0, v.y + y * k0 - 14 * k0, 34 * k0, rgb, 0.55);
        ctx.beginPath();
        ctx.moveTo(v.x + a * 90 * k0, v.y + y * k0);
        ctx.lineTo(v.x + a * 98 * k2, v.y + y * k2);
        ctx.lineTo(v.x + a * 90 * k1, v.y + y * k1);
        ctx.lineTo(v.x + a * 82 * k2, v.y + y * k2);
        ctx.closePath();
        ctx.fillStyle = "#dcfff4";
        ctx.fill();
      }
    }
    // 64 by 84 units, its foot 18 under the crystal. Only its rock is drawn: the picture is clear inside the arch, and a near one
    // would lay that over the whole screen. Three arches, either way round, so the cave does not repeat.
    const which = ((nth % 3) + 3) % 3;
    const arch = litArch(which, rgb, (lean ? 320 : 640) * k * dense);
    ctx.translate(v.x, v.y + (DROP - 660) * k);
    if (nth & 1) ctx.scale(-1, 1);
    if (arch) {
      const [rw, rh] = "naturalWidth" in arch ? [arch.naturalWidth, arch.naturalHeight] : [arch.width, arch.height];
      // The bands meet on whole canvas pixels, so no seam shows between them.
      const foot0 = v.y + (DROP - 660) * k;
      const snap = (share: number) => (Math.round((foot0 + share * 840 * k) * dense + lift) - lift) / dense - foot0;
      const piece = (from: number, to: number, y0: number, y1: number, top: number, high: number) =>
        ctx.drawImage(arch, from * rw, y0 * rh, (to - from) * rw, (y1 - y0) * rh, (from - 0.5) * 640 * k, top, (to - from) * 640 * k, high);
      let y0 = 0;
      let top = snap(0);
      ARCH_BANDS.forEach((y1, b) => {
        const next = snap(y1);
        const [l, r] = ARCH_ROCK[which]![b]!;
        if (next > top) {
          if (r - l < 0.01) piece(0, 1, y0, y1, top, next - top);
          else {
            piece(0, l, y0, y1, top, next - top);
            piece(r, 1, y0, y1, top, next - top);
          }
        }
        y0 = y1;
        top = next;
      });
    } else {
      ctx.strokeStyle = "#1a5a50";
      ctx.lineWidth = 34 * k;
      ctx.beginPath();
      ctx.moveTo(-270 * k, 830 * k);
      ctx.lineTo(-270 * k, 400 * k);
      ctx.quadraticCurveTo(-250 * k, 40 * k, 0, 40 * k);
      ctx.quadraticCurveTo(250 * k, 40 * k, 270 * k, 400 * k);
      ctx.lineTo(270 * k, 830 * k);
      ctx.stroke();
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
  /** The light that fills it, where that is not the cave's pale daylight. */
  fill?: string;
  /** The crystal is going through: nothing in the way of it. */
  open?: boolean;
}

/** The wall's jade at the picture's corner: a little shade on it, then the cave's light from either side. */
function paintSteel(c: CanvasRenderingContext2D, wide: number, high: number, rgb: string): void {
  const steel = gameSheet("tightfit/wall");
  if (steel) c.drawImage(steel, 0, 0, wide, high);
  else {
    const g = c.createLinearGradient(0, 0, 0, high);
    g.addColorStop(0, "#1f7a66");
    g.addColorStop(1, "#0a3a36");
    c.fillStyle = g;
    c.fillRect(0, 0, wide, high);
  }
  c.fillStyle = "rgba(0,16,14,0.2)";
  c.fillRect(0, 0, wide, high);
  c.globalCompositeOperation = "lighter";
  for (const a of [0, 1]) {
    const g = c.createLinearGradient(a ? wide : 0, 0, a ? wide * 0.68 : wide * 0.32, 0);
    g.addColorStop(0, `rgba(${rgb},0.34)`);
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

const cutWalls = new Map<string, Painted>();
/**
 * The jade with its hole left out and the seams of the squares left in (so a hole's size can be counted), painted once a wall:
 * cutting it afresh each frame is slow. The hole's bright edge is drawn live over it. The last few are kept.
 */
function cutWall(rgb: string, hole: number): Painted | null {
  const key = `${rgb}:${hole}`;
  const known = cutWalls.get(key);
  if (known) return known;
  const lit = litSteel(rgb);
  const canvas = lit && artCanvas(lit.width, lit.height);
  const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
  if (!lit || !canvas || !c) return null;
  const { w, h } = holeSize(hole);
  const side = CUBE * 10;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "copy";
  c.drawImage(lit, 0, 0);
  // The wall is 460 by 470, the hole's middle 230 across and 330 down it.
  c.setTransform(canvas.width / 460, 0, 0, canvas.height / 470, 0, 0);
  // The jade goes dark round the hole, so the lit opening is the one bright thing on the wall.
  c.globalCompositeOperation = "source-atop";
  const dark = c.createRadialGradient(230, 330, 40, 230, 330, 250);
  dark.addColorStop(0, "rgba(0,16,15,0.86)");
  dark.addColorStop(0.45, "rgba(0,16,15,0.62)");
  dark.addColorStop(1, "rgba(0,16,15,0.12)");
  c.fillStyle = dark;
  c.fillRect(0, 0, 460, 470);
  const at = (x: number, y: number): [number, number] => [230 + (x - w / 2) * side, 330 + (y - h / 2) * side];
  c.globalCompositeOperation = "source-over";
  c.strokeStyle = "rgba(1,20,18,0.8)";
  c.lineWidth = 1.6;
  c.beginPath();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(hole & (1 << (y * TF_SIDE + x)))) c.rect(...at(x, y), side, side);
  c.stroke();
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  c.beginPath();
  for (const loop of tightFitHoleLoops(hole)) {
    loop.forEach(([x, y], i) => (i ? c.lineTo(...at(x, y)) : c.moveTo(...at(x, y))));
    c.closePath();
  }
  c.fill("evenodd");
  if (cutWalls.size > 3) {
    const [old, picture] = cutWalls.entries().next().value!;
    if ("close" in picture) picture.close();
    cutWalls.delete(old);
  }
  const cut = finished(canvas);
  cutWalls.set(key, cut);
  return cut;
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
  // The opening is full of light, all of it and nothing but it: from far off its shape is read as a whole, not as a thin line, and
  // near to it is what the amber crystal stands out against. Once the crystal is in it, the opening is clear.
  const lit = o.open ? 0 : 1;
  ctx.fillStyle = `rgba(${o.fill ?? "206,255,238"},${(0.6 + 0.32 * clamp01(o.z / 40)) * lit})`;
  ctx.fillRect(x0, y0, wide, high);
  for (const loop of tightFitHoleLoops(wall.hole))
    loop.forEach(([x, y], i) => {
      const [p, q] = loop[(i + 1) % loop.length]!;
      const flat = y === q;
      ctx.fillStyle = flat ? "#a6f2d8" : "#3f9f8a";
      ctx.beginPath();
      ctx.moveTo(front.x(x), front.y(y));
      ctx.lineTo(front.x(p), front.y(q));
      ctx.lineTo(back.x(p), back.y(q));
      ctx.lineTo(back.x(x), back.y(y));
      ctx.closePath();
      ctx.fill();
    });
  // Its squares, so it can be counted.
  ctx.strokeStyle = `rgba(0,70,62,${0.5 * lit})`;
  ctx.lineWidth = Math.max(0.8, 1.8 * k);
  ctx.beginPath();
  for (let n = 1; n < w; n++) ctx.moveTo(front.x(n), front.y(0)), ctx.lineTo(front.x(n), front.y(h));
  for (let n = 1; n < h; n++) ctx.moveTo(front.x(0), front.y(n)), ctx.lineTo(front.x(w), front.y(n));
  ctx.stroke();
  ctx.restore();
  // The jade, with the hole left out.
  const cut = cutWall(o.rgb, wall.hole);
  if (cut) ctx.drawImage(cut, x0, y0, wide, high);
  else {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, wide, high);
    outline(front);
    ctx.clip("evenodd");
    ctx.translate(x0, y0);
    paintSteel(ctx, wide, high, o.rgb);
    ctx.translate(-x0, -y0);
    ctx.strokeStyle = "rgba(1,20,18,0.8)";
    ctx.lineWidth = Math.max(0.8, 1.6 * k);
    ctx.beginPath();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(wall.hole & (1 << (y * TF_SIDE + x)))) ctx.rect(front.x(x), front.y(y), side * k, side * k);
    ctx.stroke();
    ctx.restore();
  }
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
  /** Without the light round it. */
  bare?: boolean;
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
  if (!o.bare) softGlow(ctx, o.x, o.y, size * 2.6, AMBER, 0.42);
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
      // The core's light through the glass, and one hard glint along the top of a front (filled straight: a clip a face is slow).
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.72);
      core.addColorStop(0, light === 1 ? "rgba(255,240,150,0.6)" : "rgba(255,206,90,0.4)");
      core.addColorStop(1, "rgba(255,190,60,0)");
      ctx.fillStyle = core;
      ctx.fill();
      if (light === 3) {
        const [p, q, , r] = s as [[number, number], [number, number], [number, number], [number, number]];
        const on = (m: number, n: number): [number, number] => [p[0] + (q[0] - p[0]) * m + (r[0] - p[0]) * n, p[1] + (q[1] - p[1]) * m + (r[1] - p[1]) * n];
        ctx.beginPath();
        ctx.moveTo(...on(0.12, 0.13));
        ctx.lineTo(...on(0.62, 0.13));
        ctx.strokeStyle = "rgba(255,255,240,0.4)";
        ctx.lineWidth = Math.max(1, size * 0.05);
        ctx.stroke();
      }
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

let still: { key: string; picture: Painted } | null = null;
/** The crystal while nothing about it moves: painted once and kept, for as long as it stands as it is. */
function drawStillCrystal(ctx: CanvasRenderingContext2D, cubes: readonly TightFitCube[], o: CrystalLook): void {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const half = o.side * 3.2;
  const wide = m ? Math.ceil(half * 2 * m.a) : 0;
  if (!m || m.b || m.c || m.a !== m.d || wide < 8) return drawCrystal(ctx, cubes, o);
  // The picture's corner on a whole canvas pixel, so the blit is a straight copy.
  const left = Math.round((o.x - half) * m.a + m.e);
  const top = Math.round((o.y - half) * m.a + m.f);
  const key = `${cubes.join("|")};${o.x},${o.y},${o.vx},${o.vy},${o.side},${o.lean ?? 0};${m.a},${m.e - left},${m.f - top}`;
  if (still?.key !== key) {
    const canvas = artCanvas(wide, wide);
    const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
    if (!canvas || !c) return drawCrystal(ctx, cubes, o);
    c.setTransform(m.a, 0, 0, m.a, m.e - left, m.f - top);
    drawCrystal(c, cubes, { ...o, bare: true });
    if (still && "close" in still.picture) still.picture.close();
    still = { key, picture: finished(canvas) };
  }
  softGlow(ctx, o.x, o.y, o.side * 2.6, AMBER, 0.42);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(still.picture, left, top);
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
    ctx.strokeStyle = `rgba(196,255,236,${(0.06 + 0.2 * scatter(i, 4)) * strong * Math.sin(Math.PI * u)})`;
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
  ctx.fillStyle = on ? GOLD_BRIGHT : "#2a4f4a";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawTop(ctx: CanvasRenderingContext2D, s: TightFitState, v: TightFitView): void {
  const spec = tightFitSpec(s.level, s.rev);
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
    if (done?.ok) softGlow(ctx, x, y, r * 3.2, "125,255,224", 0.6);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = done ? (done.ok ? MINT : RED) : "rgba(150,200,188,0.5)";
    ctx.fill();
  }
}

function shout(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string, age: number, life: number): void {
  const alpha = easeStep(age, 0, 0.05) * (1 - easeStep(age, life - 0.18, 0.18));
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
  ctx.strokeStyle = "rgba(0,14,12,0.85)";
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

/** Units of cave gone by while a wall that has been met rushes past. */
const PASS_RUN = 2 * BAY;
/** How far off a wall starts: every wall comes at its level's one pace, so the longer look at a pair's first is a longer way (up to where its hole would be too small to read). */
const deepOf = (level: TightFitLevel, wall: TightFitWall, rev: TightFitRev): number => Math.min(106, (DEEP * tfArrive(level, wall, rev)) / tightFitSpec(level, rev).arrive);
/** Units of cave gone by before wall `i`. */
function runTo(s: TightFitState, i: number): number {
  let run = 0;
  for (let j = 0; j < i; j++) run += deepOf(s.level, s.walls[j]!, s.rev) + PASS_RUN;
  return run;
}

/** The second hole of a pair, shown small over the wall in front: what the same crystal must fit next. */
/** The hole's edge over the crystal in front of it, so its shape is never lost behind the one thing that has to fit it. */
function drawHoleOver(ctx: CanvasRenderingContext2D, v: TightFitView, hole: number, z: number, alpha: number): void {
  if (alpha <= 0) return;
  const { w, h } = holeSize(hole);
  const k = scaleAt(z);
  const side = CUBE * 10 * k;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const loop of tightFitHoleLoops(hole)) {
    loop.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, v.x + (x - w / 2) * side, v.y + DROP * k + (y - h / 2) * side));
    ctx.closePath();
  }
  ctx.strokeStyle = "rgba(0,52,46,0.85)";
  ctx.lineWidth = 3.4 * k + 2.6;
  ctx.stroke();
  ctx.strokeStyle = "#f2fffa";
  ctx.lineWidth = 2.2 * k + 0.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * What a crash hit: the squares of the crystal's front that had wall in front of them, burning red on it. A crystal still turning
 * has no front to show.
 */
function drawClip(ctx: CanvasRenderingContext2D, v: TightFitView, wall: TightFitWall, way: number, alpha: number): void {
  if (alpha <= 0) return;
  const front = tfOutline(wall.cubes, way);
  const side = CUBE * 10;
  const mine = holeSize(front);
  const its = holeSize(wall.hole);
  const cy = v.y + DROP;
  ctx.save();
  ctx.beginPath();
  ctx.rect(v.x - 230, cy - 330, 460, 470);
  for (const loop of tightFitHoleLoops(wall.hole)) {
    loop.forEach(([x, y], i) => (i ? ctx.lineTo(v.x + (x - its.w / 2) * side, cy + (y - its.h / 2) * side) : ctx.moveTo(v.x + (x - its.w / 2) * side, cy + (y - its.h / 2) * side)));
    ctx.closePath();
  }
  ctx.clip("evenodd");
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (const { x, y } of tfHoleSquares(front)) ctx.rect(v.x + (x - mine.w / 2) * side + 1, cy + (y - mine.h / 2) * side + 1, side - 2, side - 2);
  ctx.fillStyle = "rgba(255,52,48,0.82)";
  ctx.fill();
  ctx.strokeStyle = "#ffe0d6";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

/** The walls in a row, up to the last one met, passed with no turn wasted. */
function neatRun(s: TightFitState): number {
  let n = 0;
  while (n < s.done.length && tfNeat(s.walls, s.done, s.done.length - 1 - n)) n++;
  return n;
}

function drawNext(ctx: CanvasRenderingContext2D, v: TightFitView, hole: number, alpha: number, late: number): void {
  if (alpha <= 0) return;
  const { w, h } = holeSize(hole);
  // As big as the room over the wall allows: this hole is half the puzzle.
  const high = Math.max(82, Math.min(112, v.y - v.top - 46));
  const cell = (high - 31) / 3.3;
  const wide = cell * 3 + 34;
  ctx.save();
  // It leaves for its place in the wall as the first one arrives.
  ctx.translate(v.x, v.top + 36 + high / 2 + 14 * late);
  ctx.globalAlpha = alpha * (1 - late);
  softGlow(ctx, 0, 0, high, HOLE, 0.35);
  ctx.beginPath();
  ctx.roundRect(-wide / 2, -high / 2, wide, high, 12);
  ctx.fillStyle = "rgba(2,20,18,0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(226,192,122,0.85)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = `800 13px ${HUD_PILL_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD;
  ctx.fillText("Then", 0, -high / 2 + 13);
  ctx.translate((-w * cell) / 2, (-h * cell) / 2 + 9);
  ctx.beginPath();
  for (const { x, y } of tfHoleSquares(hole)) ctx.rect(x * cell, y * cell, cell, cell);
  ctx.fillStyle = "#eafff8";
  ctx.fill();
  ctx.strokeStyle = "rgba(2,40,36,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** The cave carried on past the play area (the arena scene; display only, painted once a size). */
export function tightFitScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, level: TightFitLevel): void {
  const top = view.boxTop ?? view.top;
  const bottom = Math.max(TF_H, view.bottom);
  const v: TightFitView = { ...tightFitView(TF_W, (view.boxBottom ?? view.bottom) - top || TF_H), left: view.left, right: view.right, top: view.top, bottom };
  paintCave(ctx, { ...v, y: top + 235 + (Math.min(1000, (view.boxBottom ?? view.bottom) - top) - 792) * 0.72 }, level);
  darkFoot(ctx, view.left, view.right, bottom, 40, SHADOW);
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
    sinkFoot(ctx, v.left, v.right, v.bottom, 54, SHADOW);
    drawTop(ctx, s, v);
    if (!opts.still) dimForBox(ctx, v, end.s, TIGHT_FIT_FINISH_MS[end.outcome], SHADOW);
    ctx.restore();
    return;
  }
  const wall = s.walls[s.i]!;
  const total = tfArrive(s.level, wall, s.rev) * TF_PACE;
  const deep = deepOf(s.level, wall, s.rev);
  const met = s.pause > 0 ? s.done.at(-1)! : null;
  // Rev 2 takes what the wall waited for the last turn off the pause.
  const whole = (met?.ok ? TF_PASS_PAUSE : TF_CRASH_PAUSE) - (met?.waited ?? 0);
  // The blow holds the picture still for a moment, then lets it go: longer for a crash, so what hit the wall can be seen.
  const stop = opts.still ? 0 : met?.ok ? 3 : 9;
  const since = met ? whole - s.pause : 0;
  const long = whole - stop;
  const past = Math.max(0, since - stop);
  const near = 1 - s.z / total;
  const age = (total - s.z) / TF_PACE;
  const run = runTo(s, s.i) + near * deep + (met ? PASS_RUN * (met.ok ? past / long : easeStep(past, 0, long)) : 0);
  const rgb = LIGHT[s.level];
  // A pair's crystal goes on through both walls as it stands.
  const on = wall.pair === 2;
  const stays = wall.pair === 1 && (met?.ok ?? false);
  if (met && !opts.still) {
    const k = met.ok ? Math.max(0, 1 - since / 9) * 3 : Math.max(0, 1 - since / 22) * 9;
    ctx.translate((scatter(since, 1) - 0.5) * 2 * k, (scatter(since, 2) - 0.5) * 2 * k);
  }
  drawCave(ctx, v, s.level);
  // The wall slows into view, keeps an even pace, and once met rushes by.
  const wz = met ? -past * (met.ok ? 2.3 : 0) : deep * (s.z / total);
  const gone = met ? (met.ok ? 1 - easeStep(past, 7, 5) : 1 - easeStep(past, 26, 14)) : on ? 1 : clamp01(age / 4); // quickly: a half-clear dark wall greyed the cave's bright mouth
  drawArches(ctx, v, run, rgb, 200, stays ? deepOf(s.level, s.walls[s.i + 1]!, s.rev) : wz);
  if (stays) {
    // The second wall is there already, behind the first.
    const next = s.walls[s.i + 1]!;
    const far = deepOf(s.level, next, s.rev);
    drawWall(ctx, v, next, { z: far, alpha: easeStep(past, 0, 10), rgb, hot: "#ffffff", hotRgb: HOLE });
    drawArches(ctx, v, run, rgb, far, wz);
  }
  const look: WallLook = { z: wz, alpha: gone, rgb, hot: "#ffffff", hotRgb: HOLE };
  if (met && !met.ok) Object.assign(look, { hot: "#ffd0c4", hotRgb: "255,74,58", fill: "120,30,26" });
  if (met?.ok) look.open = true;
  if (!met) drawWall(ctx, v, wall, look);
  drawArches(ctx, v, run, rgb, wz, -100);
  if (!opts.still && !arcadeReducedEffects()) drawStreaks(ctx, v, run, s.charge ? 1 : 0.45);
  const cy = v.y + DROP;
  const turning = s.turned && s.tick - s.turned.tick < TF_TURN_TICKS && !opts.still ? s.turned : null;
  const lean = met ? 0 : LEAN * (1 - easeStep(near, 0.78, 0.2)) * (on && !opts.still ? easeStep(age, 0, 14) : 1);
  const base = { x: v.x, y: cy, vx: v.x, vy: v.y, side: CUBE * 10 };
  const cubes = tfCubes(wall.cubes, s.way);
  const crystal = () => {
    const how: CrystalLook = {
      ...base,
      lean,
      // The turn has been made in the sim: what is left of it is drawn back.
      ...(turning ? { turn: { k: turning.k, left: 1 - easeStep(s.tick - turning.tick, 0, TF_TURN_TICKS) } } : {}),
      grow: stays ? 1 : met ? (met.ok ? 1 - 0.75 * easeStep(past, 10, 10) : 1) : opts.still || on ? 1 : 0.35 + 0.65 * easeStep(age, 0, 12),
      split: met && !met.ok ? easeStep(past, 0, 30) : 0,
      alpha: stays ? 1 : met ? (met.ok ? 1 - easeStep(past, 12, 8) : 1 - easeStep(past, 28, 16)) : opts.still || on ? 1 : easeStep(age, 0, 8),
    };
    // It rights itself as it comes on and as the wall nears.
    const moves = how.turn || how.split || how.grow !== 1 || how.alpha !== 1 || (lean !== 0 && (near > 0.78 || (on && age < 14)));
    (moves ? drawCrystal : drawStillCrystal)(ctx, cubes, how);
  };
  if (met && !met.ok) {
    drawWall(ctx, v, wall, look);
    crystal();
    if (!met.mid) drawClip(ctx, v, wall, met.way, gone * (0.72 + 0.28 * Math.cos(since * 0.7)));
    if (since < 5 && !opts.still) {
      ctx.fillStyle = `rgba(255,96,72,${0.34 * (1 - since / 5)})`;
      ctx.fillRect(v.left - 12, v.top - 12, v.right - v.left + 24, v.bottom - v.top + 24);
    }
    const k = 1 - easeStep(past, 0, 30);
    softGlow(ctx, v.x, cy, 190, "255,240,192", since < stop ? 0.16 : 0.5 * k);
    throwSparks(ctx, v.x, cy, { n: 44, r: 230, t: clamp01(past / 34), seed: s.i, colours: ["#fff0c8", "#ffc35a", "#ff8a4a"], width: 2.2, fall: 40 });
    litRing(ctx, v.x, cy, 40 + 130 * easeStep(past, 0, 26), "255,138,90", since < stop ? 0 : k);
    shout(ctx, met.mid ? "Still turning" : "Crash", v.x, cy - 205, RED, since / 60, whole / 60);
  } else {
    crystal();
    if (!met) drawHoleOver(ctx, v, wall.hole, wz, 0.9 * gone);
    if (met) {
      drawWall(ctx, v, wall, look);
      const k = 1 - past / long;
      const row = neatRun(s);
      const neat = row > 0;
      // Glass on stone: the whole edge of the hole flares as the crystal fills it, and sparks come off every corner.
      const flare = 1 - easeStep(since, 0, 6);
      if (flare > 0) {
        const { w, h } = holeSize(wall.hole);
        const on = (x: number, y: number): [number, number] => [v.x + (x - w / 2) * CUBE * 10, cy + (y - h / 2) * CUBE * 10];
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (const loop of tightFitHoleLoops(wall.hole)) {
          loop.forEach(([x, y], i) => (i ? ctx.lineTo(...on(x, y)) : ctx.moveTo(...on(x, y))));
          ctx.closePath();
        }
        for (const [wide, a] of [[14, 0.14], [7, 0.3], [3.4, 0.95]] as const) {
          ctx.strokeStyle = `rgba(${neat ? "255,226,150" : "214,255,242"},${a * flare})`;
          ctx.lineWidth = wide;
          ctx.stroke();
        }
        ctx.restore();
      }
      if (!opts.still)
        for (const loop of tightFitHoleLoops(wall.hole))
          loop.forEach(([x, y], i) => {
            const { w, h } = holeSize(wall.hole);
            throwSparks(ctx, v.x + (x - w / 2) * CUBE * 10, cy + (y - h / 2) * CUBE * 10, { n: neat ? 9 : 5, r: neat ? 110 : 80, t: clamp01((since + 1) / 21), seed: s.i * 13 + i, colours: neat ? ["#fff6d8", "#ffd98a", "#ffc23a"] : ["#ffffff", "#c9fff0", "#7dffe0"], width: 2.4, fall: 26 });
          });
      softGlow(ctx, v.x, cy, 170, neat ? "255,196,90" : HOLE, 0.3 * k);
      litRing(ctx, v.x, cy, 70 + 130 * easeStep(past, 0, long), neat ? "255,206,122" : HOLE, 0.8 * k);
      if (met.waited) shout(ctx, "Just in time", v.x, cy - 190, neat ? GOLD_BRIGHT : MINT, since / 60, whole / 60);
      else if (neat) shout(ctx, row > 1 ? `Perfect ×${row}` : "Perfect", v.x, cy - 190, GOLD_BRIGHT, since / 60, whole / 60);
    }
  }
  if (s.charge && !met) softGlow(ctx, v.x, cy + 60, 180, rgb, 0.4);
  if (wall.pair === 1) drawNext(ctx, v, s.walls[s.i + 1]!.hole, opts.still ? 1 : easeStep(age, 4, 10), met?.ok ? easeStep(past, 4, 12) : 0);
  sinkFoot(ctx, v.left, v.right, v.bottom, 54, SHADOW);
  drawTop(ctx, s, v);
  ctx.restore();
}

const lastWall = (s: TightFitState): { wall: TightFitWall; way: number } => {
  const n = Math.max(0, s.done.length - 1);
  return { wall: s.walls[n] ?? s.walls[0]!, way: s.done[n]?.way ?? 0 };
};

function drawLoss(ctx: CanvasRenderingContext2D, s: TightFitState, v: TightFitView, e: number): void {
  drawCave(ctx, v, "loss");
  const { wall, way } = lastWall(s);
  const cy = v.y + DROP;
  const z = 5 + 5.5 * easeStep(e, 0, 0.8);
  const at = runTo(s, s.done.length);
  drawArches(ctx, v, at, LIGHT.loss, 200, z);
  drawWall(ctx, v, wall, { z, alpha: 1, rgb: LIGHT.loss, hot: "#ffffff", hotRgb: "255,74,58" });
  drawArches(ctx, v, at, LIGHT.loss, z, -100);
  const blow = easeStep(e, 0, 0.9);
  drawCrystal(ctx, tfCubes(wall.cubes, way), { x: v.x, y: cy, vx: v.x, vy: v.y, side: CUBE * 10, lean: 0.1, split: 0.35 + 0.65 * blow + 0.06 * Math.min(3, e), spin: 0.2 * blow });
  softGlow(ctx, v.x, cy, 190, "255,122,58", 0.55);
  softGlow(ctx, v.x, cy, 130, "255,240,192", 0.35 + 0.6 * (1 - easeStep(e, 0, 0.7)));
  litRing(ctx, v.x, cy - 12, 60 + 90 * easeStep(e, 0, 0.6), "255,138,90", 0.8);
  // The sparks slow and hang, so the settled picture keeps them.
  throwSparks(ctx, v.x, cy - 12, { n: 90, r: 270, t: 0.62 * easeStep(e, 0, 1.6), seed: 7, colours: ["#fff0c8", "#ffd27a", "#ff9a5a"], width: 2 });
}

function drawWin(ctx: CanvasRenderingContext2D, s: TightFitState, v: TightFitView, e: number): void {
  deviceLayer(ctx, `tightfit:win:${sheetsReady(["tightfit/sky-win", "tightfit/arch-1"])}`, (c) => {
    // Out of the cave: a turquoise morning over still water, seen through the last arch.
    const wide = v.right - v.left;
    const high = v.bottom - v.top;
    c.fillStyle = "#0f8f8a";
    c.fillRect(v.left, v.top, wide, high);
    const sky = gameSheet("tightfit/sky-win");
    if (sky) {
      const k = Math.max(wide / sky.naturalWidth, high / sky.naturalHeight);
      c.drawImage(sky, v.x - (sky.naturalWidth * k) / 2, v.top, sky.naturalWidth * k, sky.naturalHeight * k);
    }
    const sea = v.top + high * 0.74;
    const water = c.createLinearGradient(0, sea, 0, v.bottom);
    water.addColorStop(0, "#bff8e6");
    water.addColorStop(0.12, "#35c9b4");
    water.addColorStop(1, "#053c3c");
    c.fillStyle = water;
    c.fillRect(v.left, sea, wide, v.bottom - sea);
    softGlow(c, v.x, sea, 190, LIGHT.win, 0.8);
    for (let i = 0; i < 34; i++) {
      const u = (i + 1) / 35;
      const half = (6 + 60 * u) * (0.4 + scatter(i, 5));
      c.fillStyle = `rgba(255,240,196,${0.5 * (1 - u * 0.7)})`;
      c.fillRect(v.x - half + (scatter(i, 6) - 0.5) * 50 * u, sea + u * u * (v.bottom - sea), half * 2, 1 + 1.6 * u);
    }
    const arch = gameSheet("tightfit/arch-1");
    if (arch) {
      // The arch just clears the screen's sides.
      const k = Math.max((wide / 470) * 0.98, high / 800);
      c.drawImage(arch, v.x - 320 * k, v.bottom + 34 * k - 840 * k, 640 * k, 840 * k);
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
  throwSparks(ctx, v.x, y, { n: 80, r: 330, t: 0.6 * easeStep(e, 0.15, 1.9), seed: 21, colours: ["#ffffff", "#ffe8b0", "#bff8e6"], width: 1.9 });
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
