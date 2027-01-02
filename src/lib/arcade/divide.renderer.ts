/**
 * The Divide's art (divideRev 1; docs/arcade-standard/divide.md), built to Joe's signed round-4 mockup (gallery #752,
 * docs/mockups/new-games-dec-2026/games/divide.md, signed 19 Dec 2026). Display only: drawn from the state alone (the
 * pulses, plasma and lightning from the tick and a hash, never Math.random), so a still or a replay draws the same frame.
 * Never imported by the sim or the server replay.
 *
 * The 2D renderer (the fallback for the 3D view, src/lib/three/games/divide3d.ts, and what stills and checks draw). It
 * draws at the canvas's own size (renderAtCanvasSize): the 20 × 34 cells fill the field inside a thin gold frame, so a
 * cell is a little taller or wider than square depending on the phone (the sim's grid never changes). divideRev 2's
 * canvas is its field exactly, so its cells are square: 20 × 34 open cells inside the thin gold rail that is your starting
 * land. The rail is the only edge (no frame), and the HUD's pills sit on the field's top corners.
 *
 * The bounds rule: a cell is drawn on exactly its rectangle (divideCellRect; the glass tile inset by its 1 px seam, the
 * gold slab on the cell), the trail runs through the cells' centres the sim measures from, and a plasma spark's hot core
 * ends at its collision radius (DIVIDE_SPARK_R, scaled); glows are light outside them.
 *
 * The look (round 4): open ground is bevelled smoked-glass tiles over a dark substrate with faint blue ghost circuitry,
 * lit from the top left with a diagonal window sheen; your land is a raised slab of brushed gold with the cell lines
 * etched in, proud circuit traces and live pulses running along them, a contact shadow on the glass and a lip lit on the
 * light's side. Light falls on the glass round your spark (gold), the plasma sparks (orange), the wire (cyan) and a cut
 * (red). The claim front is the hero: from the closing cell a blazing wavefront (amber bloom, white core, lightning riding
 * on it, forked bolts reaching back) crosses the new land; the gold floods in molten behind it cell by cell, the cells
 * just ahead pre-charge cyan, and a fainter ring runs on across the whole field. The HUD rides the top border (level,
 * land / target, beacons and lives), the chain meter top right. The finishes play in the world: on a win every open bevel
 * catches gold; on a loss the board browns out red; then the card, while the stage holds the submit (divideEndHoldMs).
 */
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { divide2HoldMs, divide2Scene, drawDivide2 } from "./divide2.renderer";
import { isDivide3 } from "./divide3";
import { divide3HoldMs, drawDivide3 } from "./divide3.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import {
  divideCellX, divideCellY, divideCentre, divideClaim, divideGameFor, divideGridAt, divideHazardAt, divideHazardLive, divideIsBorder, divideLine, dividePct, divideScore, divideTargetCells, divideWon,
  DIVIDE_BEACONS, DIVIDE_BORDER, DIVIDE_BOUNCE, DIVIDE_CELL, DIVIDE_CHAIN_WINDOW, DIVIDE_COLS, DIVIDE_CU, DIVIDE_DEEP, DIVIDE_GRID, DIVIDE_GRID_V2, DIVIDE_H, DIVIDE_LIVES, DIVIDE_REV, DIVIDE_REV_DEEP,
  DIVIDE_PATROL, DIVIDE_ROWS, DIVIDE_SPARK_R, DIVIDE_W, type DivideGrid, type DivideHazard, type DivideState,
} from "./divide";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const DIVIDE_WORLD_W = DIVIDE_W;
export const DIVIDE_WORLD_H = DIVIDE_H;
/** The canvas a stamp's board is drawn on, world px (divideRev 2's is the field itself, rail to rail). */
export function divideWorldAt(rev: number): { w: number; h: number } {
  return rev < DIVIDE_REV_DEEP ? { w: DIVIDE_WORLD_W, h: DIVIDE_WORLD_H } : { w: DIVIDE_GRID_V2.w, h: DIVIDE_GRID_V2.h };
}
export const DIVIDE_BG = "#06080F";

const OR = "#FF6A2B";
const CY = "#22E4FF";
const GOLD = "#E2C07A";
const GOLD2 = "#F6E2AB";
const PALE = "#FFF6D8";
const INK = "#EEF2FF";
const INK_2 = "#B5C6DD";
const RED = "#FF5A6E";
const RED_PALE = "#FF8A96";
const WARN = "#FFB98A";
const CY_PALE = "#9FF3FF";
const NAVY = "#06080F";
const FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TAU = Math.PI * 2;

/** The claim front's sweep, ticks (1.9 s, the round-4 clip). */
export const DIVIDE_SWEEP_TICKS = 114;
/** The finishes: the world's moment, then the card, then a beat to read it (the stage holds the submit that long). */
export const DIVIDE_WIN_CARD_MS = 1500;
export const DIVIDE_LOSS_CARD_MS = 1200;
const CARD_READ_MS = 1500;
export const DIVIDE_WIN_HOLD_MS = DIVIDE_WIN_CARD_MS + CARD_READ_MS;
export const DIVIDE_LOSS_HOLD_MS = DIVIDE_LOSS_CARD_MS + CARD_READ_MS;

export function divideEndHoldMs(s: DivideState): number {
  if (isDivide3(s)) return divide3HoldMs(s);
  if (s.rev >= DIVIDE_REV_DEEP) return divide2HoldMs(s);
  if (!s.ended) return 0;
  return divideWon(s) ? DIVIDE_WIN_HOLD_MS : DIVIDE_LOSS_HOLD_MS;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const clamp01 = (v: number) => clamp(v, 0, 1);
const ease = (v: number) => {
  const k = clamp01(v);
  return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
};

/** A stable pseudo-random number in [0, 1) from two integers (display only). */
function hash(a: number, b: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x165667b1, 0x85ebca6b);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

/* ================================ Layout ================================ */

/** Where the board sits on a canvas of this size (CSS px): the frame, then the stamp's cells filling the field. */
export interface DivideLayout {
  w: number;
  h: number;
  /** The frame's thickness (none on divideRev 2). */
  f: number;
  /** The field's top left corner. */
  x0: number;
  y0: number;
  /** A cell. */
  cw: number;
  ch: number;
  g: DivideGrid;
  /** The 20 × 34 square tiles' top left corner (inside the rail on divideRev 2). */
  tx: number;
  ty: number;
  /** The band the HUD's pills sit in, from the field's top (divideRev 2: the rail and the first open row), and where the
   * words under them may start. */
  hudH: number;
  top: number;
  /** The cached plates' key for this layout. */
  key: string;
}

export function divideLayout(size: CanvasSize, rev: number = DIVIDE_REV): DivideLayout {
  const g = divideGridAt(rev);
  const thin = rev >= DIVIDE_REV_DEEP;
  const f = thin ? 0 : Math.max(5, Math.round(Math.min(size.width / DIVIDE_COLS, size.height / DIVIDE_ROWS) * 0.42));
  const x0 = f;
  const y0 = f;
  // The field is this many cells across and down (the rail a part of one).
  const cw = (size.width - 2 * f) / (g.w / DIVIDE_CELL);
  const ch = (size.height - 2 * f) / (g.h / DIVIDE_CELL);
  const rail = g.edge / DIVIDE_CELL;
  return {
    w: size.width, h: size.height, f, x0, y0, cw, ch, g,
    tx: thin ? x0 + rail * cw : x0,
    ty: thin ? y0 + rail * ch : y0,
    hudH: thin ? (rail + 1) * ch : ch * 2,
    top: thin ? y0 + (rail + 1) * ch : y0 + ch * g.border,
    key: `${thin ? "v2:" : ""}${size.width}x${size.height}`,
  };
}

/** Where lattice column `c` / row `r` starts on the canvas. */
const colX = (L: DivideLayout, c: number) => L.x0 + (divideLine(L.g, c, L.g.cols) / DIVIDE_CELL) * L.cw;
const rowY = (L: DivideLayout, r: number) => L.y0 + (divideLine(L.g, r, L.g.rows) / DIVIDE_CELL) * L.ch;
/** How many cells wide columns `a` up to `b` are (the rail's are a part of one). */
const spanCells = (g: DivideGrid, a: number, b: number) => (divideLine(g, b, g.cols) - divideLine(g, a, g.cols)) / DIVIDE_CELL;
/** The middle of a box of cells (inclusive). */
const boxX = (L: DivideLayout, b: { c0: number; c1: number }) => (colX(L, b.c0) + colX(L, b.c1 + 1)) / 2;
const boxY = (L: DivideLayout, b: { r0: number; r1: number }) => (rowY(L, b.r0) + rowY(L, b.r1 + 1)) / 2;

/** A cell's rectangle on the canvas (the collision cell; the bounds rule). */
export function divideCellRect(L: DivideLayout, cell: number): { x: number; y: number; w: number; h: number } {
  const c = cell % L.g.cols;
  const r = Math.floor(cell / L.g.cols);
  const x = colX(L, c);
  const y = rowY(L, r);
  const { cols, rows, edge } = L.g;
  return { x, y, w: c && c < cols - 1 ? L.cw : (edge / DIVIDE_CELL) * L.cw, h: r && r < rows - 1 ? L.ch : (edge / DIVIDE_CELL) * L.ch };
}

/** A sim position (1/256 world px) on the canvas. */
export function divideToScreen(L: DivideLayout, x: number, y: number): [number, number] {
  return [L.x0 + (x / DIVIDE_CU) * L.cw, L.y0 + (y / DIVIDE_CU) * L.ch];
}
/** A mark's place (whole world px) on the canvas. */
const markAt = (L: DivideLayout, m: { x: number; y: number }): [number, number] => [L.x0 + (m.x / DIVIDE_CELL) * L.cw, L.y0 + (m.y / DIVIDE_CELL) * L.ch];

const cellCx = (L: DivideLayout, cell: number) => L.x0 + (divideCellX(L.g, cell) / DIVIDE_CU) * L.cw;
const cellCy = (L: DivideLayout, cell: number) => L.y0 + (divideCellY(L.g, cell) / DIVIDE_CU) * L.ch;
/** A percentage of the stamp's open field, at least 1. */
const share = (n: number, field: number) => Math.max(1, Math.round((n * 100) / field));

/* ================================ Cached plates ================================ */

const PLATE_RATIO = 2;
const plates = new Map<string, ArtCanvas | null>();
function plate(key: string, w: number, h: number, paint: (c: Ctx) => void): ArtCanvas | null {
  let p = plates.get(key);
  if (p !== undefined) return p;
  const canvas = artCanvas(Math.max(1, Math.ceil(w * PLATE_RATIO)), Math.max(1, Math.ceil(h * PLATE_RATIO)));
  const c = canvas && (artContext(canvas) as Ctx | null);
  if (canvas && c) {
    c.scale(PLATE_RATIO, PLATE_RATIO);
    paint(c);
  }
  p = canvas && c ? canvas : null;
  if (plates.size > 24) plates.clear();
  plates.set(key, p);
  return p;
}
function blit(c: Ctx, key: string, L: DivideLayout, paint: (c: Ctx) => void): void {
  const p = plate(key, L.w, L.h, paint);
  if (p && typeof (c as CanvasRenderingContext2D).drawImage === "function") (c as CanvasRenderingContext2D).drawImage(p as CanvasImageSource, 0, 0, L.w, L.h);
  else paint(c);
}

/** The circuit traces, over the whole field in cells (seeded, the same in every picture): runs along cell centres with a
 * pad at the start and a via at the end (the mockup's pcb()). */
interface Trace {
  pts: [number, number][];
  len: number;
}
const TRACES: Trace[] = (() => {
  let a = 5151 + DIVIDE_ROWS;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const out: Trace[] = [];
  const n = Math.round((DIVIDE_COLS * DIVIDE_ROWS) / 6.5);
  for (let i = 0; i < n; i++) {
    let c = Math.floor(rnd() * DIVIDE_COLS);
    let r = Math.floor(rnd() * DIVIDE_ROWS);
    let dir = Math.floor(rnd() * 4);
    const pts: [number, number][] = [[c, r]];
    const steps = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < steps; k++) {
      const len = 1 + Math.floor(rnd() * 3);
      c = clamp(c + [len, 0, -len, 0][dir]!, 0, DIVIDE_COLS - 1);
      r = clamp(r + [0, len, 0, -len][dir]!, 0, DIVIDE_ROWS - 1);
      pts.push([c, r]);
      dir = (dir + (rnd() < 0.5 ? 1 : 3)) % 4;
    }
    let len = 0;
    for (let k = 1; k < pts.length; k++) len += Math.abs(pts[k]![0] - pts[k - 1]![0]) + Math.abs(pts[k]![1] - pts[k - 1]![1]);
    out.push({ pts, len });
  }
  return out;
})();

