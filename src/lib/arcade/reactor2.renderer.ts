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
 * `reactor2Layout` places both the picture and the touches. Display only: read from the state and the round end's moment,
 * with every flicker a hash of the tick. Never imported by the sim or the server replay.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";

import { reducedMotion } from "./art.renderer";
import { deviceLayer } from "./cache.renderer";
import type { CanvasSize } from "./engine";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import { noteHud } from "./hudPlacement";
import {
  additive, boltMark, boltPath, clamp, clamp01, easeIn, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, polygon, pulse, radial, rgba, ringPath, rrect, shards, span, strokeLight, TAU,
  trace, type Ctx, type Rgb,
} from "./joulzArt.renderer";
import {
  RC_ALARM_TITLES, RC_FULL, RC_HEAT, RC_KEY_COOL, RC_KEY_REFILL, RC_KEY_RODS, RC_KEY_START, RC_KEY_STEAM, RC_KEY_VENT, RC_KEY_NAMES, RC_POWER, RC_PRESS, RC_STEP_NAMES, RC_TANK, RC_TURB,
  rcBand, rcBit, rcDoubling, rcInBand, rcKeyChip, rcPeak, rcRules, rcTune, type RcState,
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

function words(c: Ctx, text: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center", weight = 800, fit = 0): number {
  c.font = `${weight} ${size}px ${JZ_FONT}`;
  let w = c.measureText(text).width;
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

/** A steel edge round a dark face. */
function steel(c: Ctx, b: Rc2Rect, r: number, face: string | CanvasGradient, edge = 2): void {
  rrect(c, b.x, b.y + 2, b.w, b.h, r);
  c.fillStyle = "rgba(0,0,0,0.6)";
  c.fill();
  rrect(c, b.x, b.y, b.w, b.h, r);
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#8DA2B2"], [0.08, "#5C7182"], [0.6, "#43586A"], [1, "#33475A"]]);
  c.fill();
  rrect(c, b.x + edge, b.y + edge, b.w - edge * 2, b.h - edge * 2, Math.max(1, r - edge));
  c.fillStyle = face;
  c.fill();
}

/** A round lamp in its collar. `on` null: out. */
function lamp(c: Ctx, x: number, y: number, r: number, on: Rgb | null, a = 1, pip = 1): void {
  c.fillStyle = "rgba(0,0,0,0.7)";
  c.beginPath();
  c.arc(x, y + r * 0.35, r * 1.04, 0, TAU);
  c.fill();
  if (on) glow(c, x, y, r * 2.1, on, 0.55 * a);
  c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#A9BBC6"], [0.3, "#5D7383"], [0.62, "#2C3E4C"], [1, "#6F8592"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#050A10";
  c.beginPath();
  c.arc(x, y, r * 0.74, 0, TAU);
  c.fill();
  c.strokeStyle = on ? rgba(on, 0.75 * a) : "rgba(58,122,140,0.6)";
  c.lineWidth = r * 0.12;
  c.beginPath();
  c.arc(x, y, r * 0.56, 0, TAU);
  c.stroke();
  if (!on) return;
  c.globalAlpha *= a;
  c.fillStyle = radial(c, x, y, 0, r * 0.62 * pip, [[0, "#FFFFFF"], [0.42, "#FFFFFF"], [0.62, rgba(on, 1)], [1, rgba(on, 0.12)]]);
  c.beginPath();
  c.arc(x, y, r * 0.62 * pip, 0, TAU);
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
    c.lineWidth = 2.3;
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
  c.fillStyle = "rgba(120,170,190,0.035)";
  for (let y = 0; y < L.A; y += 3) c.fillRect(0, y, L.W, 1);
  // Bundles of traces down both sides, each ending on its own node beside the machines.
  const turn = L.core.y - L.core.r - 2;
  c.lineWidth = 1;
  for (let i = 0; i < 11; i++) {
    c.strokeStyle = i % 3 === 0 ? "rgba(84,122,140,0.42)" : "rgba(62,92,108,0.34)";
    const x0 = 9 + i * 4.4;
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
    steel(c, b, 9, linear(c, 0, b.y, 0, b.y + b.h, [[0, "#070C15"], [0.5, "#04070D"], [1, "#050A12"]]), 3);
    rrect(c, b.x + 5.5, b.y + 5.5, b.w - 11, b.h - 11, 5);
    c.strokeStyle = "rgba(96,132,150,0.16)";
    c.lineWidth = 1;
    c.stroke();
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
    steel(c, { x: mx - 24, y: L.top - 4, w: 48, h: L.foot - L.top + 8 }, 5, "#03060B", 2.2);
    const n = Math.round((L.foot - L.top) / 8.8);
    const step = (L.foot - L.top) / n;
    for (let r = 0; r < n; r++) {
      c.fillStyle = linear(c, mx - 19, 0, mx + 19, 0, [[0, "#141F2E"], [0.5, "#22313F"], [1, "#141F2E"]]);
      c.fillRect(mx - 18.5, L.top + r * step + 0.6, 37, step - 1.3);
    }
    c.strokeStyle = "rgba(142,170,186,0.62)";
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
    c.fillStyle = "#16283A";
    for (const side of [0, 1])
      for (let i = 0; i < 10; i++) {
        rrect(c, (side ? L.keys[3]!.x + L.keys[3]!.w + 13 : L.keys[3]!.x - 13 - 9 * 8.2 - 4) + i * 8.2, y, 4, 22, 1.6);
        c.fill();
      }
  }
  if (L.sweep) {
    const b = L.sweep;
    steel(c, b, 5, "#03060B", 2.4);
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
}
const PLAY: Mood = { gold: 0, red: 0, bars: 1, wild: 0, over: false, dim: 1, lamps: "play" };

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [Math.round(lerp(a[0], b[0], k)), Math.round(lerp(a[1], b[1], k)), Math.round(lerp(a[2], b[2], k))];
const lightOf = (m: Mood): Rgb => (m.red > 0 ? mix(CYAN, RED, m.red) : mix(CYAN, GOLD, m.gold));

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
    c.strokeStyle = m.red > 0.5 ? "#7C1830" : m.gold > 0.5 ? "#8A6428" : "#0A7E98";
    c.lineWidth = 1.5;
    c.stroke();
  }
  if (turb && !card) {
    c.strokeStyle = "#2B4152";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(L.W / 2, core.y + 5, 6.4, Math.PI * 0.5, Math.PI * 1.5);
    c.stroke();
  }
}

const DIAL = (Math.PI * 200) / 180;
const dialAt = (v: number) => -Math.PI / 2 + (v / RC_FULL - 0.5) * DIAL;

function turbine(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, turn: number): void {
  const T = L.turb;
  if (!T) return;
  const { x, y, r } = T;
  const col = mix(CYAN, GOLD, m.gold);
  c.fillStyle = "rgba(0,0,0,0.55)";
  c.beginPath();
  c.ellipse(x, y + 5, r * 1.02, r * 1.02, 0, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, 0, y - r, 0, y + r, [[0, "#61788A"], [0.3, "#2A3C4C"], [1, "#101A25"]]);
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
  // Twelve blades, bright at the tip.
  const n = 12;
  const R = r * 0.77;
  c.save();
  c.translate(x, y);
  // Curved silver scoops: they catch the hub's light at the root and shade off along one edge.
  const won = m.over && m.gold > 0.4;
  const blade = radial(c, 0, 0, R * 0.2, R, won
    ? [[0, "#3A2A10"], [0.3, "#E9C680"], [0.56, "#E2D4AE"], [0.82, "#EAF1F1"], [1, "#9FB2B8"]]
    : [[0, mixDark(col)], [0.3, rgba(col, 0.75)], [0.52, rgba(col, 0.85)], [0.64, "#A9BBC5"], [0.82, "#F0F6F9"], [1, "#A6B7C1"]]);
  for (let i = 0; i < n; i++) {
    c.save();
    c.rotate(turn + (i / n) * TAU);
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
    c.strokeStyle = "#050B12";
    c.lineWidth = 1.3;
    c.stroke();
    c.restore();
  }
  c.restore();
  glow(c, x, y, r * 0.62, col, won ? 0.35 : 0.45);
  c.fillStyle = mixDark(col);
  c.beginPath();
  c.arc(x, y, r * 0.19, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(col, 1);
  c.lineWidth = r * 0.055;
  c.stroke();
  c.fillStyle = "#FFFFFF";
  c.beginPath();
  c.arc(x, y, r * 0.085, 0, TAU);
  c.fill();
  // The dial: the range round the demand, the demand's gold pointer, the speed.
  const [lo, hi] = rcBand(s, RC_TURB);
  const inside = rcInBand(s, RC_TURB);
  c.lineCap = "butt";
  c.strokeStyle = rgba(CYAN, inside ? 1 : 0.72);
  c.lineWidth = r * 0.1;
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
const mixDark = (col: Rgb) => `rgb(${Math.round(col[0] * 0.2)},${Math.round(col[1] * 0.26)},${Math.round(col[2] * 0.3)})`;

/** Thin white arcs round and across the core's glass: it is over, won or burnt out. */
function crackle(c: Ctx, L: Rc2Layout, seed: number, col: Rgb, core: string, a: number): void {
  const { x, y, r } = L.core;
  for (let j = 0; j < 3; j++) {
    trace(c, ringPath(x, y, r * (0.74 + 0.07 * j), r * 0.09, seed + 40 + j * 9, 0, TAU, r * 0.11));
    c.closePath();
    strokeLight(c, col, core, 1.3, a, 2.5);
  }
  for (let j = 0; j < 12; j++) {
    const t = (j / 12) * TAU + hash(seed, 200 + j) * 0.4;
    const from = 0.6 + 0.15 * hash(seed, 220 + j);
    const to = 0.98 + 0.16 * hash(seed, 240 + j);
    trace(c, boltPath(x + Math.cos(t) * r * from, y + Math.sin(t) * r * from, x + Math.cos(t + 0.16) * r * to, y + Math.sin(t + 0.16) * r * to, r * 0.09, seed + 260 + j, r * 0.08));
    strokeLight(c, col, core, 1.2, a, 2.5);
  }
}

/** The ring of small sparks that lives round the core's glass. */
function coreArcs(c: Ctx, L: Rc2Layout, seed: number, col: Rgb, core: string, wild: number): void {
  const { x, y, r } = L.core;
  trace(c, ringPath(x, y, r * 0.75, r * (0.045 + 0.07 * wild), seed, 0, TAU, 5));
  c.closePath();
  strokeLight(c, col, core, 1.4 + wild * 1.2, 0.9, 3 + wild * 5);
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
    strokeLight(c, col, core, 2.3, clamp01(wild * 1.3), 4);
  }
}

function drum(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, low: boolean): void {
  const { x, y, r } = L.core;
  const col = lightOf(m);
  glow(c, x, y, r * (1.75 + 0.35 * m.wild), col, clamp01(0.62 + 0.38 * Math.max(m.gold, m.red)));
  if (m.gold > 0) glow(c, x, y, r * 1.5, col, 0.8 * m.gold);
  c.fillStyle = "rgba(0,0,0,0.6)";
  c.beginPath();
  c.arc(x, y + 5, r * 1.01, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, 0, y - r, 0, y + r, [[0, "#5F7A8C"], [0.35, "#28404F"], [1, "#0E1822"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = "#050B12";
  c.beginPath();
  c.arc(x, y, r * 0.94, 0, TAU);
  c.fill();
  // The collar: a broken ring of light and six bolts.
  c.strokeStyle = rgba(col, 0.9);
  c.lineWidth = r * 0.055;
  c.lineCap = "butt";
  const seg = 28;
  c.beginPath();
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    c.moveTo(x + Math.cos(a) * r * 0.865, y + Math.sin(a) * r * 0.865);
    c.arc(x, y, r * 0.865, a, a + (TAU / seg) * 0.66);
  }
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    c.fillStyle = "#0A131C";
    c.beginPath();
    c.arc(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.05, 0, TAU);
    c.fill();
    c.strokeStyle = "#5B7686";
    c.lineWidth = 0.9;
    c.stroke();
  }
  // The glass.
  const g = r * 0.78;
  c.save();
  c.beginPath();
  c.arc(x, y, g, 0, TAU);
  c.clip();
  const hot = Math.max(m.gold, m.red);
  c.fillStyle = radial(c, x, y + g * 0.1, 0, g * 1.05, hot > 0.02
    ? [[0, rgba(mix(mix(CYAN, [255, 246, 214], m.gold), RED, m.red), 0.55 + 0.4 * hot)], [0.6, rgba(col, 0.55 + 0.35 * hot)], [1, rgba(col, 0.42 + 0.4 * m.red)]]
    : [[0, "#1C8FB4"], [0.6, "#0D5C78"], [1, "#083242"]]);
  c.fillRect(x - g, y - g, g * 2, g * 2);
  const out = clamp01(s.out / rcTune(s.rev).outFull) * m.bars;
  const n = 9;
  const pitch = (g * 1.84) / n;
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * pitch;
    c.fillStyle = `rgba(6,24,34,${0.3 * (1 - m.gold)})`;
    c.fillRect(bx - pitch / 2, y - g, 1.3, g * 2);
    const off = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
    const wave = low || m.over ? 0 : Math.sin(s.tick * 0.11 + i * 1.7) * 0.025;
    const h = g * 2 * clamp(lerp(0.07 + 0.92 * out * (1 - 0.34 * off * (1 - out)) + wave * (out > 0.02 ? 1 : 0.4), 0.94, m.gold), 0, 0.96) * (m.red > 0.4 ? 0.4 : 1);
    if (m.bars <= 0.01 || h < 2) continue;
    const top = y + g * 0.98 - h;
    c.fillStyle = m.gold > 0.4 ? "#FFFBE8" : m.red > 0.4 ? "rgba(255,190,200,0.4)" : "#C8FAFF";
    glow(c, bx, top + h * 0.5, Math.min(pitch * 1.3, 12), col, 0.3);
    rrect(c, bx - pitch * 0.2, top, pitch * 0.4, h + 4, pitch * 0.18);
    c.fill();
  }
  c.fillStyle = linear(c, 0, y - g, 0, y + g, [[0, "rgba(180,240,255,0.16)"], [0.4, "rgba(180,240,255,0)"], [1, "rgba(180,240,255,0)"]]);
  c.fillRect(x - g, y - g, g * 2, g * 2);
  c.restore();
  const seed = Math.floor(s.tick / (low ? 30 : 5)) + 3;
  coreArcs(c, L, seed, m.over && m.gold > 0.4 ? [255, 238, 184] : col, m.red > 0.4 ? "#FFE1E8" : m.gold > 0.4 ? "#FFFFF2" : "#CFFBFF", m.wild);
  if (m.gold > 0.05 && m.over) {
    // Held to the buzzer: the core blazes pale gold and crackles all round its glass.
    additive(c, true);
    glow(c, x, y, r * 1.45, [255, 242, 206], 0.42 * m.gold);
    additive(c, false);
    crackle(c, L, seed, [255, 240, 190], "#FFFFFF", m.gold);
  }
  if (m.red > 0.05 && m.over) crackle(c, L, seed, [255, 70, 110], "#FFE6EC", m.red);
}

/* ============================== The words over the columns ============================== */

function pill(c: Ctx, x: number, y: number, w: number, lit: Rgb | null, parts: readonly [string, number, string, number][]): void {
  rrect(c, x, y - 11.5, w, 23, 11.5);
  c.fillStyle = "rgba(9,16,26,0.95)";
  c.fill();
  c.strokeStyle = lit ? rgba(lit, 0.75) : "rgba(92,122,142,0.5)";
  c.lineWidth = 1.2;
  c.stroke();
  let at = x + 8;
  for (const [text, size, colour, gap] of parts) at += words(c, text, at, y, size, colour, "left", size > 12 ? 800 : 700) + gap;
}

const pct = (v: number) => `${Math.round((100 * v) / RC_FULL)}%`;

function plates(c: Ctx, L: Rc2Layout, s: RcState, m: Mood, twice: boolean): void {
  const out = `${Math.min(100, Math.floor((100 * s.out) / rcTune(s.rev).outFull))}%`;
  const wide = 129;
  // For the framed desktop screen's side board; the plates below stay on the board.
  noteHud({ label: "Output", value: out, desk: true });
  if (L.turb) noteHud({ label: "Demand", value: pct(s.demand), desk: true });
  if (L.turb) pill(c, clamp(L.turb.x - 55, 4, L.W), L.pillY, 111, null, [["Demand", 12, "#B9CAD6", 11], [pct(s.demand), 15, "#F6CE7E", 0]]);
  if (m.red > 0.5) return;
  const x = L.core.x - wide / 2 + (L.turb ? 1 : 0);
  const [a, b] = twice ? ["#FFFFFF", "#FFFFFF"] : ["#9BF1F8", INK];
  c.font = `800 15px ${JZ_FONT}`;
  pill(c, x, L.pillY, wide, twice ? GOLD : null, [["Output", 12, twice ? INK : "#B9CAD6", 9 + Math.max(0, 33 - c.measureText(out).width)], [out, 15, a!, 10], [twice ? "×2" : "×1", 13.5, b!, 0]]);
}

function peaks(c: Ctx, L: Rc2Layout, s: RcState, m: Mood): void {
  const peak = m.over ? null : rcPeak(s);
  const K = rcTune(s.rev);
  const text = peak && !peak.on ? `Peak in ${(Math.max(1, peak.left) / 60).toFixed(1)} s` : "";
  c.font = `800 15px ${JZ_FONT}`;
  // Room for the widest figure, so the row doesn't shuffle as it counts.
  const tw = text ? c.measureText("Peak in 5.0 s").width + 15 : 0;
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
      c.lineWidth = 2.4;
      c.lineCap = "butt";
      c.beginPath();
      c.arc(x, L.lampY, 11, -Math.PI / 2, -Math.PI / 2 + (TAU * peak.left) / K.peakTicks);
      c.stroke();
    }
  }
  if (text) words(c, text, x0 + 54 + 27, L.lampY, 15, INK, "left");
}

