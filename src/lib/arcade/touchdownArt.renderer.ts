/**
 * The pictures of Touchdown's signed December 2026 look (touchdownRev 2; docs/arcade-standard/touchdown.md): the pixel
 * dusk over the moon's ranges, the near ground cut to the sim's own columns, the three-colour pad, the lander and its
 * pieces, the dials and the cockpit keys. Ported from the signed mockup's own source (retro/round-3 and review-fix).
 *
 * Everything here is painted once and kept. One art pixel is 1.5 world px. Display only: nothing here reaches the sim.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { clamp, css, glow, hash, lerp, mix, pixelArt, ramp, rgb, rng, sheet, smooth, TAU, type Ctx, type Rgb } from "./retroGlow.renderer";
import { TD_ART, TD_GRID_R, TD_MAX_Q, touchdownCentreBands, touchdownCraftGrid } from "./touchdown";

/** World px an art pixel. */
export const PX = 1.5;
export const GREEN = "#4BFF7A";
export const AMBER = "#FF9A3C";
export const RED = "#FF3B5C";
export const CYAN = "#3DFFE0";
export const GOLD = "#FFD84A";

/* ───────────────────────── the moon ───────────────────────── */

const tones = (...c: string[]): Rgb[] => c.map(rgb);
/** An 8 × 8 ordered dither. */
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((v) => (v + 0.5) / 64);
const SKY = tones("#0a0824", "#120c38", "#1d1250", "#2f1a6c", "#4a2286", "#6d2a98", "#972f9c", "#c43c94", "#ea5a86", "#ff8a78", "#ffb87c");
const FAR = [tones("#28145a", "#43207a", "#6d2f96", "#a8449c", "#e0708e"), tones("#4a2388", "#6c2f98", "#9a3fa0", "#d05e9c", "#ff9a90"), tones("#7c3a9e", "#9a449e", "#c2549c", "#ea7a98", "#ffb094")];
const LAND = tones("#0d0722", "#180c36", "#26124e", "#3a1a68", "#582684", "#8a3aa0");

/** The signed picture's own noise (gradient noise, the same cloud banks and ridges). */
interface Noise {
  one: (x: number, y: number) => number;
  sum: (x: number, y: number, oct: number) => number;
}
let made: Noise | null = null;
function moonNoise(): Noise {
  if (made) return made;
  const r = rng(14);
  const P = new Uint16Array(512);
  const GX = new Float32Array(256);
  const GY = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    P[i] = i;
    const a = r() * TAU;
    GX[i] = Math.cos(a);
    GY[i] = Math.sin(a);
  }
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    const t = P[i]!;
    P[i] = P[j]!;
    P[j] = t;
  }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i]!;
  const one = (x: number, y: number): number => {
    const X = Math.floor(x);
    const Y = Math.floor(y);
    const fx = x - X;
    const fy = y - Y;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = X & 255;
    const b = Y & 255;
    const p0 = P[a]! + b;
    const p1 = P[(a + 1) & 255]! + b;
    const q0 = P[a]! + ((b + 1) & 255);
    const q1 = P[(a + 1) & 255]! + ((b + 1) & 255);
    const h00 = P[p0 & 511]!;
    const h10 = P[p1 & 511]!;
    const h01 = P[q0 & 511]!;
    const h11 = P[q1 & 511]!;
    const n00 = GX[h00]! * fx + GY[h00]! * fy;
    const n10 = GX[h10]! * (fx - 1) + GY[h10]! * fy;
    const n01 = GX[h01]! * fx + GY[h01]! * (fy - 1);
    const n11 = GX[h11]! * (fx - 1) + GY[h11]! * (fy - 1);
    const top = n00 + (n10 - n00) * u;
    return 0.5 + 0.95 * (top + (n01 + (n11 - n01) * u - top) * v);
  };
  made = {
    one,
    sum: (x0, y0, oct) => {
      let x = x0;
      let y = y0;
      let s = 0;
      let a = 0.5;
      let t = 0;
      for (let i = 0; i < oct; i++) {
        s += a * one(x, y);
        t += a;
        x = x * 2.03 + 17.3;
        y = y * 2.03 + 9.1;
        a *= 0.5;
      }
      return s / t;
    },
  };
  return made;
}
/** A tone from a run of them, stepped by the dither at (x, y). */
function dither(r: readonly Rgb[], t: number, x: number, y: number, w: number): Rgb {
  const v = clamp(t, 0, 0.9999) * (r.length - 1);
  const i = Math.floor(v);
  const k = clamp((v - i - 0.5) / w + 0.5);
  return r[i + (k > B8[(y & 7) * 8 + (x & 7)]! ? 1 : 0)]!;
}

/** The bright stars: art px on the signed 260 × 528 sky, and how long their arms are. They twinkle (touchdownMoon). */
export const STARS = [[30, 90, 3], [92, 60, 2], [70, 150, 2], [204, 226, 2], [150, 96, 3], [18, 214, 2], [150, 190, 1], [196, 74, 2], [228, 150, 1]] as const;

