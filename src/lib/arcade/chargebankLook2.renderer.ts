/**
 * Charge & Bank's December 2026 look, for bankRev 2's rounds (docs/design/signed-dec-2026/chargebank/): a dark steel console.
 * The vault's total and its cells on the top panel, the warning's three lamps and chevrons on the strip under it, one big
 * dial (its cells the charge, its ring of lightning the multiplier, the held value on a black disc in the middle), and the
 * two glowing controls fed by a cable each. bankRev 1's rounds keep the look they were played on (chargebank.renderer.ts).
 *
 * Drawn in units 390 across whatever the box's shape, so the dial stays round: `cbLook2Layout` places everything for a box
 * of any height, and the touch zones over the controls (ChargebankPads) read the same function, so what is seen is what
 * takes the press. Display only: the sim is read, never written.
 */
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndNow, roundEndProgress } from "@/lib/roundEnd/moment";
import { WIN_SCORE } from "@/lib/roundEnd/types";

import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { CB_CLUTCH_DEN, CB_CLUTCH_NUM, CB_CMAX, CB_LIGHTS, CB_SEAL_TICKS, CB_SURGE_TICKS, cbMult, cbNum, cbPhase, cbValue } from "./chargebank";
import { CB2_PRESS_MISS, chargebank2Score, type Cb2State } from "./chargebank2";
import { finishPlaqueAge } from "./finishPlaque.renderer";
import {
  additive, boltMark, boltPath, clamp, clamp01, dash, drawSprite, easeInOut, easeOut, flare, glow, hash, JZ_FONT, lerp, linear, pulse, radial, rgba, ringPath, rrect, screenScale, screenScaleY, shards, span, sprite,
  strokeLight, TAU, trace, type Ctx, type Rgb,
} from "./joulzArt.renderer";

/** The world the stage lays out (chargebank.renderer.ts's CB_WORLD_W × CB_WORLD_H; kept here so neither imports the other). */
const WORLD_W = 390;
const WORLD_H = 720;

export const CB_FINISH_WIN_MS = 3600;
export const CB_FINISH_LOSS_MS = 3400;

const CYAN: Rgb = [30, 222, 248];
const GOLD: Rgb = [255, 206, 98];
/** The light round a win's lightning: nearly white, as signed. */
const PALE: Rgb = [255, 232, 178];
const RED: Rgb = [255, 44, 82];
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
    screen: box([11, 12], [56.5, 84], 69, 321),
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

function words(c: Ctx, s: string, x: number, y: number, size: number, colour: string, weight = 900, max = 0): void {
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
function lit(c: Ctx, s: string, x: number, y: number, size: number, rgb: Rgb, core: string, a = 1, max = 0): void {
  c.save();
  c.globalAlpha *= a;
  c.shadowColor = rgba(rgb, 0.95);
  c.shadowBlur = size * 0.5 * screenScale(c) * (typeof window === "undefined" ? 1 : arcadeCanvasRatio());
  words(c, s, x, y, size, core, 900, max);
  c.shadowBlur = 0;
  words(c, s, x, y, size, core, 900, max);
  c.restore();
}
const poly = (c: Ctx, pts: readonly (readonly [number, number])[]) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
};
/** A sheathed cable, unlit: dark case, a thin edge, its core. */
function cable(c: Ctx, pts: readonly (readonly [number, number])[], w: number, edge: string, core: string): void {
  c.lineJoin = "miter";
  c.lineCap = "butt";
  poly(c, pts);
  c.strokeStyle = "#04080E";
  c.lineWidth = w + 3;
  c.stroke();
  c.strokeStyle = edge;
  c.lineWidth = w;
  c.stroke();
  c.strokeStyle = "#070D16";
  c.lineWidth = w - 2;
  c.stroke();
  c.strokeStyle = core;
  c.lineWidth = w * 0.42;
  c.stroke();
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
function plate(c: Ctx, b: CbBox, r: number, top = "#3A4A5C", mid = "#14202F", foot = "#1B2737"): void {
  c.fillStyle = "rgba(0,0,0,0.55)";
  rrect(c, b.x - 0.5, b.y + 2.6, b.w + 1, b.h, r);
  c.fill();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, top], [0.42, mid], [1, foot]]);
  rrect(c, b.x, b.y, b.w, b.h, r);
  c.fill();
  c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#7C8FA2"], [0.3, "#3F5165"], [1, "#54667A"]]);
  c.lineWidth = 1.1;
  rrect(c, b.x + 0.55, b.y + 0.55, b.w - 1.1, b.h - 1.1, r - 0.5);
  c.stroke();
}
/** A sunk black window. */
function windowIn(c: Ctx, b: CbBox, r: number): void {
  c.fillStyle = "#010204";
  rrect(c, b.x - 1.4, b.y - 1.4, b.w + 2.8, b.h + 2.8, r + 1);
  c.fill();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#020308"], [1, "#070A11"]]);
  rrect(c, b.x, b.y, b.w, b.h, r);
  c.fill();
  c.strokeStyle = linear(c, 0, b.y, 0, b.y + b.h + 2, [[0, "rgba(80,100,124,0)"], [0.8, "rgba(96,116,140,0.2)"], [1, "rgba(134,156,180,0.8)"]]);
  c.lineWidth = 1;
  rrect(c, b.x - 0.9, b.y - 0.9, b.w + 1.8, b.h + 1.8, r + 1);
  c.stroke();
}

/* ============================== The cables' runs ============================== */

type Run = readonly (readonly [number, number])[];
function runs(L: CbLook2): { rails: Run[]; feeds: Run[]; toCharge: Run; toBank: Run } {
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
  c.lineWidth = 1;
  const half = () => {
    c.strokeStyle = "rgba(52,84,98,0.62)";
    for (let i = 0; i < 7; i++) {
      const x = 71 + i * 7;
      // Down behind the dial, then stepping back out over the charge control.
      const y1 = L.gain.y - 60;
      c.beginPath();
      c.moveTo(x, top + 24);
      c.lineTo(x, y1 + (i > 2 ? (6 - i) * 14 : 26));
      if (i > 2) c.lineTo(x - 60, y1 + (6 - i) * 14 + 60);
      c.stroke();
    }
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(53 + i * 8, top + 9);
      c.lineTo(112 + i * 7, top + 68 - i);
      c.stroke();
      c.beginPath();
      c.moveTo(10 + i * 7, foot);
      c.lineTo(10 + i * 7, L.charge.y + 6);
      c.stroke();
      c.beginPath();
      c.moveTo(10 + i * 7, 0);
      c.lineTo(10 + i * 7, L.bezel.y + 6);
      c.moveTo(27 + i * 7, L.bezel.y + L.bezel.h);
      c.lineTo(27 + i * 7, L.strip.y + 4);
      c.stroke();
    }
    c.strokeStyle = "rgba(96,146,160,0.8)";
    for (const [x, y] of [[53, top + 9], [25, L.strip.y - 2.6]] as const) {
      c.fillStyle = "#060B12";
      c.beginPath();
      c.arc(x, y, 2, 0, TAU);
      c.fill();
      c.stroke();
    }
  };
  half();
  c.save();
  c.translate(390, 0);
  c.scale(-1, 1);
  half();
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
  c.fillStyle = "rgba(0,0,0,0.7)";
  c.beginPath();
  c.arc(x, y + 4.4, 18, 0, TAU);
  c.fill();
  c.fillStyle = linear(c, x - 12, y - 16, x + 12, y + 16, [[0, "#54687C"], [0.3, "#1D2A39"], [0.7, "#0D141D"], [1, "#33465A"]]);
  c.beginPath();
  c.arc(x, y, 17.2, 0, TAU);
  c.fill();
  c.fillStyle = "#080B11";
  c.beginPath();
  c.arc(x, y, 13.8, 0, TAU);
  c.fill();
  c.lineWidth = 4.4;
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 3;
    c.strokeStyle = "#D9AA58";
    c.beginPath();
    c.arc(x, y, 9.2, a - 0.72, a + 0.72);
    c.stroke();
    c.strokeStyle = "#F6D79A";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, y, 10.8, a - 0.72, a + 0.72);
    c.stroke();
    c.lineWidth = 4.4;
  }
  c.fillStyle = "#0A0E15";
  c.beginPath();
  c.arc(x, y, 6.2, 0, TAU);
  c.fill();
  screw(c, x, y, 2);
}

