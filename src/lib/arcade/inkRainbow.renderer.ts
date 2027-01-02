/**
 * Rainbow Bridge's signed look (December 2026; docs/build-dec-2026/arcade-finals.md, Rainbow Bridge): open sky to the foot of
 * the phone, one slim ink bar with its gold par mark and the ten levels under it, thin rainbow rails, and Captain Joulz
 * beside the pot on a floating island. Render only, for inkRev 19 (flexible ink); older revisions keep
 * inkBridge.renderer.ts's own painters.
 *
 * The pictures in public/strategy/bow-*.webp are the signed mockup's own Blender sprites; the Captain is the app's
 * one final 2D drawing (captain2d.renderer.ts). Everything that touches the coin is drawn to the sim's own sizes (the rail 12 px, the coin's radius, each
 * bird's box, the pot's mouth); the sim is read here and never written to.
 */
import { artHash, reducedMotion } from "./art.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { CAPTAIN_2D_TALL, drawCaptain2D, type CaptainDrawing } from "./captain2d.renderer";
import { celebrate } from "./captain2d/celebrate.data";
import { crouch } from "./captain2d/crouch.data";
import { soar } from "./captain2d/soar.data";
import { threeQuarter } from "./captain2d/threeQuarter.data";
import type { CanvasSize } from "./engine";
import { hudInWorld, noteHud } from "./hudPlacement";
import { INK_FLEX, inkFlexGiveAt } from "./inkFlex";
import { inkAimOf } from "./inkAnchors";
import {
  INK_LIVE_PRE_CAP, INK_RIBBON_BIRD_H, INK_RIBBON_BIRD_W, INK_RIBBON_COIN, INK_RIBBON_HALF, INK_RIBBON_SPOUT_Y, INK_SKY_H, INK_WORLD_W,
  inkBirdDx, inkBucketX, inkBudgetNow, inkLiveNow, inkNoDrawZone,
  type InkLevel, type InkSeg, type InkState, INK_REV_AIM } from "./inkBridge";
import { inkBentSegs } from "./inkBridge.renderer";
import { seaDeviceScale, seaSprite } from "./seas.renderer";
import { strategyImage, type StrategyArtName } from "./strategyArt";
import { fxMemory } from "./strategyFx";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";

type Ctx = CanvasRenderingContext2D;
type P = { x: number; y: number };
const TAU = Math.PI * 2;
const FP = 256;

/** The seven bands of a drawn rail, and the ink bar's own set at full strength. */
const BANDS = ["#FF3B4E", "#FF8A1F", "#FFD923", "#35D05A", "#28B4FF", "#4B62FF", "#A44BFF"] as const;
const INK = ["#FF1F3D", "#FF7A00", "#FFD400", "#12C94A", "#00A6FF", "#4456FF", "#B03CFF"] as const;
const NAVY = "#17143A";
const RAIL = INK_RIBBON_HALF * 2;

/** The finishes' lengths, ms, and the signed clips' own clock at the end of them, s. */
export const BOW_FINISH_MS = { win: 4000, loss: 4000 } as const;
const BOW_CLIP_S = 4.25;

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const vgrad = (c: Ctx, y0: number, y1: number, ...stops: string[]): CanvasGradient => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};

/* ================================ Layout ================================ */

export interface BowLayout {
  /** CSS px to a world px, and the world's left edge on the canvas (its top is the canvas's top). */
  k: number;
  x: number;
}
export function bowLayout({ width, height }: CanvasSize): BowLayout {
  const k = Math.min(width / INK_WORLD_W, height / INK_SKY_H);
  return { k, x: (width - INK_WORLD_W * k) / 2 };
}
/** A canvas point as the whole world px a stroke records; null for a touch outside the world unless `hold` (a stroke under way). */
export function bowPoint(x: number, y: number, size: CanvasSize, hold: boolean): P | null {
  const at = bowLayout(size);
  const wx = (x - at.x) / at.k, wy = y / at.k;
  if (!hold && (wx < 0 || wy < 0 || wx > INK_WORLD_W || wy > INK_SKY_H)) return null;
  return { x: Math.round(clamp(wx, 0, INK_WORLD_W)), y: Math.round(clamp(wy, 0, INK_SKY_H)) };
}

/* ================================ Light and pictures ================================ */

/** A soft round light, kept as a sprite and scaled. */
export function glow(c: Ctx, x: number, y: number, r: number, hex: string, a: number, mode: GlobalCompositeOperation = "source-over"): void {
  if (a <= 0.004 || r <= 0.5) return;
  const sprite = seaSprite(`bow-glow-${hex}`, 128, (q, s) => {
    const g = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    for (const [t, v] of [[0, 1], [0.18, 0.72], [0.4, 0.34], [0.7, 0.08], [1, 0]] as const) g.addColorStop(t, rgba(hex, v));
    q.fillStyle = g;
    q.fillRect(0, 0, s, s);
  });
  if (!sprite) return;
  c.save();
  c.globalCompositeOperation = mode;
  c.globalAlpha *= clamp(a);
  c.drawImage(sprite as CanvasImageSource, x - r, y - r, r * 2, r * 2);
  c.restore();
}
/** A soft contact shadow, wider than tall. */
export function shade(c: Ctx, x: number, y: number, rx: number, ry: number, a: number): void {
  const sprite = seaSprite("bow-shade", 64, (q, s) => {
    const g = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, "rgba(8,40,20,1)");
    g.addColorStop(0.55, "rgba(8,40,20,.75)");
    g.addColorStop(1, "rgba(8,40,20,0)");
    q.fillStyle = g;
    q.fillRect(0, 0, s, s);
  });
  if (!sprite) return;
  c.save();
  c.globalAlpha *= a;
  c.drawImage(sprite as CanvasImageSource, x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6);
  c.restore();
}
export function glint(c: Ctx, x: number, y: number, r: number, a = 1): void {
  if (a <= 0.01 || r <= 0.5) return;
  glow(c, x, y, r * 1.1, "#FFFFFF", 0.6 * a, "lighter");
  c.save();
  c.fillStyle = `rgba(255,255,255,${clamp(a)})`;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4, q = i % 2 ? r * 0.12 : r;
    c.lineTo(x + Math.cos(ang) * q, y + Math.sin(ang) * q);
  }
  c.closePath();
  c.fill();
  c.restore();
}
/** A picture fitted to a box by its centre, mirrored on request; false while it is still loading. */
function pic(c: Ctx, name: StrategyArtName, x: number, y: number, w: number, h: number, flip = false, turn = 0): boolean {
  const i = strategyImage(name);
  if (!i) return false;
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  if (turn) c.rotate(turn);
  c.imageSmoothingQuality = "high";
  c.drawImage(i, -w / 2, -h / 2, w, h);
  c.restore();
  return true;
}

/* ================================ The sky ================================ */

type Tone = { lit: string; body: string; shade: string };
const FAR: Tone = { lit: "#F6FAFF", body: "#DDEAFB", shade: "#B4CDEE" };
const BANK_TOP: Tone = { lit: "#F0F6FE", body: "#D9E7F9", shade: "#B3CCEE" };
const BANK_FOOT: Tone = { lit: "#CCDCF5", body: "#AFC6EC", shade: "#8FABDD" };

