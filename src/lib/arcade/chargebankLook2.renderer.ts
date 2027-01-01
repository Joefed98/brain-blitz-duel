/**
 * Charge & Bank's December 2026 look, for bankRev 2's rounds (docs/design/signed-dec-2026/chargebank/): a dark steel console.
 * The vault's total and its cells on the top panel, the warning's three lamps and chevrons on the strip under it, one big
 * dial (its cells the charge, its ring of lightning the multiplier, the held value on a black disc in the middle), and the
 * two glowing controls fed by a cable each. bankRev 1's rounds keep the look they were played on (chargebank.renderer.ts).
 *
 * Drawn in units 390 across whatever the box's shape, so the dial stays round: `cbLook2Layout` places everything for a box
 * of any height, and the touch zones over the controls (ChargebankPads) read the same function, so what is seen is what
 * takes the press. Display only: the sim is read, never written.
 *
 * bankRev 4's rounds (1 Jan 2027) stand on the same console: chargebankLook4.renderer.ts draws them from the pieces exported here.
 */
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { WIN_SCORE } from "@/lib/roundEnd/types";

import { reducedMotion } from "./art.renderer";
import { CB_CLUTCH_DEN, CB_CLUTCH_NUM, CB_CMAX, CB_LIGHTS, CB_SEAL_TICKS, CB_SURGE_TICKS, cbMult, cbNum, cbPhase, cbValue, type CbState } from "./chargebank";
import { CB2_PRESS_MISS, CB2_PRESS_ON, chargebank2Score, type Cb2State } from "./chargebank2";
import { chargebank4Score, isCb4 } from "./chargebank4";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import {
  additive, boltMark, boltPath, clamp, clamp01, dash, drawSprite, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, pulse, radial, rgba, ringPath, rrect, screenScale, screenScaleY, shards, softLight, span, sprite,
  strokeLight, TAU, trace, type Ctx, type Rgb,
  discharge,
} from "./joulzArt.renderer";
import { boltsIn, keepIn, lay, newBolts, stamp } from "./joulzKept.renderer";

/** The world the stage lays out (chargebank.renderer.ts's CB_WORLD_W × CB_WORLD_H; kept here so neither imports the other). */
const WORLD_W = 390;
export const WORLD_H = 720;

export const CB_FINISH_WIN_MS = 3600;
export const CB_FINISH_LOSS_MS = 3400;

export const CYAN: Rgb = [30, 222, 248];
export const GOLD: Rgb = [255, 206, 98];
/** The light round a win's lightning: nearly white, as signed. */
export const PALE: Rgb = [255, 232, 178];
export const RED: Rgb = [255, 44, 82];
const WHITE_BLUE: Rgb = [170, 214, 255];

export interface CbBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface CbLook2 {
  h: number;
  bezel: CbBox;
  screen: CbBox;
  knobY: number;
  totalY: number;
  totalSize: number;
  bar: CbBox;
  strip: CbBox;
  lampX: readonly [number, number, number];
  lampY: number;
  lampR: number;
  dial: { x: number; y: number; r: number };
  modules: readonly [number, number, number];
  charge: { x: number; y: number; r: number };
  bank: CbBox;
  gain: { x: number; y: number };
}

/** Everything's place, in units 390 across, for a box `h` units tall (signed at 640 and at 792; between and beyond, in step). */
export function cbLook2Layout(h: number): CbLook2 {
  const k = clamp((h - 640) / (792 - 640), -0.6, 1.25);
  const at = (a: number, b: number) => lerp(a, b, k);
  const box = (y0: readonly [number, number], y1: readonly [number, number], x0: number, x1: number): CbBox => ({ x: x0, y: at(...y0), w: x1 - x0, h: at(...y1) - at(...y0) });
  const lampY = at(85.5, 121);
  const gap = at(31, 38);
  return {
    h,
    bezel: box([5, 6], [62, 87], 6, 384),
    screen: box([11, 13], [56.5, 81.5], 69.5, 320.5),
    knobY: at(34, 47),
    totalY: at(28, 39),
    totalSize: at(27, 34),
    bar: box([46, 64.5], [53, 72.5], 78, 312),
    strip: box([68, 97], [105, 146], 15, 375),
    lampX: [195 - gap, 195, 195 + gap],
    lampY,
    lampR: at(13, 15.4),
    dial: { x: 195, y: at(287, 370), r: at(138, 164.5) },
    modules: [at(214, 282), at(287, 370), at(361, 457)],
    charge: { x: at(92.5, 101), y: at(556, 692), r: at(74, 90) },
    bank: box([505, 636], [607, 749], at(254, 239), at(359, 357)),
    gain: { x: 195, y: at(487, 610) },
  };
}

/** The controls' touch zones as shares of the box: the pad's own square, the dial above it (a second CHARGE zone) and BANK. */
export function cbLook2Zones(width: number, height: number): { key: "charge" | "bank"; rect: CbBox; label: string | null }[] {
  const h = height / Math.max(0.01, width / 390);
  const L = cbLook2Layout(h);
  const zone = (b: CbBox): CbBox => ({ x: b.x / 390, y: b.y / h, w: b.w / 390, h: b.h / h });
  const top = L.strip.y + L.strip.h + 6;
  const c = L.charge;
  const x0 = Math.max(0, c.x - c.r - 4);
  return [
    { key: "charge", rect: zone({ x: 0, y: top, w: 390, h: c.y - c.r - 6 - top }), label: null },
    { key: "charge", rect: zone({ x: x0, y: c.y - c.r - 4, w: c.x + c.r + 4 - x0, h: Math.min(h, c.y + c.r + 4) - (c.y - c.r - 4) }), label: "Charge" },
    { key: "bank", rect: zone({ x: L.bank.x - 4, y: L.bank.y - 6, w: L.bank.w + 8, h: Math.min(h, L.bank.y + L.bank.h + 10) - (L.bank.y - 6) }), label: "Bank" },
  ];
}

/* ============================== Pieces ============================== */

export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => Math.round(lerp(a[i]!, b[i]!, k))) as unknown as Rgb;
/** A ring of smooth light, `reach` out from its core each way: one gradient in one band, however wide it glows. */
export function ringLight(c: Ctx, x: number, y: number, r: number, rgb: Rgb, core: string, width: number, reach: number, a = 1): void {
  if (a <= 0.004 || r <= 1) return;
  const r0 = Math.max(0, r - reach);
  const r1 = r + reach;
  const near = clamp((width * 0.5 + 0.6) / (reach * 2), 0.02, 0.11);
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, k] of [[0, 0], [0.14, 0.08], [0.27, 0.28], [0.38, 0.62], [0.5 - near, 0.95], [0.5 + near, 0.95], [0.62, 0.62], [0.73, 0.28], [0.86, 0.08], [1, 0]] as const) g.addColorStop(at, rgba(rgb, k * a));
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r1, 0, TAU);
  c.arc(x, y, r0, 0, TAU, true);
  c.fill();
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  c.strokeStyle = core;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.globalAlpha = was;
}

export function words(c: Ctx, s: string, x: number, y: number, size: number, colour: string, weight = 900, max = 0): void {
  let px = size;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `${weight} ${px}px ${JZ_FONT}`;
  if (max > 0) {
    const w = c.measureText(s).width;
    if (w > max) {
      px = Math.max(12, (px * max) / w);
      c.font = `${weight} ${px}px ${JZ_FONT}`;
    }
  }
  c.fillStyle = colour;
  c.fillText(s, x, y);
}
/** Lit figures: a soft bloom, then the figures. */
export function lit(c: Ctx, s: string, x: number, y: number, size: number, rgb: Rgb, core: string, a = 1, max = 0): void {
  c.save();
  c.globalAlpha *= a;
  c.shadowColor = rgba(rgb, 0.95);
  c.shadowBlur = size * 0.5 * screenScale(c) * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
  words(c, s, x, y, size, core, 900, max);
  c.shadowBlur = 0;
  words(c, s, x, y, size, core, 900, max);
  c.restore();
}
/** Lit figures that stand still for a while, kept as a picture (the bloom is a blur: the dearest thing on the screen). */
export function litKept(c: Ctx, slot: string, s: string, x: number, y: number, size: number, rgb: Rgb, core: string, a: number, max: number, unit: number): void {
  const w = Math.min(390, max + size * 2.4);
  keepIn(c, { x: x - w / 2, y: y - size * 1.3, w, h: size * 2.6 }, slot, `${s}:${size.toFixed(1)}:${core}`, a, unit, (g) => lit(g, s, x, y, size, rgb, core, 1, max));
}
export const poly = (c: Ctx, pts: readonly (readonly [number, number])[]) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
};
/** A sheathed cable, unlit: dark case, a thin edge, its core. */
function cable(c: Ctx, pts: readonly (readonly [number, number])[], w: number, edge: string, core: string): void {
  c.lineJoin = "miter";
  c.lineCap = "butt";
  poly(c, pts);
  for (const [lw, col] of [[w + 5, "rgba(1,4,8,0.55)"], [w + 2.6, "#03070C"], [w, edge], [w - 1.7, "#060C14"], [w * 0.5, core], [w * 0.2, "rgba(150,196,214,0.16)"]] as const) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
}
function screw(c: Ctx, x: number, y: number, r: number): void {
  c.fillStyle = "#04070C";
  c.beginPath();
  c.arc(x, y, r + 0.8, 0, TAU);
  c.fill();
  c.fillStyle = "#45566A";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = "#0A0F17";
  c.lineWidth = r * 0.4;
  c.beginPath();
  c.moveTo(x - r * 0.6, y + r * 0.6);
  c.lineTo(x + r * 0.6, y - r * 0.6);
  c.stroke();
}
/** A pressed steel plate with a lit top edge. */
function plate(c: Ctx, b: CbBox, r: number, top = "#34475A", mid = "#101B27", foot = "#121E2B"): void {
  c.fillStyle = "rgba(0,0,0,0.42)";
  rrect(c, b.x - 1.6, b.y + 1, b.w + 3.2, b.h + 4.4, r + 1.6);
  c.fill();
  c.fillStyle = "#04080D";
  rrect(c, b.x - 0.3, b.y + 1, b.w + 0.6, b.h + 2, r + 0.4);
  c.fill();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, top], [0.2, "#23323F"], [0.5, mid], [1, foot]]);
  rrect(c, b.x, b.y, b.w, b.h, r);
  c.fill();
  // The ends turn away from the light, and a lit bevel runs all round.
  c.fillStyle = linear(c, b.x, 0, b.x + b.w, 0, [[0, "rgba(120,146,166,0.2)"], [Math.min(0.2, 9 / b.w), "rgba(120,146,166,0)"], [1 - Math.min(0.2, 9 / b.w), "rgba(0,2,6,0)"], [1, "rgba(0,2,6,0.3)"]]);
  c.fill();
  c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#8FA3B4"], [0.12, "#5B6F82"], [0.5, "#2C3B4A"], [0.92, "#2E3F50"], [1, "#536879"]]);
  c.lineWidth = 1.1;
  rrect(c, b.x + 0.55, b.y + 0.55, b.w - 1.1, b.h - 1.1, r - 0.5);
  c.stroke();
  c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "rgba(150,174,192,0.3)"], [0.3, "rgba(120,146,166,0.05)"], [1, "rgba(0,0,0,0.35)"]]);
  c.lineWidth = 1;
  rrect(c, b.x + 2.1, b.y + 2.1, b.w - 4.2, b.h - 4.2, Math.max(1, r - 2));
  c.stroke();
}
/** A sunk black window. */
function windowIn(c: Ctx, b: CbBox, r: number): void {
  // The cut's own walls: dark above, catching the light at the foot.
  c.fillStyle = linear(c, 0, b.y - 2.6, 0, b.y + b.h + 2.6, [[0, "#02050A"], [0.7, "#0A121B"], [1, "#2B3A49"]]);
  rrect(c, b.x - 2.6, b.y - 2.6, b.w + 5.2, b.h + 5.2, r + 2.4);
  c.fill();
  c.strokeStyle = linear(c, 0, b.y - 3, 0, b.y + b.h + 3, [[0, "rgba(80,100,124,0.1)"], [0.7, "rgba(96,116,140,0.35)"], [1, "rgba(120,144,166,0.6)"]]);
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#010206"], [0.5, "#03060C"], [1, "#070C14"]]);
  rrect(c, b.x, b.y, b.w, b.h, r);
  c.fill();
  c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "rgba(0,0,0,0.9)"], [0.8, "rgba(52,70,88,0.3)"], [1, "rgba(92,114,136,0.6)"]]);
  c.stroke();
}

/* ============================== The cables' runs ============================== */