const SEGMENTS = 72;
/** One of the dial's cells, `i` from the top round. */
function cell(c: Ctx, L: CbLook2, i: number): void {
  const { x, y, r } = L.dial;
  const step = TAU / SEGMENTS;
  const a0 = -Math.PI / 2 + i * step + 0.006;
  const a1 = a0 + step - 0.018;
  const r0 = r * 0.898;
  const r1 = r * 0.955;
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
  ring(r - 7.2, 1.6, "#060B12");
  c.fillStyle = "#060B13";
  c.beginPath();
  c.arc(x, y, r * 0.962, 0, TAU);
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
    const r0 = r * (major ? 0.832 : 0.848);
    c.strokeStyle = major ? "rgba(150,178,192,0.85)" : "rgba(112,140,156,0.6)";
    c.lineWidth = major ? 1.5 : 0.9;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    c.lineTo(x + Math.cos(a) * r * 0.876, y + Math.sin(a) * r * 0.876);
    c.stroke();
  }
  // The channel the lightning runs in, and the black disc.
  c.fillStyle = radial(c, x, y, r * 0.66, r * 0.82, [[0, "#04222C"], [0.6, "#063A48"], [1, "#04141C"]]);
  c.beginPath();
  c.arc(x, y, r * 0.822, 0, TAU);
  c.fill();
  ring(r * 0.806, 2.4, "rgba(44,132,152,0.55)");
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
    c.fillStyle = "#050B12";
    rrect(c, x - 9.4, y0 - 5, 18.8, y1 - y0 + 12, 9);
    c.fill();
    c.fillStyle = linear(c, x - 7, 0, x + 7, 0, [[0, "#12384A"], [0.3, "#1C5A72"], [0.7, "#1A5268"], [1, "#0D2B3A"]]);
    rrect(c, x - 6.8, y0 - 2, 13.6, y1 - y0 + 8, 6.4);
    c.fill();
    c.strokeStyle = "rgba(120,170,186,0.75)";
    c.lineWidth = 0.9;
    c.stroke();
  }
}

function paintControls(c: Ctx, L: CbLook2): void {
  const { x, y, r } = L.charge;
  c.fillStyle = "rgba(0,0,0,0.7)";
  c.beginPath();
  c.arc(x, y + r * 0.075, r + 1, 0, TAU);
  c.fill();
  c.fillStyle = radial(c, x, y, r * 0.1, r, [[0, "#1D3B4A"], [0.6, "#223E50"], [1, "#2E5064"]]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = linear(c, x - r, y - r, x + r, y + r, [[0, "#A5C2CF"], [0.4, "#587488"], [0.75, "#3C566A"], [1, "#7D98A8"]]);
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, r - 0.7, 0, TAU);
  c.stroke();
  c.strokeStyle = "rgba(54,186,208,0.75)";
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(x, y, r * 0.938, 0, TAU);
  c.stroke();
  const b = L.bank;
  plate(c, b, 14, "#8798AA", "#3B4A5C", "#66788C");
  c.fillStyle = "#0A1019";
  rrect(c, b.x + 4, b.y + 4, b.w - 8, b.h - 9, 11);
  c.fill();
  c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, "#1D2937"], [0.5, "#101823"], [1, "#1B2634"]]);
  rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 11, 10);
  c.fill();
}