/** The signed picture's own bloom: what is bright in the picture, blurred and laid back over it. Baked once with it. */
function dusk(c: Ctx, im: ImageData): void {
  const { width, height, data } = im;
  const q = 8;
  const w = Math.ceil(width / q);
  const h = Math.ceil(height / q);
  const small = artCanvas(w, h);
  const s = small && (artContext(small) as Ctx | null);
  if (!small || !s) return;
  const sum = new Float32Array(w * h * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const k = (((y / q) | 0) * w + ((x / q) | 0)) * 4;
      for (let i = 0; i < 3; i++) sum[k + i] = sum[k + i]! + Math.max(0, Math.min(255, (data[o + i]! * 0.62 - 127.5) * 2.4 + 127.5));
      sum[k + 3] = sum[k + 3]! + 1;
    }
  }
  const out = s.createImageData(w, h);
  for (let k = 0; k < sum.length; k += 4) {
    for (let i = 0; i < 3; i++) out.data[k + i] = sum[k + i]! / Math.max(1, sum[k + 3]!);
    out.data[k + 3] = 255;
  }
  s.putImageData(out, 0, 0);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = 0.36;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.drawImage(small, 0, 0, w * q, h * q);
  c.restore();
}
const backs = new Map<string, ArtCanvas | null>();
/** Sky, stars, the ranges out to the horizon and the moon base, `LW` × `LH` art px with the horizon at row `HZ`. */
export function backdrop(LW: number, LH: number, HZ: number): ArtCanvas | null {
  const key = `${LW}:${LH}:${HZ}`;
  const had = backs.get(key);
  if (had !== undefined) return had;
  if (backs.size >= 3) backs.clear();
  const art = artCanvas(LW, LH);
  const c = art && (artContext(art) as Ctx | null);
  if (!art || !c || typeof c.createImageData !== "function") {
    backs.set(key, null);
    return null;
  }
  const im = c.createImageData(LW, LH);
  const D = im.data;
  const K = LH / 528;
  const wide = LW / 260;
  const set = (x0: number, y0: number, v: Rgb, a = 1) => {
    const x = x0 | 0;
    const y = y0 | 0;
    if (x < 0 || y < 0 || x >= LW || y >= LH) return;
    const o = (y * LW + x) * 4;
    for (let i = 0; i < 3; i++) D[o + i] = lerp(D[o + i]!, v[i]!, a);
    D[o + 3] = 255;
  };
  const { one, sum } = moonNoise();
  const less = arcadeReducedEffects() ? 1 : 0;
  // The sky: a dusk that lightens to the horizon, cloud banks folded through it.
  // The clouds are soft, so they are worked out at every other pixel each way and drawn out between.
  const SW = (LW >> 1) + 2;
  const cloud = new Float32Array(SW * ((HZ >> 1) + 4));
  for (let j = 0; j < (HZ >> 1) + 4; j++) {
    for (let i = 0; i < SW; i++) {
      const u = (i * 2) / 74;
      const v = (j * 2) / (40 * K);
      const w = sum(u * 0.8 + 2, v * 0.8, 4 - less);
      const n = sum(u + w * 1.4, v + w, 5 - less);
      cloud[j * SW + i] = smooth(0.52, 0.74, n) * 0.085 - smooth(0.46, 0.28, n) * 0.03;
    }
  }
  for (let y = 0; y < LH; y++) {
    const up = Math.pow(clamp(y / HZ), 1.55) * 0.93;
    const low = Math.exp(-(((y - HZ) / 90) ** 2)) * 0.1;
    const fade = smooth(HZ, HZ * 0.4, y);
    for (let x = 0; x < LW; x++) {
      let q = up + low * Math.exp(-(((x / wide - 150) / 90) ** 2));
      if (fade > 0 && y < HZ + 4) {
        const o = (y >> 1) * SW + (x >> 1);
        const a = x & 1 ? (cloud[o]! + cloud[o + 1]!) / 2 : cloud[o]!;
        const b = y & 1 ? (x & 1 ? (cloud[o + SW]! + cloud[o + SW + 1]!) / 2 : cloud[o + SW]!) : a;
        q += ((a + b) / 2) * fade;
      }
      set(x, y, dither(SKY, q, x, y, 0.26));
    }
  }
  const r = rng(9);
  for (let i = 0; i < 190; i++) {
    const x = r() * LW;
    const y = Math.pow(r(), 1.35) * HZ * 0.86;
    const k = r();
    set(x, y, rgb(k < 0.25 ? "#9fd8ff" : k < 0.4 ? "#ffb3e6" : "#ffffff"), 0.25 + r() * 0.75 * (1 - y / HZ));
  }
  for (const [x0, y0, s] of STARS) {
    const x = Math.round(x0 * wide);
    const y = Math.round(y0 * K);
    set(x, y, [255, 255, 255]);
    for (let i = 1; i <= s; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) set(x + a * i, y + b * i, [214, 226, 255], 1 - i / (s + 1));
  }
  // The land out to the horizon: a real heightfield, a column at a time, each step lit by the low sun.
  const ridge = (x: number, y: number): number => {
    let s = 0;
    let a = 1;
    let f = 1;
    let q = 0;
    let w = 1;
    for (let i = 0; i < 5 - less; i++) {
      let n = Math.max(0, 1 - Math.abs(one(x * f + i * 7.1, y * f + i * 3.7) * 2 - 1) * 2.1);
      n *= n;
      s += n * a * w;
      w = clamp(n * 1.8);
      q += a;
      a *= 0.4;
      f *= 2.07;
    }
    return s / q;
  };
  const height = (x: number, z: number): number =>
    ridge(x * 0.0062 + 4.3, z * 0.0062 + 2.1) * (54 * smooth(150, 320, z) + 16 * smooth(70, 120, z) * (1 - smooth(130, 190, z)) + 84 * smooth(330, 640, z)) + sum(x * 0.03, z * 0.03, 3 - less) * 4;
  for (let x = 0; x < LW; x++) {
    let yb = LH;
    const kx = (x - LW / 2) / 330;
    for (let z = 40; z < 760; z *= 1.011) {
      const wx = kx * z;
      const h = height(wx, z);
      const y = Math.max(0, Math.round(HZ + 6 - ((h - 30) * 330 * lerp(1, K, 0.6)) / z));
      if (y >= yb) continue;
      const e = 1.6 + z * 0.004;
      const dx = (height(wx + e, z) - h) / e;
      const dz = (height(wx, z + e) - h) / e;
      const l = clamp(((-dx * 0.8 + dz * 0.3 + 0.42) / Math.hypot(dx, dz, 1)) * 0.95 + 0.06);
      const d = clamp((z - 70) / 520) * 1.999;
      const i = Math.floor(d);
      const f = d - i;
      for (let yy = y; yy < yb; yy++) set(x, yy, dither(FAR[f > 0.25 + 0.5 * B8[(yy & 7) * 8 + (x & 7)]! ? Math.min(2, i + 1) : i]!, l + (yy === y && l > 0.5 ? 0.08 : 0), x, yy, 0.3));
      yb = y;
    }
  }
  // The moon base on the skyline.
  const C = tones("#0e0a30", "#1c1a56", "#33347e", "#5c66b4", "#a9c2f0");
  const win = rgb("#ffe08a");
  const bx = Math.round(LW * 0.2);
  const by = HZ + Math.round(44 * K);
  const rect = (x: number, y: number, w: number, h: number, v: Rgb) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v);
  };
  const dome = (cx: number, q: number) => {
    for (let j = 0; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q) set(cx + i, by - j, dither(C, clamp(0.45 + 0.4 * (i / q) + 0.35 * (j / q)), cx + i, by - j, 0.6));
    for (let i = -q + 3; i < q - 2; i += 4) rect(cx + i, by - 4, 2, 2, win);
  };
  dome(bx, 13);
  dome(bx + 25, 9);
  dome(bx - 23, 8);
  rect(bx - 16, by - 4, 36, 4, C[1]!);
  rect(bx - 16, by - 4, 36, 1, C[3]!);
  const mx = bx + 40;
  for (let j = 0; j < 36; j++) {
    set(mx - 2 + j / 18, by - j, C[2]!);
    set(mx + 2 - j / 18, by - j, C[1]!);
    if (j % 5 === 0) set(mx, by - j, C[3]!);
  }
  rect(mx, by - 38, 2, 2, rgb("#ff7aa0"));
  c.putImageData(im, 0, 0);
  dusk(c, im);
  backs.set(key, art);
  return art;
}

