/**
 * The Reactor's art (19 Dec 2026; the signed round-4 mockup, option A: docs/mockups/new-games-dec-2026/src/pages/
 * reactor.js): the control room drawn on one canvas, top to bottom: the Action HUD's pills, the core row (the bezel
 * core with its conduits; from Normal the turbine on the left conduit, from Hard the reserve tank and on Expert the
 * backup on the right), the three glass gauge tubes (heat, power, pressure), the alarm strip, then the band of backlit
 * keys (the signed three on the bottom rank; Steam, Refill and Start in a top rank, each in a fixed column).
 *
 * Display only: it reads the sim's state and never writes it. Its animation clock is the sim's own tick, so a frame of
 * a given state always looks the same. The stage hit-tests the same layout (rcLayout), so a key or a step tile is
 * exactly where it is drawn.
 */
import { drawReactor2 } from "./reactor2.renderer";
import type { CanvasSize } from "./engine";
import { ARCADE_FX_DISPLAY_FONT, arcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import { drawActionHud, type ActionChip } from "./actionHud.renderer";
import { drawFinishPlaque, finishPlaqueAge, finishPlaqueLive } from "./finishPlaque.renderer";
import { reducedMotion } from "./art.renderer";
import {
  rcBand, rcInBand, rcKeyChip, rcAllSafe, rcDoubling, rcPeak, rcRate, rcStripe, rcTune, rcRules, rcBit, RC_ALARM_TITLES, RC_FULL, RC_GEN, RC_HEAT, RC_KEY_COOL, RC_KEY_NAMES,
  RC_KEY_REFILL, RC_KEY_START, RC_KEY_STEAM, RC_KEY_VENT, RC_KEY_RODS, RC_POWER, RC_PRESS, RC_STEP_NAMES, RC_SYSTEM_NAMES,
  RC_REV_BET, RC_REV_PEAK, RC_TANK, RC_TRACE_EVERY, RC_TURB, RC_DEM_WARN, RC_RUN_TICKS, rcCleanAlarms,
  rcInit,
  type RcState,
} from "./reactor";

const FONT = ARCADE_FX_DISPLAY_FONT;
const font = (size: number, weight = 700) => `${weight} ${size}px ${FONT}`;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const f01 = (v: number) => clamp(v / RC_FULL, 0, 1);

/* ---- The systems' looks (the mockup's GA and PAD_COL) ---- */
export const RC_SYS_LOOK = [
  { name: "HEAT", col: "#ff8a2b", hi: "#ffd0a0" },
  { name: "POWER", col: "#e2c07a", hi: "#fff0c0" },
  { name: "PRESSURE", col: "#58c4ff", hi: "#c8ecff" },
  { name: "TURBINE", col: "#a98bff", hi: "#e2d6ff" },
  { name: "RESERVE", col: "#3ee8c0", hi: "#c4fff0" },
  { name: "BACKUP", col: "#ff7ac8", hi: "#ffd6ee" },
] as const;
const PAD_COL: readonly (readonly [string, string, string])[] = [
  ["#f6e2ab", "#c9a050", "#3a2c0a"],
  ["#b8f6ff", "#22c8e8", "#06303a"],
  ["#dbe6ff", "#8aa4e8", "#1a2450"],
  ["#e2d6ff", "#a98bff", "#241a4a"],
  ["#c4fff0", "#3ee8c0", "#06342a"],
  ["#ffd6ee", "#ff7ac8", "#3a0f2a"],
];
/** What each key moves: [up?, system, small]; from Normal the side effects, Coolant's reserve from Hard. */
function keyFx(k: number, sys: number, one: boolean): [boolean, number, boolean][] {
  const all: [boolean, number, boolean][][] = [
    [[true, RC_POWER, false], [true, RC_HEAT, true]],
    [[false, RC_HEAT, false], [false, RC_POWER, true]],
    [[false, RC_PRESS, false], [false, RC_POWER, true]],
    [[true, RC_TURB, false], [false, RC_PRESS, true]],
    [[true, RC_TANK, false], [false, RC_POWER, true]],
    [[true, RC_GEN, false]],
  ];
  const fx = all[k]!;
  if (one) return fx.slice(0, 1);
  if (k === RC_KEY_COOL && sys >= 5) return [...fx, [false, RC_TANK, true]];
  return fx;
}

const MODE = {
  calm: { glow: "#22e4ff", g1: "#eaffff", g2: "#2ad4e8", g3: "#0a4a68", ring: "#22e4ff", amb: "rgba(34,228,255,0.16)" },
  hot: { glow: "#ff4a2b", g1: "#fff0c0", g2: "#ff8a2b", g3: "#8a1a14", ring: "#ff6a2b", amb: "rgba(255,74,43,0.26)" },
  melt: { glow: "#ff2d3d", g1: "#ffffff", g2: "#fff1b0", g3: "#d02030", ring: "#ff4d5e", amb: "rgba(255,45,61,0.4)" },
  win: { glow: "#f6e2ab", g1: "#fffdf0", g2: "#f6e2ab", g3: "#a8843e", ring: "#e2c07a", amb: "rgba(246,226,171,0.28)" },
} as const;
type Mode = keyof typeof MODE;

/* ================================ Layout ================================ */

export interface RcRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface RcKeyRect extends RcRect {
  key: number;
  kind: "full" | "short";
}
export interface RcLayout {
  w: number;
  h: number;
  /** The world's height (above the key band) and the band's. */
  worldH: number;
  bandY: number;
  bandH: number;
  top: number;
  coreH: number;
  stripH: number;
  stripY: number;
  gTop: number;
  gBot: number;
  cy: number;
  R: number;
  pipeL: number;
  pipeR: number;
  turb: { cx: number; cy: number; r: number } | null;
  tank: { cx: number; y0: number; w: number; h: number } | null;
  gen: { cx: number; cy: number; r: number } | null;
  cols: { x0: number; colW: number }[];
  keys: RcKeyRect[];
}

/** The layout at a canvas size for a level's systems (the stage hit-tests the same rectangles it draws). */
export function rcLayout(w: number, h: number, sys: number): RcLayout {
  const tall = h > 650;
  const bandH = sys < 4 ? clamp(Math.round(h * 0.18), 100, 122) : (tall ? 66 : 58) + 6 + (tall ? 98 : 80) + 10;
  const worldH = h - bandH;
  const top = 48;
  const stripH = 100;
  const more = sys >= 4;
  const coreH = more ? clamp(Math.round(worldH * 0.22), 96, 140) : clamp(Math.round(worldH * 0.2), 92, 132);
  const stripY = worldH - 10 - stripH;
  const gTop = top + coreH + 6;
  const gBot = stripY - 10;
  const cy = top + coreH / 2;
  const R = coreH * (more ? 0.31 : 0.34);
  const cx = w / 2;
  const ring = R * 1.55;
  let pipeL = 10;
  let pipeR = w - 10;
  let turb: RcLayout["turb"] = null;
  let tank: RcLayout["tank"] = null;
  let gen: RcLayout["gen"] = null;
  if (more) {
    // Never below 0: on a canvas narrower than about 190 px (a layout in flight) the sum goes negative and ctx.arc throws.
    const r = Math.max(0, Math.min(coreH * 0.37, (cx - ring - 22) / 2 - 2));
    turb = { cx: 12 + r * 1.14 + 4, cy: cy - 7, r };
    pipeL = turb.cx + r * 1.1;
    if (sys >= 5) {
      const th = coreH * 0.72;
      tank = { cx: cx + ring + 26, y0: cy - th / 2 - 7, w: 26, h: th };
    }
    if (sys >= 6) {
      const gr = Math.max(0, Math.min(coreH * 0.3, (w - 12 - (cx + ring + 44)) / 2 - 6));
      gen = { cx: w - 12 - gr * 1.16 - 2, cy: cy - 7, r: gr };
      pipeR = gen.cx - gr * 1.1;
    }
  }
  const gap = 10;
  const colW = (w - 24 - 2 * gap) / 3;
  const cols = [0, 1, 2].map((i) => ({ x0: 12 + i * (colW + gap), colW }));
  // The keys: the signed three on the bottom rank; the top rank's keys each in its own column (Steam, Refill, Start).
  const W = w - 24;
  const kGap = 8;
  const keys: RcKeyRect[] = [];
  const bandY = worldH;
  const row = (list: number[], y: number, hgt: number, kind: RcKeyRect["kind"], fixed: boolean) => {
    const n = fixed ? 3 : list.length;
    const pw = (W - (n - 1) * kGap) / n;
    list.forEach((k, i) => {
      const ci = fixed ? k - 3 : i;
      keys.push({ key: k, kind, x: 12 + ci * (pw + kGap), y: bandY + y, w: pw, h: hgt });
    });
  };
  if (!more) row([0, 1, 2], 0, bandH - 10, "full", false);
  else {
    const topH = tall ? 66 : 58;
    row([3, 4, 5].filter((k) => k < sys), 0, topH, "short", true);
    row([0, 1, 2], topH + 6, bandH - 10 - topH - 6, "full", false);
  }
  return { w, h, worldH, bandY, bandH, top, coreH, stripH, stripY, gTop, gBot, cy, R, pipeL, pipeR, turb, tank, gen, cols, keys };
}

/** The key under a point (the lit key inside its bezel), or null. */
export function rcKeyAt(layout: RcLayout, x: number, y: number): number | null {
  for (const k of layout.keys) if (x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h) return k.key;
  return null;
}

/** The alarm strip's step tiles (n of them). */
export function rcTileRects(layout: RcLayout, n: number): RcRect[] {
  const x = 12;
  const w = layout.w - 24;
  const by = layout.stripY + 31;
  // The signed 12 px inset and 6 px gaps; on a narrow phone, 6 and 4 so six tiles stay at least 44 px wide.
  const wide = (w - 24 - (n - 1) * 6) / n >= 44;
  const pad = wide ? 12 : 6;
  const gap = wide ? 6 : 4;
  const sw = (w - 2 * pad - (n - 1) * gap) / n;
  const sy = by + 11;
  const sh = layout.stripY + layout.stripH - sy - 9;
  return Array.from({ length: n }, (_, i) => ({ x: x + pad + i * (sw + gap), y: sy, w: sw, h: sh }));
}

/** The step tile under a point while an alarm is up, or null. */
export function rcTileAt(layout: RcLayout, state: RcState, x: number, y: number): number | null {
  if (state.alarm < 0) return null;
  const n = state.deal.alarms[state.alarm]!.steps.length;
  // The whole strip takes the touch (a tile's 6 px gaps and the strip's edges go to the nearest tile).
  if (y < layout.stripY || y > layout.stripY + layout.stripH) return null;
  const rects = rcTileRects(layout, n);
  let best = 0;
  let bestD = Infinity;
  rects.forEach((r, i) => {
    const d = x < r.x ? r.x - x : x > r.x + r.w ? x - r.x - r.w : 0;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return y >= rects[0]!.y - 6 ? best : null;
}

/* ================================ Small shapes ================================ */

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(r, w / 2, h / 2)));
}
function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, col: string, wdt: number) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = col;
  ctx.lineWidth = wdt;
  ctx.stroke();
}
function text(ctx: CanvasRenderingContext2D, x: number, y: number, s: string, size: number, weight: number, fill: string, align: CanvasTextAlign = "left") {
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}
function tickMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, sw = 2.4) {
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.5, cy);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.42);
  ctx.lineTo(cx + r * 0.55, cy - r * 0.45);
  ctx.strokeStyle = col;
  ctx.lineWidth = sw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}
function crossMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string, sw = 2.4) {
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy - r * 0.42);
  ctx.lineTo(cx + r * 0.42, cy + r * 0.42);
  ctx.moveTo(cx + r * 0.42, cy - r * 0.42);
  ctx.lineTo(cx - r * 0.42, cy + r * 0.42);
  ctx.strokeStyle = col;
  ctx.lineWidth = sw;
  ctx.lineCap = "round";
  ctx.stroke();
}
function warnTri(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, col: string) {
  ctx.beginPath();
  ctx.moveTo(x, y - sz * 0.55);
  ctx.lineTo(x + sz * 0.6, y + sz * 0.45);
  ctx.lineTo(x - sz * 0.6, y + sz * 0.45);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  line(ctx, x, y - sz * 0.2, x, y + sz * 0.1, "#fff", 2);
  ctx.beginPath();
  ctx.arc(x, y + sz * 0.27, 1.2, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
}
/** The status badge every system wears: green tick in band, red cross out (shape as well as colour). */
function badge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, ok: boolean) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? "#16c35b" : "#ff5a6e";
  ctx.fill();
  ctx.strokeStyle = "#05070e";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (ok) tickMark(ctx, cx, cy, r * 1.15, "#fff", 2);
  else crossMark(ctx, cx, cy, r * 1.15, "#fff", 2);
}
function tri(ctx: CanvasRenderingContext2D, x: number, y: number, up: boolean, w: number, hh: number, col: string, op = 1) {
  ctx.beginPath();
  if (up) {
    ctx.moveTo(x, y - hh / 2);
    ctx.lineTo(x + w, y + hh / 2);
    ctx.lineTo(x - w, y + hh / 2);
  } else {
    ctx.moveTo(x, y + hh / 2);
    ctx.lineTo(x + w, y - hh / 2);
    ctx.lineTo(x - w, y - hh / 2);
  }
  ctx.closePath();
  ctx.globalAlpha = op;
  ctx.fillStyle = col;
  ctx.fill();
  ctx.globalAlpha = 1;
}
function arc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, a0: number, a1: number, col: string, wdt: number, cap: CanvasLineCap = "butt") {
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a1);
  ctx.strokeStyle = col;
  ctx.lineWidth = wdt;
  ctx.lineCap = cap;
  ctx.stroke();
}