type Run = readonly (readonly [number, number])[];
export function runs(L: CbLook2): { rails: Run[]; feeds: Run[]; toCharge: Run; toBank: Run } {
  const top = L.strip.y + L.strip.h + 3;
  const { x, y, r } = L.dial;
  const m0 = L.modules[0];
  const m2 = L.modules[2];
  const foot = L.bank.y + L.bank.h * 0.43;
  const mirror = (p: Run): Run => p.map(([px, py]) => [390 - px, py] as const);
  const kink = m0 - 33;
  // Down each side, in behind the dial past the side banks and out again (a small dial leaves them in sight).
  const outer: Run = [[21, top], [21, kink], [50, kink + 30], [50, m2 - 10], [21, m2 + 20], [21, foot]];
  const inner: Run = [[32, top], [32, kink], [61, kink + 30], [61, m2 - 4], [32, m2 + 26], [32, foot]];
  const rails = [outer, inner];
  const drop = top + 6;
  const knee = drop + (y - r - drop) * 0.42;
  // Three feeds a side, down from the strip and in to the dial's rim.
  const feeds = [102, 115, 128].map((fx): Run => {
    const tx = fx + 26;
    const ty = y - Math.sqrt(Math.max(0, r * r - (tx - x) ** 2)) + 4;
    return [[fx, drop], [fx, knee], [tx, ty]];
  });
  const by = y + r;
  const cx = L.charge;
  const bend = by + 12 * (r / 164);
  return {
    rails: [...rails, ...rails.map(mirror)],
    feeds: [...feeds, ...feeds.map(mirror)],
    toCharge: [[159, by - 6], [159, bend], [cx.x, cx.y - cx.r - 12], [cx.x, cx.y - cx.r + 3]],
    toBank: [[235, by - 6], [235, bend], [L.bank.x + L.bank.w / 2, L.bank.y - 16], [L.bank.x + L.bank.w / 2, L.bank.y + 2]],
  };
}

/* ============================== The console, unlit (one picture a size) ============================== */

function paintField(c: Ctx, x0: number, y0: number, w: number, h: number): void {
  c.fillStyle = linear(c, 0, y0, 0, y0 + h, [[0, "#0A1420"], [0.25, "#070C16"], [0.55, "#05070E"], [0.78, "#070B15"], [1, "#0F1F30"]]);
  c.fillRect(x0, y0, w, h);
  c.fillStyle = "rgba(0,2,6,0.34)";
  for (let y = Math.floor(y0 / 2.75) * 2.75; y < y0 + h; y += 2.75) c.fillRect(x0, y, w, 1.1);
}

function paintTraces(c: Ctx, L: CbLook2, foot: number): void {
  const top = L.strip.y + L.strip.h;
  // Each one is a groove cut in the board with a thin lit line down it; where two cross, the later cuts the earlier.
  const etch = (pts: readonly (readonly [number, number])[], a = 1) => {
    c.lineJoin = "miter";
    c.lineCap = "butt";
    poly(c, pts);
    c.strokeStyle = `rgba(1,4,9,${(0.85 * a).toFixed(2)})`;
    c.lineWidth = 3.4;
    c.stroke();
    c.strokeStyle = `rgba(66,104,120,${(0.62 * a).toFixed(2)})`;
    c.lineWidth = 1.1;
    c.stroke();
  };
  const crown = L.dial.y - L.dial.r;
  const drop = crown - top;
  const low = L.dial.y + L.dial.r * 0.8;
  const c0 = L.charge.y - L.charge.r;
  const half = (right: boolean) => {
    // Behind the dial they run straight; over it they lean away to the strip, under it towards the control.
    for (let i = 0; i < 7; i++) {
      const x = 71 + i * 7;
      const bend = top + drop * (0.245 * (i - 1) - 0.08);
      const reach = bend - top;
      etch(i < 2 ? [[x, top - 2], [x, low + 40]] : i === 6 ? [[53, top - 2], [53, top + 9], [53 + (x - 53), top + 9 + x - 53], [x, low + 40]] : [[x - reach - 2, top - 2], [x, bend], [x, low + 40]]);
    }
    for (let i = 0; i < 7; i++) {
      const x = 71 + i * 7;
      const bend = c0 - 47 + (6 - i) * 13;
      if (i < 2) etch([[x, low], [x, c0 + 20]]);
      else {
        const run = right ? 50 - (6 - i) * 1.2 : 62;
        const end: (readonly [number, number])[] = [[x, low], [x, bend], [x - run, bend + run]];
        if (right) end.push([x - run, bend + run + 60]);
        etch(end);
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 10 + i * 7;
      const y = L.bank.y + L.bank.h * 0.43 + 3;
      etch(right && i < 4 ? [[x + 9, y], [x + 9, y + 4 + i * 2], [x, y + 13 + i * 2], [x, foot]] : [[x, y + 22], [x, foot]]);
      etch([[x, 0], [x, L.bezel.y + 6]]);
      etch([[27 + i * 7, L.bezel.y + L.bezel.h], [27 + i * 7, L.strip.y + 4]]);
    }
    c.strokeStyle = "rgba(104,152,166,0.9)";
    c.lineWidth = 1.1;
    for (const [x, y] of [[53, top + 9], [25, L.strip.y - 2.6]] as const) {
      c.fillStyle = "#060B12";
      c.beginPath();
      c.arc(x, y, 2, 0, TAU);
      c.fill();
      c.stroke();
    }
  };
  half(false);
  c.save();
  c.translate(390, 0);
  c.scale(-1, 1);
  half(true);
  c.restore();
}

function paintModule(c: Ctx, x: number, y: number): void {
  plate(c, { x: x - 11.4, y: y - 24, w: 22.8, h: 48 }, 4.5, "#33435A", "#131D2B", "#1C283A");
  screw(c, x, y - 16.4, 2.6);
  c.fillStyle = "#28394C";
  for (let i = 0; i < 4; i++) {
    rrect(c, x - 6.2, y - 6.2 + i * 6, 12.4, 3.2, 1.2);
    c.fill();
  }
}

function paintKnob(c: Ctx, x: number, y: number): void {
  const disc = (yy: number, r: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, yy, r, 0, TAU);
    c.fill();
  };
  disc(y + 5, 18.6, "rgba(0,0,0,0.4)");
  disc(y + 3.6, 17.6, "#03060A");
  disc(y, 17, linear(c, x - 8, y - 17, x + 8, y + 17, [[0, "#8FA9BA"], [0.25, "#3A4E5E"], [0.7, "#1E2D3A"], [1, "#86A6B8"]]));
  disc(y, 15.4, linear(c, 0, y - 15, 0, y + 15, [[0, "#101922"], [1, "#22303C"]]));
  disc(y, 12.4, "#05080D");
  // Three thin gold arcs, each with a dark tooth at its end.
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 3;
    for (const [r, w, col] of [[9.7, 3.6, "#B98B43"], [9.9, 2.2, "#EBC47C"], [10.9, 0.8, "#FFE6B0"]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, r, a - 0.8, a + 0.62);
      c.stroke();
    }
  }
  disc(y, 7.6, linear(c, 0, y - 7, 0, y + 7, [[0, "#1A2733"], [1, "#070B11"]]));
  disc(y, 6.4, "#070B11");
  screw(c, x, y, 1.9);
}

const SEGMENTS = 72;
/** One of the dial's cells, `i` from the top round. */
function cell(c: Ctx, L: CbLook2, i: number): void {
  const { x, y, r } = L.dial;
  const step = TAU / SEGMENTS;
  const a0 = -Math.PI / 2 + i * step + 0.006;
  const a1 = a0 + step - 0.018;
  const r0 = r * 0.876;
  const r1 = r * 0.936;
  c.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
  c.lineTo(x + Math.cos(a0) * r1, y + Math.sin(a0) * r1);
  c.lineTo(x + Math.cos(a1) * r1, y + Math.sin(a1) * r1);
  c.lineTo(x + Math.cos(a1) * r0, y + Math.sin(a1) * r0);
  c.closePath();
}

function paintDial(c: Ctx, L: CbLook2): void {
  const { x, y, r } = L.dial;
  const ring = (rr: number, w: number, col: string | CanvasGradient) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, rr, 0, TAU);
    c.stroke();
  };
  c.fillStyle = "rgba(0,0,0,0.72)";
  c.beginPath();
  c.arc(x, y + 5, r + 1.5, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, x, y - r, x, y + r, [[0, "#2C4252"], [0.3, "#142231"], [0.7, "#101B28"], [1, "#22344A"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  ring(r - 0.7, 1.4, linear(c, x - r, y - r, x + r, y + r, [[0, "#9DB4C2"], [0.35, "#56697A"], [0.7, "#3C4E60"], [1, "#8FA3B2"]]));
  ring(r - 4.6, 0.9, "#2F9FB4");
  ring(r - 7, 1, "rgba(3,6,10,0.8)");
  c.fillStyle = "#060B13";
  c.beginPath();
  c.arc(x, y, r * 0.948, 0, TAU);
  c.fill();
  c.beginPath();
  for (let i = 0; i < SEGMENTS; i++) cell(c, L, i);
  c.fillStyle = "#2A3A4B";
  c.fill();
  c.strokeStyle = "rgba(92,112,134,0.45)";
  c.lineWidth = 0.6;
  c.stroke();
  // The scale inside them.
  for (let i = 0; i < 144; i++) {
    const a = -Math.PI / 2 + (i / 144) * TAU;
    const major = i % 12 === 0;
    if (!major && i % 2) continue;
    const r0 = r * (major ? 0.818 : 0.832);
    c.strokeStyle = major ? "rgba(150,178,192,0.85)" : "rgba(112,140,156,0.6)";
    c.lineWidth = major ? 1.5 : 0.9;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    c.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    c.stroke();
  }
  // The channel the lightning runs in, and the black disc.
  c.fillStyle = radial(c, x, y, r * 0.66, r * 0.82, [[0, "#031A22"], [0.6, "#052C38"], [1, "#030F16"]]);
  c.beginPath();
  c.arc(x, y, r * 0.822, 0, TAU);
  c.fill();
  ring(r * 0.798, 3.2, "rgba(52,112,132,0.7)");
  c.fillStyle = radial(c, x, y, 0, r * 0.69, [[0, "#010103"], [0.62, "#020309"], [1, "#07101A"]]);
  c.beginPath();
  c.arc(x, y, r * 0.686, 0, TAU);
  c.fill();
  ring(r * 0.686, 0.9, "rgba(120,152,168,0.6)");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    screw(c, x + Math.cos(a) * r * 0.974, y + Math.sin(a) * r * 0.974, 1.9);
  }
}

function paintCoils(c: Ctx, L: CbLook2): void {
  const y0 = L.strip.y + L.strip.h + 7;
  const y1 = L.dial.y - L.dial.r + 14;
  plate(c, { x: 141, y: y0, w: 108, h: y1 - y0 + 8 }, 6, "#2A394C", "#0E1723", "#0E1723");
  c.fillStyle = "#04090F";
  rrect(c, 152, y0 + 4, 86, y1 - y0, 4);
  c.fill();
  for (const x of [168, 195, 222]) {
    c.fillStyle = "#03080D";
    rrect(c, x - 11, y0 - 6, 22, y1 - y0 + 14, 11);
    c.fill();
    rrect(c, x - 9, y0 - 3.8, 18, y1 - y0 + 12, 9);
    c.strokeStyle = linear(c, 0, y0 - 4, 0, y1, [[0, "#7C97A4"], [0.4, "#3E5C6B"], [1, "#4A6A78"]]);
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = linear(c, x - 7, 0, x + 7, 0, [[0, "#0B2836"], [0.3, "#17506A"], [0.5, "#1E6380"], [0.7, "#17506A"], [1, "#0A2430"]]);
    rrect(c, x - 6.8, y0 - 1.6, 13.6, y1 - y0 + 8, 6.6);
    c.fill();
  }
}

function paintControls(c: Ctx, L: CbLook2): void {
  const { x, y, r } = L.charge;
  const disc = (yy: number, rr: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, yy, rr, 0, TAU);
    c.fill();
  };
  // A thick puck: its side in shade under it, a lit rim, a brushed face.
  disc(y + r * 0.09, r + 2, "rgba(0,0,0,0.42)");
  disc(y + r * 0.07, r + 0.4, linear(c, x - r, 0, x + r, 0, [[0, "#0B1A22"], [0.5, "#020508"], [1, "#0D1C25"]]));
  disc(y, r, linear(c, x - r * 0.6, y - r, x + r * 0.6, y + r, [[0, "#7F99A8"], [0.25, "#3C5464"], [0.7, "#1F3340"], [1, "#54707F"]]));
  disc(y, r - 2.2, radial(c, x, y - r * 0.12, r * 0.1, r * 1.06, [[0, "#1F4252"], [0.62, "#294859"], [0.88, "#33505F"], [1, "#253C4A"]]));
  c.strokeStyle = linear(c, x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7, [[0, "#C2D8E2"], [0.3, "#62798A"], [0.6, "#33495A"], [1, "#86A2B0"]]);
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(x, y, r - 0.7, 0, TAU);
  c.stroke();
  c.strokeStyle = "rgba(2,6,10,0.55)";
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, r - 2.6, 0, TAU);
  c.stroke();
  c.strokeStyle = "rgba(70,190,208,0.6)";
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(x, y, r * 0.938, 0, TAU);
  c.stroke();
  const b = L.bank;
  c.fillStyle = "rgba(0,0,0,0.4)";
  rrect(c, b.x - 2, b.y + 1, b.w + 4, b.h + 4, 15);
  c.fill();
  // The lower lip of its housing, then the housing.
  c.fillStyle = linear(c, 0, b.y + b.h - 22, 0, b.y + b.h + 2, [[0, "#2E3F4E"], [0.72, "#5E7787"], [0.8, "#0A1118"], [1, "#3B5060"]]);
  rrect(c, b.x, b.y + 3, b.w, b.h - 1, 14);
  c.fill();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#9AAFC0"], [0.12, "#4C6070"], [0.6, "#2A3947"], [1, "#8AA2B2"]]);
  rrect(c, b.x, b.y, b.w, b.h - 4, 13.5);
  c.fill();
  c.fillStyle = "#060B12";
  rrect(c, b.x + 1.6, b.y + 1.6, b.w - 3.2, b.h - 7.2, 12.4);
  c.fill();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#1D2937"], [0.5, "#101823"], [1, "#1B2634"]]);
  rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 14, 10);
  c.fill();
}