function paintConsole(c: Ctx, L: CbLook2, foot: number): void {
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
  c.fillStyle = "#1A2634";
  for (let i = 0; i < 29; i++) {
    const w = L.bar.w / 29;
    c.fillRect(L.bar.x + i * w, L.bar.y, w - 1.3, L.bar.h);
  }
  paintKnob(c, 40, L.knobY);
  paintKnob(c, 350, L.knobY);
  plate(c, L.strip, 9, "#4A5A6E", "#1A2635", "#3A4A5E");
  windowIn(c, { x: L.strip.x + 7, y: L.strip.y + 5.6, w: L.strip.w - 14, h: L.strip.h - 11.6 }, 6);
  for (const x of L.lampX) paintDeadLamp(c, L, x);
}
function paintDeadLamp(c: Ctx, L: CbLook2, x: number): void {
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
function paintFront(c: Ctx, L: CbLook2): void {
  for (const y of L.modules) for (const x of [20.4, 369.6]) paintModule(c, x, y);
  paintControls(c, L);
}

/** Where paintFront paints: the side modules in two narrow strips, then the controls across the foot. */
function frontParts(L: CbLook2, foot: number): CbBox[] {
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

const GOLD_CORE = "#FFFBE6";
function paintGoldBlaze(c: Ctx, L: CbLook2): void {
  const R = runs(L);
  c.save();
  // The rails run in behind the dial.
  c.beginPath();
  c.rect(-20, -20, 440, L.h + 40);
  c.arc(L.dial.x, L.dial.y, L.dial.r, 0, TAU, true);
  c.clip("evenodd");
  // The rails' light spills wide over the console beside them.
  for (const p of R.rails) {
    poly(c, p);
    for (const [w, a] of [[62, 0.07], [44, 0.08], [27, 0.12]] as const) {
      const lit = rgba([255, 222, 150], a);
      const none = rgba([255, 222, 150], 0);
      c.strokeStyle = linear(c, 0, L.strip.y + L.strip.h, 0, L.charge.y - 6, [[0, none], [0.09, lit], [0.72, lit], [1, none]]);
      c.lineWidth = w;
      c.stroke();
    }
  }
  for (const p of [...R.rails, ...R.feeds]) {
    poly(c, p);
    strokeLight(c, PALE, GOLD_CORE, 3.1, 1, 6);
  }
  c.restore();
  for (const x of [40, 350]) {
    c.strokeStyle = GOLD_CORE;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(x, L.knobY, 9.2, 0, TAU);
    c.stroke();
    glow(c, x, L.knobY, 34, PALE, 0.95);
  }
  // Light pooled along the panel's foot at both ends.
  for (const x of [40, 350]) {
    c.save();
    c.translate(x, L.bezel.y + L.bezel.h - 9);
    c.scale(1, 0.3);
    glow(c, 0, 0, 52, [255, 224, 150], 0.75);
    c.restore();
  }
}

function lights(c: Ctx, L: CbLook2, P: Power, t: number, seed: number, foot: number, unit: number): void {
  const R = runs(L);
  const y0 = L.strip.y + L.strip.h + 8;
  const y1 = L.dial.y - L.dial.r + 6;
  // The middle feed of each side and the three coils carry the running light.
  if (P.cyan > 0) {
    for (const i of [1, 4]) {
      poly(c, R.feeds[i]!);
      strokeLight(c, CYAN, "#2AD6F2", 2, 0.75 * P.cyan, 3);
    }
  }
  for (const [j, x] of [168, 195, 222].entries()) {
    const rgb = P.gold > 0.5 ? GOLD : P.red > 0.5 ? RED : CYAN;
    const a = P.gold > 0.5 ? P.gold : P.red > 0.5 ? P.red * 0.25 : P.cyan;
    if (a <= 0.02) continue;
    if (P.gold > 0.5) {
      rrect(c, x - 6.8, y0 - 6, 13.6, y1 - y0 + 8, 6.4);
      c.fillStyle = `rgba(226,180,100,${(0.6 * a).toFixed(3)})`;
      c.fill();
      rrect(c, x - 4.6, y0 - 4, 9.2, y1 - y0 + 6, 4.6);
      c.fillStyle = `rgba(255,246,214,${(0.96 * a).toFixed(3)})`;
      c.fill();
    }
    glow(c, x, (y0 + y1) / 2, 26, rgb, (P.gold > 0.5 ? 0.22 : 0.5) * a);
    trace(c, boltPath(x, y0 + 4, x + (j - 1) * 3, y1, 9, seed + j * 7 + Math.floor(t * 9), 6));
    strokeLight(c, rgb, P.gold > 0.5 ? GOLD_CORE : "#C9FBFF", P.gold > 0.5 ? 4 : 1.7, a, 5);
  }
  if (P.gold > 0) {
    c.globalAlpha = P.gold;
    drawSprite(c, `cb2-gold:${L.h.toFixed(1)}`, -10, 0, 410, foot, (g) => {
      g.translate(10, 0);
      paintGoldBlaze(g, L);
    }, unit);
    c.globalAlpha = 1;
  }
}

function paintBraid(c: Ctx, L: CbLook2, t: number, a: number, live: number): void {
  const y = L.screen.y + L.screen.h / 2 - 2;
  c.save();
  rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
  c.clip();
  c.globalAlpha = a;
  // Two bands of close strands winding over one another.
  const tall = clamp(L.screen.h * 0.12, 5.6, 8.4);
  for (const [w, col] of [[1.9, "#EDC676"]] as const) {
    for (const at of [0, 0.75, 3.14, 3.89]) {
      c.beginPath();
      for (let x = 80; x <= 310; x += 2.5) {
        const yy = y + Math.sin((x - 80) * 0.118 + at + t * 3) * tall * (0.84 + 0.16 * Math.sin((x - 80) * 0.05 + at));
        if (x === 80) c.moveTo(x, yy);
        else c.lineTo(x, yy);
      }
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke();
    }
  }
  c.restore();
  if (live > 0) {
    // Lightning joins it to both terminals; a hair of it plays along the rope.
    c.save();
    const f = Math.floor(t * 12);
    for (const [x0, x1, id] of [[42, 86, 31], [348, 304, 37]] as const) {
      trace(c, boltPath(x0, L.knobY, x1, y, 11, id + f, 5));
      strokeLight(c, PALE, "#FFFFFF", 1.7, 0.95 * live * a, 4);
    }
    trace(c, boltPath(80, y, 310, y, 13, 43 + f, 8));
    strokeLight(c, PALE, "#FFF9E6", 0.8, 0.5 * live * a, 2.4);
    for (let j = 0; j < 4; j++) {
      const x0 = 84 + 222 * hash(j, 51 + (f >> 2));
      const up = hash(j, 53 + (f >> 2)) < 0.5 ? -1 : 1;
      trace(c, boltPath(x0, y, x0 + up * 16, y + up * 20, 8, 61 + j + f, 4));
      strokeLight(c, PALE, "#F2D79A", 0.7, 0.6 * live * a, 1.4);
    }
    c.restore();
  }
}

/** The dial's cells lit, `share` of them from the top round. */
function paintCells(c: Ctx, L: CbLook2, share: number, rgb: Rgb, fill: string, a: number): void {
  const n = Math.round(clamp01(share) * SEGMENTS);
  if (n <= 0 || a <= 0) return;
  const { x, y, r } = L.dial;
  c.save();
  c.globalAlpha = a;
  c.strokeStyle = rgba(rgb, 0.17);
  for (const w of [24, 14]) {
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r * 0.926, -Math.PI / 2, -Math.PI / 2 + (n / SEGMENTS) * TAU);
    c.stroke();
  }
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < n; i++) cell(c, L, i);
  c.fill();
  c.restore();
}

/** The ring of lightning: calm at ×1, wilder as the multiplier climbs, striking the rim near ×6. */
function ringArt(c: Ctx, L: CbLook2, heat: number, t: number, seed: number, rgb: Rgb, core: string, low: boolean): void {
  const { x, y, r } = L.dial;
  const f = seed + Math.floor(t * (heat > 0.02 ? 11 : 6)) * 13;
  const wander = lerp(1.1, 6.6, heat) * (r / 164);
  const step = lerp(9, 8, heat);
  const at = r * lerp(0.768, 0.772, heat);
  c.strokeStyle = rgba(rgb, 0.2);
  c.lineWidth = 15;
  c.beginPath();
  c.arc(x, y, at, 0, TAU);
  c.stroke();
  for (let j = 0; j < 2; j++) {
    trace(c, ringPath(x, y, at + (j ? -2 : 1.4), wander, f + j * 71, 0, TAU, step));
    c.closePath();
    strokeLight(c, rgb, core, lerp(1.5, 1.7, heat), j ? 0.85 : 1, low || rgb === PALE ? 3 : 5);
  }
  if (heat > 0.12) {
    // Hot spots, then strikes across to the cells.
    for (let j = 0; j < 4; j++) {
      const ang = hash(seed + 5, j + Math.floor(t * 1.5) * 4) * TAU;
      glow(c, x + Math.cos(ang) * at, y + Math.sin(ang) * at, 22, rgb, 0.8 * heat + 0.2);
    }
    const n = Math.round(heat * 5);
    for (let j = 0; j < n; j++) {
      const ang = hash(seed + 9, j * 3 + Math.floor(t * 5) * 11) * TAU;
      const out = ang + 0.1 * (hash(j, 5) - 0.5);
      trace(c, boltPath(x + Math.cos(ang) * at, y + Math.sin(ang) * at, x + Math.cos(out) * r * 0.95, y + Math.sin(out) * r * 0.95, 9, f + j, 5));
      strokeLight(c, rgb, "#FFFFFF", 1.5, 0.95, 5);
    }
  }
}

/**
 * A kept picture, `ratio` px to the unit, laid down pixel for pixel: no resampling, which is most of what a big one costs.
 * `parts` (units, in the picture) are the only places it has anything; left out, all of it.
 */
