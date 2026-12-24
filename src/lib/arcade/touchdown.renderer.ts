/**
 * Touchdown's art (touchdownRev 1, Retro, Dec 2026; docs/arcade-standard/touchdown.md), to the signed round-3 mockup
 * (docs/mockups/new-games-dec-2026/games/touchdown.md): a pixel night drawn into a real low-res buffer at 3 world px an
 * art pixel, shown with nearest-neighbour sampling, so every pixel stays crisp. A banded dusk sky dithered between
 * palette colours, a two-colour nebula, two star layers, a ringed planet with a dithered terminator, two mesa ridges in
 * parallax, the ground's lit lip and strata, the pad's steel deck with its score bands, lamps and beacon masts, the
 * rim-lit craft rotated pixel by pixel with its flame, the visible wind (dust streaks, streamers, the gust front), the
 * ghost landing line, the gold beams of a clean landing and the pixel crash. Words and readouts over the world (the
 * pills, the gauges row, the fuel bar, the chips, the finishes) are drawn in CSS px over the buffer.
 *
 * The world fills its slot (portraitFill): full width, bottom-anchored on the controls, the sky running on above the
 * sim's 390 × 448 px on a taller screen and the ground beside it on a wider one.
 *
 * Display only: everything here reads the sim's state (src/lib/arcade/touchdown.ts) and never writes to it. The craft is
 * drawn from the same rotated grid the sim collides (touchdownCraftGrid), each cell one art pixel on the 3 px grid, so
 * what the player sees is what lands (touchdownCraftArt / touchdownPadArt, held to 2 px by touchdown-check).
 */
import { withArcadeFx, type ArcadeFxSpec } from "./arcadeFx.renderer";
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { ArenaSceneView } from "./arenaScene.renderer";
import { drawHudPill, HUD_PILL_H } from "./hudPill.renderer";
import { RETRO_FONT } from "./retro.renderer";
import {
  TD_ART,
  TD_COL_PX,
  TD_FP,
  TD_FRONT_PX,
  TD_GRID_R,
  TD_HOLD_TICKS,
  TD_INPUT,
  TD_SLIDER_LEVEL,
  TD_WORLD_H,
  TD_WORLD_W,
  touchdownCraftGrid,
  touchdownGameFor,
  touchdownGroundTop,
  touchdownGustAt,
  touchdownCentreBands,
  touchdownPadSpan,
  touchdownPadTick,
  touchdownScore,
  touchdownStep,
  touchdownTenths,
  touchdownWindAt,
  touchdownPerfects,
  TOUCHDOWN_REV2,
  TD2_CRASH_TICKS,
  TD2_FALL,
  TD2_LEAN,
  TD2_SIDE,
  type TouchdownPad,
  type TouchdownRev,
  type TouchdownState,
} from "./touchdown";
import { drawTouchdownWorld } from "./touchdownMoon.renderer";
import type { Level } from "@/lib/levels/levels";

export const TOUCHDOWN_WORLD_W = TD_WORLD_W;
export const TOUCHDOWN_WORLD_H = TD_WORLD_H;
export const TOUCHDOWN_BG = "#03021a";

/* ───────────────────────── the pixel kit ───────────────────────── */

type Rgb = readonly [number, number, number];
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x: number, y: number): number => BAY[((y & 3) << 2) | (x & 3)]!;
const CCACHE = new Map<string, Rgb>();
function rgb(c: string | Rgb): Rgb {
  if (typeof c !== "string") return c;
  let v = CCACHE.get(c);
  if (!v) {
    v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    CCACHE.set(c, v);
  }
  return v;
}
function mix(a: string | Rgb, b: string | Rgb, f: number): Rgb {
  const x = rgb(a);
  const y = rgb(b);
  return [x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f, x[2] + (y[2] - x[2]) * f];
}
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
function hash2(x: number, y: number, s = 0): number {
  let n = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise on a hashed lattice. */
function noise(seed: number): (x: number, y: number) => number {
  return (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash2(i, j, seed);
    const b = hash2(i + 1, j, seed);
    const c = hash2(i, j + 1, seed);
    const d = hash2(i + 1, j + 1, seed);
    return a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy;
  };
}
/** A small seeded stream (display only: placement of stars, dust and sparks). */
function stream(seed: number): () => number {
  let k = 0;
  return () => hash2(seed, k++, 77);
}

interface Pix {
  W: number;
  H: number;
  d: Float32Array;
  sx: number;
  sy: number;
  px(x: number, y: number, c: string | Rgb, a?: number): void;
  dpx(x: number, y: number, c: string | Rgb, a: number): void;
  add(x: number, y: number, c: string | Rgb, k: number): void;
  rect(x: number, y: number, w: number, h: number, c: string | Rgb, a?: number): void;
  line(x0: number, y0: number, x1: number, y1: number, c: string | Rgb, a?: number): void;
  ring(cx: number, cy: number, r: number, c: string | Rgb, a?: number): void;
  glow(cx: number, cy: number, r: number, c: string | Rgb, k: number, steps?: number, sq?: number): void;
}

function makePix(W: number, H: number, d: Float32Array): Pix {
  const P: Pix = {
    W,
    H,
    d,
    sx: 0,
    sy: 0,
    px(x, y, c, a = 1) {
      x = Math.round(x) + P.sx;
      y = Math.round(y) + P.sy;
      if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
      const v = rgb(c);
      const i = (y * W + x) * 3;
      if (a >= 1) {
        d[i] = v[0];
        d[i + 1] = v[1];
        d[i + 2] = v[2];
      } else {
        d[i] = d[i]! + (v[0] - d[i]!) * a;
        d[i + 1] = d[i + 1]! + (v[1] - d[i + 1]!) * a;
        d[i + 2] = d[i + 2]! + (v[2] - d[i + 2]!) * a;
      }
    },
    dpx(x, y, c, a) {
      if (bay((Math.round(x) + P.sx) & 1023, (Math.round(y) + P.sy) & 1023) < a) P.px(x, y, c);
    },
    add(x, y, c, k) {
      x = Math.round(x) + P.sx;
      y = Math.round(y) + P.sy;
      if (x < 0 || y < 0 || x >= W || y >= H || k <= 0) return;
      const v = rgb(c);
      const i = (y * W + x) * 3;
      d[i] = d[i]! + v[0] * k;
      d[i + 1] = d[i + 1]! + v[1] * k;
      d[i + 2] = d[i + 2]! + v[2] * k;
    },
    rect(x, y, w, h, c, a = 1) {
      x = Math.round(x);
      y = Math.round(y);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, c, a);
    },
    line(x0, y0, x1, y1, c, a = 1) {
      x0 = Math.round(x0);
      y0 = Math.round(y0);
      x1 = Math.round(x1);
      y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (let n = 0; n < 2000; n++) {
        P.px(x0, y0, c, a);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) {
          e += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          e += dx;
          y0 += sy;
        }
      }
    },
    ring(cx, cy, r, c, a = 1) {
      const n = Math.max(12, Math.round(r * 7));
      let lx = NaN;
      let ly = NaN;
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(t) * r);
        const y = Math.round(cy + Math.sin(t) * r);
        if (x !== lx || y !== ly) P.px(x, y, c, a);
        lx = x;
        ly = y;
      }
    },
    glow(cx, cy, r, c, k, steps = 5, sq = 1) {
      for (let y = Math.floor(cy - r * sq); y <= cy + r * sq; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const dd = Math.hypot(x - cx, (y - cy) / sq) / r;
          if (dd >= 1) continue;
          const v = k * (1 - dd) * (1 - dd);
          const q = Math.floor(v * steps + bay(x & 1023, y & 1023)) / steps;
          if (q > 0) P.add(x - P.sx, y - P.sy, c, q);
        }
    },
  };
  return P;
}

/* ───────────────────────── palette (the mockup's own) ───────────────────────── */

