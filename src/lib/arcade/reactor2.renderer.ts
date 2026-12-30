/**
 * The Reactor as Joe signed it (the December 2026 looks build; docs/design/signed-dec-2026/reactor/): reactorRev 2's whole
 * picture and its finishes. reactorRev 1's rounds keep reactor.renderer.ts.
 *
 * Three matching columns (Heat, Power, Pressure), each with its own key under it (Coolant, Rods, Vent). Every column's safe
 * range sits at the same height, whatever its figures: the scale runs straight from empty to the range, through it, and on
 * to full. Over them the turbine (its dial: the demand in gold, the range round it in cyan, the speed in white) and the core
 * (its bars rise with the output made), joined by the pipes that carry the core's light. Three lamps count the Peak Demands.
 * The alarm panel is under the keys, then Steam; from Hard the Reserve's card and Refill join them, on Expert the backup, its
 * sweep and Start. Easy has no turbine: the core stands in the middle and the columns take Steam's room.
 *
 * reactorRev 3 (26 Dec 2026) adds only what its rules need, in the same steel and light: the gold stripe burns all round under
 * a red cut-out line, a cut output puts the core and its pipes out, the gauge a Peak Demand strains has rising chevrons, the
 * turbine wears a draining ring while it holds its own speed, and Steam's draw on pressure runs as light up the side.
 *
 * `reactor2Layout` places both the picture and the touches. Display only: read from the state and the round end's moment,
 * with every flicker a hash of the tick. Never imported by the sim or the server replay.
 */
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import type { CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { noteHud } from "./hudPlacement";
import {
  additive, boltMark, boltPath, clamp, clamp01, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, needles, polygon, pulse, radial, rgba, ringPath, rrect, screenScale, sprite, drawSprite, softLight, span, TAU,
  trace, type Ctx, type Rgb,
  discharge,
} from "./joulzArt.renderer";
import { boltsIn, keepIn, lay, newBolts, stamp } from "./joulzKept.renderer";
import {
  RC_ALARM_TITLES, RC_FULL, RC_HEAT, RC_KEY_COOL, RC_KEY_REFILL, RC_KEY_RODS, RC_KEY_START, RC_KEY_STEAM, RC_KEY_VENT, RC_KEY_NAMES, RC_POWER, RC_PRESS, RC_STEP_NAMES, RC_TANK, RC_TURB,
  RC_REV_BET, rcBand, rcBit, rcCalm, rcDoubling, rcInBand, rcKeyChip, rcOutFull, rcPeak, rcRate, rcRules, rcStrain, rcStripe, rcTune, type RcState,
} from "./reactor";

export const REACTOR_FINISH_WIN_MS = 3600;
export const REACTOR_FINISH_LOSS_MS = 3400;

const CYAN: Rgb = [30, 222, 248];
const GOLD: Rgb = [255, 204, 104];
const RED: Rgb = [255, 52, 88];
const HEAT: Rgb = [255, 62, 90];
const POWER: Rgb = [250, 200, 104];
const GAUGE: readonly Rgb[] = [HEAT, POWER, CYAN];
const NAMES = ["Heat", "Power", "Pressure"] as const;
const INK = "#F2F8FF";

/* ============================== The layout ============================== */

export interface Rc2Rect { x: number; y: number; w: number; h: number }
export interface Rc2Layout {
  /** Canvas pixels to one of the layout's: 1 on a phone; a small picture and a big desktop board scale the whole room. */
  k: number;
  W: number;
  A: number;
  sys: number;
  lampY: number;
  turb: { x: number; y: number; r: number } | null;
  core: { x: number; y: number; r: number };
  pillY: number;
  card: Rc2Rect | null;
  cols: Rc2Rect[];
  /** The tubes' scale: full at `top`, empty at `foot`. */
  top: number;
  foot: number;
  /** Coolant, Rods and Vent under their columns, then Steam, Refill and Start at the foot. */
  keys: (Rc2Rect & { key: number })[];
  panel: Rc2Rect;
  sweep: Rc2Rect | null;
}

const layouts = new Map<string, Rc2Layout>();
export function reactor2Layout(width: number, height: number, sys: number): Rc2Layout {
  const id = `${width}x${height}:${sys}`;
  const hit = layouts.get(id);
  if (hit) return hit;
  const small = Math.min(width / 372, height / 596);
  const k = Math.max(0.05, small < 1 ? small : Math.max(1, Math.min(width / 430, height / 800)));
  const W = width / k;
  const A = height / k;
  const more = sys >= 4;
  const backup = sys >= 6;
  // The foot: the lower keys (none on Easy), Expert's sweep over them, the alarm panel, then the columns' own keys.
  const lowH = 40;
  const lowY = A - lowH;
  const sweep = backup ? { x: 12, y: A - 66, w: W - 24, h: 20 } : null;
  const panelFoot = sweep ? A - 77 : more ? A - 49 : A - 2;
  const panel = { x: 12, y: panelFoot - 99, w: W - 24, h: 99 };
  const keyY = panel.y - 61;
  const keyH = 44;
  const colFoot = keyY - 9;
  const t = clamp01((A - 599) / 177);
  const colTop = lerp(157, 206, t);
  const gap = 8;
  const cw = (W - 24 - gap * 2) / 3;
  const cols = [0, 1, 2].map((i) => ({ x: 12 + i * (cw + gap), y: colTop, w: cw, h: colFoot - colTop }));
  const cy = lerp(89, 119, t);
  const cr = lerp(45, 58, t);
  const tr = lerp(36, 48, t);
  const card = sys >= 5 ? { x: W - 112, y: lerp(45, 59, t), w: 100, h: lerp(97, 130, t) } : null;
  const core = { x: !more ? W / 2 : card ? W * 0.4925 : W * 0.669, y: cy, r: cr };
  const turb = more ? { x: card ? W * 0.154 : W * 0.198, y: cy, r: tr } : null;
  const keys: Rc2Layout["keys"] = [RC_KEY_COOL, RC_KEY_RODS, RC_KEY_VENT].map((key, i) => ({ key, x: cols[i]!.x, y: keyY, w: cw, h: keyH }));
  if (sys === 4) keys.push({ key: RC_KEY_STEAM, x: W / 2 - 75, y: lowY, w: 150, h: lowH });
  else if (sys === 5) [RC_KEY_STEAM, RC_KEY_REFILL].forEach((key, i) => keys.push({ key, x: W / 2 - 154 + i * 158, y: lowY, w: 150, h: lowH }));
  else if (backup) [RC_KEY_STEAM, RC_KEY_REFILL, RC_KEY_START].forEach((key, i) => keys.push({ key, x: cols[i]!.x, y: lowY, w: cw, h: lowH }));
  const L: Rc2Layout = { k, W, A, sys, lampY: lerp(18.5, 24, t), turb, core, pillY: colTop - lerp(18, 17.5, t), card, cols, top: colTop + 36, foot: colFoot - 36, keys, panel, sweep };
  if (layouts.size > 48) layouts.clear();
  layouts.set(id, L);
  return L;
}

/** The key under a point of the canvas (each key answers 4 px past its edge, so the lower ones are 48 px to a thumb). */
export function reactor2KeyAt(L: Rc2Layout, px: number, py: number): number | null {
  const x = px / L.k;
  const y = py / L.k;
  for (const b of L.keys) if (x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) return b.key;
  return null;
}

function tiles(L: Rc2Layout, n: number): Rc2Rect[] {
  const P = L.panel;
  const w = (P.w - 24 - (n - 1) * 6) / n;
  return Array.from({ length: n }, (_, i) => ({ x: P.x + 12 + i * (w + 6), y: P.y + 41, w, h: 48 }));
}

/** The step tile under a point while an alarm is up: the nearest one, so no touch falls between two. */
export function reactor2TileAt(L: Rc2Layout, s: RcState, px: number, py: number): number | null {
  if (s.alarm < 0) return null;
  const x = px / L.k;
  const y = py / L.k;
  if (y < L.panel.y + 33 || y > L.panel.y + L.panel.h + 2) return null;
  let best = 0;
  let gap = Infinity;
  tiles(L, s.deal.alarms[s.alarm]!.steps.length).forEach((b, i) => {
    const d = x < b.x ? b.x - x : x > b.x + b.w ? x - b.x - b.w : 0;
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/** Where a gauge's value sits: every range the same height, the rest of the scale straight to each end. */
function gaugeY(L: Rc2Layout, s: RcState, gi: number, v: number): number {
  const [lo, hi] = rcBand(s, gi);
  const H = L.foot - L.top;
  const half = (H * rcRules(s.level, s.rev).span) / RC_FULL / 2;
  const mid = (L.top + L.foot) / 2;
  if (v > hi) return lerp(mid - half, L.top, clamp01((v - hi) / (RC_FULL - hi)));
  if (v < lo) return lerp(L.foot, mid + half, clamp01(v / lo));
  return lerp(mid + half, mid - half, (v - lo) / (hi - lo));
}

/* ============================== Small parts ============================== */

/** Canvas pixels to one of the picture's: what is kept is kept at the screen's own sharpness. */
let unit = 1;

/** A lit line: a bright thread in its own soft light. */
function light(c: Ctx, rgb: Rgb, core: string, width: number, a: number, reach: number): void {
  if (a <= 0.01) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  softLight(c, rgb, core, width, reach * 1.35, 0.8, arcadeReducedEffects() ? 3 : 7);
  c.globalAlpha = was;
}

/** `wide` stretches the letters across: the figures are set a little wide. */
function words(c: Ctx, text: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800, fit = 0, wide = 1): number {
  c.font = `${weight} ${size}px ${JZ_FONT}`;
  let w = c.measureText(text).width;
  if (wide !== 1) {
    c.save();
    c.translate(x, 0);
    c.scale(wide, 1);
    const across = words(c, text, 0, y, size, colour, align, weight, fit / wide) * wide;
    c.restore();
    return across;
  }
  if (fit > 0 && w > fit) {
    c.font = `${weight} ${Math.max(10, (size * fit) / w)}px ${JZ_FONT}`;
    w = c.measureText(text).width;
  }
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  c.fillStyle = colour;
  c.fillText(text, x, y + size * 0.355);
  return w;
}

/** A dark plate in a thin steel edge: light along its top, a shadow under its foot, and a second hairline inside. */
function steel(c: Ctx, b: Rc2Rect, r: number, face: string | CanvasGradient, edge = 1.4, inner = 2.4): void {
  rrect(c, b.x - 0.5, b.y + 2.6, b.w + 1, b.h, r);
  c.fillStyle = "rgba(0,0,0,0.78)";
  c.fill();
  rrect(c, b.x, b.y, b.w, b.h, r);
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#6F8391"], [0.05, "#506575"], [0.3, "#2E4253"], [0.7, "#2C4050"], [0.92, "#42596A"], [1, "#5F7685"]]);
  c.fill();
  rrect(c, b.x + edge, b.y + edge, b.w - edge * 2, b.h - edge * 2, Math.max(1, r - edge));
  c.fillStyle = "#050910";
  c.fill();
  rrect(c, b.x + edge + 0.5, b.y + edge + 0.5, b.w - edge * 2 - 1, b.h - edge * 2 - 1, Math.max(1, r - edge - 0.4));
  c.fillStyle = face;
  c.fill();
  // The light it catches: along the top, and on the two lower corners.
  c.save();
  rrect(c, b.x + 0.6, b.y + 0.6, b.w - 1.2, b.h - 1.2, r - 0.4);
  c.strokeStyle = linear(c, b.x, 0, b.x + b.w, 0, [[0, "rgba(206,226,236,0)"], [0.2, "rgba(206,226,236,0.3)"], [0.55, "rgba(206,226,236,0.05)"], [0.9, "rgba(206,226,236,0.42)"], [1, "rgba(206,226,236,0.1)"]]);
  c.lineWidth = 1;
  c.stroke();
  c.restore();
  if (inner <= 0) return;
  rrect(c, b.x + edge + inner, b.y + edge + inner, b.w - (edge + inner) * 2, b.h - (edge + inner) * 2, Math.max(1, r - edge - inner));
  c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "rgba(128,158,176,0.34)"], [0.5, "rgba(128,158,176,0.2)"], [1, "rgba(150,182,198,0.44)"]]);
  c.lineWidth = 0.8;
  c.stroke();
}

/** A round lamp in its collar. `on` null: out. */
function lamp(c: Ctx, x: number, y: number, r: number, on: Rgb | null, a = 1, pip = 1): void {
  c.fillStyle = "rgba(0,0,0,0.7)";
  c.beginPath();
  c.arc(x, y + r * 0.35, r * 1.04, 0, TAU);
  c.fill();
  if (on) glow(c, x, y, r * 2, on, 0.5 * a);
  c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#A3B6C1"], [0.18, "#5E7482"], [0.5, "#1D2B37"], [0.8, "#22323F"], [1, "#6F8794"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#060B12";
  c.beginPath();
  c.arc(x, y, r * 0.8, 0, TAU);
  c.fill();
  c.strokeStyle = on ? rgba(on, 0.22 * a) : "rgba(38,116,140,0.75)";
  c.lineWidth = r * 0.1;
  c.beginPath();
  c.arc(x, y, r * 0.5, 0, TAU);
  c.stroke();
  if (!on) return;
  c.globalAlpha *= a;
  c.fillStyle = radial(c, x, y, 0, r * 0.7 * pip, [[0, "#FFFFFF"], [0.34, "#FFFFFF"], [0.5, rgba(on, 1)], [0.72, rgba(on, 0.92)], [1, rgba(on, 0)]]);
  c.beginPath();
  c.arc(x, y, r * 0.7 * pip, 0, TAU);
  c.fill();
  c.globalAlpha /= a || 1;
}

function flame(c: Ctx, x: number, y: number, s: number): void {
  const k = s / 20;
  c.fillStyle = "#FF3E58";
  c.beginPath();
  c.moveTo(x - 1 * k, y - 10 * k);
  c.bezierCurveTo(x + 1 * k, y - 5 * k, x + 8 * k, y - 2 * k, x + 7.6 * k, y + 4 * k);
  c.bezierCurveTo(x + 7 * k, y + 9 * k, x + 3 * k, y + 10 * k, x, y + 10 * k);
  c.bezierCurveTo(x - 5 * k, y + 10 * k, x - 8 * k, y + 7 * k, x - 7.6 * k, y + 2.4 * k);
  c.bezierCurveTo(x - 7 * k, y - 1 * k, x - 5.6 * k, y - 2.6 * k, x - 4.4 * k, y - 4 * k);
  c.bezierCurveTo(x - 4 * k, y - 2.6 * k, x - 3.4 * k, y - 2 * k, x - 2.4 * k, y - 1.8 * k);
  c.bezierCurveTo(x - 2.6 * k, y - 5 * k, x - 2.4 * k, y - 8 * k, x - 1 * k, y - 10 * k);
  c.fill();
  c.fillStyle = "#060A12";
  c.beginPath();
  c.moveTo(x + 0.6 * k, y + 0.8 * k);
  c.bezierCurveTo(x + 1.4 * k, y + 3 * k, x + 3.4 * k, y + 4 * k, x + 3 * k, y + 6.6 * k);
  c.bezierCurveTo(x + 2.4 * k, y + 9 * k, x - 2.4 * k, y + 9 * k, x - 3 * k, y + 6.4 * k);
  c.bezierCurveTo(x - 3 * k, y + 4 * k, x - 0.4 * k, y + 3.4 * k, x + 0.6 * k, y + 0.8 * k);
  c.fill();
}

function gaugeMark(c: Ctx, x: number, y: number, s: number): void {
  c.strokeStyle = "#22DDF6";
  c.lineCap = "round";
  c.lineWidth = s * 0.14;
  c.beginPath();
  c.arc(x, y, s * 0.4, 0.74 * Math.PI, 2.26 * Math.PI);
  c.moveTo(x, y + s * 0.02);
  c.lineTo(x + s * 0.17, y - s * 0.16);
  c.stroke();
}

/** A key's own mark, in a 22 px square round its middle. */
function keyMark(c: Ctx, key: number, x: number, y: number, a: number): void {
  c.save();
  c.globalAlpha *= a;
  c.lineCap = "round";
  c.lineJoin = "round";
  if (key === RC_KEY_COOL) {
    c.fillStyle = "#FF3E58";
    c.beginPath();
    c.moveTo(x, y - 11);
    c.bezierCurveTo(x + 2.4, y - 5.4, x + 7.4, y - 1.6, x + 7.4, y + 3.2);
    c.bezierCurveTo(x + 7.4, y + 7.8, x + 4, y + 10, x, y + 10);
    c.bezierCurveTo(x - 4, y + 10, x - 7.4, y + 7.8, x - 7.4, y + 3.2);
    c.bezierCurveTo(x - 7.4, y - 1.6, x - 2.4, y - 5.4, x, y - 11);
    c.fill();
  } else if (key === RC_KEY_RODS) {
    c.fillStyle = "#F9CC74";
    for (const d of [-6.4, 0, 6.4]) {
      rrect(c, x + d - 2.1, y - 9, 4.2, 18, 1.4);
      c.fill();
    }
  } else if (key === RC_KEY_VENT) {
    c.strokeStyle = "#35E3F8";
    c.lineWidth = 2.6;
    c.beginPath();
    for (const d of [-4, 2, 8]) {
      c.moveTo(x - 8, y + d + 1);
      c.lineTo(x, y + d - 5);
      c.lineTo(x + 8, y + d + 1);
    }
    c.stroke();
  } else if (key === RC_KEY_STEAM) {
    c.strokeStyle = "#A8F0F6";
    c.lineWidth = 2.2;
    c.translate(x, y);
    c.transform(1, 0, -0.07, 1, 0, 0);
    c.translate(-x, -y);
    c.beginPath();
    for (const d of [-6, 0.4, 6.8]) {
      c.moveTo(x + d - 1.6, y - 9.4);
      c.bezierCurveTo(x + d + 3.6, y - 4.6, x + d - 5.2, y - 0.4, x + d - 0.6, y + 4);
      c.bezierCurveTo(x + d + 1.4, y + 6, x + d - 0.6, y + 8, x + d - 2.6, y + 9.4);
    }
    c.stroke();
  } else if (key === RC_KEY_REFILL) {
    c.strokeStyle = "#A8F0F6";
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(x - 9, y + 1);
    c.lineTo(x - 9, y + 8.4);
    c.lineTo(x + 9, y + 8.4);
    c.lineTo(x + 9, y + 1);
    c.moveTo(x, y - 9);
    c.lineTo(x, y + 3);
    c.moveTo(x - 4.6, y - 1.4);
    c.lineTo(x, y + 3.2);
    c.lineTo(x + 4.6, y - 1.4);
    c.stroke();
  } else {
    c.fillStyle = "#C9DCE8";
    boltMark(c, x, y, 19);
    c.fill();
  }
  c.restore();
}

/* ============================== The room that never moves ============================== */

/** The room's foot under a phone's board: its floor, scan lines and side traces run on to the screen's edge (CSS, still). */
const FOOT_TRACES = "repeating-linear-gradient(90deg, rgba(70,102,118,0.36) 0 1px, transparent 1px 4.4px)";
export const REACTOR2_FOOT = {
  backgroundColor: "#0A141E",
  backgroundImage: `${FOOT_TRACES}, ${FOOT_TRACES}, repeating-linear-gradient(180deg, rgba(120,170,190,0.035) 0 1px, transparent 1px 3px)`,
  backgroundPosition: "8.5px 0, calc(100% - 8.5px) 0, 0 0",
  backgroundSize: "45px 100%, 45px 100%, 100% 100%",
  backgroundRepeat: "no-repeat",
} as const;

function paintRoom(c: Ctx, L: Rc2Layout): void {
  c.fillStyle = linear(c, 0, 0, 0, L.A, [[0, "#0B1621"], [0.32, "#0B1722"], [0.62, "#060D15"], [1, "#0A141E"]]);
  c.fillRect(0, 0, L.W, L.A);
  c.fillStyle = "rgba(120,170,190,0.03)";
  for (let y = 0; y < L.A; y += 3) c.fillRect(0, y, L.W, 1);
  // Bundles of traces down both sides, each ending on its own node beside the machines.
  const turn = L.core.y - L.core.r - 2;
  c.lineWidth = 1;
  for (let i = 0; i < 11; i++) {
    const x0 = 9 + i * 4.4;
    // Each trace lies in its own black groove.
    c.fillStyle = "rgba(1,4,8,0.62)";
    c.fillRect(x0 + 0.5, 0, 2, i < 4 ? turn + i * 14 : L.panel.y - 20);
    c.fillRect(L.W - x0 - 2.5, 0, 2, i < 9 && !L.card ? turn + i * 14 : L.panel.y - 20);
    for (const gx of [x0 + 0.5, L.W - x0 - 2.5]) c.fillRect(gx, L.panel.y + 40, 2, L.A);
    c.strokeStyle = i % 3 === 0 ? "rgba(84,130,146,0.46)" : "rgba(50,84,98,0.5)";
    c.beginPath();
    c.moveTo(x0, 0);
    c.lineTo(x0, i < 4 ? turn + i * 14 : L.panel.y - 20);
    c.moveTo(L.W - x0, 0);
    c.lineTo(L.W - x0, i < 9 && !L.card ? turn + i * 14 : L.panel.y - 20);
    c.stroke();
    c.beginPath();
    c.moveTo(x0, L.panel.y + 40);
    c.lineTo(x0, L.A);
    c.moveTo(L.W - x0, L.panel.y + 40);
    c.lineTo(L.W - x0, L.A);
    c.stroke();
    const nodes: [number, number][] = i < 4 ? [[x0, turn + i * 14]] : [];
    if (i < 7 && !L.card) {
      nodes.push([L.W - x0, turn + i * 14]);
      c.beginPath();
      c.moveTo(L.W - x0, turn + i * 14 + 3);
      c.lineTo(L.W - x0 - 46, turn + i * 14 + 49);
      c.lineTo(L.W - x0 - 46, L.cols[0]!.y);
      c.stroke();
    }
    c.strokeStyle = "rgba(112,150,166,0.6)";
    for (const [x, y] of nodes) {
      c.beginPath();
      c.arc(x, y, 2, 0, TAU);
      c.stroke();
    }
  }
  // The short runs between the keys and the panel.
  c.strokeStyle = "rgba(74,106,122,0.5)";
  for (const [x, way] of [[L.cols[0]!.x + L.cols[0]!.w * 0.54, -1], [L.cols[2]!.x + L.cols[2]!.w * 0.46, 1]] as const)
    for (let i = 0; i < 6; i++) {
      const y = L.keys[0]!.y + L.keys[0]!.h + 3;
      c.beginPath();
      c.moveTo(x + i * 5 - 12, y);
      c.lineTo(x + i * 5 - 12 + way * 9, y + 12);
      c.stroke();
    }

  for (let i = 0; i < 3; i++) {
    const b = L.cols[i]!;
    steel(c, b, 9, linear(c, 0, b.y, 0, b.y + b.h, [[0, "#080E17"], [0.5, "#03060B"], [1, "#050A12"]]), 1.7, 2.1);
    // The name and its mark, centred together.
    c.font = `800 14px ${JZ_FONT}`;
    const tw = c.measureText(NAMES[i]!).width;
    const x0 = b.x + b.w / 2 - (tw + 25) / 2;
    const y = b.y + 19.5;
    if (i === 0) flame(c, x0 + 8, y - 0.5, 19);
    else if (i === 1) {
      c.fillStyle = "#FBCB6C";
      boltMark(c, x0 + 8, y - 0.5, 23);
      c.fill();
    } else gaugeMark(c, x0 + 8, y, 20);
    words(c, NAMES[i]!, x0 + 25, y, 14, INK, "left");
    // The tube and its rungs.
    const mx = b.x + b.w / 2;
    steel(c, { x: mx - 24, y: L.top - 4, w: 48, h: L.foot - L.top + 8 }, 5.5, "#03060B", 1.7, 0);
    const n = Math.round((L.foot - L.top) / 8.8);
    const step = (L.foot - L.top) / n;
    for (let r = 0; r < n; r++) {
      c.fillStyle = linear(c, mx - 19, 0, mx + 19, 0, [[0, "#101A27"], [0.5, "#223141"], [1, "#101A27"]]);
      c.fillRect(mx - 18.5, L.top + r * step + 0.6, 37, step - 1.3);
    }
    c.strokeStyle = "rgba(150,176,190,0.7)";
    c.lineWidth = 1;
    c.beginPath();
    for (let r = 0; r <= 20; r++) {
      const ty = L.top + ((L.foot - L.top) * r) / 20;
      const len = r % 5 === 0 ? 9 : 4;
      c.moveTo(mx - 28, ty);
      c.lineTo(mx - 28 - len, ty);
      c.moveTo(mx + 28, ty);
      c.lineTo(mx + 28 + len, ty);
    }
    c.stroke();
  }
  // The vents either side of a lone Steam key.
  if (L.sys === 4) {
    const y = L.keys[3]!.y + 9;
    c.fillStyle = "#1B3142";
    for (const side of [0, 1])
      for (let i = 0; i < 10; i++) {
        rrect(c, (side ? L.keys[3]!.x + L.keys[3]!.w + 13 : L.keys[3]!.x - 13 - 9 * 8.2 - 4) + i * 8.2, y, 4, 22, 1.6);
        c.fill();
      }
  }
  if (L.sweep) {
    const b = L.sweep;
    steel(c, b, 5, "#03060B", 1.5, 1.6);
  }
}

/* ============================== The machines ============================== */

/** What a finish does to the room: how gold and how red its machines run, and what is left of them. */
interface Mood {
  /** 0 cyan … 1 gold (the core, the turbine, the pipes). */
  gold: number;
  red: number;
  /** The core's bars, 0 empty … 1 as the output made. */
  bars: number;
  /** The core's arcs: 0 at rest … 1 wild. */
  wild: number;
  /** The finish has taken over: no held keys, no alarm. */
  over: boolean;
  /** The lower keys' and the words' light. */
  dim: number;
  lamps: "play" | "gold" | "red";
  /** reactorRev 3: the output is cut, so the core and its pipes are out. */
  cut?: boolean;
}
const PLAY: Mood = { gold: 0, red: 0, bars: 1, wild: 0, over: false, dim: 1, lamps: "play" };
/** What a cut output leaves of the core's light. */
const ASH: Rgb = [52, 76, 90];

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [Math.round(lerp(a[0], b[0], k)), Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k))];
const PALE: Rgb = [246, 220, 164];
const lightOf = (m: Mood): Rgb => (m.cut ? ASH : m.red > 0 ? mix(CYAN, RED, m.red) : mix(CYAN, m.over ? PALE : GOLD, m.gold));