function lay(c: Ctx, art: ArtCanvas, x: number, y: number, ratio: number, parts?: readonly CbBox[]): void {
  const m = typeof c.getTransform === "function" ? c.getTransform() : null;
  // Any other scale, or a turned canvas: drawn to size as usual.
  if (!m || m.b || m.c || Math.abs(m.a - ratio) > ratio * 0.01 || Math.abs(m.d - ratio) > ratio * 0.01) {
    c.drawImage(art as CanvasImageSource, x, y, art.width / ratio, art.height / ratio);
    return;
  }
  c.save();
  c.setTransform(1, 0, 0, 1, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f));
  if (!parts) c.drawImage(art as CanvasImageSource, 0, 0);
  else
    for (const b of parts) {
      const x0 = Math.max(0, Math.floor(b.x * ratio));
      const y0 = Math.max(0, Math.floor(b.y * ratio));
      const w = Math.min(art.width, Math.ceil((b.x + b.w) * ratio)) - x0;
      const h = Math.min(art.height, Math.ceil((b.y + b.h) * ratio)) - y0;
      if (w > 0 && h > 0) c.drawImage(art as CanvasImageSource, x0, y0, w, h, x0, y0, w, h);
    }
  c.restore();
}

/** One of the two screen-size pictures (the console, what stands in front of the lights). */
function sheet(c: Ctx, key: string, foot: number, paint: (g: Ctx) => void, ratio: number, parts?: readonly CbBox[]): void {
  const art = sprite(key, 390, foot, paint, ratio);
  if (art && typeof c.drawImage === "function") lay(c, art, 0, 0, ratio, parts);
  else paint(c);
}

/** The last ring drawn, cyan and gold, on one canvas each: it jumps 6 to 17 times a second, so most frames find it painted. */
const rings = new Map<string, { key: string; canvas: ArtCanvas }>();
function paintRing(c: Ctx, L: CbLook2, heatNow: number, t: number, seed: number, rgb: Rgb, core: string, a: number, low: boolean, unit: number): void {
  if (a <= 0.01) return;
  const heat = Math.ceil(heatNow * 40) / 40;
  const { x, y, r } = L.dial;
  const half = r + 30;
  const px = Math.ceil(half * 2 * unit);
  const beat = heat > 0.12 ? `${Math.floor(t * 11)}:${Math.floor(t * 5)}:${Math.floor(t * 1.5)}` : Math.floor(t * (heat > 0.02 ? 11 : 6));
  const key = `${px}:${seed}:${heat}:${beat}:${low}`;
  const kept = rings.get(core);
  c.save();
  c.globalAlpha = a;
  if (kept?.key === key) lay(c, kept.canvas, x - half, y - half, unit);
  else {
    const canvas = kept?.canvas.width === px ? kept.canvas : artCanvas(px, px);
    const g = canvas && (artContext(canvas) as Ctx | null);
    if (canvas && g && typeof c.drawImage === "function") {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, px, px);
      g.setTransform(unit, 0, 0, unit, (half - x) * unit, (half - y) * unit);
      ringArt(g, L, heat, t, seed, rgb, core, low);
      rings.set(core, { key, canvas });
      lay(c, canvas, x - half, y - half, unit);
    } else ringArt(c, L, heat, t, seed, rgb, core, low);
  }
  c.restore();
}