const C = { gold: "#FFD84A", goldD: "#B8901C", dome: "#5CD0FF", cyan: "#3DFFE0", mag: "#FF4DFF", green: "#4BFF7A", amber: "#FF9A3C", red: "#FF3B5C", white: "#F4FFF8", lilac: "#B49CFF" };
const SKY = ["#03021a", "#080526", "#120838", "#1e0b4a", "#341060", "#5a1a72", "#8a2a7a", "#c24a7e"];
export const TOUCHDOWN_CRAFT_PAL: Readonly<Record<string, string>> = { c: "#5CD0FF", w: "#E8FFFF", W: "#FFFFFF", C: "#2a7ab8", g: "#FFD84A", G: "#FFF3A0", d: "#B8901C", r: "#FF3B5C", k: "#9a94c0", e: "#6a6488", E: "#3a3458" };
const WRECK_PAL: Readonly<Record<string, string>> = { ...TOUCHDOWN_CRAFT_PAL, c: "#3a6a90", g: "#a0802a", G: "#c0a050", w: "#9aa6bd", W: "#b0bccf", d: "#6a5010", r: "#5a1a2a" };
const FLAME = ["#ffffff", "#ffffff", "#FFF3A0", "#FFD84A", "#FFD84A", "#FF9A3C", "#FF9A3C", "#FF3B5C", "#a01a3a"];

/* ───────────────────────── the view ───────────────────────── */

/** World px to the buffer: the sim's world full width, bottom-anchored, the buffer covering the whole canvas. */
export interface TouchdownView {
  /** CSS px an art pixel, the buffer's size (art px) and where its top-left sits on the canvas (CSS px). */
  K: number;
  aw: number;
  ah: number;
  ox: number;
  oy: number;
  /** The world's origin in the buffer (art px). */
  wx0: number;
  wy0: number;
  /** World px to CSS px. */
  X: (px: number) => number;
  Y: (py: number) => number;
  /** CSS px a world px. */
  s: number;
}

export function touchdownView(size: CanvasSize): TouchdownView {
  const w = size.width;
  const h = size.height;
  const s = Math.min(w / TD_WORLD_W, h / TD_WORLD_H);
  const K = TD_ART * s;
  const left = (w - TD_WORLD_W * s) / 2;
  const top = h - TD_WORLD_H * s;
  const wx0 = Math.ceil(left / K);
  const wy0 = Math.ceil(top / K);
  const ox = left - wx0 * K;
  const oy = top - wy0 * K;
  const aw = Math.ceil((w - ox) / K);
  const ah = Math.ceil((h - oy) / K);
  return { K, aw, ah, ox, oy, wx0, wy0, s, X: (px) => left + px * s, Y: (py) => top + py * s };
}

/** World px to an art column / row of the buffer. */
const AX = (v: TouchdownView, px: number) => v.wx0 + Math.floor(px / TD_ART);
const AY = (v: TouchdownView, py: number) => v.wy0 + Math.floor(py / TD_ART);

/**
 * The scene behind the controls and the home bar (arenaScene.renderer.ts): the world itself fills its slot, so this only
 * runs the ground's deep strata on down to the screen's bottom, darker as it goes, in 3 px art pixels.
 */
export function touchdownScene(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const px = TD_ART;
  ctx.fillStyle = "#07040f";
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  const x0 = Math.floor(view.left / px) * px;
  for (let y = TD_WORLD_H; y < view.bottom; y += px) {
    const fade = Math.min(0.7, 0.35 + ((y - TD_WORLD_H) / 200) * 0.3);
    for (let x = x0; x < view.right; x += px) {
      const h = hash2(x / px, y / px, 31);
      ctx.fillStyle = h < 0.3 ? "#120a26" : h > 0.66 ? "#2e1a5a" : "#1e1040";
      ctx.fillRect(x, y, px, px);
    }
    ctx.fillStyle = `rgba(7,4,15,${fade.toFixed(3)})`;
    ctx.fillRect(view.left, y, view.right - view.left, px);
  }
}

/* ───────────────────────── the bounds rule ───────────────────────── */

/** The craft's art origin (art px from the world's origin) for its centre (1/256 px). */
function craftOrigin(x: number, y: number): { ax: number; ay: number } {
  return { ax: Math.round((x / TD_FP - TD_ART / 2) / TD_ART) - TD_GRID_R, ay: Math.round((y / TD_FP - TD_ART / 2) / TD_ART) - TD_GRID_R };
}

/** Each collision cell as drawn (world px), in touchdownCraftGrid's order: the art pixel it is painted in. */
export function touchdownCraftArt(x: number, y: number, q: number): { x: number; y: number; w: number; h: number }[] {
  const o = craftOrigin(x, y);
  return touchdownCraftGrid(q).map((c) => ({ x: (o.ax + c.i) * TD_ART, y: (o.ay + c.j) * TD_ART, w: TD_ART, h: TD_ART }));
}

/** The deck as drawn (world px): its ends and its top, at a pad tick. */
export function touchdownPadArt(pad: TouchdownPad, padTick: number): { l: number; r: number; top: number } {
  const span = touchdownPadSpan(pad, padTick);
  const l = Math.floor(span.l / TD_ART) * TD_ART;
  const r = Math.floor(span.r / TD_ART) * TD_ART;
  return { l, r, top: Math.floor(pad.padY / TD_ART) * TD_ART };
}

/* ───────────────────────── the backdrop (cached per size, pad and parallax step) ───────────────────────── */

const backdrops = new Map<string, Float32Array>();

