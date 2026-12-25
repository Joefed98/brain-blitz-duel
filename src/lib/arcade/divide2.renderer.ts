/**
 * The Divide as Joe signed it (the December 2026 looks build; docs/design/signed-dec-2026/divide/): divideRev 2's whole
 * picture and its finishes. divideRev 1's rounds keep divide.renderer.ts.
 *
 * A dark field inside a cyan rail whose light spills inwards; claimed land is blue tiles with a bright cyan edge; beacons
 * are gold coins, solid once they are yours; the live sparks are red plasma with the way they are about to go drawn thin
 * ahead of them. Your spark is white-gold. Its wire is cyan until the trip is deep enough for the chain, then white-gold;
 * the chain's window is the ring round it, with what the next deep loop would reach beside it.
 *
 * Every cell is drawn on `divideLayout`, so what is seen is what collides. Display only: read from the state and the round
 * end's moment, with every flicker a hash of the tick. Never imported by the sim or the server replay.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesOnCanvas, livesSlot } from "@/lib/gameFrame/placement";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { WIN_SCORE } from "@/lib/roundEnd/types";

import type { ArenaSceneView } from "./arenaScene.renderer";
import { reducedMotion } from "./art.renderer";
import {
  DIVIDE_CHAIN_CAP, DIVIDE_CHAIN_WINDOW, DIVIDE_DEEP, DIVIDE_LIVES, DIVIDE_PATROL, DIVIDE_SPARK_R, DIVIDE_CELL, divideCellX, divideCellY, divideHazardAt, divideHazardLive,
  dividePct, divideScore, type DivideHazard, type DivideState,
} from "./divide";
import { divideCellRect, divideToScreen, divideLayout, type DivideLayout } from "./divide.renderer";
import type { CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import {
  additive, boltMark, boltPath, clamp, clamp01, drawSprite, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, pulse as hump, radial, rgba, ringPath, rrect, shards, span,
  strokeLight, TAU, trace, type Ctx, type Point, type Rgb,
} from "./joulzArt.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";

export const DIVIDE_FINISH_WIN_MS = 3600;
export const DIVIDE_FINISH_LOSS_MS = 3400;

const CYAN: Rgb = [34, 226, 245];
const GOLD: Rgb = [255, 196, 84];
const RED: Rgb = [255, 34, 74];
const NIGHT = "#04060C";
const EDGE = "#38E8F6";
const EDGE_GOLD = "#FFEBB4";
/** A new claim fills from the cell the loop closed on (display only: the land is yours at once). */
const FILL_TICKS = 28;
const CUT_TICKS = 66;

export type Divide2End = "win" | "cut" | "time";
export function divide2End(s: DivideState): Divide2End {
  return divideScore(s) >= WIN_SCORE ? "win" : s.ended === 2 ? "cut" : "time";
}
export function divide2HoldMs(s: DivideState): number {
  return s.ended ? (divide2End(s) === "win" ? DIVIDE_FINISH_WIN_MS : DIVIDE_FINISH_LOSS_MS) : 0;
}

/* ============================== The field ============================== */

function paintNight(c: Ctx, w: number, h: number): void {
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, w, h);
}
/** How far the bottom rail's light falls away on each side of the field's foot, CSS px. */
const FOOT_GLOW = 16;
/** The play screen round the field (static): night, with the bottom rail's light running on under the field's foot. */
const night = worldContinuedScene("divide2-night:496x832", (c) => paintNight(c, 496, 832));
export function divide2Scene(ctx: Ctx, view: ArenaSceneView): void {
  night(ctx, view);
  // A phone's board is as wide as the screen and ends FOOT_GLOW above its bottom, however tall it is drawn; anywhere else
  // (a computer's arena) the board stands on plain night.
  const reach = FOOT_GLOW / (view.scale || 1);
  const y = view.bottom - reach;
  if (view.right - view.left > view.worldW * 1.02 || y < view.worldH * 0.6) return;
  ctx.save();
  ctx.fillStyle = linear(ctx, 0, y, 0, y + reach, [[0, "rgb(66,226,240)"], [0.12, "rgb(62,214,229)"], [0.45, "rgb(26,118,134)"], [0.8, "rgb(8,38,50)"], [1, "rgb(5,20,29)"]]);
  ctx.fillRect(view.left, y, view.right - view.left, view.bottom - y);
  ctx.restore();
}

function paintField(c: Ctx, L: DivideLayout): void {
  paintNight(c, L.w, L.h);
  c.fillStyle = radial(c, L.w / 2, L.h * 0.45, 10, Math.max(L.w, L.h) * 0.6, [[0, "rgba(16,26,40,0.55)"], [1, "rgba(6,10,18,0)"]]);
  c.fillRect(0, 0, L.w, L.h);
  c.strokeStyle = "rgba(48,80,120,0.2)";
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i <= L.g.cols - 2; i++) {
    c.moveTo(L.tx + i * L.cw, 0);
    c.lineTo(L.tx + i * L.cw, L.h);
  }
  for (let j = 0; j <= L.g.rows - 2; j++) {
    c.moveTo(0, L.ty + j * L.ch);
    c.lineTo(L.w, L.ty + j * L.ch);
  }
  c.stroke();
}

