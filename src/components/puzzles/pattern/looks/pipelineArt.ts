/**
 * Pipeline's pipes (the December 2026 looks build): drawn in code, no picture files. Each shape (straight, elbow, tee,
 * cross, end) is shaded once per size from its true round profile, lit from the top left whichever way it lies: steel when
 * dry, clear glass when the water is coming, glass with glowing water when wet. Joints, grilles, the valve and the plates
 * are drawn over them. Presentation only. Bits: N 1, E 2, S 4, W 8 (lib/duel/logic.ts).
 */
export const N = 1, E = 2, S = 4, W = 8;
export const ARMS = [N, E, S, W] as const;
export const DIR: Record<number, readonly [number, number]> = { [N]: [0, -1], [E]: [1, 0], [S]: [0, 1], [W]: [-1, 0] };
export const opposite = (bit: number): number => (bit === N ? S : bit === S ? N : bit === E ? W : E);

/** The tube's half width, an elbow's bend and an end grille's radius, in tiles. */
export const TUBE_R = 0.204;
const BEND = 0.27;
export const GRILLE_R = 0.246;
export type PipeBody = "steel" | "glass" | "wet";

const bits = (mask: number) => ARMS.filter((b) => mask & b);
const elbowOf = (mask: number): readonly [number, number] | null => {
  const a = bits(mask);
  if (a.length !== 2 || opposite(a[0]!) === a[1]) return null;
  return [mask & E ? 1 : -1, mask & S ? 1 : -1];
};

/** How far a point (tiles from the tile's middle) lies from the pipe's centre line. */
function away(mask: number, x: number, y: number): number {
  const elbow = elbowOf(mask);
  if (elbow) {
    const px = x * elbow[0], py = y * elbow[1];
    const along = Math.min(px >= BEND ? Math.abs(py) : 9, py >= BEND ? Math.abs(px) : 9);
    if (along < 9) return along;
    return Math.abs(Math.hypot(px - BEND, py - BEND) - BEND);
  }
  const ray = (on: boolean, along: number, off: number) => (on && along >= 0 ? Math.abs(off) : 9);
  const h = Math.min(ray(Boolean(mask & E), x, y), ray(Boolean(mask & W), -x, y));
  const v = Math.min(ray(Boolean(mask & S), y, x), ray(Boolean(mask & N), -y, x));
  // The two runs flow into each other: a joint's inner corners are rounded, as cast steel is.
  const k = 0.13, mix = Math.max(k - Math.abs(h - v), 0) / k;
  return Math.max(0, Math.min(h, v) - (mix * mix * k) / 4);
}

type Stop = readonly [number, number, number, number];
const ramp = (stops: [number, string][]): Stop[] =>
  stops.map(([at, hex]) => [at, parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)] as const);
