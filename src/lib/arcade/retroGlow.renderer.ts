/**
 * The Retro look's drawing kit (the December 2026 looks build, Retro part A: Hover, Breaker, Meteor, Blockzone, Gold Rush,
 * Touchdown): soft additive light, neon strokes, square stars and sparks, pixel marks and sprites, and the slim RUN BANKED
 * marquee their signed pictures share. Ported from the signed mockups' own source.
 *
 * Every soft shape is a small cached sheet drawn again and again (never a live blur, and no `ctx.filter`, which iPhones do
 * not have), so a frame costs image copies. Display only: never imported by a sim, a grader or the server.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { lightRails } from "./marqueeLights.renderer";
import { reducedMotion } from "./art.renderer";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { RETRO_FONT } from "./retro.renderer";

export type Ctx = CanvasRenderingContext2D;
export type Rgb = readonly [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number): number => 1 - (1 - clamp(t)) ** 3;
export const easeIn = (t: number): number => clamp(t) ** 2;

/* ── colour ── */
const parsed = new Map<string, Rgb>();
export function rgb(c: string | Rgb): Rgb {
  if (typeof c !== "string") return c;
  let v = parsed.get(c);
  if (!v) parsed.set(c, (v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]));
  return v;
}
export function mix(a: string | Rgb, b: string | Rgb, t: number): Rgb {
  const p = rgb(a);
  const q = rgb(b);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
}
export function css(c: string | Rgb, a = 1): string {
  const v = rgb(c);
  return `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a < 0.001 ? 0 : a})`;
}
/** A colour along evenly spaced stops, `t` 0 to 1. */
export function ramp(stops: readonly (string | Rgb)[], t: number): Rgb {
  const at = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(at));
  return mix(stops[i]!, stops[i + 1]!, at - i);
}

/* ── repeatable noise (never Math.random: a picture is the same on every phone) ── */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x: number, y: number, s = 0): number {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519 | 0)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function noise(seed: number): (x: number, y: number) => number {
  return (x, y) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash(i, j, seed);
    const b = hash(i + 1, j, seed);
    const c = hash(i, j + 1, seed);
    const d = hash(i + 1, j + 1, seed);
    return a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy;
  };
}
export function fbm(seed: number, oct = 4): (x: number, y: number) => number {
  const n = noise(seed);
  return (x, y) => {
    let v = 0;
    let a = 0.5;
    let f = 1;
    let t = 0;
    for (let i = 0; i < oct; i++) {
      v += a * n(x * f + i * 17, y * f + i * 31);
      t += a;
      a *= 0.5;
      f *= 2.03;
    }
    return v / t;
  };
}

/* ── cached sheets ── */
const sheets = new Map<string, ArtCanvas | null>();
const SHEETS_KEPT = 220;
/**
 * A picture `w` × `h` units, painted once at `ratio` pixels a unit and kept under `key` (which must name everything it
 * depends on; the ratio is added). Null where no offscreen canvas exists: callers then skip it or paint directly.
 */
export function sheet(key: string, w: number, h: number, ratio: number, paint: (c: Ctx, w: number, h: number) => void): ArtCanvas | null {
  const r = Math.max(0.05, Math.round(ratio * 100) / 100);
  const id = `${key}@${r}`;
  const hit = sheets.get(id);
  if (hit !== undefined) return hit;
  const layer = artCanvas(Math.max(1, Math.ceil(w * r)), Math.max(1, Math.ceil(h * r)));
  const c = layer && (artContext(layer) as Ctx | null);
  if (layer && c) {
    c.scale(r, r);
    paint(c, w, h);
  }
  if (sheets.size >= SHEETS_KEPT) sheets.clear();
  const made = c ? layer : null;
  sheets.set(id, made);
  return made;
}
/** Screen pixels a unit in the context's transform now (1 where it has none). */
export function pixelsPerUnit(ctx: Ctx): number {
  if (typeof ctx.getTransform !== "function") return 1;
  const t = ctx.getTransform();
  return Math.max(0.05, Math.hypot(t.a, t.b)) || 1;
}