/** The sky, nebula, far stars, planet, ridges and ground: everything that does not move within a pad. */
function backdrop(v: TouchdownView, s: TouchdownState, camX: number, key: string): Float32Array {
  const hit = backdrops.get(key);
  if (hit) return hit;
  const d = new Float32Array(v.aw * v.ah * 3);
  const P = makePix(v.aw, v.ah, d);
  const W = v.aw;
  const H = v.ah;
  const wH = Math.ceil(TD_WORLD_H / TD_ART);
  const seed = (s.seed ^ (s.pad * 7919)) >>> 0;
  const groundRef = v.wy0 + Math.round(wH * 0.8);
  // 1. The sky, banded and dithered, from the top to the horizon.
  const n = SKY.length - 1;
  for (let j = 0; j < H; j++) {
    const f = clamp(j / Math.max(1, groundRef - 1), 0, 1) * n;
    const i0 = Math.min(n - 1, Math.floor(f));
    const fr = f - i0;
    for (let i = 0; i < W; i++) P.px(i, j, fr > bay(i, j) ? SKY[i0 + 1]! : SKY[i0]!);
  }
  // A nebula in two colours.
  const nz = noise(seed + 3);
  const top = groundRef * 0.78;
  for (let y = 0; y < top; y++)
    for (let x = 0; x < W; x++) {
      const xx = x + camX * 0.15;
      const n1 = nz(xx / 22, y / 15);
      const n2 = nz(xx / 16 + 40, y / 12 + 9);
      if (n1 > 0.58) P.dpx(x, y, "#7a2a9a", (n1 - 0.58) * 1.7);
      if (n2 > 0.66) P.dpx(x, y, "#1a6a9a", (n2 - 0.66) * 1.7);
    }
  // Far stars (the near ones twinkle, drawn each frame).
  const rs = stream(seed * 7 + 3);
  const stars = Math.round((90 * W * groundRef) / (130 * 180));
  for (let i = 0; i < stars; i++) {
    const x = Math.floor(rs() * (W + 20)) - 10 - Math.round(camX * 0.2);
    const y = Math.floor(rs() * groundRef * 0.85);
    const b = rs();
    P.px(x, y, b > 0.75 ? "#cfd8ff" : "#8a86c8", 0.4 + b * 0.6);
  }
  // The ringed planet: banded, lit from the low right, a dithered terminator, the ring behind and in front.
  const pr = Math.round(W * 0.1);
  const plx = Math.round(W * 0.2) - Math.round(camX * 0.3);
  const pcy = Math.round(groundRef * 0.45);
  const ringPx = (front: boolean) => {
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      const x = Math.cos(a) * pr * 1.9;
      const y = Math.sin(a) * pr * 0.42;
      const ra = -0.2;
      const X = x * Math.cos(ra) - y * Math.sin(ra);
      const Y = x * Math.sin(ra) + y * Math.cos(ra);
      if (Math.sin(a) > 0 !== front) continue;
      if (!front && X * X + Y * Y < pr * pr) continue;
      P.px(plx + X, pcy + Y, i % 6 < 4 ? "#ff8ad8" : "#a04aa8");
      P.px(plx + X, pcy + Y + 1, "#6a2a7a", 0.7);
    }
  };
  ringPx(false);
  for (let y = -pr; y <= pr; y++)
    for (let x = -pr; x <= pr; x++) {
      if (x * x + y * y > pr * pr) continue;
      const lit = (x * 0.75 + y * 0.66) / pr;
      const band = Math.floor((y + pr + Math.round(nz(x / 5, 3) * 3)) / 3) % 3;
      const base = band === 0 ? "#6a3ac0" : band === 1 ? "#5430a0" : "#7a4ad0";
      let c: string | Rgb = lit > 0.35 ? mix(base, "#ffb0e8", 0.35) : lit > -0.2 + bay(x & 3, y & 3) * 0.4 ? base : mix(base, "#120830", 0.65);
      if (x * x + y * y > (pr - 1) * (pr - 1) && lit > 0.2) c = "#ffc0f0";
      P.px(plx + x, pcy + y, c);
    }
  ringPx(true);
  // 2. Two mesa ridges in parallax with a sunset rim, horizon haze between them.
  const ridge = (base: number, amp: number, rseed: number, c: string, rim: string, par: number) => {
    const nr = noise(rseed);
    const off = camX * par;
    for (let x = 0; x < W; x++) {
      const val = nr((x + off) / 26, 0.5);
      const step = Math.round((val * amp) / 3) * 3;
      const t = Math.round(base - step - (nr((x + off) / 7, 4) > 0.8 ? 2 : 0));
      for (let y = t; y < H; y++) P.px(x, y, c);
      P.px(x, t, rim);
    }
  };
  ridge(v.wy0 + wH * 0.72, 22, 61, "#3a1a5e", "#d86aa8", 0.35);
  for (let y = Math.round(v.wy0 + wH * 0.66); y < v.wy0 + wH * 0.84; y++)
    for (let x = 0; x < W; x++) P.px(x, y, "#c24a7e", 0.2 * clamp(1 - Math.abs(y - (v.wy0 + wH * 0.75)) / (wH * 0.09), 0, 1));
  ridge(v.wy0 + wH * 0.79, 12, 77, "#22103e", "#8a3a9a", 0.6);
  // 3. The ground: the sim's columns (the edge column's beyond the world), lit lip, strata, glowing crystals.
  const gz = noise(seed + 19);
  const topAt = (ax: number) => {
    const px = (ax - v.wx0) * TD_ART;
    return AY(v, touchdownGroundTop(s.deal, Math.floor(px / TD_COL_PX)));
  };
  for (let x = 0; x < W; x++) {
    const t = topAt(x);
    for (let y = t; y < H; y++) {
      const dy = y - t;
      const nv = gz(x / 3, y / 3);
      let c: string | Rgb = dy === 0 ? "#e08ae8" : dy === 1 ? "#8a52d0" : dy < 4 ? "#4a2a8a" : nv > 0.66 ? "#2e1a5a" : nv < 0.3 ? "#120a26" : "#1e1040";
      if (dy > 4 && (y + Math.round(gz(x / 9, 7) * 5)) % 11 === 0) c = "#36206a";
      if (dy > 6) c = mix(c, "#07040f", clamp((dy - 6) / 40, 0, 0.7));
      P.px(x, y, c);
    }
    if (x > 0) {
      const a = t;
      const b = topAt(x - 1);
      if (a !== b) for (let y = Math.min(a, b); y <= Math.max(a, b); y++) P.px(a < b ? x : x - 1, y, a < b ? "#b070e0" : "#2a1450");
    }
  }
  const span = touchdownPadSpan(s.deal, 0);
  const rail = s.deal.slide ? { l: s.deal.slide.mid - s.deal.slide.amp - (span.r - span.l) / 2, r: s.deal.slide.mid + s.deal.slide.amp + (span.r - span.l) / 2 } : span;
  const rc = stream(seed + 5);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(rc() * W);
    const px = (x - v.wx0) * TD_ART;
    if (px > rail.l - 18 && px < rail.r + 18) continue;
    const gy = topAt(x);
    const hgt = 2 + Math.floor(rc() * 3);
    for (let k = 0; k < hgt; k++) P.px(x, gy - 1 - k, k === hgt - 1 ? "#e0ffff" : "#3de6ff");
    P.px(x + 1, gy - 1, "#1aa0c0");
    P.glow(x, gy - 2, 5, "#3de6ff", 0.5);
  }
  // Expert's rail between the spires (the deck rides on it).
  if (s.deal.deck) {
    const ay = AY(v, s.deal.padY);
    const r0 = AX(v, rail.l);
    const r1 = AX(v, rail.r);
    const floor = AY(v, touchdownGroundTop(s.deal, Math.floor((rail.l + rail.r) / 2 / TD_COL_PX)));
    P.rect(r0, ay + 4, r1 - r0, 1, "#b49cff");
    P.rect(r0, ay + 5, r1 - r0, 1, "#5a3aa0");
    for (let x = r0; x <= r1; x += 6) P.rect(x, ay + 6, 1, floor - ay - 6, "#3a2a6a");
    for (const [ax, dd] of [[r0 + 3, -1], [r1 - 3, 1]] as const)
      for (let k = 0; k < 4; k++) {
        P.px(ax + dd * k, ay + 8, "#3de6ff");
        if (k === 3) {
          P.px(ax + dd * 2, ay + 7, "#3de6ff");
          P.px(ax + dd * 2, ay + 9, "#3de6ff");
        }
      }
  }
  if (backdrops.size > 24) backdrops.delete(backdrops.keys().next().value!);
  backdrops.set(key, d);
  return d;
}

/* ───────────────────────── the surface ───────────────────────── */

let surface: { canvas: HTMLCanvasElement | OffscreenCanvas; w: number; h: number } | null = null;
function surfaceFor(w: number, h: number): { canvas: HTMLCanvasElement | OffscreenCanvas; ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D } | null {
  if (!surface || surface.w !== w || surface.h !== h) {
    let canvas: HTMLCanvasElement | OffscreenCanvas | null = null;
    if (typeof OffscreenCanvas !== "undefined") canvas = new OffscreenCanvas(w, h);
    else if (typeof document !== "undefined") {
      canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
    }
    if (!canvas) return null;
    surface = { canvas, w, h };
  }
  const ctx = surface.canvas.getContext("2d") as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
  return ctx ? { canvas: surface.canvas, ctx } : null;
}
let buffer: Float32Array | null = null;
let image: ImageData | null = null;

/** Wall-clock ms since the run ended, per canvas (display only: the finishes play out over it). */
const endedAt = new WeakMap<object, { tick: number; at: number }>();
const nowMs = (): number => (typeof performance !== "undefined" ? performance.now() : 0);
function sinceEnd(ctx: object, s: TouchdownState): number {
  if (!s.ended) {
    endedAt.delete(ctx);
    return 0;
  }
  let e = endedAt.get(ctx);
  if (!e || e.tick !== s.endTick) {
    e = { tick: s.endTick, at: nowMs() };
    endedAt.set(ctx, e);
  }
  return nowMs() - e.at;
}
const reducedMotion = (): boolean => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ───────────────────────── readouts ───────────────────────── */

/** The fall and drift readouts (px/s ÷ 20, one decimal), the lean (whole degrees) and the wind's strength (0 … 6). */
export function touchdownReadouts(s: TouchdownState): { down: number; side: number; tilt: number; wind: number; gust: boolean } {
  return {
    down: touchdownTenths(Math.max(0, s.vy)) / 10,
    side: touchdownTenths(s.vx) / 10,
    tilt: Math.round(Math.abs(s.ang) / 4),
    wind: Math.round(s.wind / 500),
    gust: s.inGust > 0,
  };
}

/** Where the craft comes down if the player lets go now (the ghost line), and whether that is a landing. */
function ghostOf(s: TouchdownState): { pts: number[]; x: number; ok: boolean } | null {
  if (s.ended || s.phase !== 0) return null;
  let g: TouchdownState = { ...s, pops: [], trail: [] };
  const ev: ArcadeInputEvent = { t: g.tick + 1, k: TD_INPUT, a: TD_SLIDER_LEVEL, b: 0, c: 0, d: 0 };
  g = touchdownStep(g, ev);
  const pts: number[] = [];
  for (let i = 0; i < 360 && !g.ended && g.phase === 0 && g.pad === s.pad; i++) {
    if (i % 4 === 0) pts.push(g.x / TD_FP, g.y / TD_FP);
    g = touchdownStep(g, null);
  }
  const landed = g.landings.length > s.landings.length;
  const x = landed || g.phase === 2 ? g.x / TD_FP : g.ended || g.phase === 3 ? g.crashX / TD_FP : g.x / TD_FP;
  return { pts, x, ok: landed };
}