function shade(r: readonly Stop[], at: number, out: number[]): void {
  let i = 1;
  while (i < r.length - 1 && r[i]![0] < at) i++;
  const a = r[i - 1]!, b = r[i]!, t = Math.min(1, Math.max(0, (at - a[0]) / (b[0] - a[0])));
  out[0] = a[1] + (b[1] - a[1]) * t;
  out[1] = a[2] + (b[2] - a[2]) * t;
  out[2] = a[3] + (b[3] - a[3]) * t;
}
/** Across the tube from its lit edge (-1) to its shaded one (1). */
const STEEL = ramp([[-1, "#5d6873"], [-0.88, "#87929e"], [-0.74, "#98a4b1"], [-0.6, "#dfedf6"], [-0.5, "#ffffff"], [-0.4, "#ffffff"], [-0.27, "#d5e5f2"], [-0.13, "#b3c0cd"], [0, "#a1adba"], [0.13, "#8f9aa6"], [0.25, "#7b8590"], [0.4, "#5c646e"], [0.53, "#343a42"], [0.66, "#1b1f26"], [0.78, "#2a2f37"], [0.9, "#646d77"], [1, "#252a32"]]);
const CLEAR = ramp([[-1, "#5e7f8e"], [-0.94, "#a3c2cc"], [-0.87, "#4f6a78"], [-0.78, "#a9c3cb"], [-0.7, "#8ba7b2"], [-0.62, "#3f5765"], [-0.46, "#243846"], [-0.3, "#1b303e"], [0.32, "#1a2f3f"], [0.56, "#21394a"], [0.69, "#3a5362"], [0.77, "#86a2ad"], [0.85, "#3c5564"], [0.93, "#93b1bd"], [1, "#3b5868"]]);
const WET = ramp([[-1, "#7d9fc1"], [-0.94, "#a4bbdc"], [-0.88, "#7288bd"], [-0.82, "#6fb0f8"], [-0.75, "#5fc6ff"], [-0.67, "#b4efff"], [-0.6, "#76e2ff"], [-0.36, "#5ae2ff"], [-0.1, "#26d0ff"], [0.14, "#0abeff"], [0.4, "#05b0ff"], [0.58, "#17a3ff"], [0.7, "#128bfa"], [0.78, "#4ea4fd"], [0.84, "#76a4fa"], [0.9, "#4a55c0"], [0.95, "#a2aecf"], [1, "#7d98ba"]]);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const hash = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
}
/** Light through moving water, 0 to 1: long threads drawn out the way the water runs (`s`), over soft pools. */
function stream(s: number, t: number, seed: number): { thread: number; pool: number } {
  // Two ribbons that wind along the pipe, each a soft band with a brighter crest on one side.
  const wind = (at: number, f: number) => (noise(s * f + at + seed * 5, seed * 3 + at) - 0.5) * 2;
  let thread = 0, pool = 0;
  for (const [k, home, reach] of [[0, -0.055, 0.15], [1, 0.05, 0.13]] as const) {
    const off = t - home - wind(k * 13, 2.7) * reach - wind(k * 7 + 40, 6) * 0.022, size = noise(s * 2.4 + k * 21, seed * 9 + k);
    pool = Math.max(pool, Math.exp(-((off / 0.045) ** 2)) * (0.25 + 0.85 * size));
    thread = Math.max(thread, Math.exp(-((off / 0.014) ** 2)) * clamp01((size - 0.32) * 2.6));
  }
  return { thread, pool: clamp01(pool * 0.85 + (noise(s * 2 + 9, t * 5 + seed * 2) - 0.45) * 0.45) };
}
/** The same at a point of a pipe: along a straight, round a bend, and folding from one run into the other where they cross. */
function caustic(mask: number, x: number, y: number, seed: number): { thread: number; pool: number } {
  const elbow = elbowOf(mask);
  if (elbow) {
    const px = x * elbow[0], py = y * elbow[1];
    if (px >= BEND) return stream(px - BEND, py, seed);
    if (py >= BEND) return stream(-(py - BEND) - (BEND * Math.PI) / 2, px, seed);
    const r = Math.hypot(px - BEND, py - BEND);
    return stream(-Math.atan2(BEND - px, BEND - py) * BEND, BEND - r, seed);
  }
  const across = Boolean(mask & (E | W)), down = Boolean(mask & (N | S));
  if (!down) return stream(x, y, seed);
  if (!across) return stream(y, x, seed);
  const lean = clamp01((Math.abs(x) - Math.abs(y)) / 0.26 + 0.5), h = stream(x + y * 0.35, y - x * 0.25, seed), v = stream(y + x * 0.35, x - y * 0.25, seed + 0.6);
  return { thread: h.thread * lean + v.thread * (1 - lean), pool: h.pool * lean + v.pool * (1 - lean) };
}

