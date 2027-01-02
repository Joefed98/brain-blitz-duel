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
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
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
import { noteHud } from "./hudPlacement";
import {
  additive, boltMark, boltPath, clamp, clamp01, drawSprite, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, needles, pulse as hump, radial, rgba, ringPath, rrect, shards, span,
  screenScale, softLight, strokeLight, TAU, trace, type Ctx, type Point, type Rgb,
  discharge,
} from "./joulzArt.renderer";
import { boltsIn, keepIn, newBolts, stamp } from "./joulzKept.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";

export const DIVIDE_FINISH_WIN_MS = 3600;
export const DIVIDE_FINISH_LOSS_MS = 3400;

const CYAN: Rgb = [34, 226, 245];
const GOLD: Rgb = [255, 196, 84];
const RED: Rgb = [255, 34, 74];
const NIGHT = "#04060C";
const NIGHT_RGB: Rgb = [4, 6, 12];
const EDGE = "#26FAFF";
const EDGE_GOLD = "#FFEBB4";
/** A new claim fills from the cell the loop closed on (display only: the land is yours at once). */
const FILL_TICKS = 28;
const CUT_TICKS = 66;

export type Divide2End = "win" | "cut" | "time";
export function divide2End(s: DivideState): Divide2End {
  return divideScore(s) >= WIN_SCORE ? "win" : s.ended === 2 ? "cut" : "time";
}
export function divide2HoldMs(s: DivideState, end: (s: DivideState) => Divide2End = divide2End): number {
  return s.ended ? (end(s) === "win" ? DIVIDE_FINISH_WIN_MS : DIVIDE_FINISH_LOSS_MS) : 0;
}

/* ============================== The field ============================== */

function paintNight(c: Ctx, w: number, h: number): void {
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, w, h);
}
/** The screen below the field's foot, CSS px. */
const FOOT_GLOW = 16;
/** The colour the rail's light has fallen to where the field ends and the screen below it begins. */
const FOOT_UNDER = "rgb(8,38,50)";
/** The play screen round the field (static): night, with the last of the bottom rail's light running on under the field. */
const night = worldContinuedScene("divide2-night:496x832", (c) => paintNight(c, 496, 832));
export function divide2Scene(ctx: Ctx, view: ArenaSceneView): void {
  night(ctx, view);
  // A phone's board is as wide as the screen and ends FOOT_GLOW above its bottom, however tall it is drawn; anywhere else
  // (a computer's arena) the board stands on plain night.
  const reach = FOOT_GLOW / (view.scale || 1);
  const y = view.bottom - reach;
  if (view.right - view.left > view.worldW * 1.02 || y < view.worldH * 0.6) return;
  ctx.save();
  ctx.fillStyle = linear(ctx, 0, y, 0, y + reach, [[0, FOOT_UNDER], [0.5, "rgb(7,28,38)"], [1, "rgb(6,20,29)"]]);
  ctx.fillRect(view.left, y, view.right - view.left, view.bottom - y);
  ctx.restore();
}

