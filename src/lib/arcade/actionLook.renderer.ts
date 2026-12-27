/**
 * What Past Lives and Return to Sender (27 Dec 2026) draw with: their pictures (public/action/pastlives, public/action/sender,
 * built by docs/design/game-art/action/past-sender), and the light the signed mockups are made of (trails, neon lines, rings,
 * sparks, fireballs, the count of dots). Display only: every scatter comes from a hash, never Math.random.
 */
import { additive, clamp01, easeOut, glow, hash, rgba, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { ACTION_ART } from "./actionArt.data";

export type ActionSheet = "pastlives/floor" | "pastlives/kit" | "sender/sky" | "sender/dusk" | "sender/kit" | "sender/fire";
type Picture = CanvasImageSource & { width: number; height: number };

const sheets = new Map<ActionSheet, Picture | null>();
const waiting = new Set<() => void>();
let version = 0;
function arrived(): void {
  version++;
  for (const f of [...waiting]) f();
}
/** Changes as pictures arrive, so a kept layer keyed on it is painted again. */
export const actionArtVersion = (): number => version;
export function onActionArt(fn: () => void): () => void {
  waiting.add(fn);
  return () => void waiting.delete(fn);
}
/** A sheet once it has loaded, else null (its load is started). */
export function actionSheet(name: ActionSheet): Picture | null {
  const known = sheets.get(name);
  if (known !== undefined || typeof Image === "undefined") return known ?? null;
  sheets.set(name, null);
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    sheets.set(name, img);
    arrived();
  };
  img.onerror = arrived;
  img.src = `/action/${name}.webp?v=${ACTION_ART[name]}`;
  return null;
}
/** Scripts only: hand a sheet in; null forgets it. The app never calls this. */
export function setActionSheetForShots(name: ActionSheet, img: Picture | null): void {
  sheets.set(name, img);
  arrived();
}
/** Resolves once these sheets have loaded or failed (at most four seconds). */
export function actionArtReady(names: readonly ActionSheet[]): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  let left = names.filter((n) => !actionSheet(n)).length;
  if (!left) return Promise.resolve();
  return new Promise((done) => {
    const finish = () => {
      waiting.delete(tick);
      clearTimeout(timer);
      done();
    };
    const tick = () => {
      if (--left <= 0) finish();
    };
    waiting.add(tick);
    const timer = setTimeout(finish, 4000);
  });
}

