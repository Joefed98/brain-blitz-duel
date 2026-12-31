/**
 * Landing Lights' art: the signed December 2026 night airfield (docs/build-dec-2026/puzzle-finals.md), drawn on a canvas
 * in world px (360 × 640). Every runway, plane and arrow is told apart by its colour alone (and its shape with the phone's Increase Contrast). The field keeps the sim's own
 * places at one even scale; the perimeter road and the grass run out to the edges of the play area (`LandingView`).
 *
 * Display only: it reads the sim's state (lib/arcade/landing.ts) and never writes to it. The ground, runways, lamps and
 * approach arrows are static and painted once into a device layer; planes, paths, rings, the beacon and the finish are
 * drawn each frame. Plane bodies fit the sim's touch radius (LL_R, 18 px; the bounds rule): each outline's farthest point
 * and a helicopter's rotor reach 18 px from the centre.
 */
import { COLOUR_MARK_PATH, drawColourMark } from "@/lib/colourMark";
import { landingConflict, type LandingConflict } from "./landingForecast";
import { prefersMoreContrast } from "@/lib/motion";
import type { RoundOutcome } from "@/lib/roundEnd/types";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { deviceLayer } from "./cache.renderer";
import { HUD_PILL_FONT } from "./hudPill.renderer";
import { hudInWorld, noteHud } from "./hudPlacement";
import {
  landingPreview,
  landingLevelSpec,
  landingRunways,
  llLineEnd,
  LL_FP,
  LL_FUEL_TICKS,
  LL_H,
  LL_HELI_C,
  LL_HELIPAD,
  LL_KIND_HELI,
  LL_KIND_JET,
  LL_R,
  LL_RUN_TICKS,
  LL_W,
  type LandingPlane,
  type LandingLevel,
  type LandingRunway,
  type LandingState,
} from "./landing";

/** The finishes' lengths (ms): the signed win and loss. */
export const LANDING_FINISH_MS = { win: 3_900, loss: 3_400 } as const;

/* ---- Colours ---- */

export const LL_COLOURS: readonly { name: string; hex: string }[] = [
  { name: "Orange", hex: "#ff9d0a" },
  { name: "Cyan", hex: "#06ccff" },
  { name: "Lime", hex: "#74ff24" },
  { name: "Violet", hex: "#ee62ff" },
];
/** The phone's Increase Contrast: each colour's own shape, on its planes and at the head of its runway. */
const MARKS = [COLOUR_MARK_PATH.YELLOW, COLOUR_MARK_PATH.BLUE, COLOUR_MARK_PATH.RED, COLOUR_MARK_PATH.GREEN] as const;
const HELI_HEX = "#f2f4ff";
const WARN = "#ff4662";
const EDGE = "#ffe9bd";
const TAXI_C = "#4fe08a";
const END = "#ff4a5a";
const SODIUM = "#d9954e";
const GOLD = "#ffd766";
const INK = "#07101a";

/** The scenery's scale. */
const K = 1.23;
/** A runway across: the asphalt's half width and the lit bars outside it (the landing zone is 22 px either side). */
const RW_HALF = 17.4;
const RW_BAR = 4.8;
const APRON = { x: 0.46 * LL_W, y: 0.6 * LL_H, w: 76 * K, h: 44 * K };
const BEACON_RADIUS = 150;
const TOWER = { x: APRON.x + APRON.w / 2 + 15 * K, y: APRON.y };
const PARKED = 8;