function pipes(c: Ctx, L: Rc2Layout, m: Mood): void {
  const col = lightOf(m);
  const top = L.cols[0]!.y;
  const { core, turb, card } = L;
  const runs: [number, number][][] = [];
  if (!turb) {
    runs.push([[core.x - core.r + 6, core.y + 4], [L.cols[0]!.x + L.cols[0]!.w / 2 + 8, core.y + 4], [L.cols[0]!.x + L.cols[0]!.w / 2, core.y + 12], [L.cols[0]!.x + L.cols[0]!.w / 2, top]]);
    runs.push([[core.x + core.r - 6, core.y + 4], [L.cols[2]!.x + L.cols[2]!.w / 2 - 8, core.y + 4], [L.cols[2]!.x + L.cols[2]!.w / 2, core.y + 12], [L.cols[2]!.x + L.cols[2]!.w / 2, top]]);
    runs.push([[core.x, core.y + core.r], [core.x, top]]);
  } else if (!card) {
    const jx = L.W / 2;
    runs.push([[turb.x + turb.r, core.y + 5], [core.x - core.r + 4, core.y + 5]]);
    runs.push([[jx, core.y + 5], [jx, top]]);
    runs.push([[core.x + core.r * 0.86, core.y + core.r * 0.55], [core.x + core.r * 0.98, core.y + core.r * 0.72], [core.x + core.r * 0.98, top]]);
    runs.push([[turb.x - 7, turb.y + turb.r], [turb.x - 7, top]]);
  } else {
    runs.push([[turb.x + turb.r - 2, core.y + 14], [turb.x + turb.r + 9, core.y + 5], [core.x - core.r + 4, core.y + 5]]);
    runs.push([[core.x + core.r - 4, core.y + 5], [card.x - 12, core.y + 5], [card.x + 2, core.y + 14]]);
    runs.push([[turb.x + 10, turb.y + turb.r], [turb.x + 10, top]]);
    runs.push([[core.x + 3, core.y + core.r], [core.x + 3, top]]);
    runs.push([[card.x + card.w * 0.4, card.y + card.h * (L.sys >= 6 ? 1 : 0.8)], [card.x + card.w * 0.4, top]]);
  }
  for (const pts of runs) {
    trace(c, pts);
    c.lineJoin = "round";
    c.lineCap = "butt";
    c.strokeStyle = "#05090F";
    c.lineWidth = 12;
    c.stroke();
    c.strokeStyle = "#2B4152";
    c.lineWidth = 9.6;
    c.stroke();
    c.strokeStyle = "#07121B";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = rgba(col, 0.95);
    c.lineWidth = 4.6;
    c.stroke();
    c.strokeStyle = m.cut ? "#1B2C38" : m.red > 0.5 ? "#7C1830" : m.gold > 0.5 ? "#8A6428" : "#0A7E98";
    c.lineWidth = 1.5;
    c.stroke();
  }
  if (turb && !card) {
    // The collar where the core's pipe turns down.
    for (const [w, line] of [[9.6, "#2B4152"], [7, "#07121B"], [4.6, rgba(col, 0.95)], [1.5, m.cut ? "#1B2C38" : m.red > 0.5 ? "#7C1830" : m.gold > 0.5 ? "#8A6428" : "#0A7E98"]] as const) {
      c.strokeStyle = line;
      c.lineWidth = w;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(L.W / 2, core.y + 5);
      c.lineTo(core.x - core.r + 4, core.y + 5);
      c.stroke();
    }
  }
}