/** How each art pixel of the near ground is turned to the light, by its depth under the surface: the same rock everywhere. */
let rock: { w: number; d: number; l: Float32Array } | null = null;
function rockLight(w: number, d: number): Float32Array {
  if (rock && rock.w === w && rock.d >= d) return rock.l;
  const { sum } = moonNoise();
  const less = arcadeReducedEffects() ? 1 : 0;
  const F = (a: number, b: number) => sum(a * 1.1 + 5, b * 1.4, 4 - less) + sum(a * 5 + 9, b * 6, 2) * 0.16;
  const l = new Float32Array(w * d);
  for (let y = 0; y < d; y++) {
    const q = (y + 34) / 80;
    const wz = 3 / q;
    for (let x = 0; x < w; x++) {
      const wx = (x - w / 2) / q / 62;
      l[y * w + x] = 0.42 + (F(wx, wz) - F(wx + 0.07, wz + 0.05)) * 4.4 - y / 320;
    }
  }
  rock = { w, d, l };
  return l;
}
const CRATERS = [[24, 26, 12], [70, 58, 16], [118, 44, 10], [168, 66, 19], [214, 38, 12], [246, 70, 12], [140, 92, 14], [40, 96, 18], [206, 104, 20], [96, 112, 15]] as const;

export interface GroundCut {
  /** The ground's top row (art px of the whole picture) for every art column. */
  top: readonly number[];
  /** The pad's art columns and its top row. */
  padL: number;
  padR: number;
  padTop: number;
}
/** The rows of a ground picture above its highest column (none: it starts at that row). */
export const groundRow = (g: GroundCut): number => Math.max(0, g.top.reduce((a, b) => Math.min(a, b), 9_999) - 1);
/**
 * The near ground, cut to the sim's columns: the signed rock, its lit lip along the top, a lit and a shaded side to every
 * step, and under the pad the bay its legs stand in (solid at both ends, as the sim has it).
 */
export function groundArt(key: string, LH: number, g: GroundCut): ArtCanvas | null {
  const LW = g.top.length;
  const y0 = groundRow(g);
  return keep(grounds, 6, `${key}:${LW}:${LH}`, () => {
    const art = artCanvas(LW, Math.max(1, LH - y0));
    const c = art && (artContext(art) as Ctx | null);
    if (!art || !c || typeof c.createImageData !== "function") return null;
    const im = c.createImageData(LW, art.height);
    const D = im.data;
    // As deep as any pad's ground can go, so it is worked out once a picture.
    const deep = Math.ceil(LH * 0.72);
    const L = rockLight(LW, deep);
    // The rock lies over the ground's own run, not over every step of it.
    const even = g.top.map((_, x) => {
      let s = 0;
      let n = 0;
      for (let i = -16; i <= 16; i += 2) {
        s += g.top[Math.max(0, Math.min(LW - 1, x + i))]!;
        n += 1;
      }
      return s / n;
    });
    const holes = CRATERS.map(([cx, dy, rr]) => {
      const x = Math.round((cx * LW) / 260);
      return { x, y: even[x]! + dy + 6, rr };
    });
    const top = (x: number) => g.top[Math.max(0, Math.min(LW - 1, x))]!;
    for (let x = 0; x < LW; x++) {
      const t = top(x);
      for (let y = t; y < LH; y++) {
        const d = y - t;
        const depth = Math.max(0, Math.min(deep - 24, Math.round(y - even[x]!)));
        let l = L[depth * LW + x]! + (d < 1 ? 0.6 : d < 2 ? 0.2 : 0);
        // The open side of a step: lit from the left, shaded on the right.
        for (let i = 1; i <= 3; i++) {
          if (top(x - i) > y) l += 0.34 / i;
          if (top(x + i) > y) l -= 0.2 / i;
        }
        for (const h of holes) {
          const z = Math.hypot(x - h.x, (y - h.y) * 2.3) / h.rr;
          if (z < 1) l += (y > h.y ? 0.2 : -0.24) * smooth(0.2, 1, z) - 0.06;
          else if (z < 1.16) l += y < h.y ? 0.1 : 0.26;
        }
        let v = dither(LAND, l, x, y, 0.4);
        if (x >= g.padL && x < g.padR) {
          // Under the deck: the bay, dark at the back, with the pad's green light on its floor.
          const u = x - g.padL;
          const bay = d >= 9 && d < 24 && u >= 2 && u < g.padR - g.padL - 2;
          if (bay) v = dither(LAND, 0.06 + 0.12 * (d / 24) + (d > 22 ? 0.3 : 0) + (L[(d + 20) * LW + x]! - 0.42) * 0.3, x, y, 0.4);
        }
        const mid = (g.padL + g.padR) / 2;
        const lit = Math.exp(-Math.hypot(x - mid, (y - g.padTop - 18) * 1.2) / 40) * 0.7 * (0.35 + Math.max(0, l));
        const o = ((y - y0) * LW + x) * 4;
        D[o] = Math.min(255, v[0] + 42 * lit);
        D[o + 1] = Math.min(255, v[1] + 122 * lit);
        D[o + 2] = Math.min(255, v[2] + 90 * lit);
        D[o + 3] = 255;
      }
    }
    c.putImageData(im, 0, 0);
    return art;
  });
}
const grounds = new Map<string, ArtCanvas | null>();
function keep(m: Map<string, ArtCanvas | null>, most: number, key: string, paint: () => ArtCanvas | null): ArtCanvas | null {
  const had = m.get(key);
  if (had !== undefined) return had;
  if (m.size >= most) m.delete(m.keys().next().value!);
  const art = paint();
  m.set(key, art);
  return art;
}

/* ───────────────────────── the pad ───────────────────────── */

const STEEL_DARK = ["#15102E", "#2A2350", "#4A4180", "#7D74B4", "#B9B3E0"] as const;
const PAINT = ["#F0452F", "#FFC22E", "#2FD673"] as const;
const SOFT = ["#FF9A80", "#FFE08A", "#9CF7C0"] as const;
/** Rows the pad's picture goes on above and below the deck's top. */
const PAD_UP = 8;
const PAD_ROWS = 34;
const PAD_SIDE = 8;
/** The zone (2 green, 1 yellow, 0 red) at `u` of the pad's width from its middle: the sim's own landing bands. */
export function padZone(width: number, u: number): 0 | 1 | 2 {
  const b = touchdownCentreBands(width);
  const at = Math.abs(u) * width;
  return at < b.gold ? 2 : at < b.green ? 1 : 0;
}
/**
 * The pad: a steel deck painted in its three zones, a row of small soft lamps let into it, and the legs under it. `on` is
 * how far up its lamps are (0 dark to 4 lit), `win` turns them gold. Its deck is exactly the sim's: `width` world px.
 */
