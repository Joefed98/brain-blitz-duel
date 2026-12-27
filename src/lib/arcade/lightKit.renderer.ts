/**
 * Light drawn on a 2D canvas (27 Dec 2026; display only), shared by Fragile and Bring It Down: glowing lines, lightning,
 * sparks and rings. Every shape comes from a seed handed in, so the same frame of the same run is the same picture.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { actionCanvas, actionGlow, actionHash } from "./actionArt";

export type Pt = readonly [number, number];
const TAU = Math.PI * 2;

export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a < 0 ? 0 : a > 1 ? 1 : a})`;
}

/** Runs `draw` adding light instead of covering. */
export function lit(ctx: CanvasRenderingContext2D, draw: () => void): void {
  const was = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "lighter";
  draw();
  ctx.globalCompositeOperation = was;
}

const tints = new Map<string, HTMLCanvasElement | null>();
/** A soft round of colour laid over the picture (not added to it): what glows on a pale ground, and a shadow in a dark colour. */
export function softTint(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, alpha: number): void {
  if (alpha <= 0.004 || r <= 0.5) return;
  let c = tints.get(colour);
  if (c === undefined) {
    const made = actionCanvas(96, 96);
    if (made) {
      const g = made.ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, rgba(colour, (1 - i / 10) ** 1.7));
      made.ctx.fillStyle = g;
      made.ctx.fillRect(0, 0, 96, 96);
    }
    c = made?.canvas ?? null;
    tints.set(colour, c);
  }
  if (!c) return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, alpha);
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = was;
}

function trace(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
}

/** A glowing tube: soft halo, colour, white core. */
export function neonLine(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, colour: string, k = 1): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  trace(ctx, pts);
  if (!arcadeReducedEffects()) {
    ctx.strokeStyle = rgba(colour, 0.1 * k);
    ctx.lineWidth = w * 6;
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(colour, 0.35 * k);
  ctx.lineWidth = w * 2.4;
  ctx.stroke();
  ctx.strokeStyle = rgba("#ffffff", 0.9 * k);
  ctx.lineWidth = w * 0.6;
  ctx.stroke();
}

/** A jagged line from a to b (2^n pieces). */
export function boltPath(seed: number, ax: number, ay: number, bx: number, by: number, rough = 0.24, n = 4): Pt[] {
  let p: Pt[] = [[ax, ay], [bx, by]];
  let c = 0;
  for (let q = 0; q < n; q++) {
    const o: Pt[] = [p[0]!];
    for (let k = 1; k < p.length; k++) {
      const [u, v] = p[k - 1]!;
      const [s, t] = p[k]!;
      const m = (actionHash(seed, c++) - 0.5) * rough * 2;
      o.push([(u + s) / 2 - (t - v) * m, (v + t) / 2 + (s - u) * m], p[k]!);
    }
    p = o;
  }
  return p;
}

/** Short bright streaks thrown out from a point; `from`…`to` is the fan (radians), `t` how far they have flown (0…1). */
export function sparkBurst(ctx: CanvasRenderingContext2D, seed: number, x: number, y: number, n: number, r: number, colour: string, t: number, w = 1.5, from = 0, to = TAU, drop = 0): void {
  if (t <= 0 || t >= 1) return;
  const count = arcadeReducedEffects() ? Math.ceil(n / 3) : n;
  ctx.lineCap = "round";
  const out = 1 - (1 - t) * (1 - t);
  for (let k = 0; k < count; k++) {
    const a = from + actionHash(seed, k * 4) * (to - from);
    const reach = r * (0.25 + 0.75 * Math.sqrt(actionHash(seed, k * 4 + 1)));
    const d = reach * out;
    const len = (3 + r * 0.14 * actionHash(seed, k * 4 + 2)) * (1 - t);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const yy = y + s * d + drop * t * t;
    ctx.strokeStyle = rgba(k % 5 === 0 ? "#ffffff" : colour, (1 - t) * (0.5 + 0.5 * actionHash(seed, k * 4 + 3)));
    ctx.lineWidth = w * (0.5 + 0.8 * actionHash(seed, k * 4 + 3)) * (1 - t * 0.6);
    ctx.beginPath();
    ctx.moveTo(x + c * d, yy);
    ctx.lineTo(x + c * (d + len), yy + s * len + drop * t * 0.06);
    ctx.stroke();
  }
}

/** A thin ring of light. */
export function lightRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, w: number, colour: string, k: number, flat = 1): void {
  if (k <= 0.004 || r <= 0) return;
  for (const [m, a] of [[5, 0.12], [2, 0.4], [0.7, 0.9]] as const) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * flat, 0, 0, TAU);
    ctx.strokeStyle = rgba(m < 1 ? "#ffffff" : colour, a * k);
    ctx.lineWidth = w * m;
    ctx.stroke();
  }
}

/** A tail of light behind something that moves: its last places, newest last, narrowing and fading to nothing. */
export function lightTrail(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, colour: string, k: number): void {
  const n = pts.length;
  const a = pts[0]!;
  const b = pts[n - 1]!;
  if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1) return;
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  g.addColorStop(0, rgba(colour, 0));
  g.addColorStop(0.6, rgba(colour, 0.22 * k));
  g.addColorStop(1, rgba(colour, 0.6 * k));
  ctx.fillStyle = g;
  for (const m of [1, 0.55]) {
    const left: Pt[] = [];
    const right: Pt[] = [];
    for (let q = 0; q < n; q++) {
      const p = pts[q]!;
      const from = pts[Math.max(0, q - 1)]!;
      const to = pts[Math.min(n - 1, q + 1)]!;
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const len = Math.hypot(dx, dy) || 1;
      const half = (w * m * (0.12 + (0.88 * q) / (n - 1))) / 2;
      left.push([p[0] - (dy / len) * half, p[1] + (dx / len) * half]);
      right.push([p[0] + (dy / len) * half, p[1] - (dx / len) * half]);
    }
    trace(ctx, [...left, ...right.reverse()]);
    ctx.fill();
  }
}

/** Bold play text with a dark edge (CSS px or world px, whatever the context is in). */
export function lightText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, align: CanvasTextAlign = "center"): void {
  ctx.save();
  ctx.font = `800 ${size}px Archivo, system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(3,6,18,0.85)";
  ctx.lineWidth = size * 0.24;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A row of small lamps, right edge at x: `on` of `n` lit. */
export function lampRow(ctx: CanvasRenderingContext2D, x: number, y: number, on: number, n: number, colour: string, room: number, most = 12): void {
  const step = Math.min(most, room / n);
  const r = Math.min(3.4, step * 0.34);
  for (let k = 0; k < n; k++) {
    const a = x - r - (n - 1 - k) * step;
    if (k < on) actionGlow(ctx, a, y, r * 3, colour, 0.6);
    ctx.beginPath();
    ctx.arc(a, y, r, 0, TAU);
    ctx.fillStyle = k < on ? colour : "rgba(120,135,180,0.45)";
    ctx.fill();
  }
}
