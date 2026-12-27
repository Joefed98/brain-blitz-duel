/**
 * One Match's and Tight Fit's pictures (Dec 2026): packs the Blender renders (scripts/onematch-art/render.py and
 * scripts/tightfit-art/render.py, written to a raw folder) as WebP in public/onematch and public/tightfit, and paints Tight
 * Fit's five skies, which are plain noise.
 *
 *   bun scripts/new-games-art.ts <onematch raw folder> <tightfit raw folder>
 *
 * The games draw every word and number themselves, over these.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCanvas, loadImage, type Canvas, type SKRSContext2D } from "@napi-rs/canvas";

const ROOT = join(import.meta.dir, "..");
const [oneRaw, fitRaw] = process.argv.slice(2);
if (!oneRaw || !fitRaw) throw new Error("usage: bun scripts/new-games-art.ts <onematch raw folder> <tightfit raw folder>");

const pack = (canvas: Canvas, out: string, quality: number): void => {
  const data = canvas.encodeSync("webp", quality);
  writeFileSync(join(ROOT, "public", `${out}.webp`), data);
  console.log(out, canvas.width, canvas.height, `${(data.length / 1024).toFixed(1)} kB`);
};
async function cut(raw: string, name: string, out: string, width: number, quality: number, finish?: (ctx: SKRSContext2D) => void): Promise<void> {
  const image = await loadImage(readFileSync(join(raw, `${name}.png`)));
  const canvas = createCanvas(width, Math.round((image.height * width) / image.width));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  finish?.(ctx);
  pack(canvas, out, quality);
}

/** Cloud: smooth noise in octaves, warped by itself. */
function noise(seed: number): (a: number, b: number, octaves: number) => number {
  let x = seed >>> 0;
  const next = () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const table = Array.from({ length: 4096 }, next);
  const at = (a: number, b: number) => table[(((a * 73 + b * 179) % 4096) + 4096) % 4096]!;
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const one = (a: number, b: number) => {
    const i = Math.floor(a);
    const j = Math.floor(b);
    const u = (a - i) ** 2 * (3 - 2 * (a - i));
    const w = (b - j) ** 2 * (3 - 2 * (b - j));
    return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), w);
  };
  return (a, b, octaves) => {
    let sum = 0;
    let weight = 0;
    let k = 0.5;
    for (let e = 0; e < octaves; e++) {
      sum += k * one(a, b);
      weight += k;
      a = a * 2.03 + 17;
      b = b * 2.03 + 5;
      k *= 0.5;
    }
    return sum / weight;
  };
}
type Stop = readonly [number, string];
const SKIES: Record<string, { seed: number; zoom: number; stars: number; stops: readonly Stop[] }> = {
  "sky-easy": { seed: 38, zoom: 2.2, stars: 150, stops: [[0, "#050a24"], [0.42, "#14307a"], [0.72, "#3f7fd0"], [1, "#c0f0ff"]] },
  "sky-normal": { seed: 44, zoom: 2.2, stars: 150, stops: [[0, "#03141c"], [0.42, "#0b4f63"], [0.72, "#1fa88f"], [1, "#d4ffe6"]] },
  "sky-hard": { seed: 63, zoom: 2.2, stars: 150, stops: [[0, "#080524"], [0.42, "#2a1c86"], [0.72, "#7050ee"], [1, "#dccfff"]] },
  "sky-expert": { seed: 29, zoom: 2.2, stars: 150, stops: [[0, "#0a0420"], [0.42, "#3a1070"], [0.72, "#c02a9a"], [1, "#ffb0a0"]] },
  "sky-win": { seed: 31, zoom: 1.8, stars: 100, stops: [[0, "#1a1450"], [0.35, "#4a3ab0"], [0.62, "#a04a9a"], [0.82, "#e07a4a"], [1, "#ffc070"]] },
  "sky-loss": { seed: 52, zoom: 2.2, stars: 120, stops: [[0, "#12060c"], [0.45, "#4a1020"], [0.75, "#c0402a"], [1, "#ffb060"]] },
};
function sky(name: string, wide: number, tall: number): void {
  const spec = SKIES[name]!;
  const n = noise(spec.seed);
  const small = createCanvas(195, Math.round((195 * tall) / wide));
  const c = small.getContext("2d");
  const data = c.createImageData(small.width, small.height);
  const stops = spec.stops.map(([at, hex]) => [at, [1, 3, 5].map((q) => parseInt(hex.slice(q, q + 2), 16))] as const);
  for (let j = 0; j < small.height; j++)
    for (let i = 0; i < small.width; i++) {
      const u = (i / 195) * spec.zoom;
      const v = (j / 195) * spec.zoom;
      const q = n(u + 3, v + 7, 4);
      const t = Math.max(0, Math.min(1, (n(u + q * 1.4, v + q * 1.82, 6) - 0.22) * 1.75));
      let k = 0;
      while (k < stops.length - 2 && t > stops[k + 1]![0]) k++;
      const f = Math.max(0, Math.min(1, (t - stops[k]![0]) / (stops[k + 1]![0] - stops[k]![0])));
      for (let e = 0; e < 3; e++) data.data[(j * small.width + i) * 4 + e] = stops[k]![1][e]! + (stops[k + 1]![1][e]! - stops[k]![1][e]!) * f;
      data.data[(j * small.width + i) * 4 + 3] = 255;
    }
  c.putImageData(data, 0, 0);
  const canvas = createCanvas(wide, tall);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  // The mockup's bloom, baked: deeper colour, darker darks.
  ctx.filter = name === "sky-win" ? "saturate(1.05) brightness(1.32)" : "saturate(1.08) contrast(1.06) brightness(1.18)";
  ctx.drawImage(small, 0, 0, wide, tall);
  ctx.filter = "none";
  for (let k = 0; k < spec.stars; k++) {
    const x = n(k * 7.31, 3.7, 1) * wide * 1.6 - wide * 0.3;
    const y = n(5.1, k * 9.17, 1) * tall * 1.6 - tall * 0.3;
    const z = (k * 0.618) % 1;
    ctx.fillStyle = `rgba(225,232,255,${0.25 + z * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, (0.35 + z * z * 1.1) * (wide / 390), 0, 7);
    ctx.fill();
    if (z < 0.95) continue;
    ctx.fillStyle = "rgba(200,215,255,0.75)";
    ctx.fillRect(x - 7, y - 0.6, 14, 1.2);
    ctx.fillRect(x - 0.6, y - 7, 1.2, 14);
  }
  pack(canvas, `tightfit/${name}`, 80);
}

mkdirSync(join(ROOT, "public/onematch"), { recursive: true });
mkdirSync(join(ROOT, "public/tightfit"), { recursive: true });
await cut(oneRaw, "deck", "onematch/deck", 1000, 78);
for (const board of ["4x4", "5x5", "5x6", "5x7"]) await cut(oneRaw, `board-${board}`, `onematch/board-${board}`, 780, 84);
for (const part of ["body", "arm-0", "arm-1", "arm-2", "arm-3", "loose", "slow", "scorch-0", "scorch-1", "scorch-2", "scorch-3"]) await cut(oneRaw, part, `onematch/${part}`, 256, 88);
for (const part of ["match", "match-out"]) await cut(oneRaw, part, `onematch/${part}`, 112, 88);
await cut(oneRaw, "box", "onematch/box", 780, 84, (ctx) => {
  // The mockup's navy in the three wells, and the light on their rims.
  for (const y of [603, 719.5, 836.5]) {
    ctx.strokeStyle = "rgba(41,61,107,0.9)";
    ctx.lineWidth = 6;
    ctx.strokeRect(87, y - 4, 606, 97);
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgb(3,13,24)";
    ctx.fillRect(95, y + 3, 591, 83);
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.strokeStyle = "rgba(226,176,84,0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 221, 648, 848);
});
await cut(fitRaw, "box", "tightfit/box", 780, 84, (ctx) => {
  // The steel in the tunnel's blue light, and the glass in it flat and dark under the figures, with a hair of gold round it.
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = "#3d4c7c";
  ctx.fillRect(28, 28, 724, 1084);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03050d";
  ctx.fillRect(76, 296, 628, 668);
  ctx.strokeStyle = "rgba(226,192,122,0.5)";
  ctx.lineWidth = 2;
  ctx.strokeRect(76, 296, 628, 668);
  // The mockup's lit edge: the shape less itself drawn 7 px in, in warm white.
  const { width, height } = ctx.canvas;
  const shape = createCanvas(width, height);
  const inner = createCanvas(width, height);
  shape.getContext("2d").drawImage(ctx.canvas, 0, 0);
  const cutIn = inner.getContext("2d");
  cutIn.drawImage(shape, 0, 0);
  cutIn.globalCompositeOperation = "destination-in";
  for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]] as const) cutIn.drawImage(shape, dx, dy);
  const edge = shape.getContext("2d");
  edge.globalCompositeOperation = "destination-out";
  edge.drawImage(inner, 0, 0);
  edge.globalCompositeOperation = "source-in";
  edge.fillStyle = "#fff6e2";
  edge.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.9;
  ctx.drawImage(shape, 0, 0);
  ctx.globalAlpha = 1;
});
await cut(fitRaw, "rib", "tightfit/rib", 1000, 84);
await cut(fitRaw, "wall", "tightfit/wall", 828, 84);
for (const name of Object.keys(SKIES)) sky(name, 585, name === "sky-win" ? 1188 : 600);