export type Pt = readonly [number, number];
export function linePath(c: Ctx, pts: readonly Pt[], from = 0, to = pts.length): void {
  c.beginPath();
  for (let i = from; i < to; i++) {
    if (i === from) c.moveTo(pts[i]![0], pts[i]![1]);
    else c.lineTo(pts[i]![0], pts[i]![1]);
  }
}
/** A line of light: a wide faint halo, then nearer ones, then its core. */
export function neon(c: Ctx, pts: readonly Pt[], w: number, rgb: Rgb, a: number, core: Rgb = [255, 255, 255], low = false): void {
  if (pts.length < 2 || a <= 0.004) return;
  c.lineCap = c.lineJoin = "round";
  linePath(c, pts);
  for (const [m, k] of low ? ([[2.6, 0.3]] as const) : ([[9, 0.05], [5, 0.1], [2.6, 0.22], [1.5, 0.55]] as const)) {
    c.strokeStyle = rgba(rgb, k * a);
    c.lineWidth = w * m;
    c.stroke();
  }
  c.strokeStyle = rgba(core, 0.92 * a);
  c.lineWidth = w * 0.55;
  c.stroke();
}
/** A tail of light, oldest point first: thin and faint at its end, wide and bright at the head. */
export function tail(c: Ctx, pts: readonly Pt[], w: number, rgb: Rgb, a: number, low = false): void {
  const n = pts.length;
  if (n < 2) return;
  // Flat ends on the light tier: its few wide strokes would show a round blob at every join.
  c.lineCap = low ? "butt" : "round";
  c.lineJoin = "round";
  const parts = Math.min(low ? 5 : 7, n - 1);
  for (let q = 0; q < parts; q++) {
    const from = Math.floor((q * (n - 1)) / parts);
    const to = Math.floor(((q + 1) * (n - 1)) / parts) + 1;
    const f = (q + 1) / parts;
    linePath(c, pts, from, to);
    for (const [m, k] of low ? ([[2, 0.16], [0.9, 0.5]] as const) : ([[3.4, 0.07], [1.7, 0.18], [0.8, 0.5]] as const)) {
      c.strokeStyle = rgba(rgb, k * a * f * f);
      c.lineWidth = w * m * (0.25 + 0.75 * f);
      c.stroke();
    }
  }
}
export function lightRing(c: Ctx, x: number, y: number, r: number, w: number, rgb: Rgb, a = 1): void {
  if (r <= 0 || a <= 0.004) return;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  for (const [m, k] of [[7, 0.06], [3.4, 0.14], [1.6, 0.4]] as const) {
    c.strokeStyle = rgba(rgb, k * a);
    c.lineWidth = w * m;
    c.stroke();
  }
  c.strokeStyle = rgba([255, 255, 255], 0.9 * a);
  c.lineWidth = w * 0.6;
  c.stroke();
}
/** Sparks thrown out from a point; `k` 0 to 1 is how far the burst has run, 1 its resting picture's whole reach. */
export function sparks(c: Ctx, x: number, y: number, n: number, reach: number, k: number, rgb: Rgb, a: number, seed: number, w = 1.6, from = 0, to = TAU): void {
  if (k <= 0 || a <= 0.004) return;
  const out = easeOut(k);
  c.lineCap = "round";
  c.strokeStyle = rgba(rgb, a * 0.8);
  for (const thick of [0, 1]) {
    c.lineWidth = w * (thick ? 1.2 : 0.6);
    c.beginPath();
    for (let i = thick; i < n; i += 2) {
      const t = from + hash(seed, i * 4) * (to - from);
      const d = reach * (0.15 + 0.85 * Math.sqrt(hash(seed, i * 4 + 1))) * out;
      const len = reach * (0.06 + 0.16 * hash(seed, i * 4 + 2)) * out;
      c.moveTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
      c.lineTo(x + Math.cos(t) * (d + len), y + Math.sin(t) * (d + len));
    }
    c.stroke();
  }
}
/** A fireball: `k` 0 to 1 is its life. */
export function fireball(c: Ctx, x: number, y: number, r: number, k: number, seed: number, rgb: Rgb = [255, 138, 42], rest = false): void {
  if (k <= 0 || (k >= 1 && !rest)) return;
  const grow = rest ? 1 : 0.45 + 0.55 * easeOut(k * 1.6);
  const a = rest ? 1 : clamp01((1 - k) * 2.2);
  additive(c, true);
  glow(c, x, y, r * 2.3 * grow, rgb, 0.55 * a);
  additive(c, false);
  const sheet = actionSheet("sender/fire");
  if (sheet) {
    const was = c.globalAlpha;
    c.save();
    c.translate(x, y);
    c.rotate(seed * 1.7 + (rest ? 0 : k * 0.35));
    c.globalAlpha = was * a;
    const R = r * 1.25 * grow;
    c.drawImage(sheet, (Math.abs(seed) % 3) * 256, 0, 256, 256, -R, -R, R * 2, R * 2);
    c.restore();
  }
  additive(c, true);
  glow(c, x, y, r * 0.8 * grow, [255, 240, 192], 0.75 * a);
  sparks(c, x, y, Math.round(r * 0.7), r * 1.75, rest ? 1 : k, [255, 176, 80], a, seed + 31, 1.5);
  additive(c, false);
}
/** So many of so many, as dots from the right edge in (screen px, `y` their middle). */
export function countDots(c: Ctx, width: number, y: number, n: number, of: number, rgb: Rgb): void {
  const step = Math.min(12, 190 / of);
  const r = Math.min(3.4, step * 0.33);
  for (let k = 0; k < of; k++) {
    const x = width - 14 - (of - 1 - k) * step;
    if (k < n) glow(c, x, y, r * 3, rgb, 0.6);
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = k < n ? rgba(rgb, 1) : "rgba(120,135,180,0.4)";
    c.fill();
  }
}
/** The screen's edges, darkened. */
export function vignette(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, h: number, a: number): void {
  if (typeof c.createRadialGradient !== "function") return;
  const g = c.createRadialGradient(w / 2, h * 0.48, h * 0.3, w / 2, h * 0.5, h * 0.72);
  g.addColorStop(0, "rgba(2,3,10,0)");
  g.addColorStop(1, `rgba(2,3,10,${a})`);
  c.fillStyle = g;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