function padArt(width: number, on: number, win: boolean): ArtCanvas | null {
  const n = Math.round(width / PX);
  return sheet(`td-pad:${width}:${on}:${win}`, n + PAD_SIDE * 2, PAD_ROWS + PAD_UP, 1, (c) => {
    const k = on / 4;
    const R = (a: number, b: number, w: number, h: number, col: string | Rgb, al = 1) => {
      c.fillStyle = css(col, al);
      c.fillRect(PAD_SIDE + a, PAD_UP + b, w, h);
    };
    const T = STEEL_DARK;
    for (const q of [0.13, 0.37, 0.63, 0.87]) {
      const a = Math.round(n * q);
      R(a - 2, 9, 4, 14, T[1]);
      R(a - 2, 9, 1, 14, T[3]);
      R(a - 5, 22, 10, 2, T[2]);
    }
    const reach = Math.min(13, Math.floor((n * 0.24) / 2) - 1);
    for (let j = 0; j < reach; j++) {
      R(Math.round(n * 0.13) + 2 + j * 2, 9 + j, 2, 1, T[2]);
      R(Math.round(n * 0.87) - 4 - j * 2, 9 + j, 2, 1, T[2]);
    }
    R(0, 0, n, 9, T[1]);
    R(0, 0, n, 1, T[4]);
    R(0, 1, n, 1, T[2]);
    R(1, 8, n - 2, 1, T[0]);
    R(-1, 2, 1, 5, T[2]);
    R(n, 2, 1, 5, T[2]);
    // The paint: a bright lip, a flat face, a shaded foot, a dark joint where one zone meets the next.
    const zone = (i: number) => padZone(width, (i + 0.5) / n - 0.5);
    const lit = 0.3 + 0.7 * k;
    for (let i = 0; i < n; i++) {
      const col = win ? GOLD : PAINT[zone(i)];
      if (i > 0 && zone(i - 1) !== zone(i)) {
        R(i, 0, 1, 8, T[0]);
        continue;
      }
      R(i, 0, 1, 1, mix(T[2], mix(col, "#FFFFFF", 0.45), lit));
      R(i, 1, 1, 5, mix(T[1], mix(col, "#1A0E30", 0.14), lit));
      R(i, 6, 1, 2, mix(T[1], mix(col, "#1A0E30", 0.46), lit));
    }
    // Lamps, evenly inside each zone so none sits on a joint.
    let from = 0;
    for (let i = 1; i <= n; i++) {
      if (i < n && zone(i) === zone(i - 1)) continue;
      const w = i - from;
      const m = Math.min(3, Math.floor(w / 6));
      const z = zone(from);
      const col = win ? GOLD : SOFT[z];
      const a = k * (win ? 1 : [0.75, 0.85, 1][z]!);
      for (let j = 0; j < m; j++) {
        const x = Math.round(from + ((j + 0.5) / m) * w);
        R(x - 2, 3, 4, 4, T[0]);
        R(x - 1, 3, 2, z === 2 ? 3 : 2, mix(T[2], col, a));
        if (a <= 0.4) continue;
        R(x - 1, 3, 1, 1, "#FFFFFF", 0.75 * a);
        glow(c, PAD_SIDE + x, PAD_UP + 4.5, z === 2 ? 7 : 5.5, col, 0.4 * a);
      }
      from = i;
    }
    // A small lamp on each end, level with the deck: nothing of the pad stands above what the craft can touch.
    for (const a of [-3, n + 1]) {
      R(a, 0, 2, 2, mix("#3A2A4E", win ? GOLD : "#E88AA0", 0.25 + 0.6 * k));
      if (k > 0.4) glow(c, PAD_SIDE + a + 1, PAD_UP + 1, 6, win ? GOLD : "#E88AA0", 0.5 * k);
    }
  });
}
/** The pad with its deck's left end at `x` and its top at `y`. `sweep` 0 to 1: how much of it has turned gold, from the left. */
export function drawPad(ctx: Ctx, x: number, y: number, width: number, on: number, sweep = 0): void {
  const base = padArt(width, Math.round(clamp(on) * 4), sweep >= 1);
  if (!base) return;
  const w = base.width * PX;
  const h = base.height * PX;
  const X = x - PAD_SIDE * PX;
  const Y = y - PAD_UP * PX;
  const was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, X, Y, w, h);
  const cut = Math.round(base.width * clamp(sweep));
  const gold = sweep > 0 && sweep < 1 && cut > 0 ? padArt(width, 4, true) : null;
  if (gold) ctx.drawImage(gold, 0, 0, cut, gold.height, X, Y, cut * PX, h);
  ctx.imageSmoothingEnabled = was;
}

/* ───────────────────────── the lander ───────────────────────── */

/** The craft's picture: the sim's 15 × 13 cells of 3 world px. */
export const CRAFT_W = 45;
export const CRAFT_H = 39;
/** The signed lander, drawn to the sim's own cells: `dead` with its lights out. */
function craft(x: Ctx, dead: boolean): void {
  const fade = (y0: number, y1: number, ...s: [number, string][]) => {
    const g = x.createLinearGradient(0, y0, 0, y1);
    for (const [p, k] of s) g.addColorStop(p, k);
    return g;
  };
  const M = CRAFT_W / 2;
  const oval = (cy: number, rx: number, ry: number, f: string | CanvasGradient) => {
    x.beginPath();
    x.ellipse(M, cy, rx, ry, 0, 0, TAU);
    x.fillStyle = f;
    x.fill();
  };
  const box = (a: number, b: number, w: number, h: number, f: string | CanvasGradient) => {
    x.fillStyle = f;
    x.fillRect(a, b, w, h);
  };
  const line = (col: string, w: number, ...p: [number, number][]) => {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.lineCap = "round";
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.stroke();
  };
  // Legs, out to the sim's feet.
  for (const s of [-1, 1]) {
    const X = (v: number) => M + s * v;
    line("#3A4060", 3.4, [X(12), 24], [X(18.6), 35]);
    line(dead ? "#6A7090" : "#C6CDE8", 1.7, [X(12), 24], [X(18.4), 35]);
    line("#7A83A8", 1.4, [X(7), 26.5], [X(15.4), 30.5]);
    box(X(18.9) - 3.6, 35.6, 7.2, 3.4, dead ? "#4A5070" : "#E9EEFF");
    box(X(18.9) - 3.6, 37.6, 7.2, 1.4, "#59608A");
  }
  // Nozzle.
  x.fillStyle = fade(25, 33, [0, "#59608A"], [1, "#1E2140"]);
  x.beginPath();
  x.moveTo(M - 4, 25);
  x.lineTo(M + 4, 25);
  x.lineTo(M + 5.4, 33);
  x.lineTo(M - 5.4, 33);
  x.fill();
  box(M - 5, 31.6, 10, 1.4, dead ? "#15172C" : "#FFB45A");
  // Dome.
  const d = x.createRadialGradient(M - 4.4, 5.2, 0.7, M, 9.7, 11.8);
  for (const [p, k] of dead ? ([[0, "#71809A"], [0.5, "#2E3E54"], [1, "#172030"]] as const) : ([[0, "#F4FFFF"], [0.28, "#A6F0FF"], [0.62, "#3FC2F6"], [1, "#165C98"]] as const)) d.addColorStop(p, k);
  x.fillStyle = d;
  x.beginPath();
  x.arc(M, 11, 10.6, Math.PI, 0);
  x.lineTo(M + 10.6, 15);
  x.lineTo(M - 10.6, 15);
  x.fill();
  if (!dead) {
    x.fillStyle = "#0D3A62";
    x.beginPath();
    x.arc(M + 0.75, 11, 3.6, Math.PI, 0);
    x.fill();
    box(M - 2.85, 10.8, 7.2, 4, "#0D3A62");
    box(M - 1.5, 9, 1.5, 1.5, "#6AF0B0");
    box(M + 1.5, 9, 1.5, 1.5, "#6AF0B0");
    box(M - 7.5, 4.5, 3, 1.5, "rgba(255,255,255,.95)");
    box(M - 9, 6, 1.5, 3, "rgba(255,255,255,.95)");
  }
  // Saucer hull.
  oval(20, 21.1, 6.7, "#4E2E06");
  oval(19.1, 20.9, 6.2, dead ? fade(13, 25, [0, "#8E7A4A"], [0.45, "#5E4C26"], [1, "#2A200E"]) : fade(13, 25, [0, "#FFFBE0"], [0.24, "#FFE97A"], [0.5, "#FFC92E"], [0.74, "#D58812"], [1, "#7E4608"]));
  oval(15.6, 15.2, 2.6, dead ? "#4E4022" : "#AD6E0C");
  oval(15.1, 14.2, 1.9, dead ? "#75653A" : "#FFF2AE");
  for (const k of LIGHTS) {
    const y = 18.9 + 1.7 * (1 - (k / 21.8) ** 2);
    box(M + k - 0.75, y, 1.5, 1.5, dead ? "#3A1822" : "#FF2E52");
    if (!dead) box(M + k - 0.75, y - 1.5, 1.5, 1.5, "#FFB0BE");
  }
}
const LIGHTS = [-17.25, -11.25, -5.25, 5.25, 11.25, 17.25] as const;
export const craftArt = (dead: boolean): ArtCanvas | null => pixelArt(`td-craft:${dead}`, CRAFT_W, CRAFT_H, PX, (x) => craft(x, dead));