const DIAL = (Math.PI * 200) / 180;
const dialAt = (v: number) => -Math.PI / 2 + (v / RC_FULL - 0.5) * DIAL;

/** The turbine's steel round its dark well. */
function turbineRim(c: Ctx, x: number, y: number, r: number, col: Rgb): void {
  c.fillStyle = "rgba(0,0,0,0.72)";
  c.beginPath();
  c.ellipse(x, y + 4.5, r * 1.03, r * 1.02, 0, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, 0, y - r, 0, y + r, [[0, "#8599A6"], [0.16, "#3B4E5D"], [0.6, "#17232F"], [1, "#33485A"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#03060B";
  c.beginPath();
  c.arc(x, y, r * 0.955, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(col, 0.28);
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, r * 0.83, 0, TAU);
  c.stroke();
}

/** Twelve curved silver scoops round 0,0: they catch the hub's light at the root and shade off along one edge. */
function turbineBlades(c: Ctx, R: number, col: Rgb, won: boolean): void {
  const n = 12;
  const blade = radial(c, 0, 0, R * 0.2, R, won
    ? [[0, "#1C140A"], [0.16, "#4A3718"], [0.3, "#EBCB88"], [0.48, "#D9C191"], [0.7, "#A9B3B2"], [0.92, "#EEF3F2"], [1, "#9FB2B8"]]
    : [[0, "#06141C"], [0.2, "#0A2C3A"], [0.36, rgba(col, 0.95)], [0.46, rgba(col, 1)], [0.6, "#6E97A8"], [0.76, "#B7C7CF"], [0.92, "#F1F6F8"], [1, "#A9B8C0"]]);
  for (let i = 0; i < n; i++) {
    c.save();
    c.rotate((i / n) * TAU);
    c.beginPath();
    c.moveTo(R * 0.27, R * 0.02);
    c.bezierCurveTo(R * 0.5, -R * 0.2, R * 0.78, -R * 0.14, R * 0.99, R * 0.12);
    c.quadraticCurveTo(R * 0.97, R * 0.34, R * 0.88, R * 0.5);
    c.bezierCurveTo(R * 0.76, R * 0.24, R * 0.52, R * 0.1, R * 0.27, R * 0.13);
    c.closePath();
    c.fillStyle = blade;
    c.fill();
    c.fillStyle = linear(c, R * 0.55, -R * 0.06, R * 0.62, R * 0.3, [[0, "rgba(4,10,16,0)"], [0.6, "rgba(4,10,16,0.06)"], [1, "rgba(4,10,16,0.5)"]]);
    c.fill();
    c.strokeStyle = "#03060B";
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
}

function turbine(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, turn: number): void {
  const T = L.turb;
  if (!T) return;
  const { x, y, r } = T;
  const col = mix(CYAN, GOLD, m.gold);
  const won = m.over && m.gold > 0.4;
  const tint = mix(CYAN, GOLD, twelfth(m.gold));
  const half = r * 1.14;
  const look = `${r}:${twelfth(m.gold)}:${won}`;
  stamp(c, `reactor2-rim:${look}:${unit}`, x - half, y - half, half * 2, half * 2, (g) => turbineRim(g, half, half, r, tint), unit);
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  drawSprite(c, `reactor2-blades:${look}`, -half, -half, half * 2, half * 2, (g) => {
    g.translate(half, half);
    turbineBlades(g, r * 0.77, tint, won);
  });
  c.restore();
  additive(c, true);
  glow(c, x, y, r * 0.66, col, won ? 0.26 : 0.4);
  additive(c, false);
  c.fillStyle = "#081018";
  c.beginPath();
  c.arc(x, y, r * 0.25, 0, TAU);
  c.fill();
  glow(c, x, y, r * 0.3, col, 0.7);
  c.fillStyle = rgba(col, 1);
  c.beginPath();
  c.arc(x, y, r * 0.145, 0, TAU);
  c.fill();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x, y, r * 0.09, 0, TAU);
  c.fill();
  // The dial: the range round the demand, the demand's gold pointer, the speed.
  const [lo, hi] = rcBand(s, RC_TURB);
  const inside = rcInBand(s, RC_TURB);
  c.lineCap = "butt";
  c.strokeStyle = rgba(CYAN, inside ? 1 : 0.72);
  c.lineWidth = r * 0.085;
  c.beginPath();
  c.arc(x, y, r * 0.885, dialAt(Math.max(0, lo)), dialAt(Math.min(RC_FULL, hi)));
  c.stroke();
  const na = dialAt(s.v[RC_TURB]!);
  c.strokeStyle = "#FFFFFF";
  c.lineWidth = Math.max(2, r * 0.05);
  c.beginPath();
  c.moveTo(x + Math.cos(na) * r * 0.76, y + Math.sin(na) * r * 0.76);
  c.lineTo(x + Math.cos(na) * r * 0.985, y + Math.sin(na) * r * 0.985);
  c.stroke();
  const da = dialAt(s.demand);
  c.save();
  c.translate(x + Math.cos(da) * r * 0.89, y + Math.sin(da) * r * 0.89);
  c.rotate(da + Math.PI / 2);
  polygon(c, [[-r * 0.12, -r * 0.13], [r * 0.12, -r * 0.13], [0, r * 0.13]]);
  c.fillStyle = "#EBC27A";
  c.fill();
  c.strokeStyle = "#4A3412";
  c.lineWidth = 0.8;
  c.stroke();
  c.restore();
}

/** Thin white arcs round and across the core's glass: it is over, won or burnt out. */
function crackle(c: Ctx, L: Rc2Layout, seed: number, col: Rgb, core: string, a: number): void {
  const { x, y, r } = L.core;
  for (let j = 0; j < 3; j++) {
    trace(c, ringPath(x, y, r * (0.74 + 0.07 * j), r * 0.09, seed + 40 + j * 9, 0, TAU, r * 0.11));
    c.closePath();
    light(c, col, core, 1.3, a, 2.5);
  }
  for (let j = 0; j < 12; j++) {
    const t = (j / 12) * TAU + hash(seed, 200 + j) * 0.4;
    const from = 0.6 + 0.15 * hash(seed, 220 + j);
    const to = 0.98 + 0.16 * hash(seed, 240 + j);
    trace(c, boltPath(x + Math.cos(t) * r * from, y + Math.sin(t) * r * from, x + Math.cos(t + 0.16) * r * to, y + Math.sin(t + 0.16) * r * to, r * 0.09, seed + 260 + j, r * 0.08));
    light(c, col, core, 1.2, a, 2.5);
  }
}

/** The ring of small sparks that lives round the core's glass. */
function coreArcs(c: Ctx, L: Rc2Layout, seed: number, col: Rgb, core: string, wild: number): void {
  const { x, y, r } = L.core;
  for (let i = 0; i < 2; i++) {
    trace(c, ringPath(x, y, r * (0.79 - 0.022 * i), r * (0.036 + 0.07 * wild), seed + i * 17, 0, TAU, 4.5));
    c.closePath();
    light(c, col, core, 1.7 + wild * 0.9 - 0.6 * i, 1, 3.4 + wild * 4);
  }
  if (wild <= 0.05) return;
  const loops = 10;
  for (let i = 0; i < loops; i++) {
    const a = (i / loops) * TAU + hash(seed, 60 + i) * 0.5;
    const wide = 0.28 + hash(seed, 80 + i) * 0.14;
    const far = r * (1.05 + 0.3 * wild * (0.7 + 0.3 * hash(seed, 100 + i)));
    const pts: [number, number][] = [];
    for (let j = 0; j <= 20; j++) {
      const u = j / 20;
      const aa = a + (u - 0.5) * 2 * wide * (1 + 0.5 * Math.sin(u * Math.PI));
      const rr = lerp(r * 0.86, far, Math.sin(u * Math.PI) ** 0.6) + (hash(seed + i * 31, j) - 0.5) * r * 0.09;
      pts.push([x + Math.cos(aa) * rr, y + Math.sin(aa) * rr]);
    }
    trace(c, pts);
    light(c, col, core, 2.3, clamp01(wild * 1.3), 4);
  }
}

/** The core's still parts: its light on the room, the steel, the collar and the glass. */
function drumBase(c: Ctx, L: Rc2Layout, m: Mood): void {
  const { x, y, r } = L.core;
  const col = lightOf(m);
  glow(c, x, y, r * (1.6 + 0.4 * m.wild), col, clamp01(0.74 + 0.26 * Math.max(m.gold, m.red)));
  glow(c, x, y, r * 1.3, col, 0.8);
  if (m.gold > 0) glow(c, x, y, r * 1.5, col, 0.8 * m.gold);
  c.fillStyle = "rgba(0,0,0,0.66)";
  c.beginPath();
  c.arc(x, y + 4, r * 1.01, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, 0, y - r, 0, y + r, [[0, "#4E7282"], [0.3, "#1B2C39"], [0.7, "#141F2A"], [1, "#3E5667"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#050B12";
  c.beginPath();
  c.arc(x, y, r * 0.94, 0, TAU);
  c.fill();
  c.strokeStyle = linear(c, 0, y - r, 0, y + r, [[0, rgba(col, 0.95)], [0.4, rgba(col, 0.35)], [1, rgba(col, 0.12)]]);
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(x, y, r - 0.6, 0, TAU);
  c.stroke();
  // The collar: a broken ring of light, the line inside it and eight small bolts.
  c.strokeStyle = rgba(col, 0.8);
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, r * 0.812, 0, TAU);
  c.stroke();
  c.strokeStyle = rgba(col, 0.92);
  c.lineWidth = r * 0.052;
  c.lineCap = "butt";
  const seg = 28;
  c.beginPath();
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    c.moveTo(x + Math.cos(a) * r * 0.865, y + Math.sin(a) * r * 0.865);
    c.arc(x, y, r * 0.865, a, a + (TAU / seg) * 0.72);
  }
  c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.14;
    c.fillStyle = "#0B151E";
    c.beginPath();
    c.arc(x + Math.cos(a) * r * 0.885, y + Math.sin(a) * r * 0.885, r * 0.032, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(120,150,166,0.5)";
    c.lineWidth = 0.6;
    c.stroke();
  }
  // The glass.
  const g = r * 0.78;
  c.save();
  c.beginPath();
  c.arc(x, y, g, 0, TAU);
  c.clip();
  const hot = Math.max(m.gold, m.red);
  c.fillStyle = radial(c, x, y + g * (hot > 0.02 ? 0.1 : 0.3), 0, g * 1.15, hot > 0.02
    ? [[0, rgba(mix(mix(CYAN, [255, 246, 214], m.gold), RED, m.red), 0.55 + 0.4 * hot)], [0.6, rgba(col, 0.55 + 0.35 * hot)], [1, rgba(col, 0.42 + 0.4 * m.red)]]
    : m.cut
      ? [[0, "#22343F"], [0.48, "#16242E"], [1, "#0A141C"]]
      : [[0, "#8AF8FF"], [0.22, "#35DDFE"], [0.48, "#1794BE"], [0.76, "#0F506A"], [1, "#0C2F40"]]);
  c.fillRect(x - g, y - g, g * 2, g * 2);
  const pitch = g * 0.238;
  for (let i = 0; i <= 7; i++) {
    c.fillStyle = `rgba(4,20,30,${0.42 * (1 - m.gold)})`;
    c.fillRect(x + (i - 3.5) * pitch - 0.7, y - g, 1.4, g * 2);
  }
  c.restore();
}

/** A share in twelfths, so a slow fade is a dozen pictures and not one a frame. */
const twelfth = (v: number) => Math.round(clamp01(v) * 12) / 12;

function drum(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, low: boolean): void {
  const { x, y, r } = L.core;
  const col = lightOf(m);
  const g = r * 0.78;
  const q: Mood = { ...m, gold: twelfth(m.gold), red: twelfth(m.red), wild: twelfth(m.wild) };
  const box = { x: x - r * 2.05, y: y - r * 2.05, w: r * 4.1, h: r * 4.1 };
  const look = `${q.gold}:${q.red}:${q.wild}:${m.over}${m.cut ? ":cut" : ""}`;
  keepIn(c, box, "reactor2-drum", `${look}:${x}:${y}:${r}`, 1, unit, (k) => drumBase(k, L, q));
  c.save();
  c.beginPath();
  c.arc(x, y, g, 0, TAU);
  c.clip();
  const out = clamp01(s.out / rcOutFull(s)) * m.bars;
  const n = 7;
  const pitch = g * 0.238;
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * pitch;
    const off = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
    const wave = low || m.over ? 0 : Math.sin(s.tick * 0.11 + i * 1.7) * 0.025;
    const h = g * 2 * clamp(lerp(0.07 + 0.92 * out * (1 - 0.42 * off * (1 - out)) + wave * (out > 0.02 ? 1 : 0.4), 0.94, m.gold), 0, 0.96) * (m.red > 0.4 ? 0.4 : 1);
    if (m.bars <= 0.01 || h < 2) continue;
    const top = y + g * 0.86 - h * 0.88;
    c.fillStyle = m.cut ? "#4E6776" : m.gold > 0.4 ? "#FFFBE8" : m.red > 0.4 ? "rgba(255,190,200,0.4)" : "#EFFEFF";
    if (!low && !m.cut) glow(c, bx, top + 3, pitch * 1.1, col, 0.55);
    rrect(c, bx - pitch * 0.17, top, pitch * 0.34, h + 4, pitch * 0.17);
    c.fill();
  }
  c.fillStyle = linear(c, 0, y - g, 0, y + g, [[0, "rgba(180,240,255,0.16)"], [0.4, "rgba(180,240,255,0)"], [1, "rgba(180,240,255,0)"]]);
  c.fillRect(x - g, y - g, g * 2, g * 2);
  c.restore();
  const seed = Math.floor(s.tick / (low ? 30 : 5)) + 3;
  if (m.gold > 0.05 && m.over) {
    // Held to the buzzer: the core blazes pale gold.
    additive(c, true);
    glow(c, x, y, r * 1.45, [255, 236, 186], 0.2 * m.gold);
    additive(c, false);
  }
  if (m.cut) return;
  boltsIn(c, box, "reactor2-arcs", `${seed}:${look}:${x}:${y}:${r}`, 1, unit, (k) => {
    const qc = lightOf(q);
    coreArcs(k, L, seed, q.over && q.gold > 0.4 ? [255, 238, 184] : qc, q.red > 0.4 ? "#FFE1E8" : q.gold > 0.4 ? "#FFFFF2" : "#E8FEFF", q.wild);
    // Over: it crackles all round its glass.
    if (q.over && q.gold > 0.05) crackle(k, L, seed, [255, 240, 190], "#FFFFFF", q.gold);
    if (q.over && q.red > 0.05) crackle(k, L, seed, [255, 70, 110], "#FFE6EC", q.red);
  });
}

/* ============================== The words over the columns ============================== */

function pill(c: Ctx, x: number, y: number, w: number, lit: Rgb | null, parts: readonly [string, number, string, number][]): void {
  rrect(c, x, y - 11.5, w, 23, 11.5);
  c.fillStyle = linear(c, 0, y - 11.5, 0, y + 11.5, [[0, "#0A121B"], [0.5, "#0D1722"], [1, "#101D29"]]);
  c.fill();
  c.strokeStyle = lit ? rgba(lit, 0.34) : "rgba(74,102,120,0.32)";
  c.lineWidth = 1;
  c.stroke();
  let at = x + 8;
  for (const [text, size, colour, gap] of parts) at += words(c, text, at, y, size, colour, "left", size > 12 ? 850 : 700, 0, size > 14 ? 1.08 : 1) + gap;
}

const pct = (v: number) => `${Math.round((100 * v) / RC_FULL)}%`;

/** `rate`: what a tick makes now, said beside the output. */
function plates(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, rate: number): void {
  const twice = rate > 1;
  const out = `${Math.min(100, Math.floor((100 * s.out) / rcOutFull(s)))}%`;
  const wide = 129;
  // For the framed desktop screen's side board; the plates below stay on the board.
  noteHud({ label: "Output", value: out, desk: true });
  if (L.turb) noteHud({ label: "Demand", value: pct(s.demand), desk: true });
  const calm = m.over ? 0 : rcCalm(s);
  if (L.turb && calm > 0) pill(c, clamp(L.turb.x - 55, 4, L.W), L.pillY, 111, CYAN, [["Steady", 12, "#B9CAD6", 13], [`${Math.ceil(calm / 60)} s`, 15, "#9BF1F8", 0]]);
  else if (L.turb) pill(c, clamp(L.turb.x - 55, 4, L.W), L.pillY, 111, null, [["Demand", 12, "#B9CAD6", 11], [pct(s.demand), 15, "#FFD584", 0]]);
  if (m.red > 0.5) return;
  const x = L.core.x - wide / 2 + (L.turb ? 1 : 0);
  const [a, b] = twice ? ["#FFFFFF", "#FFFFFF"] : rate === 0 ? ["#9BF1F8", "#FF7086"] : ["#9BF1F8", INK];
  c.font = `800 15px ${JZ_FONT}`;
  pill(c, x, L.pillY, wide, twice ? GOLD : rate === 0 ? RED : null, [["Output", 12, twice ? INK : "#B9CAD6", 8 + Math.max(0, 33 - c.measureText(out).width)], [out, 15, a!, 8.5], [`×${rate}`, 13.5, b!, 0]]);
}

function peaks(c: Ctx, L: Rc2Layout, s: RcState, m: Mood): void {
  const peak = m.over ? null : rcPeak(s);
  const K = rcTune(s.rev);
  // A cut output says how long is left of it, over the next Peak's countdown.
  const cut = m.cut ? (s.cut ?? 0) : 0;
  const text = cut > 0 ? `Cut out ${(cut / 60).toFixed(1)} s` : peak && !peak.on ? `Peak in ${(Math.max(1, peak.left) / 60).toFixed(1)} s` : "";
  c.font = `800 15px ${JZ_FONT}`;
  // Room for the widest figure, so the row doesn't shuffle as it counts.
  const tw = text ? c.measureText(cut > 0 ? "Cut out 3.0 s" : "Peak in 5.0 s").width + 15 : 0;
  const x0 = L.W / 2 - (54 + tw) / 2;
  for (let i = 0; i < 3; i++) {
    const from = K.peaks[i] ?? Infinity;
    const x = x0 + i * 27;
    const now = peak?.on === true && peak.index === i;
    const on = m.lamps === "gold" ? GOLD : m.lamps === "red" ? null : now ? GOLD : s.tick > from - K.peakWarn ? CYAN : null;
    lamp(c, x, L.lampY, 12, on, 1);
    if (m.lamps === "red") {
      c.strokeStyle = "rgba(196,44,72,0.8)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(x, L.lampY, 6.7, 0, TAU);
      c.stroke();
    }
    if (now && peak) {
      c.strokeStyle = "#FFE7A8";
      c.lineWidth = 2;
      c.lineCap = "butt";
      c.beginPath();
      c.arc(x, L.lampY, 11, -Math.PI / 2, -Math.PI / 2 + (TAU * peak.left) / K.peakTicks);
      c.stroke();
    }
  }
  if (text) words(c, text, x0 + 54 + 27, L.lampY, 15, cut > 0 ? "#FF7086" : INK, "left");
}

function reserve(c: Ctx, L: Rc2Layout, s: RcState, m: Mood): void {
  const b = L.card;
  if (!b) return;
  const both = L.sys >= 6;
  const box = both ? b : { ...b, y: b.y + b.h * 0.16, h: b.h * 0.66 };
  steel(c, box, 7, linear(c, 0, box.y, 0, box.y + box.h, [[0, "#22344A"], [0.4, "#142232"], [1, "#0B1521"]]), 1.3, 0);
  const x = b.x + b.w / 2;
  const u = b.h / 130;
  const y0 = both ? b.y : box.y + 2;
  const v = s.v[RC_TANK]!;
  const low = v < rcTune(s.rev).low;
  const beat = low && !m.over && s.tick % 30 < 15;
  words(c, "Reserve", x, y0 + 18 * u, 13, "#B4C6D4", "center", 700);
  rrect(c, b.x + 11, y0 + 29 * u, b.w - 22, 14, 3.4);
  c.fillStyle = "#03070C";
  c.fill();
  c.strokeStyle = beat ? "#FF4A68" : "#3D5466";
  c.lineWidth = 1;
  c.stroke();
  const n = 10;
  const w = (b.w - 29) / n;
  const lit = Math.ceil((v / RC_FULL) * n - 0.02);
  for (let i = 0; i < n; i++) {
    c.fillStyle = i < lit ? (low ? "#FF4A68" : "#35DDF4") : "#13202C";
    c.fillRect(b.x + 14.5 + i * w + 0.8, y0 + 29 * u + 3, w - 1.6, 8);
  }
  words(c, pct(v), x, y0 + 54 * u + (1 - u) * 8, 14, low ? "#FF8296" : INK);
  if (!both) return;
  words(c, "Backup", x, b.y + 88 * u, 13, "#B4C6D4", "center", 700);
  const on = s.gen === 1;
  lamp2(c, x - 14.5, b.y + 111 * u, on ? CYAN : RED, on || m.over || s.tick % 30 < 20 ? 1 : 0.35);
  words(c, on ? "On" : "Off", x + 10, b.y + 111 * u, 14, INK);
}
function lamp2(c: Ctx, x: number, y: number, col: Rgb, a: number): void {
  glow(c, x, y, 9, col, 0.8 * a);
  c.fillStyle = "#FFFFFF";
  c.globalAlpha *= a;
  c.beginPath();
  c.arc(x, y, 2.3, 0, TAU);
  c.fill();
  c.globalAlpha /= a;
}

/* ============================== The columns ============================== */

/** The top of power's range is the cut-out: a red line across the tube, brighter as power nears it and beating once it is hit. */
function cutLine(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, x: number, y: number, low: boolean): void {
  const room = rcBand(s, RC_POWER)[1] - s.v[RC_POWER]!;
  const near = m.cut ? 0.7 + 0.3 * Math.sin(s.tick * 0.3) : clamp01(1 - room / rcStripe(s));
  c.fillStyle = rgba(RED, 0.8 + 0.2 * near);
  c.fillRect(x - 23.5, y - 1.2, 47, 2.4);
  if (!low && near > 0.02) for (const side of [-1, 1]) glow(c, x + side * 23, y, 13, RED, 0.8 * near);
}

/** The gauge a Peak Demand strains: three chevrons climbing beside its tube to the foot of its range, faint while it is only announced. */
function strain(c: Ctx, L: Rc2Layout, s: RcState, gi: number, x: number): void {
  const on = rcPeak(s)?.on === true;
  const foot = L.foot - 6;
  const climb = foot - gaugeY(L, s, gi, rcBand(s, gi)[0]) - 10;
  const still = reducedMotion();
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    const u = still ? (i + 0.5) / 3 : (s.tick / 54 + i / 3) % 1;
    const y = foot - u * climb;
    c.strokeStyle = rgba(GAUGE[gi]!, (on ? 0.95 : 0.5) * Math.min(1, u * 5, (1 - u) * 5));
    c.beginPath();
    for (const side of [-1, 1]) {
      const cx = x + side * 45;
      c.moveTo(cx - 5, y + 3);
      c.lineTo(cx, y - 3);
      c.lineTo(cx + 5, y + 3);
    }
    c.stroke();
  }
}

/** How long Steam's first pull is shown on its way to Pressure (ticks of 1/60 s), and how often it runs again while it hurts. */
const LINK = 90;
const LINK_AGAIN = 60;
/** A route as points a few pixels apart, so light can run along it evenly. */
function evenly(way: readonly [number, number][]): [number, number][] {
  const out: [number, number][] = [way[0]!];
  for (let i = 1; i < way.length; i++) {
    const [ax, ay] = way[i - 1]!;
    const [bx, by] = way[i]!;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
    for (let j = 1; j <= n; j++) out.push([lerp(ax, bx, j / n), lerp(ay, by, j / n)]);
  }
  return out;
}
/** Steam's draw on pressure: a run of light from its key, up the side of the room and into the Pressure gauge. */
function link(c: Ctx, L: Rc2Layout, s: RcState): void {
  const from = L.keys.find((k) => k.key === RC_KEY_STEAM);
  if (!from || !s.steamAt) return;
  const since = s.tick - s.steamAt;
  let k = since / LINK;
  if (since >= LINK) {
    // Again while Steam is held with pressure near the foot of its range, where the turbine starts to starve.
    const [lo, hi] = rcBand(s, RC_PRESS);
    if (!(s.held & rcBit(RC_KEY_STEAM)) || s.v[RC_PRESS]! > lo + (hi - lo) * 0.15) return;
    k = (s.tick % LINK_AGAIN) / LINK_AGAIN;
  }
  const b = L.cols[2]!;
  const y0 = from.y - 5;
  const y1 = gaugeY(L, s, RC_PRESS, s.v[RC_PRESS]!);
  const side = L.W - 6;
  const way = evenly([[from.x + from.w * 0.7, from.y + 1], [from.x + from.w * 0.7, y0], [side - 5, y0], [side, y0 - 5], [side, y1 + 5], [side - 5, y1], [b.x + b.w / 2 + 39, y1]]);
  const pull = clamp01(k / 0.62);
  const fade = 1 - span(k, 0.72, 1);
  trace(c, way);
  light(c, CYAN, "rgba(120,232,246,0.55)", 1.4, 0.55 * fade, 3);
  if (reducedMotion()) {
    trace(c, way);
    light(c, CYAN, "#E8FEFF", 2.6, fade, 6);
  } else if (pull < 1) {
    trace(c, way, Math.max(0, pull - 0.3), pull);
    light(c, CYAN, "#E8FEFF", 3.2, 1, 7);
  }
  // It lands on the gauge it draws from.
  const hit = pulse(k, 0.56, 0.64, 0.74, 1);
  if (hit > 0) {
    additive(c, true);
    glow(c, b.x + b.w / 2, y1, 58, CYAN, 0.8 * hit);
    additive(c, false);
    rrect(c, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 8);
    light(c, CYAN, "#A8F6FF", 1.8, hit, 6);
  }
}

/** The turbine holding its own speed: a ring round it that drains to the moment it goes live, then one flash as it does. */
function calmRing(c: Ctx, L: Rc2Layout, s: RcState): void {
  const whole = rcRules(s.level, s.rev).calm ?? 0;
  if (!L.turb || !whole) return;
  const { x, y, r } = L.turb;
  const left = rcCalm(s);
  if (left > 0) {
    c.beginPath();
    c.arc(x, y, r + 2.5, -Math.PI / 2, -Math.PI / 2 + (TAU * left) / whole);
    c.lineCap = "butt";
    light(c, CYAN, "#A8F6FF", 2.2, 0.9, 4);
    return;
  }
  const live = clamp01((s.tick - whole) / 48);
  if (live >= 1) return;
  c.beginPath();
  c.arc(x, y, r + 2 + 9 * easeOut(live), 0, TAU);
  light(c, CYAN, "#FFFFFF", 2.6 * (1 - live) + 0.4, 1 - live, 6);
}

// Compare displayed levels only. A seek, a new deal or a long pause starts a fresh reading.
const readings = new WeakMap<Ctx, { current: RcState; previous?: RcState }>();

function column(c: Ctx, L: Rc2Layout, s: RcState, gi: number, m: Mood, low: boolean, v = s.v[gi]!): void {
  const b = L.cols[gi]!;
  const x = b.x + b.w / 2;
  const col = GAUGE[gi]!;
  const [lo, hi] = rcBand(s, gi);
  const yHi = gaugeY(L, s, gi, hi);
  const yLo = gaugeY(L, s, gi, lo);
  const y = gaugeY(L, s, gi, v);
  const inside = v >= lo && v <= hi;
  // Over: the ranges held at the end turn from play's white to teal.
  const held = m.over && inside;
  const hot = gi === RC_HEAT && v > hi ? clamp01((v - hi) / (RC_FULL - hi)) : 0;

  if (!m.over && rcStrain(s) === gi) strain(c, L, s, gi, x);
  // The safe range: a faint pane, a hairline at each edge and four corners.
  c.fillStyle = held ? "rgba(40,206,196,0.14)" : inside ? "rgba(172,214,216,0.1)" : "rgba(160,200,210,0.075)";
  c.fillRect(b.x + 4, yHi, b.w - 8, yLo - yHi);
  // Power's stripe at the top of its range: the only part that ever pays double.
  if (gi === RC_POWER) {
    const live = rcPeak(s)?.on === true && !m.over;
    const ys = gaugeY(L, s, gi, hi - rcStripe(s));
    // reactorRev 3 pays it all round: lit all round, and out while the output is cut.
    c.fillStyle = m.cut ? "rgba(120,104,70,0.4)" : live ? "rgba(255,212,110,0.75)" : s.rev === RC_REV_BET ? "rgba(236,190,88,0.62)" : "rgba(214,170,74,0.5)";
    c.fillRect(x - 18.5, yHi, 37, ys - yHi);
  }

  // The light in the tube, and what it throws on the plate behind it.
  if (!low) {
    glow(c, x, y - 2, 50, col, 0.34 + 0.3 * hot);
    // Thrown light: even down most of the tube, then dying away to its foot.
    drawSprite(c, `reactor2-throw:${gi}`, x - 44, y, 88, Math.max(1, L.foot - y), (g) => {
      const tall = 100;
      g.save();
      g.scale(1, Math.max(1, L.foot - y) / tall);
      g.fillStyle = linear(g, 0, 0, 88, 0, [[0, rgba(col, 0)], [0.24, rgba(col, 0.09)], [0.5, rgba(col, 0.16)], [0.76, rgba(col, 0.09)], [1, rgba(col, 0)]]);
      g.fillRect(0, 0, 88, 60);
      for (let i = 0; i < 10; i++) {
        g.globalAlpha = 1 - (i + 1) / 11;
        g.fillRect(0, 60 + i * 4, 88, 4);
      }
      g.restore();
    });
  }
  const H = L.foot - L.top;
  const fill = (g: Ctx) => {
    const n = 32;
    const step = H / n;
    g.fillStyle = gi === RC_HEAT
    ? linear(g, 0, 0, 38, 0, [[0, "#B81A3A"], [0.12, "#FA2B4C"], [0.27, "#FF4564"], [0.38, "#FF6F86"], [0.5, "#FFA2AF"], [0.62, "#FF6F86"], [0.73, "#FF4564"], [0.88, "#FA2B4C"], [1, "#B81A3A"]])
    : gi === RC_POWER
      ? linear(g, 0, 0, 38, 0, [[0, "#D88E35"], [0.12, "#FBB750"], [0.27, "#FFDD72"], [0.38, "#FFF894"], [0.5, "#FFFFBB"], [0.62, "#FFF894"], [0.73, "#FFDD72"], [0.88, "#FBB750"], [1, "#D88E35"]])
      : linear(g, 0, 0, 38, 0, [[0, "#0584AC"], [0.12, "#0CB6DE"], [0.27, "#12E4FD"], [0.38, "#48FAFF"], [0.5, "#A2FFFF"], [0.62, "#48FAFF"], [0.73, "#12E4FD"], [0.88, "#0CB6DE"], [1, "#0584AC"]]);
    g.fillRect(0.5, 0, 37, H);
    g.fillStyle = "rgba(8,10,16,0.62)";
    for (let r = 1; r < n; r++) g.fillRect(0, r * step - 0.7, 38, Math.min(1.3, step * 0.24));
  };
  const art = sprite(`reactor2-fill:${gi}:${H.toFixed(1)}:${unit}`, 38, H, fill, unit);
  if (art && typeof c.drawImage === "function") lay(c, art, x - 19, L.top, unit, [{ x: 0, y: y - L.top, w: 38, h: L.foot - y }]);
  else {
    c.save();
    c.beginPath();
    c.rect(x - 19, y, 38, L.foot - y);
    c.clip();
    c.translate(x - 19, L.top);
    fill(c);
    c.restore();
  }
  c.fillStyle = linear(c, 0, y - 22, 0, y, [[0, rgba(col, 0)], [1, rgba(col, 0.34)]]);
  c.fillRect(x - 18.5, Math.max(L.top, y - 22), 37, y - Math.max(L.top, y - 22));

  c.strokeStyle = held ? "rgba(48,220,222,0.62)" : "rgba(190,236,240,0.62)";
  c.lineWidth = 1;
  c.beginPath();
  for (const ey of [yHi, yLo]) {
    c.moveTo(b.x + 4, ey);
    c.lineTo(b.x + b.w - 4, ey);
  }
  c.stroke();
  const bw = 10.5;
  const bh = Math.min(5.8, (yLo - yHi) * 0.3);
  const edge: Rgb = held ? [38, 214, 224] : [150, 232, 240];
  if (!low) for (const side of [-1, 1]) for (const ey of [yHi, yLo]) glow(c, x + side * (b.w / 2 - 8), ey, 15, edge, inside ? 0.42 : 0.26);
  c.beginPath();
  for (const side of [-1, 1]) {
    const ex = x + side * (b.w / 2 - 8.6);
    c.moveTo(ex - side * bw, yHi + 0.7);
    c.lineTo(ex, yHi + 0.7);
    c.lineTo(ex, yHi + 0.7 + bh);
    c.moveTo(ex - side * bw, yLo - 0.7);
    c.lineTo(ex, yLo - 0.7);
    c.lineTo(ex, yLo - 0.7 - bh);
  }
  c.lineCap = "butt";
  c.lineJoin = "miter";
  c.strokeStyle = held ? "#2FE3EC" : "#F0FDFF";
  c.lineWidth = 1.8;
  c.stroke();

  if (gi === RC_POWER && s.rev === RC_REV_BET && !m.over) cutLine(c, L, s, m, x, yHi, low);

  // Out of its range: a red line up both sides, from the range's edge to where the gauge stands.
  if (!inside) {
    const from = v > hi ? yHi - 4 : yLo + 4;
    const beat = m.over ? 1 : 0.72 + 0.28 * Math.sin(s.tick * 0.24);
    for (const side of [-1, 1]) {
      const sx = x + side * (b.w / 2 - 15);
      glow(c, sx, y, 17, RED, 0.85 * beat);
      c.fillStyle = rgba(RED, 0.95);
      c.fillRect(sx - 1.1, Math.min(from, y), 2.2, Math.abs(from - y));
    }
  }

  // Where it stands.
  c.strokeStyle = "#FFFFFF";
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - 20.5, y);
  c.lineTo(x + 20.5, y);
  light(c, col, "#FFFFFF", 4, 1, 7);
  c.fillStyle = rgba(col, 1);
  for (const side of [-1, 1]) {
    const ax = x + side * 29;
    polygon(c, [[ax, y], [ax + side * 8, y - 4.6], [ax + side * 8, y + 4.6]]);
    c.fill();
  }
  const last = readings.get(c)?.previous;
  if (!m.over && last?.deal === s.deal && s.tick > last.tick && s.tick - last.tick <= 12) {
    const direction = Math.sign(last.v[gi]! - v);
    if (direction) {
      const cy = clamp(y + 11, L.top + 8, L.foot - 8);
      c.save();
      c.beginPath();
      c.moveTo(x - 6, cy - direction * 3);
      c.lineTo(x, cy + direction * 3);
      c.lineTo(x + 6, cy - direction * 3);
      c.lineJoin = "round";
      c.strokeStyle = rgba([2, 4, 8], 0.9);
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = "#FFFFFF";
      c.lineWidth = 3;
      c.stroke();
      c.restore();
    }
  }
  words(c, pct(v), x, b.y + b.h - 15.5, 22, rgba(gi === RC_HEAT ? [255, 58, 86] : col, 1), "center", 850, 0, 1.09);
}

/* ============================== The keys, the panel, the sweep ============================== */

function key(c: Ctx, L: Rc2Layout, s: RcState, b: Rc2Rect & { key: number }, m: Mood): void {
  const held = !m.over && (s.held & rcBit(b.key)) !== 0;
  const upper = b.key === RC_KEY_COOL || b.key === RC_KEY_RODS || b.key === RC_KEY_VENT;
  // Start answers only while the backup is down; Coolant runs dry with the reserve.
  // Steam rests while the turbine holds its own speed.
  const calm = b.key === RC_KEY_STEAM && !m.over && (rcRules(s.level, s.rev).calm ?? 0) > 0;
  const asleep = (b.key === RC_KEY_START && s.gen === 1) || rcKeyChip(s, b.key) === 2 || (calm && !held && rcCalm(s) > 0);
  const waking = calm && !held && rcCalm(s) === 0 ? 1 - clamp01((s.tick - rcRules(s.level, s.rev).calm!) / 90) : 0;
  const called = !m.over && !held && b.key === RC_KEY_START && !s.gen;
  const y = b.y + (held ? 2 : 0);
  const a = upper ? 1 : m.dim;
  c.save();
  const dead = m.over && !upper;
  if (!dead) c.globalAlpha *= a;
  // Its plate, and its light when a thumb is on it, are kept pictures.
  const look = dead ? "dead" : held ? "held" : "up";
  stamp(c, `reactor2-key:${look}:${b.w.toFixed(1)}x${b.h}:${unit}`, b.x - 14, y - 14, b.w + 28, b.h + 28, (g) => {
    const w = b.w;
    const h = b.h - 2;
    g.translate(14, 14);
    if (held) {
      rrect(g, 0.8, 0.8, w - 1.6, h - 1.6, 7);
      softLight(g, CYAN, "#16303C", 2, 7, 0.7, 8);
    }
    steel(g, { x: 0, y: 0, w, h }, 7.5, linear(g, 0, 0, 0, h, dead ? [[0, "#0E161F"], [1, "#04070B"]] : held ? [[0, "#0E2F3D"], [0.5, "#0B2A36"], [1, "#0A2029"]] : [[0, "#25384A"], [0.45, "#152331"], [1, "#0B141E"]]), 1.4, held ? 0 : 2.2);
    if (!held) return;
    g.save();
    rrect(g, 1.6, 1.6, w - 3.2, h - 3.2, 6);
    g.clip();
    glow(g, w * 0.6, h * 0.5, 44, CYAN, 0.55);
    g.restore();
    rrect(g, 1, 1, w - 2, h - 2, 6.6);
    g.strokeStyle = "#3BE7FA";
    g.lineWidth = 1.9;
    g.stroke();
  }, unit);
  if (dead) c.globalAlpha *= a;
  if (called) {
    const k = 0.6 + 0.4 * Math.sin(s.tick * 0.2);
    rrect(c, b.x + 1, y + 1, b.w - 2, b.h - 4, 6.4);
    light(c, GOLD, "#FFDF9A", 1.8, k, 5);
  }
  if (waking > 0) {
    rrect(c, b.x + 1, y + 1, b.w - 2, b.h - 4, 6.4);
    light(c, CYAN, "#8FF6FF", 1.8, waking * (0.65 + 0.35 * Math.cos(s.tick * 0.21)), 6);
  }
  const lone = b.w > 130;
  const ix = b.x + (lone ? 31 : 20);
  const fade = asleep ? 0.62 : 1;
  keyMark(c, b.key, ix, y + b.h / 2 - 1, fade);
  const text = RC_KEY_NAMES[b.key]!;
  const room = b.w - 38;
  words(c, text, lone ? b.x + b.w * 0.575 : b.x + b.w * 0.595, y + b.h / 2 - 1, 14.5, asleep ? "#8797A5" : INK, "center", 800, lone ? 0 : room, 1.03);
  c.restore();
}

function panelBox(c: Ctx, L: Rc2Layout, red: number, clear: number): void {
  const b = L.panel;
  const box = (g: Ctx, hot: boolean) => {
    g.translate(80, 80);
    if (hot) for (const x of [0, b.w]) glow(g, x, 22, 72, RED, 1);
    steel(g, { x: 0, y: 0, w: b.w, h: b.h }, 9, linear(g, 0, 0, 0, b.h, hot ? [[0, "#431829"], [0.34, "#241927"], [0.62, "#12202C"], [1, "#0D1823"]] : [[0, "#1F3447"], [0.34, "#142533"], [1, "#0B1520"]]), 1.3, hot ? 0 : 2);
    if (!hot) return;
    // The alarm's two lamps burn at the panel's shoulders, and their red runs along its edge.
    g.save();
    rrect(g, 1, 1, b.w - 2, b.h - 2, 8.4);
    g.clip();
    for (const x of [0, b.w]) {
      glow(g, x, 22, 64, [255, 38, 74], 0.9);
      glow(g, x, 22, 34, [255, 50, 84], 0.9);
    }
    g.restore();
    rrect(g, 0.7, 0.7, b.w - 1.4, b.h - 1.4, 8.6);
    g.strokeStyle = linear(g, 0, 0, 0, b.h, [[0, "rgba(255,60,94,0.62)"], [0.3, "rgba(240,40,78,0.6)"], [0.7, "rgba(120,40,62,0.6)"], [1, "rgba(150,40,66,0.7)"]]);
    g.lineWidth = 1.6;
    g.stroke();
  };
  const plate = (hot: boolean) => stamp(c, `reactor2-panel:${hot}:${b.w.toFixed(1)}:${unit}`, b.x - 80, b.y - 80, b.w + 160, b.h + 160, (g) => box(g, hot), unit);
  if (red < 1) plate(false);
  if (red > 0) {
    const was = c.globalAlpha;
    c.globalAlpha = was * red;
    plate(true);
    c.globalAlpha = was;
  } else if (clear > 0) {
    rrect(c, b.x + 0.8, b.y + 0.8, b.w - 1.6, b.h - 1.6, 8.4);
    light(c, CYAN, "#8FF6FF", 1.6, clear, 7);
  }
}

const OUTCOME: readonly (Rgb | null)[] = [null, GOLD, CYAN, RED];
/** The level's alarms as a row of lamps: gold cleared first try, cyan cleared after a slip, red missed. */
function alarmLamps(c: Ctx, L: Rc2Layout, s: RcState, y: number, m: Mood, blaze = 0): void {
  const n = s.outcome.length;
  const x0 = L.W / 2 - ((n - 1) * 32) / 2;
  if (m.over) {
    // The run is over: one line through them all.
    const col = m.lamps === "red" ? RED : GOLD;
    const reach = Math.max(((n - 1) * 32) / 2 + 14, Math.min(146, L.W / 2 - 40));
    const haze: Rgb = m.lamps === "red" ? RED : [255, 232, 180];
    for (const side of [-1, 1]) {
      glow(c, L.W / 2 + side * reach, y, 44, haze, 0.5);
      glow(c, L.W / 2 + side * reach, y, 12, haze, 0.9);
    }
    c.beginPath();
    c.moveTo(L.W / 2 - reach, y);
    c.lineTo(L.W / 2 + reach, y);
    light(c, col, m.lamps === "red" ? "#FF9DB0" : "#FFF3C6", 2.4 + blaze * 2, 1, 4 + blaze * 4);
  }
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 32;
    const how = s.outcome[i] ?? 0;
    if (how === 0) {
      lamp(c, x, y, 13, null);
      c.fillStyle = "#9AF0F6";
      c.beginPath();
      c.arc(x, y, 2.4, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(128,214,224,0.7)";
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(x, y, 6.4, 0, TAU);
      c.stroke();
    } else {
      if (how !== 3) glow(c, x, y, 24, how === 1 ? [255, 236, 160] : OUTCOME[how]!, 0.5);
      lamp(c, x, y, 13, how === 1 ? [255, 240, 150] : OUTCOME[how]!, 1, how === 3 ? 0.8 : 1);
    }
  }
}

function panel(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, blaze = 0): void {
  const P = L.panel;
  const since = s.tick - s.flashTick;
  const up = s.alarm >= 0 && !m.over;
  const clear = !up && !m.over && s.flash === 1 ? 1 - clamp01(since / 40) : 0;
  const missed = !up && !m.over && s.flash === 3 ? 1 - clamp01(since / 50) : 0;
  panelBox(c, L, up ? 1 : missed, clear);
  if (m.over) return alarmLamps(c, L, s, P.y + 49, m, blaze);
  if (!up) {
    words(c, "Alarms", L.W / 2, P.y + 28, 17, "#C8F4F8");
    alarmLamps(c, L, s, P.y + 67, m);
    if ((clear || missed) && !reducedMotion() && !arcadeReducedEffects()) {
      discharge(c, L.W / 2, P.y + 46, 54, since, clear ? CYAN : RED);
    }
    return;
  }
  const a = s.deal.alarms[s.alarm]!;
  const rules = rcRules(s.level, s.rev);
  words(c, RC_ALARM_TITLES[a.gauge]!, P.x + 12, P.y + 20, 17, "#FF7086", "left", 800);
  // The time left on fifteen cells, and in figures.
  const n = 15;
  const bw = 101;
  const bx = L.W / 2 + 2;
  rrect(c, bx, P.y + 13.5, bw, 13, 4);
  c.fillStyle = "#05080E";
  c.fill();
  c.strokeStyle = "rgba(120,150,166,0.3)";
  c.lineWidth = 0.8;
  c.stroke();
  const part = s.left / rules.alarmTicks;
  const lit = Math.ceil(part * n);
  if (lit > 0) {
    c.fillStyle = "rgba(255,52,88,0.16)";
    for (const d of [5, 3, 1.5]) {
      rrect(c, bx + 3 - d, P.y + 16.5 - d, lit * ((bw - 6) / n) + d * 2, 7 + d * 2, 3 + d);
      c.fill();
    }
  }
  for (let i = 0; i < n; i++) {
    c.fillStyle = i < lit ? linear(c, 0, P.y + 16.5, 0, P.y + 23.5, [[0, "#FF4865"], [0.5, "#FF8496"], [1, "#FF4865"]]) : "#1A2430";
    c.fillRect(bx + 3 + i * ((bw - 6) / n) + 0.7, P.y + 16.5, (bw - 6) / n - 1.4, 7);
  }
  words(c, `${(s.left / 60).toFixed(1)} s`, P.x + P.w - 12, P.y + 20, 14, INK, "right");
  const slip = s.flash === 2 && since < 18 ? 1 - since / 18 : 0;
  tiles(L, a.steps.length).forEach((b, i) => {
    const name = RC_STEP_NAMES[a.gauge]![a.steps[i]!]!;
    if (i < s.done) {
      // Done: the tile has sunk into the panel.
      rrect(c, b.x, b.y, b.w, b.h, 6);
      c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#010204"], [0.88, "#05090F"], [1, "#4A6070"]]);
      c.fill();
      rrect(c, b.x + 1.6, b.y + 1.8, b.w - 3.2, b.h - 3.2, 4.6);
      c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#03060A"], [1, "#080F17"]]);
      c.fill();
      glow(c, b.x + b.w / 2, b.y + b.h / 2, 19, CYAN, 0.36);
      const x = b.x + b.w / 2;
      const y = b.y + b.h / 2;
      c.beginPath();
      c.moveTo(x - 9, y + 1);
      c.lineTo(x - 3, y + 7);
      c.lineTo(x + 9.5, y - 7);
      c.lineJoin = "miter";
      c.lineCap = "butt";
      c.strokeStyle = "#25E9FA";
      c.lineWidth = 3.4;
      c.stroke();
      return;
    }
    if (i === s.done) {
      rrect(c, b.x, b.y + 1, b.w, b.h - 1, 6);
      c.fillStyle = "#A97E3C";
      c.fill();
      rrect(c, b.x, b.y, b.w, b.h - 4, 6);
      c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#FCF0C8"], [0.12, "#F6E0A8"], [0.5, "#EACB88"], [1, "#DDB767"]]);
      c.fill();
      words(c, name, b.x + b.w / 2, b.y + b.h / 2 - 2.5, 14, "#16110A", "center", 850, b.w - 7);
    } else {
      steel(c, { ...b, h: b.h - 2 }, 5, linear(c, 0, b.y, 0, b.y + b.h, [[0, "#22344A"], [1, "#0B141E"]]), 1.2, 2);
      if (rules.hidden) {
        c.fillStyle = "#AFC3D0";
        c.beginPath();
        c.arc(b.x + b.w / 2, b.y + b.h / 2 - 2, 2.8, 0, TAU);
        c.fill();
      } else words(c, name, b.x + b.w / 2, b.y + b.h / 2 - 1.5, 14, INK, "center", 800, b.w - 8);
    }
    if (slip > 0) {
      rrect(c, b.x, b.y, b.w, b.h - 2, 5);
      c.fillStyle = rgba(RED, 0.55 * slip);
      c.fill();
    }
  });
}

function sweeper(c: Ctx, L: Rc2Layout, s: RcState, m: Mood): void {
  const b = L.sweep;
  if (!b) return;
  const K = rcTune(s.rev);
  const x = b.x + 4;
  const w = b.w - 8;
  const down = !s.gen && !m.over;
  const lit = down && s.sweep >= K.winLo && s.sweep <= K.winHi;
  // The window as wide as its ticks: the whole marker is over it exactly while a release restarts the backup.
  rrect(c, x + (w * K.winLo) / K.sweep, b.y + 4, (w * (K.winHi - K.winLo + 1)) / K.sweep, b.h - 8, 2.4);
  c.fillStyle = lit ? "#4CF29A" : down ? "#2F9C63" : m.over ? "#0F5A60" : "#20523F";
  c.fill();
  if (!down || !s.sweep) return;
  const at = x + (w * (s.sweep + 0.5)) / K.sweep;
  c.beginPath();
  c.moveTo(at, b.y + 2);
  c.lineTo(at, b.y + b.h - 2);
  light(c, CYAN, "#FFFFFF", 3.4, 0.9, 5);
}

/* ============================== The finishes ============================== */

/** There is no "out of time": reaching the buzzer is a win (Joe, 24 December). */
export type Reactor2End = "win" | "heat";
export const reactor2End = (s: Pick<RcState, "ended">): Reactor2End => (s.ended === 2 ? "heat" : "win");
export const reactor2HoldMs = (s: Pick<RcState, "ended">): number => (!s.ended ? 0 : s.ended === 2 ? REACTOR_FINISH_LOSS_MS : REACTOR_FINISH_WIN_MS);

function progress(c: Ctx, s: RcState, still: boolean): number {
  if (still) return 1;
  const end = roundEndNow("reactor");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  return clamp01(finishPlaqueAge(c, s.finishTick * 4 + s.ended) / reactor2HoldMs(s));
}

/** A branching black crack with a hot edge, grown to `k`. */
function crack(c: Ctx, x: number, y: number, reach: number, seed: number, k: number, arms: number, squash = 1): void {
  if (k <= 0) return;
  const paths: (readonly [number, number])[][] = [];
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TAU + 0.35 + (hash(seed, i) - 0.5) * 0.7;
    const far = reach * (0.55 + 0.45 * hash(seed, i + 20));
    const ex = x + Math.cos(a) * far * squash;
    const ey = y + Math.sin(a) * far;
    const arm = boltPath(x, y, ex, ey, far * 0.24, seed + i * 13, 7);
    paths.push(arm);
    for (const u of [0.4, 0.7]) {
      const p = arm[Math.floor((arm.length - 1) * u)]!;
      const ba = a + (hash(seed, i * 3 + u * 10) > 0.5 ? 0.9 : -0.9);
      paths.push(boltPath(p[0], p[1], p[0] + Math.cos(ba) * far * 0.42 * squash, p[1] + Math.sin(ba) * far * 0.42, far * 0.14, seed + i * 17 + u * 100, 5));
    }
  }
  c.lineCap = "butt";
  c.lineJoin = "miter";
  // Straight black splinters thrown past the ends, all leaning the same way.
  c.beginPath();
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * TAU + 0.35;
    const from = reach * (0.86 + 0.2 * hash(seed, i + 50)) * k;
    const long = reach * (0.2 + 0.18 * hash(seed, i + 60)) * k;
    const lean = a + 0.5;
    const px = x + Math.cos(a) * from * squash;
    const py = y + Math.sin(a) * from;
    c.moveTo(px, py);
    c.lineTo(px + Math.cos(lean) * long, py + Math.sin(lean) * long);
  }
  c.strokeStyle = "rgba(255,58,96,0.6)";
  c.lineWidth = 2.6;
  c.stroke();
  c.strokeStyle = "#0A0408";
  c.lineWidth = 1.4;
  c.stroke();
  for (const [colour, w] of [["rgba(255,58,96,0.95)", 3.5], ["#0A0408", 1.9]] as const)
    for (const p of paths) {
      trace(c, p, 0, k);
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.stroke();
      // Thick at the heart.
      trace(c, p, 0, k * 0.4);
      c.lineWidth = w + 1.1;
      c.stroke();
    }
}

