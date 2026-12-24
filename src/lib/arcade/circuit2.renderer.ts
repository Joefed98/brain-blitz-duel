/**
 * Circuit Duel as Joe signed it (the December 2026 looks build; docs/design/signed-dec-2026/circuit/): circuitRev 2's whole
 * picture and its finishes. circuitRev 1's rounds keep circuit.renderer.ts.
 *
 * Dark plates edge to edge, each with a crisp pale steel track; only the live route is alight (cyan, white-hot at its core).
 * The next tile is outlined in gold, the two after it in cyan, and a red spark sits where the route would break or leave the
 * board. A used tile's track is a duller steel with three pinholes until its fuse replaces it; the live route's oldest tiles
 * flicker first. The pulse's own tile carries a lock. The Overdrive bar is the foot of the board.
 *
 * Every track is drawn on circuitWire's geometry, so a tap turns the tile it lands on (`circuit2Layout` places both).
 * Display only: read from the state and the round end's moment, with every flicker a hash of the tick. Never imported by the
 * sim or the server replay.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { livesOnCanvas } from "@/lib/gameFrame/placement";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import type { CtLayout, CtRunPicture } from "./circuit.renderer";
import { ctPulsePoint, ctRoute, wirePath } from "./circuitWire.renderer";
import {
  CT_BURN_DEAD_END, CT_BURN_EDGE, CT_COLS, CT_CROSS, CT_DX, CT_DY, CT_E, CT_N, CT_OPP, CT_P_ONE, CT_ROWS, CT_S, CT_W, ctExitFor, ctIndex, ctOnBoard, type CtState,
} from "./circuit";
import type { CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import {
  boltMark, boltPath, clamp, clamp01, cutRect, dash, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, polygon, pulse as hump, radial, rgba, rrect, shards, span,
  strokeLight, TAU, trace, type Ctx, type Point, type Rgb,
} from "./joulzArt.renderer";
import { worldContinuedScene } from "./worldContinued.renderer";

export const CIRCUIT_FINISH_WIN_MS = 3600;
export const CIRCUIT_FINISH_LOSS_MS = 3400;

const CYAN: Rgb = [24, 214, 240];
const GOLD: Rgb = [255, 200, 84];
const RED: Rgb = [255, 44, 84];
const STEEL = "#B7C8D3";
const STEEL_NEW = "#A6CDD8";
const STEEL_USED = "#75879A";

/* ============================== The layout ============================== */

const layouts = new Map<string, CtLayout>();
/** Where everything sits in a canvas W × A: the board the full width from just under the header, the Overdrive bar at the foot. */
export function circuit2Layout(W: number, A: number): CtLayout {
  const key = `${W}x${A}`;
  const hit = layouts.get(key);
  if (hit) return hit;
  const tall = A >= 700;
  const odH = tall ? 45 : 39;
  // The play column keeps its own 16 px under the canvas.
  const foot = 2;
  const odY = A - foot - odH;
  const top = 3;
  const room = odY - (tall ? 7 : 6) - top;
  let cw = (W - 6) / CT_COLS;
  let ch = room / CT_ROWS;
  let by = top;
  if (cw > ch * 1.1) cw = ch * 1.1;
  if (ch > cw * 1.48) {
    ch = cw * 1.48;
    by = top + (room - CT_ROWS * ch) / 2;
  }
  const bw = CT_COLS * cw;
  const bh = CT_ROWS * ch;
  const bx = (W - bw) / 2;
  const L: CtLayout = { W, A, tall, hudH: 0, cw, ch, c: Math.min(cw, ch), bx, by, bw, bh, od: { x: bx + (tall ? 5 : 1), y: odY, w: bw - (tall ? 10 : 2), h: odH } };
  if (layouts.size > 32) layouts.clear();
  layouts.set(key, L);
  return L;
}

/* ============================== The plates ============================== */

function paintFloor(c: Ctx, W: number, A: number): void {
  c.fillStyle = "#03050A";
  c.fillRect(0, 0, W, A);
  c.fillStyle = "rgba(64,98,134,0.14)";
  for (let x = 1; x < W; x += 3) c.fillRect(x, 0, 1, A);
}
/** The play screen's scenery round the canvas (static). */
export const circuit2Scene = worldContinuedScene("circuit2-floor:384x640", (c) => paintFloor(c, 384, 640));

/** One bare plate: its face, thin steel edge, two rivet holes and their scratches. */
function plate(c: Ctx, x: number, y: number, cw: number, ch: number): void {
  const w = cw - 2.6;
  const h = ch - 2.6;
  const px = x + 1.3;
  const py = y + 1.3;
  rrect(c, px, py, w, h, 4.5);
  c.fillStyle = linear(c, px, py, px + w * 0.35, py + h, [[0, "#1A2632"], [0.42, "#0E161F"], [0.7, "#0C131B"], [1, "#121D27"]]);
  c.fill();
  c.strokeStyle = "#24333F";
  c.lineWidth = 1;
  c.stroke();
  for (const [hx, hy, s] of [[px + 7, py + 7, 1], [px + w - 7, py + h - 7, -1]] as const) {
    c.fillStyle = "#04070B";
    c.beginPath();
    c.arc(hx, hy, 1.5, 0, TAU);
    c.fill();
    c.strokeStyle = "#2C3D4B";
    c.lineWidth = 0.7;
    c.stroke();
    c.strokeStyle = "rgba(74,98,118,0.42)";
    c.beginPath();
    c.moveTo(hx + s * 4.5, hy);
    c.lineTo(hx + s * 8, hy);
    c.lineTo(hx + s * 11, hy + s * 3);
    c.moveTo(hx + s * 9, hy);
    c.lineTo(hx + s * 13, hy);
    c.lineTo(hx + s * 16, hy + s * 3.4);
    c.stroke();
  }
}

function paintPlates(c: Ctx, L: CtLayout): void {
  paintFloor(c, L.W, L.A);
  c.fillStyle = "#020306";
  c.fillRect(L.bx - 3, L.by - 3, L.bw + 6, L.bh + 6);
  for (let y = 0; y < CT_ROWS; y++) for (let x = 0; x < CT_COLS; x++) plate(c, L.bx + x * L.cw, L.by + y * L.ch, L.cw, L.ch);
}

/* ============================== The tracks ============================== */

const SIDES = [CT_N, CT_E, CT_S, CT_W] as const;