/** A leant craft's picture is `LEAN_N` across at half an art pixel, the craft's centre in its middle. */
const LEAN_Q = PX / 2;
const LEAN_N = 80;
const leans = new Map<string, ArtCanvas | null>();
/** The pixels round a cell's middle, [across, down]: those within 1.6 px of its box, and the 4 x 4 inside it. */
const NEAR: [number, number][] = [];
const INSIDE: [number, number][] = [];
for (let j = -5; j < 5; j++) {
  for (let i = -5; i < 5; i++) {
    const d = Math.hypot(...[i, j].map((n) => Math.max(0, Math.abs((n + 0.5) * LEAN_Q) - TD_ART / 2)));
    if (d <= 1.6) NEAR.push([i, j]);
    if (d === 0) INSIDE.push([i, j]);
  }
}
/** The level craft's own pixels, read once. */
const flats = new Map<boolean, Uint8ClampedArray | null>();
function flat(dead: boolean, from: ArtCanvas): Uint8ClampedArray | null {
  const had = flats.get(dead);
  if (had !== undefined) return had;
  const src = artContext(from) as Ctx | null;
  const px = src && typeof src.getImageData === "function" ? src.getImageData(0, 0, from.width, from.height).data : null;
  flats.set(dead, px);
  return px;
}
/**
 * The craft leaning `q` quarter degrees. The sim turns it cell by cell, so a plainly turned picture would stand up to
 * 3 px off what collides: nothing further than 1.6 px from the sim's own cells is kept, and a cell the picture
 * leaves bare is filled in with the hull next to it.
 */
export function craftLeaning(q: number, dead: boolean): ArtCanvas | null {
  // A slow phone paints one picture a degree, a fifth of a px out at the feet.
  const step = arcadeReducedEffects() ? 4 : 1;
  const at = Math.max(-TD_MAX_Q, Math.min(TD_MAX_Q, Math.round(q / step) * step));
  return keep(leans, 2 * (TD_MAX_Q * 2 + 1), `${at}:${dead}`, () => {
    const from = craftArt(dead);
    const S = from && flat(dead, from);
    const art = artCanvas(LEAN_N, LEAN_N);
    const c = art && (artContext(art) as Ctx | null);
    if (!from || !S || !art || !c) return from;
    const wide = from.width;
    const tall = from.height;
    const im = c.createImageData(LEAN_N, LEAN_N);
    const D = im.data;
    const sin = Math.sin(((at / 4) * Math.PI) / 180);
    const cos = Math.cos(((at / 4) * Math.PI) / 180);
    const place = (i: number) => (i + 0.5 - LEAN_N / 2) * LEAN_Q;
    /** The source's pixel at (x, y) from the craft's centre, before it leant; -1 where there is none. */
    const pick = (x: number, y: number): number => {
      const i = Math.floor(((cos * x + sin * y + CRAFT_W / 2) * wide) / CRAFT_W);
      const j = Math.floor(((-sin * x + cos * y + CRAFT_H / 2) * tall) / CRAFT_H);
      if (i < 0 || j < 0 || i >= wide || j >= tall) return -1;
      const o = (j * wide + i) * 4;
      return S[o + 3]! > 110 ? o : -1;
    };
    /** The hull nearest to a bare pixel, and how many steps off it is. */
    const beside = (x: number, y: number): { o: number; r: number } => {
      for (let r = 1; r <= 5; r++) {
        for (let a = 0; a < 8; a++) {
          const o = pick(x + Math.cos((a * TAU) / 8) * r * LEAN_Q, y + Math.sin((a * TAU) / 8) * r * LEAN_Q);
          if (o >= 0) return { o, r };
        }
      }
      return { o: -1, r: 6 };
    };
    const put = (k: number, o: number) => {
      if (o < 0) return;
      D[k * 4] = S[o]!;
      D[k * 4 + 1] = S[o + 1]!;
      D[k * 4 + 2] = S[o + 2]!;
      D[k * 4 + 3] = 255;
    };
    const seen = new Uint8Array(LEAN_N * LEAN_N);
    for (const cell of touchdownCraftGrid(at)) {
      // A cell is 4 of these pixels, so its middle stands on a corner between them.
      const i0 = ((cell.i - TD_GRID_R) * TD_ART) / LEAN_Q + LEAN_N / 2;
      const j0 = ((cell.j - TD_GRID_R) * TD_ART) / LEAN_Q + LEAN_N / 2;
      for (const [a, b] of NEAR) {
        const i = i0 + a;
        const j = j0 + b;
        if (i < 0 || j < 0 || i >= LEAN_N || j >= LEAN_N) continue;
        const k = j * LEAN_N + i;
        if (seen[k]) continue;
        seen[k] = 1;
        put(k, pick(place(i), place(j)));
      }
      const mine: [number, number][] = [];
      let gap = 0;
      for (const [a, b] of INSIDE) {
        const x = place(i0 + a);
        const y = place(j0 + b);
        if (pick(x, y) >= 0) continue;
        const { o, r } = beside(x, y);
        mine.push([(j0 + b) * LEAN_N + i0 + a, o]);
        gap = Math.max(gap, r);
      }
      if (gap > 2) for (const [k, o] of mine) put(k, o);
    }
    c.putImageData(im, 0, 0);
    return art;
  });
}