/** A crack as a picture, painted again only as it grows. */
function keptCrack(c: Ctx, slot: string, x: number, y: number, reach: number, seed: number, k: number, arms: number, squash: number): void {
  const at = Math.round(clamp01(k) * 24) / 24;
  if (at <= 0) return;
  const far = reach * 1.6;
  keepIn(c, { x: x - far, y: y - far, w: far * 2, h: far * 2 }, slot, `${at}:${x}:${y}:${reach}`, 1, unit, (g) => crack(g, x, y, reach, seed, at, arms, squash));
}

const WHITE_GOLD = "#FFF8DC";

/** A slim star: a tall blade, a long thin line across and four fine rays. */
function spike(c: Ctx, x: number, y: number, across: number, down: number, core: string, a: number): void {
  if (a <= 0.01) return;
  glow(c, x, y, down * 0.36, [255, 252, 240], a);
  flare(c, x, y, across, 3.2, 4, core, a);
  flare(c, x, y, down * 0.19, down, down * 0.16, core, a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a * 0.7;
  c.strokeStyle = core;
  c.lineWidth = 0.9;
  c.beginPath();
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    c.moveTo(x, y);
    c.lineTo(x + dx * down * 0.44, y + dy * down * 0.44);
  }
  c.stroke();
  c.globalAlpha = was;
}