/** The whole field tiled, blue or gold; the land shows it through its own cells. */
function paintTiles(c: Ctx, L: DivideLayout, gold: boolean): void {
  c.fillStyle = gold ? "#80592A" : "#072230";
  c.fillRect(0, 0, L.w, L.h);
  for (let r = 0; r < L.g.rows; r++)
    for (let col = 0; col < L.g.cols; col++) {
      const b = divideCellRect(L, r * L.g.cols + col);
      const x = b.x + 0.55;
      const y = b.y + 0.55;
      const w = b.w - 1.1;
      const h = b.h - 1.1;
      if (w <= 0 || h <= 0) continue;
      const v = hash(col, r) * 0.1;
      c.globalAlpha = 0.9 + v;
      c.fillStyle = gold
        ? linear(c, x, y, x, y + h, [[0, "#E2A450"], [0.5, "#D29042"], [1, "#BE7C34"]])
        : linear(c, x, y, x, y + h, [[0, "#1F7391"], [0.5, "#165D7B"], [1, "#0F4964"]]);
      c.fillRect(x, y, w, h);
      c.globalAlpha = 1;
      c.fillStyle = gold ? "rgba(255,226,158,0.7)" : "rgba(110,190,214,0.4)";
      c.fillRect(x, y, w, 1);
      c.fillStyle = gold ? "rgba(255,222,150,0.4)" : "rgba(90,170,196,0.24)";
      c.fillRect(x, y, 1, h);
      c.fillStyle = gold ? "rgba(84,50,14,0.42)" : "rgba(2,14,22,0.45)";
      c.fillRect(x, y + h - 1.4, w, 1.4);
      c.fillRect(x + w - 1.2, y, 1.2, h);
    }
  // Slow light over the slab, so a big claim is not one flat sheet.
  c.fillStyle = linear(c, 0, 0, L.w, L.h, gold ? [[0, "rgba(255,210,120,0.16)"], [0.45, "rgba(60,34,6,0.2)"], [0.7, "rgba(255,206,120,0.14)"], [1, "rgba(80,48,10,0.16)"]] : [[0, "rgba(60,190,220,0.1)"], [0.55, "rgba(0,12,20,0.5)"], [1, "rgba(20,110,140,0.08)"]]);
  c.fillRect(0, 0, L.w, L.h);
}

/** The rail's light: it spills in from all four sides, over the field and the land alike. */
function paintRailLight(c: Ctx, L: DivideLayout): void {
  const reach = clamp(L.w * 0.115, 30, 48);
  const stops = [[0, "rgba(64,240,254,0.86)"], [0.05, "rgba(54,220,238,0.66)"], [0.17, "rgba(46,206,226,0.42)"], [0.4, "rgba(34,170,194,0.2)"], [0.72, "rgba(28,140,166,0.06)"], [1, "rgba(24,120,150,0)"]] as const;
  c.fillStyle = linear(c, 0, 0, reach, 0, stops);
  c.fillRect(0, 0, reach, L.h);
  c.fillStyle = linear(c, L.w, 0, L.w - reach, 0, stops);
  c.fillRect(L.w - reach, 0, reach, L.h);
  c.fillStyle = linear(c, 0, 0, 0, reach * 0.8, stops);
  c.fillRect(0, 0, L.w, reach * 0.8);
  paintFootLight(c, L);
}
/** The foot of the rail is one soft tube of light, half of it on the screen below (divide2Scene). */
function paintFootLight(c: Ctx, L: DivideLayout): void {
  const reach = clamp(L.w * 0.115, 30, 48);
  c.fillStyle = linear(c, 0, L.h, 0, L.h - reach * 0.8, [[0, "rgba(66,230,244,0.92)"], [0.08, "rgba(62,218,234,0.86)"], [0.3, "rgba(46,190,210,0.42)"], [0.55, "rgba(34,160,184,0.14)"], [1, "rgba(24,120,150,0)"]]);
  c.fillRect(0, L.h - reach * 0.8, L.w, reach * 0.8);
}

/* ============================== Land ============================== */

type Has = (cell: number) => boolean;

/** Row runs of the cells `on` names, as rectangles on the current path. */
function cellsPath(c: Ctx, L: DivideLayout, on: Has): void {
  const { cols, rows } = L.g;
  c.beginPath();
  for (let r = 0; r < rows; r++) {
    let from = -1;
    for (let col = 0; col <= cols; col++) {
      const yes = col < cols && on(r * cols + col);
      if (yes && from < 0) from = col;
      if (!yes && from >= 0) {
        const a = divideCellRect(L, r * cols + from);
        const b = divideCellRect(L, r * cols + col - 1);
        c.rect(a.x, a.y, b.x + b.w - a.x, a.h);
        from = -1;
      }
    }
  }
}

/** The line between land and open ground, joined into long runs. */
function edgePath(c: Ctx, L: DivideLayout, on: Has): void {
  const { cols, rows } = L.g;
  c.beginPath();
  for (let r = 1; r < rows; r++) {
    let from = -1;
    for (let col = 0; col <= cols; col++) {
      const cell = r * cols + col;
      const yes = col < cols && on(cell) !== on(cell - cols);
      if (yes && from < 0) from = col;
      if (!yes && from >= 0) {
        const a = divideCellRect(L, r * cols + from);
        const b = divideCellRect(L, r * cols + col - 1);
        c.moveTo(a.x, a.y);
        c.lineTo(b.x + b.w, a.y);
        from = -1;
      }
    }
  }
  for (let col = 1; col < cols; col++) {
    let from = -1;
    for (let r = 0; r <= rows; r++) {
      const cell = r * cols + col;
      const yes = r < rows && on(cell) !== on(cell - 1);
      if (yes && from < 0) from = r;
      if (!yes && from >= 0) {
        const a = divideCellRect(L, from * cols + col);
        const b = divideCellRect(L, (r - 1) * cols + col);
        c.moveTo(a.x, a.y);
        c.lineTo(a.x, b.y + b.h);
        from = -1;
      }
    }
  }
}

/** The path on the canvas as a crisp line with light that falls off softly either side. */
function softLine(c: Ctx, rgb: Rgb, core: string, width: number, reach: number, low: boolean): void {
  c.lineCap = "butt";
  c.lineJoin = "miter";
  const steps = low ? 2 : 6;
  for (let i = steps; i >= 1; i--) {
    c.strokeStyle = rgba(rgb, low ? 0.16 : 0.075);
    c.lineWidth = width + 2 * reach * (i / steps) ** 1.5;
    c.stroke();
  }
  c.strokeStyle = core;
  c.lineWidth = width;
  c.stroke();
}

/** The land's skyline: from the left wall to the right, the top of the ground that stands on the foot of the field. */
function skyline(L: DivideLayout, on: Has): Point[] {
  const { cols, rows } = L.g;
  const out: Point[] = [];
  for (let col = 0; col < cols; col++) {
    let r = rows - 1;
    while (r > 0 && on((r - 1) * cols + col)) r--;
    const b = divideCellRect(L, r * cols + col);
    if (!r) continue;
    out.push([b.x, b.y], [b.x + b.w, b.y]);
  }
  return out;
}