/* ── light ── */
const GLOW_PX = 96;
function glowSheet(col: string | Rgb): ArtCanvas | null {
  const v = rgb(col);
  const key = `glow:${v[0] | 0},${v[1] | 0},${v[2] | 0}`;
  return sheet(key, GLOW_PX, GLOW_PX, 1, (c) => {
    const r = GLOW_PX / 2;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    for (const [s, k] of [[0, 1], [0.12, 0.72], [0.28, 0.4], [0.5, 0.16], [0.75, 0.04], [1, 0]] as const) g.addColorStop(s, css(v, k));
    c.fillStyle = g;
    c.fillRect(0, 0, GLOW_PX, GLOW_PX);
  });
}
/** Soft additive light, `r` wide; `sq` squashes it. */
export function glow(ctx: Ctx, x: number, y: number, r: number, col: string | Rgb, a = 1, sq = 1): void {
  if (a <= 0.004 || r <= 0) return;
  const s = glowSheet(col);
  if (!s) return;
  const was = ctx.globalAlpha;
  const mode = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";
  for (let left = a; left > 0.004; left -= 1) {
    ctx.globalAlpha = was * Math.min(1, left);
    ctx.drawImage(s, x - r, y - r * sq, r * 2, r * 2 * sq);
  }
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = was;
}
export interface NeonLook {
  core?: string | null;
  a?: number;
  bloom?: number;
  cap?: CanvasLineCap;
}
/** A neon stroke: wide bloom, the colour, a white-hot core. */
export function neon(ctx: Ctx, path: (c: Ctx) => void, col: string | Rgb, w = 3, { core = "#FFFFFF", a = 1, bloom = 1, cap = "round" }: NeonLook = {}): void {
  if (a <= 0.004) return;
  ctx.save();
  ctx.lineCap = cap;
  ctx.lineJoin = "round";
  ctx.beginPath();
  path(ctx);
  ctx.globalCompositeOperation = "lighter";
  for (const [k, al] of arcadeReducedEffects() ? NEON_LIGHT : NEON_FULL) {
    ctx.strokeStyle = css(col, al * a * bloom);
    ctx.lineWidth = w * k;
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = css(col, a);
  ctx.lineWidth = w;
  ctx.stroke();
  if (core) {
    ctx.strokeStyle = css(core, 0.9 * a);
    ctx.lineWidth = w * 0.38;
    ctx.stroke();
  }
  ctx.restore();
}
const NEON_FULL = [[6, 0.07], [3.6, 0.13], [2.1, 0.26]] as const;
const NEON_LIGHT = [[2.6, 0.24]] as const;
/** A ring of light. */
export function shock(ctx: Ctx, x: number, y: number, r: number, col: string | Rgb, w = 3, a = 1, sq = 1): void {
  if (r <= 0) return;
  neon(ctx, (c) => c.ellipse(x, y, r, r * sq, 0, 0, TAU), col, w, { a });
}
/** A point of light with long rays, four of them, or eight with the short diagonals. */
export function starburst(ctx: Ctx, x: number, y: number, r: number, a = 1, halo: string | Rgb = "#FFFFFF"): void {
  if (a <= 0.004 || r <= 0) return;
  glow(ctx, x, y, r * 0.95, halo, 0.9 * a);
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = "#FFFFFF";
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const q = (i * Math.PI) / 8;
    const d = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.4 : r * 0.085;
    if (i) ctx.lineTo(Math.cos(q) * d, Math.sin(q) * d);
    else ctx.moveTo(d, 0);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  glow(ctx, x, y, r * 0.3, "#FFFFFF", a);
}
/**
 * The bright parts of a finished still picture blurred and added back, as the signed pictures were bloomed: only ever run
 * once on a cached sheet, never on a live frame.
 */
export function bakeBloom(ctx: Ctx, a = 0.5): void {
  const from = ctx.canvas as unknown as ArtCanvas;
  const small = artCanvas(Math.max(1, Math.ceil(from.width / 4)), Math.max(1, Math.ceil(from.height / 4)));
  const s = small && (artContext(small) as Ctx | null);
  const tiny = artCanvas(Math.max(1, Math.ceil(from.width / 16)), Math.max(1, Math.ceil(from.height / 16)));
  const t = tiny && (artContext(tiny) as Ctx | null);
  if (!small || !s || !tiny || !t) return;
  s.drawImage(from, 0, 0, small.width, small.height);
  // Its own colours multiplied into it: the dark goes darker, the bright stays.
  s.globalCompositeOperation = "multiply";
  s.drawImage(from, 0, 0, small.width, small.height);
  t.drawImage(small, 0, 0, tiny.width, tiny.height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = a * 0.5;
  ctx.drawImage(small, 0, 0, from.width, from.height);
  ctx.globalAlpha = a * 0.6;
  ctx.drawImage(tiny, 0, 0, from.width, from.height);
  ctx.restore();
}

/* ── square stars, sparks, marks and smoke ── */
/** Square stars on a grid of `q` units; the bright few are small crosses. A painter for a cached sheet. */
export function paintStars(c: Ctx, W: number, H: number, n: number, seed: number, { tones = ["#FFFFFF", "#BFD8FF", "#FFE3B8", "#D9BCFF"], q = 1.5, a = 1, big = 0.05 } = {}): void {
  const r = rng(seed);
  const s = (v: number) => Math.round(v / q) * q;
  for (let i = 0; i < n; i++) {
    const x = s(r() * W);
    const y = s(r() * H);
    const m = r();
    const col = tones[Math.floor(r() * tones.length)]!;
    const al = a * (0.35 + 0.6 * r());
    if (m > 1 - big) {
      glow(c, x + q / 2, y + q / 2, q * 7, col, 0.6 * a);
      c.fillStyle = css(col, al * 0.45);
      for (const [u, v] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) c.fillRect(x + u * q, y + v * q, q, q);
      c.fillStyle = css(col, al);
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) c.fillRect(x + u * q, y + v * q, q, q);
      c.fillStyle = css("#FFFFFF", a);
      c.fillRect(x, y, q, q);
    } else {
      c.fillStyle = css(col, al);
      const z = m > 0.7 ? q : q * 0.67;
      c.fillRect(x, y, z, z);
    }
  }
}
/** One chunky spark: a square, white-hot inside, stepping down to its own colour. */
export function spark(ctx: Ctx, x: number, y: number, s: number, col: string, a = 1): void {
  if (a <= 0.01) return;
  glow(ctx, x, y, s * 3.2, col, 0.75 * a);
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  ctx.fillStyle = css(mix(col, "#2A0608", 0.35));
  ctx.fillRect(x - s / 2 + 1, y - s / 2 + 1, s, s);
  ctx.fillStyle = col;
  ctx.fillRect(x - s / 2, y - s / 2, s, s);
  ctx.fillStyle = "#FFF8E0";
  ctx.fillRect(x - s / 2, y - s / 2, s * 0.6, s * 0.6);
  ctx.globalAlpha = was;
}
/** A mark from rows of 1s, `q` units a square, lit from above, in a dark edge. */
export function bits(ctx: Ctx, x: number, y: number, q: number, rows: readonly string[], col: string, { a = 1, lit = 0.55, edge = "#05030F" as string | null } = {}): void {
  if (a <= 0.004) return;
  const w = rows[0]!.length;
  const pad = q * 1.2;
  const W = w * q + pad * 2;
  const H = rows.length * q + pad * 2;
  const paint = (c: Ctx) => {
    const on = (i: number, j: number) => rows[j]?.[i] === "1";
    if (edge) {
      c.fillStyle = edge;
      rows.forEach((r, j) => [...r].forEach((b, i) => b === "1" && c.fillRect(pad + i * q - q * 0.6, pad + j * q - q * 0.6, q * 2.2, q * 2.2)));
    }
    rows.forEach((r, j) =>
      [...r].forEach((b, i) => {
        if (b !== "1") return;
        c.fillStyle = css(on(i, j - 1) ? (on(i, j + 1) ? mix(col, "#FFFFFF", lit * 0.35) : mix(col, "#05030F", 0.18)) : mix(col, "#FFFFFF", lit + 0.3));
        c.fillRect(pad + i * q, pad + j * q, q + 0.1, q + 0.1);
      }),
    );
  };
  const s = sheet(`bits:${rows.join("/")}:${q}:${col}:${lit}:${edge}`, W, H, pixelsPerUnit(ctx), paint);
  if (!s) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * a;
  ctx.drawImage(s, x - W / 2, y - H / 2, W, H);
  ctx.globalAlpha = was;
}
/**
 * Vector art `w` × `h` units brought down to art pixels of `q` units with a hard edge, then set back up crisp. `key` names
 * it, so it is only made once.
 */
export function pixelArt(key: string, w: number, h: number, q: number, draw: (c: Ctx) => void): ArtCanvas | null {
  return sheet(`px:${key}:${q}`, Math.round(w / q), Math.round(h / q), 1, (out, W, H) => {
    const ss = 6;
    const big = artCanvas(W * ss, H * ss);
    const c = big && (artContext(big) as Ctx | null);
    if (!c) return;
    c.scale(ss / q, ss / q);
    draw(c);
    const im = c.getImageData(0, 0, W * ss, H * ss).data;
    const to = out.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        for (let v = 0; v < ss; v++) {
          for (let u = 0; u < ss; u++) {
            const k = ((j * ss + v) * W * ss + i * ss + u) * 4;
            const al = im[k + 3]! / 255;
            r += im[k]! * al;
            g += im[k + 1]! * al;
            b += im[k + 2]! * al;
            a += al;
          }
        }
        if (a < 0.45 * ss * ss) continue;
        const k = (j * W + i) * 4;
        to.data[k] = r / a;
        to.data[k + 1] = g / a;
        to.data[k + 2] = b / a;
        to.data[k + 3] = 255;
      }
    }
    out.putImageData(to, 0, 0);
  });
}
/** Draws a small picture scaled up with hard pixels, centred on (x, y). */
export function crisp(ctx: Ctx, art: ArtCanvas | null, x: number, y: number, w: number, h: number): void {
  if (!art) return;
  const was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, x - w / 2, y - h / 2, w, h);
  ctx.imageSmoothingEnabled = was;
}
/** A puff of smoke in square steps, lit from the upper left; `warm` 0 (grey violet) to 1 (fire lit). Four shapes, by `seed`. */
export function puff(ctx: Ctx, x: number, y: number, r: number, a: number, warm = 0, seed = 0): void {
  if (a <= 0.01 || r <= 0) return;
  const w = Math.round(clamp(warm) * 4) / 4;
  const v = ((seed % 4) + 4) % 4;
  const R0 = 24;
  const n = 14;
  const q = 3;
  const s = sheet(`puff:${v}:${w}`, n * 2 + 1, n * 2 + 1, 1, (c) => {
    const z = rng(v * 7 + 13);
    const lobes = Array.from({ length: 7 }, (_, i): [number, number, number] => {
      const t = (i / 7) * TAU + z() * 0.7;
      const d = R0 * (0.42 + 0.34 * z());
      return [Math.cos(t) * d * 1.1, Math.sin(t) * d * 0.8, R0 * (0.32 + 0.24 * z())];
    });
    lobes.push([0, 0, R0 * 0.6]);
    lobes.sort((p, o) => p[1] - o[1]);
    for (let j = -n; j <= n; j++) {
      for (let i = -n; i <= n; i++) {
        let k = -1;
        for (const [p, o, R] of lobes) {
          const dx = i * q - p;
          const dy = j * q - o;
          if (Math.hypot(dx, dy) < R) k = clamp(0.52 - (dx * 0.4 + dy * 0.75) / (R * 1.5));
        }
        if (k < 0) continue;
        k = Math.round(k * 4) / 4;
        c.fillStyle = css(mix(mix("#2A2348", "#5A1E24", w), mix("#B4AED6", "#FFB45A", w), k));
        c.fillRect(i + n, j + n, 1, 1);
      }
    }
  });
  const d = ((n * 2 + 1) * q * r) / R0;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, a);
  crisp(ctx, s, x, y, d, d);
  ctx.globalAlpha = was;
}
/** A crackle of charge between two points, the same for the same seed. */
export function crackle(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, col = "#8FE8FF", w = 1.8, a = 1): void {
  const r = rng(seed);
  const mid = Array.from({ length: 5 }, (_, i) => [lerp(x0, x1, (i + 1) / 6) + (r() - 0.5) * 14, lerp(y0, y1, (i + 1) / 6) + (r() - 0.5) * 14] as const);
  neon(ctx, (c) => {
    c.moveTo(x0, y0);
    for (const [x, y] of mid) c.lineTo(x, y);
    c.lineTo(x1, y1);
  }, col, w, { a });
  glow(ctx, x1, y1, 16, col, 0.8 * a);
}