function reserve(c: Ctx, L: Rc2Layout, s: RcState, m: Mood): void {
  const b = L.card;
  if (!b) return;
  const both = L.sys >= 6;
  const box = both ? b : { ...b, y: b.y + b.h * 0.16, h: b.h * 0.66 };
  steel(c, box, 7, linear(c, 0, box.y, 0, box.y + box.h, [[0, "#24364A"], [0.45, "#142233"], [1, "#0B1521"]]), 1.8);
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

  // The safe range: a faint pane, a hairline at each edge and four corners.
  c.fillStyle = held ? "rgba(40,206,196,0.13)" : inside ? "rgba(168,220,226,0.085)" : "rgba(150,190,205,0.05)";
  c.fillRect(b.x + 4, yHi, b.w - 8, yLo - yHi);
  // Power's stripe at the top of its range: the only part that ever pays double.
  if (gi === RC_POWER) {
    const live = rcPeak(s)?.on === true && !m.over;
    const ys = gaugeY(L, s, gi, hi - rcTune(s.rev).od);
    c.fillStyle = live ? "rgba(255,212,110,0.75)" : "rgba(214,170,74,0.5)";
    c.fillRect(x - 18.5, yHi, 37, ys - yHi);
  }

  // The light in the tube.
  const H = L.foot - L.top;
  const n = 32;
  const step = H / n;
  const hot = gi === RC_HEAT && v > hi ? clamp01((v - hi) / (RC_FULL - hi)) : 0;
  c.save();
  c.beginPath();
  c.rect(x - 19, y, 38, L.foot - y + 1);
  c.clip();
  c.fillStyle = gi === RC_HEAT
    ? linear(c, x - 19, 0, x + 19, 0, [[0, "#B81A3A"], [0.12, "#FA2B4C"], [0.27, "#FF4564"], [0.38, "#FF6F86"], [0.5, "#FFA2AF"], [0.62, "#FF6F86"], [0.73, "#FF4564"], [0.88, "#FA2B4C"], [1, "#B81A3A"]])
    : gi === RC_POWER
      ? linear(c, x - 19, 0, x + 19, 0, [[0, "#D88E35"], [0.12, "#FBB750"], [0.27, "#FFDD72"], [0.38, "#FFF894"], [0.5, "#FFFFBB"], [0.62, "#FFF894"], [0.73, "#FFDD72"], [0.88, "#FBB750"], [1, "#D88E35"]])
      : linear(c, x - 19, 0, x + 19, 0, [[0, "#0584AC"], [0.12, "#0CB6DE"], [0.27, "#12E4FD"], [0.38, "#48FAFF"], [0.5, "#A2FFFF"], [0.62, "#48FAFF"], [0.73, "#12E4FD"], [0.88, "#0CB6DE"], [1, "#0584AC"]]);
  c.fillRect(x - 18.5, y, 37, L.foot - y);
  c.fillStyle = "rgba(8,10,16,0.62)";
  for (let r = 1; r < n; r++) c.fillRect(x - 19, L.top + r * step - 0.7, 38, Math.min(1.3, step * 0.24));
  c.restore();
  if (!low) glow(c, x, y - 4, 30, col, 0.42 + 0.3 * hot);
  c.fillStyle = linear(c, 0, y - 22, 0, y, [[0, rgba(col, 0)], [1, rgba(col, 0.34)]]);
  c.fillRect(x - 18.5, Math.max(L.top, y - 22), 37, y - Math.max(L.top, y - 22));

  c.strokeStyle = held ? "rgba(48,220,222,0.62)" : "rgba(196,232,236,0.4)";
  c.lineWidth = 1;
  c.beginPath();
  for (const ey of [yHi, yLo]) {
    c.moveTo(b.x + 4, ey);
    c.lineTo(b.x + b.w - 4, ey);
  }
  c.stroke();
  const bw = 10;
  const bh = Math.min(5.5, (yLo - yHi) * 0.3);
  c.beginPath();
  for (const side of [-1, 1]) {
    const ex = x + side * (b.w / 2 - 9);
    c.moveTo(ex - side * bw, yHi + 0.8);
    c.lineTo(ex, yHi + 0.8);
    c.lineTo(ex, yHi + 0.8 + bh);
    c.moveTo(ex - side * bw, yLo - 0.8);
    c.lineTo(ex, yLo - 0.8);
    c.lineTo(ex, yLo - 0.8 - bh);
  }
  const edge: Rgb = held ? [38, 214, 224] : inside ? [176, 244, 250] : [226, 238, 244];
  strokeLight(c, edge, rgba(edge, 1), 2, inside ? 0.75 : 0.45, 4);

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
  strokeLight(c, col, "#FFFFFF", 4, 0.9, 5);
  c.fillStyle = rgba(col, 1);
  for (const side of [-1, 1]) {
    const ax = x + side * 29;
    polygon(c, [[ax, y], [ax + side * 8, y - 4.6], [ax + side * 8, y + 4.6]]);
    c.fill();
  }
  words(c, pct(v), x, b.y + b.h - 16, 22, rgba(gi === RC_HEAT ? [255, 58, 86] : col, 1), "center", 850);
}