/** Each system's glyph: flame, bolt, dial, rotor, drop, ~ in a ring (the mockup's gGlyph, in a 20-unit box). */
const GLYPHS: readonly string[] = [
  "M0 -9C5 -4 7 0 6 4A6 6 0 0 1 -6 4C-7 0 -4 -3 -2 -5C-2 -2 -1 0 1 0C2 -3 1 -6 0 -9Z",
  "M2 -9L-6 1.5H-0.5L-2 9L6 -2H1Z",
  "",
  "",
  "M0 -9C4 -3 6.5 0 6.5 3.5A6.5 6.5 0 0 1 -6.5 3.5C-6.5 0 -4 -3 0 -9Z",
  "",
];
const pathCache = new Map<string, Path2D>();
const P2 = (d: string): Path2D => {
  let p = pathCache.get(d);
  if (!p) pathCache.set(d, (p = new Path2D(d)));
  return p;
};
export function sysGlyph(ctx: CanvasRenderingContext2D, gi: number, x: number, y: number, sz: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sz / 20, sz / 20);
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (GLYPHS[gi]) ctx.fill(P2(GLYPHS[gi]!));
  else if (gi === RC_PRESS) {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(4.5, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (gi === RC_TURB) {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * 2 * Math.PI) / 3);
      ctx.fill(P2("M0 0C2 -4 6 -7 8.5 -5C9 -3 5 -1 0 0Z"));
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = "#06080f";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.stroke(P2("M-4.5 0.5C-3 -3.5 -1 -3.5 0 0S3 3.5 4.5 -0.5"));
  }
  ctx.restore();
}
/** A step's glyph by its kind (Valve, Pump, Scram, Relay, Seal, Vent). */
const STEP_PATHS: Record<string, string> = {
  Valve: "M-9 0H-6M6 0H9M0 -6V-9M-3 -9H3",
  Pump: "M0 -3.5A3.5 3.5 0 1 1 -3 2M0 -3.5L-3 -5.5M0 -3.5L-2 -0.5",
  Scram: "M-6 -8V2M0 -8V6M6 -8V2M-4 6L0 10L4 6",
  Relay: "M-9 3H-4L-1 -5L3 5L6 -3H9",
  Seal: "M-3.5 -2V-5A3.5 3.5 0 0 1 3.5 -5V-2",
  Vent: "M-8 6C-4 0 -4 0 0 -6M0 6C4 0 4 0 8 -6M-8 -2L-4 -6",
};
function stepGlyph(ctx: CanvasRenderingContext2D, kind: string, cx: number, cy: number, col: string, sz: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sz / 20, sz / 20);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (kind === "Valve") {
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "Pump") {
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "Seal") {
    ctx.beginPath();
    ctx.roundRect(-6, -2, 12, 9, 2);
    ctx.stroke();
  }
  ctx.stroke(P2(STEP_PATHS[kind] ?? STEP_PATHS["Vent"]!));
  ctx.restore();
}
/** Each key's icon (the mockup's padIcon). */
const KEY_ICONS: readonly string[] = [
  "M-9 10V-4M0 10V-9M9 10V-4",
  "M0 -11V11M-9.5 -5.5L9.5 5.5M-9.5 5.5L9.5 -5.5M-3 -9L0 -6L3 -9M-3 9L0 6L3 9",
  "M-10 8C-6 2 -6 2 -10 -4M-1 8C3 2 3 2 -1 -4M8 8C12 2 12 2 8 -4M-6 -9L-1 -12L4 -9",
  "M-10 6C-7 2 -7 -1 -10 -5M-4 6C-1 2 -1 -1 -4 -5",
  "M-3 -11C1 -5 4 -2 4 2A7 7 0 0 1 -10 2C-10 -2 -7 -5 -3 -11ZM8 8V-6M4 -2L8 -6L12 -2",
  "M-5.5 -7A9 9 0 1 0 5.5 -7M0 -11V-1",
];
function keyIcon(ctx: CanvasRenderingContext2D, k: number, x: number, y: number, sc: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(P2(KEY_ICONS[k]!));
  if (k === RC_KEY_RODS) {
    ctx.lineWidth = 3.5;
    ctx.stroke(P2("M-9 -8V-6M0 -13V-11M9 -8V-6"));
  } else if (k === RC_KEY_STEAM) {
    ctx.beginPath();
    ctx.arc(6, 1, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.stroke(P2("M6 1L6 -4.5M6 1L10.8 3.8M6 1L1.2 3.8"));
  }
  ctx.restore();
}

/** A tiny seeded sequence for decoration (bubbles, arcs), the same every frame. */
function deco(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ================================ The view ================================ */

/** A fixed calm state for the tile: Normal, the turbine on its demand. */
function rcInitTile(): RcState {
  const s = rcInit(7, "normal");
  return { ...s, tick: 40, acted: 1, v: s.v.map((v, i) => (i === RC_TURB ? s.demand : v)) };
}

interface View {
  s: RcState;
  sys: number;
  one: boolean;
  T: number;
  mode: Mode;
  fin: "win" | "loss" | null;
  /** Output doubling now, and Peak Demand if it is on or announced (reactorRev 2). */
  od: boolean;
  peak: ReturnType<typeof rcPeak>;
  held: (k: number) => boolean;
  inb: (i: number) => boolean;
  /** Drift arrows per system (heat, power, pressure, turbine, reserve): [up, count] or null. */
  drift: ([boolean, number] | null)[];
  pulse: Set<number>;
  alarmGauge: number;
}

function view(s: RcState): View {
  const rules = rcRules(s.level, s.rev);
  const fin = s.ended === 1 ? "win" : s.ended === 2 ? "loss" : null;
  const [, hHi] = rcBand(s, RC_HEAT);
  const mode: Mode = fin === "win" ? "win" : fin === "loss" ? "melt" : s.v[RC_HEAT]! > hHi ? "hot" : "calm";
  const held = (k: number) => !fin && (s.held & rcBit(k)) !== 0;
  const n = rules.drift;
  const sign = (x: number): [boolean, number] | null => (x === 0 ? null : [x > 0, Math.abs(x) > rules.pull * 0.5 ? n : 1]);
  const heatNet = 2 + s.dir[RC_HEAT]! * rules.pull;
  const powNet = -2 + s.dir[RC_POWER]! * rules.pull;
  const pressNet = Math.floor(s.v[RC_HEAT]! / 1500) + s.dir[RC_PRESS]! * rules.pull;
  const drift: ([boolean, number] | null)[] = [
    sign(heatNet),
    sign(powNet),
    pressNet > 0 ? [true, s.dir[RC_PRESS] ? n : 1] : null,
    rules.sys >= 4 ? (held(RC_KEY_STEAM) ? [true, 2] : [false, s.v[RC_TURB]! > s.demand + 300 ? 2 : 1]) : null,
    rules.sys >= 5 ? (held(RC_KEY_REFILL) ? [true, 2] : held(RC_KEY_COOL) && s.v[RC_TANK]! > 0 ? [false, 1] : null) : null,
  ];
  const alarmGauge = s.alarm >= 0 ? s.deal.alarms[s.alarm]!.gauge : -1;
  const pulse = new Set<number>();
  if (!fin) {
    if (alarmGauge === RC_HEAT) pulse.add(RC_KEY_COOL);
    else if (alarmGauge === RC_POWER || alarmGauge === RC_PRESS) pulse.add(RC_KEY_VENT);
    if (rules.sys >= 6 && !s.gen) pulse.add(RC_KEY_START);
    if (rules.sys >= 5 && s.v[RC_TANK]! < rcTune(s.rev).low) pulse.add(RC_KEY_REFILL);
    if (rules.sys >= 4 && s.v[RC_TURB]! < s.demand - rules.window / 2) pulse.add(RC_KEY_STEAM);
  }
  return {
    s, sys: rules.sys, one: rules.one, T: s.tick / 60, mode, fin, od: !fin && rcDoubling(s), peak: fin ? null : rcPeak(s), held,
    inb: (i: number) => fin === "win" || (i === RC_GEN ? s.gen === 1 : rcInBand(s, i)), drift, pulse, alarmGauge,
  };
}

/* ================================ The world ================================ */

function drawBackdrop(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  const { w, worldH: hh } = L;
  // The key band sits on the arena's own fill below the control room's card (the signed mockup), so the canvas is
  // cleared there and the room is drawn as a rounded card above it.
  ctx.clearRect(0, 0, w, L.h);
  const cardH = hh - 6;
  const bg = ctx.createLinearGradient(0, 0, 0, cardH);
  bg.addColorStop(0, "#0b1226");
  bg.addColorStop(0.55, "#070b17");
  bg.addColorStop(1, "#04060c");
  rr(ctx, 0, 0, w, cardH, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.save();
  rr(ctx, 0, 0, w, cardH, 18);
  ctx.clip();
  // brushed steel
  ctx.strokeStyle = "rgba(190,210,255,0.035)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = 0; y < cardH; y += 6) {
    ctx.moveTo(0, y + 1.5);
    ctx.lineTo(w, y + 1.5);
  }
  ctx.stroke();
  const M = MODE[V.mode];
  const amb = ctx.createRadialGradient(w / 2, L.cy, 0, w / 2, L.cy, w * 0.6);
  amb.addColorStop(0, M.amb);
  amb.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.translate(w / 2, L.cy);
  ctx.scale(1, (L.coreH * 0.9) / (w * 0.6));
  ctx.translate(-w / 2, -L.cy);
  ctx.fillStyle = amb;
  ctx.fillRect(0, L.cy - w * 0.6, w, w * 1.2);
  ctx.restore();
  const seam = L.top + L.coreH + 1;
  line(ctx, 0, seam, w, seam, "#02030a", 2);
  line(ctx, 0, seam + 1.5, w, seam + 1.5, "rgba(190,210,255,0.1)", 1);
  for (const [x, y] of [[8, L.top - 6], [w - 8, L.top - 6], [8, seam - 8], [w - 8, seam - 8], [8, seam + 10], [w - 8, seam + 10], [8, hh - 8], [w - 8, hh - 8]] as const) {
    if (y < 44) continue;
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = "#3a4568";
    ctx.fill();
    ctx.strokeStyle = "#05070e";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - 0.7, y - 0.7, 0.9, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(201,212,238,0.7)";
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, 0.75, 0.75, w - 1.5, cardH - 1.5, 18);
  ctx.strokeStyle = "rgba(10,14,28,0.95)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bezelGrad(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#c9d4ee");
  g.addColorStop(0.35, "#5a6788");
  g.addColorStop(0.7, "#252e48");
  g.addColorStop(1, "#8a96b8");
  return g;
}
function wellGrad(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): CanvasGradient {
  const g = ctx.createRadialGradient(cx, cy - r * 0.1, 0, cx, cy - r * 0.1, r * 1.3);
  g.addColorStop(0, "#0c1630");
  g.addColorStop(1, "#02040a");
  return g;
}
function pipeGrad(ctx: CanvasRenderingContext2D, y0: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#1a2240");
  g.addColorStop(0.3, "#7f8cae");
  g.addColorStop(0.55, "#2e3858");
  g.addColorStop(1, "#0b1022");
  return g;
}

function drawCore(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  const M = MODE[V.mode];
  const cx = L.w / 2;
  const cy = L.cy;
  const R = L.R;
  const T = V.T;
  const melt = V.mode === "melt";
  // glow
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, L.w * 0.5);
  glow.addColorStop(0, M.glow);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = (melt ? 0.8 : 0.55) * 0.8;
  ctx.translate(cx, cy);
  ctx.scale(1, (R * 2.3) / (L.w * 0.5));
  ctx.translate(-cx, -cy);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, L.w * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // the conduits
  for (const sg of [-1, 1]) {
    const x0 = cx + sg * R * 1.3;
    const x1 = sg < 0 ? L.pipeL : L.pipeR;
    const lo = Math.min(x0, x1);
    const wd = Math.abs(x1 - x0);
    ctx.fillStyle = pipeGrad(ctx, cy - 7, cy + 7);
    ctx.fillRect(lo, cy - 7, wd, 14);
    for (const f of [0.28, 0.72]) {
      const fx = x0 + (x1 - x0) * f;
      ctx.fillStyle = pipeGrad(ctx, cy - 10, cy + 10);
      rr(ctx, fx - 3, cy - 10, 6, 20, 1.5);
      ctx.fill();
      ctx.strokeStyle = "#05070e";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    let col: string = M.ring;
    let dir = -sg;
    let sp = 40;
    if (!V.fin) {
      if (sg < 0 && V.held(RC_KEY_STEAM) && L.turb) {
        col = RC_SYS_LOOK[RC_TURB].col;
        dir = -1;
        sp = 90;
      }
      if (sg > 0 && L.tank && V.held(RC_KEY_COOL) && V.s.v[RC_TANK]! > 0) {
        col = RC_SYS_LOOK[RC_TANK].col;
        dir = -1;
        sp = 70;
      }
      if (sg > 0 && L.tank && V.held(RC_KEY_REFILL)) {
        col = RC_SYS_LOOK[RC_TANK].col;
        dir = 1;
        sp = 70;
      }
      if (sg > 0 && L.tank && L.gen && !V.s.gen) sp = 18;
    }
    ctx.save();
    ctx.setLineDash([4, 14]);
    ctx.lineDashOffset = dir * T * sp;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.3;
    line(ctx, x0, cy, x1, cy, col, 6);
    ctx.globalAlpha = 0.9;
    line(ctx, x0, cy, x1, cy, col, 2.4);
    ctx.restore();
  }
  // the tick ring
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r1 = R * 1.42;
    const r2 = R * (i % 4 ? 1.47 : 1.54);
    ctx.globalAlpha = i % 4 ? 0.35 : 0.85;
    line(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, M.ring, 1.4);
  }
  ctx.globalAlpha = 1;
  // the vessel
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.24, 0, Math.PI * 2);
  ctx.fillStyle = "#05070e";
  ctx.fill();
  arc(ctx, cx, cy, R * 1.17, 0, Math.PI * 2, bezelGrad(ctx, cx - R, cy - R * 1.2, cx + R * 0.4, cy + R * 1.2) as unknown as string, R * 0.2);
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
  ctx.fillStyle = wellGrad(ctx, cx, cy, R * 1.06);
  ctx.fill();
  ctx.strokeStyle = "#02040a";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * R * 1.17, cy + Math.sin(a) * R * 1.17, 1.9, 0, Math.PI * 2);
    ctx.fillStyle = "#dfe6f8";
    ctx.fill();
    ctx.strokeStyle = "#1a2038";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.05, 0, Math.PI * 2);
  ctx.clip();
  const inner = ctx.createRadialGradient(cx, cy + R * 0.05, 0, cx, cy + R * 0.05, R * 1.14);
  inner.addColorStop(0, M.g1);
  inner.addColorStop(0.35, M.g2);
  inner.addColorStop(1, M.g3);
  ctx.globalAlpha = melt ? 1 : 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.globalAlpha = 1;
  for (let k = -2; k <= 2; k++) {
    const rx = cx + k * R * 0.34;
    const top = cy - R * 0.72 + Math.abs(k) * R * 0.14;
    const bot = cy + R * 0.9;
    const rod = ctx.createLinearGradient(rx - R * 0.1, 0, rx + R * 0.1, 0);
    rod.addColorStop(0, "#0b1226");
    rod.addColorStop(0.5, "#3a4668");
    rod.addColorStop(1, "#0b1226");
    rr(ctx, rx - R * 0.1, top, R * 0.2, bot - top, R * 0.1);
    ctx.fillStyle = rod;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    rr(ctx, rx - R * 0.035, top + R * 0.08, R * 0.07, bot - top - R * 0.1, R * 0.035);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = M.g1;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const soft = ctx.createRadialGradient(cx, cy + R * 0.1, 0, cx, cy + R * 0.1, R * 0.85);
  soft.addColorStop(0, M.glow);
  soft.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = melt ? 0.55 : 0.32;
  ctx.fillStyle = soft;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2.2);
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(cx - R * 0.78, cy - R * 0.2);
  ctx.arcTo(cx - R * 0.6, cy - R * 0.85, cx + R * 0.2, cy - R * 0.8, R * 0.82);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = R * 0.09;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
  arc(ctx, cx, cy, R * 1.06, 0, Math.PI * 2, M.ring, 1.4);
  const rnd = deco(V.mode === "calm" ? 11 : 12);
  ctx.lineCap = "round";
  if (V.mode === "calm" || V.mode === "win") {
    for (let i = 0; i < 3; i++) {
      const a0 = rnd() * Math.PI * 2 + T * 1.3;
      ctx.beginPath();
      for (let k = 0; k <= 7; k++) {
        const a = a0 + k * 0.09;
        const r = R * (1.31 + (rnd() - 0.5) * 0.1);
        if (k) ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = V.mode === "win" ? "#fff6d8" : "#bdf7ff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else {
    const n = melt ? 22 : 12;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2 + (melt ? 0 : Math.floor(T * 8) * 0.37);
      const r1 = R * (1.28 + rnd() * 0.1);
      const r2 = r1 + R * (0.12 + rnd() * 0.2);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + (Math.cos(a + 0.08) * (r1 + r2)) / 2, cy + (Math.sin(a + 0.08) * (r1 + r2)) / 2);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = melt ? "#fff6e0" : "#ffd0a0";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  if (melt) {
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.globalAlpha = 1;
    arc(ctx, cx, cy, R * 1.24, 0, Math.PI * 2, "#ff2d3d", 4);
    for (const a of [0.5, 2.1, 3.7, 5.2]) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6);
      ctx.lineTo(cx + Math.cos(a + 0.2) * R * 0.9, cy + Math.sin(a + 0.2) * R * 0.9);
      ctx.lineTo(cx + Math.cos(a - 0.1) * R * 1.12, cy + Math.sin(a - 0.1) * R * 1.12);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  if (V.od) {
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.globalAlpha = 0.8;
    arc(ctx, cx, cy, R * 1.33, 0, Math.PI * 2, "#f6e2ab", 2);
    ctx.restore();
  }
  if (V.mode === "win")
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.globalAlpha = 0.7;
      line(ctx, cx + Math.cos(a) * R * 1.62, cy + Math.sin(a) * R * 1.62, cx + Math.cos(a) * R * 1.95, cy + Math.sin(a) * R * 1.95, "#fff1c4", 1.8);
      ctx.globalAlpha = 1;
    }
}

const TA0 = Math.PI * 0.75;
const TA1 = Math.PI * 2.25;
const tAng = (v: number) => TA0 + clamp(v, 0, 1) * (TA1 - TA0);