function tracePath(c: Ctx, L: DivideLayout, t: Trace): void {
  c.beginPath();
  t.pts.forEach(([cc, rr], i) => {
    const x = L.tx + (cc + 0.5) * L.cw;
    const y = L.ty + (rr + 0.5) * L.ch;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
}

/** The substrate under the glass: dark, with faint blue ghost circuitry (the 3D view lays it under its tiles). */
export function paintDivideSubstrate(c: Ctx, L: DivideLayout): void {
  c.fillStyle = "#04060B";
  c.fillRect(0, 0, L.w, L.h);
  // Faint blue ghost circuitry in the substrate, on the seams (offset half a cell from the gold traces).
  c.lineWidth = 1;
  c.strokeStyle = "rgba(70,120,210,0.30)";
  for (let i = 0; i < TRACES.length; i += 1) {
    const t = TRACES[(i * 7) % TRACES.length]!;
    c.save();
    c.translate(L.cw * 0.5 * (i % 2 ? 1 : -1), L.ch * 0.5);
    tracePath(c, L, t);
    c.stroke();
    c.restore();
  }
  c.fillStyle = "rgba(90,150,230,0.35)";
  for (let i = 0; i < 90; i++) {
    const x = L.tx + hash(i, 1) * L.cw * DIVIDE_COLS;
    const y = L.ty + hash(i, 2) * L.ch * DIVIDE_ROWS;
    c.fillRect(x - 1, y - 1, 2, 2);
  }
}

/** The open ground: substrate, ghost circuitry, then every cell a bevelled smoked-glass tile with a 2 px seam. */
function paintGlass(c: Ctx, L: DivideLayout): void {
  paintDivideSubstrate(c, L);
  const seam = 1;
  const bev = Math.max(1.4, Math.min(L.cw, L.ch) * 0.13);
  for (let r = 0; r < DIVIDE_ROWS; r++) {
    for (let col = 0; col < DIVIDE_COLS; col++) {
      const x = L.tx + col * L.cw + seam;
      const y = L.ty + r * L.ch + seam;
      const w = L.cw - 2 * seam;
      const h = L.ch - 2 * seam;
      // The key light from the top left falls off towards the bottom right.
      const light = 1 - 0.75 * ((col / DIVIDE_COLS + r / DIVIDE_ROWS) / 2);
      c.fillStyle = `rgba(16,22,36,${(0.74 - 0.08 * light).toFixed(3)})`;
      c.fillRect(x, y, w, h);
      // The top's soft gradient (smoked glass).
      c.fillStyle = `rgba(120,150,200,${(0.05 + 0.05 * light).toFixed(3)})`;
      c.fillRect(x + bev, y + bev, w - 2 * bev, (h - 2 * bev) * 0.45);
      // Bevels: lit on the top and left, in shadow on the bottom and right.
      c.fillStyle = `rgba(190,215,255,${(0.10 + 0.22 * light).toFixed(3)})`;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w, y);
      c.lineTo(x + w - bev, y + bev);
      c.lineTo(x + bev, y + bev);
      c.lineTo(x + bev, y + h - bev);
      c.lineTo(x, y + h);
      c.closePath();
      c.fill();
      c.fillStyle = "rgba(0,0,0,0.55)";
      c.beginPath();
      c.moveTo(x + w, y);
      c.lineTo(x + w, y + h);
      c.lineTo(x, y + h);
      c.lineTo(x + bev, y + h - bev);
      c.lineTo(x + w - bev, y + h - bev);
      c.lineTo(x + w - bev, y + bev);
      c.closePath();
      c.fill();
      c.fillStyle = `rgba(255,255,255,${(0.05 + 0.14 * light).toFixed(3)})`;
      c.fillRect(x + 0.5, y + 0.5, w - 1, 0.8);
    }
  }
  // A long diagonal window reflecting as a sheen across the tops.
  const g = c.createLinearGradient(0, 0, L.w, L.h);
  g.addColorStop(0.18, "rgba(200,225,255,0)");
  g.addColorStop(0.3, "rgba(200,225,255,0.07)");
  g.addColorStop(0.36, "rgba(200,225,255,0)");
  g.addColorStop(0.52, "rgba(200,225,255,0.04)");
  g.addColorStop(0.58, "rgba(200,225,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, L.w, L.h);
  // Vignette.
  const v = c.createRadialGradient(L.w * 0.4, L.h * 0.38, Math.min(L.w, L.h) * 0.2, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.45)");
  c.fillStyle = v;
  c.fillRect(0, 0, L.w, L.h);
}

/** The glass's bevels alone (lit from the horizon), tinted: what the sparks', wire's and front's light falls on. */
function paintBevels(c: Ctx, L: DivideLayout, rgb: string): void {
  const bev = Math.max(1.4, Math.min(L.cw, L.ch) * 0.13);
  c.fillStyle = `rgb(${rgb})`;
  for (let r = 0; r < DIVIDE_ROWS; r++) {
    for (let col = 0; col < DIVIDE_COLS; col++) {
      const x = L.tx + col * L.cw + 1;
      const y = L.ty + r * L.ch + 1;
      const w = L.cw - 2;
      const h = L.ch - 2;
      c.fillRect(x, y, w, bev);
      c.fillRect(x, y, bev, h);
      c.globalAlpha = 0.55;
      c.fillRect(x, y + h - bev, w, bev);
      c.fillRect(x + w - bev, y, bev, h);
      c.globalAlpha = 1;
    }
  }
}

/** Your land's material: brushed gold, the cell lines etched in, the traces standing proud. */
function paintGold(c: Ctx, L: DivideLayout, hot: boolean): void {
  const g = c.createLinearGradient(0, 0, L.w, L.h);
  g.addColorStop(0, hot ? "#F7D27A" : "#D9B467");
  g.addColorStop(0.45, hot ? "#EBB54E" : "#C79A48");
  g.addColorStop(1, hot ? "#C98E30" : "#A57A33");
  c.fillStyle = g;
  c.fillRect(0, 0, L.w, L.h);
  // Brushing: fine horizontal streaks.
  for (let y = 0; y < L.h; y += 1.5) {
    const k = hash(Math.floor(y * 2), 7);
    c.fillStyle = k > 0.5 ? `rgba(255,244,210,${(0.05 * (k - 0.5)).toFixed(3)})` : `rgba(80,52,12,${(0.08 * (0.5 - k)).toFixed(3)})`;
    c.fillRect(0, y, L.w, 1);
  }
  // A broad light from the top left.
  const s = c.createRadialGradient(L.w * 0.15, L.h * 0.1, 0, L.w * 0.15, L.h * 0.1, Math.max(L.w, L.h) * 0.9);
  s.addColorStop(0, "rgba(255,246,214,0.28)");
  s.addColorStop(1, "rgba(60,36,6,0.18)");
  c.fillStyle = s;
  c.fillRect(0, 0, L.w, L.h);
  // The etched cell lines: a dark groove and its lit lower lip.
  c.lineWidth = 1;
  c.strokeStyle = "rgba(70,44,8,0.45)";
  c.beginPath();
  for (let col = 0; col <= DIVIDE_COLS; col++) {
    const x = Math.round(L.tx + col * L.cw) + 0.5;
    c.moveTo(x, L.ty);
    c.lineTo(x, L.ty + L.ch * DIVIDE_ROWS);
  }
  for (let r = 0; r <= DIVIDE_ROWS; r++) {
    const y = Math.round(L.ty + r * L.ch) + 0.5;
    c.moveTo(L.tx, y);
    c.lineTo(L.tx + L.cw * DIVIDE_COLS, y);
  }
  c.stroke();
  c.strokeStyle = "rgba(255,240,196,0.25)";
  c.beginPath();
  for (let col = 0; col <= DIVIDE_COLS; col++) {
    const x = Math.round(L.tx + col * L.cw) + 1.5;
    c.moveTo(x, L.ty);
    c.lineTo(x, L.ty + L.ch * DIVIDE_ROWS);
  }
  for (let r = 0; r <= DIVIDE_ROWS; r++) {
    const y = Math.round(L.ty + r * L.ch) + 1.5;
    c.moveTo(L.tx, y);
    c.lineTo(L.tx + L.cw * DIVIDE_COLS, y);
  }
  c.stroke();
  // The traces standing proud: a shadow, the raised run, its glow; pads and vias.
  c.lineJoin = "round";
  c.lineCap = "round";
  for (const t of TRACES) {
    c.save();
    c.translate(1, 1.4);
    tracePath(c, L, t);
    c.strokeStyle = "rgba(60,36,6,0.55)";
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();
    tracePath(c, L, t);
    c.strokeStyle = "rgba(255,243,200,0.45)";
    c.lineWidth = 4;
    c.stroke();
    tracePath(c, L, t);
    c.strokeStyle = hot ? "#FFFBE8" : "#FFF0C0";
    c.lineWidth = 1.7;
    c.stroke();
    const [pc, pr] = t.pts[0]!;
    const [vc, vr] = t.pts[t.pts.length - 1]!;
    c.fillStyle = "#FFF3CC";
    c.beginPath();
    c.arc(L.tx + (pc + 0.5) * L.cw, L.ty + (pr + 0.5) * L.ch, 2.6, 0, TAU);
    c.fill();
    c.fillStyle = "#7A5A22";
    c.beginPath();
    c.arc(L.tx + (vc + 0.5) * L.cw, L.ty + (vr + 0.5) * L.ch, 2.4, 0, TAU);
    c.fill();
    c.fillStyle = "#FFFBE8";
    c.beginPath();
    c.arc(L.tx + (vc + 0.5) * L.cw, L.ty + (vr + 0.5) * L.ch, 1.2, 0, TAU);
    c.fill();
  }
}

/** The gold slab's material at a layout (the 3D view's slab texture). */
export function paintDivideGold(c: Ctx, L: DivideLayout): void {
  paintGold(c, L, false);
}

/** The gold frame: a bevelled moulding lit from the top left, an engraved line, an inner lip and a screw in each corner. */
function drawFrame(c: Ctx, L: DivideLayout, tone: 0 | 1 | 2): void {
  const { w: W, h: H, f } = L;
  const side = (x0: number, y0: number, x1: number, y1: number, a: string, b: string) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, a);
    g.addColorStop(0.55, b);
    g.addColorStop(1, a);
    return g;
  };
  const hot = tone === 1;
  const quad = (pts: number[], fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(pts[0]!, pts[1]!);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
    c.closePath();
    c.fill();
  };
  quad([0, 0, W, 0, W - f, f, f, f], side(0, 0, 0, f, hot ? "#FFF8DC" : "#FFF1C4", hot ? "#F1D38C" : "#CAA65C"));
  quad([0, 0, f, f, f, H - f, 0, H], side(0, 0, f, 0, hot ? "#FFEEB8" : "#E9CF8A", hot ? "#D6B36A" : "#9C7A38"));
  quad([W, 0, W, H, W - f, H - f, W - f, f], side(W, 0, W - f, 0, hot ? "#E9CF8A" : "#9C7A38", hot ? "#B8923F" : "#5E4720"));
  quad([0, H, W, H, W - f, H - f, f, H - f], side(0, H, 0, H - f, hot ? "#D8B874" : "#7A5C26", hot ? "#A8843E" : "#3E2E12"));
  c.lineWidth = 1;
  c.strokeStyle = "rgba(60,40,10,0.6)";
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(f, f);
  c.moveTo(W, 0);
  c.lineTo(W - f, f);
  c.moveTo(0, H);
  c.lineTo(f, H - f);
  c.moveTo(W, H);
  c.lineTo(W - f, H - f);
  c.stroke();
  // The moulding's lit edge, top and left only (lit from the top left; no line along the foot, where the scene meets it).
  c.strokeStyle = "rgba(255,250,230,0.7)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(0.6, H - f);
  c.lineTo(0.6, 0.6);
  c.lineTo(W - f, 0.6);
  c.stroke();
  // The engraved line where the moulding meets the board: top and sides (the foot's own shade carries the bottom, so no
  // 1 px line runs along the edge the scene meets).
  c.strokeStyle = "rgba(30,20,4,0.9)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(f - 0.6, H - f);
  c.lineTo(f - 0.6, f - 0.6);
  c.lineTo(W - f + 0.6, f - 0.6);
  c.lineTo(W - f + 0.6, H - f);
  c.stroke();
  // The inner lip's shadow on the board.
  c.strokeStyle = "rgba(0,0,0,0.35)";
  c.lineWidth = 3;
  c.strokeRect(f + 1.5, f + 1.5, W - 2 * f - 3, H - 2 * f - 3);
  const r = f * 0.42;
  for (const [x, y] of [[f / 2, f / 2], [W - f / 2, f / 2], [f / 2, H - f / 2], [W - f / 2, H - f / 2]] as const) {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
    g.addColorStop(0, "#FFF6D8");
    g.addColorStop(0.6, "#B8923F");
    g.addColorStop(1, "#4A3818");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(40,28,8,0.85)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(x - r * 0.6, y + r * 0.35);
    c.lineTo(x + r * 0.6, y - r * 0.35);
    c.stroke();
  }
  // tone 2 (a loss): the stage browns the moulding out and edges it red after this (drawDivide).
}