/* ============================== The keys, the panel, the sweep ============================== */

function key(c: Ctx, L: Rc2Layout, s: RcState, b: Rc2Rect & { key: number }, m: Mood): void {
  const held = !m.over && (s.held & rcBit(b.key)) !== 0;
  const upper = b.key === RC_KEY_COOL || b.key === RC_KEY_RODS || b.key === RC_KEY_VENT;
  // Start answers only while the backup is down; Coolant runs dry with the reserve.
  const asleep = (b.key === RC_KEY_START && s.gen === 1) || rcKeyChip(s, b.key) === 2;
  const called = !m.over && !held && b.key === RC_KEY_START && !s.gen;
  const y = b.y + (held ? 2 : 0);
  const a = upper ? 1 : m.dim;
  c.save();
  const dead = m.over && !upper;
  if (!dead) c.globalAlpha *= a;
  const face = held
    ? linear(c, 0, y, 0, y + b.h, [[0, "#0F4A58"], [1, "#0B2C38"]])
    : linear(c, 0, y, 0, y + b.h, [[0, "#1E3143"], [0.5, "#14222F"], [1, "#0D1823"]]);
  steel(c, { x: b.x, y, w: b.w, h: b.h - 2 }, 7, dead ? linear(c, 0, y, 0, y + b.h, [[0, "#0D151D"], [1, "#04070B"]]) : face, 2);
  if (dead) {
    rrect(c, b.x + 4.5, y + 4.5, b.w - 9, b.h - 11, 4);
    c.strokeStyle = "rgba(120,142,158,0.4)";
    c.lineWidth = 0.9;
    c.stroke();
    c.globalAlpha *= a;
  }
  if (held) {
    glow(c, b.x + b.w * 0.6, y + b.h / 2, 34, CYAN, 0.35);
    rrect(c, b.x + 1, y + 1, b.w - 2, b.h - 4, 6.4);
    strokeLight(c, CYAN, "#4FEAFB", 1.8, 0.9, 5);
  } else if (called) {
    const k = 0.6 + 0.4 * Math.sin(s.tick * 0.2);
    rrect(c, b.x + 1, y + 1, b.w - 2, b.h - 4, 6.4);
    strokeLight(c, GOLD, "#FFDF9A", 1.8, k, 5);
  }
  const lone = b.w > 130;
  const ix = b.x + (lone ? 31 : 20);
  const fade = asleep ? 0.62 : 1;
  keyMark(c, b.key, ix, y + b.h / 2 - 1, fade);
  const text = RC_KEY_NAMES[b.key]!;
  const room = b.w - 38;
  words(c, text, lone ? b.x + b.w * 0.575 : b.x + b.w * 0.595, y + b.h / 2 - 1, 14.5, asleep ? "#8797A5" : INK, "center", 800, lone ? 0 : room);
  c.restore();
}