/** One unlit track: 3 px of pale steel with a collar at each end. */
function track(c: Ctx, L: CtLayout, m: number, colour: string, rot: number, holes: "none" | "used" | "new"): void {
  const { cw, ch } = L;
  const w = clamp(L.c * 0.05, 2.6, 4);
  c.lineCap = "butt";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(2,4,8,0.55)";
  c.lineWidth = w + 2;
  wirePath(c, m, cw, ch, rot);
  c.stroke();
  c.strokeStyle = colour;
  c.lineWidth = w;
  c.stroke();
  if (rot) return;
  c.fillStyle = colour;
  for (const sd of SIDES) {
    if (!(m & sd)) continue;
    const ex = CT_DX[sd]! * (cw / 2 - 4.6);
    const ey = CT_DY[sd]! * (ch / 2 - 4.6);
    c.beginPath();
    c.ellipse(ex, ey, CT_DX[sd] ? 2.9 : w * 0.78, CT_DX[sd] ? w * 0.78 : 2.9, 0, 0, TAU);
    c.fill();
  }
  if (holes === "none") return;
  const at = m === CT_CROSS ? [[0, 0, 0], [0, 0, Math.PI / 2]] : [middle(L, m)];
  for (const [mx, my, a] of at as [number, number, number][]) {
    c.save();
    c.translate(mx, my);
    c.rotate(a);
    if (holes === "used") {
      c.fillStyle = "#0A1016";
      for (const d of m === CT_CROSS ? [-5.5, 5.5] : [-4.6, 0, 4.6]) {
        c.beginPath();
        c.arc(d, 0, 0.95, 0, TAU);
        c.fill();
      }
    } else {
      for (const d of [-3, 3]) {
        c.fillStyle = colour;
        c.beginPath();
        c.arc(d, 0, w * 0.72, 0, TAU);
        c.fill();
        c.fillStyle = "#0A1016";
        c.beginPath();
        c.arc(d, 0, 0.95, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }
}
/** The middle of a straight or a bend in its tile's own frame, and which way it runs there. */
function middle(L: CtLayout, m: number): [number, number, number] {
  const sides = SIDES.filter((sd) => m & sd);
  const [a, b] = sides as unknown as [number, number];
  if (sides.length !== 2 || CT_OPP[a] === b) return [0, 0, m & CT_N ? Math.PI / 2 : 0];
  const o = { bx: -L.cw / 2, by: -L.ch / 2, cw: L.cw, ch: L.ch };
  const p = ctPulsePoint(o, m, 0, 0, a, b, CT_P_ONE / 2);
  const q = ctPulsePoint(o, m, 0, 0, a, b, CT_P_ONE * 0.56);
  return [p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])];
}

/* ============================== The route ============================== */

interface Step {
  x: number;
  y: number;
  from: number;
  to: number;
}

/** The live route, oldest tile first: back from the pulse, or from the tile it last ran when it has just burnt out. */
function liveRoute(s: CtState): Step[] {
  let at: Step | null = null;
  if (s.pulse) at = { x: s.pulse.x, y: s.pulse.y, from: s.pulse.from, to: s.pulse.to };
  else if (s.burnTick >= 0 && s.burnCause === CT_BURN_EDGE) {
    const m = s.grid[ctIndex(s.burnX, s.burnY)]!;
    const out = SIDES.filter((sd) => m & sd && !ctOnBoard(s.burnX + CT_DX[sd]!, s.burnY + CT_DY[sd]!));
    const to = out.find((sd) => {
      const from = ctExitFor(m, sd);
      const px = s.burnX + CT_DX[from]!;
      const py = s.burnY + CT_DY[from]!;
      return ctOnBoard(px, py);
    }) ?? out[0];
    if (to) at = { x: s.burnX, y: s.burnY, from: ctExitFor(m, to), to };
  } else if (s.burnTick >= 0 && s.burnCause === CT_BURN_DEAD_END) {
    let newest = -1;
    for (const sd of SIDES) {
      const x = s.burnX + CT_DX[sd]!;
      const y = s.burnY + CT_DY[sd]!;
      if (!ctOnBoard(x, y)) continue;
      const i = ctIndex(x, y);
      const to = CT_OPP[sd]!;
      if (!(s.grid[i]! & to) || s.spent[i]! <= newest) continue;
      newest = s.spent[i]!;
      at = { x, y, from: ctExitFor(s.grid[i]!, to), to };
    }
  }
  const out: Step[] = [];
  const seen = new Set<string>();
  while (at && out.length < 60) {
    out.push(at);
    const x: number = at.x + CT_DX[at.from]!;
    const y: number = at.y + CT_DY[at.from]!;
    if (!ctOnBoard(x, y)) break;
    const i = ctIndex(x, y);
    const to: number = CT_OPP[at.from]!;
    const key = `${i}:${s.grid[i] === CT_CROSS ? to | at.from : 0}`;
    if (s.spent[i]! < 0 || !(s.grid[i]! & to) || seen.has(key)) break;
    const from: number = ctExitFor(s.grid[i]!, to);
    if (!from || from & (from - 1)) break;
    seen.add(key);
    at = { x, y, from, to };
  }
  return out.reverse();
}

const STEPS = 12;
/** The route as points on the canvas, the last tile only as far as `last` (0 to 1). */
function routePoints(L: CtLayout, route: readonly Step[], last = 1): Point[] {
  const out: Point[] = [];
  route.forEach((st, k) => {
    const end = k === route.length - 1 ? last : 1;
    const n = CT_OPP[st.from] === st.to ? 1 : STEPS;
    for (let i = k ? 1 : 0; i <= n; i++) out.push(ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, (CT_P_ONE * end * i) / n));
  });
  return out;
}
/** A point some way along a list of points (0 to 1 by length), and its heading. */
function along(pts: readonly Point[], k: number): [number, number, number] {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  let left = total * clamp01(k);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const d = Math.hypot(bx - ax, by - ay);
    if (left <= d || i === pts.length - 1) {
      const f = d ? Math.min(1, left / d) : 0;
      return [lerp(ax, bx, f), lerp(ay, by, f), Math.atan2(by - ay, bx - ax)];
    }
    left -= d;
  }
  return [pts[0]?.[0] ?? 0, pts[0]?.[1] ?? 0, 0];
}

/** The live wire: white-hot, cyan round it, its light spilling on the plates. */
function liveWire(c: Ctx, pts: readonly Point[], a: number, od: boolean, low: boolean): void {
  if (pts.length < 2 || a <= 0) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.lineCap = "butt";
  c.lineJoin = "round";
  trace(c, pts);
  if (!low) {
    c.strokeStyle = rgba(CYAN, od ? 0.13 : 0.09);
    c.lineWidth = od ? 36 : 29;
    c.stroke();
  }
  c.strokeStyle = rgba(CYAN, od ? 0.26 : 0.2);
  c.lineWidth = od ? 25 : 20;
  c.stroke();
  c.strokeStyle = "#0FCBE8";
  c.lineWidth = od ? 14.5 : 12.6;
  c.stroke();
  c.strokeStyle = "#8FF4FF";
  c.lineWidth = od ? 10 : 8;
  c.stroke();
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = od ? 6.6 : 4.8;
  c.stroke();
  c.globalAlpha = was;
}