function paintLamps(c: Ctx, L: CbLook2, n: number, rgb: Rgb, core: string, a: number): void {
  if (n <= 0 || a <= 0) return;
  c.save();
  c.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const x = L.lampX[i]!;
    glow(c, x, L.lampY, L.lampR * 2.7, rgb, 0.85);
    c.fillStyle = radial(c, x, L.lampY, L.lampR * 0.2, L.lampR, rgb === GOLD ? [[0, "#FFFFFF"], [0.4, "#FFF0C8"], [1, "#E6BC76"]] : [[0, core], [0.36, rgba(rgb, 1)], [1, rgba(rgb, 0.94)]]);
    c.beginPath();
    c.arc(x, L.lampY, L.lampR - 1.6, 0, TAU);
    c.fill();
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    c.arc(x, L.lampY, L.lampR * 0.37, 0, TAU);
    c.fill();
    c.strokeStyle = rgb === GOLD ? "#FFFFFF" : "rgba(255,226,232,0.95)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(x, L.lampY, L.lampR, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** The chevrons either side: pointing in for a real surge, out for a false alarm. The same strokes but for their points. */
function paintChevrons(c: Ctx, L: CbLook2, inward: boolean, a: number, t: number): void {
  c.save();
  c.lineCap = "butt";
  c.lineJoin = "miter";
  const h = L.lampR * 0.6;
  for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = 195 + side * (107 + j * 10.2);
      const dir = inward ? -side : side;
      const beat = 0.72 + 0.28 * Math.sin(t * 7 - j * 0.9);
      c.globalAlpha = a * beat;
      for (const [w, col] of [[7, "rgba(255,40,74,0.3)"], [3.1, "#FF4A66"]] as const) {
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
}
function paintCharge(c: Ctx, L: CbLook2, pad: Pad, ring: number, mark: { lit: number; hit: number; miss: number }): void {
  const { x, y, r } = L.charge;
  const rgb = pad.gold > 0.5 ? GOLD : CYAN;
  const cold = pad.gold <= 0.5 && pad.lit < 0.02;
  const a = cold ? 0.62 : lerp(0.2, 1, pad.lit);
  c.save();
  if (pad.press > 0) {
    c.translate(x, y);
    c.scale(1 - 0.025 * pad.press, 1 - 0.025 * pad.press);
    c.translate(-x, -y);
  }
  glow(c, x, y, r * 1.42, rgb, 0.34 * pad.lit * (1 - 0.55 * pad.gold));
  c.fillStyle = radial(c, x, y, r * 0.08, r * 0.96, [[0, rgba(rgb, 0.66 * a * (1 - 0.7 * pad.gold))], [0.5, rgba(rgb, 0.34 * a * (1 - 0.7 * pad.gold))], [0.8, rgba(rgb, 0.17 * a * (1 - 0.6 * pad.gold))], [1, rgba(rgb, 0.06 * a)]]);
  c.beginPath();
  c.arc(x, y, r * 0.94, 0, TAU);
  c.fill();
  if (pad.lit < 0.35) {
    c.fillStyle = rgba([3, 6, 11], (cold ? 0.3 : 0.62) * (1 - pad.lit / 0.35));
    c.fill();
  }
  if (mark.hit > 0) glow(c, x, y, r * 0.8, [255, 240, 190], 0.8 * mark.hit);
  // The mark, then the ring that closes on it.
  c.beginPath();
  c.arc(x, y, r * 0.49, 0, TAU);
  strokeLight(c, mark.miss > 0 ? RED : GOLD, mark.miss > 0 ? "#FF9AAA" : "#FFFCE2", 2.6 + 1.8 * mark.hit, lerp(0.3, 1, pad.lit) * mark.lit, 5);
  c.beginPath();
  c.arc(x, y, r * ring, 0, TAU);
  const worn = pad.gold > 0.5 && pad.lit < 0.5;
  strokeLight(c, worn ? PALE : rgb, pad.lit > 0.5 ? "#F2FEFF" : worn ? "#FFF6DC" : rgba(rgb, 1), 3, lerp(worn ? 0.7 : cold ? 0.95 : 0.55, 1, pad.lit), 7);
  if (worn || cold) {
    // Its light lies on the top of the ring; the rim and the foot are dark.
    c.strokeStyle = linear(c, 0, y - r * ring, 0, y + r * ring, [[0, "rgba(4,5,9,0)"], [0.45, "rgba(4,5,9,0.3)"], [1, "rgba(4,5,9,0.55)"]]);
    c.lineWidth = 14;
    c.beginPath();
    c.arc(x, y, r * ring, 0, TAU);
    c.stroke();
    c.strokeStyle = "rgba(4,6,10,0.5)";
    c.lineWidth = r * 0.09;
    c.beginPath();
    c.arc(x, y, r * 0.965, 0, TAU);
    c.stroke();
  }
  const ink = pad.lit > 0.5 ? "#FFFFFF" : "rgba(255,255,255,0.5)";
  boltMark(c, x, y - r * 0.09, r * 0.35);
  c.fillStyle = ink;
  c.fill();
  words(c, "Charge", x, y + r * 0.22, clamp(r * 0.177, 13, 16), ink, 700);
  c.restore();
}

function paintBank(c: Ctx, L: CbLook2, pad: Pad): void {
  const b = L.bank;
  const x = b.x + b.w / 2;
  const y = b.y + b.h / 2 - 1;
  const rgb = pad.gold > 0.5 ? GOLD : WHITE_BLUE;
  c.save();
  if (pad.press > 0) {
    c.translate(x, y);
    c.scale(1 - 0.03 * pad.press, 1 - 0.03 * pad.press);
    c.translate(-x, -y);
  }
  glow(c, x, y, b.w * 0.92, rgb, 0.42 * pad.lit);
  rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 11, 10);
  c.fillStyle = radial(c, x, y, b.w * 0.12, b.w * 0.68, [[0, rgba(pad.gold > 0.5 ? GOLD : [168, 200, 210], 0.42 * pad.lit)], [0.6, rgba(pad.gold > 0.5 ? GOLD : [176, 200, 214], 0.4 * pad.lit)], [1, rgba(rgb, 0.8 * pad.lit)]]);
  c.fill();
  // Light pooling at the inside edge.
  if (pad.lit > 0.02) {
    c.save();
    rrect(c, b.x + 5, b.y + 5, b.w - 10, b.h - 11, 10);
    c.clip();
    for (const [w, a] of [[16, 0.2], [10, 0.34], [5, 0.55]] as const) {
      c.strokeStyle = rgba([232, 246, 255], a * pad.lit);
      if (pad.gold > 0.5) c.strokeStyle = rgba(GOLD, a * pad.lit);
      c.lineWidth = w;
      rrect(c, b.x + 7, b.y + 7, b.w - 14, b.h - 15, 8);
      c.stroke();
    }
    c.restore();
  }
  rrect(c, b.x + 4.4, b.y + 4.4, b.w - 8.8, b.h - 10, 10.5);
  strokeLight(c, rgb, pad.gold > 0.5 ? "#F0C878" : "#F6FBFF", 1.8, lerp(pad.gold > 0.5 ? 0.62 : 0.42, 1, pad.lit), 5);
  if (pad.lit < 0.02 || (pad.gold > 0.5 && pad.lit < 0.5)) {
    // Out: a dark face in fine borders, gold or steel.
    const line = pad.gold > 0.5 ? "214,164,84" : "196,212,224";
    rrect(c, b.x + 0.6, b.y + 0.6, b.w - 1.2, b.h - 2.4, 13);
    c.strokeStyle = "rgba(4,6,10,0.6)";
    c.lineWidth = 4;
    c.stroke();
    rrect(c, b.x + 7, b.y + 7, b.w - 14, b.h - 15.2, 8.5);
    c.fillStyle = linear(c, 0, b.y, 0, b.y + b.h, [[0, pad.gold > 0.5 ? "rgba(24,17,8,0.9)" : "rgba(12,15,20,0.9)"], [0.4, "rgba(6,7,10,0.9)"], [1, "rgba(5,7,11,0.9)"]]);
    c.fill();
    c.strokeStyle = `rgba(${line},0.55)`;
    c.lineWidth = 1.1;
    c.stroke();
    rrect(c, b.x + 9.6, b.y + 9.6, b.w - 19.2, b.h - 20.4, 6.5);
    c.strokeStyle = `rgba(${line},0.3)`;
    c.stroke();
  }
  const s = b.w / 118;
  const ink = lerp(0.42, 1, Math.max(pad.lit, 0));
  c.globalAlpha = ink;
  c.fillStyle = "#A9F3F8";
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
  words(c, "Bank", x, y + 21 * s, clamp(16 * s, 14, 17), "#FFFFFF", 700);
  c.restore();
}

/* ============================== The finishes ============================== */

/** Won at 150 and up (Joe, 24 Dec 2026: a score-only game); lost to the last surge that took anything, else to the clock. */
export function chargebankOutcome(s: Cb2State): "win" | "surge" | "time" {
  if (chargebank2Score(s) >= WIN_SCORE) return "win";
  return s.wipes > 0 || s.lostEnd > 0 ? "surge" : "time";
}
export function chargebank2HoldMs(s: Cb2State): number {
  if (!s.ended) return 0;
  return chargebankOutcome(s) === "win" ? CB_FINISH_WIN_MS : CB_FINISH_LOSS_MS;
}

function progress(c: Ctx, s: Cb2State, still: boolean): number {
  const end = roundEndNow("chargebank");
  if (end) return end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1;
  if (still) return 1;
  return clamp01(finishPlaqueAge(c, ((s.seed ^ s.banked) >>> 0) + 7) / chargebank2HoldMs(s));
}

function winFinish(c: Ctx, L: CbLook2, p: number, t: number, low: boolean): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 12) * 17;
  // Lightning wound round the disc, thinning as it settles.
  // The disc fills with a deep teal.
  const into = span(p, 0.02, 0.14);
  c.fillStyle = radial(c, x, y, 0, r * 0.686, [[0, rgba([10, 34, 44], 0.92 * into)], [0.7, rgba([8, 28, 38], 0.92 * into)], [1, rgba([7, 40, 52], 0.92 * into)]]);
  c.beginPath();
  c.arc(x, y, r * 0.68, 0, TAU);
  c.fill();
  const wind = lerp(0.95, 0.32, span(p, 0.7, 0.92)) * span(p, 0.03, 0.14);
  for (let j = 0; j < 3; j++) {
    c.save();
    c.translate(x, y);
    c.rotate(j * 1.05 + t * 0.25);
    c.scale(1, [0.98, 0.72, 0.52][j]!);
    trace(c, ringPath(0, 0, r * 0.6, 4.6, f + j * 9, 0, TAU, 11));
    c.closePath();
    c.restore();
    strokeLight(c, PALE, "#F6DFA6", 1.05, wind, low ? 1 : 1.6);
  }
  if (p > 0.02 && p < 0.3) shards(c, x, y, low ? 14 : 30, r * 0.95, span(p, 0.03, 0.3), 5, ["#FFF4C8", "#FFD877", "#FFFFFF"], 0.9);
  // Down to both controls, then up to the panel's terminals.
  const down = pulse(p, 0.05, 0.12, 0.28, 0.4) + 0.62 * pulse(p, 0.52, 0.58, 0.66, 0.78);
  const b = L.bank;
  if (down > 0) {
    for (const [x1, y1, sx, id] of [[L.charge.x, L.charge.y, x - r * 0.56, 1], [b.x + b.w / 2, b.y + b.h / 2, x + r * 0.56, 2]] as const) {
      trace(c, boltPath(sx, y + r * 0.7, x1, y1, 34, 40 + id + Math.floor(t * 7) * 3, 6));
      strokeLight(c, PALE, "#FFFFFF", 2.6, down, 5);
    }
  }
  const up = pulse(p, 0.22, 0.32, 0.66, 0.8);
  if (up > 0) {
    for (const side of [-1, 1]) {
      const tx = 195 + side * 155;
      trace(c, boltPath(x + side * r * 0.34, y - r * 0.7, tx, L.knobY, 46, 60 + side + Math.floor(t * 7) * 5, 6));
      strokeLight(c, PALE, "#FFFFFF", 2.9, up, 6);
      if (!low) {
        trace(c, boltPath(x + side * r * 0.42, y - r * 0.68, tx - side * 6, L.knobY + 10, 60, 80 + side + Math.floor(t * 9) * 5, 8));
        strokeLight(c, PALE, "#FFF0C4", 0.9, up * 0.7, 2);
      }
    }
  }
  // Two stars climb the side rails and meet over the panel.
  const climb = span(p, 0.2, 0.56);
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
      glow(c, xx, yy, 34, GOLD, 0.9);
      flare(c, xx, yy, 25, 34, 7, "#FFFDF0", 1);
    }
  }
  const star = pulse(p, 0.52, 0.6, 0.68, 0.78);
  if (star > 0) {
    const sy = L.knobY;
    glow(c, 195, sy, 86, GOLD, star);
    glow(c, 195, sy, 40, [255, 246, 220], star);
    flare(c, 195, sy, 180, 7, 7, "#FFFFFF", star);
    flare(c, 195, sy, 15, 92, 15, "#FFFFFF", star);
    flare(c, 195, sy, 46, 40, 6, "#FFF6D6", star * 0.8);
    shards(c, 195, sy, low ? 14 : 34, 130, span(p, 0.54, 0.82), 21, ["#FFF6D0", "#FFD36B"], 0.9);
  }
  // The mark itself: thrown in, over its size, then steady.
  const inn = span(p, 0.06, 0.2);
  if (inn > 0) {
    const over = 1 + 0.42 * pulse(p, 0.14, 0.32, 0.36, 0.58);
    c.save();
    c.translate(x, y);
    c.rotate(lerp(0.42, 0, easeOut(span(p, 0.08, 0.36))));
    const size = r * 0.86 * easeOut(inn) * over;
    glow(c, 0, 0, size * 0.56, [255, 236, 190], 0.6);
    boltMark(c, 0, 0, size);
    c.lineJoin = "round";
    for (const [w, a] of [[17, 0.09], [11, 0.15], [6, 0.3], [2.4, 0.6]] as const) {
      c.strokeStyle = rgba([255, 240, 200], a);
      c.lineWidth = w;
      c.stroke();
    }
    c.fillStyle = "#FFFEF6";
    c.fill();
    c.restore();
  }
}