function panelBox(c: Ctx, L: Rc2Layout, red: number, clear: number): void {
  const b = L.panel;
  if (red > 0) {
    for (const [x, y] of [[b.x, b.y + 14], [b.x + b.w, b.y + 14]] as const) glow(c, x, y, 62, RED, 0.75 * red);
    rrect(c, b.x, b.y, b.w, b.h, 9);
    strokeLight(c, RED, "#FF5470", 1.4, 0.7 * red, 9);
  }
  steel(c, b, 9, linear(c, 0, b.y, 0, b.y + b.h, red > 0 ? [[0, "#4A1626"], [0.34, "#1E1724"], [0.62, "#101C28"], [1, "#0B1520"]] : [[0, "#1D3346"], [0.3, "#142635"], [1, "#0B1621"]]), 1.6);
  if (red > 0) {
    rrect(c, b.x + 0.8, b.y + 0.8, b.w - 1.6, b.h - 1.6, 8.4);
    c.strokeStyle = rgba(RED, 0.75 * red);
    c.lineWidth = 1.6;
    c.stroke();
  } else if (clear > 0) {
    rrect(c, b.x + 0.8, b.y + 0.8, b.w - 1.6, b.h - 1.6, 8.4);
    strokeLight(c, CYAN, "#8FF6FF", 1.6, clear, 7);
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
    strokeLight(c, col, m.lamps === "red" ? "#FF9DB0" : "#FFF3C6", 2.4 + blaze * 2, 0.85, 5 + blaze * 5);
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
  const part = s.left / rules.alarmTicks;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i < Math.ceil(part * n) ? "#FF4664" : "#1A2430";
    c.fillRect(bx + 3 + i * ((bw - 6) / n) + 0.7, P.y + 16.5, (bw - 6) / n - 1.4, 7);
  }
  words(c, `${(s.left / 60).toFixed(1)} s`, P.x + P.w - 12, P.y + 20, 14, INK, "right");
  const slip = s.flash === 2 && since < 18 ? 1 - since / 18 : 0;
  tiles(L, a.steps.length).forEach((b, i) => {
    const name = RC_STEP_NAMES[a.gauge]![a.steps[i]!]!;
    if (i < s.done) {
      steel(c, b, 5, "#03070C", 1.6);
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
      c.fillStyle = "#9A6C28";
      c.fill();
      rrect(c, b.x, b.y, b.w, b.h - 5, 6);
      c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#F8E2A8"], [0.3, "#EBC981"], [1, "#D8AE5C"]]);
      c.fill();
      words(c, name, b.x + b.w / 2, b.y + b.h / 2 - 2.5, 14, "#16110A", "center", 850, b.w - 7);
    } else {
      steel(c, { ...b, h: b.h - 2 }, 5, linear(c, 0, b.y, 0, b.y + b.h, [[0, "#1D3042"], [1, "#0C1620"]]), 1.6);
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
  strokeLight(c, CYAN, "#FFFFFF", 3.4, 0.9, 5);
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
    const arm = boltPath(x, y, ex, ey, far * 0.34, seed + i * 13, 6);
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
  c.strokeStyle = "#0A0408";
  c.lineWidth = 2;
  c.stroke();
  for (const [colour, w] of [["rgba(255,60,96,0.95)", 4], ["#0A0408", 2.4]] as const)
    for (const p of paths) {
      trace(c, p, 0, k);
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.stroke();
      // Thick at the heart.
      trace(c, p, 0, k * 0.4);
      c.lineWidth = w + 1.5;
      c.stroke();
    }
}

function bolt(c: Ctx, x0: number, y0: number, x1: number, y1: number, reach: number, seed: number, col: Rgb, core: string, width: number, a: number, to = 1): void {
  if (a <= 0.01) return;
  trace(c, boltPath(x0, y0, x1, y1, reach, seed, 6), 0, to);
  strokeLight(c, col, core, width, a, 5);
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
function finishWin(c: Ctx, L: Rc2Layout, s: RcState, p: number): void {
  const { core, turb } = L;
  const beat = Math.floor(p * 45) + s.finishTick;
  const burst = pulse(p, 0.03, 0.1, 0.2, 0.42);
  if (burst > 0) {
    glow(c, core.x, core.y, core.r * 2.5, GOLD, 0.75 * burst);
    glow(c, core.x, core.y, core.r * 1.2, [255, 250, 226], burst * 0.8);
    if (turb) bolt(c, core.x - core.r * 0.8, core.y, turb.x + turb.r * 0.2, turb.y, 20, beat, GOLD, WHITE_GOLD, 3.2, burst);
  }
  // A ring of charge leaves the core.
  const ring = span(p, 0.14, 0.46);
  if (ring > 0 && ring < 1) {
    trace(c, ringPath(core.x, core.y, core.r * lerp(1, 2.1, easeOut(ring)), 5, beat, 0, TAU, 9));
    c.closePath();
    strokeLight(c, GOLD, WHITE_GOLD, 1.5, (1 - ring) * 0.9, 3);
  }
  shards(c, core.x, core.y, 30, core.r * 2.6, span(p, 0.06, 0.44), 11, [WHITE_GOLD, "#FFD276", "#FFE9AE"], 1, 30);
  // Down the columns, Pressure first to go and last to land, then all three together.
  for (let i = 0; i < 3; i++) {
    const b = L.cols[i]!;
    const x = b.x + b.w / 2;
    const strike = pulse(p, 0.16, 0.22, 0.32, 0.42);
    bolt(c, core.x + (i - 1) * core.r * 0.4, core.y + core.r * 0.8, x, L.top + 8, 20, beat + i * 5, GOLD, WHITE_GOLD, 3, strike);
    const go = span(p, 0.17 + (2 - i) * 0.018, 0.62 - i * 0.012);
    if (go <= 0) continue;
    const y = lerp(L.top - 2, L.foot + 2, easeInOut(go));
    const fade = 1 - span(p, 0.66, 0.78);
    const a = clamp01(go * 5) * fade;
    for (const side of [-1, 1]) {
      const sx = x + side * 41;
      c.fillStyle = linear(c, 0, L.top, 0, y, [[0, rgba(GOLD, 0)], [1, rgba(GOLD, 0.6 * a)]]);
      c.fillRect(sx - 0.8, L.top, 1.6, Math.max(0, y - L.top));
      glow(c, sx, y, 24, GOLD, 0.7 * a);
      spike(c, sx, y, 36, 29, "#FFFEF6", a);
    }
  }
  const hit = span(p, 0.58, 0.8);
  const y = L.panel.y + 49;
  if (hit > 0 && hit < 1) {
    const a = 1 - easeIn(hit);
    glow(c, L.W / 2, y, 120, GOLD, 0.5 * a);
    for (const side of [-1, 1]) spike(c, L.W / 2 + side * 75, y, 62, 46, "#FFFFFF", a);
    shards(c, L.W / 2, y, 46, 118, hit, 23, [WHITE_GOLD, "#FFD276", "#FFC04E"], 1.15);
  }
}

/** Heat at the top: the column splits, its fire takes the core, the core cracks and earths through the other two. */
function finishHeat(c: Ctx, L: Rc2Layout, s: RcState, p: number): void {
  const { core } = L;
  const b = L.cols[0]!;
  const hx = b.x + b.w / 2;
  const hy = L.top + 14;
  const beat = Math.floor(p * 45) + s.finishTick;
  const still = p >= 0.8 ? 5 : beat;
  // The fire at the head of the column.
  glow(c, hx, hy, 76, RED, 0.7 * span(p, 0.02, 0.1));
  const first = pulse(p, 0.02, 0.08, 0.2, 0.36);
  if (first > 0) spike(c, hx, hy, 70 * first, 62 * first, "#FFE3EA", first * 0.9);
  shards(c, hx, hy, 44, 150, span(p, 0.04, 0.46), 5, ["#FF3E62", "#FF8CA0", "#FFD9E0"], 1.2, 46);
  // It reaches the core, and stays.
  const arc = span(p, 0.08, 0.16);
  if (arc > 0) bolt(c, hx + 8, hy + 2, core.x - core.r * 0.5, core.y + core.r * 0.5, 36, still, RED, "#FFE3EA", lerp(3.4, 1.8, span(p, 0.3, 0.6)), arc, arc);
  // The core splits in one white bolt, top to bottom.
  const split = pulse(p, 0.12, 0.18, 0.3, 0.42);
  bolt(c, core.x + core.r * 0.3, core.y - core.r * 0.74, core.x - core.r * 0.26, core.y + core.r * 0.74, 22, 9, [255, 80, 120], "#FFFFFF", 4, split);
  // The core's own discharge.
  const ring = span(p, 0.26, 0.56);
  if (ring > 0 && ring < 1) {
    const a = 1 - easeIn(ring);
    trace(c, ringPath(core.x, core.y, core.r * lerp(0.9, 1.85, easeOut(ring)), 6, beat, 0, TAU, 9));
    c.closePath();
    strokeLight(c, [255, 60, 140], "#FF9CC4", 2.6, a, 8);
    additive(c, true);
    glow(c, core.x, core.y, core.r * 0.8, [255, 150, 190], a);
    additive(c, false);
    spike(c, core.x, core.y, core.r * 1.9, core.r * 0.95, "#FFFFFF", a);
    shards(c, core.x, core.y, 26, core.r * 2.3, ring, 31, ["#FF5C8C", "#FFC2D2"], 1);
  }
  // Down into Power and Pressure.
  const earth = pulse(p, 0.48, 0.54, 0.66, 0.78);
  for (const i of [1, 2]) {
    const col = L.cols[i]!;
    const x = i === 1 ? col.x + col.w * 0.28 : col.x + col.w * (L.core.x > L.W * 0.6 ? 0.3 : 0.02);
    bolt(c, core.x + (i === 1 ? -1 : 1) * core.r * 0.34, core.y + core.r * 0.8, x, (L.top + L.foot) / 2 + 20, 36, beat + i, RED, "#FFDCE4", 2.2, earth, span(p, 0.48, 0.56));
  }
  // What is left: both split, black, with a hot edge.
  crack(c, hx + 2, hy + 4, Math.min(74, (L.foot - L.top) * 0.29), 41, easeOut(span(p, 0.16, 0.5)), 9, 0.95);
  crack(c, core.x, core.y, core.r * 1.12, 77, easeOut(span(p, 0.32, 0.62)), 9);
}

/* ============================== The frame ============================== */

const ground = (L: Rc2Layout) => `reactor2-room:${Math.round(L.W * 10)}x${Math.round(L.A * 10)}:${L.sys}`;

export function drawReactor2(ctx: CanvasRenderingContext2D, s: RcState, size: CanvasSize): void {
  const c = ctx;
  const low = arcadeReducedEffects();
  const L = reactor2Layout(size.width, size.height, rcRules(s.level, s.rev).sys);
  c.save();
  if (L.k !== 1) c.scale(L.k, L.k);
  c.beginPath();
  c.rect(0, 0, L.W, L.A);
  c.clip();
  deviceLayer(c, ground(L), (g) => paintRoom(g, L));
  const doubling = !s.ended && rcDoubling(s);
  let m: Mood = doubling ? { ...PLAY, gold: 1, wild: 0.55 } : PLAY;
  let how: Reactor2End | null = null;
  let p = 0;
  if (s.ended) {
    const now = roundEndNow("reactor");
    p = progress(c, s, reducedMotion() || Boolean(now?.still));
    how = reactor2End(s);
    const dim = lerp(1, 0.55, span(p, 0.02, 0.12));
    if (how === "win") m = { gold: span(p, 0.02, 0.08), red: 0, bars: 1, wild: 0.55 + 0.45 * pulse(p, 0.02, 0.12, 0.5, 0.8), over: true, dim, lamps: "gold" };
    else m = { gold: 0, red: span(p, 0.08, 0.16), bars: 1, wild: 0, over: true, dim, lamps: "gold" };
  }
  pipes(c, L, m);
  reserve(c, L, s, m);
  drum(c, L, s, m, low);
  // The blades turn with the turbine's speed; a held picture keeps the last angle.
  const speed = 0.4 + s.v[RC_TURB]! / RC_FULL;
  turbine(c, L, s, m, s.tick * 0.05 * speed + (how ? easeOut(p) * 3 : 0));
  peaks(c, L, s, m);
  for (let gi = 0; gi < 3; gi++) column(c, L, s, gi, m, low);
  plates(c, L, s, m, how === "win" ? true : doubling);
  for (const b of L.keys) key(c, L, s, b, m);
  panel(c, L, s, m, how === "win" ? pulse(p, 0.56, 0.62, 0.68, 0.84) : 0);
  sweeper(c, L, s, m);
  if (how === "win") finishWin(c, L, s, p);
  else if (how === "heat") finishHeat(c, L, s, p);
  c.restore();
}