/* ============================== The pieces ============================== */

const cellAt = (L: DivideLayout, cell: number): Point => divideToScreen(L, divideCellX(L.g, cell), divideCellY(L.g, cell));

/** A gold coin with the bolt on it: hollow and ringed while it is out, solid once it is held. */
function beacon(c: Ctx, L: DivideLayout, x: number, y: number, held: boolean, t: number, hot: number, won = 0): void {
  const r = Math.min(L.cw, L.ch) * 0.94;
  if (held) {
    hot *= 1 - won;
    // On the won board's gold the coin stands in its own pale light.
    if (won > 0) {
      c.fillStyle = radial(c, x, y, 0, r * 2.1, [[0, `rgba(255,247,190,${won.toFixed(3)})`], [0.5, `rgba(255,238,140,${(0.95 * won).toFixed(3)})`], [0.7, `rgba(255,226,120,${(0.5 * won).toFixed(3)})`], [1, "rgba(255,214,110,0)"]]);
      c.fillRect(x - r * 2.1, y - r * 2.1, r * 4.2, r * 4.2);
    }
    glow(c, x, y, r * (2 + hot), GOLD, (0.62 + 0.38 * hot) * (1 - won));
    drawSprite(c, `divide2-coin:${r.toFixed(1)}`, x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4, (g) => {
      const m = r + 2;
      g.fillStyle = linear(g, m, m - r, m, m + r, [[0, "#FFE2A0"], [0.35, "#F6C06A"], [1, "#E29C48"]]);
      g.beginPath();
      g.arc(m, m, r, 0, TAU);
      g.fill();
      g.strokeStyle = "#FFEDB8";
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(m, m, r - 0.9, 0, TAU);
      g.stroke();
      boltMark(g, m, m, r * 1.24);
      g.fillStyle = "#FFF9EC";
      g.fill();
    });
    if (hot > 0) {
      glow(c, x, y, r * (1.5 + 0.5 * hot), GOLD, hot);
      c.fillStyle = `rgba(255,250,226,${(0.32 * hot).toFixed(3)})`;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    return;
  }
  const beat = 0.5 + 0.5 * Math.sin(t / 26 + x);
  glow(c, x, y, r * 2.8, GOLD, 0.34 + 0.12 * beat);
  drawSprite(c, `divide2-lamp:${r.toFixed(1)}`, x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4, (g) => {
    const m = r * 1.7;
    g.fillStyle = radial(g, m, m, 1, r, [[0, "#6E5426"], [0.7, "#4A3614"], [1, "#2E210C"]]);
    g.beginPath();
    g.arc(m, m, r, 0, TAU);
    g.fill();
    g.strokeStyle = "#D49A45";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(m, m, r - 1, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(255,226,150,0.35)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(m, m, r - 2.6, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(216,166,84,0.62)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.arc(m, m, r * 1.56, 0, TAU);
    g.stroke();
    boltMark(g, m, m, r * 1.24);
    g.fillStyle = "#FFE79A";
    g.fill();
  });
}

/** A live spark: its core is the size it cuts at, its legs only light. */
function plasma(c: Ctx, L: DivideLayout, x: number, y: number, beat: number, seed: number, a: number, swell: number): void {
  const r = (DIVIDE_SPARK_R / DIVIDE_CELL) * Math.min(L.cw, L.ch) * 0.92;
  glow(c, x, y, r * 8, RED, 0.75 * a);
  glow(c, x, y, r * 4.6, RED, 0.95 * a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.lineJoin = "round";
  c.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * TAU + seed + (hash(beat, i + seed * 9) - 0.5) * 0.4;
    const far = r * (2.5 + 1.1 * hash(beat, i + 20)) * swell;
    trace(c, boltPath(x + Math.cos(ang) * r * 0.8, y + Math.sin(ang) * r * 0.8, x + Math.cos(ang) * far, y + Math.sin(ang) * far, far * 0.3, beat * 31 + i, r * 0.8));
    c.strokeStyle = rgba(RED, 0.55);
    c.lineWidth = 3.4;
    c.stroke();
    c.strokeStyle = "#FFD0DC";
    c.lineWidth = 1.5;
    c.stroke();
  }
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.globalAlpha = was;
}

/** Where a live spark is about to go: its own path for the next while, thin and fading. */
function heading(c: Ctx, L: DivideLayout, h: DivideHazard, tick: number, a: number): void {
  const pts: Point[] = [];
  for (let i = 8; i <= 44; i += 4) {
    const p = divideHazardAt(h, tick + i);
    pts.push(divideToScreen(L, p.x, p.y));
  }
  c.lineCap = "butt";
  c.lineJoin = "round";
  for (let i = 1; i < pts.length; i++) {
    c.strokeStyle = rgba([255, 60, 82], a * (0.9 - (i / pts.length) * 0.62));
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(...pts[i - 1]!);
    c.lineTo(...pts[i]!);
    c.stroke();
  }
}

/** The corners of a wire, so its light pools where it turns. */
function corners(pts: readonly Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    if (Math.abs(ax - bx) < 0.01 && Math.abs(ay - by) < 0.01) continue;
    const last = out[out.length - 1];
    const prev = out[out.length - 2];
    if (last && prev && ((Math.abs(prev[0] - last[0]) < 0.01 && Math.abs(last[0] - bx) < 0.01) || (Math.abs(prev[1] - last[1]) < 0.01 && Math.abs(last[1] - by) < 0.01))) out[out.length - 1] = [bx, by];
    else {
      if (!out.length) out.push([ax, ay]);
      out.push([bx, by]);
    }
  }
  return out;
}

function wirePts(L: DivideLayout, anchor: number, trail: readonly number[], end: Point | null): Point[] {
  const pts = [cellAt(L, anchor), ...trail.map((cell) => cellAt(L, cell))];
  if (end) pts.push(end);
  return corners(pts);
}

/** The open wire: cyan, or white-gold and restless once the trip is deep. */
function wire(c: Ctx, pts: readonly Point[], hot: number, beat: number, a: number): void {
  if (pts.length < 2 || a <= 0) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  if (hot < 1) {
    trace(c, pts);
    strokeLight(c, CYAN, "#E9FFFF", 3, 1 - hot, 7);
    pts.slice(0, -1).forEach(([x, y]) => {
      glow(c, x, y, 34, CYAN, 0.8 * (1 - hot));
      glow(c, x, y, 21, CYAN, 1 - hot);
    });
  }
  if (hot > 0) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1]!;
      const [bx, by] = pts[i]!;
      trace(c, boltPath(ax, ay, bx, by, 2.6, beat * 17 + i, 9));
      strokeLight(c, GOLD, "#FFF8E2", 3, hot, 7);
    }
    pts.slice(0, -1).forEach(([x, y]) => {
      glow(c, x, y, 17, GOLD, 0.8 * hot);
      glow(c, x, y, 8, [255, 255, 240], hot);
    });
  }
  c.globalAlpha = was;
}