/** A tile's outline as light. */
function frame(c: Ctx, L: CtLayout, x: number, y: number, rgb: Rgb, core: string, w: number, a: number, reach: number, cut: boolean): void {
  if (a <= 0.01) return;
  const px = L.bx + x * L.cw + 2.4;
  const py = L.by + y * L.ch + 2.4;
  if (cut) cutRect(c, px, py, L.cw - 4.8, L.ch - 4.8, 4);
  else rrect(c, px, py, L.cw - 4.8, L.ch - 4.8, 4.5);
  strokeLight(c, rgb, core, w, a, reach);
}
function tint(c: Ctx, L: CtLayout, x: number, y: number, style: string | CanvasGradient): void {
  rrect(c, L.bx + x * L.cw + 1.3, L.by + y * L.ch + 1.3, L.cw - 2.6, L.ch - 2.6, 4.5);
  c.fillStyle = style;
  c.fill();
}
/** A tile's track in light: the next one's in gold, the two after it in pale cyan. */
function litTrack(c: Ctx, L: CtLayout, x: number, y: number, m: number, rgb: Rgb, core: string, a = 1): void {
  c.save();
  c.translate(L.bx + (x + 0.5) * L.cw, L.by + (y + 0.5) * L.ch);
  wirePath(c, m, L.cw, L.ch);
  c.lineCap = "butt";
  c.globalAlpha *= a;
  c.strokeStyle = rgba(rgb, 0.24);
  c.lineWidth = 8;
  c.stroke();
  c.strokeStyle = core;
  c.lineWidth = clamp(L.c * 0.058, 3, 4.4);
  c.stroke();
  c.restore();
}

/** A spark with live legs: the pulse (blue) and the warning where the route fails (red). */
function spark(c: Ctx, x: number, y: number, r: number, rgb: Rgb, leg: string, beat: number, a = 1): void {
  glow(c, x, y, r * 7, rgb, 0.62 * a);
  glow(c, x, y, r * 3.6, rgb, 0.9 * a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.lineJoin = "round";
  c.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * TAU + hash(beat, i) * 0.5;
    const far = r * (3.4 + 2.6 * hash(beat, i + 20));
    trace(c, boltPath(x + Math.cos(ang) * r * 1.2, y + Math.sin(ang) * r * 1.2, x + Math.cos(ang) * far, y + Math.sin(ang) * far, far * 0.3, beat * 31 + i, r * 1.1));
    c.strokeStyle = rgba(rgb, 0.5);
    c.lineWidth = r * 0.72;
    c.stroke();
    c.strokeStyle = leg;
    c.lineWidth = r * 0.28;
    c.stroke();
    const dot = far * (1.1 + 0.25 * hash(beat, i + 40));
    c.fillStyle = "#FFFFFF";
    c.fillRect(x + Math.cos(ang + 0.2) * dot - 0.6, y + Math.sin(ang + 0.2) * dot - 0.6, 1.3, 1.3);
  }
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.globalAlpha = was;
}

/** The small ringed terminal a source sits on, at the board's edge. */
function terminal(c: Ctx, x: number, y: number): void {
  c.fillStyle = "#04141A";
  c.beginPath();
  c.arc(x, y, 5.4, 0, TAU);
  c.fill();
  c.strokeStyle = "#1FD6EC";
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(x, y, 4, 0, TAU);
  c.stroke();
  c.fillStyle = "#D9FBFF";
  c.beginPath();
  c.arc(x, y, 1.5, 0, TAU);
  c.fill();
}