function drawTurbine(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, V: View) {
  const s = V.s;
  const v = f01(s.v[RC_TURB]!);
  const [lo, hi] = rcBand(s, RC_TURB);
  const inb = V.inb(RC_TURB);
  const win = V.fin === "win";
  const out = !inb && !V.fin;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
  ctx.fillStyle = "#05070e";
  ctx.fill();
  arc(ctx, cx, cy, r * 1.09, 0, Math.PI * 2, win ? "#e2c07a" : out ? "#ff5a6e" : (bezelGrad(ctx, cx - r, cy - r, cx + r * 0.3, cy + r) as unknown as string), r * 0.13);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.02, 0, Math.PI * 2);
  ctx.fillStyle = wellGrad(ctx, cx, cy, r);
  ctx.fill();
  if (V.held(RC_KEY_STEAM)) {
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = RC_SYS_LOOK[RC_TURB].col;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // the rotor
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((V.T * (80 + v * 520)) % 360) * (Math.PI / 180));
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 7; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 7);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.2, -r * 0.32, r * 0.52, -r * 0.5, r * 0.7, -r * 0.38);
    ctx.bezierCurveTo(r * 0.62, -r * 0.18, r * 0.3, -r * 0.04, 0, 0);
    ctx.fillStyle = win ? "#a8843e" : "#3a2f78";
    ctx.fill();
    ctx.strokeStyle = win ? "#f6e2ab" : RC_SYS_LOOK[RC_TURB].col;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  // the scale and the demand window
  arc(ctx, cx, cy, r * 0.86, TA0, TA1, "rgba(255,255,255,0.14)", r * 0.12);
  arc(ctx, cx, cy, r * 0.86, tAng(f01(lo)), tAng(f01(hi)), win ? "#f6e2ab" : "#2fbf71", r * 0.16);
  for (let i = 0; i <= 10; i++) {
    const a = tAng(i / 10);
    const r1 = r * (i % 5 ? 0.74 : 0.68);
    line(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78, "rgba(255,255,255,0.45)", 1.2);
  }
  // the grid's demand: a gold notch on the rim, and a chevron while it is about to move
  const da = tAng(f01(s.demand));
  const nr = r * 1.2;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(da) * r * 0.98, cy + Math.sin(da) * r * 0.98);
  ctx.lineTo(cx + Math.cos(da - 0.16) * nr * 1.06, cy + Math.sin(da - 0.16) * nr * 1.06);
  ctx.lineTo(cx + Math.cos(da + 0.16) * nr * 1.06, cy + Math.sin(da + 0.16) * nr * 1.06);
  ctx.closePath();
  ctx.fillStyle = "#f6e2ab";
  ctx.fill();
  ctx.strokeStyle = "#3a2c0a";
  ctx.lineWidth = 1;
  ctx.stroke();
  const next = s.deal.demand[s.demIdx];
  if (next && !V.fin && next[0]! - s.tick <= RC_DEM_WARN) {
    const sg = next[1]! > s.demand ? 1 : -1;
    const a = da + sg * 0.42;
    const cr = nr * 1.02;
    const px = cx + Math.cos(a) * cr;
    const py = cy + Math.sin(a) * cr;
    const ta = a + (sg * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(ta) * 3 + Math.cos(ta + 2.2) * 4, py - Math.sin(ta) * 3 + Math.sin(ta + 2.2) * 4);
    ctx.lineTo(px + Math.cos(ta) * 3, py + Math.sin(ta) * 3);
    ctx.lineTo(px - Math.cos(ta) * 3 + Math.cos(ta - 2.2) * 4, py - Math.sin(ta) * 3 + Math.sin(ta - 2.2) * 4);
    ctx.strokeStyle = "#f6e2ab";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  const na = tAng(v);
  ctx.lineCap = "round";
  line(ctx, cx - Math.cos(na) * r * 0.12, cy - Math.sin(na) * r * 0.12, cx + Math.cos(na) * r * 0.8, cy + Math.sin(na) * r * 0.8, "#fff", 2.6);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = "#dfe6f8";
  ctx.fill();
  ctx.strokeStyle = "#1a2038";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 0.35;
  arc(ctx, cx, cy, r * 0.94, Math.PI * 1.08, Math.PI * 1.45, "#fff", r * 0.06, "round");
  ctx.globalAlpha = 1;
  badge(ctx, cx, cy + r * 0.56, Math.max(7, r * 0.19), inb);
  text(ctx, cx, cy + r * 1.16 + 12, "TURBINE", 10, 800, "#b5c6dd", "center");
}

