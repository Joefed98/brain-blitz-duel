/**
 * The light, lightning, fire and smoke that One Bolt and Hit Me are drawn with (27 Dec 2026; display only): the signed
 * mockups' own strokes (docs/design/new-games-dec27/source/art2d.js), over sprites baked from their models. Everything is
 * drawn from a seed the caller gives, so a paused frame is one picture. Nothing here is read by a sim or the server.
 */
import { actionCanvas, actionGlow, actionImage, clamp01 } from "./actionArt";

type Ctx = CanvasRenderingContext2D;
export type Pts = readonly (readonly [number, number])[];

/** A small seeded generator for shapes (never a sim's). */
export function litRand(seed: number): () => number {
  let a = (seed * 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgb = new Map<string, string>();
export function litInk(hex: string, a: number): string {
  let c = rgb.get(hex);
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
    rgb.set(hex, c);
  }
  return `rgba(${c},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

/** Draws `f` as light (added to what is there). */
export function lit(c: Ctx, f: () => void): void {
  const was = c.globalCompositeOperation;
  c.globalCompositeOperation = "lighter";
  f();
  c.globalCompositeOperation = was;
}
export const litGlow = actionGlow;

function trace(c: Ctx, p: Pts): void {
  c.beginPath();
  p.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
}

/** A lit line: wide and faint, then narrower and brighter, then its white core. */
export function neon(c: Ctx, p: Pts, w: number, colour: string, k = 1, core = "#ffffff", low = false): void {
  c.lineCap = "round";
  c.lineJoin = "round";
  trace(c, p);
  for (const [m, a] of low ? ([[2.6, 0.3]] as const) : ([[9, 0.05], [5, 0.1], [2.6, 0.22], [1.5, 0.55]] as const)) {
    c.strokeStyle = litInk(colour, a * k);
    c.lineWidth = w * m;
    c.stroke();
  }
  c.strokeStyle = litInk(core, 0.92 * k);
  c.lineWidth = w * 0.55;
  c.stroke();
}

/** A jagged line from a to b, `rough` of its length either way, halved `n` times. */
export function boltPts(r: () => number, ax: number, ay: number, bx: number, by: number, rough = 0.22, n = 5): [number, number][] {
  let p: [number, number][] = [[ax, ay], [bx, by]];
  for (let q = 0; q < n; q++) {
    const o: [number, number][] = [p[0]!];
    for (let k = 1; k < p.length; k++) {
      const [u, v] = p[k - 1]!;
      const [s, t] = p[k]!;
      const m = (r() - 0.5) * rough * 2;
      o.push([(u + s) / 2 - (t - v) * m, (v + t) / 2 + (s - u) * m], p[k]!);
    }
    p = o;
  }
  return p;
}

/** A tail that grows from nothing at its far end to `w` at the head (the last point). */
export function tailLight(c: Ctx, p: Pts, w: number, colour: string, k = 1, low = false): void {
  const n = p.length;
  if (n < 2) return;
  // Square ends that meet: round ones lie over each other and show as beads in light that adds up.
  c.lineCap = "butt";
  c.lineJoin = "round";
  // In lengths of a few points: a stroke a point would be hundreds a frame.
  const step = Math.max(2, Math.ceil(n / 20));
  if (!low) {
    // Its glow: one stroke a layer, fading to the far end, so a bend has no seams.
    const [x0, y0] = p[0]!;
    const [x1, y1] = p[n - 1]!;
    c.beginPath();
    c.moveTo(x0, y0);
    for (let j = 1; j < n; j++) c.lineTo(p[j]![0], p[j]![1]);
    for (const [m, a] of [[3.4, 0.07], [1.7, 0.2]] as const) {
      const g = c.createLinearGradient(x0, y0, x1 + 0.01, y1);
      g.addColorStop(0, litInk(colour, 0));
      g.addColorStop(0.5, litInk(colour, a * k * 0.3));
      g.addColorStop(1, litInk(colour, a * k));
      c.strokeStyle = g;
      c.lineWidth = w * m;
      c.stroke();
    }
  }
  for (let q = 0; q < n - 1; q += step) {
    const to = Math.min(n - 1, q + step);
    const f = to / (n - 1);
    c.beginPath();
    c.moveTo(p[q]![0], p[q]![1]);
    for (let j = q + 1; j <= to; j++) c.lineTo(p[j]![0], p[j]![1]);
    const [m, a] = low ? [1.4, 0.4] : [0.8, 0.6];
    c.strokeStyle = litInk(colour, a * k * f * f);
    c.lineWidth = w * m * (0.25 + 0.75 * f);
    c.stroke();
  }
}

/** Sparks thrown out to R. */
export function sparkle(c: Ctx, r: () => number, x: number, y: number, n: number, R: number, colour: string, w = 1.6, k = 1): void {
  c.lineCap = "round";
  for (let q = 0; q < n; q++) {
    const t = r() * 6.283;
    const d = R * (0.15 + 0.85 * Math.sqrt(r()));
    const L = R * 0.06 + r() * R * 0.16;
    const cos = Math.cos(t);
    const sin = Math.sin(t);
    c.beginPath();
    c.moveTo(x + cos * d, y + sin * d);
    c.lineTo(x + cos * (d + L), y + sin * (d + L));
    c.strokeStyle = litInk(colour, (0.5 + r() * 0.5) * k);
    c.lineWidth = w * (0.4 + r());
    c.stroke();
  }
}

/** A lit ring. */
export function haloRing(c: Ctx, x: number, y: number, r: number, w: number, colour: string, k = 1): void {
  if (r <= 0) return;
  c.beginPath();
  c.arc(x, y, r, 0, 6.2832);
  for (const [m, a] of [[7, 0.06], [3.4, 0.14], [1.6, 0.4]] as const) {
    c.strokeStyle = litInk(colour, a * k);
    c.lineWidth = w * m;
    c.stroke();
  }
  c.strokeStyle = litInk("#ffffff", 0.9 * k);
  c.lineWidth = w * 0.6;
  c.stroke();
}

/** Soft smoke: a few cached puffs. */
let puff: HTMLCanvasElement | null | undefined;
export function smokePuff(c: Ctx, r: () => number, x: number, y: number, R: number, k = 0.5, n = 7): void {
  if (puff === undefined) {
    const m = actionCanvas(64, 64);
    if (m) {
      const g = m.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(14,13,20,.75)");
      g.addColorStop(1, "rgba(14,13,20,0)");
      m.ctx.fillStyle = g;
      m.ctx.fillRect(0, 0, 64, 64);
    }
    puff = m?.canvas ?? null;
  }
  if (!puff) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * k;
  for (let q = 0; q < n; q++) {
    const t = r() * 6.28;
    const d = R * 0.7 * r();
    const z = R * (0.4 + 0.5 * r());
    c.drawImage(puff, x + Math.cos(t) * d - z, y + Math.sin(t) * d - z, z * 2, z * 2);
  }
  c.globalAlpha = was;
}

/**
 * An explosion `p` of the way through (0 to 1): it bursts out in the first sixth, then its fire thins into smoke. `R` is the
 * fire's own radius at its height; `seed` picks the shape.
 */
export function blast(c: Ctx, x: number, y: number, R: number, p: number, seed: number, low = false): void {
  if (p <= 0 || p >= 1) return;
  const grow = 1 - Math.pow(1 - clamp01(p / 0.16), 3);
  const heat = 1 - clamp01((p - 0.22) / 0.6);
  const r = litRand(seed + 3);
  const at = R * (0.35 + 0.65 * grow) * (1 + p * 0.22);
  if (p > 0.2) smokePuff(c, r, x, y - p * 14, R * (0.8 + p * 0.5), 0.5 * (1 - clamp01((p - 0.55) / 0.45)), low ? 3 : 7);
  const img = actionImage("onebolt/fire");
  if (heat > 0) {
    litGlow(c, x, y, R * 2.3, "#ff8a2a", 0.6 * heat);
    if (img) {
      const was = c.globalAlpha;
      c.save();
      c.translate(x, y);
      c.rotate(seed * 1.7 + p * 0.5);
      c.globalAlpha = was * Math.min(1, heat * 1.6);
      c.drawImage(img, (seed % 4) * 256, 0, 256, 256, -at * 1.25, -at * 1.25, at * 2.5, at * 2.5);
      c.restore();
    }
    litGlow(c, x, y, R * 0.85, "#fff0c0", 0.85 * heat);
  }
  lit(c, () => sparkle(c, r, x, y, low ? 8 : Math.round(R * 0.7), R * (0.7 + 1.35 * Math.sqrt(p)), "#ffb050", 1.5, 1 - p));
}