/* ================================ Land ================================ */

/** Row runs of the cells `on` says are land, as one path (a cell's rectangle exactly). */
function landPath(L: DivideLayout, on: (cell: number) => boolean): Path2D | null {
  if (typeof Path2D === "undefined") return null;
  const p = new Path2D();
  const { cols, rows } = L.g;
  for (let r = 0; r < rows; r++) {
    let c0 = -1;
    for (let col = 0; col <= cols; col++) {
      const yes = col < cols && on(r * cols + col);
      if (yes && c0 < 0) c0 = col;
      if (!yes && c0 >= 0) {
        p.rect(colX(L, c0), rowY(L, r), spanCells(L.g, c0, col) * L.cw, divideCellRect(L, r * cols).h);
        c0 = -1;
      }
    }
  }
  return p;
}

/** Edges of the land facing open ground, split by the side the light is on. */
function lipPaths(L: DivideLayout, on: (cell: number) => boolean): { lit: Path2D; dark: Path2D } | null {
  if (typeof Path2D === "undefined") return null;
  const lit = new Path2D();
  const dark = new Path2D();
  const { cols, rows } = L.g;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const i = r * cols + col;
      if (!on(i)) continue;
      const { x, y, w, h } = divideCellRect(L, i);
      if (r > 0 && !on(i - cols)) {
        lit.moveTo(x, y + 0.8);
        lit.lineTo(x + w, y + 0.8);
      }
      if (col > 0 && !on(i - 1)) {
        lit.moveTo(x + 0.8, y);
        lit.lineTo(x + 0.8, y + h);
      }
      if (r < rows - 1 && !on(i + cols)) {
        dark.moveTo(x, y + h - 0.8);
        dark.lineTo(x + w, y + h - 0.8);
      }
      if (col < cols - 1 && !on(i + 1)) {
        dark.moveTo(x + w - 0.8, y);
        dark.lineTo(x + w - 0.8, y + h);
      }
    }
  }
  return { lit, dark };
}

/** The claim front at this moment: how far it has come (screen px from the closing cell) and each cell's distance. */
interface Front {
  cx: number;
  cy: number;
  rad: number;
  max: number;
  k: number;
  dist: Map<number, number>;
  box: { x: number; y: number; w: number; h: number };
}