export function paintField(c: Ctx, L: DivideLayout): void {
  c.fillStyle = "#060B13";
  c.fillRect(0, 0, L.w, L.h);
  c.strokeStyle = "rgba(30,72,100,0.2)";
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
export function paintTiles(c: Ctx, L: DivideLayout, gold: boolean): void {
  c.fillStyle = gold ? "#6F5832" : "#0B2D3A";
  c.fillRect(0, 0, L.w, L.h);
  for (let r = 0; r < L.g.rows; r++)
    for (let col = 0; col < L.g.cols; col++) {
      const b = divideCellRect(L, r * L.g.cols + col);
      const x = b.x + 0.4;
      const y = b.y + 0.4;
      const w = b.w - 1.5;
      const h = b.h - 1.5;
      if (w <= 0 || h <= 0) continue;
      const v = hash(col, r) * 0.1;
      c.globalAlpha = 0.9 + v;
      // Lit from its upper left, falling away to the lower right.
      c.fillStyle = gold
        ? linear(c, x, y, x + w * 0.4, y + h, [[0, "#EFB25B"], [0.5, "#DEA04C"], [1, "#C2873C"]])
        : linear(c, x, y, x + w * 0.7, y + h, [[0, "#186786"], [0.5, "#135571"], [1, "#0F4056"]]);
      c.fillRect(x, y, w, h);
      c.globalAlpha = 1;
      c.fillStyle = gold ? "rgba(255,226,158,0.7)" : "rgba(112,206,240,0.55)";
      c.fillRect(x, y, w, 1);
      if (!gold) {
        c.fillStyle = "rgba(60,150,186,0.22)";
        c.fillRect(x, y + 1, w, 1);
      }
      c.fillStyle = gold ? "rgba(255,222,150,0.4)" : "rgba(80,170,200,0.2)";
      c.fillRect(x, y, 1, h);
      c.fillStyle = gold ? "rgba(84,50,14,0.42)" : "rgba(4,20,28,0.36)";
      c.fillRect(x, y + h - 1.4, w, 1.4);
      c.fillRect(x + w - 1.2, y, 1.2, h);
    }
  // Slow light over the slab, so a big claim is not one flat sheet.
  c.fillStyle = linear(c, 0, 0, L.w, L.h, gold ? [[0, "rgba(255,214,130,0.14)"], [0.3, "rgba(255,206,120,0.06)"], [0.6, "rgba(46,32,12,0.36)"], [0.8, "rgba(255,206,120,0.06)"], [1, "rgba(255,206,120,0.12)"]] : [[0, "rgba(60,190,220,0.08)"], [0.5, "rgba(0,12,20,0.16)"], [1, "rgba(30,130,164,0.12)"]]);
  c.fillRect(0, 0, L.w, L.h);
}

/** Where the bottom rail's line runs: on the rail's inner side, clear of the screen's own edge so no line rules it off. */
export function footY(L: DivideLayout): number {
  const rail = (L.g.edge / DIVIDE_CELL) * L.ch;
  return L.h - (L.w < 300 ? rail : Math.max(rail, 8)) - 1;
}

/** The rail's light: it spills in from all four sides, over the field and the land alike. */
function paintRailLight(c: Ctx, L: DivideLayout): void {
  const reach = clamp(L.w * 0.128, 30, 54);
  const at = (a: number) => `rgba(42,216,240,${a})`;
  const stops = [[0, at(0.76)], [0.07, at(0.68)], [0.11, at(0.58)], [0.18, at(0.45)], [0.3, at(0.32)], [0.4, at(0.245)], [0.52, at(0.17)], [0.64, at(0.11)], [0.8, at(0.045)], [1, at(0)]] as const;
  const foot = footY(L);
  c.save();
  c.beginPath();
  c.rect(0, 0, L.w, foot);
  c.clip();
  c.fillStyle = linear(c, 0, 0, reach, 0, stops);
  c.fillRect(0, 0, reach, L.h);
  c.fillStyle = linear(c, L.w, 0, L.w - reach, 0, stops);
  c.fillRect(L.w - reach, 0, reach, L.h);
  c.fillStyle = linear(c, 0, 0, 0, reach * 0.94, stops);
  c.fillRect(0, 0, L.w, reach * 0.94);
  c.fillStyle = linear(c, 0, foot, 0, foot - reach * 0.86, stops);
  c.fillRect(0, foot - reach * 0.86, L.w, reach * 0.86);
  c.restore();
}
/** The rail itself: one thin bright line round the field, its light falling away below its foot. */
function paintRail(c: Ctx, L: DivideLayout, gold = false): void {
  const foot = footY(L);
  c.fillStyle = linear(c, 0, foot, 0, L.h, [[0, "rgb(19,112,128)"], [0.26, "rgb(16,68,82)"], [0.55, "rgb(10,44,56)"], [1, FOOT_UNDER]]);
  c.fillRect(0, foot, L.w, L.h - foot);
  rrect(c, 1.3, 1.3, L.w - 2.6, foot - 1.3, 5);
  c.lineJoin = "round";
  for (const [w, col] of (gold ? [[5.4, "rgba(255,214,140,0.3)"], [2.6, "#F6E7C2"], [1.1, "#FFFFFF"]] : [[5.4, "rgba(30,220,250,0.26)"], [2.6, "#1ADCFF"], [1.1, "#B9FBFF"]]) as [number, string][]) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
}

/* ============================== Land ============================== */

export type Has = (cell: number) => boolean;

/** Row runs of the cells `on` names, as rectangles on the current path. */
export function cellsPath(c: Ctx, L: DivideLayout, on: Has): void {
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
export function edgePath(c: Ctx, L: DivideLayout, on: Has): void {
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
export function softLine(c: Ctx, rgb: Rgb, core: string, width: number, reach: number, a: number, low: boolean): void {
  softLight(c, rgb, core, width, reach, a, low ? 4 : 11);
}

/** The board as it stands: the field, your land on it, the land's bright edge and the rail round it all. */
export function paintBoard(c: Ctx, L: DivideLayout, ground: Has, low: boolean, over = false): void {
  drawSprite(c, `divide2-field:${L.key}`, 0, 0, L.w, L.h, (g) => paintField(g, L));
  c.save();
  c.beginPath();
  c.rect(0, 0, L.w, footY(L));
  c.clip();
  c.save();
  cellsPath(c, L, ground);
  c.clip();
  drawSprite(c, `divide2-tiles:${L.key}`, 0, 0, L.w, L.h, (g) => paintTiles(g, L, false));
  if (over) {
    // The run is over: the slab's own light sinks, so the finish is what shines.
    c.fillStyle = linear(c, 0, 0, L.w, L.h, [[0, "rgba(1,9,15,0.14)"], [0.3, "rgba(1,9,15,0.3)"], [0.55, "rgba(1,9,15,0.52)"], [0.8, "rgba(1,9,15,0.36)"], [1, "rgba(1,9,15,0.24)"]]);
    c.fillRect(0, 0, L.w, L.h);
  }
  c.restore();
  edgePath(c, L, ground);
  softLine(c, [44, 226, 244], EDGE, 2, 17, 0.24, low);
  c.restore();
  c.save();
  if (over) c.globalAlpha *= 0.42;
  drawSprite(c, `divide2-light:${L.key}`, 0, 0, L.w, L.h, (g) => paintRailLight(g, L), 1);
  c.restore();
  paintRail(c, L);
}
/** The same board won: its land gold, light running wide over it from its outline and the walls. */
export function paintWonBoard(c: Ctx, L: DivideLayout, ground: Has, low: boolean): void {
  drawSprite(c, `divide2-field:${L.key}`, 0, 0, L.w, L.h, (g) => paintField(g, L));
  c.save();
  c.beginPath();
  c.rect(0, 0, L.w, footY(L));
  c.clip();
  c.save();
  cellsPath(c, L, ground);
  c.clip();
  drawSprite(c, `divide2-gold:${L.key}`, 0, 0, L.w, L.h, (g) => paintTiles(g, L, true));
  c.restore();
  edgePath(c, L, ground);
  softLine(c, [255, 226, 158], "#FFFAEA", 2.2, 13, 0.72, low);
  if (!low) {
    c.save();
    cellsPath(c, L, ground);
    c.clip();
    additive(c, true);
    edgePath(c, L, ground);
    c.rect(0, 0, L.w, L.h);
    for (let i = 14; i >= 1; i--) {
      c.strokeStyle = "rgba(255,206,132,0.026)";
      c.lineWidth = 58 * (i / 14) ** 1.4;
      c.stroke();
    }
    additive(c, false);
    c.restore();
  }
  c.restore();
  // A won board is gold to its walls: the rail keeps its line and lets most of its light go.
  c.save();
  c.globalAlpha *= 0.18;
  drawSprite(c, `divide2-light:${L.key}`, 0, 0, L.w, L.h, (g) => paintRailLight(g, L), 1);
  c.restore();
  paintRail(c, L, true);
}

/** The land's skyline: from the left wall to the right, the top of the ground that stands on the foot of the field. */
export function skyline(L: DivideLayout, on: Has): Point[] {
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

export const cellAt = (L: DivideLayout, cell: number): Point => divideToScreen(L, divideCellX(L.g, cell), divideCellY(L.g, cell));

/** A gold coin with the bolt on it: hollow and ringed while it is out, solid once it is held. */
export function beacon(c: Ctx, L: DivideLayout, x: number, y: number, held: boolean, t: number, hot: number, won = 0): void {
  const r = Math.min(L.cw, L.ch) * 0.94;
  if (held) {
    hot *= 1 - won;
    // On the won board's gold the coin stands in its own pale light.
    if (won > 0) {
      c.fillStyle = radial(c, x, y, 0, r * 2.1, [[0, `rgba(255,252,220,${won.toFixed(3)})`], [0.54, `rgba(255,253,186,${won.toFixed(3)})`], [0.66, `rgba(255,238,112,${(0.9 * won).toFixed(3)})`], [0.82, `rgba(255,216,84,${(0.42 * won).toFixed(3)})`], [1, "rgba(255,214,110,0)"]]);
      c.fillRect(x - r * 2.1, y - r * 2.1, r * 4.2, r * 4.2);
    }
    glow(c, x, y, r * (3.3 + 0.4 * hot), [255, 190, 90], (0.62 + 0.38 * hot) * (1 - won));
    glow(c, x, y, r * 1.8, GOLD, (0.5 + 0.5 * hot) * (1 - won));
    drawSprite(c, `divide2-coin:${r.toFixed(1)}:${won > 0.5}`, x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4, (g) => {
      const m = r + 2;
      g.fillStyle = linear(g, m, m - r, m, m + r, won > 0.5 ? [[0, "#FFE29A"], [0.5, "#FFD48A"], [1, "#FFC474"]] : [[0, "#FFCB80"], [0.5, "#FEC784"], [1, "#F9B46E"]]);
      g.beginPath();
      g.arc(m, m, r, 0, TAU);
      g.fill();
      g.strokeStyle = won > 0.5 ? "#FFFBC4" : "#FFEFA4";
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(m, m, r - 0.9, 0, TAU);
      g.stroke();
      boltMark(g, m, m, r * 1.42);
      g.fillStyle = won > 0.5 ? "#FFFFFF" : "#FFF9EC";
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
  glow(c, x, y, r * 4, [255, 196, 96], 0.24 + 0.08 * beat);
  drawSprite(c, `divide2-lamp:${r.toFixed(1)}`, x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4, (g) => {
    const m = r * 1.7;
    g.fillStyle = radial(g, m, m, 1, r, [[0, "#A8955A"], [0.6, "#8C784A"], [1, "#7E6636"]]);
    g.beginPath();
    g.arc(m, m, r, 0, TAU);
    g.fill();
    g.strokeStyle = "#F5C672";
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(m, m, r - 1, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(255,226,150,0.35)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(m, m, r - 2.6, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(222,184,112,0.72)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(m, m, r * 1.56, 0, TAU);
    g.stroke();
    boltMark(g, m, m, r * 1.42);
    g.fillStyle = "#FFFBAA";
    g.fill();
  });
}

/** A live spark: its core is the size it cuts at, its legs only light. */
export function plasma(c: Ctx, L: DivideLayout, x: number, y: number, beat: number, seed: number, a: number, swell: number, unit: number): void {
  const r = (DIVIDE_SPARK_R / DIVIDE_CELL) * Math.min(L.cw, L.ch) * 0.78;
  glow(c, x, y, 52, RED, 0.8 * a);
  glow(c, x, y, 32, [255, 40, 84], 0.95 * a);
  const half = 27;
  c.save();
  c.translate(x, y);
  boltsIn(c, { x: -half, y: -half, w: half * 2, h: half * 2 }, `divide2-plasma${seed}`, `${beat}:${swell}:${r.toFixed(1)}`, a, unit, (g) => {
    g.lineJoin = "round";
    g.lineCap = "round";
    const n = 9;
    for (const [w, col] of [[3.6, rgba(RED, 0.5)], [2.1, "#FF4C76"], [1.1, "#FFEAF0"]] as const)
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * TAU + seed + (hash(beat, i + seed * 9) - 0.5) * 0.5;
        const far = r * (2.7 + 1.5 * hash(beat, i + 20)) * swell;
        trace(g, boltPath(Math.cos(ang) * r * 0.8, Math.sin(ang) * r * 0.8, Math.cos(ang) * far, Math.sin(ang) * far, far * 0.34, beat * 31 + i, r * 0.7));
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
      }
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  });
  c.restore();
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
    c.strokeStyle = rgba([255, 62, 88], a * (1 - (i / pts.length) * 0.5));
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

export function wirePts(L: DivideLayout, anchor: number, trail: readonly number[], end: Point | null): Point[] {
  const pts = [cellAt(L, anchor), ...trail.map((cell) => cellAt(L, cell))];
  if (end) pts.push(end);
  return corners(pts);
}

/** Light pooled where a wire starts or turns: solid at its heart, soft outside it. */
export function joint(c: Ctx, x: number, y: number, r: number, rgb: Rgb, a: number): void {
  c.fillStyle = radial(c, x, y, 0, r, [[0, rgba(rgb, a)], [0.2, rgba(rgb, a)], [0.3, rgba(rgb, 0.78 * a)], [0.45, rgba(rgb, 0.46 * a)], [0.65, rgba(rgb, 0.2 * a)], [0.85, rgba(rgb, 0.05 * a)], [1, rgba(rgb, 0)]]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The open wire: cyan, or white-gold and restless once the trip is deep. */
function wire(c: Ctx, pts: readonly Point[], hot: number, beat: number, a: number): void {
  if (pts.length < 2 || a <= 0) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  if (hot < 1) {
    pts.slice(0, -1).forEach(([x, y]) => joint(c, x, y, 38, [46, 246, 255], 1 - hot));
    trace(c, pts);
    softLight(c, CYAN, "rgba(52,228,252,0.95)", 4.4, 8, 0.45 * (1 - hot), 7);
    c.lineCap = "butt";
    c.strokeStyle = "#FFFFFF";
    c.lineWidth = 1.7;
    c.stroke();
  }
  if (hot > 0) {
    c.globalAlpha = was * a * hot;
    pts.slice(0, -1).forEach(([x, y]) => joint(c, x, y, 30, [255, 222, 176], 0.85));
    // Two live strands over one another, so the wire thickens and thins along its length.
    const strand = (reach: number, seed: number) => {
      c.beginPath();
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1]!;
        const [bx, by] = pts[i]!;
        boltPath(ax, ay, bx, by, reach, beat * 17 + i + seed, 6).forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py)));
      }
    };
    strand(2.4, 0);
    softLight(c, [255, 196, 96], "#FFE9B4", 4.8, 8, 0.5, 7);
    c.strokeStyle = "#FFF8E2";
    c.lineWidth = 3.2;
    c.stroke();
    strand(4.4, 50);
    c.lineWidth = 1.3;
    c.stroke();
    pts.slice(0, -1).forEach(([x, y]) => glow(c, x, y, 10, [255, 255, 236], 1));
  }
  c.globalAlpha = was;
}

/** Your spark: a white core in gold light with four thin points. */
export function marker(c: Ctx, x: number, y: number, t: number, a: number, size = 1): void {
  if (a <= 0) return;
  const beat = 0.5 + 0.5 * Math.sin(t / 9);
  glow(c, x, y, 56 * size, [255, 212, 96], (0.5 + 0.1 * beat) * a);
  glow(c, x, y, 34 * size, [255, 204, 82], 0.85 * a);
  glow(c, x, y, 24 * size, [255, 216, 100], a);
  glow(c, x, y, 15 * size, [255, 240, 176], a);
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
  c.lineWidth = 2.6;
  c.strokeStyle = "rgba(112,132,134,0.8)";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  softLight(c, GOLD, late ? "#FFFFFF" : "#FFEFC0", 2.6, 4, 0.4, 5);
  const right = x + r + 22 < L.w - 6;
  c.font = `800 14px ${JZ_FONT}`;
  c.textAlign = right ? "left" : "right";
  c.textBaseline = "middle";
  const tx = right ? x + r + 1 : x - r - 1;
  const ty = Math.max(14, y - r - 6);
  c.lineJoin = "round";
  c.strokeStyle = "rgba(4,8,14,0.55)";
  c.lineWidth = 2.4;
  const words = `×${Math.min(DIVIDE_CHAIN_CAP, s.chain + 1)}`;
  c.strokeText(words, tx, ty);
  c.fillStyle = "#FFE3A0";
  c.fillText(words, tx, ty);
}

/* ============================== The readouts ============================== */

/** Three lives, top left; the land against its target, top centre, bold white on the board itself. */
export function readouts(c: Ctx, L: DivideLayout, s: DivideState, cutAge: number, field: number = L.g.field, endUnit?: number): void {
  const y = 7;
  const h = 26;
  // A small picture of the board (the intro) keeps both whole and apart.
  const fit = Math.min(1, L.w / 300);
  const w0 = L.w / fit;
  c.save();
  c.scale(fit, fit);
  const shown = livesOnCanvas(s.lives);
  for (let i = 0; shown && i < DIVIDE_LIVES; i++) {
    const { x } = livesSlot(i, { size: 16, gap: 1 });
    if (i < s.lives) {
      glow(c, x, y + h / 2, 13, NIGHT_RGB, 0.9);
      glow(c, x, y + h / 2, 11, CYAN, 1);
      c.fillStyle = "#D6FCFF";
      c.beginPath();
      c.arc(x, y + h / 2, 4, 0, TAU);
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
  const now = `${dividePct(s.land, field)}%`;
  const goal = `/ ${s.lv.target}%`;
  // For the framed desktop screen's side board.
  noteHud({ label: "Land", value: `${now} ${goal}`, desk: true });
  // The land count stops when the cut lands. Keep just the lettering and
  // six shadow strokes, leaving the lives and desktop HUD updates above live.
  if (endUnit && (typeof document === "undefined" || document.fonts?.status === "loaded")) {
    keepIn(c, { x: 0, y: 0, w: w0, h: 42 }, "divide-end-label", `${w0}:${now}:${goal}`, 1, endUnit * fit,
      (g) => landLabel(g, w0, now, goal, y + h / 2));
  } else landLabel(c, w0, now, goal, y + h / 2);
  c.restore();
}

function landLabel(c: Ctx, w0: number, now: string, goal: string, mid: number): void {
  const big = `900 18px ${JZ_FONT}`;
  const small = `800 14px ${JZ_FONT}`;
  c.font = big;
  const a = c.measureText(now).width;
  c.font = small;
  const b = c.measureText(goal).width;
  const x = w0 / 2 - (a + b + 5) / 2;
  c.textAlign = "left";
  c.textBaseline = "middle";
  // Its own soft shadow keeps it plain over land, gold and lightning.
  c.lineJoin = "round";
  for (const [font, words, at, dy] of [[big, now, x, 1], [small, goal, x + a + 5, 1.5]] as const) {
    c.font = font;
    for (const [w, k] of [[7, 0.16], [4.5, 0.3], [2.4, 0.5]] as const) {
      c.strokeStyle = `rgba(3,8,14,${k})`;
      c.lineWidth = w;
      c.strokeText(words, at, mid + dy);
    }
    c.fillStyle = "#FFFFFF";
    c.fillText(words, at, mid + dy);
  }
}

/* ============================== A cut ============================== */

/** What a cut leaves: the wire burnt from where it was hit, the spark that hit it inside its ring, light on the ground. */
export function cutMark(c: Ctx, L: DivideLayout, s: DivideState, age: number, t: number, low: boolean): void {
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

/** How far the win's gold has run over the board, 0 to 1. */
const winWave = (k: number) => span(k, 0.05, 0.4) ** 1.3;
/** When it reaches a place this share of the way to the farthest corner. */
const winArrives = (share: number) => 0.05 + 0.35 * clamp01(share) ** (1 / 1.3);

/** A bolt of sharp corners between two points: it wanders `sway` px in the middle and turns every `step` px. */
function jagged(ax: number, ay: number, bx: number, by: number, sway: number, step: number, seed: number): Point[] {
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const n = Math.max(2, Math.round(len / step));
  const lean = (hash(seed, 1) - 0.5) * 2 * sway;
  const out: Point[] = [[ax, ay]];
  for (let i = 1; i < n; i++) {
    const at = i / n;
    const off = lean * Math.sin(at * Math.PI * 2) + (hash(seed, i + 2) - 0.5) * 21;
    out.push([lerp(ax, bx, at) - ((by - ay) / len) * off, lerp(ay, by, at) + ((bx - ax) / len) * off]);
  }
  out.push([bx, by]);
  return out;
}

/** The win: gold runs out from your spark, each beacon you hold erupts, one bolt joins them and the board settles gold. */
export function drawWinLight(c: Ctx, L: DivideLayout, s: DivideState, k: number, x: number, y: number, low: boolean): void {
  const beat = Math.floor(k * 90);
  // The bolts themselves strike anew six times a second, so no spot lights more than three (the photosensitive limit; Joe,
  // 25 Dec 2026); their fine branches keep the quick beat.
  const strike = Math.floor((k * DIVIDE_FINISH_WIN_MS) / 170);
  const held = s.plan.beacons.map((cell, i) => ({ at: cellAt(L, cell), held: Boolean((s.bmask >> i) & 1) })).filter((b) => b.held).map((b) => b.at).sort((a, b) => b[1] - a[1]);
  // Each beacon erupts as the gold gets to it.
  const far = Math.hypot(Math.max(x, L.w - x), Math.max(y, L.h - y)) + 30;
  const starts = held.map(([bx, by]) => Math.max(0.09, winArrives(Math.hypot(bx - x, by - y) / far) + 0.01));
  additive(c, true);
  held.forEach(([bx, by], i) => {
    const from = starts[i]!;
    const a = hump(k, from, from + 0.06, Math.max(from + 0.2, 0.5), 0.7);
    if (a <= 0) return;
    const up = Math.min(by - 6, L.h * 0.62);
    const wide = 26;
    // The tall bolts are gone before one bolt joins the coins; the coin's own burst outlasts them.
    const tall = a * (1 - span(k, 0.5, 0.58));
    c.fillStyle = linear(c, 0, by, 0, by - up, [[0, `rgba(255,226,140,${(0.5 * tall).toFixed(3)})`], [1, "rgba(255,210,110,0)"]]);
    c.fillRect(bx - 11, by - up, 22, up);
    c.save();
    c.translate(bx, by);
    c.scale(1, Math.max(2, Math.min(4.6, up / 64)));
    glow(c, 0, 0, 50, [255, 206, 104], 0.6 * tall);
    c.restore();
    for (let j = 0; j < (low ? 1 : 3) && tall > 0; j++) {
      const side = j - 1;
      const climb = easeOut(span(k, from, from + 0.07));
      const path = boltPath(bx + side * 5, by, bx + side * wide * 1.5, by - up * (0.7 + 0.3 * hash(i, j)), 34, strike * 7 + i * 5 + j, 9);
      trace(c, path, 0, climb);
      strokeLight(c, GOLD, "#FFFBE6", j === 1 ? 3 : 1.9, tall, 5);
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
      c.strokeStyle = `rgba(255,236,170,${(0.7 * tall).toFixed(3)})`;
      c.lineWidth = 0.9;
      c.stroke();
    }
    glow(c, bx, by, 80, GOLD, 0.55 * a);
    glow(c, bx, by, 40, [255, 238, 150], 0.7 * a);
    trace(c, ringPath(bx, by, 26 + 34 * easeOut(span(k, from, from + 0.4)) - 24 * span(k, 0.46, 0.62), 3.4, beat + i * 11));
    strokeLight(c, GOLD, "#FFF4C8", 1, a, 2);
  });
  // Streaks of light rise with the gold.
  const rise = span(k, 0.03, 0.5);
  if (!low && rise > 0 && rise < 1) {
    c.strokeStyle = `rgba(255,248,222,${(0.85 * Math.min(1, rise * 8) * Math.min(1, (1 - rise) * 3)).toFixed(3)})`;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 22; i++) {
      const px = ((i + 0.3 + 0.5 * hash(i, 5)) / 22) * L.w;
      const py = y - winWave(k) * far * 0.98 - 34 + 46 * hash(i, 6);
      if (py < 4) continue;
      c.moveTo(px, py);
      c.lineTo(px, py + 12 + 16 * hash(i, 7));
    }
    c.stroke();
  }
  // The bolt that joins them, foot to top.
  const link = hump(k, 0.5, 0.57, 0.66, 0.76);
  if (link > 0)
    for (let i = 1; i < held.length; i++) {
      const [ax, ay] = held[i - 1]!;
      const [bx, by] = held[i]!;
      trace(c, jagged(ax, ay, bx, by, 13, 17, strike * 3 + i));
      strokeLight(c, GOLD, "#FFFDF0", 4.4, link, 11);
      if (low) continue;
      trace(c, jagged(ax, ay, bx, by, 26, 15, strike * 3 + i + 40));
      strokeLight(c, GOLD, "#FFF4B8", 1.3, 0.8 * link, 3);
    }
  additive(c, false);
  // The coin stays clear in the middle of it, but for the white heat of the full strike.
  const white = hump(k, 0.14, 0.36, 0.44, 0.66);
  held.forEach(([bx, by], i) => {
    const a = hump(k, starts[i]!, starts[i]! + 0.06, 0.62, 0.74);
    if (a <= 0) return;
    c.save();
    c.globalAlpha *= a;
    beacon(c, L, bx, by, true, 0, 0, 1);
    c.restore();
    if (white <= 0) return;
    additive(c, true);
    glow(c, bx, by, 40, [255, 246, 176], 0.9 * white * a);
    glow(c, bx, by, 26, [255, 255, 236], white * a);
    glow(c, bx, by, 18, [255, 255, 255], 0.8 * white * a);
    additive(c, false);
  });
  held.forEach(([bx, by], i) => needles(c, bx, by, low ? 8 : 26, 120, span(k, starts[i]!, starts[i]! + 0.44), 40 + i, ["#FFF6D0", "#FFE07E", "#FFFFFF"], 10));
  marker(c, x, y, 0, 1);
  const star = Math.max(hump(k, 0, 0.05, 0.3, 0.37), hump(k, 0.5, 0.56, 0.68, 0.76));
  if (star > 0) {
    glow(c, x, y, 62, [255, 240, 180], star);
    spike(c, x, y, 62 * star, 56 * star, "#FFFFFF", star);
    flare(c, x, y, 30 * star, 54 * star, 11, "#FFFFFF", star);
    flare(c, x, y, 21 * star, 28 * star, 13, "#FFFFFF", star);
    flare(c, x, y, 80 * star, 8, 4, "#FFFFFF", 0.8 * star);
    for (const r of [34, 26, 20]) glow(c, x, y, r, [255, 255, 255], star);
  }
  needles(c, x, y, low ? 12 : 60, 170, span(k, 0.002, 0.34), 77, ["#FFFDF0", "#FFE9A4", "#FFFFFF"], 30);
}

/** The board's last light on a loss: the ground you kept lights along its edge, and the beacons you hold answer. */
export function drawKept(c: Ctx, L: DivideLayout, s: DivideState, k: number, line: readonly Point[], low: boolean): void {
  const run = easeOut(span(k, 0.5, 0.6));
  if (run <= 0) return;
  const lit = 0.75 + 0.25 * hump(k, 0.6, 0.72, 0.76, 0.96);
  if (line.length > 1) {
    trace(c, line, 0, run / 2);
    softLight(c, [40, 236, 255], "#5CF4FF", 3.4, 10, 1.1 * lit, low ? 4 : 9);
    trace(c, line, 1 - run / 2, 1);
    softLight(c, [40, 236, 255], "#5CF4FF", 3.4, 10, 1.1 * lit, low ? 4 : 9);
    const n = line.length - 1;
    const star = hump(k, 0.5, 0.56, 0.68, 0.78);
    for (const at of [line[0]!, line[n]!]) {
      glow(c, at[0], at[1], 40, CYAN, star);
      spike(c, at[0], at[1], 52 * star, 38 * star, "#6FF4FF", star);
      glow(c, at[0], at[1], 12, [255, 255, 255], star);
    }
  }
  const beat = Math.floor(k * 70);
  s.plan.beacons.forEach((cell, i) => {
    if (!((s.bmask >> i) & 1)) return;
    const a = hump(k, 0.5, 0.58, 0.7, 0.79);
    if (a <= 0) return;
    const [x, y] = cellAt(L, cell);
    glow(c, x, y, 52, GOLD, 0.6 * a);
    trace(c, ringPath(x, y, lerp(26, 42, easeOut(span(k, 0.5, 0.62))), low ? 1.5 : 2.6, beat + i * 9));
    softLight(c, GOLD, "#FFF9DC", 1.6, 5, 0.6 * a, 4);
  });
}

/** The wire you had open burns white and runs back along itself, your spark at its end: to its anchor, or to where it was hit. */
export function drawWireBack(c: Ctx, pts: readonly Point[], k: number, cut: boolean): void {
  const back = easeInOut(span(k, 0.14, 0.34));
  const a = 1 - span(k, 0.3, 0.36);
  if (a <= 0 || pts.length < 2) return;
  const all: Point[] = [];
  for (let i = 1; i < pts.length; i++) for (let j = i > 1 ? 1 : 0; j <= 8; j++) all.push([lerp(pts[i - 1]![0], pts[i]![0], j / 8), lerp(pts[i - 1]![1], pts[i]![1], j / 8)]);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  const warm = span(k, 0, 0.08);
  trace(c, all, 0, Math.max(0.02, 1 - back));
  softLight(c, [lerp(40, 255, warm), lerp(226, 214, warm), lerp(245, 140, warm)], "#FFFDEE", 3.4, 9, 0.7, 7);
  const [x, y] = all[Math.round((all.length - 1) * (1 - back))]!;
  glow(c, x, y, 30, GOLD, 0.9);
  glow(c, x, y, 14, [255, 252, 226], 1);
  flare(c, x, y, cut ? 28 : 26, 24, 4.5, "#FFFBE6", 1);
  c.globalAlpha = was;
}

/** Cut: the hit goes up in a star, two rounds of red lightning run out over the board and a fork climbs from the spark. */
export function drawCutEnd(c: Ctx, x: number, y: number, k: number, low: boolean): void {
  const beat = Math.floor(k * 90);
  glow(c, x, y, 120, RED, 0.8 * hump(k, 0.01, 0.07, 0.34, 0.56));
  needles(c, x, y, low ? 24 : 96, 210, span(k, 0.02, 0.58), 9, ["#FF4C86", "#FF74A8", "#FF9CC4"], 60);
  for (let i = 0; i < 2; i++) {
    const run = span(k, 0.11 + i * 0.09, 0.6 + i * 0.03);
    const a = Math.min(1, run * 8) * Math.min(1, (1 - run) * 2.2);
    if (a <= 0) continue;
    trace(c, ringPath(x, y, 24 + easeOut(run) * 134, 5, Math.floor(beat / 2) + i * 31, 0, TAU, 6));
    softLight(c, RED, "#FF7E9E", 1.3, 5, 0.6 * a, 4);
  }
  const fork = hump(k, 0.29, 0.35, 0.5, 0.6);
  if (fork > 0)
    for (const side of [-1, 1]) {
      const mx = x + side * 66;
      trace(c, [...boltPath(x, y, mx, y - 84, 26, beat * 3 + side, 9), ...boltPath(mx, y - 84, x + side * 128, y - 170, 22, beat * 5 + side, 9)]);
      softLight(c, RED, "#FFE2EA", 2, 8, 0.8 * fork, 6);
    }
  const star = hump(k, 0, 0.06, 0.24, 0.36);
  if (star > 0) {
    additive(c, true);
    flare(c, x, y, 20, 70 * star, 13, "#FF6FB4", star);
    flare(c, x, y, 74 * star, 5, 5, "#FF6FA6", star);
    glow(c, x, y, 34, [255, 120, 180], star);
    additive(c, false);
    flare(c, x, y, 9, 46 * star, 7, "#FFFFFF", star);
    glow(c, x, y, 15, [255, 255, 255], star);
  }
}

/** The clock: a red bolt sweeps the open ground from the right wall to the left and takes the wire with it. */
export function drawTimeEnd(c: Ctx, x0: number, x1: number, y: number, at: Point, wired: boolean, k: number, low: boolean): void {
  const beat = Math.floor(k * 90);
  const run = easeInOut(span(k, 0.02, 0.62));
  const a = hump(k, 0.02, 0.06, 0.5, 0.6);
  const head = lerp(x1, x0, run);
  if (a > 0) {
    trace(c, boltPath(x1, y, x0, y, 9, beat, 9));
    softLight(c, RED, "#FFCAD6", 1.8, 8, 0.8 * a, 7);
    if (!low)
      for (let i = 0; i < 6; i++) {
        const px = lerp(x0, x1, hash(beat, i));
        trace(c, boltPath(px, y, px + 14 * (hash(beat, i + 9) - 0.5) + 8, y + (hash(beat, i + 20) - 0.5) * 34, 7, beat + i, 6));
        softLight(c, RED, "#FF8FA8", 1, 3, 0.5 * a, 3);
      }
    glow(c, head, y, 60, RED, a);
    additive(c, true);
    flare(c, head, y, 14, 44 * a, 11, "#FF6FB0", a);
    additive(c, false);
    flare(c, head, y, 7, 26 * a, 6, "#FFFFFF", a);
    glow(c, head, y, 14, [255, 255, 255], a);
  }
  if (wired) needles(c, at[0], at[1], low ? 14 : 56, 140, span(k, 0.03, 0.62), 21, ["#4BE9F8", "#BDFBFF", "#19C7DF"], 110);
}

/* ============================== The frame ============================== */

/** The open run the clock's bolt crosses: your row's, or the nearest row with open ground. */
export function openRun(L: DivideLayout, on: Has, y: number): { x0: number; x1: number; y: number } {
  const { cols, rows } = L.g;
  const row = clamp(Math.floor((y - L.ty) / L.ch) + 1, 1, rows - 2);
  for (let d = 0; d < rows; d++)
    for (const r of [row - 1 - d, row - 1 + d]) {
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
      return { x0: p.x, x1: q.x + q.w, y: p.y + p.h };
    }
  return { x0: 0, x1: L.w, y };
}

/** What a stamp draws its own way on the shared board. */
export interface DivideBoardWays {
  end: (s: DivideState) => Divide2End;
  /** More of the board, kept with it: painted over the ground as it stands, sunk or won. */
  also?: (c: Ctx, L: DivideLayout, on: Has, how: "play" | "over" | "won") => void;
  /** What `also` depends on beside the land. */
  key?: string;
}
/** One frame's board, and what the pieces over it need. */
export interface DivideFrame {
  L: DivideLayout;
  low: boolean;
  still: boolean;
  unit: number;
  ending: Divide2End | null;
  /** How far the finish has run, 0 to 1. */
  k: number;
  /** Where you are. */
  x: number;
  y: number;
  beat: number;
  on: Has;
}

/** The board and its beacons, clipped to the field (the caller restores): your land, a claim still filling and the finish's
 * gold or dusk. */
export function drawDivideBoard(c: Ctx, s: DivideState, size: CanvasSize, reveal: boolean, ways: DivideBoardWays): DivideFrame {
  const L = divideLayout(size, s.rev);
  const low = arcadeReducedEffects();
  const unit = screenScale(c) * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
  newBolts();
  const ending = s.ended && !reveal ? ways.end(s) : null;
  const still = reducedMotion();
  // How far the finish has run: the round end's moment, or the hold's own age where a stage has none.
  let k = 0;
  if (ending) {
    const moment = roundEndNow("divide");
    k = moment ? (moment.phase === "finish" ? roundEndProgress(moment, performance.now()) : 1) : still ? 1 : clamp01(finishPlaqueAge(c, s.endTick * 4 + s.ended) / divide2HoldMs(s, ways.end));
    if (moment?.still || still) k = 1;
  }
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
  const play = (g: Ctx) => {
    paintBoard(g, L, ground, low);
    ways.also?.(g, L, on, "play");
  };
  // The board only changes when land does, so it is one kept picture between claims; a claim still filling is drawn as it runs.
  const wave = ending === "win" ? winWave(k) : 0;
  const whole = { x: 0, y: 0, w: L.w, h: L.h };
  let sum = 0;
  for (let i = 0; i < s.owned.length; i++) if (s.owned[i]) sum = (Math.imul(sum, 31) + i) | 0;
  const held = `${L.key}:${sum}:${low}${ways.key ?? ""}`;
  if (waiting && fill < 1) play(c);
  else if (wave < 1 && !(ending && k >= 0.07)) keepIn(c, whole, reveal ? "divide2-reveal" : "divide2-board", held, 1, unit, play);
  const sunk = ending && wave < 1 ? span(k, 0, 0.07) : 0;
  if (sunk > 0) keepIn(c, whole, "divide2-over", held, sunk, unit, (g) => {
      paintBoard(g, L, ground, low, true);
      ways.also?.(g, L, on, "over");
    });
  if (wave > 0) {
    const r = wave * (Math.hypot(Math.max(x, L.w - x), Math.max(y, L.h - y)) + 30);
    c.save();
    if (wave < 1) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.clip();
    }
    keepIn(c, whole, "divide2-won", held, 1, unit, (g) => {
      paintWonBoard(g, L, ground, low);
      ways.also?.(g, L, on, "won");
    });
    c.restore();
    if (wave < 1) {
      c.save();
      cellsPath(c, L, ground);
      c.clip();
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      softLight(c, [255, 206, 110], "rgba(255,226,160,0.22)", 2, 26, 0.9, low ? 4 : 10);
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
      if (!still && !low && pop) discharge(c, bx, by, 21, t - pop.t, GOLD);
      trace(c, ringPath(bx, by, 18 + 34 * (1 - fresh), 3, beat + i * 7));
      strokeLight(c, GOLD, "#FFF6D6", 1.6, fresh, 4);
    }
  });
  return { L, low, still, unit, ending, k, x, y, beat, on };
}

/** `reveal`: the finished board alone, for the reveal's picture (no live pieces or readouts). */
export function drawDivide2(ctx: Ctx, s: DivideState, size: CanvasSize, opts: { reveal?: boolean } = {}): void {
  const c = ctx;
  const reveal = Boolean(opts.reveal);
  const { L, low, unit, ending, k, x, y, beat, on } = drawDivideBoard(c, s, size, reveal, { end: divide2End });
  const t = s.tick;
  const lost = ending !== null && ending !== "win";
  const hazards = s.plan.hazards;
  const at = (h: DivideHazard, tick: number): Point => {
    const p = divideHazardAt(h, tick);
    return divideToScreen(L, p.x, p.y);
  };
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
      plasma(c, L, ...p, beat, i, 0.25 + 0.5 * (1 - left / 180) * (Math.floor(t / 8) % 2 ? 1 : 0.6), 0.7, unit);
      return;
    }
    if (!ending) heading(c, L, h, t, 1);
    const p = at(h, t);
    const hit = ending === "cut" && s.cut !== null && Math.hypot(p[0] - (s.cut.x / DIVIDE_CELL) * L.cw, p[1] - (s.cut.y / DIVIDE_CELL) * L.ch) < 3;
    plasma(c, L, p[0], p[1], ending ? Math.floor(k * 40) : beat, i, 1, 1, unit);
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
  } else {
    const line = skyline(L, on);
    if (ending === "cut" && s.cut) {
      const cx = (s.cut.x / DIVIDE_CELL) * L.cw;
      const cy = (s.cut.y / DIVIDE_CELL) * L.ch;
      drawWireBack(c, wirePts(L, s.cut.anchor, s.cut.trail, null), k, true);
      drawKept(c, L, s, k, line, low);
      drawCutEnd(c, cx, cy, k, low);
    } else {
      if (wired) drawWireBack(c, wirePts(L, s.anchor, s.trail, [x, y]), k, false);
      else marker(c, x, y, 0, 1 - span(k, 0.5, 0.7) * 0.4, 0.9);
      const run = openRun(L, on, y);
      drawKept(c, L, s, k, line, low);
      drawTimeEnd(c, run.x0, run.x1, run.y, [x, y], wired, k, low);
    }
  }
  readouts(c, L, s, lost ? 1e9 : cutAge);
  c.restore();
}