/** Your spark: a white core in gold light with four thin points. */
function marker(c: Ctx, x: number, y: number, t: number, a: number, size = 1): void {
  if (a <= 0) return;
  const beat = 0.5 + 0.5 * Math.sin(t / 9);
  glow(c, x, y, 62 * size, [255, 206, 74], (0.5 + 0.1 * beat) * a);
  glow(c, x, y, 38 * size, [255, 196, 50], a);
  glow(c, x, y, 28 * size, [255, 210, 74], a);
  glow(c, x, y, 17 * size, [255, 228, 130], a);
  flare(c, x, y, 25 * size, 25 * size, 1.5 * size, "#FFFBEA", a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x, y, 7.4 * size, 0, TAU);
  c.fill();
  c.globalAlpha = was;
}

/** The chain's window round your spark, and what the next deep loop would reach. */
function chainRing(c: Ctx, L: DivideLayout, s: DivideState, x: number, y: number, t: number): void {
  if (!s.chain || s.ended) return;
  const left = clamp01((DIVIDE_CHAIN_WINDOW - (t - s.chainAt)) / DIVIDE_CHAIN_WINDOW);
  if (left <= 0) return;
  const r = 28;
  const late = left < 0.25 && Math.floor(t / 8) % 2 === 0;
  c.lineCap = "butt";
  c.lineWidth = 3;
  c.strokeStyle = "rgba(120,146,150,0.72)";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  c.strokeStyle = rgba(GOLD, 0.3);
  c.lineWidth = 7;
  c.stroke();
  c.strokeStyle = late ? "#FFFFFF" : "#FFEDB4";
  c.lineWidth = 3;
  c.stroke();
  const right = x + r + 22 < L.w - 6;
  c.font = `800 15px ${JZ_FONT}`;
  c.textAlign = right ? "left" : "right";
  c.textBaseline = "middle";
  const tx = right ? x + r + 1 : x - r - 1;
  const ty = Math.max(14, y - r - 6);
  c.lineJoin = "round";
  c.strokeStyle = "rgba(4,6,12,0.8)";
  c.lineWidth = 3;
  const words = `×${Math.min(DIVIDE_CHAIN_CAP, s.chain + 1)}`;
  c.strokeText(words, tx, ty);
  c.fillStyle = "#FFE3A0";
  c.fillText(words, tx, ty);
}

/* ============================== The readouts ============================== */

function plate(c: Ctx, x: number, y: number, w: number, h: number): void {
  rrect(c, x, y, w, h, h / 2);
  c.fillStyle = "rgba(7,16,26,0.92)";
  c.fill();
  c.strokeStyle = "#4A6E86";
  c.lineWidth = 1.2;
  c.stroke();
}

/** Three lives, top left; the land against its target, top centre. */
function readouts(c: Ctx, L: DivideLayout, s: DivideState, cutAge: number): void {
  const y = 7;
  const h = 26;
  // A small picture of the board (the intro) keeps both plates whole and apart.
  const fit = Math.min(1, L.w / 300);
  const w0 = L.w / fit;
  c.save();
  c.scale(fit, fit);
  const shown = livesOnCanvas(s.lives);
  if (shown) plate(c, 5, y, 17 * DIVIDE_LIVES + 13, h);
  for (let i = 0; shown && i < DIVIDE_LIVES; i++) {
    const { x } = livesSlot(i, { size: 16, gap: 1 });
    if (i < s.lives) {
      glow(c, x, y + h / 2, 9, CYAN, 0.9);
      c.fillStyle = "#C9FBFF";
      c.beginPath();
      c.arc(x, y + h / 2, 3.6, 0, TAU);
      c.fill();
      continue;
    }
    const fresh = i === s.lives ? clamp01(1 - cutAge / CUT_TICKS) : 0;
    if (fresh > 0) glow(c, x, y + h / 2, 14, RED, fresh);
    c.strokeStyle = "#D8344E";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y + h / 2, 3.4, 0, TAU);
    c.stroke();
  }
  const now = `${dividePct(s.land, L.g.field)}%`;
  const goal = `/ ${s.lv.target}%`;
  const big = `900 18px ${JZ_FONT}`;
  const small = `800 14px ${JZ_FONT}`;
  c.font = big;
  const a = c.measureText(now).width;
  c.font = small;
  const b = c.measureText(goal).width;
  const w = a + b + 5 + 26;
  const x = w0 / 2 - w / 2;
  plate(c, x, y, w, h);
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = big;
  c.fillStyle = "#FFFFFF";
  c.fillText(now, x + 13, y + h / 2 + 1);
  c.font = small;
  c.fillStyle = "#F0CB82";
  c.fillText(goal, x + 13 + a + 5, y + h / 2 + 1.5);
  c.restore();
}

/* ============================== A cut ============================== */

