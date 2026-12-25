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
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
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
  additive, boltMark, boltPath, clamp, clamp01, cutRect, dash, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, polygon, pulse as hump, radial, rgba, rrect, shards, span,
  screenScale, softLight, strokeLight, TAU, trace, type Ctx, type Point, type Rgb,
} from "./joulzArt.renderer";
import { boltsIn, keepIn, newBolts, stamp } from "./joulzKept.renderer";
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

/** The live wire: white-hot, cyan round it, its light running out softly over the plates. */
function wireArt(c: Ctx, pts: readonly Point[], od: boolean, low: boolean): void {
  c.lineCap = "butt";
  c.lineJoin = "round";
  trace(c, pts);
  const steps = low ? 5 : 11;
  const reach = od ? 19 : 14;
  for (let i = steps; i > 0; i--) {
    const k = i / steps;
    c.strokeStyle = rgba([14, 200, 236], (od ? 0.21 : 0.17) * (11 / steps) * (1.25 - k));
    c.lineWidth = (od ? 12 : 10) + 2 * reach * k ** 1.5;
    c.stroke();
  }
  for (const [w, col] of [[10.8, "#10C4EA"], [9, "#35DAF6"], [7.2, "#96F1FF"], [5.6, "#E4FDFF"], [4, "#FFFFFF"]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w * (od ? 1.28 : 1);
    c.stroke();
  }
}
/** A stretch of it. What has settled is painted once and kept (`slot`); the pulse's own tile grows, so it is drawn as it goes. */
function liveWire(c: Ctx, pts: readonly Point[], a: number, od: boolean, low: boolean, unit: number, slot?: string): void {
  if (pts.length < 2 || a <= 0) return;
  if (!slot) {
    const was = c.globalAlpha;
    c.globalAlpha = was * a;
    wireArt(c, pts, od, low);
    c.globalAlpha = was;
    return;
  }
  const m = od ? 28 : 22;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs) - m;
  const y = Math.min(...ys) - m;
  const box = { x, y, w: Math.max(...xs) + m - x, h: Math.max(...ys) + m - y };
  const [p, q] = [pts[0]!, pts[pts.length - 1]!];
  keepIn(c, box, slot, `${pts.length}:${p[0].toFixed(1)}:${p[1].toFixed(1)}:${q[0].toFixed(1)}:${q[1].toFixed(1)}:${x.toFixed(1)}:${y.toFixed(1)}:${od}:${low}`, a, unit, (g) => wireArt(g, pts, od, low));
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
/** The next tile (gold) and the two after it (cyan): a face lit from inside its own bright edge, painted once a size. */
function nextTile(c: Ctx, L: CtLayout, x: number, y: number, gold: boolean, unit: number): void {
  const m = 14;
  const { cw, ch } = L;
  stamp(c, `circuit2-${gold ? "next" : "after"}:${cw.toFixed(2)}x${ch.toFixed(2)}`, L.bx + x * cw - m, L.by + y * ch - m, cw + 2 * m, ch + 2 * m, (g) => {
    g.translate(m, m);
    const cx = cw / 2;
    const cy = ch / 2;
    rrect(g, 1.3, 1.3, cw - 2.6, ch - 2.6, 4.5);
    g.fillStyle = gold
      ? radial(g, cx, cy, 2, ch * 0.62, [[0, "rgba(74,52,20,0.92)"], [0.6, "rgba(40,30,15,0.9)"], [1, "rgba(52,38,16,0.9)"]])
      : linear(g, 0, 0, cw * 0.5, ch, [[0, "rgba(12,58,68,0.6)"], [0.5, "rgba(7,34,42,0.55)"], [1, "rgba(6,30,38,0.5)"]]);
    g.fill();
    const inset = gold ? 3.6 : 2.2;
    rrect(g, inset, inset, cw - 2 * inset, ch - 2 * inset, gold ? 5 : 4.5);
    if (gold) softLight(g, [255, 190, 74], "#FFE7A4", 3, 8.5, 1.55, 12);
    else softLight(g, [40, 170, 190], "#2C96A4", 1.5, 2.2, 0.45, 4);
  }, unit);
}
/** The tiles a route runs over, with `m` px round them. */
function routeBox(L: CtLayout, route: readonly Step[], m: number): { x: number; y: number; w: number; h: number } {
  const xs = route.map((st) => st.x);
  const ys = route.map((st) => st.y);
  const x = L.bx + Math.min(...xs) * L.cw - m;
  const y = L.by + Math.min(...ys) * L.ch - m;
  return { x, y, w: L.bx + (Math.max(...xs) + 1) * L.cw + m - x, h: L.by + (Math.max(...ys) + 1) * L.ch + m - y };
}
/** A tile of the finished route: a crisp cut-cornered line, its light soft on both sides. Painted once a size and colour. */
function routeFrame(c: Ctx, L: CtLayout, x: number, y: number, look: "gold" | "cyan" | "wave", a: number, unit: number): void {
  if (a <= 0.01) return;
  const m = 12;
  const { cw, ch } = L;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  stamp(c, `circuit2-end-${look}:${cw.toFixed(2)}x${ch.toFixed(2)}`, L.bx + x * cw - m, L.by + y * ch - m, cw + 2 * m, ch + 2 * m, (g) => {
    g.translate(m, m);
    cutRect(g, 2.2, 2.2, cw - 4.4, ch - 4.4, 4);
    if (look === "gold") softLight(g, [255, 214, 104], "#FFF5B4", 2.3, 9.5, 1.5, 12);
    else if (look === "cyan") softLight(g, [16, 200, 232], "#36F0FF", 1.9, 8.5, 1.05, 12);
    else softLight(g, [220, 190, 120], "#A89468", 1.3, 4.5, 0.55, 6);
  }, unit);
  c.globalAlpha = was;
}
/** Fine straight needles thrown out from a point, long at first and thinner as they go. `k` 0 to 1 is how far they have run. */
function needles(c: Ctx, x: number, y: number, n: number, reach: number, k: number, seed: number, colours: readonly string[], sink: number): void {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha;
  c.lineCap = "butt";
  for (let i = 0; i < n; i++) {
    const h = (j: number) => hash(seed + 3, i * 7 + j);
    const ang = h(0) * TAU;
    const far = reach * (0.3 + 0.7 * h(1));
    const r = far * easeOut(k);
    const len = (12 + 58 * h(2) ** 1.6) * (1 - 0.72 * k);
    const px = x + Math.cos(ang) * (r + 8);
    const py = y + Math.sin(ang) * (r + 8) + sink * k * k;
    c.globalAlpha = was * clamp01((1 - k) * 2.2) * (0.62 + 0.38 * h(3));
    c.strokeStyle = colours[Math.floor(h(4) * colours.length)]!;
    c.lineWidth = 0.9 + 1.7 * h(5) ** 2;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
    c.stroke();
  }
  c.globalAlpha = was;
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
  c.strokeStyle = rgba(rgb, 0.12);
  c.lineWidth = 9;
  c.stroke();
  c.strokeStyle = rgba(rgb, 0.2);
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = core;
  c.lineWidth = clamp(L.c * 0.05, 2.8, 4);
  c.stroke();
  c.restore();
}

/** A spark with live legs: the pulse (blue) and the warning where the route fails (red). It jumps to a new shape each `beat`. */
function spark(c: Ctx, x: number, y: number, r: number, rgb: Rgb, leg: string, beat: number, slot: string, unit: number, a = 1): void {
  additive(c, true);
  glow(c, x, y, r * 7.4, rgb, 0.7 * a);
  glow(c, x, y, r * 4.6, rgb, 0.75 * a);
  additive(c, false);
  const half = r * 6.4;
  // The picture is of the spark alone, so it follows the pulse from one jump to the next.
  c.save();
  c.translate(x, y);
  boltsIn(c, { x: -half, y: -half, w: half * 2, h: half * 2 }, slot, `${beat}`, a, unit, (g) => {
    g.lineJoin = "round";
    g.lineCap = "round";
    const n = 11;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + hash(beat, i) * 0.42;
      const far = r * (2.7 + 1.9 * hash(beat, i + 20) ** 1.4);
      trace(g, boltPath(Math.cos(ang) * r * 1.1, Math.sin(ang) * r * 1.1, Math.cos(ang) * far, Math.sin(ang) * far, far * 0.24, beat * 31 + i, r * 0.8));
      g.strokeStyle = rgba(rgb, 0.5);
      g.lineWidth = r * 0.8;
      g.stroke();
      g.strokeStyle = rgba(rgb, 1);
      g.lineWidth = r * 0.4;
      g.stroke();
      g.strokeStyle = leg;
      g.lineWidth = r * 0.24;
      g.stroke();
      const dot = far * (1.12 + 0.3 * hash(beat, i + 40));
      g.fillStyle = i % 3 ? leg : "#FFFFFF";
      g.fillRect(Math.cos(ang + 0.2) * dot - 0.6, Math.sin(ang + 0.2) * dot - 0.6, 1.2, 1.2);
    }
    glow(g, 0, 0, r * 2.3, [255, 255, 255], 0.75);
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  });
  c.restore();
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

function bar(c: Ctx, L: CtLayout, on: boolean, tick: number, dim: number, unit: number): void {
  const b = L.od;
  // Its cradle: a dark bed with fine ribs showing under both ends.
  rrect(c, b.x - 1.5, b.y - 2, b.w + 3, b.h + 5.5, 10);
  c.fillStyle = linear(c, 0, b.y + b.h - 6, 0, b.y + b.h + 3.5, [[0, "#04070C"], [0.62, "#0C2A36"], [0.8, "#16505F"], [1, "#050B12"]]);
  c.fill();
  c.fillStyle = "#1B3442";
  for (const from of [b.x + 2, b.x + b.w - 46]) for (let i = 0; i < 15; i++) c.fillRect(from + i * 3, b.y + b.h + 3.8, 1.2, L.A - (b.y + b.h + 3.8));
  rrect(c, b.x, b.y, b.w, b.h, 9);
  c.fillStyle = on
    ? linear(c, 0, b.y, 0, b.y + b.h, [[0, "#35D9EE"], [0.3, "#149DB6"], [0.75, "#0B6C84"], [1, "#25B8D0"]])
    : linear(c, 0, b.y, 0, b.y + b.h, [[0, "#114A5A"], [0.3, "#0C2A38"], [0.72, "#0A1622"], [1, "#0D2B38"]]);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = radial(c, b.x + b.w / 2, b.y + b.h * 0.3, 4, b.w * 0.42, [[0, on ? "rgba(214,252,255,0.45)" : "rgba(44,170,196,0.3)"], [1, "rgba(44,170,196,0)"]]);
  c.fillRect(b.x, b.y, b.w, b.h);
  c.restore();
  // Its lit rim: a crisp line, its light mostly inside.
  stamp(c, `circuit2-bar-${on ? "on" : "off"}:${b.w.toFixed(1)}x${b.h}`, b.x - 10, b.y - 10, b.w + 20, b.h + 20, (g) => {
    g.translate(10, 10);
    rrect(g, 1, 1, b.w - 2, b.h - 2, 8.5);
    if (on) softLight(g, CYAN, "#D8FCFF", 2, 9, 1, 10);
    else softLight(g, CYAN, "#2ACDE4", 1.7, 5, 0.6, 7);
  }, unit);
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
function brokenPlate(c: Ctx, L: CtLayout, x: number, y: number, k: number, a: number, seed: number, cracks: number, unit: number): void {
  if (a <= 0) return;
  const px = L.bx + x * L.cw;
  const py = L.by + y * L.ch;
  const cx = px + L.cw / 2;
  const cy = py + L.ch / 2;
  c.save();
  c.globalAlpha *= a;
  glow(c, cx, cy, L.ch * 1.25, RED, 0.45);
  tint(c, L, x, y, radial(c, cx, cy, 2, L.ch * 0.62, [[0, "#D81236"], [0.5, "#7E0A20"], [1, "#3A0712"]]));
  // As it cracks it burns down to a dark ember.
  if (cracks > 0) tint(c, L, x, y, `rgba(30,3,12,${(0.6 * cracks).toFixed(3)})`);
  frame(c, L, x, y, RED, "#FF4668", 1.7, 1 - 0.45 * cracks, 3, false);
  // Black cracks run out past the plate, wide at the heart and red along both sides.
  if (cracks > 0) {
    const at = Math.ceil(cracks * 10) / 10;
    const m = L.c * 1.9;
    keepIn(c, { x: cx - m, y: cy - m, w: m * 2, h: m * 2 }, "circuit2-cracks", `${seed}:${at}:${cx.toFixed(1)}:${cy.toFixed(1)}`, 1, unit, (g) => {
      const paths = Array.from({ length: 13 }, (_, i) => {
        const ang = (i / 13) * TAU + hash(seed, i) * 0.4;
        const far = L.c * (0.6 + 1 * hash(seed, i + 30)) * at;
        return boltPath(cx, cy, cx + Math.cos(ang) * far, cy + Math.sin(ang) * far, far * 0.5, seed + i, 8);
      });
      g.lineJoin = "miter";
      g.lineCap = "butt";
      // Widest where they meet, a hair at their ends.
      for (const [col, extra] of [["#FF3F62", 1.9], ["#07060A", 0]] as const)
        for (const pts of paths) {
          for (const [to, w] of [[1, 1.3], [0.74, 2.8], [0.48, 4.6]] as const) {
            trace(g, pts.slice(0, Math.max(2, Math.ceil(pts.length * to))));
            g.strokeStyle = col;
            g.lineWidth = w + extra;
            g.stroke();
          }
        }
    });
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
    c.fillStyle = linear(c, qx - r, qy - r, qx + r, qy + r, [[0, "#2B4254"], [0.55, "#34303E"], [1, "#B02440"]]);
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
function burnt(c: Ctx, L: CtLayout, s: CtState, unit: number): void {
  const age = s.burnTick >= 0 ? s.tick - s.burnTick : 1e9;
  if (age >= 66) return;
  const a = 1 - span(age, 30, 66);
  const route = liveRoute({ ...s, pulse: null });
  if (route.length) {
    const box = routeBox(L, route, 6);
    keepIn(c, box, "circuit2-burnt", `${s.burnTick}:${route.length}:${box.x.toFixed(1)}:${box.y.toFixed(1)}`, a, unit, (g) => {
      for (const st of route) {
        const cx = L.bx + (st.x + 0.5) * L.cw;
        const cy = L.by + (st.y + 0.5) * L.ch;
        tint(g, L, st.x, st.y, radial(g, cx, cy, 2, L.ch * 0.6, [[0, "rgba(196,18,48,0.46)"], [0.5, "rgba(130,16,38,0.26)"], [1, "rgba(70,14,28,0.12)"]]));
        frame(g, L, st.x, st.y, RED, "#6E2A3A", 1, 0.55, 0.4, false);
      }
      trace(g, routePoints(L, route));
      g.lineCap = "butt";
      for (const [w, col] of [[4.2, "#C48C98"], [2.4, "#B81D3E"]] as const) {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
      }
    });
  }
  const seed = s.burnTick + 3;
  const k = age / 34;
  if (s.burnCause === CT_BURN_EDGE) {
    const [x, y] = strikePoint(L, s, route);
    glow(c, x, y, L.ch * 1.1, RED, a);
    flare(c, x, y, L.c * 0.5, L.c * 1.1, 8, "#FF9DB0", a);
    shards(c, x, y, 26, L.c * 1.9, Math.min(0.99, k), seed, ["#FF4F72", "#FF8FA6"], 1, 18);
  } else {
    brokenPlate(c, L, s.burnX, s.burnY, Math.min(1, k), a, seed, 0, unit);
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
    const r = L.c * (0.32 + 0.08 * (age / 16));
    glow(c, cx, cy, L.c * 0.34, CYAN, 0.32 * a);
    for (const side of [0, Math.PI]) {
      const from = side - 0.66 + age * 0.05;
      c.beginPath();
      c.arc(cx, cy, r, from - 0.95, from);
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
        const ang = from + 0.5 + d;
        c.beginPath();
        c.moveTo(ex + Math.cos(ang) * 4, ey + Math.sin(ang) * 4);
        c.lineTo(ex + Math.cos(ang) * 8.5, ey + Math.sin(ang) * 8.5);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
}

/** Where the route fails just past the last tile it lights: off the board, or into a tile that won't take it. */
function failsAfter(s: CtState, cells: ReturnType<typeof ctRoute>["cells"]): ReturnType<typeof ctRoute>["end"] {
  const last = cells[cells.length - 1];
  if (!last) return null;
  const x = last.x + CT_DX[last.to]!;
  const y = last.y + CT_DY[last.to]!;
  if (!ctOnBoard(x, y)) return { x: last.x, y: last.y, kind: "edge" };
  return s.grid[ctIndex(x, y)]! & CT_OPP[last.to]! ? null : { x, y, kind: "dead" };
}

function play(c: Ctx, L: CtLayout, s: CtState, cursor: { x: number; y: number } | null, low: boolean, unit: number, o: BoardOpts = {}): void {
  const route = s.pulse ? liveRoute(s) : [];
  const live = new Set((s.ended ? liveRoute(s) : route).map((st) => ctIndex(st.x, st.y)));
  const ahead = ctRoute(s, 2);
  if (o.bare) {
    // The run is over: nothing turns or fades any more, so the whole board of tracks is one kept picture.
    keepIn(c, { x: L.bx, y: L.by, w: L.bw, h: L.bh }, "circuit2-tracks", `${s.tick}:${s.grid.join("")}:${[...live].join()}`, 1, unit, (g) => drawTracks(g, L, s, live));
    return;
  }
  drawTracks(c, L, s, live);
  burnt(c, L, s, unit);

  const src = s.src;
  const ex = L.bx + (src.x + 0.5 + CT_DX[src.side]! * 0.5) * L.cw;
  const ey = L.by + (src.y + 0.5 + CT_DY[src.side]! * 0.5) * L.ch;
  const next = ahead.cells[0] ?? (ahead.end?.kind === "dead" ? { x: ahead.end.x, y: ahead.end.y, from: 0, to: 0 } : null);

  // The two tiles after the next: a cool outline and their track lit.
  for (const cell of ahead.cells.slice(1)) {
    nextTile(c, L, cell.x, cell.y, false, unit);
    litTrack(c, L, cell.x, cell.y, cell.from | cell.to, CYAN, "#A8EDF7");
  }
  // The next tile.
  if (next) {
    const nx = L.bx + (next.x + 0.5) * L.cw;
    const ny = L.by + (next.y + 0.5) * L.ch;
    nextTile(c, L, next.x, next.y, true, unit);
    if (next.from) litTrack(c, L, next.x, next.y, next.from | next.to, GOLD, "#FFE58F");
    else {
      c.save();
      c.translate(nx, ny);
      track(c, L, s.grid[ctIndex(next.x, next.y)]!, "#FFE58F", 0, "none");
      c.restore();
    }
  }

  if (!low || s.tick % 2 === 0) turnSparks(c, L, s);

  // The live route.
  if (s.pulse) {
    const { x, y } = s.pulse;
    tint(c, L, x, y, radial(c, L.bx + (x + 0.5) * L.cw, L.by + (y + 0.62) * L.ch, 2, L.ch * 0.7, [[0, "rgba(10,60,110,0.42)"], [1, "rgba(8,30,56,0.12)"]]));
    // The oldest tiles flicker as their fuse runs out; the rest is one clean wire.
    let old = 0;
    while (old < route.length - 1 && (s.tick - s.spent[ctIndex(route[old]!.x, route[old]!.y)]!) / s.lv.fadeTicks > 0.76) old++;
    const part = s.pulse.p / CT_P_ONE;
    const od = s.od === 1;
    if (old) liveWire(c, routePoints(L, route.slice(0, old)), Math.floor(s.tick / 5) % 2 ? 0.34 : 0.62, false, low, unit, "circuit2-old");
    if (route.length - 1 > old) liveWire(c, routePoints(L, route.slice(old, -1)), 1, od, low, unit, "circuit2-wire");
    liveWire(c, routePoints(L, route.slice(-1), part), 1, od, low, unit);
    const first = route[0]!;
    if (!ctOnBoard(first.x + CT_DX[first.from]!, first.y + CT_DY[first.from]!)) terminal(c, ...ctPulsePoint(L, first.from | first.to, first.x, first.y, first.from, first.to, 0));
  }

  // Where it would break, or leave the board.
  const end = ahead.end ?? failsAfter(s, ahead.cells);
  if (end) {
    const e = end;
    const last = ahead.cells[ahead.cells.length - 1] ?? s.pulse;
    if (last) {
      const [wx, wy] = ctPulsePoint(L, last.from | last.to, last.x, last.y, last.from, last.to, CT_P_ONE);
      const beat = 0.85 + 0.15 * Math.sin(s.tick / 5);
      spark(c, clamp(wx, 5, L.W - 5), Math.max(5, wy), L.c * 0.07, RED, "#FF9DB0", Math.floor(s.tick / 6) + 400, "circuit2-fail", unit, beat);
    } else if (e.kind === "dead") spark(c, clamp(ex, 5, L.W - 5), Math.max(5, ey), L.c * 0.07, RED, "#FF9DB0", Math.floor(s.tick / 6) + 400, "circuit2-fail", unit);
  }

  if (s.pulse) {
    const [qx, qy] = ctPulsePoint(L, s.pulse.from | s.pulse.to, s.pulse.x, s.pulse.y, s.pulse.from, s.pulse.to, s.pulse.p);
    lock(c, L.bx + s.pulse.x * L.cw + 10, L.by + s.pulse.y * L.ch + 11);
    spark(c, qx, qy, L.c * (s.od ? 0.1 : 0.083), [12, 136, 255], "#9BEBFF", Math.floor(s.tick / (s.od ? 3 : 5)), "circuit2-pulse", unit);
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

/** The route as the finish shows it: a soft cyan band with a gold chevron along each later bend and a scale on each straight. */
function bandArt(c: Ctx, L: CtLayout, route: readonly Step[], pts: readonly Point[], last: number, low: boolean): void {
  c.lineCap = "butt";
  c.lineJoin = "round";
  trace(c, pts);
  const steps = low ? 5 : 12;
  for (let i = steps; i > 0; i--) {
    const k = i / steps;
    c.strokeStyle = rgba([12, 196, 230], 0.16 * (12 / steps) * (1.3 - k));
    c.lineWidth = 9 + 30 * k ** 1.5;
    c.stroke();
  }
  for (const [w, col] of [[11, "rgba(30,214,240,0.75)"], [8.6, "rgba(58,228,250,0.8)"], [6, "rgba(96,238,254,0.75)"], [3.2, "rgba(140,246,255,0.7)"]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  route.forEach((st, k) => {
    const upTo = k === route.length - 1 ? last : 1;
    if (CT_OPP[st.from] === st.to) {
      if (k === route.length - 1) return;
      c.strokeStyle = "rgba(176,246,255,0.8)";
      c.lineWidth = 1.2;
      for (let j = 0; j <= 6; j++) {
        const [x, y] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, (CT_P_ONE * j) / 6);
        const across = CT_DX[st.from] ? 0 : 1;
        c.beginPath();
        c.moveTo(x - 7 * across, y - 7 * (1 - across));
        c.lineTo(x + 7 * across, y + 7 * (1 - across));
        c.stroke();
      }
      return;
    }
    // Which way it ran: from its first straight stretch on, half way round each bend and where it leaves it.
    if (route.length > 3 && k < 2) return;
    for (const f of [0.42, 0.985]) {
      if (f > upTo) continue;
      const [x, y] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, CT_P_ONE * f);
      const [x2, y2] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, CT_P_ONE * (f - 0.05));
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(y - y2, x - x2));
      c.lineJoin = "miter";
      for (const [w, col, off] of [[4.6, "#0B0A08", -3.8], [3.8, "#FFDA90", 0]] as const) {
        c.beginPath();
        c.moveTo(-4 + off, -7.4);
        c.lineTo(2.8 + off, 0);
        c.lineTo(-4 + off, 7.4);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
      c.restore();
    }
  });
}
/** The win's fine gold line down both sides of it, crossing at the joints. */
function goldLines(c: Ctx, pts: readonly Point[]): void {
  c.strokeStyle = "rgba(255,226,160,0.85)";
  c.lineWidth = 0.9;
  c.lineJoin = "round";
  for (const side of [-1, 1]) {
    c.beginPath();
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)]!;
      const [bx, by] = pts[Math.min(pts.length - 1, i + 1)]!;
      const d = Math.hypot(bx - ax, by - ay) || 1;
      const px = x - ((by - ay) / d) * 8.2 * side;
      const py = y + ((bx - ax) / d) * 8.2 * side;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
    c.stroke();
  }
}
function band(c: Ctx, L: CtLayout, route: readonly Step[], pts: readonly Point[], last: number, gold: number, low: boolean, unit: number): void {
  if (pts.length < 2) return;
  const key = `${route.map((st) => `${st.x}${st.y}${st.from}${st.to}`).join()}:${last.toFixed(3)}:${low}`;
  keepIn(c, routeBox(L, route, 4), "circuit2-band", key, 1, unit, (g) => bandArt(g, L, route, pts, last, low));
  if (gold > 0.01) {
    const was = c.globalAlpha;
    c.globalAlpha = was * gold;
    goldLines(c, pts);
    c.globalAlpha = was;
  }
}

/** The pulse held at the end of the route. */
function orb(c: Ctx, x: number, y: number, warm: boolean): void {
  glow(c, x, y, 44, warm ? [255, 232, 180] : [222, 246, 255], 0.55);
  glow(c, x, y, 20, [255, 250, 230], 0.9);
  c.fillStyle = "#FFFBEF";
  c.beginPath();
  c.arc(x, y, 9.4, 0, TAU);
  c.fill();
  glow(c, x, y, 12, [255, 255, 255], 0.6);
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

function finish(c: Ctx, L: CtLayout, s: CtState, how: Circuit2End, p: number, low: boolean, unit: number): void {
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
    c.fillStyle = `rgba(2,3,6,${(0.7 * easeInOut(span(p, 0.12, 0.6))).toFixed(3)})`;
    c.fillRect(0, 0, L.W, L.by + L.bh + 3);
  }

  // The win's gold wave opens over the plates.
  if (how === "win") {
    const front = span(p, 0.14, 0.76) * 22;
    for (let y = 0; y < CT_ROWS; y++)
      for (let x = 0; x < CT_COLS; x++) {
        const d = Math.hypot(L.bx + (x + 0.5) * L.cw - sx, L.by + (y + 0.5) * L.ch - sy) / L.c;
        const a = 0.72 * hump(front - d, 0, 1.6, 7, 11);
        if (a > 0.02) routeFrame(c, L, x, y, "wave", a, unit);
      }
  }

  if (how === "break") brokenPlate(c, L, s.burnX, s.burnY, span(p, 0.02, 0.4), 1, lossSeed, easeInOut(span(p, 0.1, 0.38)), unit);

  // The route's own tiles light: from the end back to its source.
  route.forEach((st, k) => {
    const back = (route.length - 1 - k) / Math.max(1, route.length - 1);
    const at = how === "win" ? lerp(0.16, 0.32, 1 - back) : lerp(0.2, 0.52, back);
    const a = easeOut(span(p, at, at + 0.14));
    if (how === "win") routeFrame(c, L, st.x, st.y, "gold", Math.max(lerp(0.12, 0.42, back) * span(p, 0.02, 0.1), a), unit);
    else {
      if (a > 0) tint(c, L, st.x, st.y, `rgba(2,10,16,${(0.4 * a).toFixed(3)})`);
      routeFrame(c, L, st.x, st.y, "cyan", Math.max(0.14, a), unit);
    }
  });
  band(c, L, route, pts, part, how === "win" ? easeOut(span(p, 0.2, 0.42)) : 0, low, unit);

  // The burst where the run ended.
  if (how === "win") {
    // The joints between its tiles shine.
    route.forEach((st, k) => {
      if (!k) return;
      const [x, y] = ctPulsePoint(L, st.from | st.to, st.x, st.y, st.from, st.to, 0);
      const on = easeOut(span(p, 0.2, 0.36));
      glow(c, x, y, 19, [200, 250, 255], 0.95 * on);
      glow(c, x, y, 11, [255, 255, 255], on);
      glow(c, x, y, 7, [255, 255, 255], on);
    });
    needles(c, sx, sy, low ? 26 : 84, L.c * 3, span(p, 0.03, 0.56) * 0.999, lossSeed, ["#FFE9A8", "#E9BE62", "#FFF8DE"], 60);
    orb(c, sx, sy, true);
    star(c, sx, sy, 46, GOLD, "#FFFDF0", hump(p, 0, 0.03, 0.06, 0.13));
    if (pts.length > 1) {
      const run = span(p, 0.3, 0.72);
      for (const off of [0, 0.55]) {
        const [x, y] = along(pts, off + run * (1 - off));
        star(c, x, y, 36, [255, 246, 214], "#FFFFFF", hump(p, 0.3, 0.36, 0.66, 0.76));
      }
    }
    // Two stars run the board's edge from its right side: one home to the three sparks, one to the middle of the bar.
    const turn = easeInOut(span(p, 0.4, 0.59));
    const w = L.bw - 6;
    const h = L.od.y + L.od.h / 2 - (L.by + 6);
    const round = 2 * (w + h);
    const from = (w + h * 0.5) / round;
    const seen = hump(p, 0.4, 0.44, 0.68, 0.77);
    for (const to of [(L.bx + 5 + 15 * s.lv.sparks) / round, (w + h + w / 2) / round]) {
      const at = lerp(from, to, turn);
      const back = Math.sign(from - to);
      for (let j = low ? 3 : 7; j > 0 && turn < 1; j--) {
        const [tx, ty] = rim(L, at + back * j * 0.011);
        glow(c, tx, ty, 15 - j, GOLD, 0.6 * (1 - j / 8) * seen);
      }
      const [x, y] = rim(L, at);
      star(c, x, y, lerp(34, 46, turn), GOLD, "#FFFDF2", seen);
    }
    // The sparks still held blaze as it reaches them.
    const blaze = hump(p, 0.54, 0.59, 0.68, 0.78);
    if (s.sparks > 0) for (let i = 0; i < s.sparks; i++) glow(c, Math.max(8, L.bx + 5) + 11.5 + i * 15, L.by + 8, 24, [255, 250, 226], blaze);
  } else {
    const ix = clamp(sx, 2, L.W - 2);
    const bang = hump(p, 0.02, 0.08, 0.3, 0.56);
    const bolts = hump(p, 0.06, 0.12, 0.44, 0.56);
    glow(c, ix, sy, L.ch * 1.5, RED, 0.75 * bang);
    needles(c, ix, sy, low ? 34 : 130, L.c * 5, span(p, 0.06, 0.72) * 0.999, lossSeed, ["#FF2F5E", "#FF5C86", "#FF7FA2"], 46);
    if (bolts > 0.01) {
      const reach = lerp(0.8, 2.6, easeInOut(span(p, 0.08, 0.4)));
      const ends: [number, number][] = how === "exit"
        ? [[ix - L.cw * 0.5, sy - L.ch * reach * 0.9], [ix - L.cw * reach * 0.95, sy - L.ch * 1.5], [ix - L.cw * reach * 0.8, sy + L.ch * 0.9], [ix - L.cw * 0.45, sy + L.ch * reach * 0.8]]
        : [[ix - L.cw * 0.3, sy - L.ch * reach], [ix - L.cw * 0.4, sy + L.ch * reach]];
      ends.forEach(([x, y], i) => {
        trace(c, boltPath(ix, sy, x, y, L.c * 0.62, lossSeed + i * 7 + Math.floor(beat / 3), 6));
        strokeLight(c, [255, 36, 84], "#FFE6EE", 2.2, bolts, 6);
        // A second strand crosses it, with hairs off to the side.
        trace(c, boltPath(ix, sy, x + 3, y, L.c * 0.5, lossSeed + i * 7 + 3 + Math.floor(beat / 3), 5));
        strokeLight(c, [255, 36, 84], "#FF9DB8", 1, 0.9 * bolts, 3);
      });
    }
    flare(c, ix, sy, L.ch * 0.6, 3.4, 4, "#FFD0E0", 0.8 * Math.max(bang, 0) * (1 - span(p, 0.4, 0.55)));
    flare(c, ix, sy, 8, L.ch * 0.98, 7, "#FF8FBE", Math.max(bang, 0) * (1 - span(p, 0.5, 0.66)));
    // The light runs home along the dead route.
    if (pts.length > 1) {
      const [x, y] = along(pts, 1 - span(p, 0.24, 0.64));
      star(c, x, y, 36, CYAN, "#E6FDFF", hump(p, 0.24, 0.3, 0.64, 0.76));
    }
  }
}

/* ============================== One frame ============================== */

/** The whole frame at the canvas's own size. */
export function drawCircuit2(ctx: CanvasRenderingContext2D, s: CtState, size: CanvasSize, cursor: { x: number; y: number } | null): void {
  const c = ctx;
  const low = arcadeReducedEffects();
  const L = circuit2Layout(size.width, size.height);
  const unit = screenScale(c) * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
  newBolts();
  c.save();
  deviceLayer(c, `circuit2-plates:${L.W}x${L.A}`, (g) => paintPlates(g, L));
  if (!s.ended) {
    play(c, L, s, cursor, low, unit);
    lives(c, L, s);
    bar(c, L, s.od === 1, s.tick, 0, unit);
    c.restore();
    return;
  }
  const now = roundEndNow("circuit");
  const p = progress(c, s, reducedMotion() || Boolean(now?.still));
  const how = circuit2End(s);
  play(c, L, s, null, low, unit, { bare: true });
  lives(c, L, s);
  bar(c, L, false, s.tick, how === "break" || how === "exit" ? easeOut(span(p, 0, 0.1)) : 0, unit);
  finish(c, L, s, how, p, low, unit);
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
  run.sources.forEach((src, i) => {
    const x = pad + (src.x + 0.5 + CT_DX[src.side]! * 0.5) * cell;
    const y = pad + (src.y + 0.5 + CT_DY[src.side]! * 0.5) * cell;
    c.fillStyle = "#04141A";
    c.beginPath();
    c.arc(x, y, 11, 0, TAU);
    c.fill();
    c.strokeStyle = "#1FD6EC";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 9.4, 0, TAU);
    c.stroke();
    c.fillStyle = "#EAFBFF";
    c.font = `800 12px ${JZ_FONT}`;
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