const canvas = (w: number, h = w): HTMLCanvasElement => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/** The pipe's body alone (no joints), `px` device pixels to a tile, shaded pixel by pixel. */
function bakeBody(body: PipeBody, mask: number, px: number, seed: number): HTMLCanvasElement {
  const c = canvas(px), ctx = c.getContext("2d");
  if (!ctx) return c;
  const img = ctx.createImageData(px, px), rgb = [0, 0, 0], e = 0.004, soft = 1 / (px * TUBE_R);
  const table = body === "steel" ? STEEL : body === "glass" ? CLEAR : WET;
  for (let j = 0; j < px; j++) {
    const y = (j + 0.5) / px - 0.5;
    for (let i = 0; i < px; i++) {
      const x = (i + 0.5) / px - 0.5;
      const u = away(mask, x, y) / TUBE_R;
      if (u > 1 + soft) continue;
      // The way out from the centre line: which side of the tube this is, and so how it takes the light.
      const gx = away(mask, x + e, y) - away(mask, x - e, y), gy = away(mask, x, y + e) - away(mask, x, y - e);
      const g = Math.abs(gx) + Math.abs(gy);
      const lit = g < 1e-6 ? 0 : ((gx + gy) / g) * Math.min(1, u);
      shade(table, lit, rgb);
      if (body !== "steel" && u > 0.5) {
        // Glass keeps its two bright walls all the way round a bend, not only on the lit side.
        const keep = [rgb[0]!, rgb[1]!, rgb[2]!];
        shade(table, lit < 0 ? -u : u, rgb);
        const m = Math.min(1, (u - 0.5) * 5);
        for (let k = 0; k < 3; k++) rgb[k] = keep[k]! + (rgb[k]! - keep[k]!) * m;
      }
      if (body === "wet" && u < 0.86) {
        const { thread, pool } = caustic(mask, x, y, seed), core = 1 - Math.max(0, u - 0.6) / 0.26;
        // Soft cyan light over the blue, with a bright crest where it folds.
        const cyan = pool * core, white = thread * 0.85 * core, deep = clamp01(0.5 - pool * 1.6) * core;
        rgb[0] = rgb[0]! * (1 - deep * 0.8);
        rgb[1] = rgb[1]! + (150 - rgb[1]!) * deep * 0.75;
        rgb[0] = rgb[0]! + (64 - rgb[0]!) * cyan * 0.9;
        rgb[1] = rgb[1]! + (250 - rgb[1]!) * cyan * 0.9;
        rgb[0] += (178 - rgb[0]!) * white;
        rgb[1] += (255 - rgb[1]!) * white;
        rgb[2] = rgb[2]! + (255 - rgb[2]!) * white;
      }
      const at = (j * px + i) * 4;
      img.data[at] = rgb[0]!;
      img.data[at + 1] = rgb[1]!;
      img.data[at + 2] = rgb[2]!;
      const cover = Math.min(1, Math.max(0, (1 + soft / 2 - u) / soft));
      img.data[at + 3] = 255 * cover * (body === "glass" ? 0.94 : 1);
    }
  }
  ctx.putImageData(img, 0, 0);
  if (body === "wet") {
    // A few bubbles in each length.
    ctx.scale(px, px);
    ctx.translate(0.5, 0.5);
    const at: [number, number][] = [];
    const elbow = elbowOf(mask);
    if (elbow) at.push([(BEND - BEND * 0.71 - 0.01) * elbow[0], (BEND - BEND * 0.71 + 0.02) * elbow[1]]);
    for (const b of bits(mask)) {
      const [dx, dy] = DIR[b]!, out = 0.2 + 0.16 * hash(b, seed + mask), side = (hash(b + 3, seed + mask) - 0.5) * 0.18;
      if (hash(b + 9, seed) > 0.25) at.push([dx * out + dy * side, dy * out + dx * side]);
    }
    for (const [k, [x, y]] of at.entries()) {
      const turn = hash(k, seed + mask) > 0.5 ? 1 : -1;
      ctx.lineWidth = 0.011;
      ctx.strokeStyle = "rgba(225,252,255,.9)";
      ctx.beginPath();
      ctx.arc(x, y, 0.024, 0, 7);
      ctx.stroke();
      ctx.fillStyle = "rgba(235,254,255,.9)";
      ctx.beginPath();
      ctx.arc(x + 0.045 * turn, y + 0.036, 0.009, 0, 7);
      ctx.fill();
    }
  }
  return c;
}

function gradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: readonly [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

const FLANGE: readonly [number, string][] = [[0, "#4d5257"], [0.06, "#8d959b"], [0.13, "#383c41"], [0.2, "#838c93"], [0.3, "#fbffff"], [0.37, "#eef6fb"], [0.47, "#a8b2b9"], [0.6, "#838c93"], [0.74, "#494f55"], [0.84, "#383d42"], [0.92, "#777b7f"], [1, "#2e3338"]];
/** One bolted joint, at the tile's edge on side `bit`. */
function drawFlange(ctx: CanvasRenderingContext2D, bit: number): void {
  const [dx, dy] = DIR[bit]!, long = 0.27, thick = 0.077, mid = 0.5 - 0.003 - thick / 2;
  const across = dy !== 0;
  const x = dx * mid - (across ? long : thick / 2), y = dy * mid - (across ? thick / 2 : long);
  const w = across ? long * 2 : thick, h = across ? thick : long * 2;
  ctx.save();
  ctx.fillStyle = across ? gradient(ctx, -long, 0, long, 0, FLANGE) : gradient(ctx, 0, -long, 0, long, FLANGE);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 0.014);
  ctx.fill();
  // The rolled edge: light along the top and left, dark along the foot, a fine line down its middle.
  ctx.clip();
  const lip = across ? gradient(ctx, 0, y, 0, y + h, [[0, "rgba(255,255,255,.38)"], [0.2, "rgba(255,255,255,.06)"], [0.5, "rgba(20,24,30,.1)"], [0.56, "rgba(255,255,255,.1)"], [0.76, "rgba(10,14,20,.08)"], [1, "rgba(6,9,14,.62)"]]) : gradient(ctx, x, 0, x + w, 0, [[0, "rgba(255,255,255,.32)"], [0.22, "rgba(255,255,255,.1)"], [0.5, "rgba(20,24,30,.2)"], [0.58, "rgba(255,255,255,.14)"], [0.78, "rgba(10,14,20,.25)"], [1, "rgba(6,9,14,.75)"]]);
  ctx.fillStyle = lip;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(12,16,22,.55)";
  ctx.lineWidth = 0.012;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 0.014);
  ctx.stroke();
  ctx.restore();
  for (const side of [-1, 1]) {
    const bx = across ? side * 0.198 : dx * mid, by = across ? dy * mid : side * 0.198;
    ctx.fillStyle = "#23282e";
    ctx.beginPath();
    ctx.arc(bx + 0.004, by + 0.006, 0.03, 0, 7);
    ctx.fill();
    const g = ctx.createRadialGradient(bx - 0.007, by - 0.008, 0.001, bx, by, 0.023);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.45, "#c2cbd2");
    g.addColorStop(1, "#596168");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, 0.023, 0, 7);
    ctx.fill();
  }
}

/** An end's round grille: dry it is dark behind its bars, wet it is lit blue inside a cyan ring. */
function drawGrille(ctx: CanvasRenderingContext2D, wet: boolean): void {
  const disc = (r: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
  };
  disc(GRILLE_R, gradient(ctx, -0.18, -0.2, 0.18, 0.22, [[0, "#8b949b"], [0.16, "#c9d2d8"], [0.32, "#6c747b"], [0.6, "#3a4046"], [0.84, "#8b949b"], [1, "#4a5157"]]));
  disc(0.226, wet ? "#62f4ff" : gradient(ctx, -0.14, -0.16, 0.14, 0.18, [[0, "#2a2f35"], [0.45, "#5b636a"], [1, "#a3adb5"]]));
  disc(0.19, wet ? "#0b2c49" : "#10151b");
  if (wet) disc(0.176, gradient(ctx, 0, -0.17, 0, 0.17, [[0, "#1a8cf4"], [0.5, "#26b2ff"], [1, "#22c4ff"]]));
  else disc(0.18, gradient(ctx, -0.12, -0.14, 0.12, 0.16, [[0, "#0c1a27"], [0.55, "#123247"], [1, "#1f5268"]]));
  for (const x of [-0.122, -0.041, 0.041, 0.122]) {
    const h = Math.sqrt(0.18 * 0.18 - x * x);
    ctx.fillStyle = wet ? "#0a3157" : "#070d14";
    ctx.fillRect(x - 0.021, -h, 0.042, h * 2);
    ctx.fillStyle = wet ? gradient(ctx, 0, -h, 0, h, [[0, "#3f7f9c"], [0.5, "#4c6d84"], [1, "#3c93b4"]]) : gradient(ctx, 0, -h, 0, h, [[0, "#8fb1bf"], [0.5, "#7d9cab"], [1, "#9ec2cf"]]);
    ctx.fillRect(x - 0.012, -h, 0.024, h * 2);
  }
}