/** The surge coming down off the two outer lamps into the dial. */
function strikeDown(c: Ctx, L: CbLook2, t: number, a: number, thick: number, low: boolean): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 8) * 7;
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? L.lampX[0] + 4 : L.lampX[2] - 4;
    trace(c, boltPath(x0, L.lampY, x + side * r * 0.36, y - r * 0.58, 26, 11 + side + f, 6));
    strokeLight(c, [255, 74, 116], "#FFF0F4", thick * 1.15, a, 6);
    if (!low) {
      trace(c, boltPath(x0, L.lampY + 6, x + side * r * 0.66, y - r * 0.4, 44, 31 + side + f, 7));
      strokeLight(c, RED, "#FF9DB0", thick * 0.55, a * 0.8, 4);
    }
  }
}
/** Arcs crawling round the housing's shoulders. */
function shoulders(c: Ctx, L: CbLook2, t: number, a: number): void {
  const { x, y, r } = L.dial;
  const f = Math.floor(t * 7) * 3;
  for (const [i, mid] of [-2.36, -0.78, 0.78, 2.36].entries()) {
    trace(c, ringPath(x, y, r * 1.06, 3, 70 + i + f, mid - 0.52, mid + 0.52, 7));
    strokeLight(c, RED, "#FF8FA4", 1.8, a, 5);
  }
}

function lossFinish(c: Ctx, L: CbLook2, cause: "surge" | "time", p: number, t: number, low: boolean): void {
  const { x, y, r } = L.dial;
  const on = span(p, 0.02, 0.1);
  const fade = lerp(1, 0.3, span(p, 0.5, 0.86));
  strikeDown(c, L, t * (p > 0.86 ? 0 : 1), on * fade, lerp(2.8, 1.8, span(p, 0.5, 0.8)), low);
  shoulders(c, L, p > 0.86 ? 0 : t, on * fade);
  // Through the dial and out of both controls.
  const out = pulse(p, 0.2, 0.32, 0.62, 0.84);
  if (out > 0) {
    const b = L.bank;
    for (const [x1, y1, side] of [[L.charge.x + 18, L.charge.y - 14, -1], [b.x + b.w / 2, b.y + b.h * 0.36, 1]] as const) {
      const lead = span(p, 0.2, 0.36);
      trace(c, boltPath(x + side * r * 0.74, lerp(y - r * 0.4, y, span(p, 0.5, 0.62)), x1, y1, 44, 90 + side + Math.floor(t * 7) * 3, 6), 0, lead);
      strokeLight(c, [255, 74, 116], "#FFEAF0", 3, out, 6);
    }
  }
  if (cause === "surge") {
    // What was held is torn out: rings of lightning run in, then the star breaks.
    for (let j = 0; j < 3; j++) {
      const k = span(p, 0.08 + j * 0.05, 0.4 + j * 0.03);
      if (k <= 0 || k >= 1) continue;
      trace(c, ringPath(x, y, lerp(r * 0.76, r * 0.1, k), 3.4, 120 + j + Math.floor(t * 9), 0, TAU, 9));
      c.closePath();
      strokeLight(c, RED, "#FF8CA6", 1.8, Math.min(1, (1 - k) * 2), 4);
    }
    const star = pulse(p, 0.14, 0.36, 0.44, 0.62);
    if (star > 0) {
      glow(c, x, y, r * 0.62, RED, star);
      const core = p < 0.42 ? "#FFB6EC" : "#FF5C82";
      flare(c, x, y, r * 0.66, 3.6, 4, core, star);
      flare(c, x, y, r * 0.075, r * 0.6, 12, core, star);
      glow(c, x, y, 26, [255, 150, 205], star);
      if (p < 0.44) {
        flare(c, x, y, r * 0.045, r * 0.34, 7, "#FFFFFF", star);
        glow(c, x, y, 17, [255, 255, 255], star);
      }
    }
    shards(c, x, y, low ? 18 : 46, r * 0.62, span(p, 0.32, 0.56), 15, ["#FF4F78", "#FF86A2", "#FF2A5C"], 1.2);
  } else {
    // The clock's line across the disc: one last beat, then it breaks.
    const line = pulse(p, 0.12, 0.3, 0.38, 0.52);
    if (line > 0) {
      const at = (xx: number) => {
        const d = (xx - x) / (r * 0.68);
        const beat = Math.exp(-((d * 5) ** 2)) * -20 + Math.exp(-(((d + 0.42) * 7) ** 2)) * 8 + Math.exp(-(((d - 0.4) * 7) ** 2)) * 9;
        return y + beat + (hash(Math.round(xx), Math.floor(t * 10)) - 0.5) * 4;
      };
      c.beginPath();
      for (let xx = x - r * 0.67; xx <= x + r * 0.67; xx += 5) c.lineTo(xx, at(xx));
      strokeLight(c, RED, "#FFD3E0", 3, line, 8);
    }
    shards(c, x, y, low ? 14 : 34, r * 0.6, span(p, 0.32, 0.6), 25, ["#FF4F78", "#FF86A2"], 1.2);
  }
  const fall = span(p, 0.46, 0.84);
  if (fall > 0 && fall < 1) shards(c, x, y + r * 0.4, low ? 12 : 30, r * 1.7, fall, 44, ["#FF4F6E", "#D9234A"], 0.8, 90);
  // What is left: the disc's rim in two halves, bright where the clock ran out, thin where the surge went through.
  const rim = span(p, 0.06, cause === "time" ? 0.3 : 0.2);
  if (rim > 0) {
    const R = r * (cause === "time" ? lerp(1.05, 0.765, easeOut(rim)) : 0.755);
    const open = cause === "time" ? 0.09 : lerp(0.3, 0.48, span(p, 0.5, 0.86));
    for (const s of [0, Math.PI]) {
      c.beginPath();
      c.arc(x, y, R, s + open, s + Math.PI - open);
      strokeLight(c, RED, cause === "time" ? "#FF6E9E" : "#FF5C7C", cause === "time" ? 5 : 2.2, rim, cause === "time" ? 7 : 5);
    }
  }
}