export function paintConsole(c: Ctx, L: CbLook2, foot: number): void {
  paintField(c, 0, 0, 390, foot);
  paintTraces(c, L, foot);
  const R = runs(L);
  R.rails.forEach((p, i) => cable(c, p, 7.4, i % 2 ? "#4A5B72" : "#2C7E92", i % 2 ? "#39495F" : "#15697E"));
  for (const p of R.feeds) cable(c, p, 5.6, "#3B536B", "#1D3E58");
  paintCoils(c, L);
  cable(c, R.toCharge, 12, "#4A5F75", "#1C3950");
  cable(c, R.toBank, 12, "#4A5F75", "#1C3950");
  paintDial(c, L);
  plate(c, L.bezel, 11);
  windowIn(c, L.screen, 8);
  c.fillStyle = "#010306";
  rrect(c, L.bar.x - 3, L.bar.y - 2.6, L.bar.w + 5, L.bar.h + 5.8, 2.6);
  c.fill();
  c.strokeStyle = linear(c, 0, L.bar.y - 3, 0, L.bar.y + L.bar.h + 4, [[0, "rgba(60,78,96,0.1)"], [1, "rgba(122,146,166,0.7)"]]);
  c.lineWidth = 0.9;
  c.stroke();
  c.fillStyle = "#17212C";
  for (let i = 0; i < 29; i++) {
    const w = L.bar.w / 29;
    c.fillRect(L.bar.x + i * w, L.bar.y, w - 1.3, L.bar.h);
  }
  paintKnob(c, 40, L.knobY);
  paintKnob(c, 350, L.knobY);
  plate(c, L.strip, 9, "#4C6072", "#22313F", "#182430");
  windowIn(c, { x: L.strip.x + 7, y: L.strip.y + 5.6, w: L.strip.w - 14, h: L.strip.h - 11.6 }, 5);
  for (const x of L.lampX) paintDeadLamp(c, L, x);
}
export function paintDeadLamp(c: Ctx, L: CbLook2, x: number): void {
    c.fillStyle = linear(c, 0, L.lampY - L.lampR, 0, L.lampY + L.lampR, [[0, "#0D1620"], [1, "#1C2D3A"]]);
    c.beginPath();
    c.arc(x, L.lampY, L.lampR, 0, TAU);
    c.fill();
    c.strokeStyle = "#A9A8C2";
    c.lineWidth = 1.2;
    c.stroke();
    c.strokeStyle = "rgba(210,226,240,0.4)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.arc(x, L.lampY, L.lampR - 3, Math.PI * 1.2, Math.PI * 1.75);
    c.stroke();
}
/** What stands over the cables: the side banks and the two controls. */
export function paintFront(c: Ctx, L: CbLook2): void {
  for (const y of L.modules) for (const x of [20.4, 369.6]) paintModule(c, x, y);
  paintControls(c, L);
}

/** Where paintFront paints: the side modules in two narrow strips, then the controls across the foot. */
export function frontParts(L: CbLook2, foot: number): CbBox[] {
  const top = L.modules[0]! - 40;
  const tall = L.modules.at(-1)! + 40 - top;
  const low = Math.min(L.charge.y - L.charge.r, L.bank.y) - 24;
  return [{ x: 0, y: top, w: 44, h: tall }, { x: 346, y: top, w: 44, h: tall }, { x: 0, y: low, w: 390, h: foot - low }];
}

/* ============================== The light on it ============================== */

/** How the console is lit this frame. */
interface Power {
  /** Cyan running light, gold blaze and red fault, 0 to 1 each. */
  cyan: number;
  gold: number;
  red: number;
}

export const GOLD_CORE = "#FFFBE6";
/** On a picture of its own: what lies behind the dial, taken out (a clip round the dial slows every stroke under it). */
function cutDial(g: Ctx, L: CbLook2): void {
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  g.beginPath();
  g.arc(L.dial.x, L.dial.y, L.dial.r, 0, TAU);
  g.fill();
  g.restore();
}
function paintGoldBlaze(c: Ctx, L: CbLook2): void {
  const R = runs(L);
  c.save();
  // Their light lies over the board beside them, brightest where they run side by side.
  for (let i = 8; i > 0; i--) {
    c.strokeStyle = `rgba(255,214,128,${(0.112 * (1.45 - i / 8)).toFixed(4)})`;
    c.lineWidth = 84 * (i / 8) ** 1.7;
    for (const p of [R.rails[0]!, R.rails[2]!]) {
      poly(c, p.map(([x, y], n) => [x + (x < 195 ? 5.5 : -5.5), n ? y : y - 44] as const));
      c.stroke();
    }
  }
  for (const p of R.rails) {
    poly(c, p);
    softLight(c, [255, 212, 112], "#FFFDF0", 4, 6.5, 1.25, 7);
  }
  for (const p of R.feeds) {
    poly(c, p);
    softLight(c, [255, 206, 112], "#FFF9E2", 2.7, 4, 1.1, 5);
  }
  // The rails run in behind the dial, and under the panel and the lamps' strip.
  const lid = L.bezel.y + L.bezel.h + 1;
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  c.fillRect(-20, -20, 440, lid + 20);
  c.fillRect(L.strip.x, lid, L.strip.w, L.strip.y + L.strip.h + 2 - lid);
  c.restore();
  cutDial(c, L);
  // Where the rails end the light pools.
  const foot = L.bank.y + L.bank.h * 0.43;
  for (const x of [26.5, 363.5]) glow(c, x, foot, 40, [255, 214, 128], 0.7);
  for (const x of [40, 350]) {
    ringLight(c, x, L.knobY - 3, 14, [255, 206, 112], "#F6CF86", 1.8, 6, 0.8);
    glow(c, x, L.knobY, 32, [255, 226, 160], 0.85);
  }
  // And along the panel's foot at both ends.
  for (const x of [34, 356]) {
    c.save();
    c.translate(x, L.bezel.y + L.bezel.h - 14);
    c.scale(1, 0.26);
    glow(c, 0, 0, 56, [255, 216, 132], 0.95);
    c.restore();
  }
}

export function lights(c: Ctx, L: CbLook2, P: Power, t: number, seed: number, foot: number, unit: number): void {
  const R = runs(L);
  const y0 = L.strip.y + L.strip.h + 8;
  const y1 = L.dial.y - L.dial.r + 6;
  // All of it runs in behind the dial. The middle feed of each side and the three coils carry the running light.
  const feed = { x: 20, y: L.strip.y, w: 350, h: L.dial.y + 20 - L.strip.y };
  for (const [name, a, rgb, core, w, al, spread, mid] of [["cyan", P.cyan, CYAN, "#2FD8F2", 3.8, 0.8, 3, [10, 58, 76]], ["red", P.red, RED, "#FF4664", 3.4, 0.75, 3, [58, 12, 26]]] as const) {
    if (a <= 0.01) continue;
    c.globalAlpha = Math.min(1, a);
    stamp(c, `cb2-feed:${name}:${L.h.toFixed(1)}`, feed.x, feed.y, feed.w, feed.h, (g) => {
      g.translate(-feed.x, -feed.y);
      for (const i of [1, 4]) {
        poly(g, R.feeds[i]!);
        strokeLight(g, rgb, core, w, al, spread);
        g.strokeStyle = rgba([...mid] as Rgb, 1);
        g.lineWidth = name === "cyan" ? 1.7 : 1.6;
        g.stroke();
      }
      cutDial(g, L);
    }, unit);
  }
  c.globalAlpha = 1;
  const beat = Math.floor(t * 9);
  const paintTubes = (c: Ctx) => {
  for (const [j, x] of [168, 195, 222].entries()) {
    const rgb = P.gold > 0.5 ? GOLD : P.red > 0.5 ? RED : CYAN;
    const a = P.gold > 0.5 ? P.gold : P.red > 0.5 ? P.red * 0.25 : P.cyan;
    if (a <= 0.02) continue;
    const mid = (y0 + y1) / 2;
    const tall = y1 - y0;
    if (P.gold > 0.5) {
      for (const [w, al] of [[22, 0.1], [17, 0.18], [13.6, 0.5], [10, 0.75]] as const) {
        rrect(c, x - w / 2, y0 - w / 2 + 5, w, tall + w / 2, w / 2);
        c.fillStyle = `rgba(255,212,122,${(al * a).toFixed(3)})`;
        c.fill();
      }
      rrect(c, x - 4.6, y0, 9.2, tall + 4, 4.6);
      c.fillStyle = `rgba(255,253,240,${a.toFixed(3)})`;
      c.fill();
    } else {
      // The tube fills with light, thickest at its foot.
      rrect(c, x - 6.8, y0 - 1.6, 13.6, tall + 8, 6.6);
      c.fillStyle = linear(c, 0, y0, 0, y1, [[0, rgba(rgb, 0.12 * a)], [0.6, rgba(rgb, 0.22 * a)], [1, rgba(rgb, 0.36 * a)]]);
      c.fill();
    }
    if (P.gold <= 0.5) {
      c.save();
      c.translate(x, mid);
      c.scale(0.42, 1);
      glow(c, 0, 0, tall * 0.62, rgb, 0.3 * a);
      c.restore();
    }
    trace(c, boltPath(x + 1.5, y0 + 5, x + 1, y1 + 3, 8, seed + j * 7 + beat, 7));
    strokeLight(c, rgb, P.gold > 0.5 ? "#FFFFFF" : P.red > 0.5 ? "#FF8CA2" : "#D8FDFF", P.gold > 0.5 ? 3.4 : 2.3, a, 5);
  }
  cutDial(c, L);
  };
  const turning = (P.gold > 0 && P.gold < 1) || (P.red > 0 && P.red < 1) || P.cyan < 1;
  keepIn(c, { x: 150, y: y0 - 14, w: 90, h: y1 - y0 + 26 }, "coils", `${seed}:${beat}:${turning ? `${P.gold.toFixed(2)}:${P.red.toFixed(2)}:${P.cyan.toFixed(2)}` : ""}`, 1, unit, paintTubes);
  if (P.gold > 0) {
    c.globalAlpha = P.gold;
    stamp(c, `cb2-gold:${L.h.toFixed(1)}`, -10, 0, 410, foot, (g) => {
      g.translate(10, 0);
      paintGoldBlaze(g, L);
    }, unit);
    c.globalAlpha = 1;
  }
}

export function paintBraid(c: Ctx, L: CbLook2, t: number, a: number, live: number, unit: number): void {
  const y = L.screen.y + L.screen.h / 2 - 2;
  const f = Math.floor(t * 8);
  const ft = f / 8;
  const hot = live > 0.6;
  boltsIn(c, { x: 74, y: y - 14, w: 242, h: 28 }, "rope", `${f}:${hot}`, a, unit, (c) => {
  // A rope of close strands turning over one another, one of them always against the rest.
  const tall = clamp(L.screen.h * 0.092, 4.4, 6.4);
  c.beginPath();
  for (const [at, k] of [[0, 1], [0.55, 0.92], [1.1, 0.78], [3.5, 0.86]] as const) {
    for (let x = 80; x <= 310; x += 3) {
      const yy = y + Math.sin((x - 80) * 0.128 + at + ft * 3) * tall * k * (0.8 + 0.2 * Math.sin((x - 80) * 0.047 + at * 2));
      if (x === 80) c.moveTo(x, yy);
      else c.lineTo(x, yy);
    }
  }
  strokeLight(c, [255, 196, 92], hot ? "#FFEDB8" : "#F6D88A", 1.15, 1, hot ? 2.6 : 1.5);
  });
  if (live > 0) {
    // Lightning joins it to both terminals; a hair of it plays along the rope.
    boltsIn(c, { x: 30, y: Math.min(y, L.knobY) - 34, w: 330, h: 68 + Math.abs(y - L.knobY) }, "arcs", `${f}`, live * a, unit, (c) => {
    for (const [x0, x1, id] of [[42, 86, 31], [348, 304, 37]] as const) {
      trace(c, boltPath(x0, L.knobY, x1, y, 11, id + f, 5));
      strokeLight(c, PALE, "#FFFFFF", 1.7, 0.95, 4);
    }
    trace(c, boltPath(80, y, 310, y, 13, 43 + f, 8));
    strokeLight(c, PALE, "#FFF9E6", 0.8, 0.5, 2.4);
    for (let j = 0; j < 4; j++) {
      const x0 = 84 + 222 * hash(j, 51 + (f >> 2));
      const up = hash(j, 53 + (f >> 2)) < 0.5 ? -1 : 1;
      trace(c, boltPath(x0, y, x0 + up * 16, y + up * 20, 8, 61 + j + f, 4));
      strokeLight(c, PALE, "#F2D79A", 0.7, 0.6, 1.4);
    }
    });
  }
}