/** What a cut leaves: the wire burnt from where it was hit, the spark that hit it inside its ring, light on the ground. */
function cutMark(c: Ctx, L: DivideLayout, s: DivideState, age: number, t: number, low: boolean): void {
  const cut = s.cut;
  if (!cut || age < 0 || age >= CUT_TICKS) return;
  const k = age / CUT_TICKS;
  const a = 1 - easeOut(span(k, 0.45, 1));
  const x = (cut.x / DIVIDE_CELL) * L.cw;
  const y = (cut.y / DIVIDE_CELL) * L.ch;
  const beat = Math.floor(t / 4);
  const pts = wirePts(L, cut.anchor, cut.trail, null);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  const end = pts[pts.length - 1]!;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    trace(c, boltPath(ax, ay, bx, by, 4, beat * 13 + i, 8));
    const red = i >= pts.length - 1 || k > 0.3;
    strokeLight(c, red ? RED : GOLD, red ? "#FFC2D4" : "#FFF1C4", 2.6, 1, 6);
  }
  if (!low) {
    glow(c, x, y, 78, RED, 0.7);
    glow(c, end[0], end[1], 60, RED, 0.6);
  }
  trace(c, ringPath(end[0], end[1], 14, 4, beat));
  strokeLight(c, RED, "#FFDCE6", 1.6, 1, 4);
  const turn = t / 40;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.arc(x, y, 30, turn + (i * TAU) / 5, turn + (i * TAU) / 5 + 0.92);
    strokeLight(c, RED, "#FFE2EA", 2.4, 1, 5);
  }
  c.globalAlpha = was;
  shards(c, x, y, low ? 10 : 22, 96, k, 5, ["#FF6A8C", "#FFFFFF", "#FF2E58"], 0.8);
}

/* ============================== The finishes ============================== */

/** A slim star: a tall blade, a long thin line across and four fine rays. */
function spike(c: Ctx, x: number, y: number, across: number, down: number, core: string, a: number): void {
  if (a <= 0.01) return;
  glow(c, x, y, down * 0.34, [255, 255, 255], a);
  flare(c, x, y, across, 3.4, 4, core, a);
  flare(c, x, y, down * 0.2, down, 8, core, a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a * 0.7;
  c.strokeStyle = core;
  c.lineWidth = 0.9;
  c.beginPath();
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    c.moveTo(x, y);
    c.lineTo(x + dx * down * 0.42, y + dy * down * 0.42);
  }
  c.stroke();
  c.globalAlpha = was;
}

/** The win: gold runs out from your spark, each beacon you hold erupts, one bolt joins them and the board settles gold. */
function drawWinLight(c: Ctx, L: DivideLayout, s: DivideState, k: number, x: number, y: number, low: boolean): void {
  const beat = Math.floor(k * 90);
  // The bolts themselves strike anew six times a second, so no spot lights more than three (the photosensitive limit; Joe,
  // 25 Dec 2026); their fine branches keep the quick beat.
  const strike = Math.floor((k * DIVIDE_FINISH_WIN_MS) / 170);
  const held = s.plan.beacons.map((cell, i) => ({ at: cellAt(L, cell), held: Boolean((s.bmask >> i) & 1) })).filter((b) => b.held).map((b) => b.at).sort((a, b) => b[1] - a[1]);
  additive(c, true);
  held.forEach(([bx, by], i) => {
    const from = 0.08 + i * 0.09;
    const a = hump(k, from, from + 0.05, from + 0.36, from + 0.5);
    if (a <= 0) return;
    const up = Math.min(by - 6, L.h * 0.62);
    const wide = 26;
    c.fillStyle = linear(c, 0, by, 0, by - up, [[0, `rgba(255,226,140,${(0.5 * a).toFixed(3)})`], [1, "rgba(255,210,110,0)"]]);
    c.fillRect(bx - 11, by - up, 22, up);
    c.save();
    c.translate(bx, by);
    c.scale(1, Math.max(2, Math.min(4.6, up / 64)));
    glow(c, 0, 0, 50, [255, 206, 104], 0.6 * a);
    c.restore();
    for (let j = 0; j < (low ? 1 : 3); j++) {
      const side = j - 1;
      const climb = easeOut(span(k, from, from + 0.1));
      const path = boltPath(bx + side * 5, by, bx + side * wide * 1.5, by - up * (0.7 + 0.3 * hash(i, j)), 34, strike * 7 + i * 5 + j, 9);
      trace(c, path, 0, climb);
      strokeLight(c, GOLD, "#FFFBE6", j === 1 ? 3 : 1.9, a, 5);
      if (low) continue;
      // Fine branches off each bolt.
      c.beginPath();
      for (let n = 2; n < path.length * climb - 1; n += 6) {
        const [px, py] = path[n]!;
        const way = hash(beat + n, i * 3 + j) < 0.5 ? -1 : 1;
        c.moveTo(px, py);
        c.lineTo(px + way * (9 + 8 * hash(n, beat)), py - 8);
        c.lineTo(px + way * (22 + 16 * hash(n, beat + 1)), py - 1 - 14 * hash(n, beat + 2));
      }
      c.strokeStyle = `rgba(255,236,170,${(0.7 * a).toFixed(3)})`;
      c.lineWidth = 0.9;
      c.stroke();
    }
    glow(c, bx, by, 92, GOLD, a);
    glow(c, bx, by, 44, [255, 238, 150], a);
    trace(c, ringPath(bx, by, 26 + 34 * easeOut(span(k, from, from + 0.4)), 3.4, beat + i * 11));
    strokeLight(c, GOLD, "#FFF4C8", 1.3, a, 3);
  });
  // Streaks of light rise with the gold.
  const rise = span(k, 0.06, 0.62);
  if (!low && rise > 0 && rise < 1) {
    c.strokeStyle = `rgba(255,248,222,${(0.85 * Math.min(1, rise * 8) * (1 - rise)).toFixed(3)})`;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 22; i++) {
      const px = ((i + 0.3 + 0.5 * hash(i, 5)) / 22) * L.w;
      const py = y - easeOut(rise) * (L.h * 0.75) - 26 + 60 * hash(i, 6);
      if (py < 4) continue;
      c.moveTo(px, py);
      c.lineTo(px, py + 12 + 16 * hash(i, 7));
    }
    c.stroke();
  }
  // The bolt that joins them, foot to top.
  const link = hump(k, 0.44, 0.5, 0.62, 0.74);
  if (link > 0)
    for (let i = 1; i < held.length; i++) {
      const [ax, ay] = held[i - 1]!;
      const [bx, by] = held[i]!;
      trace(c, boltPath(ax, ay, bx, by, 38, strike * 3 + i, 8));
      strokeLight(c, GOLD, "#FFFDF0", 5.4, link, 13);
    }
  additive(c, false);
  held.forEach(([bx, by], i) => shards(c, bx, by, low ? 8 : 20, 110, span(k, 0.1 + i * 0.09, 0.52 + i * 0.09), 40 + i, ["#FFF6D0", "#FFD46E", "#FFFFFF"], 0.8));
  const star = hump(k, 0.03, 0.08, 0.5, 0.72);
  if (star > 0) {
    glow(c, x, y, 40, [255, 246, 206], star);
    spike(c, x, y, 62 * star, 52 * star, "#FFFFFF", star);
  }
  shards(c, x, y, low ? 8 : 18, 130, span(k, 0.04, 0.42), 77, ["#FFF6D0", "#FFD46E"], 0.8);
}