/* ───────────────────────── the draw ───────────────────────── */

export interface TouchdownDrawOpts {
  /** The reveal's map: the last pad's flight traced, its start and gust marked, no HUD. */
  reveal?: boolean;
  /** The tile and poster: the world alone, no words. */
  tile?: boolean;
}

export function drawTouchdown(ctx: CanvasRenderingContext2D, s: TouchdownState, size: CanvasSize, opts: TouchdownDrawOpts = {}): void {
  const reveal = Boolean(opts.reveal);
  const bare = reveal || Boolean(opts.tile);
  const v = touchdownView(size);
  const { aw, ah, K } = v;
  const still = reducedMotion();
  const since = sinceEnd(ctx, s);
  const pt = touchdownPadTick(s);
  const t = still ? 0 : (s.ended ? s.endTick + since * 0.06 : s.tick) / 60;
  const lv = s.lv;
  // touchdownRev 2: a crash waits out its delay, then the approach starts again.
  const wreck = s.rev >= 2 ? s.phase === 3 : s.ended === 2 && (s.why === 1 || (s.why === 2 && s.crashY !== 0));
  const wreckMs = s.rev >= 2 && !s.ended ? ((s.tick - s.holdEnd + TD2_CRASH_TICKS) * 1000) / 60 : since;
  const won = s.ended === 1;
  const lastLand = [...s.pops].reverse().find((p) => p.k === 1);
  const landAge = lastLand ? (s.ended ? s.endTick - lastLand.t + since * 0.06 : s.tick - lastLand.t) : Infinity;
  const holding = s.phase === 1 || (won && !reveal);
  const lights = reveal ? 0.4 : holding && lastLand && landAge < TD_HOLD_TICKS + 600 ? clamp(landAge / 70, 0, 1) : null;

  // The parallax step (whole art px, so the backdrop caches): far layers slide against the craft.
  const camX = Math.round((s.x / TD_FP / TD_WORLD_W - 0.5) * 10);
  const key = `${aw}x${ah}|${v.wx0},${v.wy0}|${s.seed}|${s.level}|${s.pad}|${camX}`;
  const base = backdrop(v, s, camX, key);
  if (!buffer || buffer.length !== base.length) buffer = new Float32Array(base.length);
  buffer.set(base);
  const P = makePix(aw, ah, buffer);
  if (wreck && !still && wreckMs < 400 && !reveal) {
    P.sx = 1;
    P.sy = -1;
  }
  const glows: [number, number, number, string, number, number?][] = [];

  // Near stars (twinkling crosses).
  const rs = stream(s.seed * 7 + 5 + s.pad);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(rs() * aw) - Math.round(camX * 0.4);
    const y = Math.floor(rs() * (v.wy0 + 80));
    const tw = (Math.floor(t * 3) + i) % 5 < 4;
    P.px(x, y, "#ffffff");
    if (tw) {
      P.px(x - 1, y, "#a9bdff");
      P.px(x + 1, y, "#a9bdff");
      P.px(x, y - 1, "#a9bdff");
      P.px(x, y + 1, "#a9bdff");
    }
  }

  // 4. The pad: deck, painted score bands, centre mark, struts, lamps; beacon masts with streamers.
  const span = touchdownPadSpan(s.deal, pt);
  const padL = AX(v, span.l);
  const padR = AX(v, span.r);
  const padY = AY(v, s.deal.padY);
  const pw = padR - padL;
  const pcx = Math.round((padL + padR) / 2);
  const loss = s.ended === 2;
  for (let x = padL + 2; x < padR - 2; x += 5) P.line(x, padY + 3, x + 2, padY + 8, "#3a3460");
  P.rect(padL, padY, pw, 1, "#f0ecff");
  P.rect(padL, padY + 1, pw, 1, "#9a94c0");
  P.rect(padL, padY + 2, pw, 2, "#4a4470");
  P.rect(padL, padY + 4, pw, 1, "#24203e");
  const bands = touchdownCentreBands(span.r - span.l);
  for (const [f, c] of [[1, C.amber], [(2 * bands.green) / (span.r - span.l), C.green], [(2 * bands.gold) / (span.r - span.l), C.gold]] as const) {
    const bw = Math.round(pw * f);
    P.rect(pcx - Math.round(bw / 2), padY, bw, 1, loss ? mix(c, "#000000", 0.4) : c);
  }
  P.rect(pcx, padY - 3, 1, 3, "#ffffff");
  for (let x = padL + 1; x < padR; x += 4) P.px(x, padY + 2, "#c8c4e0");
  const beacons: [number, number][] = [];
  if (!s.deal.deck) {
    for (const mx of [padL - 2, padR + 1]) {
      const mpx = (mx - v.wx0) * TD_ART;
      const gtop = AY(v, touchdownGroundTop(s.deal, Math.floor(mpx / TD_COL_PX)));
      const top = Math.min(gtop, padY) - 13;
      P.rect(mx, top, 1, gtop - top, "#8a84b0");
      P.px(mx + 1, top + 4, "#5a5480");
      const ws = touchdownWindAt(s.deal, pt, mpx).v / 500;
      const dir = ws >= 0 ? 1 : -1;
      const len = clamp(Math.round(Math.abs(ws) * 1.6) + 2, 2, 8);
      const flap = Math.floor(t * 8 + mx) % 2;
      for (let k = 0; k < len; k++) {
        const sag = Math.abs(ws) < 1 ? k : Math.floor(k / 4) + (k === len - 1 ? flap : 0);
        P.px(mx + dir * (k + 1), top + 1 + sag, k % 3 === 2 ? "#ffffff" : "#FF3B5C");
        P.px(mx + dir * (k + 1), top + 2 + sag, k % 3 === 2 ? "#c8c4e0" : "#a01a3a");
      }
      beacons.push([mx, top - 1]);
    }
  }

  // 5. Visible wind: dust streaks drifting with the steady wind; the gust fronts as ragged walls of bright dust.
  const fronts: { fx: number; l: number; r: number; dir: number }[] = [];
  for (const g of s.deal.gusts) {
    const at = touchdownGustAt(g, pt);
    if (at && !s.ended) fronts.push({ fx: AX(v, at.front), l: AX(v, at.l), r: AX(v, at.r), dir: g.dir });
  }
  if (!s.ended || reveal) {
    const baseW = s.deal.wind / 500;
    const rw = stream(s.seed + 91 + s.pad);
    const streaks = baseW ? 26 : 0;
    for (let i = 0; i < streaks; i++) {
      const y = v.wy0 + Math.floor((0.1 + rw() * 0.6) * 149);
      const ph = rw() * aw * 2;
      const lenR = rw();
      const x = ((((ph + Math.sign(baseW) * t * (12 + Math.abs(baseW) * 10)) % (aw + 40)) + aw + 40) % (aw + 40)) - 20;
      const len = 2 + Math.round(Math.abs(baseW) * 1.2) + Math.floor(lenR * 2);
      const strong = Math.abs(baseW) > 2.5;
      const dir = Math.sign(baseW);
      if (fronts.some((f) => x >= f.l && x < f.r)) continue;
      for (let k = 0; k < len; k++) P.px(x - dir * k, y, strong ? "#e8e0ff" : "#a89ad8", (strong ? 0.85 : 0.6) * (1 - k / (len + 1)));
    }
    const nzf = noise(s.seed + 7);
    for (const f of fronts) {
      const wall = Math.round(v.wy0 + 149 * 0.78);
      for (let y = Math.max(0, v.wy0 + 8); y < wall; y++) {
        const wob = Math.round(Math.sin(y * 0.35 + t * 4) * 1.5 + nzf(y / 4, t) * 3);
        P.px(f.fx + wob, y, "#ffffff", 0.75);
        for (let k = 1; k < 14; k++) P.dpx(f.fx + wob - f.dir * k, y, "#d8c8ff", 0.42 * (1 - k / 14));
      }
      const rb = stream(s.seed + 13);
      for (let i = 0; i < 18; i++) {
        const y = v.wy0 + 10 + Math.floor(rb() * 149 * 0.66);
        const run = Math.abs(f.r - f.l);
        const x = f.fx - f.dir * ((rb() * run + t * 70) % Math.max(10, run));
        const len = 7 + Math.floor(rb() * 6);
        for (let k = 0; k < len; k++) P.px(x - f.dir * k, y, "#f4f0ff", 0.9 * (1 - k / (len + 1)));
      }
    }
  }

  // 6. The ghost: where the craft lands if you let go now.
  if (!bare && s.phase === 0 && !s.ended) {
    const g = ghostOf(s);
    if (g && g.pts.length > 2) {
      const col = g.ok ? C.green : C.amber;
      const n = g.pts.length / 2;
      for (let k = 1; k < n; k++) if (k % 2 === 0 || k / n > 0.8) P.px(AX(v, g.pts[k * 2]!), AY(v, g.pts[k * 2 + 1]!) + 4, col, 0.45 + (k / n) * 0.55);
      const lx = AX(v, g.x);
      const ly = AY(v, touchdownGroundTop(s.deal, Math.floor(g.x / TD_COL_PX)));
      const ly2 = g.ok ? padY - 1 : Math.min(ly, padY) - 1;
      for (const [dx, dy] of [[-4, -2], [-4, -1], [-3, -1], [4, -2], [4, -1], [3, -1]] as const) P.px(lx + dx, ly2 + dy + 1, col);
    }
  }

  // 7. The reveal: the flight traced (cyan coasting, amber burning), the gust and the landing ringed.
  if (reveal) {
    const tr = s.trail;
    for (let i = 3; i < tr.length; i += 3) {
      const x0 = AX(v, tr[i - 3]!);
      const y0 = AY(v, tr[i - 2]!);
      const x1 = AX(v, tr[i]!);
      const y1 = AY(v, tr[i + 1]!);
      const burn = tr[i + 2]! === 1;
      P.line(x0, y0, x1, y1, burn ? C.amber : C.cyan);
      if (burn) P.px(x1 + 1, y1, C.gold);
    }
    if (s.gustX >= 0) P.ring(AX(v, s.gustX), AY(v, s.gustY), 7, C.amber);
    if (s.ended === 1 || s.phase === 1) P.ring(pcx, padY - 1, 5, C.gold);
  }

  // 8. The craft, rotated pixel by pixel, rim-lit by the sunset; its flame, the light it throws, the dust it kicks up.
  const fx = AX(v, s.x / TD_FP);
  const fy = AY(v, s.y / TD_FP);
  const a = (s.ang / 4) * (Math.PI / 180);
  const down: [number, number] = [-Math.sin(a), Math.cos(a)];
  const nozzle: [number, number] = [fx + down[0] * 4, fy + down[1] * 4];
  const dryAge = s.dry ? s.tick - ([...s.pops].reverse().find((p) => p.k === 3)?.t ?? s.tick) : 0;
  if (!wreck) {
    if (s.burning && !s.ended) {
      const fl = 5 + (still ? 0 : Math.floor(t * 20) % 3);
      for (let k = 0; k < fl; k++) {
        const wd = k < 5 ? 1 : 0;
        for (let q = -wd; q <= wd; q++) P.px(nozzle[0] + down[0] * k - down[1] * q, nozzle[1] + down[1] * k + down[0] * q, FLAME[Math.min(FLAME.length - 1, k + Math.abs(q))]!);
      }
      glows.push([nozzle[0] + down[0] * 3, nozzle[1] + down[1] * 3, 14, C.amber, 0.75]);
      const gy = AY(v, touchdownGroundTop(s.deal, Math.floor(s.x / TD_FP / TD_COL_PX)));
      const gnd = Math.min(gy, span.l * TD_FP <= s.x && s.x <= span.r * TD_FP ? padY : gy);
      const alt = gnd - fy;
      if (alt < 55) glows.push([fx, gnd, 26, C.amber, 0.65 * (1 - alt / 55), 0.32]);
      if (alt < 34) {
        const rd = stream(Math.floor(t * 15) + 2);
        for (let i = 0; i < 16; i++) {
          const side = i % 2 ? 1 : -1;
          const dd = 3 + rd() * 16 * (1 - alt / 40);
          P.px(fx + side * dd, gnd - 1 - Math.floor(rd() * 3), "#d8c0ff", 0.8);
        }
      }
    }
    const o = craftOrigin(s.x, s.y);
    const cells = touchdownCraftGrid(s.ang);
    const occ = new Set(cells.map((c) => c.i * 64 + c.j));
    const dark = s.dry ? 0.1 : 0;
    for (const c of cells) {
      let col: Rgb = rgb(TOUCHDOWN_CRAFT_PAL[c.ch]!);
      if (!occ.has((c.i + 1) * 64 + c.j)) col = mix(col, "#ff9ad8", 0.5);
      if (dark) col = mix(col, "#000000", dark);
      const x = v.wx0 + o.ax + c.i;
      const y = v.wy0 + o.ay + c.j;
      P.px(x, y, col);
      if (!dark && !occ.has(c.i * 64 + c.j - 1) && (c.ch === "g" || c.ch === "c")) P.px(x, y, "#ffffff", 0.35);
      if (c.ch === "r" && !s.ended && Math.floor(t * 4) % 2 === 0) glows.push([x, y, 3, C.red, 0.6]);
    }
    if (!dark) glows.push([fx + down[0] * -4, fy + down[1] * -4, 6, C.dome, 0.35]);
    // The dry tank: a last sputter of smoke from the nozzle, no flame.
    if (s.dry && !s.ended && dryAge < 90) {
      const rd = stream(3);
      for (let i = 0; i < 10; i++) {
        const k = 2 + i * 1.6;
        P.dpx(nozzle[0] + down[0] * k + (rd() - 0.5) * (2 + i * 0.6), nozzle[1] + down[1] * k, i < 2 ? C.amber : "#8a86a8", 0.9 - i * 0.07);
        if (i > 3) P.dpx(nozzle[0] + down[0] * k + (rd() - 0.5) * 4, nozzle[1] + down[1] * k + 1, "#6a6488", 0.6);
      }
      P.px(nozzle[0], nozzle[1] + 1, C.gold);
    }
    // Landing dust rings out from the feet.
    if (lights !== null && !reveal) {
      const dust = clamp(landAge / 72, 0, 1);
      const rd = stream(5);
      for (let i = 0; i < 22; i++) {
        const side = i % 2 ? 1 : -1;
        const dd = 5 + rd() * 26 * dust;
        P.px(fx + side * dd, padY - 1 - Math.floor(rd() * 4 * (1 - dust)), "#e0d0ff", 1 - dust * 0.6);
      }
    }
  }

  // 9. The crash: a fireball, a shock ring, debris with trails, the hull on its side, smoke, a scorch.
  if (wreck) {
    const cx = AX(v, s.crashX / TD_FP);
    const gy = AY(v, touchdownGroundTop(s.deal, Math.floor(s.crashX / TD_FP / TD_COL_PX)));
    const onPad = s.crashX >= span.l * TD_FP && s.crashX <= span.r * TD_FP;
    const floor = onPad ? Math.min(gy, padY) : gy;
    const cy = Math.min(AY(v, s.crashY / TD_FP) + 4, floor) - 2;
    const grow = reveal || still ? 1 : clamp(wreckMs / 260, 0.3, 1);
    const rx = stream(17);
    for (let i = 0; i < 18; i++) P.dpx(cx - 14 + i * 1.6, floor - 1, "#120a20", 0.9);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) P.dpx(cx - 5 + (rx() - 0.5) * (6 + i), cy - 20 * grow - i * 2.4 * grow + j, i < 4 ? "#5a5070" : "#7a7298", 0.75 - i * 0.04);
    // The hull on its side (the craft's top nine rows, darkened, at -62°).
    const ang = (-62 * Math.PI) / 180;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let y = -10; y <= 10; y++)
      for (let x = -10; x <= 10; x++) {
        const sx = Math.round(ca * x + sa * y + 7);
        const sy = Math.round(-sa * x + ca * y + 4);
        if (sx < 0 || sx >= 15 || sy < 0 || sy >= 9) continue;
        const ch = TD_ROWS[sy]![sx]!;
        if (ch === ".") continue;
        P.px(cx + x, cy - 6 + y, WRECK_PAL[ch]!);
      }
    const debris = [[-22, -16], [18, -22], [27, -6], [-14, -28], [9, -32], [-30, -4], [33, -15]];
    debris.forEach(([dx, dy], i) => {
      const c2 = [C.gold, C.dome, C.goldD, "#ffffff"][i % 4]!;
      P.rect(cx + dx! * grow, cy + dy! * grow, 2, 1, c2);
      for (let k = 1; k < 5; k++) P.px(cx + dx! * grow - dx! * grow * k * 0.08, cy + dy! * grow - dy! * grow * k * 0.08, C.amber, 0.6 - k * 0.12);
    });
    glows.push([cx, cy - 6, 26 * grow, C.amber, 1.0], [cx, cy - 6, 13 * grow, C.gold, 1.2], [cx, cy - 6, 5, "#ffffff", 1.5]);
    P.ring(cx, cy - 6, 17 * grow, "#fff0c8");
    P.ring(cx, cy - 6, 18 * grow, C.amber, 0.6);
    for (let i = 0; i < 70; i++) {
      const aa = Math.PI * (1.05 + rx() * 0.9);
      const dd = (3 + rx() ** 0.8 * 22) * grow;
      const q = dd < 7 ? "#ffffff" : dd < 12 ? C.gold : dd < 18 ? C.amber : C.red;
      P.px(cx + Math.cos(aa) * dd * 1.2, cy - 4 + Math.sin(aa) * dd, q);
    }
  }

  // 10. Light over everything: beacons, the pad's lamps (swept at a landing), floodlights, the flame.
  for (const [bx, by] of beacons) {
    const on = still || Math.floor(t * 2.5 + bx) % 2 === 0;
    P.px(bx, by, on ? "#ff5a6e" : "#5a1a2a");
    if (on) glows.push([bx, by, 6, C.red, 0.8]);
  }
  const lampN = Math.max(4, Math.round(pw / 6));
  for (let i = 0; i <= lampN; i++) {
    const x = Math.round(padL + (pw * i) / lampN);
    const ph = lights !== null ? clamp(1 - Math.abs(lights * 1.6 - 0.3 - Math.abs(i / lampN - 0.5) * 2) * 2.2, 0, 1) : 0;
    P.px(x, padY + 3, lights !== null ? (ph > 0.2 ? "#ffffff" : C.gold) : C.cyan);
    glows.push([x, padY + 3, 3, lights !== null ? C.gold : C.cyan, 0.4 + ph * 0.6]);
    if (lights !== null && ph > 0.3)
      for (let y = padY - 1; y > padY - 149 * 0.32 * ph; y--) {
        const k2 = 1 - (padY - y) / (149 * 0.32 * ph);
        for (let dx = -1; dx <= 1; dx++) if (bay((x + dx) & 3, y & 3) < k2 * 0.8) P.add(x + dx, y, C.gold, 0.35 * ph);
      }
  }
  if (lights !== null) glows.push([pcx, padY, pw * 0.7, C.gold, 0.45, 0.25]);
  for (const g of glows) P.glow(g[0], g[1], g[2], g[3], g[4], 5, g[5] ?? 1);
  if (won && lights !== null && !reveal) {
    const rc = stream(31);
    const spread = clamp(landAge / 40, 0.2, 1);
    for (let i = 0; i < 30; i++) {
      const aa = -Math.PI / 2 + (rc() - 0.5) * 2.4;
      const dd = (6 + rc() * 34) * spread;
      P.px(pcx + Math.cos(aa) * dd * 1.2, padY - 18 + Math.sin(aa) * dd, [C.gold, C.cyan, C.mag, "#ffffff", C.green][i % 5]!);
    }
  }
  if (loss && !reveal) {
    for (let y = 0; y < ah; y++)
      for (let x = 0; x < aw; x++) {
        const e = Math.max(Math.abs(x / aw - 0.5), Math.abs(y / ah - 0.5)) * 2;
        if (e > 0.7) P.dpx(x - P.sx, y - P.sy, "#3a0612", (e - 0.7) * 2.2);
      }
  }

  // The buffer to the canvas, nearest neighbour, then a faint scanline per art row.
  const surf = surfaceFor(aw, ah);
  ctx.save();
  ctx.fillStyle = TOUCHDOWN_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  if (surf) {
    if (!image || image.width !== aw || image.height !== ah) image = surf.ctx.createImageData(aw, ah);
    const px = image.data;
    for (let i = 0, j = 0; i < aw * ah * 3; i += 3, j += 4) {
      px[j] = buffer[i]!;
      px[j + 1] = buffer[i + 1]!;
      px[j + 2] = buffer[i + 2]!;
      px[j + 3] = 255;
    }
    surf.ctx.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(surf.canvas as CanvasImageSource, v.ox, v.oy, aw * K, ah * K);
  }
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  for (let r = 1; r <= ah; r++) {
    const y = v.oy + r * K - 1;
    if (y > 0 && y < size.height) ctx.fillRect(0, y, size.width, 1);
  }
  ctx.restore();

  if (opts.tile) return;
  if (reveal) {
    drawRevealMarks(ctx, s, v, size);
    return;
  }
  drawWords(ctx, s, v, size, { lastLand, landAge, since, fronts, still });
}