/** The dial's cells lit, the first `n` of them from the top round, with their light spilling a little either side. */
function cellsArt(c: Ctx, L: CbLook2, n: number, rgb: Rgb, fill: string): void {
  const { x, y, r } = L.dial;
  const from = -Math.PI / 2;
  const to = from + (n / SEGMENTS) * TAU;
  c.lineCap = "butt";
  for (let i = 8; i > 0; i--) {
    c.strokeStyle = rgba(rgb, 0.05);
    c.lineWidth = r * 0.06 + 20 * (i / 8) ** 1.6;
    c.beginPath();
    c.arc(x, y, r * 0.906, from - 0.004 * i, to + 0.004 * i);
    c.stroke();
  }
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < n; i++) cell(c, L, i);
  c.fill();
}

/** The same, the dial's size. */
function keep(c: Ctx, L: CbLook2, slot: string, key: string, a: number, unit: number, paint: (g: Ctx) => void): void {
  const half = L.dial.r + 30;
  (slot === "ring-gold" ? boltsIn : keepIn)(c, { x: L.dial.x - half, y: L.dial.y - half, w: half * 2, h: half * 2 }, slot, key, a, unit, paint);
}
export function paintCells(c: Ctx, L: CbLook2, share: number, gold: boolean, a: number, unit: number): void {
  const n = Math.round(clamp01(share) * SEGMENTS);
  if (n > 0) keep(c, L, gold ? "cells-gold" : "cells", `${n}`, a, unit, (g) => cellsArt(g, L, n, gold ? GOLD : CYAN, gold ? "#FFD98A" : "#22F2FF"));
}

/** The ring of lightning: calm at ×1, wilder as the multiplier climbs, striking the rim near ×6. */
function ringArt(c: Ctx, L: CbLook2, heat: number, t: number, seed: number, rgb: Rgb, core: string, low: boolean): void {
  const { x, y, r } = L.dial;
  const gold = rgb === PALE;
  const f = seed + Math.floor(t * (heat > 0.02 ? 11 : 6)) * 13;
  // It is jagged as soon as the multiplier moves off ×1, and wilder all the way up.
  const wild = heat ** 0.36;
  const wander = lerp(0.9, 7.2, wild) * (r / 164);
  const step = lerp(9, 7, wild);
  const at = r * 0.77;
  if (!gold) ringLight(c, x, y, at, rgb, rgba(rgb, 0.18), 5, r * 0.11, 0.42);
  for (let j = 0; j < 2; j++) {
    trace(c, ringPath(x, y, at + (j ? -2.4 : 1.6), wander, f + j * 71, 0, TAU, step));
    c.closePath();
    strokeLight(c, rgb, core, gold ? 1.7 : lerp(1.7, 1.6, wild), j ? 0.88 : 1, low ? 2.4 : gold ? 3 : 4);
  }
  if (heat > 0.05) {
    // Hot spots along it, then strikes across to the cells.
    const spots = low ? 4 : 7;
    for (let j = 0; j < spots; j++) {
      const ang = ((j + 0.7 * hash(seed + 5, j + Math.floor(t * 1.5) * 4)) / spots) * TAU;
      glow(c, x + Math.cos(ang) * at, y + Math.sin(ang) * at, 15, rgb, 0.5 + 0.4 * wild);
      if (!gold) glow(c, x + Math.cos(ang) * at, y + Math.sin(ang) * at, 6, [200, 252, 255], 0.55);
    }
    const n = Math.round(heat * 6);
    for (let j = 0; j < n; j++) {
      const ang = hash(seed + 9, j * 3 + Math.floor(t * 5) * 11) * TAU;
      const out = ang + 0.26 * (hash(j, 5) - 0.5);
      trace(c, boltPath(x + Math.cos(ang) * at, y + Math.sin(ang) * at, x + Math.cos(out) * r * 0.945, y + Math.sin(out) * r * 0.945, 9, f + j, 5));
      strokeLight(c, rgb, "#FFFFFF", 1.7, 0.95, 5);
    }
  }
}

/** One of the two screen-size pictures (the console, what stands in front of the lights). */
export function sheet(c: Ctx, key: string, foot: number, paint: (g: Ctx) => void, ratio: number, parts?: readonly CbBox[]): void {
  const art = sprite(key, 390, foot, paint, ratio);
  if (art && typeof c.drawImage === "function") lay(c, art, 0, 0, ratio, parts);
  else paint(c);
}

/** The ring jumps 6 to 17 times a second, so most frames find it painted. */
export function paintRing(c: Ctx, L: CbLook2, heatNow: number, t: number, seed: number, rgb: Rgb, core: string, a: number, low: boolean, unit: number): void {
  const heat = Math.ceil(heatNow * 40) / 40;
  const beat = heat > 0.05 ? `${Math.floor(t * 11)}:${Math.floor(t * 5)}:${Math.floor(t * 1.5)}` : Math.floor(t * (heat > 0.02 ? 11 : 6));
  keep(c, L, rgb === PALE ? "ring-gold" : "ring", `${seed}:${heat}:${beat}:${low}`, a, unit, (g) => ringArt(g, L, heat, t, seed, rgb, core, low));
}

export function paintLamps(c: Ctx, L: CbLook2, n: number, rgb: Rgb, core: string, a: number): void {
  if (n <= 0 || a <= 0) return;
  c.save();
  c.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const x = L.lampX[i]!;
    glow(c, x, L.lampY, L.lampR * 3.1, rgb === GOLD ? [226, 184, 104] : rgb, rgb === GOLD ? 0.7 : 0.95);
    // A clear glass ring, a dark seat, then the lit lens.
    c.fillStyle = rgb === GOLD ? "#54492F" : "#4A0A18";
    c.beginPath();
    c.arc(x, L.lampY, L.lampR, 0, TAU);
    c.fill();
    c.fillStyle = radial(c, x, L.lampY, L.lampR * 0.2, L.lampR, rgb === GOLD ? [[0, "#FFFFFF"], [0.45, "#FFE6AC"], [1, "#D9A95C"]] : [[0, core], [0.36, rgba(rgb, 1)], [1, rgba(rgb, 0.94)]]);
    c.beginPath();
    c.arc(x, L.lampY, L.lampR - 3, 0, TAU);
    c.fill();
    glow(c, x, L.lampY, L.lampR * (rgb === GOLD ? 0.66 : 0.8), rgb === GOLD ? [255, 255, 255] : [255, 150, 170], 0.9);
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    c.arc(x, L.lampY, L.lampR * (rgb === GOLD ? 0.42 : 0.38), 0, TAU);
    c.fill();
    if (rgb !== GOLD) {
      c.strokeStyle = "rgba(255,190,204,0.6)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(x, L.lampY, L.lampR - 4.2, Math.PI * 1.18, Math.PI * 1.82);
      c.stroke();
    }
    c.strokeStyle = rgb === GOLD ? "#FFFFFF" : "rgba(255,226,232,0.95)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(x, L.lampY, L.lampR, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** The chevrons either side: pointing in for a real surge, out for a false alarm. The same strokes but for their points. */
export function paintChevrons(c: Ctx, L: CbLook2, inward: boolean, a: number, t: number): void {
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "miter";
  const h = L.lampR * 0.6;
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = 195 + side * (107 + j * 10.2);
      const dir = inward ? -side : side;
      const beat = 0.88 + 0.12 * Math.sin(t * 7 - j * 0.9);
      c.globalAlpha = a * beat;
      for (const [w, col] of [[10, "rgba(255,40,74,0.13)"], [6.4, "rgba(255,40,74,0.32)"], [3.2, "#FF5F78"]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x - dir * h * 0.42, L.lampY - h);
        c.lineTo(x + dir * h * 0.42, L.lampY);
        c.lineTo(x - dir * h * 0.42, L.lampY + h);
        c.stroke();
      }
    }
  }
  c.restore();
}