function frontOf(L: DivideLayout, s: DivideState, t: number): Front | null {
  const cl = s.claim;
  if (!cl || !cl.cells.length) return null;
  const k = (t - cl.t) / DIVIDE_SWEEP_TICKS;
  if (k < 0 || k >= 1) return null;
  const cx = cellCx(L, cl.at);
  const cy = cellCy(L, cl.at);
  const dist = new Map<number, number>();
  let max = 0;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const cell of cl.cells) {
    const d = Math.hypot(cellCx(L, cell) - cx, cellCy(L, cell) - cy);
    dist.set(cell, d);
    if (d > max) max = d;
    const r = divideCellRect(L, cell);
    x0 = Math.min(x0, r.x);
    y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.w);
    y1 = Math.max(y1, r.y + r.h);
  }
  const reach = max + Math.max(L.cw, L.ch);
  return { cx, cy, rad: ease(k) * reach, max: reach, k, dist, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

/* ================================ Live pieces ================================ */

function haloText(c: Ctx, text: string, x: number, y: number, size: number, colour: string, alpha = 1, weight = 900): void {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha = alpha;
  c.font = `${weight} ${Math.max(10, size)}px ${FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(6,8,15,0.7)";
  c.lineWidth = Math.max(5, size * 0.42);
  c.strokeText(text, x, y);
  c.strokeStyle = "rgba(6,8,15,0.95)";
  c.lineWidth = Math.max(3, size * 0.2);
  c.strokeText(text, x, y);
  c.fillStyle = colour;
  c.fillText(text, x, y);
  c.restore();
}

function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, h / 2, w / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function chip(c: Ctx, L: DivideLayout, text: string, x: number, y: number, colour: string, alpha = 1): void {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha = alpha;
  c.font = `800 13px ${FONT}`;
  const tw = c.measureText(text).width;
  const w = tw + 18;
  const h = 22;
  const cx = clamp(x, L.x0 + w / 2 + 2, L.w - L.f - w / 2 - 2);
  rrect(c, cx - w / 2, y - h / 2, w, h, 11);
  c.fillStyle = "rgba(4,6,12,0.82)";
  c.fill();
  c.strokeStyle = colour;
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = colour;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, cx, y + 0.5);
  c.restore();
}

function starPath(c: Ctx, x: number, y: number, ro: number, ri: number, n: number, rot: number): void {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = i % 2 ? ri : ro;
    if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
}

/** The bolt glyph (the mockup's BOLT path, 18 units tall), at (x, y) scaled by k. */
function bolt(c: Ctx, x: number, y: number, k: number): void {
  const p: [number, number][] = [[1.5, -9], [-5, 1.5], [-0.5, 1.5], [-1.5, 9], [5.5, -2], [1, -2]];
  c.beginPath();
  p.forEach(([px, py], i) => (i ? c.lineTo(x + px * k, y + py * k) : c.moveTo(x + px * k, y + py * k)));
  c.closePath();
}

/** A hazard's route as a lit track: loops and the patrol their rectangle, bouncers their path a few bounces either way. */
function routePoints(h: DivideHazard, tick: number): { pts: [number, number][]; closed: boolean; hits: [number, number][] } {
  if (h.k !== DIVIDE_BOUNCE) {
    return { pts: [[h.x0, h.y0], [h.x1, h.y0], [h.x1, h.y1], [h.x0, h.y1]], closed: true, hits: [] };
  }
  const from = tick - 90;
  const pts: [number, number][] = [];
  const hits: [number, number][] = [];
  let prev = divideHazardAt(h, from);
  let pdx = 0;
  let pdy = 0;
  pts.push([prev.x, prev.y]);
  for (let t = from + 1; t <= tick + 420; t++) {
    const p = divideHazardAt(h, t);
    const dx = Math.sign(p.x - prev.x);
    const dy = Math.sign(p.y - prev.y);
    if ((pdx && dx && dx !== pdx) || (pdy && dy && dy !== pdy)) {
      pts.push([prev.x, prev.y]);
      hits.push([prev.x, prev.y]);
    }
    if (dx) pdx = dx;
    if (dy) pdy = dy;
    prev = p;
  }
  pts.push([prev.x, prev.y]);
  return { pts, closed: false, hits };
}

function drawRoute(c: Ctx, L: DivideLayout, h: DivideHazard, tick: number, alpha: number): void {
  const r = routePoints(h, tick);
  const sp = r.pts.map(([x, y]) => divideToScreen(L, x, y));
  c.save();
  c.globalAlpha = alpha;
  c.lineJoin = "round";
  c.lineCap = "round";
  const line = () => {
    c.beginPath();
    sp.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (r.closed) c.closePath();
  };
  line();
  c.strokeStyle = "rgba(255,106,43,0.22)";
  c.lineWidth = 5;
  c.stroke();
  line();
  c.strokeStyle = "rgba(255,140,80,0.55)";
  c.lineWidth = 1.1;
  c.stroke();
  // Chevrons along it, pointing the way it runs.
  const dirSign = h.k === DIVIDE_BOUNCE ? 1 : Math.sign(h.v) || 1;
  const n = sp.length - (r.closed ? 0 : 1);
  c.strokeStyle = "rgba(255,140,80,0.85)";
  c.lineWidth = 1.8;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = sp[i]!;
    const [bx, by] = sp[(i + 1) % sp.length]!;
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 14) continue;
    const ux = ((bx - ax) / len) * dirSign;
    const uy = ((by - ay) / len) * dirSign;
    const m = len > L.w * 0.4 ? 2 : 1;
    for (let k = 1; k <= m; k++) {
      const f = k / (m + 1);
      const x = ax + (bx - ax) * f;
      const y = ay + (by - ay) * f;
      const sz = 4;
      c.beginPath();
      c.moveTo(x - ux * sz - uy * sz, y - uy * sz + ux * sz);
      c.lineTo(x + ux * sz, y + uy * sz);
      c.lineTo(x - ux * sz + uy * sz, y - uy * sz - ux * sz);
      c.stroke();
    }
  }
  c.strokeStyle = "rgba(255,140,80,0.9)";
  c.lineWidth = 1.5;
  for (const [hx, hy] of r.hits) {
    const [x, y] = divideToScreen(L, hx, hy);
    c.beginPath();
    c.arc(x, y, 3.2, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** A plasma spark: corona, two counter-turning spike crowns, the hot core (its collision radius) and orbiting embers. */
function drawPlasma(c: Ctx, L: DivideLayout, x: number, y: number, t: number, seed: number, dim: boolean, low: boolean, tail: [number, number] | null): void {
  const rc = DIVIDE_SPARK_R * Math.min(L.cw, L.ch) / DIVIDE_CELL;
  const full = Math.min(L.cw, L.ch) * 0.6;
  // The crown closes up a little beside the canvas's edge; the hot core never changes. The patrol, on divideRev 2's rail,
  // keeps its true place and its full crown, so its outer side runs off the edge.
  const room = sideRoom(L, x, y);
  const r = Math.max(rc, L.g === DIVIDE_GRID || room < rc ? full : Math.min(full, room / 1.75));
  c.save();
  if (dim) {
    c.globalAlpha = 0.5;
    starPath(c, x, y, r * 1.4, r * 0.55, 8, 0.2);
    c.strokeStyle = "#FFB98A";
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
    return;
  }
  const g = c.createRadialGradient(x, y, 0, x, y, r * 3.2);
  g.addColorStop(0, "rgba(255,120,50,0.55)");
  g.addColorStop(0.4, "rgba(255,90,40,0.18)");
  g.addColorStop(1, "rgba(255,90,40,0)");
  c.fillStyle = g;
  c.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  if (tail) {
    const [bx, by] = tail;
    const px = -by;
    const py = bx;
    const len = Math.max(L.cw, L.ch) * 1.6;
    const tg = c.createLinearGradient(x, y, x + bx * len, y + by * len);
    tg.addColorStop(0, "rgba(255,106,43,0.8)");
    tg.addColorStop(1, "rgba(255,106,43,0)");
    c.fillStyle = tg;
    c.beginPath();
    c.moveTo(x + px * r * 0.9, y + py * r * 0.9);
    c.lineTo(x + bx * len, y + by * len);
    c.lineTo(x - px * r * 0.9, y - py * r * 0.9);
    c.closePath();
    c.fill();
  }
  const sp = (t / 60 + seed * 0.37) * 2.4;
  starPath(c, x, y, r * 1.75, r * 0.7, 9, sp);
  c.fillStyle = "rgba(255,61,31,0.75)";
  c.fill();
  starPath(c, x, y, r * 1.45, r * 0.6, 7, -sp * 1.3);
  c.fillStyle = OR;
  c.fill();
  if (!low) {
    c.strokeStyle = "#FFD7B3";
    c.lineWidth = 0.8;
    c.stroke();
  }
  // The hot core: ends at the collision radius.
  const core = c.createRadialGradient(x, y, 0, x, y, rc);
  core.addColorStop(0, "#FFFFFF");
  core.addColorStop(0.55, "#FFE2C4");
  core.addColorStop(1, "#FF8A4A");
  c.fillStyle = core;
  c.beginPath();
  c.arc(x, y, rc, 0, TAU);
  c.fill();
  c.fillStyle = "#FFD7B3";
  for (let k = 0; k < 3; k++) {
    const a = sp * 1.6 + k * 2.094;
    c.beginPath();
    c.arc(x + Math.cos(a) * r * 2.05, y + Math.sin(a) * r * 2.05 * 0.8, 1.6, 0, TAU);
    c.fill();
  }
  c.restore();
}

function drawBeacon(c: Ctx, L: DivideLayout, x: number, y: number, got: boolean, t: number, flash: number): void {
  const r = Math.min(L.cw, L.ch) * 0.62;
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r * (flash > 0 ? 4 : 2.8));
  g.addColorStop(0, got ? "rgba(255,240,190,0.55)" : "rgba(246,226,171,0.35)");
  g.addColorStop(1, "rgba(246,226,171,0)");
  c.fillStyle = g;
  c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  if (!got) {
    c.fillStyle = "rgba(6,8,15,0.6)";
    c.beginPath();
    c.arc(x, y, r * 1.05, 0, TAU);
    c.fill();
    c.strokeStyle = GOLD;
    c.lineWidth = 2;
    c.setLineDash([4, 3]);
    c.lineDashOffset = -t / 12;
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = GOLD2;
    c.beginPath();
    c.moveTo(x, y - r * 0.55);
    c.lineTo(x + r * 0.5, y);
    c.lineTo(x, y + r * 0.55);
    c.lineTo(x - r * 0.5, y);
    c.closePath();
    c.fill();
  } else {
    c.globalAlpha = 0.8;
    starPath(c, x, y, r * 1.6, r * 0.9, 8, 0);
    c.fillStyle = GOLD2;
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = GOLD;
    c.beginPath();
    c.arc(x, y, r * 1.05, 0, TAU);
    c.fill();
    c.strokeStyle = PALE;
    c.lineWidth = 1.6;
    c.stroke();
    c.strokeStyle = "#1A1405";
    c.lineWidth = 2.2;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(x - r * 0.45, y);
    c.lineTo(x - r * 0.1, y + r * 0.38);
    c.lineTo(x + r * 0.5, y - r * 0.38);
    c.stroke();
    if (flash > 0) {
      c.globalAlpha = 0.7 * flash;
      c.strokeStyle = PALE;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r * (2.4 + (1 - flash) * 2), 0, TAU);
      c.stroke();
    }
  }
  c.restore();
}

/** The wire: anchor centre → each trail cell's centre → the spark (exactly the line the sim measures). */
function wirePoints(L: DivideLayout, anchor: number, trail: readonly number[], sx: number | null, sy: number | null): [number, number][] {
  const pts: [number, number][] = [[cellCx(L, anchor), cellCy(L, anchor)]];
  for (const cell of trail) pts.push([cellCx(L, cell), cellCy(L, cell)]);
  if (sx !== null && sy !== null) pts.push([sx, sy]);
  return pts;
}

function strokeWire(c: Ctx, L: DivideLayout, pts: [number, number][], tone: "cyan" | "gold" | "red", low: boolean): void {
  if (pts.length < 2) return;
  const a = tone === "red" ? "#FF3B5C" : tone === "gold" ? GOLD2 : CY;
  const b = tone === "red" ? "#FFD0D6" : tone === "gold" ? "#FFFBE8" : "#E8FDFF";
  const line = () => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (!low) {
    line();
    c.globalAlpha = 0.3;
    c.strokeStyle = a;
    c.lineWidth = Math.min(L.cw, L.ch) * 0.9;
    c.stroke();
    c.globalAlpha = 1;
  }
  line();
  c.strokeStyle = a;
  c.lineWidth = 4.5;
  c.stroke();
  line();
  c.strokeStyle = b;
  c.lineWidth = 1.8;
  c.stroke();
  c.restore();
}

/** What a cut would cost now: the trail, and what closing it the way you are heading would enclose (display only). */
interface Stake {
  cells: number[];
  pct: number;
  box: { c0: number; r0: number; c1: number; r1: number };
}
const stakeMemo = new Map<string, Stake>();
const DC = [0, 0, 1, 0, -1];
const DR = [0, -1, 0, 1, 0];
export function divideStake(owned: readonly number[], trail: readonly number[], dir: number, hazards: readonly DivideHazard[], tick: number, claimHash: number, g: DivideGrid = DIVIDE_GRID): Stake | null {
  if (!trail.length) return null;
  const key = `${g.rev}:${claimHash}:${trail.length}:${trail[trail.length - 1]}:${dir}:${Math.floor(tick / 20)}`;
  const hit = stakeMemo.get(key);
  if (hit) return hit;
  const next = owned.slice();
  const extra: number[] = [];
  for (const cell of trail) next[cell] = 1;
  const head = trail[trail.length - 1]!;
  if (dir) {
    let col = head % g.cols;
    let row = Math.floor(head / g.cols);
    const path: number[] = [];
    for (;;) {
      col += DC[dir]!;
      row += DR[dir]!;
      if (col < 0 || row < 0 || col >= g.cols || row >= g.rows) break;
      const cell = row * g.cols + col;
      if (owned[cell]) {
        for (const p of path) {
          next[p] = 1;
          extra.push(p);
        }
        break;
      }
      if (trail.includes(cell)) break;
      path.push(cell);
    }
  }
  const pocket = extra.length ? divideClaim(next, hazards, tick, g) : [];
  const cells = [...trail, ...extra, ...pocket];
  let c0 = g.cols;
  let r0 = g.rows;
  let c1 = 0;
  let r1 = 0;
  for (const cell of cells) {
    const col = cell % g.cols;
    const row = Math.floor(cell / g.cols);
    c0 = Math.min(c0, col);
    c1 = Math.max(c1, col);
    r0 = Math.min(r0, row);
    r1 = Math.max(r1, row);
  }
  const out = { cells, pct: share(cells.length, g.field), box: { c0, r0, c1, r1 } };
  if (stakeMemo.size > 64) stakeMemo.clear();
  stakeMemo.set(key, out);
  return out;
}

function headingOfTrail(anchor: number, trail: readonly number[], cols: number): number {
  const a = trail.length > 1 ? trail[trail.length - 2]! : anchor;
  const b = trail[trail.length - 1]!;
  const d = b - a;
  return d === -cols ? 1 : d === 1 ? 2 : d === cols ? 3 : d === -1 ? 4 : 0;
}

/** Where a word about a spark at `py` goes: over it, clear of the HUD (divideRev 2: under it where there is no room over it). */
const overSpark = (L: DivideLayout, py: number) => {
  const over = py - L.ch * 2.6;
  const least = L.top + L.ch * 2;
  return over >= least ? over : L.g === DIVIDE_GRID ? least : Math.max(least, py + L.ch * 2.6);
};

/** Canvas px from a point to the canvas's nearest edge. */
const sideRoom = (L: DivideLayout, x: number, y: number) => Math.min(x, y, L.w - x, L.h - y);

/** Your spark: a navy disc ringed in gold with the bolt, a turning dashed halo, its gold light. */
function drawYou(c: Ctx, L: DivideLayout, x: number, y: number, t: number, red: boolean, still: boolean): void {
  let r = Math.min(L.cw, L.ch) * 0.82;
  if (L.g !== DIVIDE_GRID) {
    // divideRev 2's rail is the canvas's edge: at home on it the disc closes up and sits against the edge, so it is never cut
    // off. Out on the field it is on its true place well before its second cell.
    r = clamp(sideRoom(L, x, y) - 1.2, L.cw * 0.45, r);
    x = clamp(x, r + 1.2, L.w - r - 1.2);
    y = clamp(y, r + 1.2, L.h - r - 1.2);
  }
  const ring = red ? RED : GOLD2;
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, red ? "rgba(255,90,110,0.45)" : "rgba(255,236,180,0.6)");
  g.addColorStop(1, "rgba(255,236,180,0)");
  c.fillStyle = g;
  c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  const rr = r * 1.45;
  const circ = TAU * rr;
  c.globalAlpha = 0.75;
  c.strokeStyle = ring;
  c.lineWidth = 1.8;
  c.setLineDash([circ * 0.18, circ * 0.07]);
  c.lineDashOffset = still ? 0 : -(t / 60) * rr * 2.4;
  c.beginPath();
  c.arc(x, y, rr, 0, TAU);
  c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 1;
  const b = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
  b.addColorStop(0, "#26304A");
  b.addColorStop(1, NAVY);
  c.fillStyle = b;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = ring;
  c.lineWidth = 2.2;
  c.stroke();
  bolt(c, x, y, r / 9 * 0.95);
  c.fillStyle = red ? "#FFD0D6" : GOLD2;
  c.fill();
  c.restore();
}

/* ================================ The HUD ================================ */

const LEVEL_NAMES: Record<Level, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

function pill(c: Ctx, x: number, y: number, w: number, h: number, edge: string): void {
  rrect(c, x, y, w, h, h / 2);
  c.fillStyle = "rgba(6,8,15,0.84)";
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 1.2;
  c.stroke();
}

function drawHud(c: Ctx, L: DivideLayout, s: DivideState, lostAge: number): void {
  // On divideRev 2 they are small: over the rail and the first open row, no lower.
  const thin = L.g !== DIVIDE_GRID;
  const h = thin ? clamp(Math.floor(L.hudH - 3), 18, 20) : clamp(Math.round(L.hudH - 8), 20, 26);
  const y = L.y0 + Math.max(thin ? 1 : 2, (L.hudH - h) / 2);
  const fs = h >= 24 ? 15 : 13;
  c.save();
  c.textBaseline = "middle";
  // Level.
  c.font = `800 ${fs - 1}px ${FONT}`;
  const lvName = LEVEL_NAMES[s.level ?? "normal"];
  let x = L.x0 + 4;
  const lw = c.measureText(lvName).width + 18;
  pill(c, x, y, lw, h, "rgba(226,192,122,0.6)");
  c.fillStyle = INK;
  c.textAlign = "left";
  c.fillText(lvName, x + 9, y + h / 2 + 0.5);
  x += lw + 6;
  // Land: claimed / target %, gold once reached.
  const reached = s.targetTick > 0;
  c.font = `800 ${fs + 1}px ${FONT}`;
  const land = `${dividePct(s.land, L.g.field)}/${s.lv.target}%`;
  const tw = c.measureText(land).width;
  const pw = tw + 36;
  pill(c, x, y, pw, h, reached ? GOLD2 : "rgba(226,192,122,0.35)");
  const ix = x + 10;
  const iy = y + h / 2 - 6;
  c.strokeStyle = GOLD2;
  c.lineWidth = 1.5;
  rrect(c, ix, iy, 12, 12, 2);
  c.stroke();
  c.fillStyle = GOLD2;
  c.fillRect(ix, iy + 5.5, 6.5, 6.5);
  c.fillStyle = reached ? GOLD2 : INK;
  c.fillText(land, x + 28, y + h / 2 + 0.5);
  // Beacons and lives, right.
  const sw = 118;
  const sx = L.w - L.f - 4 - sw;
  pill(c, sx, y, sw, h, lostAge >= 0 ? RED : s.beacons >= DIVIDE_BEACONS ? GOLD2 : "rgba(226,192,122,0.35)");
  const cy = y + h / 2;
  for (let i = 0; i < DIVIDE_BEACONS; i++) {
    const bx = sx + 16 + i * 16;
    const on = (s.bmask >> i) & 1;
    c.beginPath();
    c.moveTo(bx, cy - 6.5);
    c.lineTo(bx + 6, cy);
    c.lineTo(bx, cy + 6.5);
    c.lineTo(bx - 6, cy);
    c.closePath();
    if (on) {
      c.fillStyle = GOLD2;
      c.fill();
    } else {
      c.strokeStyle = "rgba(255,255,255,0.45)";
      c.lineWidth = 1.4;
      c.stroke();
    }
  }
  c.strokeStyle = "rgba(255,255,255,0.22)";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(sx + 66, cy - 7);
  c.lineTo(sx + 66, cy + 7);
  c.stroke();
  for (let i = 0; i < DIVIDE_LIVES; i++) {
    const bx = sx + 79 + i * 14;
    const on = i < s.lives;
    const gone = lostAge >= 0 && i === s.lives;
    bolt(c, bx, cy, 0.78);
    if (on) {
      c.fillStyle = GOLD2;
      c.fill();
    } else {
      c.strokeStyle = gone ? RED : "rgba(255,255,255,0.4)";
      c.lineWidth = 1.3;
      c.stroke();
      if (gone) {
        c.strokeStyle = RED;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(bx - 5, cy - 6);
        c.lineTo(bx + 5, cy + 6);
        c.stroke();
      }
    }
  }
  c.restore();
}

/** The chain meter, top right under the pills: ×n and the window draining. */
function drawChain(c: Ctx, L: DivideLayout, s: DivideState, t: number): void {
  if (!s.chain || s.ended) return;
  const left = Math.max(0, (DIVIDE_CHAIN_WINDOW - (t - s.chainAt)) / 60);
  if (left <= 0) return;
  const warn = s.chain === 1 && left < 2;
  const col = s.chain > 1 ? CY_PALE : warn ? WARN : GOLD2;
  const h = 26;
  const w = 168;
  const x = L.w - L.f - 4 - w;
  const y = L.top + 4;
  c.save();
  if (s.chain > 1) {
    c.shadowColor = "rgba(34,228,255,0.45)";
    c.shadowBlur = 14;
  }
  pill(c, x, y, w, h, col);
  c.shadowBlur = 0;
  c.textBaseline = "middle";
  c.textAlign = "left";
  c.font = `800 13px ${FONT}`;
  c.fillStyle = INK_2;
  c.fillText("Chain", x + 10, y + h / 2 + 0.5);
  c.font = `900 18px ${FONT}`;
  c.fillStyle = col;
  c.fillText(`×${s.chain}`, x + 52, y + h / 2 + 0.5);
  const bx = x + 82;
  c.fillStyle = "rgba(255,255,255,0.14)";
  rrect(c, bx, y + h / 2 - 3, 40, 6, 3);
  c.fill();
  c.fillStyle = col;
  rrect(c, bx, y + h / 2 - 3, Math.max(2, 40 * clamp01(left / (DIVIDE_CHAIN_WINDOW / 60))), 6, 3);
  c.fill();
  c.font = `800 13px ${FONT}`;
  c.textAlign = "right";
  c.fillText(`${left.toFixed(1)} s`, x + w - 9, y + h / 2 + 0.5);
  c.restore();
}

/** divideRev 2: what a closed loop says under its gain when it isn't a chain step: why it counted, or why it didn't. */
export function divideLoopWord(s: Pick<DivideState, "rev">, loop: { n: number; depth?: number; chain: number }): string {
  if (s.rev < DIVIDE_REV_DEEP || loop.chain > 1) return "";
  if (loop.chain === 1) return "Deep: chain started";
  const deep = (loop.depth ?? 0) >= DIVIDE_DEEP.depth;
  if (deep) return "Deep, but under 5%";
  return loop.n >= DIVIDE_DEEP.cells ? "Too shallow to chain" : "";
}

/* ================================ The claim front ================================ */

function drawFrontBack(c: Ctx, L: DivideLayout, F: Front, t: number, low: boolean): void {
  // Behind the front: the new gold molten near it, cooling towards the closing point; tiles flash as it reaches them;
  // the cells just ahead pre-charge cyan.
  const band = Math.max(L.cw, L.ch) * 3;
  for (const [cell, d] of F.dist) {
    const r = divideCellRect(L, cell);
    const behind = F.rad - d;
    if (behind >= 0) {
      if (behind < band) {
        const k = 1 - behind / band;
        c.fillStyle = `rgba(255,${Math.round(160 + 80 * (1 - k))},${Math.round(70 + 120 * (1 - k))},${(0.55 * k).toFixed(3)})`;
        c.fillRect(r.x, r.y, r.w, r.h);
      }
      if (behind < Math.max(L.cw, L.ch)) {
        c.fillStyle = `rgba(255,255,255,${(0.55 * (1 - behind / Math.max(L.cw, L.ch))).toFixed(3)})`;
        c.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      }
    } else if (-behind < Math.max(L.cw, L.ch) * 1.6 && !low) {
      const k = 1 + behind / (Math.max(L.cw, L.ch) * 1.6);
      c.fillStyle = `rgba(80,230,255,${(0.28 * k).toFixed(3)})`;
      c.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
  }
  void t;
}

function drawFrontTop(c: Ctx, L: DivideLayout, F: Front, t: number, low: boolean): void {
  const { cx, cy, rad } = F;
  const cw = Math.max(L.cw, L.ch);
  const fade = F.k > 0.85 ? (1 - F.k) / 0.15 : 1;
  c.save();
  // The front's light carries on past the new land: clip to the land's box grown by two cells.
  c.beginPath();
  c.rect(F.box.x - cw * 2, F.box.y - cw * 2, F.box.w + cw * 4, F.box.h + cw * 4);
  c.clip();
  c.globalAlpha = fade;
  if (!low) {
    c.strokeStyle = "rgba(255,154,46,0.2)";
    c.lineWidth = cw * 1.8;
    c.beginPath();
    c.arc(cx, cy, Math.max(0.1, rad - cw * 0.6), 0, TAU);
    c.stroke();
    c.strokeStyle = "rgba(255,179,71,0.5)";
    c.lineWidth = cw * 0.9;
    c.beginPath();
    c.arc(cx, cy, rad, 0, TAU);
    c.stroke();
  }
  c.strokeStyle = "rgba(255,243,200,0.95)";
  c.lineWidth = 5;
  c.beginPath();
  c.arc(cx, cy, rad, 0, TAU);
  c.stroke();
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = 2;
  c.stroke();
  c.strokeStyle = "rgba(159,243,255,0.55)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(cx, cy, rad + cw * 0.45, 0, TAU);
  c.stroke();
  // Lightning riding on the front, re-struck every few frames.
  const strike = Math.floor(t / 2);
  const n = 72;
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const rr = rad + (i % n ? (hash(strike, i) - 0.5) * cw * 0.55 : 0);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  if (!low) {
    c.strokeStyle = "rgba(159,243,255,0.5)";
    c.lineWidth = 3.2;
    c.stroke();
  }
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = 1.3;
  c.stroke();
  // Forked bolts reaching back into the new land.
  c.strokeStyle = "rgba(255,248,224,0.8)";
  c.lineWidth = 1.2;
  for (let k = 0; k < 9; k++) {
    const a = hash(strike, 100 + k) * TAU;
    const len = cw * (1.2 + hash(strike, 200 + k) * 1.8);
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    for (let j = 1; j <= 4; j++) {
      const rr = Math.max(0, rad - (len * j) / 4);
      const aj = a + (hash(strike, 300 + k * 7 + j) - 0.5) * 0.3;
      c.lineTo(cx + Math.cos(aj) * rr, cy + Math.sin(aj) * rr);
    }
    c.stroke();
  }
  // Sparks flung outward.
  if (!low) {
    for (let i = 0; i < 48; i++) {
      const a = hash(i, 4242) * TAU;
      const ph = ((t / 60) * 2.6 + hash(i, 4243)) % 1;
      const dd = rad + cw * (0.2 + ph * 2.4) * (0.6 + hash(i, 4244) * 0.6);
      c.fillStyle = i % 4 ? "rgba(255,243,200,0.9)" : "rgba(159,243,255,0.9)";
      c.globalAlpha = fade * ((1 - ph) * 0.9 + 0.1);
      c.beginPath();
      c.arc(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, (1 - ph) * 2 + 0.4, 0, TAU);
      c.fill();
    }
  }
  c.restore();
  // A fainter ring runs on across the whole field, catching every bevel.
  c.save();
  c.globalAlpha = 0.18 * fade;
  c.strokeStyle = "#FFE9A8";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(cx, cy, F.k * Math.hypot(L.w, L.h), 0, TAU);
  c.stroke();
  c.restore();
}

/** The loss's brown-out: colour drained (saturation), then multiplied towards mauve. */
function lossWash(c: Ctx, w: number, h: number, k: number): void {
  if (k <= 0) return;
  c.save();
  c.globalCompositeOperation = "saturation";
  c.fillStyle = `rgba(128,128,128,${(0.6 * k).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "multiply";
  c.fillStyle = `rgba(118,74,82,${(0.9 * k).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  c.restore();
}

/* ================================ The frame ================================ */

/** Light falling on the glass's bevels round a point, in a tint (soft: three clipped rings). */
function lightOn(c: Ctx, L: DivideLayout, tint: "gold" | "orange" | "cyan" | "red", x: number, y: number, r: number, a: number, open: Path2D | null): void {
  const rgb = tint === "gold" ? "255,222,150" : tint === "orange" ? "255,120,60" : tint === "cyan" ? "60,225,255" : "255,70,90";
  const p = plate(`divide-bev:${tint}:${L.key}`, L.w, L.h, (g) => paintBevels(g, L, rgb));
  c.save();
  if (open) c.clip(open);
  c.globalCompositeOperation = "lighter";
  if (p && typeof (c as CanvasRenderingContext2D).drawImage === "function") {
    for (const [k, al] of [[1, 0.22], [0.66, 0.3], [0.36, 0.45]] as const) {
      c.save();
      c.beginPath();
      c.arc(x, y, r * k, 0, TAU);
      c.clip();
      c.globalAlpha = al * a;
      (c as CanvasRenderingContext2D).drawImage(p as CanvasImageSource, 0, 0, L.w, L.h);
      c.restore();
    }
  }
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${(0.16 * a).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** The open ground as a path (cells not yet land, drawn as glass this frame). */
function openPath(L: DivideLayout, land: (cell: number) => boolean): Path2D | null {
  return landPath(L, (i) => !land(i));
}

/**
 * The land as drawn this frame (the claim front still to reach a cell leaves it glass) and a key that changes only when
 * that does (the 3D view's mask).
 */
export function divideLandNow(s: DivideState, L: DivideLayout): { land: (cell: number) => boolean; key: string } {
  const still = reducedMotion();
  const ended = s.ended;
  const age = ended && !still ? finishAgeOf(s) : 0;
  const t = still ? s.tick : s.tick + age / (1000 / 60);
  const F = still ? null : frontOf(L, s, t);
  const pending = F ? new Set<number>([...F.dist].filter(([, d]) => d > F.rad).map(([cell]) => cell)) : null;
  return { land: (i) => s.owned[i] === 1 && !(pending && pending.has(i)), key: `${s.claimHash}:${pending ? pending.size : -1}` };
}

/** The finish's presentation age (ms) as the last draw saw it (the 3D view reads the 2D layer's clock). */
let lastFinish = { key: -1, age: 0 };
function finishAgeOf(s: DivideState): number {
  return lastFinish.key === s.endTick * 4 + s.ended ? lastFinish.age : 0;
}

/**
 * The whole frame. `reveal`: the finished board for the reveal (no live pieces, HUD or words). `overlay`: over the 3D
 * view (src/lib/three/games/divide3d.ts), which draws the glass, the gold slab and the light on them; this draws the rest.
 */
export function drawDivide(ctx: CanvasRenderingContext2D, s: DivideState, size: CanvasSize, opts: { reveal?: boolean; overlay?: boolean } = {}): void {
  // divideRev 2 and 3 are drawn in the signed look (divide2.renderer.ts, divide3.renderer.ts); everything below is divideRev 1's.
  if (isDivide3(s)) return drawDivide3(ctx, s, size, { reveal: opts.reveal ?? false });
  if (s.rev >= DIVIDE_REV_DEEP) return drawDivide2(ctx, s, size, { reveal: opts.reveal ?? false });
  const c = ctx;
  const still = reducedMotion();
  const low = arcadeReducedEffects();
  const L = divideLayout(size, s.rev);
  const ended = s.ended;
  const won = ended ? divideWon(s) : false;
  const reveal = Boolean(opts.reveal);
  const age = ended && !reveal ? (still ? 1e6 : finishPlaqueAge(c, s.endTick * 4 + ended)) : reveal ? 1e6 : 0;
  if (ended && !reveal) lastFinish = { key: s.endTick * 4 + ended, age };
  const over = Boolean(opts.overlay);
  // The presentation clock in ticks: the sim's tick, carried on through the finish.
  const t = s.tick + age / (1000 / 60);
  const tc = still ? s.tick : t;
  const key = L.key;
  const F = still || reveal ? null : frontOf(L, s, tc);
  const pending = F ? new Set<number>([...F.dist].filter(([, d]) => d > F.rad).map(([cell]) => cell)) : null;
  const isLand = (i: number) => s.owned[i] === 1 && !(pending && pending.has(i));

  c.save();
  // 1. The glass.
  if (!over) blit(c, `divide-glass:${key}`, L, (g) => paintGlass(g, L));
  const open = openPath(L, isLand);
  // 2. Light on the glass (under the land): your spark, the plasma, the wire.
  const [sx, sy] = divideToScreen(L, s.px, s.py);
  const lightR = Math.max(L.cw, L.ch) * 3.2;
  if (!low && !reveal && !over) {
    lightOn(c, L, "gold", sx, sy, lightR, 1, open);
    for (const h of s.plan.hazards) {
      if (!divideHazardLive(h, s.tick)) continue;
      const p = divideHazardAt(h, s.tick);
      const [hx, hy] = divideToScreen(L, p.x, p.y);
      lightOn(c, L, "orange", hx, hy, lightR * 0.9, 1, open);
    }
    if (s.trail.length && s.anchor >= 0) {
      const pts = wirePoints(L, s.anchor, s.trail, sx, sy);
      for (let i = 0; i < pts.length; i += 3) lightOn(c, L, "cyan", pts[i]![0], pts[i]![1], lightR * 0.55, 0.3, open);
    }
  }
  // 3. Your land: contact shadow, the gold slab through the land's cells, its lip.
  const land = landPath(L, isLand);
  const winGlow = won ? clamp01(age / 700) : 0;
  if (land && !over && !low) {
    c.save();
    c.shadowColor = "rgba(0,0,0,0.65)";
    c.shadowBlur = 7;
    c.shadowOffsetX = 2;
    c.shadowOffsetY = 3;
    c.fillStyle = "#2A1E08";
    c.fill(land);
    c.restore();
  }
  if (land) {
    c.save();
    c.clip(land);
    if (!over) blit(c, `divide-gold:${key}:${winGlow > 0.5 ? 1 : 0}`, L, (g) => paintGold(g, L, winGlow > 0.5));
    // Live pulses along the traces (energy flowing through the land you hold).
    if (!still) {
      c.lineCap = "round";
      for (let i = 0; i < TRACES.length; i++) {
        const tr = TRACES[i]!;
        const total = tr.len;
        const u = (((t / 60) * 3.2 + hash(i, 9) * total) % (total + 2)) - 1;
        if (u < 0 || u > total) continue;
        let rest = u;
        for (let k = 1; k < tr.pts.length; k++) {
          const [ac, ar] = tr.pts[k - 1]!;
          const [bc, br] = tr.pts[k]!;
          const seg = Math.abs(bc - ac) + Math.abs(br - ar);
          if (rest <= seg) {
            const f = seg ? rest / seg : 0;
            const px = L.tx + (ac + (bc - ac) * f + 0.5) * L.cw;
            const py = L.ty + (ar + (br - ar) * f + 0.5) * L.ch;
            if (!low) {
              const g = c.createRadialGradient(px, py, 0, px, py, 6);
              g.addColorStop(0, "rgba(255,246,208,0.8)");
              g.addColorStop(1, "rgba(255,246,208,0)");
              c.fillStyle = g;
              c.fillRect(px - 6, py - 6, 12, 12);
            }
            c.fillStyle = "#FFFFFF";
            c.beginPath();
            c.arc(px, py, 1.6, 0, TAU);
            c.fill();
            break;
          }
          rest -= seg;
        }
      }
    }
    if (won && winGlow > 0) {
      // The win: the gold pulses.
      c.fillStyle = `rgba(255,236,170,${(0.1 * winGlow * (0.6 + 0.4 * Math.sin(t / 9))).toFixed(3)})`;
      c.fillRect(0, 0, L.w, L.h);
    }
    c.restore();
    const lips = lipPaths(L, isLand);
    if (lips) {
      c.save();
      c.lineWidth = 1.6;
      c.strokeStyle = "rgba(255,246,214,0.85)";
      c.stroke(lips.lit);
      c.strokeStyle = "rgba(70,44,8,0.9)";
      c.stroke(lips.dark);
      c.restore();
    }
  }
  // 4. The claim front's land under it.
  if (F) drawFrontBack(c, L, F, tc, low);
  // 5. Beacons, routes.
  const pops = s.pops;
  for (let b = 0; b < s.plan.beacons.length; b++) {
    const cell = s.plan.beacons[b]!;
    const got = Boolean((s.bmask >> b) & 1) && isLand(cell);
    const pop = pops.find((p) => p.k === 4 && p.v === b);
    const flash = pop ? clamp01(1 - (tc - pop.t) / 50) : 0;
    drawBeacon(c, L, cellCx(L, cell), cellCy(L, cell), got, tc, flash);
  }
  const fizzled = (ended && won) || reveal;
  if (!reveal) {
    for (const h of s.plan.hazards) {
      if (h.k === DIVIDE_PATROL) {
        const warnFrom = h.from - 180;
        if (s.tick < warnFrom && s.acted) continue;
        drawRoute(c, L, h, s.tick, divideHazardLive(h, s.tick) ? 1 : s.acted ? 0.5 : 0.35);
      } else drawRoute(c, L, h, s.tick, fizzled ? 0.3 : 1);
    }
  }
  // 6. The wire and its stake.
  const cutAge = s.cut ? tc - s.cut.t : 1e9;
  if (s.trail.length && s.anchor >= 0 && !ended) {
    const stake = divideStake(s.owned, s.trail, s.dir, s.plan.hazards, s.tick, s.claimHash, L.g);
    if (stake) {
      c.save();
      const p = landPath(L, (i) => stake.cells.includes(i) && !s.owned[i]);
      if (p) {
        c.clip(p);
        c.fillStyle = "rgba(34,228,255,0.07)";
        c.fillRect(0, 0, L.w, L.h);
        c.strokeStyle = "rgba(34,228,255,0.35)";
        c.lineWidth = 1;
        c.beginPath();
        for (let d = -L.h; d < L.w + L.h; d += 7) {
          c.moveTo(d, 0);
          c.lineTo(d + L.h, L.h);
        }
        c.stroke();
      }
      c.restore();
    }
    const pts = wirePoints(L, s.anchor, s.trail, sx, sy);
    strokeWire(c, L, pts, "cyan", low);
    if (!low) {
      c.fillStyle = "#BFF6FF";
      for (let i = 0; i < 9; i++) {
        const p = pts[Math.floor(hash(i, Math.floor(tc / 6)) * pts.length)]!;
        c.beginPath();
        c.arc(p[0] + (hash(i, 3) - 0.5) * L.cw * 1.4, p[1] + (hash(i, 4) - 0.5) * L.ch * 1.4, 1.2 + hash(i, 5) * 1.2, 0, TAU);
        c.fill();
      }
    }
    if (stake && stake.pct >= 2) {
      const narrow = stake.box.c1 - stake.box.c0 < 5;
      const bx = narrow ? colX(L, stake.box.c0) - L.cw * 3.4 : boxX(L, stake.box);
      const by = boxY(L, stake.box) + (narrow ? 0 : L.ch * 3);
      const near = s.nearMask !== 0;
      chip(c, L, `−${stake.pct}% if cut`, bx, clamp(by, L.top + L.ch * 2, L.h - L.f - L.ch * 2), near ? WARN : CY_PALE);
    }
  }
  // The cut: the wire shatters, red light, a burst.
  if (s.cut && cutAge < 150 && !reveal) {
    const cut = s.cut;
    const [cx, cy] = markAt(L, cut);
    const k = clamp01(1 - cutAge / 150);
    if (!low) lightOn(c, L, "red", cx, cy, lightR * 1.2, k, open);
    const pts = wirePoints(L, cut.anchor, cut.trail, null, null);
    c.save();
    c.globalAlpha = Math.min(1, k * 1.6);
    const piece = Math.max(L.cw, L.ch) * 1.1;
    let seed = 31;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[i + 1]!;
      const len = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.round(len / piece));
      for (let j = 0; j < n; j++) {
        seed++;
        const f0 = (j + 0.12) / n;
        const f1 = (j + 0.82) / n;
        const mx = ax + (bx - ax) * (f0 + f1) / 2;
        const my = ay + (by - ay) * (f0 + f1) / 2;
        const dist = Math.hypot(mx - cx, my - cy) / Math.max(L.cw, L.ch);
        const kick = Math.max(0, 3.2 - dist * 0.25) * L.cw * 0.35 * (0.4 + 0.6 * (1 - k));
        const ang = (hash(seed, 1) - 0.5) * 1.1 * (1 - k * 0.5);
        const ox = (hash(seed, 2) - 0.5) * kick + (mx - cx) * 0.04;
        const oy = (hash(seed, 3) - 0.2) * kick + L.ch * 0.15 * Math.min(1, dist / 10) * (1 - k);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const rot = (x: number, y: number): [number, number] => [mx + ox + (x - mx) * ca - (y - my) * sa, my + oy + (x - mx) * sa + (y - my) * ca];
        const [x0, y0] = rot(ax + (bx - ax) * f0, ay + (by - ay) * f0);
        const [x1, y1] = rot(ax + (bx - ax) * f1, ay + (by - ay) * f1);
        const nearCut = dist < 4;
        c.strokeStyle = nearCut ? RED_PALE : "#8A5560";
        c.lineWidth = nearCut ? 3.4 : 2.6;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
      }
    }
    const cw = Math.max(L.cw, L.ch);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, cw * 2.8);
    g.addColorStop(0, "rgba(255,77,106,0.5)");
    g.addColorStop(1, "rgba(255,77,106,0)");
    c.fillStyle = g;
    c.fillRect(cx - cw * 3, cy - cw * 3, cw * 6, cw * 6);
    starPath(c, cx, cy, cw * 2.1, cw * 0.5, 10, 0.1);
    c.fillStyle = "rgba(255,255,255,0.9)";
    c.fill();
    starPath(c, cx, cy, cw * 1.4, cw * 0.4, 10, 0.5);
    c.fillStyle = "#FF4D6A";
    c.fill();
    for (let i = 0; i < 14; i++) {
      const a = hash(i, 71) * TAU;
      const dd = cw * (1 + hash(i, 72) * 2.6) * (1.4 - k * 0.4);
      c.fillStyle = i % 3 ? "#FFD0D6" : "#FFFFFF";
      c.beginPath();
      c.arc(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, 1 + hash(i, 73) * 1.4, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  // 7. The sparks.
  for (let i = 0; i < s.plan.hazards.length; i++) {
    const h = s.plan.hazards[i]!;
    if (!divideHazardLive(h, s.tick)) continue;
    const p = divideHazardAt(h, s.tick);
    const q = divideHazardAt(h, Math.max(0, s.tick - 6));
    const [hx, hy] = divideToScreen(L, p.x, p.y);
    const [qx, qy] = divideToScreen(L, q.x, q.y);
    const dl = Math.hypot(hx - qx, hy - qy);
    const tail: [number, number] | null = dl > 0.5
      ? [(qx - hx) / dl, (qy - hy) / dl] : null;
    const tailOn = (s.level ?? "normal") !== "easy";
    const near = pops.find((pp) => pp.k === 3 && pp.v === i && tc - pp.t < 70);
    if (near && !ended) {
      c.save();
      c.strokeStyle = RED;
      c.lineWidth = 1.8;
      c.setLineDash([3, 4]);
      c.beginPath();
      c.arc(hx, hy, Math.min(L.cw, L.ch) * 1.5, 0, TAU);
      c.stroke();
      c.restore();
    }
    drawPlasma(c, L, hx, hy, tc, i, fizzled, low, tailOn && !fizzled ? tail : null);
  }
  // 8. The claim front itself, over everything on the land.
  if (F) drawFrontTop(c, L, F, tc, low);
  // 9. Your spark.
  const lossNow = ended && !won;
  drawYou(c, L, sx, sy, tc, Boolean(lossNow), still);
  // 10. The finishes' light.
  if (ended && !reveal) {
    if (won) {
      const k = clamp01(age / 700);
      if (!low && open) {
        const p = plate(`divide-bev:gold:${key}`, L.w, L.h, (g) => paintBevels(g, L, "255,222,150"));
        if (p) {
          c.save();
          c.clip(open);
          c.globalCompositeOperation = "lighter";
          c.globalAlpha = 0.35 * k;
          (c as CanvasRenderingContext2D).drawImage(p as CanvasImageSource, 0, 0, L.w, L.h);
          c.restore();
        }
      }
      const g = c.createRadialGradient(L.w / 2, L.h / 2, Math.min(L.w, L.h) * 0.3, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.7);
      g.addColorStop(0, "rgba(255,233,168,0)");
      g.addColorStop(1, `rgba(255,233,168,${(0.28 * k).toFixed(3)})`);
      c.fillStyle = g;
      c.fillRect(0, 0, L.w, L.h);
    } else {
      const k = clamp01(age / 600);
      // The board browns out: the gold and glass drained of colour, then darkened towards mauve.
      lossWash(c, L.w, L.h, k);
      if (!low && open) {
        const p = plate(`divide-bev:red:${key}`, L.w, L.h, (g) => paintBevels(g, L, "255,70,90"));
        if (p) {
          c.save();
          c.clip(open);
          c.globalCompositeOperation = "lighter";
          c.globalAlpha = 0.18 * k;
          (c as CanvasRenderingContext2D).drawImage(p as CanvasImageSource, 0, 0, L.w, L.h);
          c.restore();
        }
      }
      const g = c.createRadialGradient(L.w / 2, L.h / 2, Math.min(L.w, L.h) * 0.2, L.w / 2, L.h / 2, Math.max(L.w, L.h) * 0.75);
      g.addColorStop(0, "rgba(255,31,61,0.06)");
      g.addColorStop(1, `rgba(255,31,61,${(0.22 * k).toFixed(3)})`);
      c.fillStyle = g;
      c.fillRect(0, 0, L.w, L.h);
    }
  }
  // 11. The frame (on a loss, browned out with the board); divideRev 2 has none.
  const thin = L.g !== DIVIDE_GRID;
  if (!thin) drawFrame(c, L, ended && !reveal ? (won ? 1 : 2) : 0);
  if (ended && !won && !reveal) {
    if (!thin) {
      c.save();
      c.beginPath();
      c.rect(0, 0, L.w, L.h);
      c.rect(L.f, L.f, L.w - 2 * L.f, L.h - 2 * L.f);
      c.clip("evenodd");
      lossWash(c, L.w, L.h, clamp01(age / 600));
      c.restore();
    }
    c.strokeStyle = `rgba(255,110,130,${(0.85 * clamp01(age / 600)).toFixed(3)})`;
    c.lineWidth = 2;
    c.strokeRect(1, 1, L.w - 2, L.h - 2);
  }
  if (reveal) {
    c.restore();
    return;
  }
  // 12. Juice words (dark halo so they read over the gold), each set clear of the words already placed this frame.
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const clear = (text: string, x: number, y: number, size: number): number => {
    const w = text.length * size * 0.62;
    const h = size * 1.15;
    let ty = y;
    for (let tries = 0; tries < 8; tries++) {
      const hit = placed.find((b) => Math.abs(b.x - x) < (b.w + w) / 2 && Math.abs(b.y - ty) < (b.h + h) / 2);
      if (!hit) break;
      ty = hit.y + (hit.h + h) / 2 + 2;
    }
    ty = Math.min(ty, L.h - L.f - h);
    placed.push({ x, y: ty, w, h });
    return ty;
  };
  for (const p of pops) {
    const a = tc - p.t;
    const [px, py] = markAt(L, p);
    if (p.k === 1 && a < 100) {
      const cl = s.loops.find((lp) => lp.t === p.t);
      const mx = cl ? boxX(L, cl) : px;
      const my = cl ? boxY(L, cl) : py;
      const rise = ease(a / 100) * L.ch * 3;
      const alpha = a < 80 ? 1 : 1 - (a - 80) / 20;
      const chainPop = pops.find((q) => q.k === 5 && q.t === p.t);
      // Clear of the pills and the chain meter (the top 2 rows and the meter under them).
      const top = L.top + 30 + (chainPop ? 34 : 0) + 16;
      const word = `+${share(p.v, L.g.field)}%`;
      const wx = clamp(mx, 60, L.w - 60);
      const ty = chainPop
        ? clear(`Chain ×${chainPop.v}`, wx, clamp(my - rise, top, L.h - L.ch * 3) - 34, 22) + 34
        : clear(word, wx, clamp(my - rise, top, L.h - L.ch * 3), 28);
      if (chainPop) clear(word, wx, ty, 28);
      haloText(c, word, wx, ty, 28, "#FFF1C4", alpha);
      if (chainPop) haloText(c, `Chain ×${chainPop.v}`, wx, ty - 34, 22, CY_PALE, alpha);
      const why = cl ? divideLoopWord(s, cl) : "";
      if (why) {
        const nx = clamp(mx, 84, L.w - 84);
        haloText(c, why, nx, clear(why, nx, ty + 25, 14), 14, cl!.chain ? CY_PALE : INK, alpha);
      }
    }
    if (p.k === 7 && a < 60 && !ended && s.trail.length) {
      const wx = clamp(px, 40, L.w - 40);
      haloText(c, "Deep", wx, clear("Deep", wx, overSpark(L, py), 20), 20, CY_PALE, a < 45 ? 1 : 1 - (a - 45) / 15);
    }
    if (p.k === 3 && a < 70 && !ended) {
      const wx = clamp(px, 50, L.w - 50);
      haloText(c, "Close!", wx, clear("Close!", wx, overSpark(L, py), 24), 24, WARN, a < 55 ? 1 : 1 - (a - 55) / 15);
    }
    if (p.k === 6 && a < 90 && !ended) {
      haloText(c, "Target reached", L.w / 2, clear("Target reached", L.w / 2, L.top + L.ch * 4, 20), 20, GOLD2, a < 70 ? 1 : 1 - (a - 70) / 20);
    }
  }
  if (s.cut && cutAge < 150) {
    const cut = s.cut;
    const [cx, cy] = markAt(L, cut);
    const al = cutAge < 120 ? 1 : 1 - (cutAge - 120) / 30;
    haloText(c, "Trail cut", clamp(cx, 60, L.w - 60), Math.max(L.top + L.ch * 2, cy - Math.max(L.cw, L.ch) * 3), 20, "#FFD0D6", al);
    const stake = divideStake(s.owned, cut.trail, headingOfTrail(cut.anchor, cut.trail, L.g.cols), s.plan.hazards, cut.t, s.claimHash, L.g);
    if (stake) chip(c, L, `Cut: −${stake.pct}% lost`, boxX(L, stake.box), clamp(boxY(L, stake.box) + L.ch * 4, L.top + L.ch * 3, L.h - L.f - L.ch * 2), RED_PALE, al);
    haloText(c, "−1 life", L.w - L.f - 74, L.top + 18, 16, RED_PALE, al);
  }
  // 13. The start: the hint and Expert's warning.
  if (!s.acted && !ended) {
    const len = L.ch * 7;
    c.save();
    c.strokeStyle = "rgba(246,226,171,0.9)";
    c.lineWidth = 3;
    c.lineCap = "round";
    c.setLineDash([2, 8]);
    c.beginPath();
    c.moveTo(sx, sy - Math.min(L.cw, L.ch) * 1.8);
    c.lineTo(sx, sy - len);
    c.stroke();
    c.setLineDash([]);
    c.lineWidth = 3.4;
    c.strokeStyle = GOLD2;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(sx - L.cw * 0.8, sy - len + L.cw * 0.9);
    c.lineTo(sx, sy - len);
    c.lineTo(sx + L.cw * 0.8, sy - len + L.cw * 0.9);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,0.14)";
    c.strokeStyle = "rgba(255,255,255,0.7)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(sx, sy - len * 0.45, L.cw * 1.15, 0, TAU);
    c.fill();
    c.stroke();
    const cy = sy - len - 52;
    c.font = `800 17px ${FONT}`;
    const t1 = "Swipe to steer";
    const t2 = "Swipe anywhere: your thumb rests on the strip";
    const sub = Math.min(13, Math.max(10, (L.w - L.f * 2 - 44) / 25));
    c.font = `600 ${sub}px ${FONT}`;
    const w2 = c.measureText(t2).width;
    const bw = Math.min(L.w - L.f * 2 - 12, Math.max(170, w2 + 28));
    rrect(c, L.w / 2 - bw / 2, cy - 24, bw, 48, 14);
    c.fillStyle = "rgba(4,6,12,0.74)";
    c.fill();
    c.strokeStyle = "rgba(246,226,171,0.5)";
    c.lineWidth = 1;
    c.stroke();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `800 17px ${FONT}`;
    c.fillStyle = GOLD2;
    c.fillText(t1, L.w / 2, cy - 9);
    c.font = `600 ${sub}px ${FONT}`;
    c.fillStyle = INK_2;
    c.fillText(t2, L.w / 2, cy + 11);
    if (s.plan.hazards.some((h) => h.k === DIVIDE_PATROL)) {
      c.font = `700 13px ${FONT}`;
      const pt = "Edge patrol in the last 15 s";
      const pw = c.measureText(pt).width + 22;
      const py = L.h - L.f - L.ch * 2 - 26;
      rrect(c, L.x0 + 6, py, pw, 24, 12);
      c.fillStyle = "rgba(4,6,12,0.72)";
      c.fill();
      c.strokeStyle = "rgba(255,120,60,0.7)";
      c.stroke();
      c.fillStyle = WARN;
      c.textAlign = "left";
      c.fillText(pt, L.x0 + 17, py + 12.5);
    }
    c.restore();
  }
  // 14. The HUD and chain meter.
  const lostAge = s.cut ? tc - s.cut.t : -1;
  drawHud(c, L, s, (lostAge >= 0 && lostAge < 150) || (ended === 2) ? 1 : -1);
  drawChain(c, L, s, tc);
  // 15. The finish card.
  if (ended) drawCard(c, L, s, won, age);
  c.restore();
}

function drawCard(c: Ctx, L: DivideLayout, s: DivideState, won: boolean, age: number): void {
  const k = clamp01((age - (won ? DIVIDE_WIN_CARD_MS : DIVIDE_LOSS_CARD_MS)) / 220);
  if (k <= 0) return;
  const pct = dividePct(s.land, L.g.field);
  const title = won ? "Target reached" : s.ended === 2 ? "Out of lives" : "Run banked";
  const sub = won
    ? `${pct}% claimed, ${s.cuts ? `${s.cuts} cut${s.cuts === 1 ? "" : "s"}` : "no cuts"}`
    : s.ended === 2
      ? `Third cut at ${pct}% claimed`
      : `${pct}% claimed of ${s.lv.target}%`;
  const score = String(divideScore(s));
  const w = Math.min(L.w - L.f * 2 - 40, 300);
  const h = 62;
  const x = L.w / 2 - w / 2;
  const y = L.top + L.ch * (won ? 20 : 6);
  c.save();
  c.globalAlpha = k;
  rrect(c, x, y, w, h, 16);
  c.fillStyle = "rgba(10,12,20,0.88)";
  c.fill();
  c.strokeStyle = won ? "rgba(246,226,171,0.4)" : "rgba(255,138,150,0.35)";
  c.lineWidth = 1;
  c.stroke();
  const ix = x + 30;
  const iy = y + h / 2;
  c.fillStyle = won ? "#22C55E" : "#B83A4B";
  c.beginPath();
  c.arc(ix, iy, 15, 0, TAU);
  c.fill();
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = 2.6;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  if (won) {
    c.moveTo(ix - 6, iy);
    c.lineTo(ix - 1.5, iy + 4.5);
    c.lineTo(ix + 6.5, iy - 4.5);
  } else {
    c.moveTo(ix - 5, iy - 5);
    c.lineTo(ix + 5, iy + 5);
    c.moveTo(ix + 5, iy - 5);
    c.lineTo(ix - 5, iy + 5);
  }
  c.stroke();
  c.textBaseline = "middle";
  c.textAlign = "right";
  c.font = `900 34px ${FONT}`;
  c.fillStyle = PALE;
  c.fillText(score, x + w - 18, iy + 1);
  const sw = c.measureText(score).width;
  const room = w - 18 - sw - 12 - 54;
  c.textAlign = "left";
  let fs = 20;
  c.font = `800 ${fs}px ${FONT}`;
  while (fs > 12 && c.measureText(title).width > room) c.font = `800 ${--fs}px ${FONT}`;
  c.fillStyle = INK;
  c.fillText(title, x + 54, iy - 9);
  let fs2 = 13;
  c.font = `600 ${fs2}px ${FONT}`;
  while (fs2 > 10 && c.measureText(sub).width > room) c.font = `600 ${--fs2}px ${FONT}`;
  c.fillStyle = INK_2;
  c.fillText(sub, x + 54, iy + 12);
  c.restore();
}

/* ================================ Shared effects, the art game ================================ */

/**
 * The Divide's entry in the shared arcade effects layer (presentation only). The renderer draws all of its own juice and
 * finishes to the signed mockup, so it declares no shared success events; its miss (cut trails) is wired to the shared
 * miss effect (the faint red edge pulse), as every active arcade game's is. It draws at the canvas's own size, the world
 * stretched onto it per axis as the board is ("stretch").
 */
export const DIVIDE_FX: ArcadeFxSpec<DivideState> = {
  game: "divide",
  world: "space",
  width: divideWorldAt(DIVIDE_REV_DEEP).w,
  height: divideWorldAt(DIVIDE_REV_DEEP).h,
  fit: "stretch",
  shake: false,
  edgeGlow: false,
  events: [],
  misses: [{ count: (s) => s.cuts }],
};

/** A stored divideRev 1 round, on its own board. */
const DIVIDE_FX_V1: ArcadeFxSpec<DivideState> = { ...DIVIDE_FX, width: DIVIDE_WORLD_W, height: DIVIDE_WORLD_H };

/** The sim game with this art (what the stage and stills draw), through the shared miss effect. */
export function divideArtGame(level?: Level | null, rev: number = DIVIDE_REV): ArcadeGame<DivideState, ArcadeInputEvent | null> {
  return { ...divideGameFor(level, rev), draw: withArcadeFx(rev >= DIVIDE_REV_DEEP ? DIVIDE_FX : DIVIDE_FX_V1, (ctx, s, size) => drawDivide(ctx, s, size)) };
}


/* ================================ The play screen's scene ================================ */

/**
 * The scene round the board on the arcade play screen (ArcadeArenaSlot `scene`; display only, painted once per size and
 * per scene key, never per frame): the night runs on from the frame with faint ghost circuitry, a soft warm glow under
 * the frame's foot, and a gold or red tint once the run is won or lost. World units; no play objects.
 */
export function divideScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, state?: DivideState): void {
  // No state is a stage before its first frame: today's rounds.
  if (!state || state.rev >= DIVIDE_REV_DEEP) return divide2Scene(ctx, view);
  const c = ctx;
  const foot = view.worldH;
  const x0 = view.left;
  const x1 = view.right;
  const y0 = Math.min(0, view.boxTop ?? view.top);
  const y1 = Math.max(foot, view.bottom);
  c.save();
  c.fillStyle = DIVIDE_BG;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Ghost circuitry: seeded right-angle runs on a 24-unit grid (the board's own cell), faint blue.
  c.strokeStyle = "rgba(70,110,190,0.16)";
  c.lineWidth = 1.4;
  c.lineCap = "round";
  const cols = Math.ceil((x1 - x0) / DIVIDE_CELL) + 2;
  const rows = Math.ceil((y1 - y0) / DIVIDE_CELL) + 2;
  for (let i = 0; i < Math.ceil((cols * rows) / 14); i++) {
    let cx = Math.floor(hash(i, 71) * cols);
    let cy = Math.floor(hash(i, 72) * rows);
    c.beginPath();
    c.moveTo(x0 + cx * DIVIDE_CELL, y0 + cy * DIVIDE_CELL);
    for (let k = 0; k < 3; k++) {
      if (hash(i, 80 + k) < 0.5) cx += hash(i, 90 + k) < 0.5 ? -1 : 1;
      else cy += hash(i, 100 + k) < 0.5 ? -1 : 1;
      c.lineTo(x0 + cx * DIVIDE_CELL, y0 + cy * DIVIDE_CELL);
    }
    c.stroke();
  }
  // A soft warm glow under the frame's foot, fading into the night.
  if (view.bottom > foot + 1) {
    const g = c.createLinearGradient(0, foot, 0, Math.min(view.bottom, foot + 90));
    g.addColorStop(0, "rgba(226,192,122,0.16)");
    g.addColorStop(1, "rgba(226,192,122,0)");
    c.fillStyle = g;
    c.fillRect(x0, foot - 2, x1 - x0, Math.min(view.bottom, foot + 90) - foot + 2);
  }
  if (state?.ended) {
    c.fillStyle = divideWon(state) ? "rgba(226,192,122,0.08)" : "rgba(255,31,61,0.07)";
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  c.restore();
}

/** The scene's key: it repaints only when the run ends (won or lost). */
export function divideSceneKey(s: DivideState): number {
  if (s.rev >= DIVIDE_REV_DEEP) return 0;
  return s.ended ? (divideWon(s) ? 1 : 2) : 0;
}

/* ================================ The reveal's board ================================ */

/** The reveal's colours (the legend in the DOM reads them from here). */
export const DIVIDE_RUN_COLOURS = { loop: PALE, near: WARN, cut: RED, land: GOLD, open: "#101626" } as const;

/** What the reveal's board needs (src/lib/duel/divide.ts `divideRunSummary` gives it). */
export interface DivideRunPictureData {
  state: DivideState;
  nearMarks: readonly { tick: number; x: number; y: number }[];
  cutMarks: readonly { tick: number; x: number; y: number }[];
}

/**
 * The finished board (the #745 B reveal): the land as it ended, every loop in the order it closed as a dashed box with
 * its number and, where there is room, its gain; near misses ringed "Close!", cuts marked red. Display only.
 */
export function drawDivideRunPicture(ctx: CanvasRenderingContext2D, d: DivideRunPictureData, size: CanvasSize): void {
  const s = d.state;
  drawDivide(ctx, s, size, { reveal: true });
  const L = divideLayout(size, s.rev);
  const c = ctx;
  c.save();
  s.loops.forEach((lp) => {
    const x0 = colX(L, lp.c0);
    const y0 = rowY(L, lp.r0);
    const x1 = colX(L, lp.c1 + 1);
    const y1 = rowY(L, lp.r1 + 1);
    c.save();
    c.globalAlpha = 0.8;
    c.strokeStyle = PALE;
    c.lineWidth = 1.6;
    c.setLineDash([5, 4]);
    rrect(c, x0 + 1.5, y0 + 1.5, x1 - x0 - 3, y1 - y0 - 3, 3);
    c.stroke();
    c.restore();
  });
  // The near misses' rings, under the loop numbers.
  for (const m of d.nearMarks) {
    const [x, y] = markAt(L, m);
    c.save();
    c.strokeStyle = WARN;
    c.lineWidth = 2;
    c.setLineDash([3, 3]);
    c.beginPath();
    c.arc(x, y, Math.max(L.cw, L.ch) * 1.3, 0, TAU);
    c.stroke();
    c.restore();
  }
  // Places taken (beacons, then loop numbers and gains), so a "Close!" is set beside them, not over them.
  const taken: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const cell of s.plan.beacons) taken.push({ x0: cellCx(L, cell) - 8, y0: cellCy(L, cell) - 8, x1: cellCx(L, cell) + 8, y1: cellCy(L, cell) + 8 });
  const free = (b: { x0: number; y0: number; x1: number; y1: number }) =>
    b.x0 >= L.f && b.x1 <= L.w - L.f && b.y0 >= L.f && b.y1 <= L.h - L.f && !taken.some((t) => b.x0 < t.x1 && b.x1 > t.x0 && b.y0 < t.y1 && b.y1 > t.y0);
  s.loops.forEach((lp, i) => {
    const x0 = colX(L, lp.c0);
    const y0 = rowY(L, lp.r0);
    const x1 = colX(L, lp.c1 + 1);
    const y1 = rowY(L, lp.r1 + 1);
    const big = y1 - y0 > 48 && x1 - x0 > 56;
    const cx = (x0 + x1) / 2;
    const r = clamp(Math.min(L.cw, L.ch) * 0.6, 8, 12);
    const mid = (y0 + y1) / 2 - (big ? 8 : 0);
    // On a short map two loops' middles can meet: the later number and its gain move clear of the earlier ones.
    const half = big ? Math.max(r, 16) : r;
    const clear = (y: number) => free({ x0: cx - half, x1: cx + half, y0: y - r - 1, y1: y + r + (big ? 15 : 1) });
    const cy = Array.from({ length: 25 }, (_, n) => mid + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 5).find(clear) ?? mid;
    c.fillStyle = NAVY;
    c.strokeStyle = GOLD2;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, r, 0, TAU);
    c.fill();
    c.stroke();
    c.font = `900 ${Math.max(10, Math.round(r * 1.15))}px ${FONT}`;
    c.fillStyle = GOLD2;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(i + 1), cx, cy + 0.5);
    taken.push({ x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r });
    if (big) {
      const gain = `+${share(lp.n, isDivide3(s) ? s.field : L.g.field)}%`;
      const gw = gain.length * 8;
      const box = { x0: cx - gw / 2, y0: cy + r + 2, x1: cx + gw / 2, y1: cy + r + 18 };
      if (!free(box)) return;
      haloText(c, gain, cx, cy + r + 10, 13, PALE, 1, 800);
      taken.push(box);
    }
  });
  let said = false;
  for (const m of d.nearMarks) {
    const [x, y] = markAt(L, m);
    const r = Math.max(L.cw, L.ch) * 1.3;
    c.save();
    c.font = `800 12px ${FONT}`;
    const tw = c.measureText("Close!").width;
    // Right of the ring, left, above, then below: the first spot clear of the labels already placed.
    const spots = [
      { x0: x + r + 4, y0: y - 8, x1: x + r + 4 + tw, y1: y + 8 },
      { x0: x - r - 4 - tw, y0: y - 8, x1: x - r - 4, y1: y + 8 },
      { x0: x - tw / 2, y0: y - r - 20, x1: x + tw / 2, y1: y - r - 4 },
      { x0: x - tw / 2, y0: y + r + 4, x1: x + tw / 2, y1: y + r + 20 },
    ];
    // None clear: the ring stands alone, as another near miss has already said the word (the first always says it).
    const spot = spots.find(free) ?? (said ? null : (spots.find((b) => b.x0 >= L.f && b.x1 <= L.w - L.f) ?? spots[0]!));
    if (!spot) {
      c.restore();
      continue;
    }
    said = true;
    taken.push(spot);
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.lineWidth = 3;
    c.strokeStyle = NAVY;
    c.strokeText("Close!", spot.x0, (spot.y0 + spot.y1) / 2);
    c.fillStyle = WARN;
    c.fillText("Close!", spot.x0, (spot.y0 + spot.y1) / 2);
    c.restore();
  }
  for (const m of d.cutMarks) {
    const [x, y] = markAt(L, m);
    const r = Math.min(L.cw, L.ch) * 0.7;
    c.save();
    c.strokeStyle = RED;
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - r, y - r);
    c.lineTo(x + r, y + r);
    c.moveTo(x + r, y - r);
    c.lineTo(x - r, y + r);
    c.stroke();
    c.restore();
  }
  c.restore();
}

/** The border land's cells (for checks): every cell of the two-cell ring. */
export function divideBorderCells(): number[] {
  const out: number[] = [];
  for (let r = 0; r < DIVIDE_ROWS; r++) for (let col = 0; col < DIVIDE_COLS; col++) if (divideIsBorder(col, r)) out.push(r * DIVIDE_COLS + col);
  return out;
}

export { DIVIDE_BORDER, divideCentre, divideTargetCells };