/** The board's last light on a loss: the ground you kept lights along its edge, and the beacons you hold answer. */
function drawKept(c: Ctx, L: DivideLayout, s: DivideState, k: number, line: readonly Point[], low: boolean): void {
  const run = easeInOut(span(k, 0.48, 0.72));
  if (run <= 0) return;
  const lit = 0.75 + 0.25 * hump(k, 0.6, 0.72, 0.76, 0.96);
  if (line.length > 1) {
    trace(c, line, 0, run / 2);
    strokeLight(c, CYAN, "#8DF5FF", 3, lit, 10);
    trace(c, line, 1 - run / 2, 1);
    strokeLight(c, CYAN, "#8DF5FF", 3, lit, 10);
    const n = line.length - 1;
    const star = hump(k, 0.48, 0.55, 0.7, 0.8);
    for (const at of [line[Math.floor((n * run) / 2)]!, line[Math.ceil(n * (1 - run / 2))]!]) {
      glow(c, at[0], at[1], 40, CYAN, star);
      spike(c, at[0], at[1], 46 * star, 34 * star, "#8FF6FF", star);
    }
  }
  const beat = Math.floor(k * 70);
  s.plan.beacons.forEach((cell, i) => {
    if (!((s.bmask >> i) & 1)) return;
    const a = hump(k, 0.54, 0.6, 0.72, 0.84);
    if (a <= 0) return;
    const [x, y] = cellAt(L, cell);
    glow(c, x, y, 52, GOLD, 0.6 * a);
    trace(c, ringPath(x, y, 41, low ? 1.5 : 2.6, beat + i * 9));
    strokeLight(c, GOLD, "#FFF6D6", 1.6, a, 3.5);
  });
}

/** Cut: the hit goes up in a star, two rounds of red lightning run out over the board and a fork climbs from the spark. */
function drawCutEnd(c: Ctx, x: number, y: number, k: number, low: boolean): void {
  const beat = Math.floor(k * 90);
  glow(c, x, y, 120, RED, 0.8 * hump(k, 0, 0.05, 0.3, 0.5));
  shards(c, x, y, low ? 20 : 54, 190, span(k, 0.01, 0.48), 9, ["#FF4C78", "#FF8FB4", "#FFFFFF"], 1.1, 34);
  for (let i = 0; i < 2; i++) {
    const run = span(k, 0.08 + i * 0.07, 0.5 + i * 0.05);
    const a = Math.min(1, run * 8) * (1 - run);
    if (a <= 0) continue;
    trace(c, ringPath(x, y, 24 + easeOut(run) * 130, 5, beat + i * 31, 0, TAU, 6));
    strokeLight(c, RED, "#FF7E9E", 1.15, a * 1.2, 2.2);
  }
  const fork = hump(k, 0.16, 0.2, 0.34, 0.46);
  if (fork > 0)
    for (const side of [-1, 1]) {
      const mx = x + side * 66;
      trace(c, [...boltPath(x, y, mx, y - 84, 26, beat * 3 + side, 9), ...boltPath(mx, y - 84, x + side * 128, y - 170, 22, beat * 5 + side, 9)]);
      strokeLight(c, RED, "#FFE2EA", 2, fork, 4);
    }
  const star = hump(k, 0, 0.04, 0.17, 0.27);
  if (star > 0) {
    additive(c, true);
    flare(c, x, y, 18, 66 * star, 14, "#FF8FBE", star);
    additive(c, false);
    spike(c, x, y, 64 * star, 60 * star, "#FFE6F2", star);
  }
}

/** The clock: a red bolt sweeps the open ground from the right wall to the left and takes the wire with it. */
function drawTimeEnd(c: Ctx, x0: number, x1: number, y: number, at: Point, wired: boolean, k: number, low: boolean): void {
  const beat = Math.floor(k * 90);
  const run = easeInOut(span(k, 0.04, 0.44));
  const a = hump(k, 0.02, 0.06, 0.42, 0.52);
  const head = lerp(x1, x0, run);
  if (a > 0) {
    trace(c, boltPath(x1, y, x0, y, 9, beat, 9));
    strokeLight(c, RED, "#FFD3DE", 1.8, a, 5);
    if (!low)
      for (let i = 0; i < 6; i++) {
        const px = lerp(x0, x1, hash(beat, i));
        trace(c, boltPath(px, y, px + 14 * (hash(beat, i + 9) - 0.5) + 8, y + (hash(beat, i + 20) - 0.5) * 34, 7, beat + i, 6));
        strokeLight(c, RED, "#FF9DB6", 1, a * 0.8, 3);
      }
    glow(c, head, y, 60, RED, a);
    additive(c, true);
    flare(c, head, y, 11, 42 * a, 13, "#FF7FB4", a);
    additive(c, false);
    spike(c, head, y, 44 * a, 38 * a, "#FFDCEC", a);
  }
  if (wired) shards(c, at[0], at[1], low ? 14 : 34, 120, span(k, 0.06, 0.6), 21, ["#4BE9F8", "#BDFBFF", "#19B7CF"], 0.9, 90);
}

/* ============================== The frame ============================== */