interface Pad {
  /** 0 dark to 1 lit. */
  lit: number;
  gold: number;
  press: number;
  /** The run is over: 0 to 1. */
  out: number;
}
function chargeLit(c: Ctx, x: number, y: number, r: number, gold: number): void {
  const h = c.createRadialGradient(x, y, r * 0.98, x, y, r * 1.42);
  const halo = mix([40, 190, 220], [255, 206, 120], gold);
  for (const [at, k] of [[0, 0.36], [0.2, 0.2], [0.5, 0.08], [1, 0]] as const) h.addColorStop(at, rgba(halo, k * (1 - 0.35 * gold)));
  c.fillStyle = h;
  c.beginPath();
  c.arc(x, y, r * 1.42, 0, TAU);
  c.arc(x, y, r, 0, TAU, true);
  c.fill();
  const face = mix([50, 172, 206], [176, 166, 116], gold);
  const edge = mix([62, 118, 138], [104, 126, 126], gold);
  c.fillStyle = radial(c, x, y + r * 0.06, r * 0.06, r * 0.96, [[0, rgba(face, 0.88)], [0.34, rgba(face, 0.6)], [0.62, rgba(mix(face, edge, 0.6), 0.44)], [1, rgba(edge, 0.3)]]);
  c.beginPath();
  c.arc(x, y, r * 0.965, 0, TAU);
  c.fill();
}
export function paintCharge(c: Ctx, L: CbLook2, pad: Pad, ring: number, mark: { lit: number; hit: number; miss: number; band?: { out: number; in: number } | null; follow?: number | null; groove?: number }, unit: number): void {
  const { x, y, r } = L.charge;
  const gold = pad.gold;
  const rgb = mix(CYAN, GOLD, gold);
  const lamp = lerp(0.24, 1, pad.lit);
  c.save();
  if (pad.press > 0) {
    c.translate(x, y);
    c.scale(1 - 0.025 * pad.press, 1 - 0.025 * pad.press);
    c.translate(-x, -y);
  }
  // Its light on the board round it, and its face lit from under the mark: a picture a colour.
  for (const [g2, a] of [[0, lamp * (1 - gold)], [1, lamp * gold]] as const) {
    if (a <= 0.01) continue;
    c.globalAlpha = a;
    const half = r * 1.43;
    stamp(c, `cb2-charge:${g2}:${r.toFixed(1)}`, x - half, y - half, half * 2, half * 2, (g) => {
      g.translate(half - x, half - y);
      chargeLit(g, x, y, r, g2);
    }, unit);
  }
  c.globalAlpha = 1;
  if (pad.lit < 0.35) {
    c.fillStyle = rgba([3, 6, 11], 0.52 * (1 - pad.lit / 0.35));
    c.beginPath();
    c.arc(x, y, r * 0.965, 0, TAU);
    c.fill();
  }
  if (mark.hit > 0) glow(c, x, y, r * 0.8, [255, 240, 190], 0.8 * mark.hit);
  if (mark.band) {
    // The window itself: a gold band as wide as a good press is.
    const gold2 = mark.groove ?? 0;
    c.strokeStyle = rgba([255, 214, 110], (0.4 + 0.2 * mark.hit + 0.12 * gold2) * lerp(0.35, 1, pad.lit) * mark.lit);
    c.lineWidth = r * (mark.band.out - mark.band.in);
    c.beginPath();
    c.arc(x, y, (r * (mark.band.out + mark.band.in)) / 2, 0, TAU);
    c.stroke();
    if (gold2 > 0) glow(c, x, y, r * 0.62, [255, 214, 110], 0.4 * gold2);
  }
  // The mark, then the ring that closes on it.
  const missed = mark.miss > 0;
  ringLight(c, x, y, r * 0.49, missed ? RED : mix([248, 224, 112], [255, 206, 98], gold), missed ? "#FF9AAA" : "#FFFDEB", 2.7 + 1.8 * mark.hit, 6.5 + 4 * mark.hit, lerp(0.42, 1, pad.lit) * mark.lit);
  const dim = pad.lit < 0.5;
  ringLight(c, x, y, r * ring, dim && gold > 0.5 ? PALE : rgb, dim ? (gold > 0.5 ? "#FFF6DC" : rgba(rgb, 1)) : gold > 0.5 ? "#FFFFFA" : "#F6FFFF", 3.7, 13, lerp(gold > 0.5 ? 0.75 : 0.7, 1, pad.lit));
  if (mark.follow != null) ringLight(c, x, y, r * mark.follow, rgb, "#F6FFFF", 2.4, 8, 0.45);
  if (pad.out > 0) {
    c.fillStyle = linear(c, 0, y - r, 0, y + r, [[0, "rgba(3,6,11,0)"], [0.3, rgba([3, 6, 11], 0.22 * pad.out)], [1, rgba([3, 6, 11], 0.68 * pad.out)]]);
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  const ink = pad.lit > 0.5 ? "#FFFFFF" : "rgba(255,255,255,0.56)";
  boltMark(c, x + 0.5, y - r * 0.07, r * 0.35);
  c.fillStyle = "rgba(4,28,38,0.4)";
  c.fill();
  boltMark(c, x, y - r * 0.09, r * 0.35);
  c.fillStyle = ink;
  c.fill();
  const size = clamp(r * 0.177, 13, 16);
  words(c, "Charge", x, y + r * 0.22 + 1, size, "rgba(4,28,38,0.45)", 700);
  words(c, "Charge", x, y + r * 0.22, size, ink, 700);
  c.restore();
}

/** Bank, lit: its white (or gold) edge light inside and out. Painted once a colour and kept. */
function bankLit(c: Ctx, b: CbBox, gold: boolean): void {
  const rgb: Rgb = gold ? [255, 208, 110] : [176, 226, 255];
  const x = b.x + b.w / 2;
  const y = b.y + b.h / 2 - 2;
  const inset = (d: number, r: number) => rrect(c, b.x + d, b.y + d, b.w - d * 2, b.h - 4 - d * 2, r);
  // Out over the board, not over its own housing.
  c.save();
  c.beginPath();
  c.rect(b.x - 60, b.y - 60, b.w + 120, b.h + 120);
  rrectOn(c, b.x, b.y, b.w, b.h, 13.5);
  c.clip("evenodd");
  for (let i = 9; i > 0; i--) {
    const k = i / 9;
    inset(2, 12);
    c.strokeStyle = rgba(rgb, (gold ? 0.078 : 0.096) * (1.4 - k));
    c.lineWidth = 6 + 62 * k ** 1.7;
    c.stroke();
  }
  c.restore();
  inset(5, 10);
  c.fillStyle = radial(c, x, y, b.w * 0.06, b.w * 0.66, gold ? [[0, "#7F765A"], [0.5, "#625D4C"], [1, "#8D8158"]] : [[0, "#6B8492"], [0.55, "#546A79"], [1, "#748D9C"]]);
  c.fill();
  c.save();
  inset(5, 10);
  c.clip();
  for (let i = 8; i > 0; i--) {
    const k = i / 8;
    inset(7.2, 8);
    c.strokeStyle = rgba(gold ? [255, 222, 134] : [226, 246, 255], 0.22 * (1.45 - k));
    c.lineWidth = 6 + 17 * k ** 1.5;
    c.stroke();
  }
  inset(8.2, 7.4);
  c.strokeStyle = gold ? "rgba(255,232,150,0.95)" : "rgba(238,251,255,0.95)";
  c.lineWidth = 4;
  c.stroke();
  c.restore();
  inset(5.6, 9.6);
  c.strokeStyle = gold ? "rgba(120,88,34,0.75)" : "rgba(70,112,134,0.75)";
  c.lineWidth = 1;
  c.stroke();
  inset(3.6, 11.2);
  softLight(c, rgb, gold ? "#FFF3BC" : "#FFFFFF", 1.9, 3.4, 0.9, 5);
}
/** `rrect`'s outline added to the path already begun (rrect starts its own). */
function rrectOn(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function paintBank(c: Ctx, L: CbLook2, pad: Pad, unit: number): void {
  const b = L.bank;
  const x = b.x + b.w / 2;
  const y = b.y + b.h / 2 - 1;
  c.save();
  if (pad.press > 0) {
    c.translate(x, y);
    c.scale(1 - 0.03 * pad.press, 1 - 0.03 * pad.press);
    c.translate(-x, -y);
  }
  // Out: a dark face in fine borders, gold or steel.
  if (pad.lit < 0.98) {
    const line = pad.gold > 0.5 ? "228,180,98" : "196,212,224";
    rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 14, 10);
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, pad.gold > 0.5 ? "#1A140A" : "#10151C"], [0.4, "#07090D"], [1, "#070A0F"]]);
    c.fill();
    for (const [d, r, a, w] of [[3.6, 11.2, 0.75, 1.5], [8, 8, 0.5, 1.1], [10.6, 6, 0.26, 1]] as const) {
      rrect(c, b.x + d, b.y + d, b.w - d * 2, b.h - 4 - d * 2, r);
      if (pad.gold > 0.5) softLight(c, [255, 176, 64], `rgba(${line},${a})`, w, 3.6, 0.42 * a, 4);
      else {
        c.strokeStyle = `rgba(${line},${a})`;
        c.lineWidth = w;
        c.stroke();
      }
    }
  }
  for (const [gold, a] of [[false, pad.lit * (1 - pad.gold)], [true, pad.lit * pad.gold]] as const) {
    if (a <= 0.01) continue;
    c.globalAlpha = a;
    stamp(c, `cb2-bank:${gold}:${b.w.toFixed(1)}:${b.h.toFixed(1)}`, b.x - 40, b.y - 40, b.w + 80, b.h + 80, (g) => {
      g.translate(40 - b.x, 40 - b.y);
      bankLit(g, b, gold);
    }, unit);
  }
  const s = b.w / 118;
  c.globalAlpha = lerp(0.5, 1, pad.lit);
  if (pad.lit > 0.02) glow(c, x, y - 6 * s, 30 * s, [150, 240, 250], 0.28 * pad.lit * (1 - 0.6 * pad.gold));
  c.fillStyle = "#A9F6FB";
  c.beginPath();
  c.moveTo(x, y - 27 * s);
  c.lineTo(x + 14 * s, y - 12 * s);
  c.lineTo(x + 5 * s, y - 12 * s);
  c.lineTo(x + 5 * s, y - 3.4 * s);
  c.lineTo(x - 5 * s, y - 3.4 * s);
  c.lineTo(x - 5 * s, y - 12 * s);
  c.lineTo(x - 14 * s, y - 12 * s);
  c.closePath();
  c.fill();
  rrect(c, x - 16 * s, y + 0.4 * s, 32 * s, 4.2 * s, 2);
  c.fill();
  const size = clamp(16 * s, 14, 17);
  words(c, "Bank", x, y + 22 * s, size, "rgba(8,18,26,0.5)", 700);
  words(c, "Bank", x, y + 21 * s, size, "#FFFFFF", 700);
  c.restore();
}

/* ============================== The finishes ============================== */

/** Won at 150 and up (Joe, 24 Dec 2026: a score-only game); lost to the last surge that took anything, else to the clock. */
export function chargebankOutcome(s: CbState): "win" | "surge" | "time" {
  if ((isCb4(s) ? chargebank4Score(s) : chargebank2Score(s)) >= WIN_SCORE) return "win";
  return s.wipes > 0 || s.lostEnd > 0 ? "surge" : "time";
}
export function chargebank2HoldMs(s: CbState): number {
  if (!s.ended) return 0;
  return chargebankOutcome(s) === "win" ? CB_FINISH_WIN_MS : CB_FINISH_LOSS_MS;
}

/** How far through its finish an ended run is, 0 to 1. */
export function finishProgress(c: Ctx, s: CbState, still: boolean): number {
  const end = roundEndNow("chargebank");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  if (still) return 1;
  return clamp01(finishPlaqueAge(c, ((s.seed ^ s.banked) >>> 0) + 7) / chargebank2HoldMs(s));
}

export function winFinish(c: Ctx, L: CbLook2, p: number, t: number, low: boolean, unit: number): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 8) * 17;
  // Lightning wound round the disc, thinning as it settles.
  // The disc fills with a deep teal.
  const into = span(p, 0.02, 0.14);
  c.fillStyle = radial(c, x, y, 0, r * 0.686, [[0, rgba([10, 34, 44], 0.92 * into)], [0.7, rgba([8, 28, 38], 0.92 * into)], [1, rgba([7, 40, 52], 0.92 * into)]]);
  c.beginPath();
  c.arc(x, y, r * 0.68, 0, TAU);
  c.fill();
  const wind = lerp(0.95, 0.32, span(p, 0.7, 0.92)) * span(p, 0.03, 0.14);
  const tw = Math.floor(t * 8) / 8;
  const near = r * 0.76;
  boltsIn(c, { x: x - near, y: y - near, w: near * 2, h: near * 2 }, "threads", `${f}:${low}`, wind, unit, (c) => {
  for (let j = 0; j < (low ? 3 : 5); j++) {
    c.save();
    c.translate(x, y);
    c.rotate(j * 1.27 + tw * 0.25);
    c.scale(1, [0.96, 0.56, 0.34, 0.78, 0.46][j]!);
    // Each thread is a loose loop of its own, swung out and in as it goes round, with lightning's crackle on it.
    const loop: [number, number][] = [];
    for (let i = 0; i < 52; i++) {
      const a = (i / 52) * TAU;
      const rr = r * (0.6 + 0.07 * Math.sin(a * 2 + j * 2.1 + tw * 0.4) + 0.05 * Math.sin(a * 3 + j * 4.3)) + (hash(f + j * 9, i) - 0.5) * 9;
      loop.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    trace(c, loop);
    c.closePath();
    c.restore();
    strokeLight(c, [255, 214, 130], "#FFEBB8", 0.95, 1, low ? 1 : 2);
  }
  });
  // It opens as a burst of light, and the mark comes out of it.
  const burst = pulse(p, 0.015, 0.05, 0.08, 0.17);
  if (burst > 0) {
    glow(c, x, y, r * 0.6, PALE, 0.8 * burst);
    rays(c, x, y, low ? 14 : 30, r * 0.02, r * lerp(0.2, 0.46, span(p, 0.015, 0.12)), 3, PALE, "#FFFBEA", burst);
  }
  if (p > 0.02 && p < 0.3) shards(c, x, y, low ? 14 : 30, r * 0.95, span(p, 0.03, 0.3), 5, ["#FFF4C8", "#FFD877", "#FFFFFF"], 0.9);
  // Down to both controls, then up to the panel's terminals.
  const down = pulse(p, 0.05, 0.12, 0.28, 0.4) + 0.62 * pulse(p, 0.52, 0.6, 0.78, 0.88);
  const b = L.bank;
  if (down > 0) {
    boltsIn(c, { x: 20, y: y + r * 0.62, w: 350, h: L.bank.y + L.bank.h - y - r * 0.62 }, "down", `${Math.floor(t * 7)}:${low}`, down, unit, (c) => {
    for (const [x1, y1, sx, id] of [[L.charge.x, L.charge.y, x - r * 0.56, 1], [b.x + b.w / 2, b.y + b.h / 2, x + r * 0.56, 2]] as const) {
      trace(c, boltPath(sx, y + r * 0.7, x1, y1, 34, 40 + id + Math.floor(t * 7) * 3, 6));
      strokeLight(c, [255, 218, 140], "#FFFFFF", 2.9, 1, 8);
      if (!low) {
        trace(c, boltPath(sx + (x1 - sx) * 0.4, y + r * 0.9, x1 + (sx < x ? 34 : -30), y1 - 40, 22, 47 + id + Math.floor(t * 7) * 3, 7));
        strokeLight(c, PALE, "#FFF0C4", 0.9, 0.6, 2);
      }
    }
    });
  }
  const up = pulse(p, 0.22, 0.32, 0.78, 0.9);
  if (up > 0) {
    boltsIn(c, { x: 4, y: L.bezel.y, w: 382, h: y - r * 0.6 - L.bezel.y }, "up", `${Math.floor(t * 7)}:${low}`, up, unit, (c) => {
    for (const side of [-1, 1]) {
      const tx = 195 + side * 155;
      trace(c, boltPath(x + side * r * 0.34, y - r * 0.7, tx, L.knobY, 46, 60 + side + Math.floor(t * 7) * 5, 6));
      strokeLight(c, [255, 218, 140], "#FFFFFF", 3.3, 1, 9);
      if (!low) {
        trace(c, boltPath(x + side * r * 0.42, y - r * 0.68, tx - side * 6, L.knobY + 10, 60, 80 + side + Math.floor(t * 9) * 5, 8));
        strokeLight(c, PALE, "#FFF0C4", 0.9, 0.7, 2);
      }
    }
    });
  }
  // Two stars climb the side rails and meet over the panel.
  const climb = span(p, 0.2, 0.63);
  if (climb > 0) {
    // Each leaves its line up the console's edge.
    const top = Math.max(L.bezel.y + L.bezel.h - 8, lerp(L.charge.y - 30, L.knobY, easeInOut(climb)));
    for (const xx of [15.5, 374.5]) {
      c.fillStyle = linear(c, 0, top, 0, L.charge.y, [[0, "rgba(255,236,190,0.75)"], [0.8, "rgba(255,226,160,0.8)"], [1, "rgba(255,222,150,0.3)"]]);
      c.fillRect(xx - 0.8, top, 1.6, L.charge.y - top);
    }
  }
  if (climb > 0 && climb < 1) {
    const yy = lerp(L.charge.y - 30, L.knobY, easeInOut(climb));
    for (const xx of [16, 374]) {
      glow(c, xx, yy, 54, GOLD, 0.95);
      glow(c, xx, yy, 20, [255, 250, 232], 1);
      flare(c, xx, yy, 36, 12, 7, "#FFFDF0", 1);
      flare(c, xx, yy, 13, 46, 9, "#FFFDF0", 1);
    }
  }
  const star = pulse(p, 0.52, 0.61, 0.76, 0.88);
  if (star > 0) {
    const sy = L.knobY;
    glow(c, 195, sy, 86, GOLD, star);
    glow(c, 195, sy, 40, [255, 246, 220], star);
    rays(c, 195, sy, low ? 12 : 26, 24, 74, 9, PALE, "#FFF6D6", star * 0.9);
    glow(c, 195, sy, 26, [255, 255, 255], star);
    flare(c, 195, sy, 186, 9, 8, "#FFFFFF", star);
    flare(c, 195, sy, 21, 98, 20, "#FFFFFF", star);
    for (const xx of [16, 374]) {
      glow(c, xx, sy, 40, GOLD, star);
      flare(c, xx, sy, 24, 8, 6, "#FFFDF0", star);
      flare(c, xx, sy, 9, 50, 9, "#FFFDF0", star);
    }
    shards(c, 195, sy, low ? 14 : 40, 150, span(p, 0.54, 0.82), 21, ["#FFF6D0", "#FFD36B"], 0.9);
  }
  // The mark itself: thrown in, over its size, then steady.
  const inn = span(p, 0.06, 0.2);
  if (inn > 0) {
    const over = 1 + 0.42 * pulse(p, 0.14, 0.32, 0.36, 0.58);
    c.save();
    c.translate(x, y);
    c.rotate(lerp(0.42, 0, easeOut(span(p, 0.08, 0.36))));
    const size = r * 0.86 * easeOut(inn) * over;
    glow(c, 0, 0, size * 0.66, [255, 230, 170], 0.75);
    // Painted once with its soft edge light, then sized.
    const full = r * 1.24;
    c.scale(size / full, size / full);
    drawSprite(c, `cb2-mark:${r.toFixed(1)}`, -full * 0.62, -full * 0.62, full * 1.24, full * 1.24, (g) => {
      g.translate(full * 0.62, full * 0.62);
      boltMark(g, 0, 0, full);
      softLight(g, [255, 232, 170], "#FFFBEA", 2.4, 15, 1.1, 10);
      g.fillStyle = "#FFFEF6";
      g.fill();
    });
    c.restore();
  }
}