/** The waiting spark on its launch puck: its ring is the countdown. */
function puck(c: Ctx, x: number, y: number, r: number, left: number, tick: number): void {
  c.fillStyle = "rgba(0,0,0,0.55)";
  c.beginPath();
  c.arc(x, y + 5, r * 1.05, 0, TAU);
  c.fill();
  c.fillStyle = "#04060A";
  c.beginPath();
  c.arc(x, y + 2.4, r, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#2A3540"], [0.4, "#0F151C"], [1, "#05080C"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#070B11";
  c.beginPath();
  c.arc(x, y, r * 0.86, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(24,214,240,0.22)";
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(x, y, r * 0.8, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(x, y, r * 0.8, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(1 - left));
  strokeLight(c, CYAN, "#4CEBFF", 2.6, 1, 4);
  c.fillStyle = radial(c, x, y, 1, r * 0.62, [[0, "#16232F"], [1, "#080D14"]]);
  c.beginPath();
  c.arc(x, y, r * 0.62, 0, TAU);
  c.fill();
  glow(c, x, y, r * 0.5, CYAN, 0.25 + 0.15 * Math.sin(tick / 7));
  boltMark(c, x, y, r * 0.76);
  c.fillStyle = "#EAFBFF";
  c.fill();
}

/** The sparks left, top left under the header. */
function lives(c: Ctx, L: CtLayout, s: CtState): void {
  if (!livesOnCanvas(s.sparks)) return;
  const n = s.lv.sparks;
  const h = 14;
  const w = 15 * n + 8;
  const x = Math.max(8, L.bx + 5);
  const y = L.by + 1;
  const any = s.sparks > 0;
  if (any) glow(c, x + w / 2, y + h / 2, w * 0.7, GOLD, 0.3);
  rrect(c, x, y, w, h, 7);
  c.fillStyle = any ? "rgba(74,66,46,0.94)" : "rgba(8,12,17,0.92)";
  c.fill();
  c.strokeStyle = any ? "#B9A77E" : "#46525C";
  c.lineWidth = 1.2;
  c.stroke();
  for (let i = 0; i < n; i++) {
    const cx = x + 11.5 + i * 15;
    const cy = y + h / 2;
    if (i < s.sparks) {
      glow(c, cx, cy, 8, GOLD, 0.9);
      c.fillStyle = "#FFF3CF";
      c.beginPath();
      c.arc(cx, cy, 3.4, 0, TAU);
      c.fill();
    } else {
      const age = s.burnTick >= 0 && i === s.sparks && !s.ended ? s.tick - s.burnTick : 99;
      if (age < 40) glow(c, cx, cy, 12, RED, 1 - age / 40);
      c.strokeStyle = age < 40 ? "#FF5A78" : "#4B5762";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(cx, cy, 3.2, 0, TAU);
      c.stroke();
    }
  }
}

function lock(c: Ctx, x: number, y: number): void {
  c.strokeStyle = "#D7F2FF";
  c.lineWidth = 1.7;
  c.beginPath();
  c.arc(x, y - 1.6, 2.9, Math.PI, 0);
  c.lineTo(x + 2.9, y + 1.4);
  c.moveTo(x - 2.9, y - 1.6);
  c.lineTo(x - 2.9, y + 1.4);
  c.stroke();
  c.fillStyle = "#FFFFFF";
  rrect(c, x - 5, y + 0.4, 10, 8.4, 1.8);
  c.fill();
}

/* ============================== The Overdrive bar ============================== */

function bar(c: Ctx, L: CtLayout, on: boolean, tick: number, dim: number): void {
  const b = L.od;
  rrect(c, b.x - 2.5, b.y - 2.5, b.w + 5, b.h + 6, 11);
  c.fillStyle = "#050A10";
  c.fill();
  rrect(c, b.x, b.y, b.w, b.h, 9);
  c.fillStyle = on
    ? linear(c, 0, b.y, 0, b.y + b.h, [[0, "#35D9EE"], [0.3, "#149DB6"], [0.75, "#0B6C84"], [1, "#25B8D0"]])
    : linear(c, 0, b.y, 0, b.y + b.h, [[0, "#13586A"], [0.28, "#0D3442"], [0.7, "#0A2432"], [1, "#0F4352"]]);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = radial(c, b.x + b.w / 2, b.y + b.h / 2, 4, b.w * 0.42, [[0, on ? "rgba(214,252,255,0.45)" : "rgba(44,170,196,0.26)"], [1, "rgba(44,170,196,0)"]]);
  c.fillRect(b.x, b.y, b.w, b.h);
  c.restore();
  rrect(c, b.x, b.y, b.w, b.h, 9);
  strokeLight(c, CYAN, on ? "#D8FCFF" : "#27D3E8", 2, 1, on ? 8 : 3.5);
  const cy = b.y + b.h / 2;
  c.lineCap = "butt";
  c.lineJoin = "miter";
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const run = on ? 0.35 + 0.65 * Math.max(0, Math.cos((tick / 14 + j / 3) * TAU)) : 1;
      const x = side < 0 ? b.x + 30 + j * 11 : b.x + b.w - 30 - j * 11;
      c.strokeStyle = on ? `rgba(255,255,255,${run.toFixed(3)})` : "#2FE4F8";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, cy - 10);
      c.lineTo(x - side * 7, cy);
      c.lineTo(x, cy + 10);
      c.stroke();
    }
  }
  c.font = `800 ${L.tall ? 18 : 17.5}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = on ? "#021A20" : "#F3FBFF";
  c.fillText("Overdrive\u2002" + "1.9×", b.x + b.w / 2, cy + 1);
  if (dim > 0) {
    rrect(c, b.x - 5, b.y - 5, b.w + 10, b.h + 10, 12);
    c.fillStyle = `rgba(2,4,8,${(0.7 * dim).toFixed(3)})`;
    c.fill();
  }
}

/* ============================== A break ============================== */

/** A plate blown apart: red-hot, lightning over it, pieces of its rim thrown out. `k` 0 to 1 is how far it has flown. */
function brokenPlate(c: Ctx, L: CtLayout, x: number, y: number, k: number, a: number, seed: number, cracks: number): void {
  if (a <= 0) return;
  const px = L.bx + x * L.cw;
  const py = L.by + y * L.ch;
  const cx = px + L.cw / 2;
  const cy = py + L.ch / 2;
  c.save();
  c.globalAlpha *= a;
  glow(c, cx, cy, L.ch * 1.25, RED, 0.45);
  tint(c, L, x, y, radial(c, cx, cy, 2, L.ch * 0.62, [[0, "#D0143A"], [0.55, "#7C0C24"], [1, "#4A0A18"]]));
  // As it cracks it burns down to a dark ember.
  if (cracks > 0) tint(c, L, x, y, `rgba(26,4,10,${(0.72 * cracks).toFixed(3)})`);
  frame(c, L, x, y, RED, "#FF6A84", 2, 1 - 0.45 * cracks, 5, false);
  // Black cracks run out past the plate, wide at the heart and red along both sides.
  if (cracks > 0) {
    const paths = Array.from({ length: 12 }, (_, i) => {
      const ang = (i / 12) * TAU + hash(seed, i) * 0.5;
      const far = L.c * (0.55 + 0.95 * hash(seed, i + 30)) * cracks;
      return boltPath(cx, cy, cx + Math.cos(ang) * far, cy + Math.sin(ang) * far, far * 0.42, seed + i, 7);
    });
    c.lineJoin = "miter";
    c.lineCap = "butt";
    for (const [outer, near, col] of [[2.9, 6.4, "#E62C52"], [1.1, 4.4, "#0A0306"]] as const)
      for (const pts of paths) {
        c.strokeStyle = col;
        trace(c, pts);
        c.lineWidth = outer;
        c.stroke();
        trace(c, pts.slice(0, Math.max(2, Math.ceil(pts.length * 0.42))));
        c.lineWidth = near;
        c.stroke();
      }
  }
  const lit = 1 - cracks * 0.75;
  if (lit > 0.05) {
    for (let i = 0; i < 4; i++) {
      const ay = py + L.ch * (0.2 + 0.2 * i);
      const pts = boltPath(px + 3, ay, px + L.cw - 3, py + L.ch * (0.84 - 0.2 * i), L.ch * 0.16, seed + 60 + i, 5);
      trace(c, pts);
      strokeLight(c, RED, "#FFE4E8", 1.5, lit, 3);
    }
  }
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU + 0.5 + hash(seed, i + 90) * 0.7;
    const far = L.c * lerp(0.35, 0.86, easeOut(k)) * (0.85 + 0.3 * hash(seed, i + 95));
    const qx = clamp(cx + Math.cos(ang) * far, 4, L.W - 4);
    const qy = cy + Math.sin(ang) * far * 1.05;
    const r = L.c * (0.15 + 0.06 * hash(seed, i + 99));
    const pts: [number, number][] = [];
    for (let j = 0; j < 5; j++) {
      const b = (j / 5) * TAU + ang * 2 + k * 1.4;
      const rr = r * (0.82 + 0.3 * hash(seed + i, j));
      pts.push([qx + Math.cos(b) * rr, qy + Math.sin(b) * rr]);
    }
    polygon(c, pts);
    c.fillStyle = linear(c, qx - r, qy - r, qx + r, qy + r, [[0, "#3A4A58"], [0.6, "#1B222B"], [1, "#4A1622"]]);
    c.fill();
    c.strokeStyle = "#08080C";
    c.lineWidth = 4;
    c.stroke();
    c.beginPath();
    c.moveTo(pts[0]![0], pts[0]![1]);
    for (const p of pts.slice(1, 4)) c.lineTo(p[0], p[1]);
    c.strokeStyle = "#FF3F62";
    c.lineWidth = 1.7;
    c.stroke();
  }
  c.restore();
}

/** Where a burn-out struck: the edge the pulse could not cross. */
function strikePoint(L: CtLayout, s: CtState, route: readonly Step[]): [number, number] {
  const last = route[route.length - 1];
  if (last) return ctPulsePoint(L, last.from | last.to, last.x, last.y, last.from, last.to, CT_P_ONE);
  return [L.bx + (s.burnX + 0.5) * L.cw, L.by + (s.burnY + 0.5) * L.ch];
}

/** A burn-out with sparks still in hand: the route behind it goes red and dies while the plate blows. */
function burnt(c: Ctx, L: CtLayout, s: CtState): void {
  const age = s.burnTick >= 0 ? s.tick - s.burnTick : 1e9;
  if (age >= 66) return;
  const a = 1 - span(age, 30, 66);
  const route = liveRoute({ ...s, pulse: null });
  for (const st of route) {
    const cx = L.bx + (st.x + 0.5) * L.cw;
    const cy = L.by + (st.y + 0.5) * L.ch;
    tint(c, L, st.x, st.y, radial(c, cx, cy, 2, L.ch * 0.6, [[0, `rgba(190,22,50,${(0.5 * a).toFixed(3)})`], [1, `rgba(90,14,30,${(0.28 * a).toFixed(3)})`]]));
    frame(c, L, st.x, st.y, RED, "#B43A52", 1, 0.7 * a, 2, false);
  }
  if (route.length) {
    trace(c, routePoints(L, route));
    c.lineCap = "butt";
    c.globalAlpha = a;
    c.strokeStyle = "#E8A3AE";
    c.lineWidth = 4.4;
    c.stroke();
    c.strokeStyle = "#C51F43";
    c.lineWidth = 2;
    c.stroke();
    c.globalAlpha = 1;
  }
  const seed = s.burnTick + 3;
  const k = age / 34;
  if (s.burnCause === CT_BURN_EDGE) {
    const [x, y] = strikePoint(L, s, route);
    glow(c, x, y, L.ch * 1.1, RED, a);
    flare(c, x, y, L.c * 0.5, L.c * 1.1, 8, "#FF9DB0", a);
    shards(c, x, y, 26, L.c * 1.9, Math.min(0.99, k), seed, ["#FF4F72", "#FF8FA6"], 1, 18);
  } else {
    brokenPlate(c, L, s.burnX, s.burnY, Math.min(1, k), a, seed, 0);
    const [x, y] = strikePoint(L, s, route);
    shards(c, x, y, 22, L.c * 1.7, Math.min(0.99, k), seed, ["#FF4F72", "#FF8FA6"], 1, 18);
  }
}

/* ============================== The board ============================== */

interface BoardOpts {
  /** The finish draws the route itself. */
  bare?: boolean;
}

function drawTracks(c: Ctx, L: CtLayout, s: CtState, live: ReadonlySet<number>): void {
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      const i = ctIndex(x, y);
      const used = s.spent[i]! >= 0 && !live.has(i);
      const laid = s.laid[i]! >= 0 ? s.tick - s.laid[i]! : -1;
      const turned = s.turned[i]! >= 0 ? s.tick - s.turned[i]! : -1;
      const rot = turned >= 0 && turned < 6 && !s.ended ? (-Math.PI / 2) * (1 - turned / 6) ** 2 : 0;
      c.save();
      c.translate(L.bx + (x + 0.5) * L.cw, L.by + (y + 0.5) * L.ch);
      if (rot) {
        c.beginPath();
        c.rect(-L.cw / 2, -L.ch / 2, L.cw, L.ch);
        c.clip();
      }
      if (laid >= 0 && laid < 18 && !s.ended) glow(c, 0, 0, L.c * 0.6, CYAN, 0.5 * (1 - laid / 18));
      const fuse = used ? clamp01((s.tick - s.spent[i]!) / s.lv.fadeTicks) : 0;
      if (fuse > 0.72 && Math.floor(s.tick / 6) % 2) c.globalAlpha = 0.45;
      track(c, L, s.grid[i]!, used ? STEEL_USED : laid >= 0 ? STEEL_NEW : STEEL, rot, used ? "used" : laid >= 0 ? "new" : "none");
      c.restore();
    }
}

/** The two loose ends a turn leaves behind for a moment: a curl of cyan off each side, its spark dying. */
function turnSparks(c: Ctx, L: CtLayout, s: CtState): void {
  for (let i = 0; i < s.turned.length; i++) {
    const age = s.turned[i]! >= 0 ? s.tick - s.turned[i]! : 99;
    if (age > 16) continue;
    const a = 1 - age / 16;
    const x = i % CT_COLS;
    const cx = L.bx + (x + 0.5) * L.cw;
    const cy = L.by + ((i - x) / CT_COLS + 0.5) * L.ch;
    const r = L.c * (0.3 + 0.1 * (age / 16));
    for (const side of [0, Math.PI]) {
      const from = side + 0.5 + age * 0.05;
      c.beginPath();
      c.arc(cx, cy, r, from, from + 0.95);
      c.globalAlpha = a;
      strokeLight(c, CYAN, "#9EEFFA", 1.3, 1, 2);
      const ex = cx + Math.cos(from) * r;
      const ey = cy + Math.sin(from) * r;
      glow(c, ex, ey, 9, CYAN, 1);
      c.fillStyle = "#E9FDFF";
      c.beginPath();
      c.arc(ex, ey, 2, 0, TAU);
      c.fill();
      c.strokeStyle = "#D4E4EA";
      c.lineWidth = 1.2;
      for (const d of [-0.7, 0, 0.7]) {
        const ang = from - Math.PI / 2 + d;
        c.beginPath();
        c.moveTo(ex + Math.cos(ang) * 4, ey + Math.sin(ang) * 4);
        c.lineTo(ex + Math.cos(ang) * 8.5, ey + Math.sin(ang) * 8.5);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
}

function play(c: Ctx, L: CtLayout, s: CtState, cursor: { x: number; y: number } | null, low: boolean, o: BoardOpts = {}): void {
  const route = s.pulse ? liveRoute(s) : [];
  const live = new Set((s.ended ? liveRoute(s) : route).map((st) => ctIndex(st.x, st.y)));
  const ahead = ctRoute(s, 2);
  drawTracks(c, L, s, live);
  if (o.bare) return;
  burnt(c, L, s);

  const src = s.src;
  const ex = L.bx + (src.x + 0.5 + CT_DX[src.side]! * 0.5) * L.cw;
  const ey = L.by + (src.y + 0.5 + CT_DY[src.side]! * 0.5) * L.ch;
  const next = ahead.cells[0] ?? (ahead.end?.kind === "dead" ? { x: ahead.end.x, y: ahead.end.y, from: 0, to: 0 } : null);

  // The two tiles after the next: a cool outline and their track lit.
  for (const cell of ahead.cells.slice(1)) {
    tint(c, L, cell.x, cell.y, linear(c, 0, L.by + cell.y * L.ch, 0, L.by + (cell.y + 1) * L.ch, [[0, "rgba(10,72,82,0.62)"], [1, "rgba(6,44,52,0.5)"]]));
    frame(c, L, cell.x, cell.y, CYAN, "#2A97A6", 1.6, 0.9, 1.4, false);
    litTrack(c, L, cell.x, cell.y, cell.from | cell.to, CYAN, "#A8EDF7");
  }
  // The next tile.
  if (next) {
    const nx = L.bx + (next.x + 0.5) * L.cw;
    const ny = L.by + (next.y + 0.5) * L.ch;
    tint(c, L, next.x, next.y, radial(c, nx, ny, 3, L.ch * 0.62, [[0, "rgba(96,70,26,0.85)"], [0.7, "rgba(46,34,16,0.8)"], [1, "rgba(120,88,34,0.8)"]]));
    if (next.from) litTrack(c, L, next.x, next.y, next.from | next.to, GOLD, "#FFE58F");
    else {
      c.save();
      c.translate(nx, ny);
      track(c, L, s.grid[ctIndex(next.x, next.y)]!, "#FFE58F", 0, "none");
      c.restore();
    }
    frame(c, L, next.x, next.y, GOLD, "#FFE39A", 2.8, 1, 5, false);
  }

  if (!low || s.tick % 2 === 0) turnSparks(c, L, s);

  // The live route.
  if (s.pulse) {
    const { x, y } = s.pulse;
    tint(c, L, x, y, radial(c, L.bx + (x + 0.5) * L.cw, L.by + (y + 0.62) * L.ch, 2, L.ch * 0.7, [[0, "rgba(10,74,128,0.75)"], [1, "rgba(8,34,62,0.35)"]]));
    // The oldest tiles flicker as their fuse runs out; the rest is one clean wire.
    let old = 0;
    while (old < route.length - 1 && (s.tick - s.spent[ctIndex(route[old]!.x, route[old]!.y)]!) / s.lv.fadeTicks > 0.76) old++;
    const part = s.pulse.p / CT_P_ONE;
    if (old) liveWire(c, routePoints(L, route.slice(0, old)), Math.floor(s.tick / 5) % 2 ? 0.34 : 0.62, false, low);
    liveWire(c, routePoints(L, route.slice(old), part), 1, s.od === 1, low);
    const first = route[0]!;
    if (!ctOnBoard(first.x + CT_DX[first.from]!, first.y + CT_DY[first.from]!)) terminal(c, ...ctPulsePoint(L, first.from | first.to, first.x, first.y, first.from, first.to, 0));
  }

  // Where it would break, or leave the board.
  if (ahead.end) {
    const e = ahead.end;
    const last = ahead.cells[ahead.cells.length - 1] ?? s.pulse;
    if (last) {
      const [wx, wy] = ctPulsePoint(L, last.from | last.to, last.x, last.y, last.from, last.to, CT_P_ONE);
      const beat = 0.85 + 0.15 * Math.sin(s.tick / 5);
      spark(c, clamp(wx, 5, L.W - 5), Math.max(5, wy), L.c * 0.072, RED, "#FF5C7C", Math.floor(s.tick / 5) + 400, beat);
    } else if (e.kind === "dead") spark(c, clamp(ex, 5, L.W - 5), Math.max(5, ey), L.c * 0.072, RED, "#FF5C7C", Math.floor(s.tick / 5) + 400);
  }

  if (s.pulse) {
    const [qx, qy] = ctPulsePoint(L, s.pulse.from | s.pulse.to, s.pulse.x, s.pulse.y, s.pulse.from, s.pulse.to, s.pulse.p);
    lock(c, L.bx + s.pulse.x * L.cw + 14, L.by + s.pulse.y * L.ch + 12);
    spark(c, qx, qy, L.c * (s.od ? 0.105 : 0.086), [18, 150, 255], "#7FE9FF", Math.floor(s.tick / (s.od ? 2 : 4)));
  } else if (!s.ended) {
    terminal(c, ex, ey);
    puck(c, L.bx + (src.x + 0.5) * L.cw, L.by + (src.y + 0.5) * L.ch, L.c * 0.42, s.wait / (src.k === 0 ? s.lv.firstWait : s.lv.relaunchWait), s.tick);
  }

  if (cursor) {
    cutRect(c, L.bx + cursor.x * L.cw + 5, L.by + cursor.y * L.ch + 5, L.cw - 10, L.ch - 10, 5);
    dash(c, [5, 4]);
    c.strokeStyle = "#EAFBFF";
    c.lineWidth = 2;
    c.stroke();
    dash(c, []);
  }
}

/* ============================== The finishes ============================== */

/** There is no "out of time": reaching the buzzer is a win (Joe, 24 December). */
export type Circuit2End = "win" | "break" | "exit";

/** Which finish an ended run plays: still live at the buzzer is the win; a burn-out by how it burnt. */
export function circuit2End(s: Pick<CtState, "ended" | "burnCause">): Circuit2End {
  if (s.ended !== 2) return "win";
  return s.burnCause === CT_BURN_EDGE ? "exit" : "break";
}

export function circuit2HoldMs(s: CtState): number {
  if (!s.ended) return 0;
  return s.ended === 2 ? CIRCUIT_FINISH_LOSS_MS : CIRCUIT_FINISH_WIN_MS;
}

/** The route as the finish shows it: a broad cyan band with a gold chevron at each bend and a scale on each straight. */
function band(c: Ctx, L: CtLayout, route: readonly Step[], pts: readonly Point[], last: number, gold: number, low: boolean): void {
  if (pts.length < 2) return;
  c.lineCap = "butt";
  c.lineJoin = "round";
  trace(c, pts);
  if (!low) {
    c.strokeStyle = rgba(CYAN, 0.1);
    c.lineWidth = 34;
    c.stroke();
  }
  c.strokeStyle = rgba(CYAN, 0.22);
  c.lineWidth = 23;
  c.stroke();
  c.strokeStyle = "#12B4D4";
  c.lineWidth = 14;
  c.stroke();
  c.strokeStyle = "#2BE3F8";
  c.lineWidth = 9.5;
  c.stroke();
  c.strokeStyle = "#9DF8FF";
  c.lineWidth = 3.6;
  c.stroke();
  if (gold > 0) {
    c.strokeStyle = `rgba(255,222,140,${(0.75 * gold).toFixed(3)})`;
    c.lineWidth = 0.9;
    for (const side of [-1, 1]) {
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const [ax, ay] = pts[Math.max(0, i - 1)]!;
        const [bx, by] = pts[Math.min(pts.length - 1, i + 1)]!;
        const d = Math.hypot(bx - ax, by - ay) || 1;
        const px = x - ((by - ay) / d) * 8.4 * side;
        const py = y + ((bx - ax) / d) * 8.4 * side;
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.stroke();
    }
  }
  route.forEach((st, k) => {
    const upTo = k === route.length - 1 ? last : 1;
    if (CT_OPP[st.from] === st.to) {
      if (k === route.length - 1) return;
      c.strokeStyle = "rgba(214,252,255,0.85)";
      c.lineWidth = 1.2;
      for (let j = 1; j <= 5; j++) {
        const [x, y] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, (CT_P_ONE * j) / 6);
        const across = CT_DX[st.from] ? 0 : 1;
        c.beginPath();
        c.moveTo(x - 6.4 * across, y - 6.4 * (1 - across));
        c.lineTo(x + 6.4 * across, y + 6.4 * (1 - across));
        c.stroke();
      }
      return;
    }
    for (const f of [0.02, 0.56]) {
      if (f > upTo || (k === 0 && f < 0.1)) continue;
      const [x, y] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, CT_P_ONE * f);
      const [x2, y2] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, CT_P_ONE * (f + 0.04));
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(y2 - y, x2 - x));
      c.lineJoin = "miter";
      for (const [w, col, off] of [[7.4, "#0B0A08", -1.6], [3.7, "#FFD98C", 0]] as const) {
        c.beginPath();
        c.moveTo(-4.4 + off, -6.4);
        c.lineTo(1.8 + off, 0);
        c.lineTo(-4.4 + off, 6.4);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
      c.restore();
    }
  });
}

/** The pulse held at the end of the route. */
function orb(c: Ctx, x: number, y: number, warm: boolean): void {
  glow(c, x, y, 44, warm ? [255, 232, 180] : [222, 246, 255], 0.55);
  glow(c, x, y, 20, [255, 250, 230], 0.9);
  c.fillStyle = "#FFFBEF";
  c.beginPath();
  c.arc(x, y, 9.6, 0, TAU);
  c.fill();
  c.strokeStyle = warm ? "#EBC98A" : "#CFE6EC";
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, 5, 0, TAU);
  c.stroke();
}
function star(c: Ctx, x: number, y: number, r: number, rgb: Rgb, core: string, a: number): void {
  if (a <= 0.01) return;
  glow(c, x, y, r * 1.15, rgb, 0.8 * a);
  glow(c, x, y, r * 0.5, [255, 255, 248], a);
  flare(c, x, y, r * 1.35, r * 0.1, r * 0.1, core, a);
  flare(c, x, y, r * 0.24, r, r * 0.2, core, a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a * 0.7;
  c.strokeStyle = core;
  c.lineWidth = 0.9;
  c.beginPath();
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    c.moveTo(x, y);
    c.lineTo(x + dx * r * 0.5, y + dy * r * 0.5);
  }
  c.stroke();
  c.globalAlpha = was;
}

/** A point some way round the board and its bar. */
function rim(L: CtLayout, k: number): [number, number] {
  const x0 = L.bx + 3;
  const y0 = L.by + 6;
  const w = L.bw - 6;
  const h = L.od.y + L.od.h / 2 - y0;
  let d = (((k % 1) + 1) % 1) * 2 * (w + h);
  if (d < w) return [x0 + d, y0];
  d -= w;
  if (d < h) return [x0 + w, y0 + d];
  d -= h;
  if (d < w) return [x0 + w - d, y0 + h];
  return [x0, y0 + h - (d - w)];
}

function progress(c: Ctx, s: CtState, still: boolean): number {
  if (still) return 1;
  const end = roundEndNow("circuit");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  return clamp01(finishPlaqueAge(c, s.endTick * 4 + s.ended) / circuit2HoldMs(s));
}

function finish(c: Ctx, L: CtLayout, s: CtState, how: Circuit2End, p: number, low: boolean): void {
  const route = liveRoute(s);
  const part = s.pulse ? s.pulse.p / CT_P_ONE : 1;
  const pts = routePoints(L, route, part);
  const strike: [number, number] = pts.length ? [pts[pts.length - 1]![0], pts[pts.length - 1]![1]] : strikePoint(L, s, route);
  const [sx, sy] = strike;
  const lost = how === "break" || how === "exit";
  const beat = Math.floor(p * 40);
  const lossSeed = s.endTick + 11;

  // The lights go out from a break.
  if (lost) {
    c.fillStyle = `rgba(2,3,6,${(0.62 * easeInOut(span(p, 0.12, 0.6))).toFixed(3)})`;
    c.fillRect(0, 0, L.W, L.by + L.bh + 3);
  }

  // The win's gold wave opens over the plates.
  if (how === "win") {
    const front = span(p, 0.12, 0.8) * 18;
    for (let y = 0; y < CT_ROWS; y++)
      for (let x = 0; x < CT_COLS; x++) {
        const d = Math.hypot(L.bx + (x + 0.5) * L.cw - sx, L.by + (y + 0.5) * L.ch - sy) / L.c;
        const a = 0.42 * hump(front - d, 0, 1, 2.6, 4.4);
        if (a > 0.02) frame(c, L, x, y, [226, 196, 130], "#D8C08C", 1.2, a, 3, true);
      }
  }

  if (how === "break") brokenPlate(c, L, s.burnX, s.burnY, span(p, 0.02, 0.3), 1, lossSeed, easeOut(span(p, 0.08, 0.5)));

  // The route's own tiles light: from the end back to its source.
  route.forEach((st, k) => {
    const back = (route.length - 1 - k) / Math.max(1, route.length - 1);
    const at = how === "win" ? lerp(0.12, 0.42, 1 - back) : lerp(0.24, 0.72, back);
    const a = easeOut(span(p, at, at + 0.14));
    if (how === "win") frame(c, L, st.x, st.y, [255, 228, 128], "#FFF2A6", 1.9, Math.max(0.35 * span(p, 0.02, 0.1), a), 5, true);
    else {
      if (a > 0) tint(c, L, st.x, st.y, `rgba(2,10,16,${(0.4 * a).toFixed(3)})`);
      frame(c, L, st.x, st.y, CYAN, "#36E9FB", 2, Math.max(0.16, a), 8, true);
    }
  });
  band(c, L, route, pts, part, how === "win" ? easeOut(span(p, 0.4, 0.62)) : 0, low);

  // The burst where the run ended.
  if (how === "win") {
    // The joints between its tiles shine.
    route.forEach((st, k) => {
      if (!k) return;
      const [x, y] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, 0);
      glow(c, x, y, 13, [226, 252, 255], 0.95 * easeOut(span(p, 0.24, 0.42)));
    });
    shards(c, sx, sy, low ? 26 : 60, L.c * 2.3, span(p, 0.03, 0.4) * 0.999, lossSeed, ["#FFE9A8", "#FFD064", "#FFF8DE"], 1.35, 26);
    orb(c, sx, sy, true);
    star(c, sx, sy, 46, GOLD, "#FFFDF0", hump(p, 0.01, 0.06, 0.12, 0.26));
    if (pts.length > 1) {
      const run = span(p, 0.3, 0.84);
      for (const off of [0, 0.55]) {
        const [x, y] = along(pts, off + run * (1 - off));
        star(c, x, y, 30, [255, 246, 214], "#FFFFFF", hump(p, 0.3, 0.36, 0.76, 0.84));
      }
    }
    // Two stars run the board's edge from its right side: one home to the three sparks, one to the middle of the bar.
    const turn = easeInOut(span(p, 0.48, 0.74));
    const w = L.bw - 6;
    const h = L.od.y + L.od.h / 2 - (L.by + 6);
    const round = 2 * (w + h);
    const from = (w + h * 0.5) / round;
    const seen = hump(p, 0.48, 0.53, 0.78, 0.86);
    for (const to of [(L.bx + 5 + 15 * s.lv.sparks) / round, (w + h + w / 2) / round]) {
      const at = lerp(from, to, turn);
      const back = Math.sign(from - to);
      for (let j = low ? 3 : 7; j > 0 && turn < 1; j--) {
        const [tx, ty] = rim(L, at + back * j * 0.011);
        glow(c, tx, ty, 15 - j, GOLD, 0.6 * (1 - j / 8) * seen);
      }
      const [x, y] = rim(L, at);
      star(c, x, y, 34, GOLD, "#FFFDF2", seen);
    }
    // The sparks still held blaze as it reaches them.
    const blaze = hump(p, 0.7, 0.76, 0.8, 0.9);
    if (s.sparks > 0) for (let i = 0; i < s.sparks; i++) glow(c, Math.max(8, L.bx + 5) + 11.5 + i * 15, L.by + 8, 17, [255, 250, 226], blaze);
  } else {
    const ix = clamp(sx, 2, L.W - 2);
    const bang = hump(p, 0, 0.03, 0.34, 0.66);
    const bolts = hump(p, 0.03, 0.08, 0.4, 0.54);
    glow(c, ix, sy, L.ch * 1.5, RED, 0.75 * bang);
    shards(c, ix, sy, low ? 30 : 84, L.c * 3.4, span(p, 0.02, 0.62) * 0.999, lossSeed, ["#FF3F68", "#FF6F92", "#FF9DB6"], 1.25, 40);
    if (bolts > 0.01) {
      const reach = lerp(1.1, 3, easeOut(span(p, 0.03, 0.3)));
      const ends: [number, number][] = how === "exit"
        ? [[ix - L.cw * 0.5, sy - L.ch * reach * 0.9], [ix - L.cw * reach * 0.95, sy - L.ch * 1.5], [ix - L.cw * reach * 0.8, sy + L.ch * 0.9], [ix - L.cw * 0.45, sy + L.ch * reach * 0.8]]
        : [[ix - L.cw * 0.3, sy - L.ch * reach], [ix - L.cw * 0.4, sy + L.ch * reach]];
      ends.forEach(([x, y], i) => {
        trace(c, boltPath(ix, sy, x, y, L.c * 0.62, lossSeed + i * 7 + Math.floor(beat / 3), 6));
        strokeLight(c, RED, "#FFE6EE", 2.2, bolts, 6);
      });
    }
    flare(c, ix, sy, L.ch * 0.6, 3.4, 4, "#FFD0E0", 0.8 * Math.max(bang, 0) * (1 - span(p, 0.4, 0.55)));
    flare(c, ix, sy, 8, L.ch * 0.98, 7, "#FF8FBE", Math.max(bang, 0) * (1 - span(p, 0.5, 0.66)));
    // The light runs home along the dead route.
    if (pts.length > 1) {
      const [x, y] = along(pts, 1 - span(p, 0.24, 0.8));
      star(c, x, y, 30, CYAN, "#E6FDFF", hump(p, 0.24, 0.3, 0.76, 0.84));
    }
  }
}

/* ============================== One frame ============================== */

/** The whole frame at the canvas's own size. */
export function drawCircuit2(ctx: CanvasRenderingContext2D, s: CtState, size: CanvasSize, cursor: { x: number; y: number } | null): void {
  const c = ctx;
  const low = arcadeReducedEffects();
  const L = circuit2Layout(size.width, size.height);
  c.save();
  deviceLayer(c, `circuit2-plates:${L.W}x${L.A}`, (g) => paintPlates(g, L));
  if (!s.ended) {
    play(c, L, s, cursor, low);
    lives(c, L, s);
    bar(c, L, s.od === 1, s.tick, 0);
    c.restore();
    return;
  }
  const now = roundEndNow("circuit");
  const p = progress(c, s, reducedMotion() || Boolean(now?.still));
  const how = circuit2End(s);
  play(c, L, s, null, low, { bare: true });
  lives(c, L, s);
  bar(c, L, false, s.tick, how === "break" || how === "exit" ? easeOut(span(p, 0, 0.1)) : 0);
  finish(c, L, s, how, p, low);
  c.restore();
}

/* ============================== The reveal's picture of a run ============================== */

/** The final board with the whole run on it: fresh wire cyan, boosted wire white-hot, loops gold, sources numbered. */
export function paintCircuit2Run(c: Ctx, run: CtRunPicture, cell: number, pad: number): void {
  const F = run.state;
  const L: CtLayout = {
    W: cell * CT_COLS + pad * 2, A: cell * CT_ROWS + pad * 2, tall: false, hudH: 0, cw: cell, ch: cell, c: cell, bx: pad, by: pad, bw: cell * CT_COLS, bh: cell * CT_ROWS,
    od: { x: 0, y: 0, w: 0, h: 0 },
  };
  c.save();
  rrect(c, pad - 5, pad - 5, L.bw + 10, L.bh + 10, 8);
  c.fillStyle = "#020306";
  c.fill();
  c.strokeStyle = "#1B5564";
  c.lineWidth = 1.2;
  c.stroke();
  for (let y = 0; y < CT_ROWS; y++) for (let x = 0; x < CT_COLS; x++) plate(c, pad + x * cell, pad + y * cell, cell, cell);
  for (let y = 0; y < CT_ROWS; y++)
    for (let x = 0; x < CT_COLS; x++) {
      c.save();
      c.translate(pad + (x + 0.5) * cell, pad + (y + 0.5) * cell);
      c.globalAlpha = 0.5;
      track(c, L, F.grid[ctIndex(x, y)]!, STEEL_USED, 0, "none");
      c.restore();
    }
  const visits = new Map<number, number>();
  for (const st of run.steps) visits.set(ctIndex(st.x, st.y), (visits.get(ctIndex(st.x, st.y)) ?? 0) + 1);
  for (const st of run.steps) {
    const rgb: Rgb = st.fresh ? CYAN : GOLD;
    trace(c, routePoints(L, [st]));
    c.lineCap = "butt";
    c.lineJoin = "round";
    c.strokeStyle = rgba(rgb, 0.16);
    c.lineWidth = cell * (st.od ? 0.34 : 0.26);
    c.stroke();
    c.strokeStyle = st.fresh ? "#12C3E0" : "#E9B75A";
    c.lineWidth = cell * (st.od ? 0.18 : 0.13);
    c.stroke();
    c.strokeStyle = st.fresh ? (st.od ? "#FFFFFF" : "#B9F6FF") : "#FFF1CC";
    c.lineWidth = cell * (st.od ? 0.11 : 0.045);
    c.stroke();
  }
  // Which way it ran: a chevron in every third tile it crossed once.
  run.steps.forEach((st, i) => {
    if (i % 3 !== 1 || (visits.get(ctIndex(st.x, st.y)) ?? 0) > 1) return;
    const m = st.from | st.to;
    const [x, y] = ctPulsePoint(L, m, st.x, st.y, st.from, st.to, CT_P_ONE * 0.5);
    const [x2, y2] = ctPulsePoint(L, m, st.x, st.y, st.from, st.to, CT_P_ONE * 0.56);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(y2 - y, x2 - x));
    c.lineJoin = "miter";
    c.beginPath();
    c.moveTo(-3.6, -5.4);
    c.lineTo(1.8, 0);
    c.lineTo(-3.6, 5.4);
    c.strokeStyle = "#0B0A08";
    c.lineWidth = 5.6;
    c.stroke();
    c.strokeStyle = "#FFD98C";
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();
  });
  for (const b of run.burns) {
    const cx = pad + (b.x + 0.5) * cell;
    const cy = pad + (b.y + 0.5) * cell;
    tint(c, L, b.x, b.y, radial(c, cx, cy, 2, cell * 0.7, [[0, "rgba(208,20,58,0.5)"], [1, "rgba(90,12,28,0.42)"]]));
    frame(c, L, b.x, b.y, RED, "#FF5C7C", 1.8, 1, 3, false);
    const r = cell * 0.13;
    c.strokeStyle = "#FF5C7C";
    c.lineWidth = 3;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx - r, cy - r);
    c.lineTo(cx + r, cy + r);
    c.moveTo(cx + r, cy - r);
    c.lineTo(cx - r, cy + r);
    c.stroke();
  }
  // The number is 10 px or more at the picture's narrowest (220 px, where a unit is 0.57 px).
  run.sources.forEach((src, i) => {
    const x = pad + (src.x + 0.5 + CT_DX[src.side]! * 0.5) * cell;
    const y = pad + (src.y + 0.5 + CT_DY[src.side]! * 0.5) * cell;
    c.fillStyle = "#04141A";
    c.beginPath();
    c.arc(x, y, 13.6, 0, TAU);
    c.fill();
    c.strokeStyle = "#1FD6EC";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 12, 0, TAU);
    c.stroke();
    c.fillStyle = "#EAFBFF";
    c.font = `800 17.7px ${JZ_FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(i + 1), x, y + 0.5);
  });
  if (F.ended === 1 && F.pulse) {
    const [x, y] = ctPulsePoint(L, F.pulse.from | F.pulse.to, F.pulse.x, F.pulse.y, F.pulse.from, F.pulse.to, F.pulse.p);
    orb(c, x, y, true);
  }
  c.restore();
}