/** The craft's sprite rows (the hull on its side reads the top nine). */
const TD_ROWS: readonly string[] = [
  "......ccc......",
  ".....cwWcC.....",
  "....cWwccCC....",
  "....cccccCC....",
  "...gGGGgggggd..",
  "..gGgggggggggd.",
  ".gGgggggggggggd",
  ".ggrggrggrgggdd",
  "..ddddddddddd..",
];

/* ───────────────────────── words over the world (CSS px) ───────────────────────── */

const TEXT_FONT = "'Archivo', system-ui, sans-serif";
const LEVEL_TAG: Record<Level, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const PAD_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

const ICONS: Record<string, readonly string[]> = {
  down: ["..x..", "..x..", "..x..", "x.x.x", ".xxx.", "..x.."],
  side: ["...x..", "....x.", "xxxxxx", "....x.", "...x.."],
  tilt: ["....x", "...x.", "..x..", ".x...", "xxxxx"],
  wind: ["xxxx..", "....x.", "xxxxx.", "......", "xxx...", "...x.."],
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, px: number, maxW: number, family: string): number {
  let size = px;
  for (; size > 10; size -= 1) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) return size;
  }
  ctx.font = `${weight} 10px ${family}`;
  return 10;
}

/** A chip: rounded dark plate, a coloured border, pixel type (and an arrow when it rides a gust front). */
function chip(ctx: CanvasRenderingContext2D, cx: number, top: number, text: string, colour: string, maxX: number, arrow = 0): void {
  ctx.font = `10px ${RETRO_FONT}`;
  const tw = ctx.measureText(text).width;
  const w = tw + 16 + (arrow ? 18 : 0);
  const left = clamp(cx - w / 2, 8, maxX - w - 8);
  ctx.fillStyle = "rgba(6,4,18,0.85)";
  roundRect(ctx, left, top, w, 24, 8);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, left + 8, top + 12.5);
  if (arrow) {
    const ax = left + 8 + tw + 6;
    ctx.beginPath();
    if (arrow > 0) {
      ctx.moveTo(ax + 3, top + 7);
      ctx.lineTo(ax + 9, top + 12);
      ctx.lineTo(ax + 3, top + 17);
    } else {
      ctx.moveTo(ax + 9, top + 7);
      ctx.lineTo(ax + 3, top + 12);
      ctx.lineTo(ax + 9, top + 17);
    }
    ctx.closePath();
    ctx.fill();
  }
}