/** The part of the play area the field is drawn in, in world px: the world itself, or more where the area is taller or wider. */
export interface LandingView {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export const LANDING_WORLD: LandingView = { left: 0, top: 0, right: LL_W, bottom: LL_H };

/** The field in a w × h play area (CSS px): its largest even scale, centred. */
export function landingFit(w: number, h: number): { k: number; ox: number; oy: number; view: LandingView } {
  const k = Math.min(w / LL_W, h / LL_H) || 1;
  const ox = (w - LL_W * k) / 2;
  const oy = (h - LL_H * k) / 2;
  return { k, ox, oy, view: { left: -ox / k, top: -oy / k, right: (w - ox) / k, bottom: (h - oy) / k } };
}

export const llColourHex = (c: number): string => (c === LL_HELI_C ? HELI_HEX : (LL_COLOURS[c]?.hex ?? HELI_HEX));

function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

/** A small seeded generator for the scenery's fixed scatter (display only; never the sim's). */
function scatter(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

/** 0 … 1 from `from` for `over` seconds, eased in and out. */
function ease(s: number, from: number, over: number): number {
  const v = Math.max(0, Math.min(1, (s - from) / over));
  return v * v * (3 - 2 * v);
}

/* ---- Shapes ---- */

type Seg = readonly (string | number)[];
/** Outlines (SVG M/L/C/Z, absolute), traced with path calls (no Path2D, so Node renders work). */
function parsePath(d: string): Seg[] {
  const out: Seg[] = [];
  const re = /([MLCZ])([^MLCZ]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) out.push([m[1]!, ...(m[2]!.trim() ? m[2]!.trim().split(/[\s,]+/).map(Number) : [])]);
  return out;
}
const PLANE = parsePath(
  "M17.8 0C17.8 -1.9 15.8 -3 12.6 -3L5.4 -3L-3.2 -15.4L-7.2 -15.4L-2.8 -3L-9.8 -3L-13.4 -7.8L-16.6 -7.8L-14.6 0L-16.6 7.8L-13.4 7.8L-9.8 3L-2.8 3L-7.2 15.4L-3.2 15.4L5.4 3L12.6 3C15.8 3 17.8 1.9 17.8 0Z",
);
const JET = parsePath(
  "M18.6 0C18.6 -1.5 16.8 -2.5 13.6 -2.5L6 -2.5L-8 -12.6L-11.4 -12.6L-5 -2.5L-11.4 -2.5L-14.8 -6.8L-17.6 -6.8L-15.8 0L-17.6 6.8L-14.8 6.8L-11.4 2.5L-5 2.5L-11.4 12.6L-8 12.6L6 2.5L13.6 2.5C16.8 2.5 18.6 1.5 18.6 0Z",
);
function farthest(segs: readonly Seg[]): number {
  let far = 0;
  for (const s of segs) {
    const n = s.slice(1) as number[];
    for (let i = 0; i + 1 < n.length; i += 2) far = Math.max(far, Math.hypot(n[i]!, n[i + 1]!));
  }
  return far;
}
/** A plane body's scale, so its farthest point sits at the touch radius (a helicopter's rotor and boom). */
/** The signed bodies stand a little past the touch radius, inside the bounds rule's 2 px. */
const BODY_R = LL_R + 1.8;
const PROP_SCALE = BODY_R / farthest(PLANE);
const JET_SCALE = BODY_R / farthest(JET);
const HELI_SCALE = LL_R / 18.2;

/**
 * How far each kind's drawn body reaches from its centre (px): the outline's farthest point at its scale (a
 * helicopter's rotor disc and tail boom). The bounds rule holds it within 2 px of the touch radius (landing-check).
 */
export function landingArtReach(kind: number): number {
  if (kind === LL_KIND_HELI) return Math.max(14, 18.2) * HELI_SCALE;
  return kind === LL_KIND_JET ? farthest(JET) * JET_SCALE : farthest(PLANE) * PROP_SCALE;
}

function trace(ctx: CanvasRenderingContext2D, segs: readonly Seg[]): void {
  ctx.beginPath();
  for (const s of segs) {
    const n = s as (string | number)[];
    if (n[0] === "M") ctx.moveTo(n[1] as number, n[2] as number);
    else if (n[0] === "L") ctx.lineTo(n[1] as number, n[2] as number);
    else if (n[0] === "C") ctx.bezierCurveTo(n[1] as number, n[2] as number, n[3] as number, n[4] as number, n[5] as number, n[6] as number);
    else ctx.closePath();
  }
}

/** A soft round glow, as a radial gradient. */
function glowPaint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hex: string, a: number): CanvasGradient {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a));
  g.addColorStop(0.45, rgba(hex, a * 0.45));
  g.addColorStop(1, rgba(hex, 0));
  return g;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hex: string, a: number, paint?: CanvasGradient): void {
  if (a <= 0.01 || r <= 0) return;
  ctx.fillStyle = paint ?? glowPaint(ctx, x, y, r, hex, a);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Lights, [x, y, r, colour, strength]: a wet streak below, a bloom, a hard core, a white centre. */
type Light = readonly [number, number, number, string, number];

function wetTrail(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, st: number, wet: number): CanvasGradient {
  const trail = ctx.createLinearGradient(x, y, x, y + r * 8);
  trail.addColorStop(0, rgba(c, 0.32 * st * wet));
  trail.addColorStop(1, rgba(c, 0));
  return trail;
}

// Approach lights repeat every half second. Wing lights have the same local positions
// while a plane holds a heading. Keep only recent exact matches on this drawing surface.
type Lamp = { trail: CanvasGradient | null; halo: CanvasGradient; core: string; centre: string };
const signals = new WeakMap<CanvasRenderingContext2D, Map<string, Lamp>>();
function movingLamp(ctx: CanvasRenderingContext2D, light: Light, wet: number): Lamp {
  let saved = signals.get(ctx);
  if (!saved) {
    saved = new Map();
    signals.set(ctx, saved);
  }
  const [x, y, r, c, st] = light;
  const key = `${x}/${y}/${r}/${c}/${st}/${wet}`;
  let paint = saved.get(key);
  if (!paint) {
    if (saved.size >= 256) saved.clear();
    paint = {
      trail: wet > 0 ? wetTrail(ctx, x, y, r, c, st, wet) : null,
      halo: glowPaint(ctx, x, y, r * 3.4, c, 0.6 * st),
      core: rgba(c, Math.min(1, 0.5 + st)),
      centre: rgba("#ffffff", 0.85 * st),
    };
    saved.set(key, paint);
  }
  return paint;
}

function lights(ctx: CanvasRenderingContext2D, list: readonly Light[], wet = 0.55, moving = false): void {
  const paint = moving ? list.map((light) => movingLamp(ctx, light, wet)) : null;
  if (wet > 0) {
    list.forEach(([x, y, r, c, st], i) => {
      if (st <= 0.02) return;
      ctx.fillStyle = paint?.[i]?.trail ?? wetTrail(ctx, x, y, r, c, st, wet);
      ctx.beginPath();
      ctx.ellipse(x, y + r * 4.2, r * 0.9, r * 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  list.forEach(([x, y, r, c, st], i) => {
    if (st > 0.02) glow(ctx, x, y, r * 3.4, c, 0.6 * st, paint?.[i]?.halo);
  });
  list.forEach(([x, y, r, c, st], i) => {
    if (st <= 0.02) return;
    ctx.fillStyle = paint?.[i]?.core ?? rgba(c, Math.min(1, 0.5 + st));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = paint?.[i]?.centre ?? rgba("#ffffff", 0.85 * st);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** A point in a runway's own frame (along, across), in world px. */
const rwPt = (r: LandingRunway, al: number, ac: number): [number, number] => [r.x + al * r.dx - ac * r.dy, r.y + al * r.dy + ac * r.dx];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---- The static ground ---- */

/** Grass at night over a box, the same tones inside the field and beyond it. */
function paintGrass(ctx: CanvasRenderingContext2D, v: LandingView): void {
  const w = v.right - v.left;
  const h = v.bottom - v.top;
  const sky = ctx.createLinearGradient(0, v.top, 0, v.bottom);
  sky.addColorStop(0, "#0d1c27");
  sky.addColorStop(0.1, "#152a36");
  sky.addColorStop(0.26, "#1f3945");
  sky.addColorStop(0.46, "#243f50");
  sky.addColorStop(0.7, "#1d3845");
  sky.addColorStop(0.88, "#162e39");
  sky.addColorStop(1, "#0d1f27");
  ctx.fillStyle = sky;
  ctx.fillRect(v.left, v.top, w, h);
  const rnd = scatter(9);
  for (let i = 0; i < 16; i++) glow(ctx, v.left + rnd() * w, v.top + rnd() * h, 60 + rnd() * 90, i % 3 ? "#2b5a3c" : "#2b4a72", 0.2 + rnd() * 0.16);
  ctx.fillStyle = "rgba(190,215,255,0.05)";
  for (let i = 0; i < 800; i++) ctx.fillRect(Math.floor(v.left + rnd() * w), Math.floor(v.top + rnd() * h), 1, 1);
}

/** The field's edges fall off into the dark, the same on past them. */
function paintDusk(ctx: CanvasRenderingContext2D, field: LandingView, over: LandingView): void {
  const x = (field.left + field.right) / 2;
  const y = (field.top + field.bottom) / 2;
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.hypot(field.right - field.left, field.bottom - field.top) * 0.52);
  g.addColorStop(0.5, "rgba(3,9,16,0)");
  g.addColorStop(1, "rgba(3,9,16,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(over.left, over.top, over.right - over.left, over.bottom - over.top);
}

function paintGround(ctx: CanvasRenderingContext2D, level: LandingLevel, view: LandingView): void {
  const heli = landingLevelSpec(level).heliEvery > 0;
  paintGrass(ctx, view);
  // The perimeter road with sodium lamps, at the edge of the play area.
  const [L, T, R, B] = [view.left, view.top, view.right, view.bottom];
  ctx.strokeStyle = "rgba(17,23,31,0.72)";
  ctx.lineWidth = 6;
  roundRect(ctx, L + 9, T + 9, R - L - 18, B - T - 18, 16);
  ctx.stroke();
  const lamps: Light[] = [];
  const a = R - L - 18;
  const b = B - T - 18;
  const across = Math.max(2, Math.round(a / 58));
  const down = Math.max(2, Math.round(b / 60));
  for (let i = 0; i < across; i++) for (const y of [T + 9, B - 9]) lamps.push([L + 9 + ((i + 0.35) * a) / across, y, 1.1, SODIUM, 0.75]);
  for (let i = 0; i < down; i++) for (const x of [L + 9, R - 9]) lamps.push([x, T + 9 + ((i + 0.6) * b) / down, 1.1, SODIUM, 0.75]);
  for (const [x, y] of lamps) glow(ctx, x, y, 19, "#d68a36", 0.34);
  // Taxiways: dark asphalt from each runway to the apron, green centre lights.
  const taxiLights: Light[] = [];
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  for (const r of landingRunways(level)) {
    const [mx, my] = rwPt(r, r.len * 0.7, 0);
    const cx = (mx + APRON.x) / 2;
    const cy = my;
    for (const [w, col] of [
      [13 * K, "rgba(9,18,27,0.9)"],
      [10.4 * K, "#212a3d"],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(cx, cy, APRON.x, APRON.y);
      ctx.stroke();
    }
    for (let i = 1; i < 7; i++) {
      const f = i / 7;
      taxiLights.push([(1 - f) * (1 - f) * mx + 2 * (1 - f) * f * cx + f * f * APRON.x, (1 - f) * (1 - f) * my + 2 * (1 - f) * f * cy + f * f * APRON.y, 0.9, TAXI_C, 0.7]);
    }
  }
  if (heli) {
    ctx.strokeStyle = "rgba(38,42,60,0.9)";
    ctx.lineWidth = 8 * K;
    ctx.beginPath();
    ctx.moveTo(LL_HELIPAD.x, LL_HELIPAD.y);
    ctx.lineTo(APRON.x, APRON.y);
    ctx.stroke();
  }
  // The apron: concrete under two sodium floods, a puddle, and the terminal with lit windows.
  const { x: ax, y: ay, w: aw, h: ah } = APRON;
  ctx.fillStyle = "rgba(60,57,66,0.86)";
  roundRect(ctx, ax - aw / 2, ay - ah / 2, aw, ah, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(96,88,108,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();
  glow(ctx, ax - aw * 0.36, ay - ah * 0.06, aw * 0.44, "#e8c08a", 0.34);
  glow(ctx, ax + aw * 0.2, ay + ah * 0.06, aw * 0.5, "#b98a56", 0.2);
  ctx.fillStyle = "rgba(30,33,40,0.8)";
  ctx.beginPath();
  ctx.ellipse(ax + aw * 0.12, ay + ah * 0.28, 11 * K, 4 * K, 0, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, ax + aw * 0.1, ay + ah * 0.28, 7 * K, "#ffd79a", 0.42);
  const tbx = ax - aw / 2;
  const tby = ay + ah / 2 + 5 * K;
  const tbw = aw * 0.72;
  const tbh = 12 * K;
  ctx.fillStyle = "#141d29";
  roundRect(ctx, tbx, tby, tbw, tbh, 2);
  ctx.fill();
  ctx.strokeStyle = "#101824";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; tbx + 4 + i * 4.6 < tbx + tbw - 3; i++) {
    ctx.fillStyle = rgba("#ffcf7a", (i * 7) % 5 ? 0.8 : 0.16);
    ctx.fillRect(tbx + 4 + i * 4.6, tby + 2.6, 3, tbh - 5.2);
  }
  ctx.fillStyle = "rgba(255,207,122,0.14)";
  ctx.fillRect(tbx, tby + tbh, tbw, 6);
  // The tower (its turning beacon is drawn each frame).
  const { x: tx, y: ty } = TOWER;
  for (const [rad, alpha] of [
    [13, 0.45],
    [7.6, 0.8],
  ] as const) {
    ctx.fillStyle = "rgba(38,62,92,0.55)";
    ctx.strokeStyle = rgba("#6f9cc4", alpha * 0.7);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(tx, ty, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  lamps.push([tx, ty, 3.2, "#b9ffe0", 1]);
  if (heli) {
    const { x: hx, y: hy } = LL_HELIPAD;
    ctx.fillStyle = "#1a2433";
    ctx.strokeStyle = "#a9b2c6";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hx, hy, 21 * K, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#a08d4c";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 16.6 * K, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#dde2ee";
    ctx.fillRect(hx - 8.4, hy - 10.5, 4.6, 21);
    ctx.fillRect(hx + 3.8, hy - 10.5, 4.6, 21);
    ctx.fillRect(hx - 4, hy - 2.2, 8, 4.4);
    for (let i = 0; i < 8; i++) {
      const an = (i * Math.PI) / 4;
      lamps.push([hx + Math.cos(an) * 25.5 * K, hy + Math.sin(an) * 25.5 * K, 1.3, GOLD, 0.9]);
    }
  }
  lights(ctx, [...lamps, ...taxiLights], 0.45);
  for (const r of landingRunways(level)) paintRunway(ctx, r, false);
  for (const r of landingRunways(level)) paintArrow(ctx, r);
  paintDusk(ctx, view, view);
}

/** A runway: its colour on the ground, dark asphalt between two bars of light in its colour, keys, centre line, lamps. */
export function paintRunway(ctx: CanvasRenderingContext2D, r: LandingRunway, lit: boolean): void {
  const hex = LL_COLOURS[r.c]!.hex;
  const L = r.len;
  const out = RW_HALF + RW_BAR;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate((r.ang * Math.PI) / 180);
  const half = (L + 60) / 2;
  ctx.save();
  ctx.translate(half - 34, 0);
  ctx.scale(1, 56 / half);
  const spill = ctx.createRadialGradient(0, 0, 0, 0, 0, half);
  spill.addColorStop(0, rgba(hex, lit ? 0.36 : 0.24));
  spill.addColorStop(0.55, rgba(hex, lit ? 0.19 : 0.13));
  spill.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = spill;
  ctx.fillRect(-half, -half, half * 2, half * 2);
  ctx.restore();
  ctx.fillStyle = "rgba(9,14,22,0.95)";
  roundRect(ctx, -4, -out - 1.6, L + 8, out * 2 + 3.2, 4.5);
  ctx.fill();
  const as = ctx.createLinearGradient(0, -RW_HALF, 0, RW_HALF);
  as.addColorStop(0, "#1e2636");
  as.addColorStop(0.45, "#2c3649");
  as.addColorStop(0.55, "#2f3a4e");
  as.addColorStop(1, "#1f2737");
  ctx.fillStyle = as;
  roundRect(ctx, -1, -RW_HALF - 1, L + 2, RW_HALF * 2 + 2, 3);
  ctx.fill();
  ctx.strokeStyle = "rgba(118,132,150,0.4)";
  ctx.lineWidth = 0.9;
  roundRect(ctx, -1.6, -out - 0.2, L + 3.2, out * 2 + 0.4, 5);
  ctx.stroke();
  const rnd = scatter(r.c * 17 + 3);
  ctx.fillStyle = "rgba(9,12,19,0.45)";
  for (let i = 0; i < 6; i++) ctx.fillRect(28 + rnd() * L * 0.22, (rnd() - 0.5) * RW_HALF * 1.6, 18 + rnd() * 24, 2.6);
  ctx.fillStyle = "rgba(206,214,228,0.72)";
  for (let i = 0; i < 4; i++) for (const sy of [-1, 1]) ctx.fillRect(5, sy * (4 + i * 2.9) - 0.9, 11, 1.9);
  ctx.fillStyle = "rgba(190,199,214,0.62)";
  for (let x = 38; x < L - 14; x += 17) ctx.fillRect(x, -1, 8, 2);
  ctx.fillStyle = rgba(hex, 0.92);
  ctx.fillRect(17.6, -RW_HALF + 0.4, 2.8, RW_HALF * 2 - 0.8);
  // The two bars of light down the sides.
  ctx.save();
  ctx.shadowColor = rgba(hex, 0.9);
  ctx.shadowBlur = lit ? 16 : 9;
  ctx.fillStyle = hex;
  ctx.fillRect(4, -out, L - 11, RW_BAR);
  ctx.fillRect(4, RW_HALF, L - 11, RW_BAR);
  ctx.restore();
  ctx.restore();
  // Lights in world space, so the wet streaks fall straight down the screen.
  const ls: Light[] = [];
  for (let x = 6; x <= L - 9; x += (L - 15) / Math.round((L - 15) / 12.8))
    for (const sy of [-1, 1]) {
      ls.push([...rwPt(r, x, sy * (out + 1.2)), 1.2, EDGE, 0.6]);
      ls.push([...rwPt(r, x, sy * (RW_HALF + RW_BAR / 2)), 1.25, "#ffffff", 0.75]);
    }
  for (let i = -3; i <= 3; i++) ls.push([...rwPt(r, 1, i * 5), 1.35, hex, 0.95]);
  for (const sy of [-1, -0.33, 0.33, 1]) ls.push([...rwPt(r, L - 1.5, sy * 14), 1.4, END, 0.95]);
  lights(ctx, ls);
  if (prefersMoreContrast()) drawColourMark(ctx, MARKS[r.c]!, ...rwPt(r, 36, 0), 24);
}

/** The way in to a runway: a bold arrow in its colour, a row of approach lamps across it. */
function paintArrow(ctx: CanvasRenderingContext2D, r: LandingRunway): void {
  const hex = LL_COLOURS[r.c]!.hex;
  const ls: Light[] = [];
  for (let i = -3; i <= 3; i++) if (i) ls.push([...rwPt(r, -40, i * 5.8), 1.1, hex, 0.8]);
  ls.push([...rwPt(r, -66, 0), 1.1, hex, 0.8], [...rwPt(r, -61, 0), 1.1, hex, 0.8]);
  lights(ctx, ls);
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate((r.ang * Math.PI) / 180);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, col] of [
    [10, INK],
    [6, hex],
  ] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.lineTo(-13, 0);
    ctx.moveTo(-28, -15);
    ctx.lineTo(-12.5, 0);
    ctx.lineTo(-28, 15);
    ctx.stroke();
  }
  ctx.restore();
}

/** The dark that falls over the airfield on a loss, `k` 0 … 1. */
const LOSS_DARK = (k: number) => `rgba(7,17,38,${0.64 * k})`;

/** The night field carried on past the play area (the arena scene; display only, painted once per size, and again in the loss's dark). */
export function landingScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView, state?: LandingState): void {
  const bottom = Math.max(LL_H, view.bottom);
  paintGrass(ctx, { left: view.left, right: view.right, top: Math.min(0, view.boxTop ?? 0), bottom });
  paintDusk(ctx, { ...LANDING_WORLD, bottom }, { left: view.left, top: view.top, right: view.right, bottom });
  if (!state?.crash) return;
  ctx.fillStyle = LOSS_DARK(1);
  ctx.fillRect(view.left, view.top, view.right - view.left, bottom - view.top);
}

/* ---- Moving things ---- */

// Canvas gradients use the transform at fill time. Keep the fixed colours and stops for
// the tower and aircraft once per drawing surface. Positions and angles are still live.
function mixFlightPaints(ctx: CanvasRenderingContext2D) {
  const { x, y } = TOWER;
  const beacon = ctx.createRadialGradient(x, y, 0, x, y, BEACON_RADIUS);
  beacon.addColorStop(0, "rgba(196,240,226,0.2)");
  beacon.addColorStop(1, "rgba(196,240,226,0)");
  const cone = (hit: boolean) => {
    const g = ctx.createLinearGradient(14, 0, 80, 0);
    g.addColorStop(0, `rgba(238,240,226,${hit ? 0.14 : 0.5})`);
    g.addColorStop(0.6, `rgba(226,232,222,${hit ? 0.05 : 0.2})`);
    g.addColorStop(1, "rgba(226,232,222,0.02)");
    return g;
  };
  const spine = ctx.createLinearGradient(0, -14, 0, 14);
  spine.addColorStop(0, "rgba(255,255,255,0.24)");
  // Shape the fuselage with a tight reflection along the spine, leaving both wings in runway colour.
  spine.addColorStop(0.32, "transparent");
  spine.addColorStop(0.44, "rgba(255,255,255,0.38)");
  spine.addColorStop(0.53, "transparent");
  spine.addColorStop(0.64, "rgba(0,0,0,0.26)");
  spine.addColorStop(1, "rgba(0,0,0,0.14)");
  const pool = glowPaint(ctx, 54, 0, 15, "#fff6e0", 0.26);
  const halo = [...LL_COLOURS.map((c) => c.hex), HELI_HEX].map((c) => glowPaint(ctx, 0, 0, LL_R * 1.8, c, 0.2));
  return { beacon, spine, cone: cone(false), hit: cone(true), pool, halo };
}

const flightPaintByContext = new WeakMap<CanvasRenderingContext2D, ReturnType<typeof mixFlightPaints>>();
function flightPaints(ctx: CanvasRenderingContext2D) {
  let paint = flightPaintByContext.get(ctx);
  if (!paint) {
    paint = mixFlightPaints(ctx);
    flightPaintByContext.set(ctx, paint);
  }
  return paint;
}

/** The tower's turning beacon: two faint sweeps. */
function drawBeacon(ctx: CanvasRenderingContext2D, t: number): void {
  const { x: tx, y: ty } = TOWER;
  const ba = t * 0.9 + 0.6;
  const L = BEACON_RADIUS;
  ctx.fillStyle = flightPaints(ctx).beacon;
  for (const off of [0, Math.PI]) {
    const an = ba + off;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(an - 0.13) * L, ty + Math.sin(an - 0.13) * L);
    ctx.lineTo(tx + Math.cos(an + 0.13) * L, ty + Math.sin(an + 0.13) * L);
    ctx.closePath();
    ctx.fill();
  }
}

/** The approach lights' "rabbit": a white strobe running in toward each threshold twice a second. */
function drawRabbits(ctx: CanvasRenderingContext2D, runways: readonly LandingRunway[], t: number): void {
  const ph = (((t * 2) % 1) + 1) % 1;
  lights(ctx, runways.map((r): Light => [...rwPt(r, -74 + ph * 14, 0), 2.2, "#ffffff", 1]), 0.55, true);
}

export interface LandingPlaneLook {
  c: number;
  kind: number;
  x: number;
  y: number;
  /** Heading (radians; 0 east). */
  a: number;
  /** On the ground (the shadow sits close). */
  ground?: boolean;
  /** Touched (the loss). */
  hit?: boolean;
  scale?: number;
  alpha?: number;
}

/** A plane: its shadow below, landing lights ahead, the body in its colour, nav lights and the tail strobe. */
export function drawLandingPlane(ctx: CanvasRenderingContext2D, pl: LandingPlaneLook, t: number, marks?: boolean): void {
  const hex = llColourHex(pl.c);
  const paint = flightPaints(ctx);
  const air = pl.ground ? 0.3 : 1;
  const ca = Math.cos(pl.a);
  const sa = Math.sin(pl.a);
  const m = pl.scale ?? 1;
  ctx.save();
  if (pl.alpha !== undefined) ctx.globalAlpha *= pl.alpha;
  ctx.translate(pl.x, pl.y);
  if (pl.kind !== LL_KIND_HELI) {
    // The landing lights: a cone ahead and a pool where it meets the ground (light, not body).
    ctx.save();
    ctx.rotate(pl.a);
    ctx.scale(m, m);
    ctx.fillStyle = pl.hit ? paint.hit : paint.cone;
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(74, -23);
    ctx.quadraticCurveTo(82, 0, 74, 23);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    if (!pl.hit) glow(ctx, 54, 0, 15, "#fff6e0", 0.26, paint.pool);
    ctx.restore();
  }
  glow(ctx, 0, 0, LL_R * 1.8 * m, hex, 0.2, m === 1 ? paint.halo[pl.c] : undefined);
  if (pl.kind === LL_KIND_HELI) {
    const k = HELI_SCALE * m;
    ctx.fillStyle = "rgba(2,8,14,0.42)";
    ctx.beginPath();
    ctx.ellipse(8 * air, 11 * air, 11 * k, 8 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(pl.a);
    ctx.scale(k, k);
    ctx.fillStyle = "#cdd5ea";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    roundRect(ctx, -18.2, -1.6, 12, 3.2, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(242,244,255,0.1)";
    ctx.strokeStyle = "rgba(242,244,255,0.42)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const sp = t * 9 + 0.7;
    for (const [w, col] of [
      [3.6, INK],
      [2.1, HELI_HEX],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-13 * Math.cos(sp), -13 * Math.sin(sp));
      ctx.lineTo(13 * Math.cos(sp), 13 * Math.sin(sp));
      ctx.moveTo(13 * Math.sin(sp), -13 * Math.cos(sp));
      ctx.lineTo(-13 * Math.sin(sp), 13 * Math.cos(sp));
      ctx.stroke();
    }
    ctx.fillStyle = HELI_HEX;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#a9d4ff";
    ctx.beginPath();
    ctx.ellipse(3.4, 0, 2.8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    lights(ctx, [[-17 * k * ca, -17 * k * sa, 1.3, END, 1]], 0, true);
    ctx.restore();
    return;
  }
  const jet = pl.kind === LL_KIND_JET;
  const k = (jet ? JET_SCALE : PROP_SCALE) * m;
  if (jet && !pl.ground) {
    // The jet's exhaust trails, in its colour.
    ctx.strokeStyle = rgba(hex, 0.42);
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const o of [-6.6, 6.6]) {
      ctx.moveTo((-19 * ca - o * sa) * k, (-19 * sa + o * ca) * k);
      ctx.lineTo((-48 * ca - o * sa) * k, (-48 * sa + o * ca) * k);
    }
    ctx.stroke();
  }
  const shape = jet ? JET : PLANE;
  ctx.save();
  ctx.translate(9 * air * k, 13 * air * k);
  ctx.rotate(pl.a);
  ctx.scale(k, k);
  ctx.fillStyle = "rgba(3,9,16,0.42)";
  trace(ctx, shape);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(pl.a);
  ctx.scale(k, k);
  trace(ctx, shape);
  ctx.strokeStyle = "#05080f";
  ctx.lineWidth = 2.6;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = hex;
  ctx.fill();
  ctx.fillStyle = paint.spine;
  ctx.fill();
  // The spine's light and the cockpit.
  const body = jet ? 1.5 : 1.8;
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  roundRect(ctx, -12.5, -body, 24, body * 1.5, body * 0.7);
  ctx.fill();
  ctx.fillStyle = "rgba(6,12,22,0.82)";
  ctx.beginPath();
  ctx.moveTo(10.4, -body);
  ctx.lineTo(14.2, -body * 0.66);
  ctx.lineTo(14.2, body * 0.66);
  ctx.lineTo(10.4, body);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Nav lights: red on the left wingtip, green on the right, a white strobe at the tail.
  const wt = (lx: number, ly: number): [number, number] => [(lx * ca - ly * sa) * k, (lx * sa + ly * ca) * k];
  const strobe = (t * 1.25 + ((pl.x * 7) % 7) / 7) % 1 < 0.18 ? 1 : 0.45;
  const [bx, span] = jet ? [-9.6, 12] : [-5.2, 14.6];
  lights(ctx, [[...wt(bx, -span), 1.3, "#ff4040", 1], [...wt(bx, span), 1.3, "#40ff7a", 1], [...wt(-14.6, 0), 1.3, "#ffffff", strobe]], 0, true);
  if (MARKS[pl.c] && (marks ?? prefersMoreContrast())) drawColourMark(ctx, MARKS[pl.c]!, 0, 0, 15 * m);
  ctx.restore();
}

/** Low fuel: a ring that drains, amber over grey, with a pump at its top. */
function drawFuel(ctx: CanvasRenderingContext2D, x: number, y: number, f: number): void {
  const r = 28;
  const top = -Math.PI / 2;
  ctx.save();
  ctx.lineCap = "round";
  for (const [w, grey, amber] of [
    [6.6, "rgba(6,12,20,0.75)", "rgba(6,12,20,0.75)"],
    [4, "#8f9bad", f < 0.25 ? "#ff5a4a" : "#ffb02e"],
  ] as const) {
    ctx.lineWidth = w;
    ctx.strokeStyle = grey;
    ctx.beginPath();
    ctx.arc(x, y, r, top, top + Math.PI * 2 * Math.max(0.02, 1 - f - 0.04));
    ctx.stroke();
    if (f > 0) {
      ctx.strokeStyle = amber;
      ctx.beginPath();
      ctx.arc(x, y, r, top - Math.PI * 2 * f, top);
      ctx.stroke();
    }
  }
  ctx.translate(x, y - r);
  ctx.fillStyle = "#0a1018";
  ctx.beginPath();
  ctx.arc(0, 0, 9.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffbd3f";
  roundRect(ctx, -4.8, -5.8, 7, 10.6, 1.3);
  ctx.fill();
  ctx.fillRect(-6, 4.2, 9.4, 1.8);
  ctx.strokeStyle = "#ffbd3f";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(2.2, -1.2);
  ctx.lineTo(3.9, -1.2);
  ctx.lineTo(3.9, 3.2);
  ctx.lineTo(6, 3.2);
  ctx.lineTo(6, -2.8);
  ctx.lineTo(4.2, -5);
  ctx.stroke();
  ctx.fillStyle = "#0a1018";
  ctx.fillRect(-3.2, -4.3, 3.8, 3.4);
  ctx.restore();
}

/** An arrival on its way: a triangle at the edge of the field in the plane's colour (2 s ahead). */
function drawTab(ctx: CanvasRenderingContext2D, c: number, ex: number, ey: number, view: LandingView): void {
  const side = ey < 0 ? 0 : ex > LL_W ? 1 : ey > LL_H ? 2 : 3;
  const cx = Math.max(20, Math.min(LL_W - 20, ex));
  const cy = Math.max(20, Math.min(LL_H - 20, ey));
  const bx = side === 1 ? view.right - 8 : side === 3 ? view.left + 8 : cx;
  const by = side === 0 ? view.top + 8 : side === 2 ? view.bottom - 8 : cy;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate([Math.PI / 2, Math.PI, -Math.PI / 2, 0][side]!);
  glow(ctx, 9, 0, 17, "#ff7a45", 0.42);
  ctx.fillStyle = "#fff3ea";
  ctx.strokeStyle = INK;
  roundRect(ctx, 0.2, -8.2, 1.8, 16.4, 0.9);
  ctx.fill();
  ctx.fillStyle = llColourHex(c);
  ctx.lineWidth = 1.4;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(6.2, -6.6);
  ctx.lineTo(16.4, 0);
  ctx.lineTo(6.2, 6.6);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/** Two planes too close: a red ring and a red wash on each. */
function drawWarn(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 25.4, 0, Math.PI * 2);
  ctx.fillStyle = rgba(WARN, 0.16);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = rgba(WARN, 0.85);
  ctx.shadowBlur = 9;
  ctx.strokeStyle = "#8e1f33";
  ctx.lineWidth = 5.2;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = WARN;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.restore();
}

/** A plane after touchdown rolling down its runway, its trail behind it. */
function drawRolling(ctx: CanvasRenderingContext2D, r: LandingRunway, c: number, kind: number, roll: number, t: number, gone = true, wide = 1, marks?: boolean): void {
  const [x, y] = rwPt(r, r.len * roll, 0);
  ctx.save();
  if (gone && roll > 0.85) ctx.globalAlpha *= Math.max(0, 1 - (roll - 0.85) / 0.15);
  const [bx, by] = rwPt(r, Math.max(8, r.len * roll - 64), 0);
  const tr = ctx.createLinearGradient(bx, by, x, y);
  tr.addColorStop(0, "rgba(255,236,170,0)");
  tr.addColorStop(1, "rgba(255,243,200,0.75)");
  ctx.strokeStyle = tr;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6 * wide;
  ctx.beginPath();
  for (const o of [-5.4 * wide ** 0.4, 5.4 * wide ** 0.4]) {
    ctx.moveTo(...rwPt(r, Math.max(8, r.len * roll - 64), o));
    ctx.lineTo(...rwPt(r, r.len * roll - 8, o));
  }
  ctx.stroke();
  if (roll < 0.5) for (const o of [-5, 5]) glow(ctx, ...rwPt(r, 14 - roll * 20, o), (5 + roll * 16) * 2, "#c9d3e2", 0.35 * (1 - roll * 2));
  drawLandingPlane(ctx, { c, kind, x, y, a: (r.ang * Math.PI) / 180, ground: true, scale: 1 - 0.14 * Math.min(1, roll * 3) }, t, marks);
  ctx.restore();
}

/** A helicopter settling on the pad. */
function drawSettling(ctx: CanvasRenderingContext2D, age: number, t: number): void {
  const fade = age > 0.85 ? 1 - (age - 0.85) / 0.15 : 1;
  drawLandingPlane(ctx, { c: LL_HELI_C, kind: LL_KIND_HELI, x: LL_HELIPAD.x, y: LL_HELIPAD.y, a: -Math.PI / 2, ground: true, scale: 1 - 0.12 * Math.min(1, age * 2), alpha: fade }, t);
}

/** The held line's end. */
function drawReticle(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string): void {
  ctx.save();
  ctx.fillStyle = rgba(hex, 0.16);
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(x, y, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A drawn path: dashes in the plane's colour from its nose to the line's end. */
function drawPath(ctx: CanvasRenderingContext2D, x: number, y: number, path: readonly number[], hex: string, alpha = 1, thin = false): void {
  if (path.length < 2) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i < path.length; i += 2) ctx.lineTo(path[i]! / LL_FP, path[i + 1]! / LL_FP);
  if (thin) ctx.lineCap = "butt";
  ctx.setLineDash(thin ? [7.5, 4.5] : [8, 7]);
  if (!thin) {
    ctx.strokeStyle = rgba(INK, 0.8);
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.strokeStyle = hex;
  ctx.lineWidth = thin ? 1.8 : 3.4;
  ctx.stroke();
  ctx.restore();
}

/** Predictions are absolute ticks. Reuse them between course changes. One canvas must
 * never borrow another game's forecast, including an intro on the same seed. */
const forecasts = new WeakMap<CanvasRenderingContext2D, {
  arrivals: LandingState["arrivals"];
  key: string;
  tick: number;
  risk: LandingConflict | null;
}>();

function approachGuide(ctx: CanvasRenderingContext2D, s: LandingState, preview: LandingPlane | null): void {
  if (preview) {
    const x = preview.x / LL_FP;
    const y = preview.y / LL_FP;
    const colour = llColourHex(preview.c);
    drawPath(ctx, x, y, preview.path, colour);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, LL_R + 8, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    const to = preview.path;
    if (preview.ok && to.length) {
      drawReticle(ctx, to.at(-2)! / LL_FP, to.at(-1)! / LL_FP, colour);
    } else if (s.held) {
      const end = llLineEnd(s.sx, s.sy, s.fx, s.fy);
      drawReticle(ctx, end.x, end.y, colour);
    }
  } else if (s.held) drawReticle(ctx, s.fx, s.fy, "#d5e8ed");

  if (s.planes.length < 2) return;
  const key = [s.sel, s.armed, s.drawing, ...s.planes.map((p) => p.id)].join("/");
  let memo = forecasts.get(ctx);
  // A drag can change direction every frame. Between inputs even an eight-second forecast
  // only needs to move its horizon a few times a second. Markers themselves remain live.
  if (!memo || memo.arrivals !== s.arrivals || memo.key !== key || memo.tick > s.tick || s.tick - memo.tick >= (s.drawing ? 2 : 8)) {
    memo = { arrivals: s.arrivals, key, tick: s.tick, risk: landingConflict(s, preview) };
    forecasts.set(ctx, memo);
  }
  const risk = memo.risk;
  if (!risk || risk.tick <= s.tick) return;
  const touch = risk.kind === "touch";
  const x = (risk.ax + risk.bx) / 2;
  const y = (risk.ay + risk.by) / 2;
  const colour = touch ? "#ff6a68" : "#ffce73";
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = colour;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(risk.ax, risk.ay);
  ctx.lineTo(risk.bx, risk.by);
  ctx.stroke();
  for (const [px, py] of [[risk.ax, risk.ay], [risk.bx, risk.by]] as const) {
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  if (touch) {
    ctx.moveTo(x - 4, y - 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x - 4, y + 4);
  } else {
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x, y + 1);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y + 5.1);
  }
  ctx.stroke();
  ctx.restore();
}

/** Where the `i`th parked plane stands on the apron, nose up. */
const parkedAt = (i: number): [number, number] => [APRON.x + ((i % 4) - 1.5) * 21, APRON.y - 12 + Math.floor(i / 4) * 25];

function drawParked(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, size: number, fill: string, edge: string, air: number, cockpit = false): void {
  for (const pass of [0, 1]) {
    ctx.save();
    ctx.translate(x + (pass ? 0 : 1.6 + 5 * air), y + (pass ? 0 : 2.6 + 9 * air));
    ctx.rotate(a);
    ctx.scale(size, size);
    trace(ctx, PLANE);
    if (pass) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1 + 2 * Math.min(1, air);
      ctx.lineJoin = "round";
      if (cockpit) ctx.stroke();
      ctx.fillStyle = fill;
    } else ctx.fillStyle = `rgba(4,9,16,${0.4 - 0.15 * air})`;
    ctx.fill();
    if (pass && cockpit) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(-10, -0.8, 16, 1.6);
      ctx.fillStyle = "#38506e";
      ctx.beginPath();
      ctx.arc(8.4, 0, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The apron fills as planes land: a full apron is the level's goal. */
function drawApron(ctx: CanvasRenderingContext2D, share: number, fill: string): void {
  const n = Math.min(PARKED, Math.round(PARKED * share));
  for (let i = 0; i < n; i++) drawParked(ctx, ...parkedAt(i), -Math.PI / 2, 0.5, fill, "rgba(40,48,64,0.6)", 0);
}

/* ---- The finishes ---- */

/** A four-point flash. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, turn = 0): void {
  if (a <= 0.01 || r <= 0) return;
  glow(ctx, x, y, r * 2.3, "#ffe9a0", 0.72 * a);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.globalAlpha *= a;
  ctx.fillStyle = "#fffbe8";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const an = (i * Math.PI) / 4 - Math.PI / 2;
    const d = i % 2 ? r * 0.21 : r;
    ctx.lineTo(Math.cos(an) * d, Math.sin(an) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The win: the last plane rolls out, gold lamps chase it down every runway, the parked planes rise and flash in turn, and the tower makes one sweep. */
function drawWin(ctx: CanvasRenderingContext2D, s: LandingState, runways: readonly LandingRunway[], e: number, t: number, view: LandingView): void {
  // Planes still in the air fly on out of the picture.
  const away = 1 - ease(e, 0.1, 0.9);
  if (away > 0.01)
    for (const p of s.planes)
      drawLandingPlane(ctx, { c: p.c, kind: p.kind, x: (p.x + p.vx * e * 60) / LL_FP, y: (p.y + p.vy * e * 60) / LL_FP, a: Math.atan2(p.vy, p.vx), alpha: away }, t);
  runways.forEach((r, i) => {
    const chase = Math.max(0, Math.min(1, (e - 0.3 - i * 0.42) / 1.7));
    if (chase <= 0) return;
    const head = 5 + chase * (r.len - 14);
    const live = 1 - ease(chase, 0.94, 0.06);
    const out = RW_HALF + RW_BAR + 1.2;
    // The bars warm to gold behind it.
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate((r.ang * Math.PI) / 180);
    ctx.shadowColor = "rgba(255,206,84,0.95)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = rgba("#ffd24a", r.c === 0 ? 0.62 : 0.2);
    for (const y of [-RW_HALF - RW_BAR, RW_HALF]) ctx.fillRect(4, y, Math.min(r.len - 11, Math.max(0, head - 4)), RW_BAR);
    ctx.restore();
    const ls: Light[] = [];
    const n = Math.round((r.len - 15) / 12.8);
    for (let j = 0; j <= n; j++) {
      const x = 6 + (j * (r.len - 15)) / n;
      if (x > head) break;
      // The lamps nearest the head swing out in a wave, then settle back.
      const wave = Math.max(0, 1 - (head - x) / 62) * live;
      for (const sy of [-1, 1]) ls.push([...rwPt(r, x, sy * (out + wave * wave * 9)), 2.7 + wave * 1.7, "#ffdc7c", 1]);
    }
    lights(ctx, ls, 0.4);
    for (const sy of [-1, 1]) star(ctx, ...rwPt(r, head, sy * (out + 10 * live)), 16, live);
  });
  // The last plane down, out along its runway.
  const last = [...s.landings].reverse().find((l) => l.c !== LL_HELI_C);
  const r = runways.find((q) => q.c === last?.c) ?? runways[0]!;
  const from = last && s.tick - last.tick < 90 ? Math.min(0.72, 0.05 + ((s.tick - last.tick) / 90) * 0.95) : 0.12;
  drawRolling(ctx, r, r.c, last?.kind ?? 0, from + (0.78 - from) * ease(e, 0, 2.6), t, false, 1.8);
  // The parked planes rise, flash their beacons one after another and come down gold.
  for (let i = 0; i < PARKED; i++) {
    const [px, py] = parkedAt(i);
    const up = ease(e, 0.55 + i * 0.1, 0.8) * (1 - ease(e, 1.7 + i * 0.11, 0.75));
    const out = (i % 4) - 1.5;
    const dir = i < 4 ? -1 : 1;
    const x = px + out * (dir < 0 ? 15 : 22) * up;
    const y = py + dir * (dir < 0 ? 52 + (i % 2) * 4 : 62 - Math.abs(out + 0.5) * 5) * up;
    const a = -Math.PI / 2 + (out * 0.2 * -dir + (dir > 0 ? Math.PI * 0.86 : 0)) * up;
    if (up > 0.02) {
      // The light it climbs on: a broad pale beam past the plane, a bright line down its middle.
      const ex = px + (x - px) * 1.36;
      const ey = py + (y - py) * 1.36;
      const g = ctx.createLinearGradient(px, py, ex, ey);
      g.addColorStop(0, "rgba(255,232,158,0.86)");
      g.addColorStop(0.55, "rgba(255,232,158,0.5)");
      g.addColorStop(1, "rgba(255,232,158,0)");
      const far = Math.hypot(ex - px, ey - py) || 1;
      const [nx, ny] = [-(ey - py) / far, (ex - px) / far];
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(px - nx * 3, py - ny * 3);
      ctx.lineTo(ex - nx * 13, ey - ny * 13);
      ctx.lineTo(ex + nx * 13, ey + ny * 13);
      ctx.lineTo(px + nx * 3, py + ny * 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(255,220,120,${0.8 * up})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.strokeStyle = `rgba(222,190,104,${0.85 * up})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(px, py, 8.5, 4.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const gold = ease(e, 0.95 + i * 0.16, 0.25);
    if (gold) glow(ctx, x, y, 34, "#ffe08c", (0.3 + 0.42 * up) * gold);
    drawParked(ctx, x, y, a, 0.5 + 0.44 * up, gold > 0.5 ? "#ffe39a" : "#fbfcff", gold > 0.5 ? "#e0922c" : "#a9bbd2", up, true);
    if (gold > 0.5) lights(ctx, [[x + Math.cos(a) * (6 + 6 * up), y + Math.sin(a) * (6 + 6 * up), 1 + 0.7 * up, "#ffe9a6", gold]], 0);
    const flash = ease(e, 0.85 + i * 0.16, 0.14) * (1 - ease(e, 1 + i * 0.16, 0.3));
    star(ctx, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 27, flash, 0.55);
  }
  // One sweep of the tower's lamp, once round and to rest where it began.
  const on = ease(e, 0.15, 0.5);
  if (on) {
    const { x: tx, y: ty } = TOWER;
    const an = -1.39 + ease(e, 0.6, 2.9) * Math.PI * 2;
    const reach = Math.hypot(view.right - view.left, view.bottom - view.top);
    ctx.save();
    ctx.globalAlpha *= on;
    // The light it trails: a soft wedge fading back from the beam, with fine slats in it.
    const slices = 24;
    const each = 0.72 / slices;
    const wedge = (a0: number, a1: number, k: number, hex: string, near: number, half: number, far: number) => {
      const g = ctx.createRadialGradient(tx, ty, 4, tx, ty, reach * 0.62);
      g.addColorStop(0, rgba(hex, near * k));
      g.addColorStop(0.5, rgba(hex, half * k));
      g.addColorStop(1, rgba(hex, far * k));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + Math.cos(a0) * reach, ty + Math.sin(a0) * reach);
      ctx.lineTo(tx + Math.cos(a1) * reach, ty + Math.sin(a1) * reach);
      ctx.closePath();
      ctx.fill();
    };
    for (let i = 0; i < slices; i++) {
      const k = (1 - i / slices) ** 0.95;
      wedge(an - each * (i + 1), an - each * i, k, "#ffeeb4", 0.4, 0.26, 0.15);
      wedge(an - each * (i + 0.9), an - each * (i + 0.08), k, "#ffeeb4", 0.55, 0.32, 0.17);
    }
    wedge(an - 0.03, an + 0.052, 1, "#fff4d0", 0.7, 0.4, 0.2);
    wedge(an - 0.014, an + 0.022, 1, "#fffbea", 0.85, 0.55, 0.3);
    glow(ctx, tx, ty, 46, "#ffedb4", 0.95);
    ctx.fillStyle = "#fffdf0";
    ctx.strokeStyle = "#dcb45e";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(tx, ty, 6.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tx, ty, 12, 0, Math.PI * 2);
    ctx.stroke();
    star(ctx, tx, ty, 13, 0.85);
    ctx.restore();
  }
}

/** The loss (two planes touched): the field goes dark, cold lamps swing up from the apron to the two planes and to the runways they never reached; the apron stays lit. */
function drawLoss(ctx: CanvasRenderingContext2D, s: LandingState, runways: readonly LandingRunway[], e: number, t: number, view: LandingView): void {
  const dark = ease(e, 0.05, 0.7);
  ctx.fillStyle = LOSS_DARK(dark);
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  const hit = s.crash ? s.planes.filter((p) => p.id === s.crash!.a || p.id === s.crash!.b) : [];
  const cx = s.crash ? s.crash.x / LL_FP : LL_W / 2;
  const cy = s.crash ? s.crash.y / LL_FP : LL_H / 2;
  // The planes that were still flying, faint now.
  for (const p of s.planes) if (!hit.includes(p)) drawLandingPlane(ctx, { c: p.c, kind: p.kind, x: p.x / LL_FP, y: p.y / LL_FP, a: Math.atan2(p.vy, p.vx), alpha: 1 - 0.62 * dark }, t);
  const ax = APRON.x;
  const ay = APRON.y;
  const up = ease(e, 0.4, 0.8);
  const strength = up * (1 - 0.52 * ease(e, 1.7, 0.9));
  const reach = Math.hypot(view.right - view.left, view.bottom - view.top);
  const homes = hit.map((p) => (p.c === LL_HELI_C ? ([LL_HELIPAD.x, LL_HELIPAD.y] as const) : (([r]) => [r!.x, r!.y] as const)(runways.filter((q) => q.c === p.c))));
  // The apron, still lit, its planes grey in the beams.
  glow(ctx, ax, ay, 98, "#d9b070", 0.62 * dark);
  ctx.save();
  ctx.globalAlpha *= 1 - 0.3 * dark;
  drawApron(ctx, s.pts / landingLevelSpec(s.level).goal, "#cfc8c0");
  ctx.restore();
  if (strength) {
    const beam = (tx: number, ty: number, wide: number, a: number) => {
      const aim = Math.atan2(ty - ay, tx - ax);
      const an = -Math.PI / 2 + (((aim + Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * ease(e, 0.35, 0.95);
      const g = ctx.createRadialGradient(ax, ay, 6, ax, ay, reach * 0.62);
      g.addColorStop(0, `rgba(188,246,250,${0.95 * a * strength})`);
      g.addColorStop(0.2, `rgba(118,206,218,${0.7 * a * strength})`);
      g.addColorStop(0.6, `rgba(84,164,184,${0.4 * a * strength})`);
      g.addColorStop(1, `rgba(66,136,164,${0.14 * a * strength})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(an - wide) * reach, ay + Math.sin(an - wide) * reach);
      ctx.lineTo(ax + Math.cos(an + wide) * reach, ay + Math.sin(an + wide) * reach);
      ctx.closePath();
      ctx.fill();
    };
    beam(cx, cy, 0.085, 1);
    for (const [hx, hy] of homes) beam(hx, hy, 0.14, 0.78);
    beam(view.left - 20, view.bottom, 0.17, 0.72);
    beam(view.right + 20, view.bottom, 0.17, 0.72);
    glow(ctx, ax, ay, 24, "#e2fbf4", 0.95 * strength);
  }
  for (const [hx, hy] of homes) glow(ctx, hx, hy, 46, "#86d2ea", 0.5 * up);
  for (const p of hit) drawPath(ctx, p.x / LL_FP, p.y / LL_FP, p.path, "#f3e0ae", 0.95, true);
  glow(ctx, cx, cy, 74, "#f5cf7c", 0.62 * up);
  for (const p of hit) drawWarn(ctx, p.x / LL_FP, p.y / LL_FP);
  for (const p of hit) drawLandingPlane(ctx, { c: p.c, kind: p.kind, x: p.x / LL_FP, y: p.y / LL_FP, a: Math.atan2(p.vy, p.vx), hit: true }, t);
}

/* ---- The frame ---- */

export interface LandingDrawOptions {
  /** Seconds into the finish once the run is over (its length: settled). */
  end?: { outcome: RoundOutcome["result"]; s: number };
  /** The part of the play area drawn (default: the world itself). */
  view?: LandingView;
}

/** The run's outcome, read from its ended state. */
export const landingOutcome = (s: Pick<LandingState, "crash">): RoundOutcome => (s.crash ? { result: "loss", cause: "collision" } : { result: "win" });

/** The count of landings, bold white on the field; the computer's panel lists it with the rest instead. */
function drawCount(ctx: CanvasRenderingContext2D, s: LandingState, view: LandingView): void {
  noteHud({ label: s.armed === undefined ? "Landed" : "Landings", value: `${s.pts} / ${landingLevelSpec(s.level).goal}`, main: true, gold: s.pts >= landingLevelSpec(s.level).goal });
  noteHud({ label: "Close calls", value: String(s.close) });
  if (!hudInWorld()) return;
  ctx.save();
  ctx.font = `900 14.5px ${HUD_PILL_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,6,12,0.75)";
  ctx.shadowBlur = 4;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(s.armed === undefined ? String(s.pts) : `${s.pts} / ${landingLevelSpec(s.level).goal}`, view.left + 19, view.top + 21);
  ctx.restore();
}

/** Draws one frame of the run in world px. */
export function drawLanding(ctx: CanvasRenderingContext2D, s: LandingState, opts: LandingDrawOptions = {}): void {
  const t = s.tick / 60;
  const view = opts.view ?? LANDING_WORLD;
  const over = s.crash !== null || s.tick >= LL_RUN_TICKS;
  const runways = landingRunways(s.level);
  const marks = prefersMoreContrast();
  deviceLayer(ctx, `landing:${s.level}${marks ? ":marks" : ""}`, (c) => paintGround(c, s.level, view));
  if (over) {
    const { outcome, s: e } = opts.end ?? { outcome: landingOutcome(s).result, s: 9 };
    if (outcome === "win") drawWin(ctx, s, runways, e, t, view);
    else drawLoss(ctx, s, runways, e, t, view);
    drawCount(ctx, s, view);
    return;
  }
  drawApron(ctx, s.pts / landingLevelSpec(s.level).goal, "#9299ac");
  drawBeacon(ctx, t);
  drawRabbits(ctx, runways, t);
  // Landings rolling out (1.5 s) and helicopters settling.
  for (const l of s.landings) {
    const age = (s.tick - l.tick) / 90;
    if (age < 0 || age > 1) continue;
    if (l.c === LL_HELI_C) drawSettling(ctx, age, t);
    else {
      const r = runways.find((q) => q.c === l.c);
      if (r) drawRolling(ctx, r, l.c, l.kind, Math.min(1, 0.05 + age * 0.95), t, true, 1, marks);
    }
  }
  // Arrivals due in the next 2 s: a triangle at the edge.
  for (let i = s.next; i < s.arrivals.length; i++) {
    const a = s.arrivals[i]!;
    const due = a[0] - s.tick;
    if (due > 120) break;
    if (due > 0) drawTab(ctx, a[5], a[1], a[2], view);
  }
  const preview = landingPreview(s);
  for (const p of s.planes) {
    if (p.id !== preview?.id) drawPath(ctx, p.x / LL_FP, p.y / LL_FP, p.path, llColourHex(p.c));
    else if (!s.drawing && p.ok) drawPath(ctx, p.x / LL_FP, p.y / LL_FP, p.path, llColourHex(p.c), 0.6, true);
  }
  if (s.armed !== undefined) approachGuide(ctx, s, preview);
  else if (s.held && s.sel >= 0) {
    const p = s.planes.find((q) => q.id === s.sel);
    if (p) {
      const e = llLineEnd(s.sx, s.sy, s.fx, s.fy);
      drawReticle(ctx, e.x, e.y, llColourHex(p.c));
    }
  }
  // Too close: the red rings, one a plane however many are near it.
  const near = new Set<number>();
  for (const w of s.warns) near.add(w.a).add(w.b);
  for (const p of s.planes) if (near.has(p.id)) drawWarn(ctx, p.x / LL_FP, p.y / LL_FP);
  // Diverted planes leaving with no landing (1.5 s).
  for (const d of s.diverts) {
    const dt = s.tick - d.tick;
    const age = dt / 90;
    if (age < 0 || age > 1) continue;
    drawLandingPlane(ctx, { c: d.c, kind: d.kind, x: (d.x + d.vx * dt) / LL_FP, y: (d.y + d.vy * dt) / LL_FP, a: Math.atan2(d.vy, d.vx), alpha: 1 - age }, t, marks);
  }
  for (const p of s.planes) {
    // Where the play area runs on past the field, an arrival fades in over its first stretch.
    const since = s.tick - (s.arrivals[p.id]?.[0] ?? 0);
    drawLandingPlane(ctx, { c: p.c, kind: p.kind, x: p.x / LL_FP, y: p.y / LL_FP, a: Math.atan2(p.vy, p.vx), ...(s.armed === undefined && since < 24 ? { alpha: Math.max(0, since / 24) } : {}) }, t, marks);
  }
  for (const p of s.planes) if (p.fuel >= 0) drawFuel(ctx, p.x / LL_FP, p.y / LL_FP, p.fuel / LL_FUEL_TICKS);
  drawCount(ctx, s, view);
}

/* ---- The reveal's board: the run's traffic map ---- */

export interface LandingTrack {
  c: number;
  /** The plane's flown track (px), sampled. */
  pts: number[];
  fuel: boolean;
  landed: boolean;
}

/**
 * The answer reveal's board: the whole run's traffic over the night airfield, every flown track faint in its colour, the
 * low-fuel landings ringed with a fuel drop, close calls numbered where they began, and the landings counted at each
 * runway. Drawn in world px.
 */
export function drawLandingTraffic(
  ctx: CanvasRenderingContext2D,
  level: LandingLevel,
  tracks: readonly LandingTrack[],
  closes: readonly { x: number; y: number }[],
  crash: { x: number; y: number } | null,
): void {
  paintGround(ctx, level, LANDING_WORLD);
  drawApron(ctx, 1, "#a3aab8");
  ctx.fillStyle = "rgba(4,7,12,0.38)";
  ctx.fillRect(0, 0, LL_W, LL_H);
  const counts = new Map<number, number>();
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const pass of [0, 1])
    for (const tr of tracks) {
      if (tr.pts.length < 4) continue;
      const hex = llColourHex(tr.c);
      ctx.beginPath();
      ctx.moveTo(tr.pts[0]!, tr.pts[1]!);
      for (let i = 2; i < tr.pts.length; i += 2) ctx.lineTo(tr.pts[i]!, tr.pts[i + 1]!);
      if (pass === 0) {
        ctx.strokeStyle = rgba(hex, 0.18);
        ctx.lineWidth = tr.fuel ? 6 : 4.5;
      } else {
        ctx.strokeStyle = rgba(hex, tr.fuel ? 0.95 : tr.landed ? 0.5 : 0.28);
        ctx.lineWidth = tr.fuel ? 2.6 : 1.6;
      }
      ctx.stroke();
    }
  ctx.restore();
  for (const tr of tracks) if (tr.landed) counts.set(tr.c, (counts.get(tr.c) ?? 0) + 1);
  for (const tr of tracks) {
    if (!tr.fuel || !tr.landed || tr.pts.length < 4) continue;
    const i = Math.min(tr.pts.length - 2, 2 * Math.floor((tr.pts.length / 2) * 0.3));
    const x = tr.pts[i]!;
    const y = tr.pts[i + 1]!;
    ctx.fillStyle = "rgba(10,6,4,0.85)";
    ctx.strokeStyle = "#ffb547";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffb547";
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.bezierCurveTo(x + 5, y - 1, x + 5, y + 5, x, y + 5);
    ctx.bezierCurveTo(x - 5, y + 5, x - 5, y - 1, x, y - 7);
    ctx.fill();
  }
  closes.forEach((p, i) => {
    ctx.fillStyle = "rgba(255,90,110,0.18)";
    ctx.strokeStyle = WARN;
    ctx.lineWidth = 2.2;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#ffd0d6";
    ctx.font = `900 15px ${HUD_PILL_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), p.x, p.y + 0.5);
  });
  if (crash) {
    glow(ctx, crash.x, crash.y, 50, "#ff5a2e", 0.5);
    drawWarn(ctx, crash.x, crash.y);
  }
  for (const r of landingRunways(level)) {
    const hex = LL_COLOURS[r.c]!.hex;
    const hz = r.dx !== 0;
    const at = hz ? r.x + r.dx * r.len * 0.62 : r.x + 50;
    const by = hz ? r.y - 36 : r.y + (r.dy * r.len) / 2;
    const text = `${counts.get(r.c) ?? 0} down`;
    // Drawn at about half size in the 375 px reveal: 19 px there is 10.
    ctx.font = `800 19px ${HUD_PILL_FONT}`;
    const w = Math.max(68, ctx.measureText(text).width + 20);
    const bx = Math.min(at, LL_W - w / 2 - 2);
    ctx.fillStyle = "rgba(4,6,12,0.86)";
    roundRect(ctx, bx - w / 2, by - 14, w, 28, 14);
    ctx.fill();
    ctx.strokeStyle = hex;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = hex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx, by + 0.5);
  }
  if (landingLevelSpec(level).heliEvery > 0) {
    const n = counts.get(LL_HELI_C) ?? 0;
    const text = `${n} down`;
    ctx.font = `800 19px ${HUD_PILL_FONT}`;
    const w = Math.max(68, ctx.measureText(text).width + 20);
    const bx = LL_HELIPAD.x + 14;
    const by = LL_HELIPAD.y - 46;
    ctx.fillStyle = "rgba(4,6,12,0.86)";
    roundRect(ctx, bx - w / 2, by - 14, w, 28, 14);
    ctx.fill();
    ctx.strokeStyle = HELI_HEX;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = HELI_HEX;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx, by + 0.5);
  }
}