/** The red valve over the source, turned by `spin` turns. */
export function drawValve(ctx: CanvasRenderingContext2D, spin: number, lit: number): void {
  const R = 0.383;
  // The wheel stands proud of the steel plate. Keep its cast shadow in
  // local units so it stays the same depth even as the spokes turn.
  ctx.fillStyle = "rgba(5,12,24,.52)";
  ctx.beginPath();
  ctx.arc(0.014, 0.035, R + 0.006, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#e6c9c6";
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, 7);
  ctx.fill();
  ctx.fillStyle = gradient(ctx, 0, -R, 0, R, [[0, "#ff855e"], [0.3, "#fb4030"], [0.6, "#de2227"], [1, "#a80c22"]]);
  ctx.beginPath();
  ctx.arc(0, 0, R - 0.012, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,206,142,.95)";
  ctx.lineWidth = 0.03;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0.02, 0.345, -Math.PI * 0.68, -Math.PI * 0.32);
  ctx.stroke();
  ctx.fillStyle = "#631524";
  ctx.beginPath();
  ctx.arc(0, 0, 0.286, 0, 7);
  ctx.fill();
  ctx.save();
  ctx.rotate(spin * Math.PI * 2 + 0.22);
  for (let k = 0; k < 6; k++) {
    ctx.fillStyle = "#e93a34";
    ctx.fillRect(-0.04, -0.3, 0.08, 0.14);
    ctx.fillStyle = "#ff8f7f";
    ctx.fillRect(0.006, -0.3, 0.018, 0.14);
    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
  ctx.fillStyle = gradient(ctx, -0.12, -0.2, 0.1, 0.2, [[0, "#dfe7ec"], [0.4, "#ffffff"], [0.68, "#5d6a74"], [1, "#dfe8ee"]]);
  ctx.beginPath();
  ctx.arc(0, 0, 0.201, 0, 7);
  ctx.fill();
  ctx.fillStyle = gradient(ctx, 0, -0.165, 0, 0.165, [[0, "#1278ad"], [0.35, "#2cc8ed"], [0.72, "#43efff"], [1, "#1283cc"]]);
  ctx.beginPath();
  ctx.arc(0, 0, 0.166, 0, 7);
  ctx.fill();
  if (lit > 0) {
    ctx.fillStyle = `rgba(190,255,250,${0.5 * lit})`;
    ctx.fill();
  }
  ctx.fillStyle = "rgba(230,255,255,.88)";
  ctx.beginPath();
  ctx.ellipse(-0.045, -0.081, 0.066, 0.026, -0.48, 0, 7);
  ctx.fill();
}

/** One size's set of pipes, each drawn the first time it is needed. */
export class PipeSprites {
  private kept = new Map<string, HTMLCanvasElement>();
  constructor(readonly px: number) {}
  body(body: PipeBody, mask: number, variant = 0): HTMLCanvasElement {
    const key = `${body}${mask}.${body === "wet" ? variant : 0}`;
    let c = this.kept.get(key);
    if (!c) this.kept.set(key, (c = bakeBody(body, mask, this.px, variant * 1.7 + mask * 0.37)));
    return c;
  }
  /** Only the two unlit rest positions. A moving or lit valve is drawn live. */
  valve(rotation: 0 | 0.5): HTMLCanvasElement {
    const key = `valve-${rotation}`;
    let c = this.kept.get(key);
    if (c) return c;
    c = canvas(this.px);
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.scale(this.px, this.px);
      ctx.translate(0.5, 0.5);
      drawValve(ctx, rotation, 0);
      this.kept.set(key, c);
    }
    return c;
  }
  /** The joints at every opening, and an end's grille. */
  fittings(mask: number, wet: boolean): HTMLCanvasElement {
    const end = bits(mask).length === 1, key = `f${mask}${end && wet ? "w" : ""}`;
    let c = this.kept.get(key);
    if (c) return c;
    this.kept.set(key, (c = canvas(this.px)));
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.scale(this.px, this.px);
    ctx.translate(0.5, 0.5);
    for (const b of bits(mask)) drawFlange(ctx, b);
    if (end) {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.5)";
      ctx.shadowBlur = this.px * 0.04;
      ctx.shadowOffsetY = this.px * 0.02;
      ctx.fillStyle = "#4c535a";
      ctx.beginPath();
      ctx.arc(0, 0, GRILLE_R - 0.01, 0, 7);
      ctx.fill();
      ctx.restore();
      drawGrille(ctx, wet);
    }
    return c;
  }
  /** A whole pipe: its shadow, body and fittings, with room round it for the shadow (`PAD` of a tile). */
  whole(body: PipeBody, mask: number, variant = 0): HTMLCanvasElement {
    const key = `w${body}${mask}.${body === "wet" ? variant : 0}`;
    let c = this.kept.get(key);
    if (c) return c;
    const pad = Math.round(this.px * PAD);
    this.kept.set(key, (c = canvas(this.px + pad * 2)));
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    const plain = canvas(this.px + pad * 2), p = plain.getContext("2d")!;
    p.drawImage(this.body(body, mask, variant), pad, pad);
    p.drawImage(this.fittings(mask, body === "wet"), pad, pad);
    ctx.shadowColor = body === "wet" ? "rgba(6,60,120,.62)" : "rgba(0,0,0,.55)";
    ctx.shadowBlur = this.px * (body === "wet" ? 0.1 : 0.075);
    if (body !== "wet") {
      ctx.shadowOffsetX = this.px * 0.024;
      ctx.shadowOffsetY = this.px * 0.036;
    }
    if (body === "glass") ctx.globalAlpha = 0.98;
    ctx.drawImage(plain, 0, 0);
    return c;
  }
}
/** The room round a whole pipe's picture, in tiles. */
export const PAD = 0.1;