const FIRE = ["#FFFFFF", "#FFF3A8", "#FFC83A", "#FF7A2E", "#E23A7A"] as const;
/** The burn in hard squares, white at the nozzle, `L` long under it. */
function flame(ctx: Ctx, L: number, beat: number): void {
  const q = 2.25;
  const n = Math.round(L / q);
  const y0 = 13;
  glow(ctx, 0, y0 + L * 0.3, L * 0.95, "#FF9A2E", 0.6);
  for (let j = 0; j < n; j++) {
    const t = j / n;
    const w = Math.max(1, Math.round(lerp(4, 1, t) + ((j + beat) % 3 === 0 ? 0.8 : 0)));
    const at = Math.min(4, Math.floor(t * 5 + hash(j, beat, 5) * 0.7));
    ctx.fillStyle = FIRE[at]!;
    ctx.fillRect((-w * q) / 2, y0 + j * q, w * q, q + 0.1);
    if (w <= 2) continue;
    ctx.fillStyle = FIRE[Math.min(4, Math.floor(t * 5) + 1)]!;
    ctx.fillRect((-w * q) / 2, y0 + j * q, q, q + 0.1);
    ctx.fillRect((w * q) / 2 - q, y0 + j * q, q, q + 0.1);
  }
}
/** The craft with its centre at (x, y), leaning `q` quarter degrees: its picture stands in the sim's own cells. */
export function drawCraft(ctx: Ctx, x: number, y: number, q: number, { burn = 0, beat = 0, dead = false, a = 1 }: { burn?: number; beat?: number; dead?: boolean; a?: number } = {}): void {
  const art = craftLeaning(q, dead);
  if (!art || a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  if (!dead) glow(ctx, x, y, 56, "#FFC24A", 0.42);
  ctx.translate(x, y);
  const turn = ((q / 4) * Math.PI) / 180;
  ctx.rotate(turn);
  if (burn > 0) flame(ctx, 44 * burn, beat);
  ctx.rotate(-turn);
  ctx.imageSmoothingEnabled = false;
  const half = (LEAN_N * LEAN_Q) / 2;
  ctx.drawImage(art, -half, -half, half * 2, half * 2);
  ctx.imageSmoothingEnabled = true;
  if (!dead) {
    ctx.rotate(turn);
    glow(ctx, -4, -10, 15, "#9BEBFF", 0.55);
    for (const k of LIGHTS) glow(ctx, k, 0.8, 5.4, "#FF2E52", 0.8);
  }
  ctx.restore();
}

/* ── the broken lander: large pieces cut out of its own picture, with a thick torn edge ── */
const CUT = {
  dome: [[16.4, 15], [17.5, 9.6], [20.7, 4.9], [25.4, 1.7], [31, 0.6], [36.6, 1.7], [41.3, 4.9], [44.5, 9.6], [45.6, 15], [45.6, 19], [39, 22], [34, 18], [27, 23], [21, 19], [16.4, 21]],
  left: [[0, 17], [22, 17], [27, 22], [24, 27], [29, 31], [25, 36], [0, 36]],
  right: [[62, 17], [38, 17], [32, 21], [36, 27], [30, 32], [36, 36], [62, 36]],
  noz: [[20, 32], [42, 32], [43, 45], [19, 45]],
  leg: [[-5, -20], [4, -20], [7, 8], [15, 11], [15, 18], [-10, 18], [-10, 11], [-3, 8]],
} as const;
export type Piece = keyof typeof CUT;
const DARK: Record<Piece, string> = { dome: "#0B2E50", left: "#5A3006", right: "#5A3006", noz: "#171A38", leg: "#262B52" };
const PIECE = 48;
const pieceArt = (k: Piece): ArtCanvas | null =>
  pixelArt(`td-piece:${k}`, PIECE, PIECE, 1, (c) => {
    const s = CRAFT_W / 62;
    const pts = CUT[k];
    const mx = k === "leg" ? 2 : pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const my = k === "leg" ? 0 : pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const path = (dx: number, dy: number) => {
      c.beginPath();
      pts.forEach(([a, b], i) => (i ? c.lineTo((a - mx) * s + dx, (b - my) * s + dy) : c.moveTo((a - mx) * s + dx, (b - my) * s + dy)));
      c.closePath();
    };
    c.translate(PIECE / 2, PIECE / 2);
    c.fillStyle = "#FFE0A0";
    path(-1, -1);
    c.fill();
    c.fillStyle = DARK[k];
    for (let i = 5; i > 0; i--) {
      path(i * 0.35, i);
      c.fill();
    }
    path(0, 0);
    c.save();
    c.clip();
    if (k === "leg") {
      const g = c.createLinearGradient(0, -15, 0, 14);
      ["#FFFFFF", "#B9C2E8", "#767DA6"].forEach((q, i) => g.addColorStop(i / 2, q));
      c.fillStyle = g;
      c.fillRect(-20, -20, 40, 40);
    } else {
      c.fillStyle = k === "dome" ? "#3FC2F6" : k === "noz" ? "#59608A" : "#FFC92E";
      c.fillRect(-24, -24, 48, 48);
      c.translate(-mx * s, -my * s);
      craft(c, false);
    }
    c.restore();
  });
export function drawPiece(ctx: Ctx, k: Piece, x: number, y: number, turn: number, s = 1, a = 1): void {
  const art = pieceArt(k);
  if (!art || a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  glow(ctx, 0, 0, 28 * s, "#FF9A3C", 0.35);
  ctx.rotate(turn);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, (-PIECE * s) / 2, (-PIECE * s) / 2, PIECE * s, PIECE * s);
  ctx.restore();
}
/** The fireball in square steps, `r` across its heart. */
export function drawBlast(ctx: Ctx, x: number, y: number, r: number, a: number): void {
  if (a <= 0.01 || r <= 0) return;
  const R0 = 26;
  const N0 = R0 * 3;
  const art = sheet("td-blast", N0, N0, 1, (c) => {
    const q = rng(5);
    c.translate(N0 / 2, N0 / 2);
    for (let i = 0; i < 26; i++) {
      const t = q() * TAU;
      const d = R0 * Math.sqrt(q()) * 0.85;
      const R = R0 * (0.32 + 0.34 * q());
      const px = Math.cos(t) * d;
      const py = Math.sin(t) * d * 0.86 - R0 * 0.1;
      const g = c.createRadialGradient(px - R * 0.2, py - R * 0.3, 0, px, py, R);
      const col = ramp(["#FFF6CF", "#FFD24A", "#FF8A2A", "#E03A2A"], d / R0 + 0.1);
      g.addColorStop(0, css(mix(col, "#FFFFFF", 0.35)));
      g.addColorStop(0.55, css(col, 0.75));
      g.addColorStop(1, css(mix(col, "#5A1020", 0.6), 0));
      c.fillStyle = g;
      c.fillRect(px - R, py - R, R * 2, R * 2);
    }
    glow(c, 0, 0, R0 * 0.95, "#FFFFFF", 1);
  });
  glow(ctx, x, y, r * 2.4, "#FF6A1E", 0.7 * a);
  if (!art) return;
  const was = ctx.globalAlpha;
  const w = (N0 * r) / R0;
  ctx.globalAlpha = was * Math.min(1, a);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, x - w / 2, y - w / 2, w, w);
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = was;
}