/** Fine straight rays out from a point, no two the same length. */
export function rays(c: Ctx, x: number, y: number, n: number, r0: number, r1: number, seed: number, rgb: Rgb, core: string, a: number): void {
  if (a <= 0.01) return;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const ang = ((i + 0.7 * hash(seed, i)) / n) * TAU;
    const out = lerp(r0, r1, 0.35 + 0.65 * hash(seed + 3, i));
    const from = lerp(r0, out, 0.5 * hash(seed + 6, i));
    c.moveTo(x + Math.cos(ang) * from, y + Math.sin(ang) * from);
    c.lineTo(x + Math.cos(ang) * out, y + Math.sin(ang) * out);
  }
  strokeLight(c, rgb, core, 1.3, a, 2.4);
}

/** The dial while a surge runs through it: its cells' line broken and red, its steel dark, red where the surge comes in. */
export function paintFault(c: Ctx, L: CbLook2): void {
  const { x, y, r } = L.dial;
  const ring = (at: number, w: number, col: string) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, at, 0, TAU);
    c.stroke();
  };
  c.fillStyle = radial(c, x, y, r * 0.66, r * 0.87, [[0, "rgba(20,6,14,0.95)"], [0.7, "rgba(26,8,18,0.92)"], [1, "rgba(16,8,14,0)"]]);
  c.beginPath();
  c.arc(x, y, r * 0.87, 0, TAU);
  c.arc(x, y, r * 0.66, 0, TAU, true);
  c.fill();
  ring(r * 0.806, 3, "rgba(70,96,116,0.85)");
  ring(r * 0.778, 1.8, "rgba(196,44,76,0.75)");
  ring(r * 0.972, 1.2, "rgba(226,58,86,0.8)");
  // The disc, dark with a little of the sky's blue in it.
  c.fillStyle = linear(c, 0, y - r * 0.68, 0, y + r * 0.68, [[0, "#071420"], [0.45, "#070A14"], [1, "#0B101A"]]);
  c.beginPath();
  c.arc(x, y, r * 0.684, 0, TAU);
  c.fill();
  ring(r * 0.686, 0.9, "rgba(120,152,168,0.6)");
  c.save();
  c.beginPath();
  c.arc(x, y, r * 0.95, 0, TAU);
  c.clip();
  for (const side of [-1, 1]) {
    glow(c, x + side * r * 0.62, y - r * 0.44, r * 0.52, [214, 20, 62], 0.85);
    glow(c, x + side * r * 0.62, y - r * 0.44, r * 0.2, [255, 50, 96], 0.8);
  }
  c.restore();
  dash(c, [r * 0.062, r * 0.026]);
  c.beginPath();
  c.arc(x, y, r * 0.9, 0, TAU);
  c.lineCap = "butt";
  for (const [w, col] of [[9, "rgba(255,50,84,0.14)"], [6, "rgba(255,50,84,0.24)"], [3.4, "#FF4260"]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  dash(c, []);
}
/** The total's cells, lit: warm light all round them, then the cells. */
export function paintBar(c: Ctx, L: CbLook2, n: number): void {
  const w = L.bar.w / 29;
  const { x, y, h } = L.bar;
  for (let i = 9; i > 0; i--) {
    const d = 13 * (i / 9) ** 1.5;
    c.fillStyle = "rgba(255,186,60,0.045)";
    rrect(c, x - d, y - d, n * w - 1.3 + d * 2, h + d * 2, d + 1);
    c.fill();
  }
  c.fillStyle = linear(c, 0, y, 0, y + h, [[0, "#FFFCC4"], [0.5, "#FFF08A"], [1, "#F6DC6C"]]);
  for (let i = 0; i < n; i++) c.fillRect(x + i * w, y, w - 1.3, h);
}

/** The surge coming down off the two outer lamps into the dial. */
function strikeDown(c: Ctx, L: CbLook2, t: number, a: number, thick: number, low: boolean): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 8) * 7;
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? L.lampX[0] + 2 : L.lampX[2] - 2;
    const kx = x + side * r * 0.32;
    const ky = y - r * 0.72;
    // In off the lamp, down through the coils, over the cells and out along the disc.
    const down = boltPath(x0, L.lampY + 1, kx, ky, 26, 11 + side + f, 4);
    const over = boltPath(kx, ky, x + side * r * 0.62, y - r * 0.44, 15, 17 + side + f, 4);
    trace(c, [...down, ...over.slice(1)]);
    strokeLight(c, [255, 40, 96], "#FFF4F7", thick * 1.2, a, 8);
    // A second one swings wide of it, over the housing's shoulder.
    trace(c, [...boltPath(x0 - side * 2, L.lampY + 2, x + side * r * 0.58, y - r * 0.86, 30, 51 + side + f, 5), ...boltPath(x + side * r * 0.58, y - r * 0.86, x + side * r * 0.74, y - r * 0.12, 14, 57 + side + f, 5).slice(1)]);
    strokeLight(c, [255, 44, 110], "#FFB8D0", thick * 0.75, a * 0.9, 6);
    if (!low) {
      const mid = down[Math.floor(down.length * 0.45)]!;
      trace(c, boltPath(mid[0], mid[1], x + side * r * 0.08, y - r * 0.62, 18, 31 + side + f, 5));
      strokeLight(c, RED, "#FFC4D2", thick * 0.5, a * 0.85, 4);
      trace(c, boltPath(x + side * r * 0.86, y - r * 0.36, x + side * r * 0.74, y + r * 0.02, 12, 41 + side + f, 5));
      strokeLight(c, RED, "#FFD6E0", thick * 0.5, a * 0.85, 4);
    }
  }
}
/** Arcs crawling round the housing's shoulders. */
function shoulders(c: Ctx, L: CbLook2, t: number, a: number): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 7) * 3;
  for (const [i, mid] of [-2.36, -0.78, 0.78, 2.36].entries()) {
    trace(c, ringPath(x, y, r * 1.05, 2.4, 70 + i + f, mid - 0.5, mid + 0.5, 3.6));
    strokeLight(c, RED, "#FF93A6", 2.6, a, 6);
  }
}

/** Both, on one picture between their jumps. */
export function strike(c: Ctx, L: CbLook2, t: number, a: number, thick: number, low: boolean, unit: number): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 8);
  const top = L.lampY - 12;
  boltsIn(c, { x: x - r * 1.05 - 18, y: top, w: r * 2.1 + 36, h: y + r * 1.05 + 14 - top }, "strike", `${f}:${thick}:${low}`, a, unit, (g) => {
    strikeDown(g, L, f / 8 + 0.01, 1, thick, low);
    shoulders(g, L, f / 8 + 0.01, 1);
  });
}