interface WordsCtx {
  lastLand: TouchdownState["pops"][number] | undefined;
  landAge: number;
  since: number;
  fronts: { fx: number; l: number; r: number; dir: number }[];
  still: boolean;
}

function drawWords(ctx: CanvasRenderingContext2D, s: TouchdownState, v: TouchdownView, size: CanvasSize, w: WordsCtx): void {
  const W = size.width;
  const H = size.height;
  const lv = s.lv;
  ctx.save();
  // The pills: this pad of the run, and the level.
  const pillY = 8;
  drawHudPill(ctx, 10, pillY, "Pad", `${Math.min(s.pad + 1, lv.pads)}/${lv.pads}`, { h: HUD_PILL_H });
  drawHudPill(ctx, W - 10, pillY, "", LEVEL_TAG[s.level], { align: "right", h: HUD_PILL_H });
  const two = s.rev >= 2;
  if (two) drawHudPill(ctx, 94, pillY, "Perfect", String(touchdownPerfects(s.landings)), { h: HUD_PILL_H });
  // The four readouts at the world's top: an icon, a number, a bar against this level's limit.
  const r = touchdownReadouts(s);
  const safe = lv.safeTenths / 10;
  const tiltLim = lv.tiltQ / 4;
  // touchdownRev 2: green is a perfect landing's figure, amber a good or rough one's, red a crash's.
  const graded = (val: number, lim: readonly [number, number, number], unit: number) => (Math.abs(val) * unit <= lim[0] ? C.green : Math.abs(val) * unit <= lim[2] ? C.amber : C.red);
  const tone = (val: number, lim: number) => (Math.abs(val) <= lim ? C.green : Math.abs(val) <= lim * 1.5 ? C.amber : C.red);
  const tw = Math.min(64, Math.floor((W - 20 - 40 - 18) / 4));
  const gy = 46;
  const ws = Math.abs(r.wind);
  const tiles: [string, string, string, number][] = [
    ["down", r.down.toFixed(1), two ? graded(r.down, TD2_FALL, 10) : tone(r.down, safe), r.down / (safe * 2)],
    ["side", Math.abs(r.side).toFixed(1), two ? graded(r.side, TD2_SIDE, 10) : tone(r.side, 0.6), Math.abs(r.side) / (two ? TD2_SIDE[2] / 5 : 1.2)],
    ["tilt", `${r.tilt}°`, two ? graded(r.tilt, TD2_LEAN, 4) : tone(r.tilt, tiltLim), r.tilt / (tiltLim * 2)],
    ["wind", `${r.wind < 0 ? "<" : r.wind > 0 ? ">" : ""}${ws}`, r.gust ? C.amber : ws ? C.lilac : "#8f9bbf", ws / 5],
  ];
  tiles.forEach(([icon, val, c, frac], i) => {
    const x = 10 + i * (tw + 6);
    ctx.fillStyle = "rgba(6,4,18,0.78)";
    roundRect(ctx, x, gy, tw, 38, 8);
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.save();
    roundRect(ctx, x, gy, tw, 38, 8);
    ctx.clip();
    ctx.fillStyle = c;
    ctx.fillRect(x, gy + 35, tw * clamp(frac, 0.05, 1), 3);
    ctx.restore();
    const rows = ICONS[icon]!;
    ctx.fillStyle = c;
    const iy = gy + 19 - rows.length;
    rows.forEach((row, ry) => [...row].forEach((ch, rx) => ch === "x" && ctx.fillRect(x + 5 + rx * 2, iy + ry * 2, 2, 2)));
    ctx.font = `11px ${RETRO_FONT}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(val, x + tw - 6, gy + 19);
  });
  // The tank at the right edge: 12 segments, green, amber under 40 %, red under 20 %.
  const fh = Math.round(H * 0.32);
  const fuel = s.fuel / lv.tank;
  const fc = fuel < 0.2 ? C.red : fuel < 0.4 ? C.amber : C.green;
  const fx = W - 8 - 24;
  const fy = 94;
  ctx.fillStyle = "rgba(6,4,18,0.8)";
  roundRect(ctx, fx + 1, fy + 1, 22, fh + 28, 6);
  ctx.fill();
  ctx.strokeStyle = s.dry ? C.red : "rgba(255,255,255,0.18)";
  ctx.lineWidth = s.dry ? 2 : 1;
  ctx.stroke();
  const segs = 12;
  const sh = fh / segs;
  for (let i = 0; i < segs; i++) {
    const on = (segs - i) / segs <= fuel + 0.001;
    ctx.fillStyle = on ? fc : "rgba(255,255,255,0.12)";
    ctx.fillRect(fx + 6, Math.round(fy + 6 + i * sh), 12, Math.round(sh - 2));
  }
  ctx.font = `10px ${RETRO_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = s.dry ? C.red : fc;
  ctx.fillText("F", fx + 12, fy + fh + 21);
  // The gust warning: a chip riding the front, counting down to the craft.
  if (!s.ended && s.phase === 0) {
    const cxPx = s.x / TD_FP;
    for (const f of w.fronts) {
      const fpx = (f.fx - v.wx0) * TD_ART;
      const secs = (f.dir > 0 ? cxPx - fpx : fpx - cxPx) / (TD_FRONT_PX * 60);
      if (secs <= 0 || secs > 2.4) continue;
      const fxCss = v.X(fpx);
      ctx.font = `10px ${RETRO_FONT}`;
      const text = `GUST ${secs.toFixed(1)} s`;
      const cw = ctx.measureText(text).width + 34;
      chip(ctx, f.dir > 0 ? fxCss - cw / 2 - 6 : fxCss + cw / 2 + 6, H * 0.3, text, C.amber, W, f.dir);
    }
    if (two && s.dry) chip(ctx, W / 2, H * 0.22, "TANK EMPTY", C.red, W);
    else if (s.dry) chip(ctx, W / 2, H * 0.22, "TANK DRY", C.red, W);
  }
  // The first pad's hint, until the first touch.
  if (!s.acted && s.pad === 0 && !s.ended) {
    const lines: [string, string, string][] = [two ? ["Left thumb ", "turns", ", and it stays turned"] : ["Left thumb ", "leans", ", let go to level"], ["Right thumb ", "THRUST", " to slow your fall"]];
    lines.forEach(([a, b, c], i) => {
      ctx.font = `700 13px ${TEXT_FONT}`;
      const wa = ctx.measureText(a).width;
      const wb = ctx.measureText(b).width;
      const wc = ctx.measureText(c).width;
      const tot = wa + wb + wc;
      const y = H * 0.5 + i * 27;
      const x0 = W / 2 - tot / 2;
      ctx.fillStyle = "rgba(6,4,18,0.6)";
      roundRect(ctx, x0 - 9, y - 11, tot + 18, 22, 9);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 3;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillText(a, x0, y);
      ctx.fillStyle = C.gold;
      ctx.fillText(b, x0 + wa, y);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillText(c, x0 + wa + wb, y);
      ctx.shadowBlur = 0;
    });
  }
  // A landing's points: "+38 SOFT & CENTRAL" over the pad.
  const land = w.lastLand;
  if (land && w.landAge < TD_HOLD_TICKS + (s.ended === 1 ? 600 : 0)) {
    const k = clamp(w.landAge / 12, 0, 1);
    const rise = clamp(w.landAge / 50, 0, 1) * 0.04 * H;
    const zoneCol = land.z === 2 ? C.gold : land.z === 1 ? C.green : C.amber;
    const word = two ? `${["ROUGH", "GOOD", "PERFECT"][land.z]}${s.refill > 0 ? `, FUEL +${Math.round((s.refill * 100) / lv.tank)}%` : ""}` : land.s === 1000 && land.z === 2 ? "SOFT & CENTRAL" : land.z === 2 ? "CENTRAL" : land.s === 1000 ? "SOFT" : "LANDED";
    const span = touchdownPadSpan(s.deal, touchdownPadTick(s));
    const x = clamp(v.X((span.l + span.r) / 2), 70, W - 70);
    const y = Math.min(v.Y(s.deal.padY) - 0.24 * H, H * 0.56) - rise;
    ctx.globalAlpha = k;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `22px ${RETRO_FONT}`;
    ctx.fillStyle = "#3a1a00";
    ctx.fillText(`+${land.v}`, x, y + 3);
    ctx.shadowColor = "rgba(255,216,74,0.6)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = zoneCol;
    ctx.fillText(`+${land.v}`, x, y);
    ctx.shadowBlur = 0;
    ctx.font = `11px ${RETRO_FONT}`;
    ctx.fillStyle = "#000000";
    ctx.fillText(word, x, y + 28);
    ctx.fillStyle = C.white;
    ctx.fillText(word, x, y + 26);
    ctx.globalAlpha = 1;
  }
  // touchdownRev 2: down off the pad, or crashed and waiting for the approach to start again.
  if (two && !s.ended && s.phase >= 2) {
    const secs = Math.max(1, Math.ceil((s.holdEnd - s.tick) / 60));
    chip(ctx, W / 2, H * 0.4, s.phase === 3 ? `AGAIN IN ${secs}` : "OFF THE PAD: THRUST TO LIFT OFF", s.phase === 3 ? C.red : C.amber, W);
  }
  if (s.ended) drawFinish(ctx, s, size, w.since, w.still);
  ctx.restore();
}

/** The run's line for the finish plaque and the reveal. */
export function touchdownFinishWords(s: Pick<TouchdownState, "rev" | "ended" | "why" | "pad" | "landings" | "lv" | "crashVy" | "crashAng">): { title: string; sub: string } {
  const n = s.landings.length;
  if (s.rev >= 2) {
    const perfect = touchdownPerfects(s.landings);
    const down = `${n ? PAD_WORDS[n] : "No"} pad${n === 1 ? "" : "s"} landed`;
    if (s.ended === 1) return { title: perfect === n ? "Clean touchdown" : "Every pad landed", sub: `${PAD_WORDS[perfect]} perfect landing${perfect === 1 ? "" : "s"}` };
    return { title: `${s.why === 2 ? "Out of fuel" : "Out of time"} on pad ${s.pad + 1}`, sub: down };
  }
  if (s.ended === 1) {
    const clean = s.landings.every((l) => l.soft === 1000 && l.centre === 1000);
    return { title: clean ? "Clean touchdown" : "Every pad landed", sub: `${PAD_WORDS[n] ?? n} pads, all on the board` };
  }
  const pad = s.pad + 1;
  if (s.why === 1) {
    const fast = s.crashVy * 30 > s.lv.safeTenths * 4096;
    const tilted = Math.abs(s.crashAng) > s.lv.tiltQ;
    const down = (touchdownTenths(s.crashVy) / 10).toFixed(1);
    const deg = Math.round(Math.abs(s.crashAng) / 4);
    const sub = fast && tilted ? `Too fast: ${down} down, ${deg}° tilt` : fast ? `Too fast: ${down} down` : tilted ? `Too tilted: ${deg}°` : "Off the pad";
    return { title: `Crashed on pad ${pad}`, sub };
  }
  if (s.why === 2) return { title: `Tank dry on pad ${pad}`, sub: n ? `${PAD_WORDS[n] ?? n} pad${n === 1 ? "" : "s"} landed` : "No pads landed" };
  return { title: `Out of time on pad ${pad}`, sub: n ? `${PAD_WORDS[n] ?? n} pad${n === 1 ? "" : "s"} landed` : "No pads landed" };
}

/** The in-world finish plaque (the mockup's): a mark, the title and line, the score in gold. */
function drawFinish(ctx: CanvasRenderingContext2D, s: TouchdownState, size: CanvasSize, since: number, still: boolean): void {
  const win = s.ended === 1;
  const k = still ? 1 : clamp((since - (win ? 500 : 350)) / 300, 0, 1);
  if (k <= 0) return;
  const { title, sub } = touchdownFinishWords(s);
  const score = String(touchdownScore(s));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.font = `800 17px ${TEXT_FONT}`;
  const wt = ctx.measureText(title).width;
  ctx.font = `600 13px ${TEXT_FONT}`;
  const ws = ctx.measureText(sub).width;
  ctx.font = `900 28px ${TEXT_FONT}`;
  const wsc = ctx.measureText(score).width;
  const maxW = size.width - 24;
  const inner = Math.max(wt, ws);
  const w = Math.min(maxW, 10 + 30 + 10 + inner + 16 + wsc + 14);
  const h = 56;
  const x = (size.width - w) / 2;
  const y = size.height * 0.3 - h / 2;
  const edge = win ? "#3DFFE0" : "rgba(255,90,110,0.85)";
  ctx.fillStyle = "rgba(6,8,15,0.82)";
  if (win) {
    ctx.shadowColor = "rgba(61,255,224,0.45)";
    ctx.shadowBlur = 24;
  }
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = win ? "#2FBF71" : "#E5484D";
  ctx.beginPath();
  ctx.arc(x + 25, y + h / 2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (win) {
    ctx.moveTo(x + 18, y + h / 2);
    ctx.lineTo(x + 23, y + h / 2 + 5);
    ctx.lineTo(x + 32, y + h / 2 - 5);
  } else {
    ctx.moveTo(x + 20, y + h / 2 - 5);
    ctx.lineTo(x + 30, y + h / 2 + 5);
    ctx.moveTo(x + 30, y + h / 2 - 5);
    ctx.lineTo(x + 20, y + h / 2 + 5);
  }
  ctx.stroke();
  const tx = x + 50;
  const room = w - 50 - 16 - wsc - 14;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  fitFont(ctx, title, "800", 17, room, TEXT_FONT);
  ctx.fillText(title, tx, y + 19);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  fitFont(ctx, sub, "600", 13, room, TEXT_FONT);
  ctx.fillText(sub, tx, y + 38);
  ctx.textAlign = "right";
  ctx.font = `900 28px ${TEXT_FONT}`;
  ctx.fillStyle = "#E2C07A";
  ctx.fillText(score, x + w - 14, y + h / 2 + 1);
  ctx.restore();
}

/** The reveal's marks over the traced flight: START at its first point, the gust's chip, nothing over the pad. */
function drawRevealMarks(ctx: CanvasRenderingContext2D, s: TouchdownState, v: TouchdownView, size: CanvasSize): void {
  if (s.trail.length < 3) return;
  ctx.save();
  const sx = v.X(s.trail[0]!);
  const sy = v.Y(s.trail[1]!);
  chip(ctx, sx, Math.max(4, sy - 40), "START", C.cyan, size.width);
  if (s.gustX >= 0) chip(ctx, v.X(s.gustX), Math.max(4, v.Y(s.gustY) - 40), s.gustLean ? "GUST: LEANT IN" : "GUST: DRIFTED", C.amber, size.width);
  ctx.restore();
}

/* ───────────────────────── games ───────────────────────── */

/** The play art at a level, in the world's own box: this renderer's draw, or touchdownRev 2's signed look (touchdownMoon). */
export function touchdownArtGame(level?: Level | null, rev: TouchdownRev = 1): ArcadeGame<TouchdownState, ArcadeInputEvent | null> {
  const g = touchdownGameFor(level, rev);
  return { ...g, draw: (ctx, state, size) => (state.rev >= TOUCHDOWN_REV2 ? drawTouchdownWorld(ctx, state, size) : drawTouchdown(ctx, state, size)) };
}

/** The reveal's map (the last pad's flight traced). */
export const touchdownRevealArt = {
  draw: (ctx: CanvasRenderingContext2D, state: TouchdownState, size: CanvasSize) => (state.rev >= TOUCHDOWN_REV2 ? drawTouchdownWorld(ctx, state, size, true) : drawTouchdown(ctx, state, size, { reveal: true })),
};

/**
 * Touchdown's success layer (replay moments): each pad landed, then the run won; a crash is the miss. Counters the sim
 * already keeps; the landing's own "+38 SOFT & CENTRAL" is drawn in the world.
 */
export const TOUCHDOWN_FX: ArcadeFxSpec<TouchdownState> = {
  game: "touchdown",
  world: "retro",
  width: TD_WORLD_W,
  height: TD_WORLD_H,
  shake: false,
  textInset: 40,
  events: [
    { kind: "streak", count: (s) => s.landings.length, label: () => null, neon: true },
    { kind: "clear", count: (s) => (s.ended === 1 ? 1 : 0), label: () => null, sweep: true },
  ],
  misses: [{ count: (s) => s.crashes + (s.ended === 2 && s.why === 1 ? 1 : 0) }],
};

/** The play art wrapped in the shared success layer (the stage draws this). */
export function touchdownPlayGame(level?: Level | null, rev: TouchdownRev = 1): ArcadeGame<TouchdownState, ArcadeInputEvent | null> {
  const g = touchdownArtGame(level, rev);
  return { ...g, draw: withArcadeFx(TOUCHDOWN_FX, g.draw) };
}