/* ───────────────────────── the cockpit: dials, pad lights, fuel, keys ───────────────────────── */

const STEEL = ["#231E48", "#4A4386", "#7F77BC", "#BDB6E8", "#F4F1FF"];
const INK = "#0A0620";
const R1 = (x: Ctx, a: number, b: number, w: number, h: number, q: string | Rgb) => {
  x.fillStyle = css(q);
  x.fillRect(a, b, w, h);
};
type Tone = (v: number, i: number, j: number) => string;
function icon(x: Ctx, rows: readonly string[], a: number, b: number, tone: Tone, edge = INK): void {
  const on = (i: number, j: number) => (rows[j]?.[i] ?? "0") > "0";
  rows.forEach((r, j) => [...r].forEach((_, i) => on(i, j) && R1(x, a + i - 1, b + j - 1, 3, 3, edge)));
  rows.forEach((r, j) => [...r].forEach((v, i) => v > "0" && R1(x, a + i, b + j, 1, 1, tone(+v, i, j))));
}
/** A dial: 41 art px, 61.5 world px. */
export const DIAL = 41;
export type DialKind = "down" | "side" | "tilt";
const MARK: Record<DialKind, readonly string[]> = {
  down: ["00001110000", "00001110000", "00001110000", "00001110000", "11111111111", "01111111110", "00111111100", "00011111000", "00001110000", "00000100000"],
  side: ["00001000000010000", "00011000000011000", "00111000000011100", "01111111111111110", "11111111111111111", "11111111111111111", "01111111111111110", "00111000000011100", "00011000000011000", "00001000000010000"],
  tilt: ["0000111110000", "0011111111100", "0111100011110", "1111000001110", "1110000001110", "1110000111111", "1110000111111", "0000000011110", "0000000001100", "0000000001100"],
};
type Zone = readonly [number, number, string];
/** Where each dial turns from safe to careful to a crash, along its arc. */
export const DIAL_ZONES: Record<DialKind, readonly Zone[]> = {
  down: [[0, 0.5, GREEN], [0.5, 0.75, AMBER], [0.75, 1, RED]],
  side: [[0, 0.2, RED], [0.2, 0.36, AMBER], [0.36, 0.64, GREEN], [0.64, 0.8, AMBER], [0.8, 1, RED]],
  tilt: [[0, 0.2, RED], [0.2, 0.36, AMBER], [0.36, 0.64, GREEN], [0.64, 0.8, AMBER], [0.8, 1, RED]],
};
const A0 = Math.PI * 0.86;
const A1 = Math.PI * 2.14;
const needles = new Map<string, ArtCanvas | null>();
/** Needle places along the arc a picture is kept for. */
const STOPS = 60;
export function dialArt(kind: DialKind, at: number): ArtCanvas | null {
  const stop = Math.round(clamp(at) * STOPS);
  return keep(needles, 240, `${kind}:${stop}`, () => {
    const face = sheet(`td-dial:${kind}`, DIAL, DIAL, 1, (x) => dialFace(x, kind));
    const art = artCanvas(DIAL, DIAL);
    const x = art && (artContext(art) as Ctx | null);
    if (!face || !art || !x) return null;
    x.drawImage(face, 0, 0);
    const q = lerp(A0, A1, stop / STOPS);
    const step: [number, number][] = [];
    for (let k = 0; k <= 13; k += 0.4) step.push([Math.round(DIAL / 2 - 0.5 + Math.cos(q) * k), Math.round(DIAL / 2 - 2 + Math.sin(q) * k)]);
    for (const [a, b] of step) R1(x, a - 1, b - 1, 3, 3, INK);
    const steep = Math.abs(Math.sin(q)) > 0.7;
    for (const [a, b] of step) R1(x, a, b, steep ? 2 : 1, steep ? 1 : 2, "#FFFFFF");
    const M = MARK[kind];
    icon(x, M, Math.round((DIAL - M[0]!.length) / 2), 26, () => "#E4DEFF");
    R1(x, 18, 17, 5, 4, INK);
    R1(x, 19, 17, 3, 3, GOLD);
    return art;
  });
}
function dialFace(x: Ctx, kind: DialKind): void {
  const m = DIAL / 2;
  for (let j = 0; j < DIAL; j++) {
    for (let i = 0; i < DIAL; i++) {
      const u = i + 0.5 - m;
      const w = j + 0.5 - m;
      const d = m - Math.hypot(u, w);
      if (d < 0) continue;
      if (d < 1) {
        R1(x, i, j, 1, 1, INK);
        continue;
      }
      if (d < 2.6) {
        R1(x, i, j, 1, 1, ramp(STEEL, Math.round(clamp(0.5 - ((u + w * 1.4) / m) * 0.36) * 5) / 5));
        continue;
      }
      R1(x, i, j, 1, 1, d < 3.6 ? INK : w < -4 ? "#1A1346" : "#120C34");
      if (d < 4 || d > 8) continue;
      let q = Math.atan2(w, u);
      if (q < Math.PI * 0.5) q += TAU;
      const k = (q - A0) / (A1 - A0);
      const z = DIAL_ZONES[kind].find(([a, b]) => k >= a + 0.012 && k <= b - 0.012);
      if (z) R1(x, i, j, 1, 1, d < 5 ? mix(z[2], "#FFFFFF", 0.45) : d > 7 ? mix(INK, z[2], 0.62) : z[2]);
    }
  }
}
/** One pad's square light: landed, the one to land on now, or still to come. */
export const lampArt = (state: "done" | "now" | "next"): ArtCanvas | null =>
  sheet(`td-lamp:${state}`, 12, 12, 1, (c) => {
    const ring = state === "done" ? "#C8FFD6" : state === "now" ? "#FFFFFF" : "#6A62A0";
    R1(c, 1, 0, 10, 12, ring);
    R1(c, 0, 1, 12, 10, ring);
    R1(c, 1, 1, 10, 10, "#0A0626");
    if (state !== "done") return;
    R1(c, 2, 2, 8, 8, "#4BE88A");
    R1(c, 2, 2, 4, 2, "#D8FFE4");
  });