/* ── RUN BANKED ── */
export const BANKED_GOLD = "#FFD84A";
export const BANKED_RED = "#FF3B5C";
/**
 * RUN BANKED, the slim marquee of the signed Retro finishes: a dark band about 190 px wide centred on (x, y) that opens
 * from its middle, bulbs chasing along both edges, the words stamping in with one sweep of light. `age` is ms since it
 * began; under reduced motion it stands finished. `s` scales it (the picture's pixels at 390 wide).
 */
export function runBanked(ctx: Ctx, x: number, y: number, age: number, accent: string, s = 1): void {
  const still = reducedMotion();
  const t = still ? 10_000 : Math.max(0, age);
  const w = 190 * easeOut(t / 260);
  if (w < 3) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const h = 30;
  const l = -w / 2;
  ctx.fillStyle = "rgba(8,5,16,0.84)";
  ctx.fillRect(l, -h / 2, w, h);
  glow(ctx, 0, h / 2, w * 0.62, accent, 0.3, 0.24);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(l, -h / 2 - 1.5, w, 4);
  ctx.fillRect(l, h / 2 - 2.5, w, 4);
  ctx.globalAlpha = 1;
  ctx.fillRect(l, -h / 2, w, 1.4);
  ctx.fillRect(l, h / 2 - 1.4, w, 1.4);
  const step = still ? 0 : Math.floor(t / 90);
  for (let i = 0, bx = l + 3; bx < l + w - 2; i++, bx += 5) {
    const lit = (i + step) % 3 === 0;
    ctx.fillStyle = lit ? "#FFFFFF" : accent;
    ctx.globalAlpha = lit ? 1 : 0.5;
    ctx.fillRect(bx, -h / 2 - 3, 1.4, 1.4);
    ctx.fillRect(bx, h / 2 + 1.6, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  lightRails(ctx, 0, 0, w, h, t, accent, still);
  const said = t - 160;
  if (said > 0) {
    const pop = still ? 1 : 1 + 0.35 * (1 - easeOut(said / 200));
    ctx.globalAlpha = Math.min(1, said / 120);
    ctx.save();
    ctx.scale(pop, pop);
    ctx.font = `15px ${RETRO_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#140C06";
    for (const [dx, dy] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]] as const) ctx.fillText("RUN BANKED", dx, dy + 1);
    ctx.fillStyle = accent;
    ctx.fillText("RUN BANKED", 0, 1);
    ctx.restore();
    const sweep = (said - 200) / 500;
    if (!still && sweep > 0 && sweep < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(l, -h / 2, w, h);
      ctx.clip();
      glow(ctx, l + w * sweep, 0, 34, "#FFFFFF", 0.7, 1.4);
      ctx.restore();
    }
  }
  ctx.restore();
}