/* ============================== One frame ============================== */

/** Presentation only: what the dial held on the last live frame of this canvas (a finish starts from it). */
const lastLive = new WeakMap<object, { charge: number; held: number; lit: number; inward: boolean }>();

/** The whole console for one state. The context is in the world's units (WORLD_W × WORLD_H), however they are stretched. */
export function drawChargebank2(ctx: CanvasRenderingContext2D, s: Cb2State): void {
  const c = ctx;
  const still = reducedMotion() || Boolean(roundEndNow("chargebank")?.still);
  const low = arcadeReducedEffects();
  const sx = screenScale(c);
  const sy = screenScaleY(c);
  const unit = sx;
  const foot = (WORLD_H * sy) / unit;
  const L = cbLook2Layout(foot);
  const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
  const p = s.ended ? progress(c, s, still) : 0;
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
  const bars = ended ? (outcome === "win" ? 4 : 0) : s.charge > 0 ? 4 : 0;
  if (bars > 0) {
    c.fillStyle = P.gold > 0.5 ? "#FFE88E" : "#1FE4F8";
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
    c.strokeStyle = rgba(RED, 0.34);
    c.lineWidth = dr * 0.2;
    c.beginPath();
    c.arc(dx, dy, dr * 0.79, 0, TAU);
    c.stroke();
    glow(c, dx - dr * 0.54, dy - dr * 0.54, dr * 0.34, RED, 0.9);
    glow(c, dx + dr * 0.54, dy - dr * 0.54, dr * 0.34, RED, 0.9);
    // The disc stays black.
    c.fillStyle = "rgba(3,4,8,0.86)";
    c.beginPath();
    c.arc(dx, dy, dr * 0.684, 0, TAU);
    c.fill();
    dash(c, [dr * 0.075, dr * 0.032]);
    c.beginPath();
    c.arc(dx, dy, dr * 0.9, 0, TAU);
    c.strokeStyle = "#FF3D60";
    c.lineWidth = 3;
    c.stroke();
    dash(c, []);
    c.strokeStyle = "rgba(255,70,104,0.8)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(dx, dy, dr * 0.822, 0, TAU);
    c.stroke();
    c.restore();
  }
  const share = charge / CB_CMAX;
  paintCells(c, L, ended && outcome === "win" ? Math.max(share, into) : share, P.gold > 0.5 ? GOLD : CYAN, P.gold > 0.5 ? "#FFD98A" : "#22F2FF", P.red > 0 ? 1 - P.red : 1);
  if (deposit > 0) paintCells(c, L, 1, GOLD, "#FFDC92", deposit * (clutched ? 1 : 0.55));
  const seed = s.seed & 1023;
  if (P.red < 1) {
    paintRing(c, L, heat, t, seed, CYAN, "#D8FDFF", (1 - P.red) * (1 - P.gold * (ended ? 1 : 0.9)), low, unit * ratio);
    if (P.gold > 0) paintRing(c, L, ended ? 0.72 : 0.6, t, seed + 3, PALE, "#FFFFFF", P.gold * (1 - P.red), low, unit * ratio);
  }

  // The disc's figures: what a bank would secure now and its multiplier; just after one, what it secured.
  if (!ended) {
    const showDeposit = bankAge >= 0 && bankAge < 48 && s.charge === 0;
    const numY = dy + (showDeposit ? 0 : 1);
    if (showDeposit) {
      const plain = clutched ? Math.ceil((s.lastBankValue * CB_CLUTCH_DEN) / CB_CLUTCH_NUM) : s.lastBankValue;
      words(c, "Banked", dx, dy - dr * 0.29, 15, "#A9B8C6", 700);
      lit(c, `+${cbNum(s.lastBankValue)}`, dx, numY, dr * 0.262, GOLD, "#FFD98C", 1, dr * 1.24);
      if (clutched && s.lastBankValue > plain) lit(c, "+25%", dx, dy + dr * 0.3, dr * 0.112, GOLD, "#F4CB7C");
    } else {
      const col: Rgb = wipe > 0 ? RED : CYAN;
      lit(c, cbNum(cbValue(s.charge, s.held, s.lv.multTicks)), dx, numY, dr * 0.286, col, "#FFFFFF", 1, dr * 1.22);
      lit(c, `×${(mult / 100).toFixed(2)}`, dx, dy + dr * 0.3, dr * 0.115, col, wipe > 0 ? "#FF4A68" : "#35DDF4");
    }
  }

  // The panel: the total secured and its cells to the deal's target.
  if (!ended) {
    const filled = Math.floor(clamp01(s.banked / s.target) * 29);
    glow(c, 195, L.totalY + 4, L.screen.h * 1.15, GOLD, 0.2 + 0.35 * deposit);
    lit(c, cbNum(s.banked), 195, L.totalY, L.totalSize, GOLD, "#FFD98C", 1, L.screen.w - 24);
    if (filled > 0) {
      const w = L.bar.w / 29;
      c.fillStyle = rgba(GOLD, 0.2);
      c.fillRect(L.bar.x - 4, L.bar.y - 4, filled * w + 7, L.bar.h + 8);
      c.fillStyle = "#FFF08F";
      for (let i = 0; i < filled; i++) c.fillRect(L.bar.x + i * w, L.bar.y, w - 1.3, L.bar.h);
    }
  } else {
    c.fillStyle = "#040509";
    rrect(c, L.screen.x, L.screen.y, L.screen.w, L.screen.h, 8);
    c.fill();
    paintBraid(c, L, t, 1, outcome === "win" ? into : 0.45 * into * (1 - 0.4 * span(p, 0.5, 0.85)));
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
    c.fillStyle = linear(c, L.strip.x, 0, L.strip.x + L.strip.w, 0, [[0, "rgba(120,8,30,0.12)"], [0.2, "rgba(150,10,38,0.36)"], [0.42, "rgba(190,14,48,0.6)"], [0.58, "rgba(190,14,48,0.55)"], [0.8, "rgba(150,10,38,0.36)"], [1, "rgba(120,8,30,0.12)"]]);
    c.fill();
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
  const past = last && s.tick - last.hit <= s.lv2.nearTicks ? (s.tick - last.hit) / s.lv2.nearTicks : null;
  const closing = next && s.tick >= next.from ? clamp01((s.tick - next.from) / Math.max(1, next.hit - next.from)) : 0;
  // The ring meets the mark on the pulse's own tick; a late press still counts while it sinks through it.
  const ring = past !== null && last && s.tick > last.hit && !(next && s.tick - next.from > s.lv2.nearTicks) ? lerp(0.49, 0.42, past) : lerp(0.9, 0.49, closing);
  const pressed = !ended && tapAge >= 0 && tapAge < 9 ? 1 - tapAge / 9 : 0;
  const onMark = Math.abs((next && next.hit - s.tick < (last ? s.tick - last.hit : 1e9) ? next.hit : last?.hit ?? -99) - s.tick) <= s.lv2.onTicks;
  const spentHere = s.pi === s.spent;
  paintCharge(c, L, { lit: ended ? 1 - into : 1 - off, gold: Math.max(goldAll, 0), press: pressed }, ended ? lerp(0.73, 0.81, into) : ring, {
    lit: ended ? 1 : spentHere && !onMark ? 0.6 : 1,
    hit: ended ? 0 : Math.max(pressed * (s.lastPress === CB2_PRESS_MISS ? 0 : 1), onMark && !spentHere ? 0.35 : 0),
    miss: !ended && s.lastPress === CB2_PRESS_MISS && tapAge >= 0 && tapAge < 16 ? 1 : 0,
  });
  paintBank(c, L, { lit: ended ? 1 - into : 1 - off, gold: Math.max(goldAll, deposit > 0.5 && clutched ? 1 : 0), press: !ended && bankAge >= 0 && bankAge < 9 ? 1 - bankAge / 9 : 0 });

  // What the last press added, or what the surge just took.
  if (!ended && wipe > 0) words(c, `−${cbNum(s.lastWipeValue)}`, L.gain.x, L.gain.y, 16, rgba([255, 62, 92], wipe), 700);
  else if (!ended && s.lastPress === CB2_PRESS_MISS && tapAge >= 0 && tapAge < 24) words(c, "MISS", L.gain.x, L.gain.y, 14, rgba([255, 110, 132], 1 - span(tapAge, 12, 24)), 700);
  else if (fed > 0) words(c, `+${cbNum(s.lastGain)}`, L.gain.x, L.gain.y, 16, rgba([46, 220, 244], fed), 700);

  if (wipe > 0) {
    strikeDown(c, L, t, wipe, 2.4, low);
    shoulders(c, L, t, wipe);
  }
  if (outcome === "win") {
    // The controls sink into the dark at the console's foot.
    const top = L.charge.y - L.charge.r;
    c.fillStyle = linear(c, 0, top, 0, foot, [[0, "rgba(3,4,8,0)"], [0.3, `rgba(3,4,8,${(0.3 * into).toFixed(3)})`], [0.75, `rgba(3,4,8,${(0.5 * into).toFixed(3)})`], [1 - FOOT_FADE / (foot - top), `rgba(3,4,8,${(0.62 * into).toFixed(3)})`], [1, "rgba(3,4,8,0)"]]);
    c.fillRect(0, top, 390, foot - top);
    winFinish(c, L, p, t, low);
  } else if (outcome) {
    // The console goes dark round what is left of the dial.
    dim(c, L, foot, 0.32 * into + 0.42 * span(p, 0.5, 0.88), "all");
    lossFinish(c, L, outcome, p, t, low);
  }
  additive(c, false);
  c.restore();
}

/** Every darkening is gone again by the arena's foot, so nothing shows where the scene carries on below it. */
const FOOT_FADE = 34;

/** The console dimmed: all of it under the panel, or (a win) only behind the controls' light. */
function dim(c: Ctx, L: CbLook2, foot: number, a: number, which: "all" | "under"): void {
  if (a <= 0) return;
  if (which === "under") {
    c.fillStyle = linear(c, 0, L.gain.y - 10, 0, foot, [[0, "rgba(2,3,7,0)"], [0.4, `rgba(2,3,7,${(a * 0.8).toFixed(3)})`], [1 - FOOT_FADE / (foot - L.gain.y + 10), `rgba(2,3,7,${a.toFixed(3)})`], [1, "rgba(2,3,7,0)"]]);
    c.fillRect(0, L.gain.y - 10, 390, foot - L.gain.y + 10);
    return;
  }
  const y0 = L.strip.y - 8;
  c.fillStyle = linear(c, 0, y0, 0, y0 + 60, [[0, "rgba(1,2,5,0)"], [1, `rgba(1,2,5,${a.toFixed(3)})`]]);
  // The controls keep their light.
  const y1 = L.charge.y - L.charge.r - 34;
  c.fillRect(0, y0, 390, y1 - y0);
  const rest = `rgba(1,2,5,${(a * 0.22).toFixed(3)})`;
  c.fillStyle = linear(c, 0, y1, 0, foot, [[0, `rgba(1,2,5,${a.toFixed(3)})`], [48 / (foot - y1), rest], [1 - FOOT_FADE / (foot - y1), rest], [1, "rgba(1,2,5,0)"]]);
  c.fillRect(0, y1, 390, foot - y1);
}

/** The scene round the console: the same field carried down to the screen's foot (and out to the sides on a computer). */
export function chargebank2Scene(c: Ctx, x0: number, y0: number, x1: number, y1: number, world: number): void {
  paintField(c, x0, Math.min(0, y0), x1 - x0, world);
  c.fillStyle = "#0F1F30";
  if (y1 > world) c.fillRect(x0, world, x1 - x0, y1 - world);
  c.strokeStyle = "rgba(52,84,98,0.5)";
  c.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    for (const x of [10 + i * 7, 380 - i * 7]) {
      c.beginPath();
      c.moveTo(x, world);
      c.lineTo(x, y1);
      c.stroke();
    }
  }
}
export const CB2_WORLD = { w: WORLD_W, h: WORLD_H } as const;