/** Held to the buzzer: the core lets go in gold, its charge runs down all three columns and lands along the alarms' line. */
function finishWin(c: Ctx, L: Rc2Layout, s: RcState, p: number, low: boolean): void {
  const { core, turb } = L;
  const beat = Math.floor(p * 45) + s.finishTick;
  const sky = Math.max(0, core.y - core.r * 1.3);
  const whole = { x: 0, y: sky, w: L.W, h: L.top + 44 - sky };
  const burst = pulse(p, 0.03, 0.09, 0.24, 0.46);
  if (burst > 0) {
    additive(c, true);
    glow(c, core.x, core.y, core.r * 2.3, [255, 206, 112], 0.3 * burst);
    additive(c, false);
  }
  // It reaches back to the turbine, and out to the head of every column.
  const strike = pulse(p, 0.29, 0.35, 0.43, 0.52);
  if (burst > 0 || strike > 0)
    boltsIn(c, whole, "reactor2-gold", `${beat}:${Math.round(burst * 5)}:${Math.round(strike * 5)}:${L.W}x${L.A}`, 1, unit, (g) => {
      if (turb && burst > 0) {
        const path = boltPath(core.x - core.r * 0.7, core.y + 2, turb.x + turb.r * 0.1, turb.y, 15, beat, 6);
        trace(g, path);
        light(g, GOLD, WHITE_GOLD, 3.4, burst, 7);
        const mid = path[Math.floor(path.length * 0.4)]!;
        trace(g, boltPath(mid[0], mid[1], turb.x + turb.r * 0.7, turb.y + 9, 12, beat + 7, 6));
        light(g, GOLD, "#FFEFBE", 1.5, burst * 0.9, 4);
      }
      for (let i = 0; i < 3 && strike > 0; i++) {
        const b = L.cols[i]!;
        const path = boltPath(core.x + (i - 1) * core.r * 0.5, core.y + core.r * 0.86, b.x + b.w / 2, L.top + 2, 15, beat + i * 5, 6);
        trace(g, path);
        light(g, GOLD, WHITE_GOLD, 2.8, strike, 6);
        for (const u of [0.35, 0.7]) {
          const at = path[Math.floor((path.length - 1) * u)]!;
          trace(g, boltPath(at[0], at[1], at[0] + (hash(beat, i + u * 20) - 0.5) * 60, at[1] + 26, 9, beat + i * 9 + u * 30, 5));
          light(g, GOLD, "#FFE9AE", 1, strike * 0.8, 3);
        }
      }
    });
  // A ring of charge leaves the core.
  const ring = span(p, 0.26, 0.62);
  if (ring > 0 && ring < 1) {
    trace(c, ringPath(core.x, core.y, core.r * lerp(1.12, 1.62, easeOut(ring)), 6, beat, 0, TAU, 6));
    c.closePath();
    light(c, GOLD, "#FFEFC0", 1.2, Math.min(1, ring * 5) * (1 - ring), 3);
  }
  needles(c, core.x, core.y, low ? 16 : 64, core.r * 3.1, span(p, 0.03, 0.52), 11, [WHITE_GOLD, "#FFD276", "#FFE9AE"], 40);
  // Down the columns, Heat first to land and Pressure last, then all three along the foot.
  const fade = 1 - span(p, 0.6, 0.72);
  for (let i = 0; i < 3 && fade > 0; i++) {
    const b = L.cols[i]!;
    const x = b.x + b.w / 2;
    const go = span(p, 0.16, 0.485 + i * 0.045);
    if (go <= 0) continue;
    const y = lerp(L.top + 8, L.foot + 2, easeInOut(go));
    const a = clamp01(go * 2.6) * fade;
    c.fillStyle = linear(c, 0, L.top, 0, y, [[0, rgba(GOLD, 0)], [0.25, rgba([214, 172, 96], 0.42 * a)], [1, rgba(GOLD, 0.7 * a)]]);
    for (const side of [-1, 1]) c.fillRect(x + side * 41 - 0.8, L.top, 1.6, Math.max(0, y - L.top));
    // Whitest on the way down, gold as they settle.
    const worn = Math.max(1 - clamp01(go * 2.4), span(p, 0.55, 0.62));
    const core2 = worn > 0.5 ? "#FFE4A6" : "#FFFFFA";
    c.fillStyle = linear(c, x - 78, 0, x + 78, 0, [[0, "rgba(255,240,200,0)"], [0.25, core2], [0.75, core2], [1, "rgba(255,240,200,0)"]]);
    c.globalAlpha = 0.8 * a;
    c.fillRect(x - 78, y - 0.8, 156, 1.6);
    c.globalAlpha = 1;
    for (const side of [-1, 1]) {
      const sx = x + side * 41;
      glow(c, sx, y, 26, GOLD, 0.7 * a);
      star(c, sx, y, 31, 30, core2, a, 1 - 0.6 * worn);
    }
  }
  // It lands on the alarms: two great stars on their line, and sparks from between them.
  const hit = pulse(p, 0.53, 0.575, 0.64, 0.76);
  const y = L.panel.y + 49;
  if (hit > 0) {
    glow(c, L.W / 2, y, 120, GOLD, 0.34 * hit);
    for (const side of [-1, 1]) {
      const x = L.W / 2 + side * Math.min(76, L.W / 2 - 60);
      glow(c, x, y, 46, [255, 226, 150], 0.9 * hit);
      star(c, x, y, 62, 47 * (0.75 + 0.25 * hit), "#FFFFFF", hit, 1.7);
    }
  }
  needles(c, L.W / 2, y, low ? 12 : 52, 118, span(p, 0.54, 0.86), 23, [WHITE_GOLD, "#FFD276", "#FFE58E"], 30);
}