/** One round puff, lit from the upper right, with its own soft shadow: painted once a tone, then scaled. */
function puff(c: Ctx, x: number, y: number, r: number, t: Tone, edge: number): void {
  const R = 60;
  const sprite = seaSprite(`bow-puff-${t.lit}${t.body}${t.shade}-${edge}`, 200, (q, s) => {
    const m = s / 2;
    q.shadowColor = rgba(t.shade, edge);
    q.shadowBlur = R * 0.5;
    q.shadowOffsetY = -R * 0.03;
    const g = q.createRadialGradient(m + R * 0.26, m - R * 0.46, R * 0.05, m, m, R * 1.02);
    g.addColorStop(0, t.lit);
    g.addColorStop(0.55, t.body);
    g.addColorStop(1, t.shade);
    q.fillStyle = g;
    q.beginPath();
    q.arc(m, m, R, 0, TAU);
    q.fill();
  });
  const k = r / R;
  if (sprite) c.drawImage(sprite as CanvasImageSource, x - 100 * k, y - 100 * k, 200 * k, 200 * k);
}
const mix = (a: string, b: string, t: number): string => {
  const at = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(lerp(at(a, i), at(b, i), t)).toString(16).padStart(2, "0")).join("")}`;
};
function cloud(c: Ctx, x: number, y: number, wide: number, a: number): void {
  const sprite = seaSprite("bow-cloud", 330, (q, s) => {
    q.translate(s / 2, s * 0.54);
    q.scale(s / 150, s / 150);
    for (const [px, py, r] of [[-6, -21, 24], [18, -13, 21], [-29, -4, 17], [34, 0, 16], [-11, 0, 19], [11, 3, 20]] as const) puff(q, px, py, r, FAR, 0.5);
  });
  if (!sprite) return;
  c.save();
  c.globalAlpha = a;
  c.drawImage(sprite as CanvasImageSource, x - wide * 0.75, y - wide * 0.81, wide * 1.5, wide * 1.5);
  c.restore();
}

/** The whole screen's still sky: blue, the sun and its long rays, far clouds, and the deep bank of cloud along the foot. */
export function bowSky(ctx: Ctx, view: Pick<ArenaSceneView, "left" | "right" | "bottom">): void {
  const w = view.right - view.left, h = view.bottom;
  /** A computer's wide screen keeps the clouds and the sun at a phone's size. */
  const u = Math.min(w, h * 0.62);
  ctx.save();
  ctx.translate(view.left, 0);
  ctx.fillStyle = vgrad(ctx, 0, h, "#4A8BDF", "#62A2E8", "#7DB7F0", "#98C9F4", "#B3D8F7");
  ctx.fillRect(0, 0, w, h);
  const x = w * 0.82, y = h * 0.155;
  glow(ctx, x, y, u * 0.62, "#FFF0B4", 0.34);
  // Long rays, each soft at its sides and fading as it falls.
  const L = Math.max(h * 0.95, w * 0.95);
  const ray = (a: number, half: number, al: number): void => {
    const g = ctx.createRadialGradient(x, y, u * 0.06, x, y, L);
    g.addColorStop(0, rgba("#FFF4CC", al * 0.75));
    g.addColorStop(0.3, rgba("#FFFFFF", al * 0.5));
    g.addColorStop(1, rgba("#FFFFFF", 0));
    ctx.fillStyle = g;
    for (const k of [1, 0.95]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a - half * k) * L, y + Math.sin(a - half * k) * L);
      ctx.lineTo(x + Math.cos(a + half * k) * L, y + Math.sin(a + half * k) * L);
      ctx.closePath();
      ctx.fill();
    }
  };
  for (const [a, half, al] of [[2.5, 0.045, 0.15], [2.24, 0.07, 0.2], [1.95, 0.05, 0.17], [1.7, 0.035, 0.15], [1.14, 0.05, 0.18], [0.72, 0.05, 0.16]] as const) ray(a, half, al);
  glow(ctx, x, y, u * 0.3, "#FFF0B4", 0.85);
  glow(ctx, x, y, u * 0.11, "#FFFCEB", 1);
  const s = u / 390;
  cloud(ctx, w * 0.08, h * 0.225, 86 * s, 0.8);
  cloud(ctx, w * 0.63, h * 0.31, 58 * s, 0.62);
  cloud(ctx, w * 0.95, h * 0.45, 82 * s, 0.72);
  cloud(ctx, w * 0.06, h * 0.555, 76 * s, 0.7);
  glow(ctx, w * 0.3, h * 0.72, w * 0.7, "#E6F1FF", 0.4);
  // The bank: row over row, each nearer, larger and a little deeper in tone, so nothing you play with sits on white.
  const rows = 8;
  let seed = 0;
  const rnd = (): number => (artHash(seed++, 2121) % 9973) / 9973;
  for (let i = 0; i < rows; i++) {
    const f = i / (rows - 1);
    const t: Tone = { lit: mix(BANK_TOP.lit, BANK_FOOT.lit, f), body: mix(BANK_TOP.body, BANK_FOOT.body, f), shade: mix(BANK_TOP.shade, BANK_FOOT.shade, f) };
    const size = u * lerp(0.095, 0.15, f), y0 = h * lerp(0.8, 1, f ** 0.92);
    const n = Math.ceil(w / (size * 1.02)) + 1;
    ctx.save();
    ctx.globalAlpha = i ? 1 : 0.86;
    const list = Array.from({ length: n + 1 }, (_, q) => ({
      x: (q - 0.4 + (i % 2) * 0.5 + (rnd() - 0.5) * 0.4) * size * 1.02,
      y: y0 + (rnd() - 0.5) * size * 0.75,
      r: size * (0.84 + rnd() * 0.42),
    })).sort((a, b) => a.y - b.y);
    for (const p of list) {
      puff(ctx, p.x - p.r * 0.66, p.y - p.r * 0.34, p.r * 0.56, t, 0.4);
      puff(ctx, p.x + p.r * 0.62, p.y - p.r * 0.42, p.r * 0.62, t, 0.4);
      puff(ctx, p.x, p.y, p.r, t, 0.5);
      puff(ctx, p.x - p.r * 0.5, p.y + p.r * 0.34, p.r * 0.6, t, 0.22);
    }
    ctx.restore();
  }
  ctx.restore();
}

/** The loss's dusk, measured from the signed picture: `a` is how far in. */
function dusk(c: Ctx, x: number, w: number, h: number, a: number): void {
  if (a <= 0.004) return;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [t, hex] of [[0, "#18245C"], [0.24, "#222A65"], [0.42, "#2E2C66"], [0.62, "#5C4070"], [0.78, "#6F4670"], [0.88, "#5F386A"], [1, "#34284F"]] as const) g.addColorStop(t, rgba(hex, 0.64 * a));
  c.fillStyle = g;
  c.fillRect(x, 0, w, h);
}
/** The finish's own light on the screen behind the play canvas (which lights what it draws itself). */
export function bowFinishLight(ctx: Ctx, view: Pick<ArenaSceneView, "left" | "right" | "bottom">, won: boolean, p: number): void {
  if (!won) dusk(ctx, view.left, view.right - view.left, view.bottom, duskAt(p));
}
const duskAt = (p: number): number => smooth(0.08, 0.42, p);

/* ================================ Rainbow ribbons ================================ */

/**
 * A rainbow ribbon along a line: seven bands across `width(t)`, red on the side `red` says (1: to the right of travel).
 * Drawn as filled bands so it can taper, and each a hair wide so no seam shows between them.
 */
function ribbon(c: Ctx, line: readonly P[], width: (t: number) => number, red: 1 | -1, bands: readonly string[] = BANDS): void {
  const n = line.length;
  if (n < 2) return;
  const norm = line.map((_, i) => {
    const u = line[Math.max(0, i - 1)]!, v = line[Math.min(n - 1, i + 1)]!;
    const l = Math.hypot(v.x - u.x, v.y - u.y) || 1;
    return { x: (-(v.y - u.y) / l) * red, y: ((v.x - u.x) / l) * red };
  });
  const wide = line.map((_, i) => width(i / (n - 1)));
  bands.forEach((hue, i) => {
    const a = 0.5 - i / bands.length, b = 0.5 - (i + 1) / bands.length;
    const over = i < bands.length - 1 ? 0.35 : 0;
    c.fillStyle = hue;
    c.beginPath();
    for (let j = 0; j < n; j++) c.lineTo(line[j]!.x + norm[j]!.x * wide[j]! * a, line[j]!.y + norm[j]!.y * wide[j]! * a);
    for (let j = n - 1; j >= 0; j--) c.lineTo(line[j]!.x + norm[j]!.x * (wide[j]! * b - over), line[j]!.y + norm[j]!.y * (wide[j]! * b - over));
    c.closePath();
    c.fill();
  });
}
export function trace(c: Ctx, line: readonly P[]): void {
  c.beginPath();
  line.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
}
/** A stroke's points, one line a stroke. */
export function strokes(segs: readonly InkSeg[], starts: readonly number[]): P[][] {
  return starts.flatMap((from, i) => {
    const own = segs.slice(from, starts[i + 1] ?? segs.length);
    return own.length ? [[{ x: own[0]!.x0, y: own[0]!.y0 }, ...own.map((s) => ({ x: s.x1, y: s.y1 }))]] : [];
  });
}
/** Which way red lies: always up on a line drawn left to right or right to left. */
const redUp = (line: readonly P[]): 1 | -1 => (line[line.length - 1]!.x >= line[0]!.x ? -1 : 1);

/** One drawn rail, exactly the 12 px the coin rolls on: a dark edge, seven bands with round ends, and a wet light on top. */
export function rail(c: Ctx, line: P[]): void {
  const R = INK_RIBBON_HALF - 0.9;
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.save();
  c.shadowColor = "rgba(14,28,96,0.42)";
  const d = seaDeviceScale(c);
  c.shadowBlur = 11 * d;
  c.shadowOffsetY = 6 * d;
  trace(c, line);
  c.strokeStyle = NAVY;
  c.lineWidth = RAIL;
  c.stroke();
  c.restore();
  // The bands run on round each end, so the ends take their colours too.
  const cap = (end: P, from: P): { x: number; y: number; w: number }[] => {
    const l = Math.hypot(end.x - from.x, end.y - from.y) || 1, dx = (end.x - from.x) / l, dy = (end.y - from.y) / l;
    return [0.4, 0.7, 0.9, 1].map((t) => ({ x: end.x + dx * R * t, y: end.y + dy * R * t, w: 2 * R * Math.sqrt(1 - t * t) }));
  };
  const n = line.length;
  const full = [...cap(line[0]!, line[1]!).reverse(), ...line.map((q) => ({ ...q, w: 2 * R })), ...cap(line[n - 1]!, line[n - 2]!)];
  ribbon(c, full, (t) => full[Math.round(t * (full.length - 1))]!.w, redUp(line));
  const up = redUp(line);
  const along = (off: number, w: number, hue: string): void => {
    c.beginPath();
    line.forEach((q, i) => {
      const u = line[Math.max(0, i - 1)]!, v = line[Math.min(n - 1, i + 1)]!, l = Math.hypot(v.x - u.x, v.y - u.y) || 1;
      const x = q.x + ((-(v.y - u.y) / l) * up) * off, y = q.y + (((v.x - u.x) / l) * up) * off;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.strokeStyle = hue;
    c.lineWidth = w;
    c.stroke();
  };
  along(-3.6, 2.2, "rgba(30,10,90,0.22)");
  along(3.1, 1.9, "rgba(255,255,255,0.34)");
  along(3.1, 0.9, "rgba(255,255,255,0.5)");
  c.restore();
}

/** Before Release: the same rail, faint, where the coin will push it to, edged with bright dashes. */
function preview(c: Ctx, state: InkState): void {
  const holds = state.holds;
  if (!holds || holds.a.length !== state.segs.length) return;
  const runs: { on: P[]; under: P[] }[] = [];
  let run: { on: P[]; under: P[] } | null = null;
  for (const [i, s] of state.segs.entries()) {
    if (state.strokeStarts.includes(i)) run = null;
    if (s.x0 === s.x1) {
      run = null;
      continue;
    }
    const side = s.x1 > s.x0 ? 1 : -1, nx = (side * (s.y0 - s.y1)) / s.len, ny = (side * (s.x1 - s.x0)) / s.len;
    // Long straight strokes are few segments: enough points along each for the bend to read as a curve.
    const n = Math.max(1, Math.ceil(s.len / 8));
    for (let j = 0; j <= n; j++) {
      const u = (s.len * j) / n, give = inkFlexGiveAt(state.segs, holds, i, u);
      if (!give) {
        run = null;
        continue;
      }
      if (!run) runs.push((run = { on: [], under: [] }));
      const d = (INK_FLEX.dip * give) / 256, x = lerp(s.x0, s.x1, j / n), y = lerp(s.y0, s.y1, j / n);
      run.on.push({ x: x + nx * d, y: y + ny * d });
      run.under.push({ x: x + nx * (d + INK_RIBBON_HALF + 1.5), y: y + ny * (d + INK_RIBBON_HALF + 1.5) });
    }
  }
  c.save();
  c.lineCap = c.lineJoin = "round";
  for (const r of runs) {
    if (r.on.length < 2) continue;
    c.globalAlpha = 0.42;
    ribbon(c, r.on, () => RAIL, redUp(r.on));
    c.globalAlpha = 1;
    c.setLineDash([7, 8.5]);
    for (const [w, hue] of [[6.4, "rgba(23,20,58,0.62)"], [3.6, "#FFFFFF"]] as const) {
      trace(c, r.under);
      c.strokeStyle = hue;
      c.lineWidth = w;
      c.stroke();
    }
    c.setLineDash([]);
  }
  c.restore();
}

/* ================================ The course's pieces (world px) ================================ */

/** The pot picture's lip: its middle, its width and its height, and the pot's feet, in the picture's own px. */
const POT = { w: 328, h: 295, lipX: 164.5, lipW: 246, lipY: 43, foot: 284 };
export interface Isle {
  /** The pot's middle, its lip and its feet; the picture's two scales. */
  x: number;
  lip: number;
  foot: number;
  kx: number;
  ky: number;
  /** The picture's row that lies at the lip. */
  row?: number;
  /** The island's middle and its size. */
  ix: number;
  iw: number;
  grass: number;
  ih: number;
  /** Where the Captain stands, and which side of the pot (1 right, -1 left). */
  cx: number;
  side: 1 | -1;
}
export function isleOf(lvl: InkLevel, tick: number): Isle {
  const x = inkBucketX(lvl, tick), mouth = lvl.potW ?? 64;
  // The lip runs cap to cap (the sim's 4 px caps either side of the mouth). A wide pot is squat, not taller.
  const kx = (mouth + 8) / POT.lipW, ky = Math.min(kx, 0.34);
  // inkRev 22's pots go to 130 px, where the lip's rounded top came 2.5 px short: its full width lies at the rim's height there.
  const row = lvl.spoutY === undefined ? POT.lipY : 48;
  const lip = lvl.bucketY, foot = lip + (POT.foot - row) * ky;
  const half = (POT.w * kx) / 2;
  if (lvl.ask === "two") {
    // inkRev 22's last drop has its bridges and birds on the pot's inner side: the island and the Captain keep to the outer one, whole inside the world (a small phone shows sky past its edge).
    const out: 1 | -1 = lvl.bucketX > INK_WORLD_W / 2 ? 1 : -1, wall = out > 0 ? INK_WORLD_W - 1 : 1;
    const near = x - out * half * 0.86, iw = Math.abs(wall - near);
    return { x, lip, foot, kx, ky, row, ix: (near + wall) / 2, iw, grass: foot - 13, ih: iw * 0.55, cx: clamp(x + out * (half + 13), 22, INK_WORLD_W - 22), side: out };
  }
  const side: 1 | -1 = lvl.bucketX > INK_WORLD_W / 2 ? -1 : 1;
  const iw = Math.max(212, POT.w * kx * 0.6 + 150);
  const ix = clamp(x + side * 40, iw / 2, INK_WORLD_W - iw / 2);
  return { x, lip, foot, kx, ky, row, ix, iw, grass: foot - 13, ih: iw * 0.55, cx: x + side * (half + 26), side };
}
export function drawIsland(c: Ctx, at: Isle, height: number, k: number): void {
  // Its rock keeps clear of the foot of the screen: it is drawn shallower on a short one.
  const room = (height - 6) / k - at.grass;
  const ih = Math.max(64, Math.min(at.ih, room / 0.89));
  pic(c, "bow-island", at.ix, at.grass + ih * 0.39, at.iw, ih);
}
export function drawPot(c: Ctx, at: Isle): void {
  shade(c, at.x, at.foot - 4, 142 * at.kx, 18 * at.ky, 0.36);
  const i = strategyImage("bow-pot");
  if (!i) return;
  c.save();
  c.imageSmoothingQuality = "high";
  c.drawImage(i, at.x - POT.lipX * at.kx, at.lip - (at.row ?? POT.lipY) * at.ky, POT.w * at.kx, POT.h * at.ky);
  c.restore();
}
/** Only the gold heaped in the pot, over a dimmed screen. */
function drawGold(c: Ctx, at: Isle, a: number): void {
  c.save();
  c.globalAlpha *= a;
  c.beginPath();
  c.ellipse(at.x, at.lip - 1 * at.ky, 100 * at.kx, 44 * at.ky, 0, 0, TAU);
  c.clip();
  const i = strategyImage("bow-pot");
  if (i) c.drawImage(i, at.x - POT.lipX * at.kx, at.lip - (at.row ?? POT.lipY) * at.ky, POT.w * at.kx, POT.h * at.ky);
  c.restore();
}

/** Where the spout holds its coin (inkRev 22 deals its own height). */
const spoutYOf = (lvl: InkLevel): number => lvl.spoutY ?? INK_RIBBON_SPOUT_Y;

type Pose = "wait" | "cheer" | "soar" | "crouch";
/** How tall each pose stands on the 390-wide course. */
const TALL: Record<Pose, number> = { wait: 86, cheer: 92, soar: 84, crouch: 70 };
/** The shared final Captain's own drawings (captain2d.renderer.ts). */
const CAPTAIN: Record<Pose, CaptainDrawing> = { wait: threeQuarter, cheer: celebrate, soar, crouch };
/** The Captain by the middle of his feet. `side` is which side of the pot he is on: he faces it. `turn` is about his middle. */
export function drawCaptain(c: Ctx, pose: Pose, x: number, y: number, side: 1 | -1, turn = 0): void {
  const d = CAPTAIN[pose];
  const [x0, y0, x1, y1] = d.box as readonly [number, number, number, number];
  const k = TALL[pose] / (y1 - y0), flip = side > 0;
  const dx = ((x0 + x1) / 2 - (d.at.hip?.[0] ?? 0)) * k * (flip ? -1 : 1), dy = ((y0 + y1) / 2) * k;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  drawCaptain2D(c, d, x - (dx * cos - dy * sin), y - TALL[pose] / 2 - (dx * sin + dy * cos), { height: CAPTAIN_2D_TALL * k, flip, turn });
}

/** The coin at the sim's own radius: its rim is the circle that collides. */
export function drawBowCoin(c: Ctx, x: number, y: number, r: number, turn = 0, a = 1): void {
  c.save();
  c.globalAlpha *= a;
  if (!pic(c, "bow-coin", x, y, r * 2, r * 2, false, turn)) {
    c.fillStyle = "#F5B82E";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  c.restore();
}
function drawAnchor(c: Ctx, p: P, held: boolean): void {
  if (held) glow(c, p.x, p.y, 27, "#FFE28A", 0.75);
  const r = INK_FLEX.anchor + 1.6;
  if (!pic(c, "bow-anchor", p.x, p.y, r * 2, r * 2)) {
    c.fillStyle = "#F5A623";
    c.beginPath();
    c.arc(p.x, p.y, INK_FLEX.anchor, 0, TAU);
    c.fill();
  }
}
/** Birds, one to each of the sim's boxes and exactly its size, beating their wings where they hover. */
export function drawFlock(c: Ctx, lvl: InkLevel, tick: number, startled: Map<string, number> | null): void {
  const still = reducedMotion();
  lvl.blocks.forEach((b, j) => {
    if (!b.h) return;
    const dx = inkBirdDx(lvl, b, tick);
    const going = inkBirdDx(lvl, b, tick + 1) - dx;
    const count = Math.max(1, Math.round((b.x1 - b.x0) / INK_RIBBON_BIRD_W));
    for (let i = 0; i < count; i++) {
      const x = b.x0 + dx + (i + 0.5) * INK_RIBBON_BIRD_W, y = b.y + INK_RIBBON_BIRD_H / 2;
      const key = `${j},${i}`, near = startled?.get(key);
      const beat = near !== undefined && tick - near < 40 ? 5 : 13;
      const up = still ? (i + j) % 2 === 0 : Math.floor((tick + 11 * i + 7 * j) / beat) % 2 === 0;
      const left = going ? going < 0 : (i + j) % 2 === 1;
      pic(c, up ? "bow-bird-up" : "bow-bird-down", x, y, INK_RIBBON_BIRD_W, INK_RIBBON_BIRD_H, left);
    }
  });
}
/** How far the spout's picture stands above the coin it holds, and the height of its collar, as a share of the picture. */
const PIPE = { from: 34 / 208, to: 74 / 208 };
export function drawSpout(c: Ctx, x: number, y = INK_RIBBON_SPOUT_Y): void {
  const w = 56, h = (w * 208) / 188, top = y - INK_RIBBON_COIN - h + 3;
  const i = top > 0 ? strategyImage("bow-spout") : null;
  if (i) {
    // inkRev 22: a low spout hangs on a longer pipe, the picture's own shaft carried up off the screen.
    const iw = i.width, ih = i.height;
    c.drawImage(i, 0, ih * PIPE.from, iw, ih * (PIPE.to - PIPE.from), x - w / 2, -4, w, top + 4 + h * PIPE.from + 1);
    c.drawImage(i, 0, ih * PIPE.from, iw, ih * (1 - PIPE.from), x - w / 2, top + h * PIPE.from, w, h * (1 - PIPE.from));
    return;
  }
  pic(c, "bow-spout", x, top + h / 2, w, h);
}

/** The bank swallows a missed coin: it sinks where it fell, and the cloud closes over it. */
export function sinkCoin(c: Ctx, x: number, k: number, r: number, foot: number): void {
  const y = lerp(foot - 40, foot + 14, k);
  drawBowCoin(c, x, y, r, 0, 1 - smooth(0.55, 1, k));
  const t: Tone = { lit: BANK_FOOT.lit, body: BANK_FOOT.body, shade: BANK_FOOT.shade };
  c.save();
  c.globalAlpha *= 1 - smooth(0.6, 1, k);
  const s = lerp(0.7, 1.35, smooth(0, 0.7, k));
  puff(c, x - 28 * s, foot + 10, 22 * s, t, 0.35);
  puff(c, x + 28 * s, foot + 9, 23 * s, t, 0.35);
  puff(c, x, foot + 20, 26 * s, t, 0.4);
  c.restore();
}

/* ================================ The ink bar and the levels (canvas px) ================================ */

export function drawHud(c: Ctx, state: InkState, width: number, levels: number, now: number, shine = 0, over = false): void {
  if (width < 340) {
    // A small picture (a reveal, a card): the same bar, scaled with it.
    c.save();
    c.scale(width / 340, width / 340);
    drawHud(c, state, 340, levels, now, shine, over);
    c.restore();
    return;
  }
  const lvl = state.list[Math.min(state.level, state.list.length - 1)]!;
  const budget = inkBudgetNow(state), par = lvl.inkPar ?? budget;
  const share = clamp(1 - state.ink / (budget * FP));
  const x = 14, y = 8, w = width - 28, h = 14, left = w * (1 - share);
  const live = inkLiveNow(state) && !state.dropping && !state.ended;
  const capped = live && state.preInkUsed >= (INK_LIVE_PRE_CAP - 2) * FP;
  const d = seaDeviceScale(c);
  if (over) {
    // The round is over: a quiet trough, the ink that was left in it, and par as one white tick.
    c.fillStyle = "rgba(26,34,84,0.82)";
    c.beginPath();
    c.roundRect(x, y + 1, w, h - 2, h / 2);
    c.fill();
    c.save();
    c.beginPath();
    c.roundRect(x + 1.5, y + 2.5, Math.max(0, left - 1.5), h - 5, (h - 5) / 2);
    c.clip();
    const ink = c.createLinearGradient(x, 0, x + w, 0);
    INK.forEach((b, i) => ink.addColorStop(i / 6, b));
    c.fillStyle = ink;
    c.fillRect(x, y, left, h);
    c.fillStyle = vgrad(c, y + 2, y + h - 2, "rgba(255,255,255,0.42)", "rgba(255,255,255,0.08)", "rgba(20,0,60,0.12)");
    c.fillRect(x, y, left, h);
    c.restore();
    const mark = x + w * (1 - clamp(par / budget));
    c.fillStyle = NAVY;
    c.beginPath();
    c.roundRect(mark - 3, y - 3, 6, h + 6, 3);
    c.fill();
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    c.roundRect(mark - 1.6, y - 1.6, 3.2, h + 3.2, 1.6);
    c.fill();
  } else {
    c.save();
    c.shadowColor = "rgba(10,20,80,0.5)";
    c.shadowBlur = 10 * d;
    c.shadowOffsetY = 3 * d;
    c.fillStyle = capped ? "#D6263B" : NAVY;
    c.beginPath();
    c.roundRect(x, y, w, h, h / 2);
    c.fill();
    c.restore();
    c.save();
    c.beginPath();
    c.roundRect(x + 2, y + 2, w - 4, h - 4, (h - 4) / 2);
    c.clip();
    const g = c.createLinearGradient(x, 0, x + w, 0);
    INK.forEach((b, i) => g.addColorStop(i / 6, b));
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    // What is spent keeps its colour, but unlit; what is left is wet.
    c.fillStyle = "rgba(14,10,60,0.36)";
    c.fillRect(x + left, y, w - left, h);
    c.fillStyle = vgrad(c, y + 2, y + h - 2, "rgba(255,255,255,0.5)", "rgba(255,255,255,0)", "rgba(20,0,60,0.22)");
    c.fillRect(x, y, left, h);
    c.fillStyle = "#FFFFFF";
    if (share > 0) c.fillRect(x + left - 1, y, 2, h);
    // A live level's first line may use only so much: where that ends.
    if (live) c.fillRect(x + w * (1 - INK_LIVE_PRE_CAP / budget) - 0.75, y + h - 6, 1.5, 6);
    c.restore();
    const tx = x + w * (1 - clamp(par / budget));
    c.fillStyle = NAVY;
    c.beginPath();
    c.roundRect(tx - 4, y - 5, 8, h + 10, 4);
    c.fill();
    c.fillStyle = vgrad(c, y - 3, y + h + 3, "#FFF6C2", "#FFC72E", "#F09A10");
    c.beginPath();
    c.roundRect(tx - 2.2, y - 3.2, 4.4, h + 6.4, 2.2);
    c.fill();
  }
  // The levels, on the side the spout is not.
  const count = state.list.length;
  for (let i = 0; i < count; i++) {
    const dx = lvl.spoutX < INK_WORLD_W / 2 ? width - 22 - (count - 1 - i) * 16 : 22 + i * 16, dy = y + h + 14;
    const lit = i < levels;
    if (lit) glow(c, dx, dy, 11 + 4 * shine, "#FFD24A", 0.6 + 0.4 * shine);
    c.fillStyle = lit ? vgrad(c, dy - 5, dy + 5, "#FFF3B0", "#FFC22E", "#EE930C") : "rgba(18,22,74,0.55)";
    c.beginPath();
    c.arc(dx, dy, lit ? 5 : 4.4, 0, TAU);
    c.fill();
    c.lineWidth = i === now ? 2 : 1.1;
    c.strokeStyle = i === now ? "#FFFFFF" : lit ? "#9A5A06" : "rgba(255,255,255,0.45)";
    c.stroke();
  }
}

/* ================================ Play ================================ */

/** What this canvas remembers of the run (display only): the coin's roll and path this drop, and the last frame of play. */
interface Memory {
  /** inkRev 21: the level's last miss, as lines and the coin's way. */
  missed: { lines: P[][]; path: P[] } | null;
  tick: number;
  turn: number;
  x: number;
  y: number;
  on: number;
  touch: number;
  touchAt: P;
  path: P[];
  last: InkState | null;
  passes: Map<string, number>;
}
export function remember(c: Ctx, state: InkState): Memory {
  const m = fxMemory<Memory>(c, "bow", state.tick, () => ({ tick: -1, turn: 0, x: 0, y: 0, on: -1, touch: -100, touchAt: { x: 0, y: 0 }, path: [], last: null, passes: new Map(), missed: null }));
  if (state.tick === m.tick && m.last) return m;
  const x = state.ball.x / FP, y = state.ball.y / FP;
  if (state.dropping && !state.ended) {
    if (!m.last?.dropping || m.last.fails !== state.fails || m.last.level !== state.level) {
      m.path = [];
      m.turn = 0;
    } else {
      m.turn += (x - m.x) / (state.list[state.level]?.ballR ?? INK_RIBBON_COIN);
      if (state.ball.on >= 0 && m.on < 0) {
        m.touch = state.tick;
        m.touchAt = { x, y: y + INK_RIBBON_COIN };
      }
    }
    m.path.push({ x, y });
    const lvl = state.list[state.level];
    lvl?.blocks.forEach((b, j) => {
      if (!b.h) return;
      const count = Math.max(1, Math.round((b.x1 - b.x0) / INK_RIBBON_BIRD_W));
      for (let i = 0; i < count; i++) {
        const bx = b.x0 + inkBirdDx(lvl, b, state.tick) + (i + 0.5) * INK_RIBBON_BIRD_W;
        if (Math.hypot(x - bx, y - b.y - INK_RIBBON_BIRD_H / 2) < 54) m.passes.set(`${j},${i}`, state.tick);
      }
    });
  } else if (!state.ended) m.turn = 0;
  // inkRev 21: a missed line and the way its coin went stay, faint, until the level is done.
  if (state.level !== m.last?.level) m.missed = null;
  if (state.rev === INK_REV_AIM && m.last && state.level === m.last.level && state.fails > m.last.fails) m.missed = { lines: strokes(m.last.segs, m.last.strokeStarts), path: m.path.filter((_, i) => i % 3 === 0) };
  if (m.last && m.last.level !== state.level) m.passes.clear();
  m.x = x;
  m.y = y;
  m.on = state.ball.on;
  m.tick = state.tick;
  // inkRev 22 keeps the drop's own way in its state, a place a tick.
  const trail = state.pluck?.trail;
  if (trail?.length) m.path = Array.from({ length: trail.length >> 1 }, (_, i) => ({ x: trail[2 * i]!, y: trail[2 * i + 1]! }));
  if (!state.ended) m.last = state;
  return m;
}

const RAILS = new WeakMap<Ctx, { segs: InkSeg[]; starts: number[]; w: number; h: number; art: HTMLCanvasElement }>();
/** The drawn rails, kept as a picture until the ink changes (a bend is drawn live). */
function drawRails(c: Ctx, segs: InkSeg[], starts: number[], bent: InkSeg[] | null): void {
  if (!segs.length) return;
  if (bent || typeof document === "undefined") {
    for (const line of strokes(bent ?? segs, starts)) rail(c, line);
    return;
  }
  const scale = seaDeviceScale(c), w = Math.round((INK_WORLD_W + 24) * scale), h = Math.round((INK_SKY_H + 24) * scale);
  let had = RAILS.get(c);
  const same = had && had.w === w && had.h === h && had.segs.length === segs.length && had.starts.length === starts.length && had.segs.every((s, i) => s === segs[i]);
  if (!same) {
    const art = had?.art ?? document.createElement("canvas");
    if (art.width !== w || art.height !== h) {
      art.width = w;
      art.height = h;
    }
    const q = art.getContext("2d");
    if (!q) {
      for (const line of strokes(segs, starts)) rail(c, line);
      return;
    }
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.clearRect(0, 0, w, h);
    q.setTransform(scale, 0, 0, scale, 12 * scale, 12 * scale);
    for (const line of strokes(segs, starts)) rail(q, line);
    had = { segs, starts, w, h, art };
    RAILS.set(c, had);
  }
  c.drawImage(had!.art, -12, -12, INK_WORLD_W + 24, INK_SKY_H + 24);
}

const heldBy = (p: P, segs: readonly InkSeg[]): boolean =>
  segs.some((s) => {
    const dx = s.x1 - s.x0, dy = s.y1 - s.y0, t = clamp(((p.x - s.x0) * dx + (p.y - s.y0) * dy) / (dx * dx + dy * dy || 1));
    return Math.hypot(s.x0 + dx * t - p.x, s.y0 + dy * t - p.y) <= INK_FLEX.anchor;
  });

/** inkRev 21: the last miss, faint: its line to draw beside, and the way its coin went. */
function drawMissed(c: Ctx, was: NonNullable<Memory["missed"]>): void {
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.setLineDash([2, 9]);
  for (const line of was.lines) {
    trace(c, line);
    c.strokeStyle = "rgba(23,20,58,0.5)";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.8)";
    c.lineWidth = 4;
    c.stroke();
  }
  c.setLineDash([]);
  c.fillStyle = "rgba(255,120,96,0.6)";
  c.beginPath();
  for (const p of was.path) {
    c.moveTo(p.x + 2.2, p.y);
    c.arc(p.x, p.y, 2.2, 0, TAU);
  }
  c.fill();
  c.restore();
}
/** inkRev 21: the way a coin dropped now would go, the sim's own answer (inkAimOf), as gold beads; green to a pot it reaches, red at a bird. */
function drawAim(c: Ctx, state: InkState, r: number): void {
  const aim = inkAimOf(state);
  if (!aim) return;
  const good = aim.end === "pot", hue = good ? "#7DFFB0" : "#FFE27A";
  // Beads the same distance apart, not the same time.
  const beads: P[] = [];
  let gone = 0;
  for (const [i, p] of aim.path.entries()) {
    const q = aim.path[i - 1];
    if (q) gone += Math.hypot(p.x - q.x, p.y - q.y);
    if (gone < 13) continue;
    gone = 0;
    beads.push(p);
  }
  c.save();
  const shown = good || aim.end === "bird";
  for (const [i, p] of beads.entries()) {
    const left = beads.length - i;
    c.globalAlpha = shown ? 1 : Math.min(1, 0.25 + left / 6);
    c.beginPath();
    c.arc(p.x, p.y, 4.6, 0, TAU);
    c.fillStyle = "rgba(23,20,58,0.75)";
    c.fill();
    c.beginPath();
    c.arc(p.x, p.y, 3, 0, TAU);
    c.fillStyle = hue;
    c.fill();
  }
  c.globalAlpha = 1;
  const end = aim.path.at(-1);
  if (end && shown) {
    c.lineWidth = 6;
    c.strokeStyle = "rgba(23,20,58,0.75)";
    c.beginPath();
    c.arc(end.x, end.y, r, 0, TAU);
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = good ? hue : "#FF5A48";
    c.stroke();
  }
  c.restore();
}

/** The play screen (the caller's canvas is clear; the sky is behind it). */
export function drawBowPlay(c: Ctx, state: InkState, size: CanvasSize): void {
  const lvl = state.list[Math.min(state.level, state.list.length - 1)];
  if (!lvl) return;
  const at = bowLayout(size), m = remember(c, state);
  const still = reducedMotion(), lite = arcadeReducedEffects();
  const age = state.tick - state.flashTick;
  c.save();
  c.translate(at.x, 0);
  c.scale(at.k, at.k);
  const isle = isleOf(lvl, state.tick);
  drawIsland(c, isle, size.height, at.k);
  const cheering = state.flashKind === 1 && age >= 0 && age < 75;
  const ducking = state.flashKind === 2 && age >= 0 && age < 45 && !state.ended;
  shade(c, isle.cx, isle.foot - 6, 22, 4.5, 0.34);
  drawCaptain(c, cheering ? "cheer" : ducking ? "crouch" : "wait", isle.cx, isle.foot - 4 - (cheering && !still ? Math.abs(Math.sin(age / 8)) * 14 : 0), isle.side);
  drawPot(c, isle);
  drawSpout(c, lvl.spoutX, spoutYOf(lvl));
  if (!state.dropping && !state.ended) {
    if (m.missed) drawMissed(c, m.missed);
    preview(c, state);
  }
  drawRails(c, state.segs, state.strokeStarts, inkBentSegs(state));
  // Live drawing, before the finger lifts: the ink not yet set.
  if (state.draftSegs.length) {
    c.save();
    c.globalAlpha = 0.5;
    const lines = strokes(state.draftSegs, state.draftStrokeStarts);
    for (const line of lines) ribbon(c, line, () => RAIL, redUp(line));
    // Show the actual end of accepted ink under the finger.
    const tip = lines.at(-1)?.at(-1);
    if (tip && state.draftPenDown) {
      c.globalAlpha = 1;
      glint(c, tip.x, tip.y, 7);
    }
    c.restore();
  }
  for (const p of lvl.anchors ?? []) drawAnchor(c, p, heldBy(p, state.segs));
  drawFlock(c, lvl, state.tick, still ? null : m.passes);
  if (!state.dropping && !state.ended) drawAim(c, state, lvl.ballR ?? INK_RIBBON_COIN);
  if (state.dropping && state.draftPenDown) {
    // No ink sets this close to the coin.
    c.strokeStyle = "rgba(255,255,255,0.45)";
    c.lineWidth = 1.5;
    c.setLineDash([3, 4]);
    c.beginPath();
    c.arc(state.ball.x / FP, state.ball.y / FP, inkNoDrawZone(state), 0, TAU);
    c.stroke();
    c.setLineDash([]);
  }
  // The coin, its light behind it as it falls, rolling with the ground it covers.
  const x = state.ball.x / FP, y = state.ball.y / FP, r = lvl.ballR ?? INK_RIBBON_COIN;
  if (!state.ended) {
    if (state.dropping && !still && !lite) m.path.slice(-13, -1).forEach((q, i) => glow(c, q.x, q.y, 7 + i * 0.8, "#FFE27A", 0.05 + 0.022 * i));
    drawBowCoin(c, x, y, r, still ? 0 : m.turn);
    const hit = state.tick - m.touch;
    if (state.dropping && hit >= 0 && hit < 14 && !still) {
      const fade = 1 - hit / 14;
      glint(c, m.touchAt.x, m.touchAt.y - 6, 12 * fade, fade);
      if (!lite) for (const side of [-1, 1])
        glint(c, m.touchAt.x + side * (5 + hit), m.touchAt.y - 4 - hit * fade * 3, 5 * fade, fade);
    }
  }
  if (state.flashKind === 1 && age >= 0 && age < 42 && !still && state.level > 0) landed(c, isleOf(state.list[Math.max(0, state.levels - 1)]!, state.flashTick), age);
  if (state.flashKind === 2 && age >= 0 && age < 50 && state.failedBall) {
    const fx = state.failedBall.x / FP, fy = state.failedBall.y / FP;
    if (still) drawBowCoin(c, fx, Math.min(fy, INK_SKY_H - 20), r, 0, 1 - age / 50);
    else if (fy < INK_SKY_H - 60) {
      // Stopped on the way (a bird, or a coin that came to rest): it drops off the course and fades.
      drawBowCoin(c, fx, fy + 0.35 * age * age, r, age * 0.12, 1 - smooth(16, 34, age));
    } else sinkCoin(c, clamp(fx, 20, INK_WORLD_W - 20), age / 50, r, size.height / at.k - 24);
  }
  c.restore();
  if (hudInWorld()) drawHud(c, state, size.width, state.levels, state.ended ? -1 : state.level);
  else {
    noteHud({ label: "Level", value: `${Math.min(state.level + 1, state.list.length)} / ${state.list.length}`, main: true });
    const budget = inkBudgetNow(state);
    noteHud({ label: "Ink", value: `${Math.ceil((budget * FP - state.ink) / FP)} · par ${lvl.inkPar ?? budget}` });
  }
}
/** A coin home: a light in the pot's mouth and a few coins that hop out of it and fall back in. */
export function landed(c: Ctx, isle: Isle, age: number): void {
  const f = 1 - age / 42;
  glow(c, isle.x, isle.lip - 6, 62, "#FFE07A", 0.75 * f);
  [[-1.5, 3.4], [-0.5, 4.3], [0.6, 4], [1.5, 3.2]].forEach(([vx, vy], i) => {
    const y = isle.lip - vy! * age + 0.19 * age * age;
    if (y < isle.lip + 4) drawBowCoin(c, isle.x + vx! * age, y, 7.5, age * 0.2 * (i % 2 ? 1 : -1), Math.min(1, f * 2.4));
  });
}

/* ================================ The finishes ================================ */

/** Points along a cubic, tail first. */
function cubic(a: P, b: P, d: P, e: P, n = 48): P[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return { x: u ** 3 * a.x + 3 * u * u * t * b.x + 3 * u * t * t * d.x + t ** 3 * e.x, y: u ** 3 * a.y + 3 * u * u * t * b.y + 3 * u * t * t * d.y + t ** 3 * e.y };
  });
}
/** The part of a line up to a share of its length. */
function upTo(line: readonly P[], share: number): P[] {
  if (share >= 1) return [...line];
  let total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.y - line[i - 1]!.y);
  let left = total * clamp(share);
  const out: P[] = [line[0]!];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!, d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d >= left) {
      const t = left / (d || 1);
      out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
      break;
    }
    out.push(b);
    left -= d;
  }
  return out;
}
/** The winning coin's own way down, broken wherever it bounced. */
function wayDown(path: readonly P[], lvl: InkLevel, pot: P): P[][] {
  const all = [{ x: lvl.spoutX, y: spoutYOf(lvl) - 17 }, ...path.filter((_, i) => i % 3 === 0), pot];
  const out: P[][] = [[all[0]!]];
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1]!, b = all[i]!, n = all[i + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 2) continue;
    out[out.length - 1]!.push(b);
    if (!n) break;
    const turn = Math.abs(Math.atan2((b.x - a.x) * (n.y - b.y) - (b.y - a.y) * (n.x - b.x), (b.x - a.x) * (n.x - b.x) + (b.y - a.y) * (n.y - b.y)));
    if (turn > 0.95) out.push([b]);
  }
  return out.filter((q) => q.length > 1);
}
/** Where the last bow comes down: the farthest anchor no line holds, or, with none far enough for a bow, in the clouds across the sky. */
function bowLanding(lvl: InkLevel, segs: readonly InkSeg[], pot: P): P {
  const wide = (lvl.anchors ?? []).filter((q) => Math.abs(q.x - pot.x) >= 120).sort((a, b) => Math.abs(b.x - pot.x) - Math.abs(a.x - pot.x));
  return wide.find((q) => !heldBy(q, segs)) ?? wide[0] ?? { x: pot.x > INK_WORLD_W / 2 ? 44 : INK_WORLD_W - 44, y: INK_SKY_H - 118 };
}

/** The round-end finish at share `p` (0 to 1) of its length; 1 is its settled last picture. */
export function drawBowRoundEnd(c: Ctx, ended: InkState, size: CanvasSize, won: boolean, p: number): void {
  const m = remember(c, ended);
  const last = m.last ?? ended;
  // The buzzer clears the last try's lines: the finish keeps the course as it was last seen.
  const state = won ? ended : last;
  const lvl = state.list[Math.min(state.level, state.list.length - 1)];
  if (!lvl) return;
  const at = bowLayout(size), t = p * BOW_CLIP_S;
  const isle = isleOf(lvl, ended.endedTick);
  const mouth = { x: isle.x, y: isle.lip + 2 };
  c.save();
  c.translate(at.x, 0);
  c.scale(at.k, at.k);
  if (won) winPicture(c, state, lvl, isle, mouth, m, t, size, at.k);
  else lossPicture(c, state, ended, lvl, isle, mouth, state.level === state.list.length - 1 ? t - 0.28 * Math.sin(Math.PI * p) : t, size, at);
  c.restore();
  const wave = won ? smooth(1.6, 2.6, t) * (1 - smooth(3.1, 3.8, t)) : 0;
  if (hudInWorld()) drawHud(c, state, size.width, ended.levels, won ? -1 : ended.levels, wave, true);
}

function winPicture(c: Ctx, state: InkState, lvl: InkLevel, isle: Isle, mouth: P, m: Memory, t: number, size: CanvasSize, k: number): void {
  drawIsland(c, isle, size.height, k);
  const pour = clamp((t - 0.45) / 1.15), thin = smooth(1.55, 2.3, t), goal = bowLanding(lvl, state.segs, mouth);
  const sweep = smooth(1.75, 2.8, t), slim = smooth(3.1, 3.65, t);
  // The Captain: waits, soars under the bow the ink throws back, and comes down cheering.
  const out = smooth(1.85, 2.8, t), back = smooth(2.9, 3.65, t), feet = isle.foot - 4;
  const far = { x: lerp(isle.cx, goal.x, 0.72), y: Math.min(feet - 60, goal.y + 34) };
  const air = out * (1 - back);
  if (air < 0.98) shade(c, isle.cx, isle.foot - 6, 22, 4.5, 0.34 * (1 - air));
  const captain = (): void => {
    if (t < 1.85) drawCaptain(c, "wait", isle.cx, feet, isle.side);
    else if (t < 3.08) drawCaptain(c, "soar", lerp(isle.cx, far.x, out), lerp(feet, far.y, out) - Math.sin(out * Math.PI) * 26, isle.side);
    else drawCaptain(c, "cheer", lerp(far.x, isle.cx, back), lerp(far.y, feet, back) - Math.sin(back * Math.PI) * 23, isle.side);
  };
  if (t < 1.85 || t >= 3.5) captain();
  drawPot(c, isle);
  drawSpout(c, lvl.spoutX, spoutYOf(lvl));
  const parts = wayDown(m.path.length > 4 ? m.path : state.positions.map((q) => ({ x: q.x / FP, y: q.y / FP })), lvl, mouth);
  // The way down passes behind the rails, as it did in play.
  const total = parts.reduce((n, q) => n + q.length, 0);
  let done = pour * total;
  const wide = lerp(24, 10.5, thin), seen = lerp(1, 0.46, thin);
  const heads: { p: P; r: number; a: number }[] = [];
  if (pour > 0) for (const [i, part] of parts.entries()) {
    if (done <= 0) break;
    const line = upTo(part, done / part.length), end = i === parts.length - 1 && done >= part.length;
    c.save();
    c.globalAlpha = seen;
    // Its running head is a point; at home it narrows into the pot's mouth.
    ribbon(c, line, (u) => wide * (end ? 1 - 0.72 * u ** 3 : done < part.length ? Math.min(1, 0.3 + ((1 - u) * line.length) / 9) : 1), 1);
    c.restore();
    if (i > 0) heads.push({ p: part[0]!, r: lerp(17, 9, thin), a: 1 });
    if (pour < 1 && done < part.length) heads.push({ p: line[line.length - 1]!, r: 15, a: 1 });
    done -= part.length;
  }
  drawRails(c, state.segs, state.strokeStarts, null);
  for (const q of lvl.anchors ?? []) drawAnchor(c, q, heldBy(q, state.segs) || (sweep >= 1 && q === goal));
  drawFlock(c, lvl, state.endedTick, null);
  if (sweep > 0) {
    const top = Math.min(mouth.y, goal.y) - 128, dx = goal.x - mouth.x;
    const bow = cubic(mouth, { x: mouth.x + dx * 0.3, y: top }, { x: mouth.x + dx * 0.92, y: top }, goal);
    const line = upTo(bow, sweep), full = lerp(27, 11, slim);
    c.save();
    c.globalAlpha = lerp(1, 0.55, slim);
    ribbon(c, line, (u) => { const v = u * sweep; return full * Math.min(1, 0.12 + Math.sin(Math.PI * clamp(v)) ** 0.62); }, dx < 0 ? -1 : 1);
    c.restore();
    if (sweep < 1) heads.push({ p: line[line.length - 1]!, r: 15, a: 1 });
    else glow(c, goal.x, goal.y, 46, "#FFF6D6", 0.7 * (1 - slim));
  }
  if (t >= 1.85 && t < 3.5) captain();
  if (t < 0.24) drawBowCoin(c, isle.x, lerp(isle.lip - 40, isle.lip + 2, t / 0.24), INK_RIBBON_COIN, 0, 1 - smooth(0.16, 0.24, t));
  glow(c, isle.x, isle.lip - 8, 70, "#FFF0C0", 0.42 * smooth(0.2, 0.5, t));
  if (t > 0.3) glint(c, isle.x + 26 * (isle.kx / 0.293), isle.lip - 14, 9 + 3 * Math.sin(t * 5), 0.9);
  if (t > 0.18 && pour <= 0.02) glint(c, lvl.spoutX, spoutYOf(lvl) - 14, 13 * smooth(0.18, 0.32, t));
  for (const h of heads) glint(c, h.p.x, h.p.y, h.r, h.a);
}

function lossPicture(c: Ctx, state: InkState, ended: InkState, lvl: InkLevel, isle: Isle, mouth: P, t: number, size: CanvasSize, at: BowLayout): void {
  const dark = duskAt(t / BOW_CLIP_S), feet = isle.foot - 4;
  const lines = strokes(state.segs, state.strokeStarts), anchors = lvl.anchors ?? [];
  const spent = smooth(0.3, 1.2, t), lit = smooth(1.55, 2.05, t), held = anchors.filter((q) => heldBy(q, state.segs));
  drawIsland(c, isle, size.height, at.k);
  shade(c, isle.cx, isle.foot - 6, 22, 4.5, 0.34);
  if (t < 1.9) drawCaptain(c, "wait", isle.cx, feet, isle.side);
  drawPot(c, isle);
  drawSpout(c, lvl.spoutX, spoutYOf(lvl));
  drawFlock(c, lvl, ended.endedTick, null);
  if (!state.dropping) {
    c.save();
    c.globalAlpha = 1 - 0.3 * spent;
    preview(c, state);
    c.restore();
  }
  drawRails(c, state.segs, state.strokeStarts, null);
  for (const q of anchors) drawAnchor(c, q, false);
  if (!state.dropping) drawBowCoin(c, lvl.spoutX, spoutYOf(lvl), lvl.ballR ?? INK_RIBBON_COIN);
  // The colour runs out of every line from its middle to its ends, leaving the bare track.
  c.save();
  c.lineCap = c.lineJoin = "round";
  if (spent > 0) for (const line of lines) {
    const n = 40, all = Array.from({ length: n + 1 }, (_, i) => upTo(line, i / n).at(-1)!);
    const from = Math.round((n / 2) * (1 - spent)), bare = all.slice(from, n - from + 1);
    if (bare.length < 2) continue;
    trace(c, bare);
    c.strokeStyle = "#241F45";
    c.lineWidth = RAIL;
    c.stroke();
    trace(c, bare);
    c.strokeStyle = "rgba(196,206,232,0.72)";
    c.lineWidth = 2.6;
    c.stroke();
    const spark = Math.sin(Math.PI * spent) * 0.9;
    for (const q of [bare[0]!, bare[bare.length - 1]!]) glow(c, q.x, q.y, 24, "#7FF3FF", spark, "lighter");
  }
  c.restore();
  // The day goes: everything drawn so far takes the dusk, and what is lit after stays bright.
  c.save();
  c.scale(1 / at.k, 1 / at.k);
  c.translate(-at.x, 0);
  c.globalCompositeOperation = "source-atop";
  dusk(c, 0, size.width, size.height + 16, dark);
  c.restore();
  // The bare track still catches a little light.
  if (spent >= 1) for (const line of lines) {
    c.save();
    c.lineCap = c.lineJoin = "round";
    trace(c, line);
    c.strokeStyle = `rgba(196,206,232,${0.5 * dark})`;
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();
  }
  // The coin in the air when time ran out falls away past the island, or home if it was going in.
  if (state.dropping && t < 1.15) {
    const x0 = state.ball.x / FP, y0 = state.ball.y / FP;
    const home = ended.flashKind === 1 && ended.flashTick === ended.endedTick;
    if (home) {
      const u = smooth(0, 0.45, t);
      if (u < 1) drawBowCoin(c, lerp(x0, mouth.x, u), lerp(y0, mouth.y, u) - Math.sin(Math.PI * u) * 40, lvl.ballR ?? INK_RIBBON_COIN, 0, 1 - smooth(0.85, 1, u));
    } else {
      const away = x0 >= isle.x ? 1 : -1, x1 = Math.abs(x0 - isle.x) < 70 && y0 > isle.lip - 260 ? isle.x + away * 78 : x0;
      const y = y0 + 160 * t + 520 * t * t;
      drawBowCoin(c, clamp(lerp(x0, x1, smooth(0, 0.4, t)), 20, INK_WORLD_W - 20), y, lvl.ballR ?? INK_RIBBON_COIN, t * 3, 1 - smooth(size.height / at.k - 110, size.height / at.k - 20, y));
    }
  }
  // The anchors that held the ink stay lit, ringed as it lets go.
  for (const q of held) {
    c.save();
    c.globalAlpha = smooth(0.3, 0.9, t);
    drawAnchor(c, q, true);
    c.strokeStyle = "#FFE07A";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(q.x, q.y, INK_FLEX.anchor + 4 + 9 * smooth(0.95, 1.3, t) * (1 - smooth(1.45, 1.8, t)), 0, TAU);
    c.stroke();
    c.restore();
  }
  const goal = anchors.find((q) => !held.includes(q)) ?? null;
  const to = goal ?? { x: mouth.x, y: mouth.y - 10 };
  // The ink sags off the line, lets go, and runs down to the anchor still waiting (or home to the pot).
  const sag = smooth(0.95, 1.95, t), fall = smooth(2.05, 3.25, t);
  if (sag > 0 && fall < 1) for (const line of lines) {
    const a = line[0]!, b = line[line.length - 1]!, wide = Math.hypot(b.x - a.x, b.y - a.y);
    if (wide < 24) continue;
    const size1 = 1 - 0.9 * fall, mid = { x: lerp((a.x + b.x) / 2, to.x, fall), y: lerp((a.y + b.y) / 2, to.y - 8, fall ** 1.4) };
    const arm = { x: ((b.x - a.x) / 2) * size1, y: ((b.y - a.y) / 2) * size1 }, deep = Math.min(84, wide * 0.4) * sag * size1;
    const drape = Array.from({ length: 33 }, (_, i) => {
      const u = i / 16 - 1;
      return { x: mid.x + arm.x * Math.sign(u) * Math.abs(u) ** 0.8, y: mid.y + arm.y * u + deep * (1 - Math.abs(u) ** 2.4) };
    });
    c.save();
    c.globalAlpha = 1 - smooth(0.85, 1, fall);
    ribbon(c, drape, (u) => Math.max(1.5, 11 * size1 * (0.3 + 0.7 * Math.sin(Math.PI * u))), redUp(drape));
    c.restore();
  }
  if (goal) {
    c.save();
    c.globalAlpha = lit;
    glow(c, goal.x, goal.y, 40, "#FFF0C8", 0.55);
    drawAnchor(c, goal, false);
    c.restore();
  }
  // What was banked stays lit.
  if (ended.levels > 0 && lit > 0) {
    glow(c, isle.x, isle.lip - 12, 82, "#FFEFC0", 0.55 * lit);
    drawGold(c, isle, lit);
    glint(c, isle.x - 16 * (isle.kx / 0.293), isle.lip - 10, 8 + 4 * Math.sin(Math.min(t, 3) * 4), 0.9 * lit * (1 - 0.4 * smooth(3, 3.6, t)));
  }
  if (t >= 1.9) drawCaptain(c, "crouch", isle.cx + isle.side * 6, feet + 2 - 16 * (1 - smooth(1.9, 2.1, t)), isle.side);
}
