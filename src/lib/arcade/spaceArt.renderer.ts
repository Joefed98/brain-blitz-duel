/**
 * What Flail and Swallow the Sun draw with (Retro, Dec 2026; display only): their baked images (public/retro/flail/ and
 * public/retro/swallow/, made by docs/design/new-games-dec27/), the light round them, and the two small HUD rows. An image
 * is asked for the first time a renderer wants it; until it has come `spaceImage` answers null and the renderer draws a
 * plain shape in its place, so a round never waits for a picture. Never read by a sim, a grader or the server.
 */
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { FLAIL_ART } from "./flailArt.data";
import { additive, clamp01, glow, hash, TAU, type Ctx, type Rgb } from "./joulzArt.renderer";
import { SWALLOW_ART } from "./swallowArt.data";

const VERSIONS = { flail: FLAIL_ART, swallow: SWALLOW_ART } as const;
export type SpaceGame = keyof typeof VERSIONS;
type Picture = HTMLImageElement;

const images = new Map<string, Picture | null>();
let version = 0;
const waiting = new Set<() => void>();
/** A still picture paints itself again as each image arrives. Returns the way to stop. */
export function onSpaceArt(paint: () => void): () => void {
  waiting.add(paint);
  return () => void waiting.delete(paint);
}
/** Changes each time an image arrives, so a cached layer keyed on it repaints once with the image. */
export const spaceArtVersion = (): number => version;

export function spaceImage(game: SpaceGame, name: string): Picture | null {
  const key = `${game}/${name}`;
  const known = images.get(key);
  if (known !== undefined) return known && known.complete && known.naturalWidth > 0 ? known : null;
  if (typeof Image === "undefined") {
    images.set(key, null);
    return null;
  }
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    version++;
    for (const paint of [...waiting]) paint();
  };
  img.onerror = () => {
    images.set(key, null);
  };
  img.src = `/retro/${key}.webp?v=${(VERSIONS[game] as Record<string, string>)[name] ?? ""}`;
  images.set(key, img);
  return null;
}
/** Starts loading a game's images (its intro still and its stage call this), so they are there by the first frame. */
export function preloadSpaceArt(game: SpaceGame): void {
  for (const name of Object.keys(VERSIONS[game])) spaceImage(game, name);
}

/** One kept layer the size of the play area, repainted when its key changes. */
export function keptLayer(): (key: string, w: number, h: number, ratio: number, paint: (c: Ctx) => void) => ArtCanvas | null {
  let layer: ArtCanvas | null = null;
  let was = "";
  return (key, w, h, ratio, paint) => {
    const now = `${key}:${w}x${h}@${ratio}:${version}`;
    if (now === was && layer) return layer;
    layer = artCanvas(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
    const c = layer && (artContext(layer) as Ctx | null);
    if (!layer || !c) return null;
    c.scale(ratio, ratio);
    paint(c);
    was = now;
    return layer;
  };
}

/** Stars as the mockups have them: many faint points and a few with a four-point sparkle. */
export function paintStars(c: Ctx, w: number, h: number, n: number, seed: number, sparkles: number): void {
  for (let i = 0; i < n; i++) {
    const s = hash(seed, i * 3 + 2);
    c.fillStyle = `rgba(205,215,255,${(0.2 + 0.7 * s ** 3).toFixed(2)})`;
    const d = 0.7 + s * s * 1.1;
    c.fillRect(hash(seed, i * 3) * w, hash(seed, i * 3 + 1) * h, d, d);
  }
  for (let i = 0; i < sparkles; i++) {
    const x = hash(seed + 5, i * 2) * w;
    const y = hash(seed + 5, i * 2 + 1) * h;
    c.strokeStyle = "rgba(225,232,255,0.6)";
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(x - 5, y);
    c.lineTo(x + 5, y);
    c.moveTo(x, y - 5);
    c.lineTo(x, y + 5);
    c.stroke();
    c.fillStyle = "#FFFFFF";
    c.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
  }
}

/** Fine sparks flying out of a point: `k` 0 to 1 is how far they have gone; `from`…`to` is the fan they fill. */
export function sparks(c: Ctx, x: number, y: number, n: number, reach: number, k: number, seed: number, colours: readonly string[], width = 1.4, from = 0, to = TAU): void {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha;
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * hash(seed, i * 4);
    const far = reach * (0.25 + 0.75 * hash(seed, i * 4 + 1));
    const r = far * (1 - (1 - k) ** 2.4);
    const len = (5 + 22 * hash(seed, i * 4 + 2)) * (1 - k * 0.75);
    c.globalAlpha = was * clamp01((1 - k) * 2);
    c.strokeStyle = colours[i % colours.length]!;
    c.lineWidth = width * (0.5 + 0.8 * hash(seed, i * 4 + 3));
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.lineTo(x + Math.cos(a) * (r + len), y + Math.sin(a) * (r + len));
    c.stroke();
  }
  c.globalAlpha = was;
}

/** A neon ring: a wide faint line, a narrower one and a pale core. */
export function neonRing(c: Ctx, x: number, y: number, r: number, width: number, rgb: Rgb, a: number): void {
  if (a <= 0.004 || r <= 0) return;
  const was = c.globalAlpha;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.globalAlpha = was * a * 0.16;
  c.strokeStyle = `rgb(${rgb.join(",")})`;
  c.lineWidth = width * 5;
  c.stroke();
  c.globalAlpha = was * a * 0.5;
  c.lineWidth = width * 2.2;
  c.stroke();
  c.globalAlpha = was * a;
  c.strokeStyle = `rgb(${rgb.map((v) => Math.round(v + (255 - v) * 0.65)).join(",")})`;
  c.lineWidth = width;
  c.stroke();
  c.globalAlpha = was;
}

/** A row of small lit dots ending at `right` (the mockups' progress row). */
export function dotRow(c: Ctx, right: number, y: number, n: number, max: number, rgb: Rgb): void {
  const step = Math.min(12, 190 / max);
  const r = Math.min(3.4, step * 0.33);
  for (let i = 0; i < max; i++) {
    const x = right - (max - 1 - i) * step;
    const on = i < n;
    if (on) {
      additive(c, true);
      glow(c, x, y, r * 3, rgb, 0.6);
      additive(c, false);
    }
    c.fillStyle = on ? `rgb(${rgb.join(",")})` : "rgba(120,135,180,0.4)";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
}

/** Words in the play area, dark-edged so they read over anything. 12 px at the least. */
export function spaceLabel(c: Ctx, text: string, x: number, y: number, size: number, colour: string, a = 1): void {
  if (a <= 0.01) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  c.font = `800 ${size}px Archivo, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.strokeStyle = "rgba(4,5,20,0.85)";
  c.lineWidth = Math.max(3, size * 0.24);
  c.strokeText?.(text, x, y);
  c.fillStyle = colour;
  c.fillText(text, x, y);
  c.globalAlpha = was;
}

/** The screen's edges flushed with a colour (a hit), from one kept picture. */
export function edgeFlush(c: Ctx, w: number, h: number, rgb: Rgb, a: number): void {
  if (a <= 0.01) return;
  additive(c, true);
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  glow(c, 0, h / 2, h * 0.32, rgb, 0.8);
  glow(c, w, h / 2, h * 0.32, rgb, 0.8);
  glow(c, w / 2, 0, w * 0.6, rgb, 0.7);
  glow(c, w / 2, h, w * 0.6, rgb, 0.7);
  c.globalAlpha = was;
  additive(c, false);
}