/** A star with a burning middle: a tall blade, a thin line across it, four fine rays. `heart` widens the middle. */
function star(c: Ctx, x: number, y: number, across: number, down: number, core: string, a: number, heart = 1): void {
  if (a <= 0.01) return;
  spike(c, x, y, across, down, core, a);
  flare(c, x, y, down * 0.3 * heart, down * 0.8, 5 * heart, core, a);
  glow(c, x, y, down * 0.3 * (0.6 + 0.4 * heart), [255, 255, 250], a);
}

/** Heat at the top: the column splits, its fire takes the core, the core cracks and earths through the other two. */
function finishHeat(c: Ctx, L: Rc2Layout, s: RcState, p: number, low: boolean): void {
  const { core } = L;
  const b = L.cols[0]!;
  const hx = b.x + b.w / 2;
  const hy = L.top + 14;
  const beat = Math.floor(p * 45) + s.finishTick;
  const still = p >= 0.8 ? 5 : beat;
  const sky = Math.max(0, core.y - core.r * 1.2);
  const whole = { x: 0, y: sky, w: L.W, h: (L.top + L.foot) / 2 + 90 - sky };
  // The fire at the head of the column.
  const blaze = pulse(p, 0.02, 0.08, 0.24, 0.46);
  additive(c, true);
  glow(c, hx, hy, 74, RED, 0.5 * span(p, 0.02, 0.1) + 0.4 * blaze);
  glow(c, hx, hy, 40, [255, 120, 150], 0.9 * blaze);
  additive(c, false);
  needles(c, hx, hy, low ? 24 : 92, 168, span(p, 0.03, 0.62), 5, ["#FF3E62", "#FF6F92", "#FFA0B6"], 90);
  // What is left behind: the column split and black, with a hot edge.
  const split1 = easeOut(span(p, 0.1, 0.4));
  keptCrack(c, "reactor2-crack-a", hx + 2, hy + 4, Math.min(86, (L.foot - L.top) * 0.32), 41, split1, 9, 0.95);
  // Black pieces of its cap, thrown a little way and left there.
  if (split1 > 0)
    for (let i = 0; i < 6; i++) {
      const at = hash(61, i) * TAU;
      const far = (10 + 22 * hash(62, i)) * split1;
      const x = hx + Math.cos(at) * far;
      const y = hy + 4 + Math.sin(at) * far;
      const r = 3 + 4 * hash(63, i);
      polygon(c, [[x - r, y - r * 0.4], [x + r * 0.2, y - r], [x + r, y + r * 0.3], [x - r * 0.3, y + r]]);
      c.fillStyle = i % 2 ? "#0D1016" : "#1A1F28";
      c.fill();
      c.strokeStyle = "rgba(255,90,120,0.75)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  const first = pulse(p, 0.02, 0.07, 0.17, 0.3);
  if (first > 0) star(c, hx, hy, 60 * first, 44 * first, "#FFD3DE", first * 0.8);
  // It reaches the core, and stays; the core splits top to bottom, then earths down into Power and Pressure.
  const arc = span(p, 0.07, 0.14);
  const heavy = 1 - span(p, 0.3, 0.44);
  const split = pulse(p, 0.12, 0.17, 0.27, 0.36);
  const earth = pulse(p, 0.49, 0.54, 0.66, 0.76);
  if (arc > 0)
    boltsIn(c, whole, "reactor2-red", `${still}:${Math.round(arc * 6)}:${Math.round(heavy * 4)}:${Math.round(split * 5)}:${Math.round(earth * 5)}:${L.W}x${L.A}`, 1, unit, (g) => {
      const run = boltPath(hx + 8, hy + 2, core.x - core.r * 0.5, core.y + core.r * 0.5, 26, still, 6);
      trace(g, run, 0, arc);
      light(g, [255, 70, 116], "#FFEDF2", lerp(1.7, 3.6, heavy), 1, 7);
      if (heavy > 0.05) {
        trace(g, boltPath(hx + 14, hy + 8, core.x - core.r * 0.62, core.y + core.r * 0.3, 40, still + 11, 6), 0, arc);
        light(g, [255, 70, 116], "#FFC9D6", 2.2, heavy, 6);
      }
      if (split > 0) {
        trace(g, boltPath(core.x + core.r * 0.3, core.y - core.r * 0.74, core.x - core.r * 0.26, core.y + core.r * 0.74, 20, 9, 5));
        light(g, [255, 90, 130], "#FFFFFF", 4.4, split, 7);
        for (const [dx, dy] of [[0.62, -0.2], [-0.6, 0.12], [0.5, 0.5]] as const) {
          trace(g, boltPath(core.x, core.y + dy * core.r * 0.3, core.x + dx * core.r, core.y + dy * core.r, 8, 19 + dx * 10, 5));
          light(g, [255, 90, 130], "#FFF0F4", 1.8, split, 4);
        }
      }
      if (earth > 0)
        for (const i of [1, 2]) {
          const col = L.cols[i]!;
          const x = i === 1 ? col.x - 2 : col.x + col.w * (L.core.x > L.W * 0.6 ? 0.02 : -0.02);
          const down = boltPath(core.x + (i === 1 ? -0.4 : 0.34) * core.r, core.y + core.r * 0.8, x, (L.top + L.foot) / 2 + 44, 34, beat + i, 6);
          const to = span(p, 0.49, 0.56);
          trace(g, down, 0, to);
          light(g, [255, 60, 104], "#FFE4EA", 2.4, earth, 6);
          for (const u of [0.3, 0.52, 0.74]) {
            if (u > to) continue;
            const at = down[Math.floor((down.length - 1) * u)]!;
            trace(g, boltPath(at[0], at[1], at[0] + (hash(beat + i, u * 40) - 0.5) * 80, at[1] + 34 * hash(beat, u * 90), 12, beat + i * 9 + u * 30, 5));
            light(g, [255, 60, 104], "#FF9DB4", 0.9, earth * 0.9, 3);
          }
        }
    });
  // The core's own discharge.
  const ring = span(p, 0.14, 0.56);
  if (ring > 0 && ring < 1) {
    const a = Math.min(1, ring * 3) * Math.min(1, (1 - ring) * 2.6);
    trace(c, ringPath(core.x, core.y, core.r * lerp(1, 1.66, easeOut(ring)), 6, beat, 0, TAU, 8));
    c.closePath();
    light(c, [255, 50, 140], "#FF86BC", 2.8, a, 9);
  }
  keptCrack(c, "reactor2-crack-b", core.x, core.y, core.r * 1.14, 77, easeOut(span(p, 0.42, 0.6)), 9, 1);
  const flash = pulse(p, 0.29, 0.36, 0.43, 0.54);
  if (flash > 0) {
    additive(c, true);
    glow(c, core.x, core.y, core.r * 1.1, [255, 110, 170], 0.9 * flash);
    additive(c, false);
    flare(c, core.x, core.y, core.r * 2.2, 3, 4, "#FFD3E2", flash);
    c.save();
    c.translate(core.x, core.y);
    c.scale(0.36, 1);
    for (const r of [0.92, 0.8, 0.66]) glow(c, 0, 0, core.r * r, [255, 250, 255], flash);
    c.restore();
  }
  needles(c, core.x, core.y, low ? 22 : 88, core.r * 3.6, span(p, 0.28, 0.78), 31, ["#FF4C86", "#FF7AA6", "#FFC2D2"], 70);
}

/* ============================== The frame ============================== */

const ground = (L: Rc2Layout) => `reactor2-room:${Math.round(L.W * 10)}x${Math.round(L.A * 10)}:${L.sys}`;

export function drawReactor2(ctx: CanvasRenderingContext2D, s: RcState, size: CanvasSize): void {
  const c = ctx;
  const low = arcadeReducedEffects();
  const L = reactor2Layout(size.width, size.height, rcRules(s.level, s.rev).sys);
  c.save();
  if (L.k !== 1) c.scale(L.k, L.k);
  unit = typeof window === "undefined" ? 1 : screenScale(c) * arcadeCanvasRatio();
  newBolts();
  c.beginPath();
  c.rect(0, 0, L.W, L.A);
  c.clip();
  deviceLayer(c, ground(L), (g) => paintRoom(g, L));
  const rate = rcRate(s);
  // The core burns gold while output doubles; on reactorRev 3 that is kept for Peak Demand's own rate.
  const doubling = !s.ended && (s.rev === RC_REV_BET ? rate === rcTune(s.rev).peakGold : rcDoubling(s));
  let m: Mood = doubling ? { ...PLAY, gold: 1, wild: 0.55 } : !s.ended && (s.cut ?? 0) > 0 ? { ...PLAY, cut: true } : PLAY;
  let how: Reactor2End | null = null;
  let p = 0;
  if (s.ended) {
    const now = roundEndNow("reactor");
    p = progress(c, s, reducedMotion() || Boolean(now?.still));
    how = reactor2End(s);
    const dim = lerp(1, 0.55, span(p, 0.02, 0.12));
    if (how === "win") m = { gold: span(p, 0.02, 0.08), red: 0, bars: 1, wild: span(p, 0.02, 0.1) * (0.55 + 0.45 * pulse(p, 0.02, 0.12, 0.5, 0.8)), over: true, dim, lamps: p < 0.05 ? "play" : "gold" };
    else m = { gold: 0, red: span(p, 0.08, 0.16), bars: 1, wild: 0, over: true, dim, lamps: p < 0.05 ? "play" : "gold" };
  }
  if (m.over) {
    // The foot of the room sinks with its keys.
    c.fillStyle = linear(c, 0, L.panel.y + 30, 0, L.A, [[0, "rgba(2,4,8,0)"], [0.7, rgba([2, 4, 8], (1 - m.dim) * 1.1)], [1, rgba([2, 4, 8], (1 - m.dim) * 1.2)]]);
    c.fillRect(0, L.panel.y + 30, L.W, L.A);
  }
  pipes(c, L, m);
  reserve(c, L, s, m);
  drum(c, L, s, m, low);
  // The blades turn with the turbine's speed; a held picture keeps the last angle.
  const speed = 0.4 + s.v[RC_TURB]! / RC_FULL;
  turbine(c, L, s, m, s.tick * 0.05 * speed + (how ? easeOut(p) * 3 : 0));
  if (!m.over) calmRing(c, L, s);
  peaks(c, L, s, m);
  const reading = readings.get(c);
  if (reading?.current.tick !== s.tick || reading.current.deal !== s.deal) {
    readings.set(c, { current: s, previous: reading?.current });
  }
  for (let gi = 0; gi < 3; gi++) column(c, L, s, gi, m, low);
  plates(c, L, s, m, s.rev === RC_REV_BET ? (how === "win" ? rcTune(s.rev).peakGold! : rate) : how === "win" || doubling ? 2 : 1);
  for (const b of L.keys) key(c, L, s, b, m);
  panel(c, L, s, m, how === "win" ? pulse(p, 0.56, 0.62, 0.68, 0.84) : 0);
  sweeper(c, L, s, m);
  if (!m.over) link(c, L, s);
  if (how === "win") finishWin(c, L, s, p, low);
  else if (how === "heat") finishHeat(c, L, s, p, low);
  c.restore();
}