export function lossFinish(c: Ctx, L: CbLook2, cause: "surge" | "time", p: number, t: number, low: boolean, unit: number): void {
  const { x, y, r } = L.dial;
  const on = span(p, 0.02, 0.1);
  const fade = lerp(1, 0.3, span(p, 0.56, 0.9));
  // Red floods the channel, thick with lightning, then drains.
  const flood = pulse(p, 0.02, 0.09, 0.34, 0.8);
  if (flood > 0.01) {
    c.save();
    c.globalAlpha = (cause === "surge" ? 1 : 0.65) * flood;
    stamp(c, `cb2-flood:${r.toFixed(1)}`, x - r, y - r, r * 2, r * 2, (g) => {
      g.translate(r - x, r - y);
      ringLight(g, x, y, r * 0.79, [232, 22, 66], "rgba(255,80,120,0.5)", 3, r * 0.19, 0.62);
    }, unit);
    c.restore();
  }
  const tangle = cause === "surge" ? pulse(p, 0.02, 0.09, 0.26, 0.46) : 0;
  if (tangle > 0) {
    const beat = Math.floor(t * 11);
    const far = r * 0.9;
    boltsIn(c, { x: x - far, y: y - far, w: far * 2, h: far * 2 }, "ring-fault", `${beat}:${low}`, tangle, unit, (g) => {
      for (let j = 0; j < (low ? 2 : 4); j++) {
        trace(g, ringPath(x, y, r * (0.7 + 0.045 * j), 5.4, 300 + j * 17 + beat, 0, TAU, 7));
        g.closePath();
        strokeLight(g, [255, 40, 96], j % 2 ? "#FF86A8" : "#FFC2D4", j % 2 ? 1.1 : 1.6, 0.9, 5);
      }
    });
  }
  strike(c, L, p > 0.86 ? 0 : t, on * fade, p < 0.62 ? 2.8 : 2, low, unit);
  // Through the dial and out of both controls.
  const out = pulse(p, 0.2, 0.32, 0.62, 0.84);
  if (out > 0) {
    const b = L.bank;
    const lead = Math.ceil(span(p, 0.2, 0.36) * 8) / 8;
    const knee = Math.round(span(p, 0.5, 0.62) * 4) / 4;
    const beat = Math.floor(t * 7);
    boltsIn(c, { x: 14, y: y - r * 0.6, w: 362, h: b.y + b.h - y + r * 0.6 }, "out", `${beat}:${lead}:${knee}`, out, unit, (g) => {
      for (const [x1, y1, side] of [[L.charge.x + 18, L.charge.y - 14, -1], [b.x + b.w / 2, b.y + b.h * 0.36, 1]] as const) {
        trace(g, boltPath(x + side * r * 0.74, lerp(y - r * 0.4, y, knee), x1, y1, 44, 90 + side + beat * 3, 6), 0, lead);
        strokeLight(g, [255, 44, 104], "#FFE6EE", 3.1, 1, 9);
      }
    });
  }
  if (cause === "surge") {
    // What was held is torn out: rings of lightning run in, then the star breaks.
    for (let j = 0; j < 4; j++) {
      const k = span(p, 0.1 + j * 0.07, 0.42 + j * 0.05);
      if (k <= 0 || k >= 1) continue;
      trace(c, ringPath(x, y, lerp(r * 0.7, r * 0.12, easeInOut(k)), 4, 120 + j + Math.floor(t * 9), 0, TAU, 8));
      c.closePath();
      strokeLight(c, [255, 40, 96], "#FF6E98", 1.4, Math.min(1, k * 5, (1 - k) * 3), 4);
    }
    const star = pulse(p, 0.14, 0.32, 0.62, 0.8);
    if (star > 0) {
      const hot = pulse(p, 0.32, 0.4, 0.5, 0.6);
      const core = rgba(mix([255, 52, 100], [255, 168, 240], hot), 1);
      glow(c, x, y, r * 0.62, [255, 40, 100], star * 0.8);
      const go = pulse(p, 0.42, 0.5, 0.52, 0.66);
      if (go > 0) rays(c, x, y, low ? 18 : 44, r * 0.12, r * lerp(0.4, 0.86, span(p, 0.42, 0.62)), 61, [255, 40, 90], "#FF7FA0", go);
      flare(c, x, y, r * 0.68, 5, 5, core, star);
      flare(c, x, y, r * 0.085, r * 0.62, 17, core, star);
      glow(c, x, y, 24, [255, 190, 235], star * (0.4 + 0.6 * hot));
      c.fillStyle = `rgba(255,255,255,${(star * (0.55 + 0.45 * hot)).toFixed(3)})`;
      c.beginPath();
      c.arc(x, y, 5.6, 0, TAU);
      c.fill();
    }
    shards(c, x, y, low ? 18 : 46, r * 1.25, span(p, 0.46, 0.72), 15, ["#FF4F78", "#FF86A2", "#FF2A5C"], 1.2);
  } else {
    // The clock's line across the disc: its last beats, then it breaks.
    const line = pulse(p, 0.18, 0.32, 0.6, 0.76);
    if (line > 0) {
      const f = Math.floor(t * 9);
      const knots = 7;
      const at = (i: number) => (i === 0 || i === knots ? 0 : (hash(i, f) - 0.5) * 2 * r * 0.1);
      const pts: [number, number][] = [];
      for (let i = 0; i < knots; i++) {
        const xa = lerp(x - r * 0.67, x + r * 0.67, i / knots);
        const xb = lerp(x - r * 0.67, x + r * 0.67, (i + 1) / knots);
        pts.push(...(boltPath(xa, y + at(i), xb, y + at(i + 1), 6, 70 + i + f, 5) as [number, number][]).slice(i ? 1 : 0));
      }
      glow(c, x, y, r * 0.5, RED, 0.35 * line);
      trace(c, pts);
      strokeLight(c, [255, 44, 104], "#FFC6D8", 2.6, line, 9);
    }
    const go = pulse(p, 0.36, 0.42, 0.46, 0.58);
    if (go > 0) rays(c, x, y, low ? 14 : 34, r * 0.04, r * lerp(0.2, 0.56, span(p, 0.36, 0.56)), 25, [255, 40, 90], "#FF7898", go);
    shards(c, x, y, low ? 14 : 34, r * 0.95, span(p, 0.42, 0.72), 25, ["#FF4F78", "#FF86A2"], 1.2);
  }
  const fall = span(p, 0.46, 0.84);
  if (fall > 0 && fall < 1) shards(c, x, y + r * 0.4, low ? 12 : 30, r * 1.7, fall, 44, ["#FF4F6E", "#D9234A"], 0.8, 90);
  // What is left: the disc's rim in two halves, bright where the clock ran out, thin where the surge went through.
  const rim = span(p, cause === "time" ? 0.02 : 0.06, cause === "time" ? 0.1 : 0.2);
  if (rim > 0) {
    // Out of time, the two halves close on the disc from over and under it.
    const apart = cause === "time" ? r * 0.44 * (1 - easeInOut(span(p, 0.02, 0.4))) : 0;
    const open = cause === "time" ? 0.09 : lerp(0.3, 0.48, span(p, 0.5, 0.86));
    for (const s of [0, Math.PI]) {
      c.beginPath();
      c.arc(x, y + (s ? -apart : apart), r * (cause === "time" ? 0.765 : 0.755), s + open, s + Math.PI - open);
      if (cause === "time") {
        strokeLight(c, [255, 36, 92], "#FF6CA0", 5, rim, 13);
      } else strokeLight(c, RED, "#FF5C7C", 2.6, rim, 7);
    }
  }
}

/* ============================== One frame ============================== */

/** Presentation only: what the dial held on the last live frame of this canvas (a finish starts from it). */
const lastLive = new WeakMap<object, { charge: number; held: number; lit: number; inward: boolean }>();

/** bankRev 3: a press now would be on the mark, and the ring it would answer has not had its press. */
const spentAt = (s: Cb2State): boolean => s.pi === s.spent;
function inBand(s: Cb2State): boolean {
  const p = s.pulses[s.pi];
  const f = s.lv2.feel;
  return Boolean(p && f && s.tick - p.hit >= -f.onEarly && s.tick - p.hit <= f.onLate);
}