/** The two sizes last drawn stay ready (the board, and the reveal's copy of it). */
const sets: PipeSprites[] = [];
export function pipeSprites(px: number): PipeSprites {
  const at = sets.findIndex((s) => s.px === px);
  const set = at < 0 ? new PipeSprites(px) : sets.splice(at, 1)[0]!;
  sets.unshift(set);
  sets.length = Math.min(sets.length, 2);
  return set;
}

/** The water's way through a pipe from the side it came in by. `s` runs from 0 at that edge. */
const HEAD = 0.13;
export interface WaterRun {
  /** The filled part, drawn as one path (tiles from the tile's middle). */
  fill: (ctx: CanvasRenderingContext2D, p: number) => void;
  /** The rounded front of the water, drawn as white lines. */
  heads: (ctx: CanvasRenderingContext2D, p: number) => void;
}
export function waterRun(mask: number, from: number): WaterRun {
  const elbow = elbowOf(mask), end = bits(mask).length === 1;
  const straight = 0.5 - BEND, arc = (BEND * Math.PI) / 2;
  const total = elbow ? straight * 2 + arc : end ? 0.5 + GRILLE_R * 0.72 : 1;
  const [fx, fy] = DIR[from]!;
  const place = (s: number, out: number): [number, number, number, number] => {
    // A point `s` along the run towards side `out`: where, and which way the water is going.
    if (!elbow) {
      if (s <= 0.5 || end) return [fx * (0.5 - s), fy * (0.5 - s), -fx, -fy];
      const [ox, oy] = DIR[out]!;
      return [ox * (s - 0.5), oy * (s - 0.5), ox, oy];
    }
    const [ox, oy] = DIR[out]!;
    if (s <= straight) return [fx * (0.5 - s), fy * (0.5 - s), -fx, -fy];
    if (s >= straight + arc) {
      const d = s - straight - arc + BEND;
      return [ox * d, oy * d, ox, oy];
    }
    const a = ((s - straight) / arc) * (Math.PI / 2);
    // Round the bend's own centre, from the way in to the way out.
    const cx = (fx + ox) * BEND, cy = (fy + oy) * BEND;
    return [cx - ox * BEND * Math.cos(a) - fx * BEND * Math.sin(a), cy - oy * BEND * Math.cos(a) - fy * BEND * Math.sin(a), -fx * Math.cos(a) + ox * Math.sin(a), -fy * Math.cos(a) + oy * Math.sin(a)];
  };
  const outs = end ? [opposite(from)] : bits(mask).filter((b) => b !== from);
  const head = (ctx: CanvasRenderingContext2D, s: number, out: number, stroke: boolean) => {
    const deep = Math.min(HEAD, s), [x, y, dx, dy] = place(s - deep, out), wide = TUBE_R * (stroke ? 0.9 : 1.01);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.ellipse(-0.004, 0, deep, wide, 0, stroke ? -1.38 : -Math.PI / 2, stroke ? 1.38 : Math.PI / 2);
    if (stroke) ctx.stroke();
    else ctx.fill();
    ctx.restore();
  };
  const each = (s: number, f: (out: number) => void) => (s <= 0.5 && !elbow ? f(outs[0] ?? opposite(from)) : outs.forEach(f));
  return {
    fill(ctx, p) {
      const s = p * total, body = Math.max(0, s - HEAD);
      ctx.lineWidth = TUBE_R * 2.02;
      ctx.lineCap = "butt";
      ctx.lineJoin = "round";
      each(s, (out) => {
        ctx.beginPath();
        const steps = 14;
        for (let i = 0; i <= steps; i++) {
          const [x, y] = place((body * i) / steps, out);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x + fx * 0.02, y + fy * 0.02);
        }
        ctx.stroke();
        if (!end || s < 0.4) head(ctx, s, out, false);
      });
      // Past a joint's middle its rounded corners are full too.
      if (!elbow && !end && s > 0.5 + HEAD) ctx.fillRect(-0.28, -0.28, 0.56, 0.56);
    },
    heads(ctx, p) {
      const s = p * total;
      if (end && s > 0.27) return;
      each(s, (out) => head(ctx, s, out, true));
    },
  };
}