/** The open run the clock's bolt crosses: your row's, or the nearest row with open ground. */
function openRun(L: DivideLayout, on: Has, y: number): { x0: number; x1: number; y: number } {
  const { cols, rows } = L.g;
  const row = clamp(Math.floor((y - L.ty) / L.ch) + 1, 1, rows - 2);
  for (let d = 0; d < rows; d++)
    for (const r of [row - d, row + d]) {
      if (r < 1 || r > rows - 2) continue;
      let a = -1;
      let b = -1;
      for (let col = 0; col < cols; col++) {
        if (on(r * cols + col)) continue;
        if (a < 0) a = col;
        b = col;
      }
      if (a < 0) continue;
      const p = divideCellRect(L, r * cols + a);
      const q = divideCellRect(L, r * cols + b);
      return { x0: p.x, x1: q.x + q.w, y: p.y + p.h / 2 };
    }
  return { x0: 0, x1: L.w, y };
}

/** `reveal`: the finished board alone, for the reveal's picture (no live pieces or readouts). */
export function drawDivide2(ctx: Ctx, s: DivideState, size: CanvasSize, opts: { reveal?: boolean } = {}): void {
  const c = ctx;
  const L = divideLayout(size, s.rev);
  const low = arcadeReducedEffects();
  const reveal = Boolean(opts.reveal);
  const ending = s.ended && !reveal ? divide2End(s) : null;
  const still = reducedMotion();
  // How far the finish has run: the round end's moment, or the hold's own age where a stage has none.
  let k = 0;
  if (ending) {
    const moment = roundEndNow("divide");
    k = moment ? (moment.phase === "finish" ? roundEndProgress(moment, performance.now()) : 1) : still ? 1 : clamp01(finishPlaqueAge(c, s.endTick * 4 + s.ended) / divide2HoldMs(s));
    if (moment?.still || still) k = 1;
  }
  const lost = ending !== null && ending !== "win";
  const [x, y] = divideToScreen(L, s.px, s.py);
  const beat = Math.floor(s.tick / 5);
  const t = s.tick;

  // The claim still filling: a cell shows as land once the fill has reached it.
  const claim = s.claim;
  const fill = claim && !still && !reveal && !ending ? (t - claim.t) / FILL_TICKS : 2;
  let waiting: Map<number, number> | null = null;
  let front = 0;
  if (claim && fill >= 0 && fill < 1.6) {
    const [ax, ay] = cellAt(L, claim.at);
    const far = claim.cells.map((cell) => {
      const [bx, by] = cellAt(L, cell);
      return Math.hypot(bx - ax, by - ay);
    });
    const most = Math.max(1, ...far);
    waiting = new Map(claim.cells.map((cell, i) => [cell, far[i]! / most]));
    front = easeOut(fill) * 1.001;
  }
  const land: Has = (cell) => s.owned[cell] === 1 && !(waiting && fill < 1 && (waiting.get(cell) ?? 0) > front);
  const memo = new Map<number, boolean>();
  const on: Has = (cell) => {
    let v = memo.get(cell);
    if (v === undefined) memo.set(cell, (v = land(cell)));
    return v;
  };

  // The rail is a band of light, not tiles: it joins the land's outline only where you hold the ground beside it.
  const { cols, rows } = L.g;
  const ground: Has = (cell) => {
    const col = cell % cols;
    const r = Math.floor(cell / cols);
    return on(clamp(r, 1, rows - 2) * cols + clamp(col, 1, cols - 2));
  };

  c.save();
  c.beginPath();
  c.rect(0, 0, L.w, L.h);
  c.save();
  c.clip();
  drawSprite(c, `divide2-field:${L.key}`, 0, 0, L.w, L.h, (g) => paintField(g, L));

  // Red light under the live sparks, on the open ground.
  const hazards = s.plan.hazards;
  const at = (h: DivideHazard, tick: number): Point => {
    const p = divideHazardAt(h, tick);
    return divideToScreen(L, p.x, p.y);
  };
  if (!low && !reveal) for (const h of hazards) if (divideHazardLive(h, t)) glow(c, ...at(h, t), 74, RED, 0.22);

  // The land: its tiles, then its line.
  c.save();
  cellsPath(c, L, ground);
  c.clip();
  drawSprite(c, `divide2-tiles:${L.key}`, 0, 0, L.w, L.h, (g) => paintTiles(g, L, false));
  c.restore();
  const wave = ending === "win" ? easeInOut(span(k, 0.04, 0.34)) : 0;
  if (wave > 0) {
    const far = Math.hypot(Math.max(x, L.w - x), Math.max(y, L.h - y)) + 30;
    const r = wave * far;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.clip();
    cellsPath(c, L, ground);
    c.clip();
    drawSprite(c, `divide2-gold:${L.key}`, 0, 0, L.w, L.h, (g) => paintTiles(g, L, true));
    c.restore();
    if (wave < 1) {
      c.save();
      cellsPath(c, L, ground);
      c.clip();
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      strokeLight(c, GOLD, "rgba(255,240,196,0.75)", 5, 0.8, 14);
      c.restore();
    }
  }
  if (waiting && fill < 1.6)
    for (const [cell, d] of waiting) {
      const a = clamp01(1 - (easeOut(Math.min(1, fill)) - d) * 2.6 - Math.max(0, fill - 1) * 1.7);
      if (d > front || a <= 0) continue;
      const b = divideCellRect(L, cell);
      c.fillStyle = `rgba(188,250,255,${(0.62 * a).toFixed(3)})`;
      c.fillRect(b.x, b.y, b.w, b.h);
    }
  if (wave < 1) {
    edgePath(c, L, ground);
    softLine(c, CYAN, EDGE, 1.7, 13, low);
  }
  if (wave > 0) {
    c.save();
    c.beginPath();
    c.arc(x, y, wave * (Math.hypot(L.w, L.h) + 30), 0, TAU);
    c.clip();
    edgePath(c, L, ground);
    softLine(c, GOLD, EDGE_GOLD, 1.9, 5, low);
    // On the land the light runs wide, from its outline and from the walls.
    if (!low) {
      cellsPath(c, L, ground);
      c.clip();
      additive(c, true);
      edgePath(c, L, ground);
      c.rect(0, 0, L.w, L.h);
      for (let i = 9; i >= 1; i--) {
        c.strokeStyle = "rgba(255,186,112,0.052)";
        c.lineWidth = 58 * (i / 9) ** 1.4;
        c.stroke();
      }
      additive(c, false);
    }
    c.restore();
  }
  // A won board is gold to its walls: the rail keeps its line and lets most of its light go.
  c.save();
  c.globalAlpha *= 1 - 0.82 * wave;
  drawSprite(c, `divide2-light:${L.key}`, 0, 0, L.w, L.h, (g) => paintRailLight(g, L), 1);
  c.restore();
  if (wave > 0) {
    c.save();
    c.globalAlpha *= 0.82 * wave;
    drawSprite(c, `divide2-foot:${L.key}`, 0, 0, L.w, L.h, (g) => paintFootLight(g, L), 1);
    c.restore();
  }
  c.beginPath();
  c.moveTo(1.2, L.h);
  c.lineTo(1.2, 5);
  c.quadraticCurveTo(1.2, 1.2, 5, 1.2);
  c.lineTo(L.w - 5, 1.2);
  c.quadraticCurveTo(L.w - 1.2, 1.2, L.w - 1.2, 5);
  c.lineTo(L.w - 1.2, L.h);
  strokeLight(c, CYAN, "#7DF6FF", 1.8, 1, 3);
  c.restore();

  // Beacons.
  s.plan.beacons.forEach((cell, i) => {
    const [bx, by] = cellAt(L, cell);
    const held = Boolean((s.bmask >> i) & 1) && on(cell);
    const pop = s.pops.find((p) => p.k === 4 && p.v === i);
    const fresh = pop && !ending && !reveal ? clamp01(1 - (t - pop.t) / 54) : 0;
    const order = ending === "win" ? hump(k, 0.08, 0.14, 0.7, 0.96) * 0.8 + 0.7 * span(k, 0.6, 0.9) : 0;
    beacon(c, L, bx, by, held, reveal ? 0 : t, Math.max(fresh, held ? order : 0), held && ending === "win" ? span(k, 0.6, 0.86) : 0);
    if (fresh > 0 && fresh < 1) {
      trace(c, ringPath(bx, by, 18 + 34 * (1 - fresh), 3, beat + i * 7));
      strokeLight(c, GOLD, "#FFF6D6", 1.6, fresh, 4);
    }
  });
  if (reveal) {
    c.restore();
    return;
  }

  // The live sparks and where they are going.
  hazards.forEach((h, i) => {
    const live = divideHazardLive(h, t);
    if (!live) {
      // The edge patrol: it gathers at its first spot for the three seconds before it runs.
      const left = h.from - t;
      if (h.k !== DIVIDE_PATROL || left > 180 || ending) return;
      const p = at(h, h.from);
      plasma(c, L, ...p, beat, i, 0.25 + 0.5 * (1 - left / 180) * (Math.floor(t / 8) % 2 ? 1 : 0.6), 0.7);
      return;
    }
    if (!ending) heading(c, L, h, t, 1);
    const p = at(h, t);
    const hit = ending === "cut" && s.cut !== null && Math.hypot(p[0] - (s.cut.x / DIVIDE_CELL) * L.cw, p[1] - (s.cut.y / DIVIDE_CELL) * L.ch) < 3;
    plasma(c, L, p[0], p[1], ending ? Math.floor(k * 40) : beat, i, 1, 1);
    if (hit) {
      const red = easeOut(span(k, 0.3, 0.5));
      glow(c, p[0], p[1], 44, RED, red);
      c.fillStyle = `rgba(255,60,92,${(0.45 * red).toFixed(3)})`;
      c.beginPath();
      c.arc(p[0], p[1], 21, 0, TAU);
      c.fill();
    }
  });

  // Your wire and your spark.
  const cutAge = s.cut ? t - s.cut.t : 1e9;
  const wired = s.trail.length > 0 && s.anchor >= 0;
  if (!ending) {
    if (wired) {
      const deep = s.pops.find((p) => p.k === 7 && t - p.t < 14);
      const hot = (s.reach ?? 0) >= DIVIDE_DEEP.depth ? (deep ? clamp01((t - deep.t + 1) / 10) : 1) : 0;
      wire(c, wirePts(L, s.anchor, s.trail, [x, y]), hot, beat, 1);
      if (deep) {
        const a = 1 - (t - deep.t) / 14;
        flare(c, x, y, 44 * a, 44 * a, 6, "#FFF6D8", a);
      }
    }
    cutMark(c, L, s, cutAge, t, low);
    chainRing(c, L, s, x, y, t);
    marker(c, x, y, t, 1);
  } else if (ending === "win") {
    drawWinLight(c, L, s, k, x, y, low);
    marker(c, x, y, 0, 1);
  } else {
    const line = skyline(L, on);
    if (ending === "cut" && s.cut) {
      const cx = (s.cut.x / DIVIDE_CELL) * L.cw;
      const cy = (s.cut.y / DIVIDE_CELL) * L.ch;
      const pts = wirePts(L, s.cut.anchor, s.cut.trail, null);
      const a = 1 - easeOut(span(k, 0.12, 0.3));
      wire(c, pts, 1, Math.floor(k * 60), a);
      const end = pts[pts.length - 1]!;
      flare(c, end[0], end[1], 26 * a, 28 * a, 5, "#FFF9E4", a);
      drawKept(c, L, s, k, line, low);
      drawCutEnd(c, cx, cy, k, low);
    } else {
      const a = 1 - easeOut(span(k, 0.12, 0.3));
      if (wired) wire(c, wirePts(L, s.anchor, s.trail, [x, y]), 1, Math.floor(k * 60), a);
      marker(c, x, y, 0, wired ? a : 1 - span(k, 0.5, 0.7) * 0.4, 0.9);
      const run = openRun(L, on, y);
      drawKept(c, L, s, k, line, low);
      drawTimeEnd(c, run.x0, run.x1, run.y, [x, y], wired, k, low);
    }
  }
  readouts(c, L, s, lost ? 1e9 : cutAge);
  c.restore();
}