function drawTank(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, hgt: number, V: View) {
  const s = V.s;
  const v = f01(s.v[RC_TANK]!);
  const inb = V.inb(RC_TANK);
  const win = V.fin === "win";
  const out = !inb && !V.fin;
  const cx = x0 + w / 2;
  const yOf = (l: number) => y0 + hgt - clamp(l, 0, 1) * hgt;
  const ly = yOf(v);
  const low = rcTune(s.rev).low / RC_FULL;
  rr(ctx, x0 - 5, y0 - 7, w + 10, hgt + 14, 9);
  ctx.fillStyle = "#070a16";
  ctx.fill();
  ctx.strokeStyle = win ? "#e2c07a" : out ? "#ff5a6e" : rimGrad(ctx, y0 - 7, y0 + hgt + 7);
  ctx.lineWidth = out ? 2.2 : 1.8;
  ctx.stroke();
  rr(ctx, x0, y0, w, hgt, 6);
  ctx.fillStyle = "#0a1020";
  ctx.fill();
  ctx.save();
  rr(ctx, x0, y0, w, hgt, 6);
  ctx.clip();
  ctx.fillStyle = "rgba(255,59,92,0.28)";
  ctx.fillRect(x0, yOf(low), w, hgt * low);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = win ? "#f6e2ab" : inb ? RC_SYS_LOOK[RC_TANK].col : "#ff6a7a";
  ctx.fillRect(x0, ly, w, y0 + hgt - ly);
  ctx.globalAlpha = 1;
  ctx.fillStyle = cylGrad(ctx, x0, w);
  ctx.fillRect(x0, ly, w, y0 + hgt - ly);
  if (v > 0.01) {
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(cx, ly, w / 2, 2.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.setLineDash([4, 3]);
  line(ctx, x0, yOf(low), x0 + w, yOf(low), "#ff5a6e", 2);
  ctx.restore();
  ctx.globalAlpha = 0.2;
  rr(ctx, x0 + 3, y0 + 4, 3, hgt - 8, 1.5);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.globalAlpha = 1;
  const dr = V.drift[RC_TANK];
  if (dr && !V.fin) chevrons(ctx, cx, ly, dr[0], dr[1], 5, y0 + 4, y0 + hgt - 3, 7, 2);
  ctx.restore();
  rr(ctx, x0, y0, w, hgt, 6);
  ctx.strokeStyle = "rgba(200,220,255,0.3)";
  ctx.lineWidth = 1;
  ctx.stroke();
  badge(ctx, x0 + w + 4, y0 - 4, 7.5, inb);
  text(ctx, cx, y0 + hgt + 7 + 12, "RESERVE", 10, 800, "#b5c6dd", "center");
}

function drawGen(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, V: View) {
  const s = V.s;
  const win = V.fin === "win";
  const mode = V.fin ? "run" : s.gen ? "run" : s.held & rcBit(RC_KEY_START) ? "crank" : "down";
  const K = rcTune(s.rev);
  const sweep = s.sweep / K.sweep;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
  ctx.fillStyle = "#05070e";
  ctx.fill();
  arc(ctx, cx, cy, r * 1.08, 0, Math.PI * 2, win ? "#e2c07a" : mode === "run" ? (bezelGrad(ctx, cx - r, cy - r, cx + r * 0.3, cy + r) as unknown as string) : "#ff5a6e", r * 0.13);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = wellGrad(ctx, cx, cy, r);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((mode === "run" ? (V.T * 300) % 360 : mode === "crank" ? sweep * 200 : 18) * (Math.PI / 180));
  ctx.globalAlpha = mode === "down" ? 0.35 : 0.75;
  const fc = win ? "#f6e2ab" : RC_SYS_LOOK[RC_GEN].col;
  arc(ctx, 0, 0, r * 0.62, 0, Math.PI * 2, fc, r * 0.1);
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    line(ctx, 0, 0, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, fc, r * 0.08);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = "#dfe6f8";
  ctx.fill();
  if (mode === "crank") {
    const a0 = -Math.PI / 2;
    const ang = (f: number) => a0 + f * Math.PI * 2;
    arc(ctx, cx, cy, r * 0.86, ang(K.winLo / K.sweep), ang((K.winHi + 1) / K.sweep), "#2fbf71", r * 0.2);
    ctx.globalAlpha = 0.55;
    arc(ctx, cx, cy, r * 0.86, ang(0), ang(sweep), "#fff", r * 0.08);
    ctx.globalAlpha = 1;
    const a = ang(sweep);
    ctx.lineCap = "round";
    line(ctx, cx, cy, cx + Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96, "#fff", 2.6);
  }
  if (mode === "down") {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = "#ff5a6e";
    ctx.fill();
    warnTri(ctx, cx, cy, r * 0.42, "#06080f");
  }
  badge(ctx, cx + r * 0.78, cy + r * 0.78, Math.max(7, r * 0.24), mode === "run");
  text(ctx, cx, cy + r * 1.16 + 12, "BACKUP", 10, 800, "#b5c6dd", "center");
}

function rimGrad(ctx: CanvasRenderingContext2D, y0: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#8a98c0");
  g.addColorStop(0.5, "#2a3558");
  g.addColorStop(1, "#4a5680");
  return g;
}
function cylGrad(ctx: CanvasRenderingContext2D, x0: number, w: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
  g.addColorStop(0, "rgba(0,0,0,0.45)");
  g.addColorStop(0.32, "rgba(255,255,255,0.18)");
  g.addColorStop(0.5, "rgba(255,255,255,0.04)");
  g.addColorStop(1, "rgba(0,0,0,0.5)");
  return g;
}
function chevrons(ctx: CanvasRenderingContext2D, cx: number, ly: number, up: boolean, n: number, cw: number, yMin: number, yMax: number, step: number, sw: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let k = 0; k < n; k++) {
    const yy = up ? ly - 10 - k * step : ly + 10 + k * step;
    if (yy < yMin || yy > yMax) continue;
    ctx.beginPath();
    if (up) {
      ctx.moveTo(cx - cw, yy + 3);
      ctx.lineTo(cx, yy - 3);
      ctx.lineTo(cx + cw, yy + 3);
    } else {
      ctx.moveTo(cx - cw, yy - 3);
      ctx.lineTo(cx, yy + 3);
      ctx.lineTo(cx + cw, yy - 3);
    }
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = up ? "#ffffff" : "#06080f";
    ctx.lineWidth = sw + 0.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** One signed gauge tube (heat, power or pressure) in its column. */
function drawGauge(ctx: CanvasRenderingContext2D, L: RcLayout, V: View, gi: number) {
  const s = V.s;
  const { x0, colW } = L.cols[gi]!;
  const look = RC_SYS_LOOK[gi]!;
  const tw = clamp(Math.round(colW * 0.4), 40, 52);
  const tcx = x0 + colW - tw / 2 - 14;
  const gy0 = L.gTop + 30;
  const gy1 = L.gBot - 30;
  const H = gy1 - gy0;
  const yOf = (l: number) => gy1 - clamp(l, 0, 1) * H;
  const lvl = f01(s.v[gi]!);
  const [loU, hiU] = rcBand(s, gi);
  const lo = f01(loU);
  const hi = f01(hiU);
  const inb = V.inb(gi);
  const alarmed = !V.fin && V.alarmGauge === gi;
  rr(ctx, tcx - tw / 2 - 7, L.gTop, tw + 14, gy1 - L.gTop + 10, 16);
  ctx.fillStyle = "#070a16";
  ctx.fill();
  ctx.strokeStyle = alarmed ? "#ff5a6e" : rimGrad(ctx, L.gTop, gy1 + 10);
  ctx.lineWidth = alarmed ? 2.4 : 2;
  ctx.stroke();
  if (alarmed) {
    rr(ctx, tcx - tw / 2 - 11, L.gTop - 4, tw + 22, gy1 - L.gTop + 18, 19);
    ctx.strokeStyle = "rgba(255,90,110,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tcx, L.gTop + 14, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#ff5a6e";
    ctx.fill();
    warnTri(ctx, tcx, L.gTop + 14, 13, "#06080f");
  } else sysGlyph(ctx, gi, tcx, L.gTop + 14, 18, look.col);
  const liqTop = inb ? look.hi : "#ff8a7a";
  const liqMid = inb ? look.col : "#ff4d4d";
  const glass = ctx.createLinearGradient(tcx - tw / 2, 0, tcx + tw / 2, 0);
  glass.addColorStop(0, "#060914");
  glass.addColorStop(0.5, "#121a34");
  glass.addColorStop(1, "#060914");
  rr(ctx, tcx - tw / 2, gy0, tw, H, 12);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.save();
  rr(ctx, tcx - tw / 2, gy0, tw, H, 12);
  ctx.clip();
  const X = tcx - tw / 2;
  if (gi === RC_HEAT) {
    const my = yOf(0.9);
    ctx.fillStyle = "rgba(255,59,92,0.3)";
    ctx.fillRect(X, gy0, tw, my - gy0);
    line(ctx, X, my, X + tw, my, "#ff5a6e", 2);
  }
  ctx.fillStyle = "rgba(47,191,113,0.26)";
  ctx.fillRect(X, yOf(hi), tw, yOf(lo) - yOf(hi));
  if (gi === RC_POWER) {
    const oy0 = yOf(hi);
    const oy1 = yOf(hi - rcTune(s.rev).od / RC_FULL);
    // reactorRev 2: the stripe only pays in Peak Demand, so it stays dim until one is announced.
    const live = s.rev !== RC_REV_PEAK || V.peak !== null;
    ctx.save();
    ctx.globalAlpha = live ? 1 : 0.35;
    ctx.fillStyle = "rgba(226,192,122,0.3)";
    ctx.fillRect(X, oy0, tw, oy1 - oy0);
    ctx.beginPath();
    ctx.rect(X, oy0, tw, oy1 - oy0);
    ctx.clip();
    ctx.strokeStyle = "rgba(246,226,171,0.55)";
    ctx.lineWidth = 2.4;
    for (let x = X - 20; x < X + tw + 20; x += 7) line(ctx, x, oy1, x + (oy1 - oy0), oy0, "rgba(246,226,171,0.55)", 2.4);
    ctx.restore();
  }
  const ly = yOf(lvl);
  const mr = Math.min(4.5, tw * 0.1);
  const liq = ctx.createLinearGradient(0, ly, 0, gy1);
  liq.addColorStop(0, liqTop);
  liq.addColorStop(0.2, liqMid);
  liq.addColorStop(1, inb ? look.col : "#a8222a");
  ctx.fillStyle = liq;
  ctx.fillRect(X, ly, tw, gy1 - ly);
  ctx.fillStyle = cylGrad(ctx, X, tw);
  ctx.fillRect(X, ly, tw, gy1 - ly);
  ctx.beginPath();
  ctx.ellipse(tcx, ly, tw / 2, mr, 0, 0, Math.PI * 2);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = liqTop;
  ctx.fill();
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(tcx, ly - mr * 0.15, tw / 2 - 3, mr * 0.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(X, ly);
  ctx.quadraticCurveTo(tcx, ly + mr * 2.2, X + tw, ly);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.globalAlpha = 1;
  const br = deco(70 + gi);
  for (let k = 0; k < 7; k++) {
    const bx0 = X + 6 + br() * (tw - 12);
    const sp = 18 + br() * 22;
    const ph = br();
    const rad = 1 + br() * 1.6;
    const yy = gy1 - ((((V.T * sp) / (gy1 - ly + 1) + ph) % 1) * (gy1 - ly));
    if (yy > ly + 5) {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(bx0 + Math.sin(V.T * 3 + k) * 1.5, yy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.save();
  ctx.setLineDash([5, 3]);
  for (const l of [lo, hi]) if (l < 0.999) line(ctx, X, yOf(l), X + tw, yOf(l), "#59e08f", 2);
  ctx.restore();
  for (let i = 1; i < 10; i++) line(ctx, X + tw - (i % 5 ? 6 : 11), gy1 - (H * i) / 10, X + tw, gy1 - (H * i) / 10, "rgba(255,255,255,0.3)", 1.2);
  if (gi === RC_POWER && (s.rev !== RC_REV_PEAK || V.peak !== null)) {
    ctx.font = font(13, 900);
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3a2c0a";
    ctx.strokeText("×2", tcx, yOf(hi) - 6);
    ctx.fillStyle = "#fff6d8";
    ctx.fillText("×2", tcx, yOf(hi) - 6);
  }
  ctx.globalAlpha = 0.2;
  rr(ctx, X + 4, gy0 + 6, 5, H - 12, 2.5);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.globalAlpha = 0.18;
  rr(ctx, X + tw - 8, gy0 + 10, 1.6, H - 20, 0.8);
  ctx.fill();
  ctx.globalAlpha = 1;
  const dr = V.drift[gi];
  if (dr && !V.fin) chevrons(ctx, tcx, ly, dr[0], dr[1], 7, gy0 + 6, gy1 - 4, 8, 2);
  ctx.restore();
  rr(ctx, X, gy0, tw, H, 12);
  ctx.strokeStyle = "rgba(200,220,255,0.28)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (gi === RC_POWER && V.od) {
    rr(ctx, X - 3, yOf(hi) - 3, tw + 6, yOf(hi - rcTune(s.rev).od / RC_FULL) - yOf(hi) + 6, 5);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#f6e2ab";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const cyy of [gy0 - 3, gy1 + 3]) {
    const cap = ctx.createLinearGradient(X - 4, 0, X + tw + 4, 0);
    cap.addColorStop(0, "#2a3252");
    cap.addColorStop(0.35, "#c9d4ee");
    cap.addColorStop(0.6, "#5a6788");
    cap.addColorStop(1, "#1a2038");
    rr(ctx, X - 4, cyy - 4, tw + 8, 8, 3);
    ctx.fillStyle = cap;
    ctx.fill();
    ctx.strokeStyle = "#03050a";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  const bx = tcx + tw / 2 + 12;
  if (hi < 0.999) {
    ctx.beginPath();
    ctx.moveTo(bx - 4, yOf(hi));
    ctx.lineTo(bx, yOf(hi));
    ctx.lineTo(bx, yOf(lo));
    ctx.lineTo(bx - 4, yOf(lo));
    ctx.strokeStyle = "#59e08f";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  // the needle with its tag: a tick or a cross and the reading
  const ny = clamp(yOf(lvl), gy0 + 12, gy1 - 12);
  const nx = X - 7;
  ctx.beginPath();
  ctx.moveTo(nx + 4, ny);
  ctx.lineTo(nx - 6, ny - 6);
  ctx.lineTo(nx - 6, ny + 6);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();
  rr(ctx, nx - 50, ny - 13, 44, 26, 9);
  ctx.fillStyle = "#0b1226";
  ctx.fill();
  ctx.strokeStyle = inb ? "#59e08f" : "#ff5a6e";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(nx - 39, ny, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = inb ? "#16c35b" : "#ff5a6e";
  ctx.fill();
  if (inb) tickMark(ctx, nx - 39, ny, 9, "#fff", 2.2);
  else crossMark(ctx, nx - 39, ny, 9, "#fff", 2.2);
  text(ctx, nx - 19, ny + 4.5, String(Math.round(lvl * 100)), 13, 800, "#eef2ff", "center");
  text(ctx, tcx, gy1 + 22, look.name, look.name.length > 6 ? 11 : 12, 800, "#b5c6dd", "center");
}

/* ================================ The alarm strip ================================ */

function stripMessage(V: View): { title: string; sub: string; warn?: boolean; calm?: boolean } {
  const s = V.s;
  const rules = rcRules(s.level, s.rev);
  if (V.fin === "win") return { title: "Reactor held", sub: "Every system ran to the buzzer", calm: true };
  if (V.fin === "loss") return { title: "Meltdown", sub: `Heat hit the top at ${Math.floor(s.finishTick / 3600)}:${String(Math.floor(s.finishTick / 60) % 60).padStart(2, "0")}`, warn: true };
  if (rules.sys >= 6 && !s.gen) return { title: "Backup down: pumps at half speed", sub: "Hold Start, let go when the sweep is in the green", warn: true };
  if (rules.sys >= 5 && s.v[RC_TANK]! <= 0) return { title: "Reserve dry", sub: "Coolant does nothing until you Refill", warn: true };
  if (rules.sys >= 5 && s.v[RC_TANK]! < rcTune(s.rev).low) return { title: "Reserve low", sub: "Refill it before Coolant runs dry", warn: true };
  if (rules.sys >= 4) {
    const [lo, hi] = rcBand(s, RC_TURB);
    if (s.v[RC_TURB]! < lo) return { title: "The grid calls for more", sub: "Turbine below demand · hold Steam", warn: true };
    if (s.v[RC_TURB]! > hi) return { title: "The grid wants less", sub: "Turbine above demand · let it spin down" };
  }
  const next = s.deal.alarms[s.nextAlarm];
  const fixes: Record<number, string> = { [RC_HEAT]: "Coolant", [RC_POWER]: "Rods", [RC_PRESS]: "Vent" };
  for (const gi of [RC_HEAT, RC_POWER, RC_PRESS]) {
    if (V.inb(gi) || !s.acted) continue;
    const [lo] = rcBand(s, gi);
    const low = s.v[gi]! < lo;
    const name = RC_SYS_LOOK[gi]!.name.charAt(0) + RC_SYS_LOOK[gi]!.name.slice(1).toLowerCase();
    const hint = gi === RC_POWER ? (low ? "hold Rods" : "ease off Rods") : low ? `ease off ${fixes[gi]}` : `hold ${fixes[gi]}`;
    return { title: `${name} ${low ? "below" : "above"} its band`, sub: `Out of band costs Systems points · ${hint}`, warn: true };
  }
  if (!s.acted && s.tick < 240)
    return { title: "Hold a key to move a system", sub: `Keep all ${["three", "four", "five", "six"][rules.sys - 3]} in band · first alarm in ${Math.max(1, Math.ceil(((next?.at ?? 0) - s.tick) / 60))} s` };
  if (next) return { title: "All systems steady", sub: `Next alarm in ${Math.max(1, Math.ceil((next.at - s.tick) / 60))} s`, calm: true };
  return { title: "All systems steady", sub: "No alarms left: hold it to the buzzer", calm: true };
}

function drawStrip(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  const s = V.s;
  const rules = rcRules(s.level, s.rev);
  const x = 12;
  const w = L.w - 24;
  const y0 = L.stripY;
  const A = L.stripH;
  const recent = s.tick - s.flashTick < 45 && (s.flash === 1 || s.flash === 3) && !V.fin;
  // At the finish the strip keeps the last alarm as it ended (the signed win and loss pictures): cleared, or missed.
  const lastOutcome = [...s.outcome].reverse().find((o) => o > 0) ?? 0;
  const finShow = V.fin !== null && (s.alarm >= 0 || lastOutcome > 0);
  if (s.alarm < 0 && !recent && !finShow) {
    const m = stripMessage(V);
    const warn = m.warn;
    rr(ctx, x, y0, w, A, 14);
    ctx.fillStyle = warn ? "rgba(40,12,28,0.88)" : "rgba(10,15,32,0.8)";
    ctx.fill();
    ctx.save();
    if (!warn) ctx.setLineDash([5, 4]);
    ctx.strokeStyle = warn ? (V.fin === "loss" ? "#ff5a6e" : "#ff7ac8") : m.calm ? "rgba(47,191,113,0.5)" : "#26376b";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    fitText(ctx, L.w / 2, y0 + 40, m.title, 17, 800, warn ? "#ffd6ee" : m.calm ? "#9cf5c4" : "#f6e2ab", w - 20);
    fitText(ctx, L.w / 2, y0 + 64, m.sub, 13, 600, "#b5c6dd", w - 20);
    return;
  }
  // An alarm (or the one just cleared or missed, for a moment).
  const idx = s.alarm >= 0 ? s.alarm : (() => {
    let last = -1;
    s.outcome.forEach((o, i) => {
      if (o) last = i;
    });
    return last;
  })();
  const a = s.deal.alarms[idx]!;
  const n = a.steps.length;
  const ok = finShow ? s.alarm < 0 && lastOutcome !== 3 : s.alarm < 0 && s.flash === 1;
  const bad = finShow ? !ok : s.alarm < 0 && s.flash === 3;
  const queued = rules.queue && s.alarm >= 0 && s.nextAlarm < s.deal.alarms.length && s.deal.alarms[s.nextAlarm]!.at <= s.tick;
  if (queued) {
    rr(ctx, x + 14, y0 - 7, w - 28, 20, 10);
    ctx.fillStyle = "rgba(40,14,24,0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,90,110,0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w - 30, y0 - 1, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#ff5a6e";
    ctx.fill();
  }
  const ec = ok ? "#2fbf71" : "#ff5a6e";
  rr(ctx, x, y0, w, A, 14);
  ctx.fillStyle = ok ? "rgba(8,26,18,0.92)" : "rgba(18,8,14,0.9)";
  ctx.fill();
  ctx.strokeStyle = ec;
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, x - 3, y0 - 3, w + 6, A + 6, 17);
  ctx.strokeStyle = ok ? "rgba(47,191,113,0.35)" : "rgba(255,90,110,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 20, y0 + 17, 10, 0, Math.PI * 2);
  ctx.fillStyle = ok ? "#16c35b" : "#ff5a6e";
  ctx.fill();
  if (ok) tickMark(ctx, x + 20, y0 + 17, 11, "#fff");
  else warnTri(ctx, x + 20, y0 + 17, 12, "#06080f");
  sysGlyph(ctx, a.gauge, x + 40, y0 + 17, 15, RC_SYS_LOOK[a.gauge]!.col);
  text(ctx, x + 54, y0 + 22, ok ? "Cleared" : bad ? "Missed" : RC_ALARM_TITLES[a.gauge]!, 15, 800, ok ? "#9cf5c4" : "#ffd0d6");
  const frac = ok ? 1 : bad ? 0 : s.left / rules.alarmTicks;
  const secs = ok ? `${rcCleanAlarms(s)}/${rules.alarms}` : bad ? "0.0 s" : `${(s.left / 60).toFixed(1)} s`;
  text(ctx, x + w - 12, y0 + 22, secs, 15, 800, ok ? "#9cf5c4" : frac < 0.35 ? "#ff8a96" : "#f6e2ab", "right");
  const by = y0 + 31;
  const bw = w - 24;
  rr(ctx, x + 12, by, bw, 5, 2.5);
  ctx.fillStyle = "#2a1a24";
  ctx.fill();
  rr(ctx, x + 12, by, Math.max(0, bw * frac), 5, 2.5);
  ctx.fillStyle = ok ? "#59e08f" : frac > 0.55 ? "#f2d04b" : frac > 0.25 ? "#f28c38" : "#e5484d";
  ctx.fill();
  const rects = rcTileRects(L, n);
  const names = a.steps.map((k) => RC_STEP_NAMES[a.gauge]![k]!);
  const done = ok ? n : s.alarm >= 0 ? s.done : 0;
  const longest = Math.max(...names.map((q) => q.length));
  const fs = clamp(Math.floor(rects[0]!.w / (longest * 0.62)), 10, 13);
  rects.forEach((r, i) => {
    const isDone = i < done;
    const cur = i === done && !ok && !bad;
    const hid = rules.hidden && i > 0 && !isDone && !cur;
    let fill = "#141b36";
    let stroke = "#2f4078";
    let ink = "#b5c6dd";
    if (isDone) {
      fill = "#0f2a22";
      stroke = "#2fbf71";
      ink = "#9cf5c4";
    }
    if (cur) {
      fill = "#e2c07a";
      stroke = "#fbedc4";
      ink = "#06080f";
    }
    if (bad && i === done) {
      fill = "#3a0f18";
      stroke = "#ff5a6e";
      ink = "#ffd0d6";
    }
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
    const gy = r.y + r.h * 0.36;
    if (hid) text(ctx, r.x + r.w / 2, r.y + r.h / 2 + 8, "?", 22, 800, ink, "center");
    else {
      if (isDone) tickMark(ctx, r.x + r.w / 2, gy, 15, ink);
      else if (bad && i === done) crossMark(ctx, r.x + r.w / 2, gy, 15, ink);
      else stepGlyph(ctx, names[i]!.split(" ")[0]!, r.x + r.w / 2, gy, ink, 18);
      text(ctx, r.x + r.w / 2, r.y + r.h - 7, names[i]!, fs, 700, ink, "center");
    }
  });
  // a slip: the sequence restarted (the strip shakes red for a moment)
  if (s.flash === 2 && s.tick - s.flashTick < 20 && s.alarm >= 0) {
    rr(ctx, x, y0, w, A, 14);
    ctx.globalAlpha = 0.25 * (1 - (s.tick - s.flashTick) / 20);
    ctx.fillStyle = "#ff5a6e";
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function fitText(ctx: CanvasRenderingContext2D, x: number, y: number, s: string, size: number, weight: number, fill: string, maxW: number) {
  let sz = size;
  ctx.font = font(sz, weight);
  while (sz > 10 && ctx.measureText(s).width > maxW) {
    sz -= 1;
    ctx.font = font(sz, weight);
  }
  text(ctx, x, y, s, sz, weight, fill, "center");
}

/* ================================ The keys ================================ */

function drawKey(ctx: CanvasRenderingContext2D, k: RcKeyRect, V: View) {
  const { x, y, w: pw, h: ph } = k;
  const held = V.held(k.key);
  const pulse = V.pulse.has(k.key);
  const [c1, c2, c3] = PAD_COL[k.key]!;
  const chipKind = V.fin ? (rcKeyChip(V.s, k.key) === 2 ? 2 : 0) : rcKeyChip(V.s, k.key);
  const chip = chipKind === 2 ? "Empty" : chipKind === 1 ? "½" : null;
  const dead = chipKind === 2;
  const fy = y + 10 + (held ? 3 : 0);
  const fh = ph - 16 - (held ? 3 : 0);
  if (held) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.shadowColor = c2;
    ctx.shadowBlur = 12;
    rr(ctx, x + 2, y + 6, pw - 4, ph - 8, 18);
    ctx.fillStyle = c2;
    ctx.fill();
    ctx.restore();
  }
  if (pulse) {
    const p = 0.6 + 0.4 * Math.sin(V.T * 8);
    ctx.globalAlpha = 0.95 * p;
    rr(ctx, x + 0.5, y + 1.5, pw - 1, ph - 2, 19);
    ctx.strokeStyle = k.key === RC_KEY_START ? "#ff7ac8" : "#22e4ff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const bz = ctx.createLinearGradient(0, y + 5, 0, y + ph - 1);
  bz.addColorStop(0, "#aab6d6");
  bz.addColorStop(0.45, "#3a4568");
  bz.addColorStop(1, "#151b30");
  rr(ctx, x + 3, y + 5, pw - 6, ph - 6, 17);
  ctx.fillStyle = bz;
  ctx.fill();
  rr(ctx, x + 6, y + 8, pw - 12, ph - 12, 14);
  ctx.fillStyle = "#03050a";
  ctx.fill();
  const face = held ? ctx.createRadialGradient(x + pw / 2, fy + fh * 0.3, 0, x + pw / 2, fy + fh * 0.3, Math.max(pw, fh) * 0.85) : ctx.createRadialGradient(x + pw / 2, fy + fh * 1.2, 0, x + pw / 2, fy + fh * 1.2, Math.max(pw, fh) * 1.1);
  face.addColorStop(0, held ? c1 : c3);
  face.addColorStop(1, held ? c2 : "#060914");
  ctx.globalAlpha = dead ? 0.45 : 1;
  rr(ctx, x + 7, fy, pw - 14, fh, 13);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.globalAlpha = (dead ? 0.45 : 1) * (held ? 0.9 : 0.55);
  ctx.strokeStyle = held ? "#ffffff" : c2;
  ctx.lineWidth = held ? 1.6 : 1.2;
  ctx.stroke();
  ctx.globalAlpha = held ? 0.3 : 0.07;
  rr(ctx, x + 11, fy + 3, pw - 22, fh * 0.38, 10);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x + pw - 18, fy + 9, 3, 0, Math.PI * 2);
  ctx.fillStyle = held ? "#ffffff" : "#1a2038";
  ctx.fill();
  ctx.strokeStyle = held ? c1 : "#3a4568";
  ctx.lineWidth = 1;
  ctx.stroke();
  const ink = held ? "#06080f" : dead ? "#8f9bbf" : "#eef2ff";
  const icol = held ? "#06080f" : dead ? "#8f9bbf" : c1;
  const fx = keyFx(k.key, V.sys, V.one);
  const ic = x + pw / 2;
  const short = k.kind === "short";
  const big = pw > 92;
  const name = RC_KEY_NAMES[k.key]!;
  const nmS = short ? (big ? 14 : 13) : 16;
  const iy = short ? fy + fh * 0.36 : fy + 6 + (fh - 10) * 0.3;
  const isc = short ? 0.72 : 0.85;
  const nameW = name.length * nmS * 0.5375;
  const ix = ic - (nameW + (30 * isc) / 0.85) / 2 + (11 * isc) / 0.85;
  keyIcon(ctx, k.key, ix, iy, isc, icol);
  text(ctx, ix + (15 * isc) / 0.85 + 2, iy + nmS * 0.375, name, nmS, 800, ink);
  const each = (fx.length > 2 ? 31 : 38) * (short ? 0.82 : 1);
  const sc = short ? 0.82 : 1;
  const ey = short ? fy + fh * 0.76 : fy + 6 + (fh - 10) * 0.76;
  const ex0 = ic - (fx.length * each - 8 * sc) / 2;
  fx.forEach(([up, gi, small], j) => {
    const ex = ex0 + j * each;
    const q = (small ? 0.8 : 1) * sc;
    tri(ctx, ex + 7 * sc, ey, up, 6 * q, 10 * q, held ? "#06080f" : up ? "#9cf5c4" : "#ffb98a", small ? 0.8 : 1);
    sysGlyph(ctx, gi, ex + 22 * sc, ey, 16 * q, held ? "#06080f" : RC_SYS_LOOK[gi]!.col);
  });
  if (chip) {
    const cw = chip.length > 1 ? 44 : 22;
    rr(ctx, x + 9, y + 1, cw, 18, 9);
    ctx.fillStyle = dead ? "#ff5a6e" : "#ff7ac8";
    ctx.fill();
    ctx.strokeStyle = "#05070e";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, x + 9 + cw / 2, y + 14, chip, chip.length > 1 ? 11 : 13, 900, "#06080f", "center");
  }
}

function drawThumb(ctx: CanvasRenderingContext2D, x: number, y: number, flip: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.setLineDash([5, 4]);
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2;
  const p = P2(flip ? "M46 80C54 60 56 40 48 24C42 10 20 10 14 24C8 40 10 60 16 80Z" : "M18 80C10 60 8 40 16 24C22 10 44 10 50 24C56 40 54 60 48 80Z");
  ctx.fill(p);
  ctx.stroke(p);
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.8;
  arc(ctx, 32, 34, 22, 0, Math.PI * 2, "#22e4ff", 2);
  ctx.restore();
}

/** Peak Demand in words (from reactorRev 2): when it starts, then whether output is doubling and, if not, what is stopping it. */
export function rcPeakWords(s: RcState): { head: string; note: string; tone: "soon" | "double" | "lost" } | null {
  const peak = rcPeak(s);
  if (!peak || s.ended) return null;
  const secs = Math.ceil(peak.left / 60);
  if (!peak.on) return { head: `Peak Demand in ${Math.max(1, secs)} s`, note: "Power to the gold", tone: "soon" };
  const head = `Peak Demand ${secs} s`;
  const rate = rcRate(s);
  if (rate > 1 && rcAllSafe(s)) return { head, note: `Output ×${rate}`, tone: "double" };
  if (!rcAllSafe(s)) {
    const out = Array.from({ length: rcRules(s.level, s.rev).sys }, (_, i) => i).filter((i) => !rcInBand(s, i));
    // Power last: when another system is out too, that is the one to put right first.
    const gi = out.find((i) => i !== RC_POWER) ?? RC_POWER;
    return { head, note: `${RC_SYSTEM_NAMES[gi]} ${gi === RC_GEN ? "down" : "out of range"}`, tone: "lost" };
  }
  return { head, note: "Power to the gold", tone: "lost" };
}

/** Peak Demand's plate, two lines over the core (clear of the machines' names and the gauges): plain, for the look to come. */
function drawPeak(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  const m = rcPeakWords(V.s);
  if (!m) return;
  // From Hard the reserve stands beside the core: stop short of it.
  const w = L.tank ? 2 * (L.tank.cx - L.tank.w / 2 - L.w / 2) - 6 : clamp(L.w * 0.39, 124, 160);
  const y = L.cy - 20;
  rr(ctx, L.w / 2 - w / 2, y, w, 40, 10);
  ctx.fillStyle = m.tone === "double" ? "#e2c07a" : "rgba(10,15,32,0.94)";
  ctx.fill();
  ctx.strokeStyle = m.tone === "lost" ? "#ff5a6e" : "#e2c07a";
  ctx.lineWidth = 2;
  ctx.stroke();
  const ink = m.tone === "double" ? "#06080f" : m.tone === "lost" ? "#ffd0d6" : "#f6e2ab";
  fitText(ctx, L.w / 2, y + 17, m.head, 13, 800, ink, w - 10);
  fitText(ctx, L.w / 2, y + 33, m.note, 12, 700, ink, w - 10);
}

function drawKeys(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  ctx.save();
  ctx.globalAlpha = 1;
  if (V.fin) ctx.globalAlpha = 0.5;
  for (const k of L.keys) {
    ctx.save();
    drawKey(ctx, k, V);
    ctx.restore();
  }
  ctx.restore();
  if (!V.s.acted && V.s.tick < 240 && !V.fin) {
    const bot = L.keys.filter((k) => k.key === RC_KEY_RODS || k.key === RC_KEY_VENT);
    for (const [i, k] of bot.entries()) drawThumb(ctx, k.x + k.w / 2 - 32, L.h - 84, i === 1);
  }
}

/* ================================ The frame ================================ */

/** The HUD's pills (the Action group's one HUD): the level, the alarm count and Output. */
function drawPills(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  const s = V.s;
  const rules = rcRules(s.level, s.rev);
  const n = s.alarm >= 0 ? s.alarm + 1 : Math.max(1, s.nextAlarm);
  const out = Math.min(100, Math.floor((100 * s.out) / rcTune(s.rev).outFull));
  const left: ActionChip[] = [
    { label: "", value: s.level.charAt(0).toUpperCase() + s.level.slice(1), tone: "plain" },
    { label: "ALARM", value: `${Math.min(n, rules.alarms)}/${rules.alarms}`, tone: s.alarm >= 0 && !V.fin ? "bad" : "plain" },
  ];
  const right: ActionChip[] = [{ label: "OUTPUT", value: V.od ? `${out}% ×2` : `${out}%`, tone: "gold" }];
  drawActionHud(ctx, L.w, [{ left, right }]);
}

/** The run's finish: the gold plaque for a reactor held to the buzzer, the red one for a meltdown (the signed words). */
function drawFinish(ctx: CanvasRenderingContext2D, L: RcLayout, V: View) {
  if (!V.fin || !finishPlaqueLive()) return;
  const s = V.s;
  const rules = rcRules(s.level, s.rev);
  const won = V.fin === "win";
  const words = ["three", "four", "five", "six"][rules.sys - 3]!;
  drawFinishPlaque(
    ctx,
    L.w,
    L.h,
    finishPlaqueAge(ctx, s.finishTick, "reactor"),
    won
      ? { headline: "REACTOR HELD", line: `${words.toUpperCase()} SYSTEMS STABLE`, chips: [{ label: "Output", value: Math.min(100, Math.floor((100 * s.out) / rcTune(s.rev).outFull)), suffix: "%" }, { label: "Alarms clean", value: rcCleanAlarms(s), suffix: ` / ${rules.alarms}` }] }
      : { headline: "MELTDOWN", line: `HEAT HIT THE TOP AT ${Math.floor(s.finishTick / 3600)}:${String(Math.floor(s.finishTick / 60) % 60).padStart(2, "0")}`, chips: [{ label: "Output", value: Math.min(100, Math.floor((100 * s.out) / rcTune(s.rev).outFull)), suffix: "%" }, { label: "Alarms clean", value: rcCleanAlarms(s), suffix: ` / ${rules.alarms}` }], accent: "#ff5a6e" },
    { still: reducedMotion(), cy: L.h * 0.47 },
  );
}

/** The shared success layer: a clean sequence, the reactor held to the buzzer, and a missed alarm's red pulse. */
export const REACTOR_FX: ArcadeFxSpec<RcState> = {
  game: "reactor",
  world: "realworld",
  width: 390,
  height: 660,
  fit: "stretch",
  shake: false,
  events: [
    { kind: "streak", count: (s) => s.outcome.filter((o) => o === 1).length, label: () => "CLEAN SEQUENCE!" },
    { kind: "final", count: (s) => (s.ended === 1 ? 1 : 0), label: () => "REACTOR HELD!" },
  ],
  misses: [{ count: (s) => s.outcome.filter((o) => o === 3).length, at: () => null }],
};

/** Draws the whole control room for a state at a canvas size (inside the shared success layer). */
export function drawReactor(ctx: CanvasRenderingContext2D, state: RcState, size: CanvasSize): void {
  // From reactorRev 2 it is drawn in the signed look (reactor2.renderer.ts); everything below is reactorRev 1's.
  if (state.rev >= RC_REV_PEAK) return drawReactor2(ctx, state, size);
  arcadeFx(ctx, REACTOR_FX, state, () => drawReactorRoom(ctx, state, size), size);
}

function drawReactorRoom(ctx: CanvasRenderingContext2D, state: RcState, size: CanvasSize): void {
  const V = view(state);
  const L = rcLayout(size.width, size.height, V.sys);
  ctx.save();
  drawBackdrop(ctx, L, V);
  drawCore(ctx, L, V);
  ctx.save();
  if (V.fin === "loss") ctx.filter = "sepia(0.6) saturate(1.4) hue-rotate(-20deg)";
  if (L.turb) drawTurbine(ctx, L.turb.cx, L.turb.cy, L.turb.r, V);
  if (L.tank) drawTank(ctx, L.tank.cx - L.tank.w / 2, L.tank.y0, L.tank.w, L.tank.h, V);
  if (L.gen) drawGen(ctx, L.gen.cx, L.gen.cy, L.gen.r, V);
  for (let gi = 0; gi < 3; gi++) {
    ctx.save();
    drawGauge(ctx, L, V, gi);
    ctx.restore();
  }
  ctx.restore();
  drawPeak(ctx, L, V);
  drawStrip(ctx, L, V);
  if (V.fin) {
    const g = ctx.createRadialGradient(L.w / 2, L.worldH * (V.fin === "win" ? 0.3 : 0.18), 0, L.w / 2, L.worldH * 0.3, L.h * 0.85);
    const c = V.fin === "win" ? "255,233,168" : "255,31,61";
    g.addColorStop(V.fin === "win" ? 0.4 : 0.25, `rgba(${c},${V.fin === "win" ? 0 : 0.05})`);
    g.addColorStop(1, `rgba(${c},${V.fin === "win" ? 0.2 : 0.45})`);
    ctx.fillStyle = g;
    rr(ctx, 0, 0, L.w, L.worldH - 6, 18);
    ctx.fill();
  }
  drawKeys(ctx, L, V);
  drawPills(ctx, L, V);
  drawFinish(ctx, L, V);
  ctx.restore();
}

export const reactorArtGame = { draw: drawReactor };

/**
 * The game tile's picture (scripts/shots/tile-scenes): the core in its bezel, calm and glowing, with a conduit either
 * side and the turbine on the left one (no text, no keys), in a `size` square.
 */
export function paintReactorTile(ctx: CanvasRenderingContext2D, size: number): void {
  const s = rcInitTile();
  const V = view(s);
  const R = size * 0.2;
  const cy = size * 0.5;
  const tr = size * 0.15;
  const L = { w: size, cy, R, pipeL: size * 0.2, pipeR: size, turb: { cx: size * 0.16, cy, r: tr }, tank: null, gen: null } as unknown as RcLayout;
  drawCore(ctx, L, V);
  // The turbine without its label (a tile carries no text).
  const own = ctx as unknown as { fillText: unknown };
  own.fillText = () => undefined;
  try {
    drawTurbine(ctx, size * 0.16, cy, tr, V);
  } finally {
    delete own.fillText;
  }
}

/* ================================ The reveal: the run as traces ================================ */

export const RC_REVEAL_W = 390;
export const RC_REVEAL_H = 560;

/** The reveal's words, in the picture's units: 10 px or more on a 375 px phone, which shows it at 0.88 of its size. */
const REVEAL_LABEL = 12;

/**
 * The reveal's board (the signed #745 B reveal): one lane per system on the level, its band shaded (the turbine's
 * follows the grid's moving demand, dashed gold; the reserve marks its low line and each refill; the power lane its
 * ×2 stripe), the run's trace in the system's colour and its time out of band in red; each alarm marked at the top
 * (a tick cleared clean, a cross missed), the backup's down time shaded.
 */
export function drawReactorReveal(ctx: CanvasRenderingContext2D, state: RcState, size: CanvasSize): void {
  const w = size.width;
  const hh = size.height;
  const rules = rcRules(state.level, state.rev);
  ctx.save();
  ctx.fillStyle = "#070b17";
  ctx.fillRect(0, 0, w, hh);
  ctx.fillStyle = "rgba(226,192,122,0.04)";
  ctx.fillRect(0, 0, w, hh);
  const lanes = rules.sys;
  const padL = 34;
  const padR = 12;
  const top = 34;
  const bot = 24;
  const gap = 9;
  const laneH = (hh - top - bot - gap * (lanes - 1)) / lanes;
  const xOf = (tick: number) => padL + (tick / RC_RUN_TICKS) * (w - padL - padR);
  const samples = state.tr[0]?.length ?? 0;
  const tickOf = (i: number) => i * RC_TRACE_EVERY;
  for (const sp of state.spans) {
    if (sp[0] !== 1) continue;
    const x = xOf(sp[1]!);
    ctx.save();
    ctx.setLineDash([3, 4]);
    line(ctx, x, top - 4, x, hh - bot, "rgba(255,255,255,0.12)", 1);
    ctx.restore();
    const clean = sp[3] === 1;
    ctx.beginPath();
    ctx.arc(x, 16, 9, 0, Math.PI * 2);
    ctx.fillStyle = clean ? "#16c35b" : sp[3] === 2 ? "#f28c38" : "#ff5a6e";
    ctx.fill();
    if (sp[3] === 3) crossMark(ctx, x, 16, 10, "#fff");
    else tickMark(ctx, x, 16, 10, "#fff");
  }
  for (let li = 0; li < lanes; li++) {
    const gi = li;
    const y0 = top + li * (laneH + gap);
    const y1 = y0 + laneH;
    const yOf = (v: number) => y1 - clamp((v / RC_FULL - 0.05) / 0.9, 0, 1) * laneH;
    rr(ctx, padL, y0, w - padL - padR, laneH, 8);
    ctx.fillStyle = "#0b1226";
    ctx.fill();
    ctx.strokeStyle = "#26376b";
    ctx.lineWidth = 1;
    ctx.stroke();
    sysGlyph(ctx, gi, padL / 2, (y0 + y1) / 2, 17, RC_SYS_LOOK[gi]!.col);
    ctx.save();
    rr(ctx, padL, y0, w - padL - padR, laneH, 8);
    ctx.clip();
    if (gi === RC_GEN) {
      // the backup: running is its band; its down spans shaded red
      ctx.fillStyle = "rgba(47,191,113,0.2)";
      ctx.fillRect(padL, y0, w - padL - padR, laneH);
      for (const sp of state.spans)
        if (sp[0] === 2) {
          const end = sp[2]! > sp[1]! ? sp[2]! : state.finishTick || state.tick;
          ctx.fillStyle = "rgba(255,90,110,0.45)";
          ctx.fillRect(xOf(sp[1]!), y0, Math.max(2, xOf(end) - xOf(sp[1]!)), laneH);
        }
      const down = state.spans.filter((sp) => sp[0] === 2).reduce((n, sp) => n + Math.max(0, (sp[2]! > sp[1]! ? sp[2]! : state.finishTick || state.tick) - sp[1]!), 0);
      const trips = state.spans.filter((sp) => sp[0] === 2).length;
      const note = trips ? `Tripped ${trips}×, down ${(down / 60).toFixed(1)} s` : "Ran the whole run";
      text(ctx, w - padR - 70, y0 + 15, note, REVEAL_LABEL, 800, "#eef2ff", "center");
      ctx.restore();
      continue;
    }
    const bandAt = (i: number): [number, number] => {
      if (gi === RC_TURB) {
        const d = state.trDem[i] ?? state.demand;
        return [d - rules.window / 2, d + rules.window / 2];
      }
      return rcBand(state, gi);
    };
    ctx.beginPath();
    for (let i = 0; i < samples; i++) ctx[i ? "lineTo" : "moveTo"](xOf(tickOf(i)), yOf(bandAt(i)[1]));
    for (let i = samples - 1; i >= 0; i--) ctx.lineTo(xOf(tickOf(i)), yOf(bandAt(i)[0]));
    ctx.closePath();
    ctx.fillStyle = "rgba(47,191,113,0.2)";
    ctx.fill();
    if (gi === RC_POWER) {
      const [, hi] = rcBand(state, RC_POWER);
      ctx.fillStyle = "rgba(226,192,122,0.28)";
      const K = rcTune(state.rev);
      const stripe = yOf(hi - rcStripe(state)) - yOf(hi);
      // reactorRev 2: the stripe only paid in Peak Demand, so it is shown there alone (reactorRev 3 pays it all round).
      if (state.rev === RC_REV_PEAK) for (const from of K.peaks) ctx.fillRect(xOf(from), yOf(hi), xOf(from + K.peakTicks) - xOf(from), stripe);
      else ctx.fillRect(padL, yOf(hi), w - padL - padR, stripe);
    }
    if (gi === RC_TURB) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i < samples; i++) ctx[i ? "lineTo" : "moveTo"](xOf(tickOf(i)), yOf(state.trDem[i] ?? state.demand));
      ctx.strokeStyle = "#f6e2ab";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
    if (gi === RC_TANK) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      line(ctx, padL, yOf(rcTune(state.rev).low), w - padR, yOf(rcTune(state.rev).low), "#ff5a6e", 1.6);
      ctx.restore();
      // Each refill: one soft column where the reserve climbed by a real amount (a third of a tank or more).
      const tr = state.tr[RC_TANK]!;
      let from = -1;
      for (let i = 1; i <= tr.length; i++) {
        const up = i < tr.length && tr[i]! > tr[i - 1]!;
        if (up && from < 0) from = i - 1;
        if (!up && from >= 0) {
          if (tr[i - 1]! - tr[from]! >= RC_FULL / 3) {
            ctx.fillStyle = "rgba(62,232,192,0.18)";
            ctx.fillRect(xOf(tickOf(from)), y0 + 1, Math.max(3, xOf(tickOf(i - 1)) - xOf(tickOf(from))), laneH - 2);
          }
          from = -1;
        }
      }
    }
    const tr = state.tr[gi]!;
    ctx.beginPath();
    tr.forEach((v, i) => ctx[i ? "lineTo" : "moveTo"](xOf(tickOf(i)), yOf(v)));
    ctx.strokeStyle = RC_SYS_LOOK[gi]!.col;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.stroke();
    // time out of band, in red
    ctx.beginPath();
    let pen = false;
    tr.forEach((v, i) => {
      const [lo, hi] = bandAt(i);
      const out = v > hi || v < lo;
      if (out) {
        if (pen) ctx.lineTo(xOf(tickOf(i)), yOf(v));
        else ctx.moveTo(xOf(tickOf(i)), yOf(v));
      }
      pen = out;
    });
    ctx.strokeStyle = "#ff5a6e";
    ctx.lineWidth = 3;
    ctx.stroke();
    // The lane's callout (the signed reveal): its longest stretch out of band, or what the system did.
    let best = 0;
    let bestAt = 0;
    let run = 0;
    tr.forEach((v, i) => {
      const [lo, hi] = bandAt(i);
      run = v > hi || v < lo ? run + 1 : 0;
      if (run > best) {
        best = run;
        bestAt = i - Math.floor(run / 2);
      }
    });
    const secs = ((best * RC_TRACE_EVERY) / 60).toFixed(1);
    const nm = RC_SYS_LOOK[gi]!.name.charAt(0) + RC_SYS_LOOK[gi]!.name.slice(1).toLowerCase();
    let note = best > 0 ? `${nm} ran ${secs} s out` : `${nm} held in band`;
    if (gi === RC_POWER && state.od > 0 && best < 4) note = state.rev === RC_REV_BET ? (state.cuts ? `Output cut out ${state.cuts}×` : `In the gold for ${Math.round(state.od / 60)} s`) : state.rev === RC_REV_PEAK ? `Output ×2 for ${Math.round(state.od / 60)} s` : `Overdrive ×2 for ${Math.round(state.od / 60)} s`;
    if (gi === RC_TURB) note = best > 0 ? `Grid calls, longest ${secs} s off` : "Grid calls, every one caught";
    if (gi === RC_TANK) note = tr.some((v) => v <= 0) ? "Ran dry" : best > 0 ? `Low for ${secs} s` : "Refilled in time";
    ctx.font = font(REVEAL_LABEL, 800);
    const tw = ctx.measureText(note).width;
    // A long callout keeps all of its words inside the lane.
    const room = Math.max(70, tw / 2 + 8);
    const nx = best > 0 ? clamp(xOf(tickOf(bestAt)), padL + room, w - padR - room) : w - padR - room;
    rr(ctx, nx - tw / 2 - 6, y0 + 3, tw + 12, 16, 8);
    ctx.fillStyle = "rgba(7,11,23,0.85)";
    ctx.fill();
    text(ctx, nx, y0 + 15, note, REVEAL_LABEL, 800, best > 0 && gi !== RC_POWER ? "#ffd0d6" : "#eef2ff", "center");
    ctx.restore();
  }
  if (state.ended === 2) {
    const x = xOf(state.finishTick);
    line(ctx, x, top - 4, x, hh - bot, "#ff5a6e", 2);
  }
  for (const [tick, lab] of [[0, "0 s"], [RC_RUN_TICKS / 2, "30 s"], [RC_RUN_TICKS, "60 s"]] as const)
    text(ctx, clamp(xOf(tick), padL + 12, w - padR - 14), hh - 7, lab, REVEAL_LABEL, 700, "#8f9bbf", "center");
  ctx.restore();
}

export const reactorRevealArt = { draw: drawReactorReveal };
export { RC_KEY_REFILL, RC_KEY_START, RC_KEY_STEAM };