/** A grille the water is rising in: the blue part behind its bars and the lit part of its ring. */
export function drawGrilleFill(ctx: CanvasRenderingContext2D, from: number, p: number): void {
  const total = 0.5 + GRILLE_R * 0.72, into = p * total - (0.5 - GRILLE_R);
  if (into <= 0) return;
  const [fx, fy] = DIR[from]!;
  ctx.save();
  ctx.rotate(Math.atan2(fy, fx));
  // Now the water comes from the right (+x) and has reached x = R - into.
  const reach = GRILLE_R - into * 1.18;
  ctx.beginPath();
  ctx.rect(reach, -0.3, 0.6, 0.6);
  ctx.clip();
  ctx.strokeStyle = "#62f4ff";
  ctx.lineWidth = 0.036;
  ctx.beginPath();
  ctx.arc(0, 0, 0.207, 0, 7);
  ctx.stroke();
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = "#1c9dff";
  ctx.beginPath();
  ctx.arc(0, 0, 0.178, 0, 7);
  ctx.fill();
  ctx.restore();
}

/** The plates under the pipes and the little studs where four meet; the plates the water is entering are lit teal. */
export function drawPlates(ctx: CanvasRenderingContext2D, cols: number, rows: number, tile: number, lit: ReadonlySet<number>): void {
  ctx.fillStyle = "#0d1219";
  ctx.beginPath();
  ctx.roundRect(0, 0, cols * tile, rows * tile, tile * 0.08);
  ctx.fill();
  const seam = Math.max(0.5, tile * 0.014);
  for (let cell = 0; cell < cols * rows; cell++) {
    const x = (cell % cols) * tile, y = Math.floor(cell / cols) * tile, on = lit.has(cell);
    ctx.fillStyle = gradient(ctx, 0, y, 0, y + tile, on ? [[0, "#254f68"], [1, "#1b435a"]] : [[0, "#212e40"], [1, "#132030"]]);
    ctx.beginPath();
    ctx.roundRect(x + seam, y + seam, tile - seam * 2, tile - seam * 2, tile * 0.075);
    ctx.fill();
    ctx.fillStyle = on ? "rgba(150,220,240,.12)" : "rgba(160,190,220,.09)";
    ctx.fillRect(x + tile * 0.08, y + seam, tile * 0.84, Math.max(0.5, tile * 0.008));
  }
  const s = tile * 0.056;
  for (let r = 1; r < rows; r++)
    for (let c = 1; c < cols; c++) {
      const x = c * tile, y = r * tile;
      ctx.fillStyle = "#39454f";
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.quadraticCurveTo(x, y, x + s, y);
      ctx.quadraticCurveTo(x, y, x, y + s);
      ctx.quadraticCurveTo(x, y, x - s, y);
      ctx.quadraticCurveTo(x, y, x, y - s);
      ctx.fill();
      ctx.fillStyle = "#151b22";
      ctx.fillRect(x - s, y - s * 0.09, s * 2, s * 0.18);
      ctx.fillRect(x - s * 0.09, y - s, s * 0.18, s * 2);
    }
}