/** The whole console for one state. The context is in the world's units (WORLD_W × WORLD_H), however they are stretched. */
export function drawChargebank2(ctx: CanvasRenderingContext2D, s: Cb2State): void {
  const c = ctx;
  newBolts();
  const still = reducedMotion() || Boolean(roundEndNow("chargebank")?.still);
  const low = arcadeReducedEffects();
  const sx = screenScale(c);
  const sy = screenScaleY(c);
  const unit = sx;
  const foot = (WORLD_H * sy) / unit;
  const L = cbLook2Layout(foot);
  const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
  const p = s.ended ? finishProgress(c, s, still) : 0;
  const outcome = s.ended ? chargebankOutcome(s) : null;
  const len = outcome === "win" ? CB_FINISH_WIN_MS : CB_FINISH_LOSS_MS;
  const t = still ? 1.2 : (s.tick + (p * len) / (1000 / 60)) / 60;

  const phase = cbPhase(s.cycles, s.ci, Math.max(1, s.tick));
  const bankAge = s.tick - s.lastBankTick;
  const wipeAge = s.tick - s.lastWipeTick;
  const clutched = s.lastBankClutch === 1;
  const cycle = phase.cycle;
  if (!s.ended) lastLive.set(c, { charge: s.charge, held: s.held, lit: phase.surge ? 0 : phase.lit, inward: Boolean(cycle?.surge) });
  const memo = lastLive.get(c) ?? { charge: 0, held: 0, lit: 0, inward: true };

  c.save();
  // Units 390 across, the same up as across.
  c.scale(1, unit / sy);
  sheet(c, `cb2-console:${foot.toFixed(1)}`, foot, (g) => paintConsole(g, L, foot), unit * ratio);

  // How it is lit.
  const deposit = !s.ended && bankAge >= 0 && bankAge < 54 ? (bankAge < 6 ? bankAge / 6 : 1 - span(bankAge, 34, 54)) : 0;
  const wipe = !s.ended && wipeAge >= 0 && wipeAge < 70 ? 1 - span(wipeAge, 34, 70) : 0;
  const into = s.ended ? span(p, 0.015, 0.1) : 0;
  const P: Power = {
    cyan: (1 - deposit * (clutched ? 1 : 0.5)) * (1 - wipe) * (1 - into),
    gold: Math.max(deposit * (clutched ? 1 : 0.35), outcome === "win" ? into : 0),
    red: Math.max(wipe, outcome && outcome !== "win" ? into : 0),
  };
  const ended = s.ended !== 0;
  const charge = ended ? memo.charge : s.charge;
  const heldTicks = ended ? memo.held : s.held;
  const mult = charge > 0 ? cbMult(heldTicks, s.lv.multTicks) : 100;
  const heat = clamp01((mult - 100) / 500);

  lights(c, L, P, t, s.seed & 1023, foot, unit * ratio);
  const R = runs(L);
  const tapAge = s.tick - s.lastPressTick;
  const fed = !ended && s.lastGain > 0 && tapAge >= 0 && tapAge < 34 ? 1 - span(tapAge, 20, 34) : 0;
  const goldAll = outcome === "win" ? into : 0;
  if (fed > 0) {
    poly(c, R.toCharge);
    strokeLight(c, CYAN, "#F4FFFF", 5, fed, 10);
  }
  const paid = Math.max(deposit, goldAll);
  if (paid > 0) {
    poly(c, R.toBank);
    strokeLight(c, GOLD, GOLD_CORE, 5, paid, 10);
  }
  if (goldAll > 0 || (deposit > 0 && clutched)) {
    poly(c, R.toCharge);
    strokeLight(c, GOLD, GOLD_CORE, 5, Math.max(goldAll, clutched ? deposit : 0), 10);
  }

  if (outcome === "win") dim(c, L, foot, 0.55 * into, "under");
  sheet(c, `cb2-front:${foot.toFixed(1)}`, foot, (g) => paintFront(g, L), unit * ratio, frontParts(L, foot));

  // The side banks: their bars are lit while anything is held.
  const goldNow = clutched ? deposit : 0;
  const bars = ended ? (outcome === "win" ? 4 : 0) : s.charge > 0 || goldNow > 0.3 ? 4 : 0;
  if (bars > 0) {
    c.fillStyle = P.gold > 0.5 ? "#FFF3A8" : "#22E6FA";
    for (const y of L.modules) for (const x of [20.4, 369.6]) {
      glow(c, x, y + 4.6, 16, P.gold > 0.5 ? GOLD : CYAN, 0.42);
      for (let i = 4 - bars; i < 4; i++) {
        rrect(c, x - 6.2, y - 6.2 + i * 6, 12.4, 3.2, 1.2);
        c.fill();
      }
    }
  }

  // The dial.
  const { x: dx, y: dy, r: dr } = L.dial;
  if (P.red > 0) {
    const a = P.red * (ended ? lerp(1, 0.4, span(p, 0.5, 0.88)) : 1);
    c.save();
    c.globalAlpha = a;
    stamp(c, `cb2-fault:${dr.toFixed(1)}`, dx - dr, dy - dr, dr * 2, dr * 2, (g) => {
      g.translate(dr - dx, dr - dy);
      paintFault(g, L);
    }, unit * ratio);
    c.restore();
  }
  const share = charge / CB_CMAX;
  const px = unit * ratio;
  if (P.gold > 0) {
    paintCells(c, L, ended && outcome === "win" ? Math.max(share, into) : share, P.gold > 0.5, P.red > 0 ? 1 - P.red : 1, px);
    if (deposit > 0) paintCells(c, L, 1, true, deposit * (clutched ? 1 : 0.55), px);
  } else paintCells(c, L, share, false, 1 - P.red, px);
  const seed = s.seed & 1023;
  if (P.red < 1) {
    paintRing(c, L, heat, t, seed, CYAN, "#D8FDFF", (1 - P.red) * (1 - P.gold * (ended ? 1 : 0.9)), low, px);
    if (P.gold > 0) paintRing(c, L, ended ? 0.72 : 0.6, t, seed + 3, PALE, "#FFFFFF", P.gold * (1 - P.red), low, px);
  }

  // The disc's figures: what a bank would secure now and its multiplier; just after one, what it secured.
  if (!ended) {
    const showDeposit = bankAge >= 0 && bankAge < 48 && s.charge === 0;
    const numY = dy + (showDeposit ? 0 : 1);
    if (showDeposit) {
      const plain = clutched ? Math.ceil((s.lastBankValue * CB_CLUTCH_DEN) / CB_CLUTCH_NUM) : s.lastBankValue;
      words(c, "Banked", dx, dy - dr * 0.29, 15, "#A9B8C6", 700);
      litKept(c, "banked", `+${cbNum(s.lastBankValue)}`, dx, numY, dr * 0.262, [255, 190, 84], "#EFC87E", 1, dr * 1.24, px);
      if (clutched && s.lastBankValue > plain) lit(c, "+25%", dx, dy + dr * 0.3, dr * 0.112, GOLD, "#F4CB7C");
    } else {
      const col: Rgb = wipe > 0 ? RED : CYAN;
      litKept(c, wipe > 0 ? "value-red" : "value", cbNum(cbValue(s.charge, s.held, s.lv.multTicks)), dx, numY, dr * 0.286, col, "#FFFFFF", 1, dr * 1.22, px);
      litKept(c, "mult", `×${(mult / 100).toFixed(2)}`, dx, dy + dr * 0.3, dr * 0.115, col, wipe > 0 ? "#FF4A68" : "#35DDF4", 1, dr * 0.5, px);
    }
  }

  // The panel: the total secured and its cells to the deal's target.
  if (!ended) {
    const filled = Math.floor(clamp01(s.banked / s.target) * 29);
    c.save();
    rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.clip();
    c.translate(195, L.totalY + 6);
    c.scale(1.9, 1);
    glow(c, 0, 0, L.screen.h * 0.86, [206, 134, 36], 0.3 + 0.14 * deposit);
    c.restore();
    litKept(c, "total", cbNum(s.banked), 195, L.totalY, L.totalSize, GOLD, "#FFD98C", 1, L.screen.w - 24, px);
    if (filled > 0) {
      stamp(c, `cb2-bar:${filled}:${L.h.toFixed(1)}`, L.bar.x - 16, L.bar.y - 16, L.bar.w + 32, L.bar.h + 32, (g) => {
        g.translate(16 - L.bar.x, 16 - L.bar.y);
        paintBar(g, L, filled);
      }, px);
    }
  } else {
    c.fillStyle = "#040509";
    rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.fill();
    paintBraid(c, L, t, 1, outcome === "win" ? into : 0.45 * into * (1 - 0.4 * span(p, 0.5, 0.85)), px);
  }

  // The strip: lamps and chevrons. A clutch turns the lamps gold; nothing else tells the two kinds apart but the points.
  const third = cycle ? cycle.lights[CB_LIGHTS - 1]! : 0;
  const clutchedHere = clutched && cycle !== null && cycle.surge && s.lastBankTick >= third;
  const litNow = ended ? memo.lit : phase.surge ? 0 : phase.lit;
  const warn = ended ? 1 - into : 1;
  if (litNow > 0 && warn > 0 && !clutchedHere) {
    c.save();
    c.globalAlpha = warn;
    rrect(c, L.strip.x + 7, L.strip.y + 5.6, L.strip.w - 14, L.strip.h - 11.6, 6);
    c.fillStyle = linear(c, L.strip.x, 0, L.strip.x + L.strip.w, 0, [[0, "rgba(96,8,26,0.1)"], [0.25, "rgba(110,8,30,0.26)"], [0.5, "rgba(130,10,34,0.42)"], [0.75, "rgba(110,8,30,0.26)"], [1, "rgba(96,8,26,0.1)"]]);
    c.fill();
    // Each lit lamp throws its own light along the window.
    c.clip();
    for (let j = 0; j < litNow; j++) {
      c.save();
      c.translate(L.lampX[j]!, L.lampY);
      c.scale(1.7, 1);
      glow(c, 0, 0, L.lampR * 3, [220, 14, 52], 0.62);
      c.restore();
    }
    c.restore();
    for (let j = litNow; j < CB_LIGHTS; j++) paintDeadLamp(c, L, L.lampX[j]!);
    paintLamps(c, L, litNow, RED, "#FF7F96", warn);
    paintChevrons(c, L, ended ? memo.inward : Boolean(cycle?.surge), warn, t);
    // Easy names what the chevrons mean, on the disc where the eyes are.
    if (!ended && s.lv2.labelled && cycle) words(c, cycle.surge ? "REAL SURGE" : "FALSE ALARM", dx, dy - dr * 0.3, 15, "#FFB9C5", 800, dr * 1.05);
    if (!ended && litNow >= CB_LIGHTS && cycle) {
      // The short window after the third light, running down.
      const left = clamp01((cycle.end - s.tick) / Math.max(1, cycle.end - third));
      const by = L.strip.y + L.strip.h - 4.6;
      c.fillStyle = "#010204";
      rrect(c, 139, by - 3.4, 112, 6.8, 2);
      c.fill();
      for (let i = 0; i < 22; i++) {
        c.fillStyle = i < Math.ceil(left * 22) ? "#FFFFFF" : "#29333F";
        c.fillRect(142 + i * 4.85, by - 1.4, 3.5, 2.8);
      }
    }
  }
  const goldLamps = Math.max(goldAll, clutchedHere && !ended ? 1 : 0);
  if (goldLamps > 0) paintLamps(c, L, 3, GOLD, "#FFFDF0", goldLamps);

  // The controls.
  const seal = !ended && s.tick < s.sealUntil ? clamp01((s.sealUntil - s.tick) / CB_SEAL_TICKS) : 0;
  const dead = phase.surge && !ended ? 1 - 0.4 * (phase.surgeAge / CB_SURGE_TICKS) : 0;
  const off = Math.max(seal > 0 ? 0.35 + 0.5 * seal : 0, dead);
  let i = s.pi;
  while (i < s.pulses.length && s.pulses[i]!.hit < s.tick) i++;
  const next = s.pulses[i];
  const last = i > 0 ? s.pulses[i - 1] : undefined;
  const feel = s.lv2.feel;
  const past = last && s.tick - last.hit <= s.lv2.nearTicks ? (s.tick - last.hit) / s.lv2.nearTicks : null;
  const closing = next && s.tick >= next.from ? clamp01((s.tick - next.from) / Math.max(1, next.hit - next.from)) : 0;
  // The ring meets the mark on the pulse's own tick; a late press still counts while it sinks through it.
  let ring = past !== null && last && s.tick > last.hit && !(next && s.tick - next.from > s.lv2.nearTicks) ? lerp(0.49, 0.42, past) : lerp(0.9, 0.49, closing);
  const pressed = !ended && tapAge >= 0 && tapAge < 9 ? 1 - tapAge / 9 : 0;
  // bankRev 3: the ring keeps its own pace through the mark, as wide a band lit round the mark as a press has to land in.
  let band: { out: number; in: number } | null = null;
  let follow: number | null = null;
  if (feel && !ended && next) {
    const beat = Math.max(1, next.hit - next.from);
    const pace = 0.41 / beat;
    band = { out: 0.49 + pace * feel.onEarly, in: 0.49 - pace * feel.onLate };
    const late = last && s.tick > last.hit && s.tick - last.hit <= feel.nearLate && s.pulses.indexOf(last) !== s.spent ? s.tick - last.hit : null;
    const coming = lerp(0.9, 0.49, closing);
    if (late !== null) {
      ring = 0.49 - pace * late;
      follow = coming;
    } else ring = coming;
  }
  const onMark = feel ? !ended && !spentAt(s) && inBand(s) : Math.abs((next && next.hit - s.tick < (last ? s.tick - last.hit : 1e9) ? next.hit : last?.hit ?? -99) - s.tick) <= s.lv2.onTicks;
  const spentHere = s.pi === s.spent;
  paintCharge(c, L, { lit: ended ? 1 - into : Math.max(1 - off, goldNow), gold: Math.max(goldAll, clamp01(goldNow * 1.6)), press: pressed, out: into }, ended ? lerp(0.73, 0.81, into) : ring, {
    lit: ended ? 1 : spentHere && !onMark ? 0.6 : 1,
    hit: ended ? 0 : Math.max(pressed * (s.lastPress === CB2_PRESS_MISS ? 0 : 1), onMark && !spentHere ? 0.35 : 0),
    miss: !ended && s.lastPress === CB2_PRESS_MISS && tapAge >= 0 && tapAge < 16 ? 1 : 0,
    band,
    follow,
    groove: feel && !ended ? clamp01((s.streak - 2) / 4) : 0,
  }, px);
  paintBank(c, L, { lit: ended ? 1 - into : Math.max(1 - off, goldNow), gold: Math.max(goldAll, clamp01(goldNow * 1.6)), press: !ended && bankAge >= 0 && bankAge < 9 ? 1 - bankAge / 9 : 0, out: into }, px);

  // What the last press added, or what the surge just took.
  if (!still && !low && fed > 0) discharge(c, L.charge.x, L.charge.y, L.charge.r * 0.72, tapAge, goldNow ? GOLD : CYAN);
  if (!ended && wipe > 0) words(c, `−${cbNum(s.lastWipeValue)}`, L.gain.x, L.gain.y, 16, rgba([255, 62, 92], wipe), 700);
  else if (feel && !ended) {
    // bankRev 3: how the last press fell, in a word, and after a run of missed rings what to do.
    const live = tapAge >= 0 && tapAge < 34;
    const word = s.lastPress === CB2_PRESS_ON ? (Math.abs(s.lastOff) <= 2 ? "PERFECT" : "ON BEAT") : s.lastOff < 0 ? "EARLY" : "LATE";
    const col: Rgb = s.lastPress === CB2_PRESS_ON ? [255, 222, 120] : s.lastPress === CB2_PRESS_MISS ? [255, 110, 132] : [214, 232, 240];
    if (live) words(c, s.lastGain > 0 ? `${word} +${cbNum(s.lastGain)}` : word, L.gain.x, L.gain.y, 16, rgba(col, 1 - span(tapAge, 20, 34)), 800);
    else if (s.charge === 0 && !phase.surge && s.pi - Math.max(0, s.spent) >= 3 && s.tick >= s.sealUntil) words(c, "Tap in the gold band", L.gain.x, L.gain.y, 15, rgba([255, 222, 120], 0.95), 700);
  } else if (!ended && s.lastPress === CB2_PRESS_MISS && tapAge >= 0 && tapAge < 24) words(c, "MISS", L.gain.x, L.gain.y, 14, rgba([255, 110, 132], 1 - span(tapAge, 12, 24)), 700);
  else if (fed > 0) words(c, `+${cbNum(s.lastGain)}`, L.gain.x, L.gain.y, 16, rgba([46, 220, 244], fed), 700);

  if (wipe > 0) {
    strike(c, L, t, wipe, 2.4, low, px);
  }
  if (outcome === "win") {
    // The controls sink into the dark at the console's foot.
    const top = L.charge.y - L.charge.r;
    c.fillStyle = linear(c, 0, top, 0, foot, [[0, "rgba(3,4,8,0)"], [0.3, `rgba(3,4,8,${(0.3 * into).toFixed(3)})`], [0.75, `rgba(3,4,8,${(0.5 * into).toFixed(3)})`], [1, `rgba(3,4,8,${(0.7 * into).toFixed(3)})`]]);
    c.fillRect(0, top, 390, foot - top);
    winFinish(c, L, p, t, low, px);
    // It all sinks back a little as the box comes up.
    const back = 0.3 * span(p, 0.84, 1);
    if (back > 0) {
      c.fillStyle = rgba([2, 3, 7], back);
      c.fillRect(0, 0, 390, foot);
    }
  } else if (outcome) {
    // The console goes dark round what is left of the dial.
    dim(c, L, foot, 0.12 * into + 0.6 * span(p, 0.54, 0.9), "all");
    lossFinish(c, L, outcome, p, t, low, px);
  }
  additive(c, false);
  c.restore();
}

/** The console dimmed: all of it under the panel, or (a win) only behind the controls' light. */
export function dim(c: Ctx, L: CbLook2, foot: number, a: number, which: "all" | "under"): void {
  if (a <= 0) return;
  if (which === "under") {
    c.fillStyle = linear(c, 0, L.gain.y - 10, 0, foot, [[0, "rgba(2,3,7,0)"], [0.4, `rgba(2,3,7,${(a * 0.8).toFixed(3)})`], [1, `rgba(2,3,7,${a.toFixed(3)})`]]);
    c.fillRect(0, L.gain.y - 10, 390, foot - L.gain.y + 10);
    return;
  }
  const y0 = L.strip.y - 8;
  c.fillStyle = linear(c, 0, y0, 0, y0 + 60, [[0, "rgba(1,2,5,0)"], [1, `rgba(1,2,5,${a.toFixed(3)})`]]);
  // The controls keep their light.
  const y1 = L.charge.y - L.charge.r - 34;
  c.fillRect(0, y0, 390, y1 - y0);
  const rest = `rgba(1,2,5,${(a * 0.3).toFixed(3)})`;
  c.fillStyle = linear(c, 0, y1, 0, foot, [[0, `rgba(1,2,5,${a.toFixed(3)})`], [48 / (foot - y1), rest], [0.72, rest], [1, `rgba(1,2,5,${Math.min(0.86, a * 1.2).toFixed(3)})`]]);
  c.fillRect(0, y1, 390, foot - y1);
}

/** The scene round the console: the same field carried down to the screen's foot (and out to the sides on a computer). */
export function chargebank2Scene(c: Ctx, x0: number, y0: number, x1: number, y1: number, world: number, over = false): void {
  paintField(c, x0, Math.min(0, y0), x1 - x0, world);
  if (y1 <= world) return;
  // On below the console: the same board, its scan lines and the traces that run off its foot.
  c.fillStyle = over ? "#050910" : "#0F1F30";
  c.fillRect(x0, world, x1 - x0, y1 - world);
  c.fillStyle = "rgba(0,2,6,0.34)";
  for (let y = Math.ceil(world / 2.75) * 2.75; y < y1; y += 2.75) c.fillRect(x0, y, x1 - x0, 1.1);
  for (const [w, col] of [[3.4, "rgba(1,4,9,0.85)"], [1.1, over ? "rgba(66,104,120,0.16)" : "rgba(66,104,120,0.62)"]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      for (const x of [10 + i * 7, 380 - i * 7]) {
        c.moveTo(x, world);
        c.lineTo(x, y1);
      }
    }
    c.stroke();
  }
}
export const CB2_WORLD = { w: WORLD_W, h: WORLD_H } as const;