/* ── the keys: a square-shouldered key in a riveted steel surround, its cap lit from inside; pressed it sits lower ── */
function keyArt(name: string, n: number, cap: readonly string[], draw: (x: Ctx, o: number) => void, down: boolean): ArtCanvas | null {
  return sheet(`td-key:${name}:${down}`, n, n, 1, (x) => {
    const m = n / 2;
    const o = down ? 1 : 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const at = (e: number, dy = 0) => (Math.abs(i + 0.5 - m) / (m - e)) ** 3.6 + (Math.abs(j + 0.5 - m - dy) / (m - e)) ** 3.6 <= 1;
        if (!at(0)) continue;
        const l = clamp(0.5 - ((i + j * 1.4 - m * 2.4) / m) * 0.36);
        if (!at(1)) R1(x, i, j, 1, 1, INK);
        else if (!at(4)) R1(x, i, j, 1, 1, ramp(STEEL, Math.round(l * 5) / 5));
        else if (!at(5.4)) R1(x, i, j, 1, 1, INK);
        else {
          const top = !at(6.6, o + 0.6) && j < m;
          const k = clamp(0.66 - ((j - o) / n) * 0.62 + (down ? 0.14 : 0) + (top ? 0.4 : 0));
          R1(x, i, j, 1, 1, j > n - 9 + o && !at(7.4) ? cap[0]! : ramp(cap, Math.round(k * 5) / 5));
        }
      }
    }
    for (const a of [4, n - 6]) {
      for (const b of [4, n - 6]) {
        R1(x, a, b, 2, 2, "#2A2450");
        R1(x, a, b, 1, 1, "#FFFFFF");
      }
    }
    draw(x, o);
  });
}
const VIOLET = ["#140C34", "#261A5C", "#3C2C88", "#5A46B8", "#8E7CEC"];
const VIOLET_ON = ["#1E1250", "#3A2A84", "#5644B4", "#7C68DC", "#B4A6FF"];
const EMBER = ["#22081C", "#400F26", "#64202E", "#8E3230", "#E07A44"];
const EMBER_ON = ["#2C0A1E", "#54142A", "#7E2230", "#B23C30", "#FFA050"];
const TURN = ["0000001111110000000", "0000111111111100000", "0001111111111110000", "0011111000011111000", "0011110000001111000", "0111100000000111100", "0111100000000111100", "0111100000000111100", "0111100000111111111", "0111100000011111110", "0000000000001111100", "0000000000000111000", "0000000000000010000"];
const TURN_BACK = TURN.map((r) => [...r].reverse().join(""));
const FLAME = ["00000000100000000", "00000000110000000", "00000001110000000", "00000001111000000", "00000011111000000", "00000011111100100", "00100111121100100", "00100111122101100", "01101111222111100", "01111112222211110", "01111122222211110", "11111222232221111", "11111222333222111", "11112222333222111", "11112223333322111", "11112223333322111", "01111223333321110", "01111222333221110", "00111122232211100", "00011112222111000", "00000111111100000"];
/** The keys' sizes, art px. */
export const TURN_KEY = 41;
export const BURN_KEY = 48;
export const turnKey = (right: boolean, down: boolean): ArtCanvas | null =>
  keyArt(right ? "right" : "left", TURN_KEY, down ? VIOLET_ON : VIOLET, (x, o) => icon(x, right ? TURN : TURN_BACK, 11, 14 + o, (_, _i, j) => (j < 2 ? "#FFFFFF" : j < 8 ? "#EDE8FF" : "#C9BEFF")), down);
export const burnKey = (down: boolean): ArtCanvas | null =>
  keyArt("burn", BURN_KEY, down ? EMBER_ON : EMBER, (x, o) => icon(x, FLAME, 15, 13 + o, (v, _i, j) => (v === 1 ? (j < 9 ? "#FF6A34" : "#F0402A") : v === 2 ? "#FFB52E" : "#FFFBD8"), "#2A0A14"), down);

/* ───────────────────────── the finishes' own marks ───────────────────────── */

/** A pad's beacon: one bright square star at (x, top), the squares it leaves stepping back down to (x0, y) behind it. */
export function drawBeacon(ctx: Ctx, x0: number, y: number, x: number, top: number, a = 1, size = 1): void {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  // A solid gold column from the deck to the star, stepped in pixels: its light, its body, its white core.
  const n = Math.max(1, Math.round((y - top) / 6));
  for (const [w, col, k] of [[19, "#FF9A2A", 0.2], [11, "#FFB52E", 0.42], [6, "#FFE07A", 0.95], [3, "#FFFDF0", 1]] as const) {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      ctx.fillStyle = css(col, k * (1 - 0.45 * t));
      ctx.fillRect(Math.round((lerp(x, x0, t) - w / 2) / 1.5) * 1.5, lerp(top, y, t), w, (y - top) / n + 0.5);
    }
  }
  glow(ctx, x, top, 92 * size, "#FFB52E", 1);
  const g = 6.5 * size;
  for (const [u, w, k] of BEACON) {
    ctx.fillStyle = css(k === 1 ? "#FFFFFF" : "#FFE07A", k);
    ctx.fillRect(x + (u - 0.5) * g, top + (w - 0.5) * g, g, g);
  }
  ctx.restore();
}
/** A bright heart, its arms going out in squares. */
const BEACON = [[0, 0, 1], ...[[1, 1], [2, 0.9], [3, 0.6], [4, 0.3]].flatMap(([d, k]) => [[d, 0, k], [-d!, 0, k], [0, d, k], [0, -d!, k]])] as [number, number, number][];
const RINGS = { cyan: ["#1E8AC8", "#58E8FF"], gold: ["#C8781E", "#FFE07A"], red: ["#8E1E3A", "#FF7A6A"], green: ["#1E8A5A", "#7CFFB0"] } as const;
/** A flat ring of light in pixels, `r` wide. */
export function drawRing(ctx: Ctx, x: number, y: number, r: number, a: number, tone: keyof typeof RINGS = "cyan"): void {
  if (a <= 0.01) return;
  const R = Math.max(12, Math.round(r / 6) * 6);
  const w = R * 2 + 12;
  const h = R * 0.56 + 12;
  const art = pixelArt(`td-ring:${R}:${tone}`, w, h, PX, (c) => {
    for (const [col, lw] of [[RINGS[tone][0], 4.6], [RINGS[tone][1], 2.4]] as const) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      c.ellipse(w / 2, h / 2, R, R * 0.25, 0, 0, TAU);
      c.stroke();
    }
  });
  if (!art) return;
  const was = ctx.globalAlpha;
  glow(ctx, x, y, R * 1.25, RINGS[tone][1], 0.24 * a, 0.36);
  ctx.globalAlpha = was * a;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, x - w / 2, y - h / 2, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = was;
}
/** A run of wind: squares, brighter at the front, `cells` art px long. */
export function drawGust(ctx: Ctx, x: number, y: number, cells: number, dir: number, a: number): void {
  const n = Math.max(8, Math.round(cells / 6) * 6);
  const art = sheet(`td-gust:${n}`, n, 2, 1, (c) => {
    for (let j = 0; j < n; j++) {
      c.fillStyle = css("#FFD6EE", 0.06 + 0.5 * (j / n));
      c.fillRect(j, j > n * 0.6 ? 0 : 1, 1, 1);
    }
  });
  if (!art || a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, a);
  ctx.translate(Math.round(x / PX) * PX, Math.round(y / PX) * PX);
  ctx.scale(dir < 0 ? -1 : 1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, 0, 0, n * PX, 2 * PX);
  ctx.restore();
}
