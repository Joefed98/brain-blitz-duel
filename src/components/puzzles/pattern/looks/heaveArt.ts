/**
 * Heave's warehouse (the December 2026 looks build), drawn in code with no picture files: lit brick, a cream tiled floor,
 * wooden crates in steel corners, wired plates, shutters between lamp posts and the worker seen from above. Every piece is
 * drawn to its own square, `w` by `h` px. Presentation only.
 */
export type Ctx = CanvasRenderingContext2D;

const grad = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
};
export const rounded = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
};
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

let grain: HTMLCanvasElement | null = null;
/** A soft, sandy grain that repeats, drawn once. */
function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  const n = 96, c = (grain = document.createElement("canvas"));
  c.width = c.height = n;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const img = ctx.createImageData(n, n);
  const at = (x: number, y: number) => noise(((y + n) % n) * n + ((x + n) % n));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = (at(x, y) + at(x + 1, y) + at(x, y + 1) + at(x + 1, y + 1)) / 2 - (at(x - 1, y - 1) + at(x, y - 1) + at(x - 1, y) + at(x + 2, y + 2)) / 2;
      const i = (y * n + x) * 4, dark = v < 0;
      img.data[i] = dark ? 104 : 255;
      img.data[i + 1] = dark ? 78 : 250;
      img.data[i + 2] = dark ? 44 : 236;
      img.data[i + 3] = Math.min(255, Math.abs(v) * (dark ? 44 : 70));
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

const COURSES = [
  ["#e58a63", "#d26a45", "#b85536"],
  ["#db7a54", "#c8623f", "#ab4d31"],
  ["#c4674a", "#b4583a", "#94432a"],
] as const;

/** One square of wall: three courses, the middle one half a brick along. Each brick stands proud of its deep, dark joints, lit from the upper left. */
export function drawBrick(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  ctx.fillStyle = "#24100a";
  ctx.fillRect(x, y, w + 0.5, h + 0.5);
  const ch = h / 3, bw = w / 2, gap = Math.max(1, w * 0.066), edge = Math.max(0.75, w * 0.016);
  for (let k = 0; k < 3; k++) {
    const [top, mid, foot] = COURSES[k]!;
    const runs = k === 1 ? ([[0, 0.5], [0.5, 1], [1.5, 0.5]] as const) : ([[0, 1], [1, 1]] as const);
    for (const [at, len] of runs) {
      const bx = x + at * bw + (k === 1 && at === 0 ? 0 : gap * 0.3), by = y + k * ch + gap * 0.2;
      const wide = x + (at + len) * bw - bx - (k === 1 && at === 1.5 ? 0 : gap * 0.7), high = ch - gap * 1.15;
      // The brick's own thickness, falling away into the joint.
      ctx.fillStyle = "#6f2f18";
      ctx.fillRect(bx, by, wide + gap * 0.2, high + gap * 0.24);
      ctx.fillStyle = grad(ctx, bx, by, bx + wide * 0.5, by + high, [[0, top], [0.3, mid], [1, foot]]);
      ctx.fillRect(bx, by, wide, high);
      const v = noise(seed * 7 + k * 3 + at * 2);
      ctx.fillStyle = v > 0.5 ? `rgb(255 170 120 / ${(v - 0.5) * 0.2})` : `rgb(60 10 0 / ${(0.5 - v) * 0.36})`;
      ctx.fillRect(bx, by, wide, high);
      const pattern = ctx.createPattern(grainTile(), "repeat");
      if (pattern) {
        ctx.save();
        ctx.globalAlpha *= 0.16;
        ctx.fillStyle = pattern;
        ctx.fillRect(bx, by, wide, high);
        ctx.restore();
      }
      ctx.fillStyle = "rgb(246 168 132 / 0.6)";
      ctx.fillRect(bx, by, wide, edge);
      if (!(k === 1 && at === 1.5)) {
        ctx.fillStyle = "rgb(255 180 140 / 0.22)";
        ctx.fillRect(bx, by, edge, high);
      }
      ctx.fillStyle = "rgb(90 28 10 / 0.42)";
      ctx.fillRect(bx, by + high - edge, wide, edge);
      if (!(k === 1 && at === 1.5)) ctx.fillRect(bx + wide - edge, by, edge, high);
    }
  }
  // Each square's top catches the light, as the signed wall does.
  ctx.fillStyle = "rgb(255 220 198 / 0.5)";
  ctx.fillRect(x, y, w, Math.max(1, w * 0.024));
}

/** One floor tile; `above`, `left` and `right` say a wall stands there and shades it. */
export function drawFloor(ctx: Ctx, x: number, y: number, w: number, h: number, above: boolean, left: boolean, right: boolean): void {
  const line = Math.max(1, w * 0.03);
  ctx.fillStyle = "#5f5039";
  ctx.fillRect(x, y, w + 0.5, h + 0.5);
  const X = x + line * 0.35, Y = y + line * 0.35, W = w - line, H = h - line;
  ctx.fillStyle = grad(ctx, X, Y, X + W * 0.75, Y + H, [[0, "#f6eedd"], [0.32, "#efe2c8"], [0.68, "#e2cda3"], [1, "#d0b685"]]);
  ctx.fillRect(X, Y, W, H);
  const glow = ctx.createRadialGradient(X + W * 0.3, Y + H * 0.24, 0, X + W * 0.3, Y + H * 0.24, Math.max(W, H) * 0.5);
  glow.addColorStop(0, "rgb(255 253 246 / 0.6)");
  glow.addColorStop(1, "rgb(255 250 236 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(X, Y, W, H);
  const pattern = ctx.createPattern(grainTile(), "repeat");
  if (pattern) {
    ctx.save();
    ctx.globalAlpha *= 0.32;
    ctx.fillStyle = pattern;
    ctx.fillRect(X, Y, W, H);
    ctx.restore();
  }
  ctx.fillStyle = "rgb(255 252 240 / 0.7)";
  ctx.fillRect(X, Y, W, line * 0.7);
  ctx.fillRect(X, Y, line * 0.7, H);
  ctx.fillStyle = "rgb(112 86 48 / 0.34)";
  ctx.fillRect(X, Y + H - line, W, line);
  ctx.fillRect(X + W - line, Y, line, H);
  if (above) {
    ctx.fillStyle = grad(ctx, 0, Y, 0, Y + H * 0.36, [[0, "rgb(84 62 42 / 0.6)"], [0.3, "rgb(96 72 48 / 0.36)"], [0.65, "rgb(96 72 48 / 0.12)"], [1, "rgb(96 72 48 / 0)"]]);
    ctx.fillRect(X, Y, W, H * 0.36);
  }
  if (left) {
    ctx.fillStyle = grad(ctx, X, 0, X + W * 0.36, 0, [[0, "rgb(84 62 42 / 0.52)"], [0.3, "rgb(96 72 48 / 0.3)"], [0.65, "rgb(96 72 48 / 0.1)"], [1, "rgb(96 72 48 / 0)"]]);
    ctx.fillRect(X, Y, W * 0.36, H);
  }
  if (right) {
    ctx.fillStyle = grad(ctx, X + W, 0, X + W * 0.88, 0, [[0, "rgb(74 50 32 / 0.3)"], [1, "rgb(90 66 42 / 0)"]]);
    ctx.fillRect(X + W * 0.88, Y, W * 0.12, H);
  }
}

const diamond = (ctx: Ctx, cx: number, cy: number, rx: number, ry: number) => {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
};

/** An empty destination: a steel plate in the floor with its diamond. `lit` is the mark a loss points at. */
export function drawMark(ctx: Ctx, x: number, y: number, w: number, h: number, lit = 0): void {
  const px = x + w * 0.14, py = y + h * 0.14, pw = w * 0.72, ph = h * 0.72, m = Math.min(w, h), t = m * 0.05;
  ctx.fillStyle = "#54565b";
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = "#35373c";
  ctx.lineWidth = Math.max(1, m * 0.02);
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = "#d9d8d2";
  ctx.fillRect(px + t, py + t, pw - 2 * t, ph - 2 * t);
  ctx.fillStyle = "#55575c";
  ctx.fillRect(px + 2.2 * t, py + 2.2 * t, pw - 4.4 * t, ph - 4.4 * t);
  const cx = x + w / 2, cy = y + h / 2;
  diamond(ctx, cx, cy, w * 0.36, h * 0.36);
  ctx.fillStyle = "#5c3622";
  ctx.fill();
  diamond(ctx, cx, cy, w * 0.285, h * 0.285);
  ctx.fillStyle = grad(ctx, cx, cy - h * 0.28, cx, cy + h * 0.28, [[0, "#c6c6c6"], [1, "#a3a3a4"]]);
  ctx.fill();
  if (lit > 0) {
    ctx.save();
    ctx.globalAlpha *= lit;
    ctx.shadowColor = "#fff2c2";
    ctx.shadowBlur = m * 0.25;
    diamond(ctx, cx, cy, w * 0.285, h * 0.285);
    ctx.fillStyle = "#fff0c4";
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= 1 - lit;
  diamond(ctx, cx, cy, w * 0.15, h * 0.15);
  ctx.fillStyle = "#6b3c22";
  ctx.fill();
  ctx.restore();
}

export const GOLD = "#ffc935", CYAN = "#4fdcff";

/** A pressure plate: a navy pad with hazard bands inside its lit rim (gold for the gold crate, cyan for any crate). */
export function drawPlate(ctx: Ctx, x: number, y: number, w: number, h: number, gold: boolean): void {
  const c = gold ? GOLD : CYAN, m = Math.min(w, h), rim = m * 0.055, r = m * 0.13;
  ctx.save();
  ctx.shadowColor = gold ? "rgb(90 60 0 / 0.5)" : "rgb(0 60 90 / 0.5)";
  ctx.shadowBlur = m * 0.06;
  ctx.shadowOffsetY = m * 0.03;
  rounded(ctx, x, y, w, h + rim * 0.6, r);
  ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, c], [1, gold ? "#f0ae1c" : "#27bfee"]]);
  ctx.fill();
  ctx.restore();
  const ix = x + rim, iy = y + rim, iw = w - 2 * rim, ih = h - 2 * rim;
  rounded(ctx, ix, iy, iw, ih, r * 0.7);
  ctx.fillStyle = "#0f1f38";
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const at of [0.1, 0.68]) {
    const by = iy + ih * at, bh = ih * 0.22;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix + iw * 0.06, by, iw * 0.88, bh);
    ctx.clip();
    ctx.fillStyle = c;
    ctx.fillRect(ix, by, iw, bh);
    ctx.fillStyle = "#111820";
    for (let k = -1; k < 4; k++) {
      const sx = ix + iw * (0.1 + k * 0.32);
      ctx.beginPath();
      ctx.moveTo(sx, by + bh);
      ctx.lineTo(sx + iw * 0.13, by + bh);
      ctx.lineTo(sx + iw * 0.13 + bh * 0.62, by);
      ctx.lineTo(sx + bh * 0.62, by);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

export type Wire = readonly (readonly [number, number])[];
const trace = (ctx: Ctx, wire: Wire) => {
  ctx.beginPath();
  wire.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
};
/** The cable from a plate to its shutter: coloured dashes in a navy sleeve. */
export function drawWire(ctx: Ctx, wire: Wire, m: number, gold: boolean): void {
  ctx.save();
  ctx.lineJoin = "miter";
  ctx.lineCap = "butt";
  trace(ctx, wire);
  ctx.strokeStyle = "#0f1b31";
  ctx.lineWidth = m * 0.13;
  ctx.stroke();
  ctx.setLineDash([m * 0.17, m * 0.04]);
  trace(ctx, wire);
  ctx.strokeStyle = gold ? "#ffcf3e" : CYAN;
  ctx.lineWidth = m * 0.066;
  ctx.stroke();
  ctx.restore();
}
export const wireLength = (wire: Wire): number => wire.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - wire[i - 1]![0], y - wire[i - 1]![1]) : 0), 0);
/** Light running along the cable from its plate, `t` of the way. */
export function drawWireLight(ctx: Ctx, wire: Wire, m: number, t: number, colour: string): void {
  const all = wireLength(wire);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.setLineDash([all * t, all * 2]);
  ctx.shadowColor = colour;
  ctx.shadowBlur = m * 0.16;
  trace(ctx, wire);
  ctx.strokeStyle = colour;
  ctx.lineWidth = m * 0.075;
  ctx.stroke();
  ctx.restore();
}
export function alongWire(wire: Wire, t: number): readonly [number, number] {
  let left = wireLength(wire) * t;
  for (let i = 1; i < wire.length; i++) {
    const [ax, ay] = wire[i - 1]!, [bx, by] = wire[i]!, d = Math.hypot(bx - ax, by - ay);
    if (left <= d && d > 0) return [ax + ((bx - ax) * left) / d, ay + ((by - ay) * left) / d];
    left -= d;
  }
  return wire[wire.length - 1]!;
}

const LAMPS = { open: ["#3fdba2", "#0e5049", "#0c3539"], shut: ["#ff5468", "#43213a", "#231a30"], win: ["#fff3a6", "#d79a17", "#5a4310"] } as const;
/**
 * A shutter in a wall, its way through running up and down (turn the canvas for the other way). `open` is how far the slats
 * have rolled up, 0 to 1. The floor under it is already drawn.
 */
export function drawShutter(ctx: Ctx, x: number, y: number, w: number, h: number, open: number, lamps: keyof typeof LAMPS): void {
  const shut = 1 - open, m = Math.min(w, h);
  if (shut > 0.01) {
    const high = (h + m * 0.05) * shut, n = 7;
    ctx.save();
    ctx.shadowColor = "rgb(20 10 5 / 0.6)";
    ctx.shadowBlur = m * 0.08;
    ctx.shadowOffsetY = m * 0.04;
    ctx.fillStyle = "#1b222d";
    ctx.fillRect(x + w * 0.06, y, w * 0.88, high);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + w * 0.06, y, w * 0.88, high);
    ctx.clip();
    const sh = (h + m * 0.05) / n;
    for (let k = 0; k < n; k++) {
      const sy = y + high - (k + 1) * sh;
      ctx.fillStyle = grad(ctx, 0, sy, 0, sy + sh, lamps === "win" ? [[0, "#fdfdfb"], [0.55, "#cfd2d4"], [0.8, "#8c9094"], [1, "#4a4d52"]] : [[0, "#eef2f6"], [0.42, "#c3cad3"], [0.7, "#7d8794"], [0.86, "#39414d"], [1, "#0d1219"]]);
      ctx.fillRect(x, sy, w, sh * 0.94);
    }
    ctx.fillStyle = grad(ctx, x, y, x + w, y + h, [[0, "rgb(255 255 255 / 0.25)"], [0.38, "rgb(20 28 40 / 0.05)"], [0.5, lamps === "win" ? "rgb(20 28 40 / 0.3)" : "rgb(16 24 38 / 0.72)"], [0.6, lamps === "win" ? "rgb(20 28 40 / 0.05)" : "rgb(16 24 38 / 0.45)"], [1, "rgb(200 215 230 / 0.12)"]]);
    ctx.fillRect(x, y, w, h * 1.1);
    ctx.fillStyle = grad(ctx, 0, y + high - m * 0.1, 0, y + high, [[0, "rgb(8 12 18 / 0.75)"], [1, "#0a0e14"]]);
    ctx.fillRect(x, y + high - m * 0.1, w, m * 0.1);
    ctx.restore();
  }
  const [bulb, mid, deep] = LAMPS[lamps], pw = w * 0.185;
  for (const px of [x - w * 0.045, x + w * 1.045 - pw]) {
    ctx.save();
    if (lamps !== "shut") {
      ctx.shadowColor = lamps === "win" ? "rgb(255 205 50 / 0.95)" : "rgb(60 235 175 / 0.5)";
      ctx.shadowBlur = m * (lamps === "win" ? 0.3 : 0.14);
    }
    rounded(ctx, px, y - m * 0.02, pw, h + m * 0.04, pw * 0.22);
    ctx.fillStyle = "#0f1c30";
    ctx.fill();
    ctx.restore();
    const e = pw * 0.13;
    rounded(ctx, px + e, y - m * 0.02 + e, pw - 2 * e, h + m * 0.04 - 2 * e, pw * 0.14);
    ctx.fillStyle = grad(ctx, px, 0, px + pw, 0, [[0, "#8b97a6"], [0.35, "#f3f7fa"], [1, "#7d8998"]]);
    ctx.fill();
    ctx.fillStyle = grad(ctx, px, 0, px + pw, 0, [[0, deep], [0.5, mid], [1, deep]]);
    ctx.fillRect(px + e, y + h * 0.1, pw - 2 * e, h * 0.8);
    for (const at of [0.23, 0.5, 0.77]) {
      const cx = px + pw / 2, cy = y + h * at, r = pw * 0.3, tall = Math.min(1.5, Math.max(1, h / w));
      ctx.fillStyle = deep;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.35, r * 1.35 * tall, 0, 0, 7);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = bulb;
      ctx.shadowBlur = pw * 0.7;
      ctx.fillStyle = bulb;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * tall, 0, 0, 7);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgb(255 255 255 / 0.8)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.25, cy - r * 0.4 * tall, r * 0.35, r * 0.3 * tall, 0, 0, 7);
      ctx.fill();
    }
  }
}

const WOOD = { dark: "#7c3d17", frame: ["#d98543", "#bf6a2c", "#9d5421"], panel: ["#eb9a55", "#dc8643", "#c96f30"], line: "rgb(104 46 12 / 0.75)", bar: ["#cf8040", "#b06024"], edge: "#7f3f17" } as const;
const GILT = { dark: "#b06a00", frame: ["#ffd449", "#f5a507", "#d98500"], panel: ["#ffbf25", "#ffa900", "#f69c00"], line: "rgb(156 84 0 / 0.8)", bar: ["#f8a714", "#d77f00"], edge: "#a96400" } as const;

/** A crate in its square: planks, a brace and four steel corners. */
export function drawCrate(ctx: Ctx, x: number, y: number, w: number, h: number, gold: boolean): void {
  const c = gold ? GILT : WOOD, m = Math.min(w, h);
  const bx = x + w * 0.11, by = y + h * 0.075, bw = w * 0.78, bh = h * 0.8;
  ctx.save();
  ctx.shadowColor = "rgb(34 18 6 / 0.75)";
  ctx.shadowBlur = m * 0.086;
  ctx.shadowOffsetY = m * 0.071;
  ctx.shadowOffsetX = m * 0.035;
  ctx.fillStyle = c.dark;
  ctx.fillRect(bx, by, bw, bh);
  // The dark gap under it: the crate stands on runners.
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = gold ? "#2b1c04" : "#1d130c";
  ctx.fillRect(bx + bw * 0.04, by + bh * 0.9, bw * 0.92, bh * 0.1 + m * 0.085);
  ctx.restore();
  ctx.fillStyle = grad(ctx, bx, by, bx + bw * 0.4, by + bh, [[0, c.frame[0]], [0.5, c.frame[1]], [1, c.frame[2]]]);
  ctx.fillRect(bx, by, bw, bh);
  // The panel's planks inside their frame.
  const f = m * 0.1, px = bx + f, py = by + f * 1.05, pw = bw - 2 * f, ph = bh - 2.2 * f;
  ctx.fillStyle = grad(ctx, px, py, px + pw * 0.34, py + ph, [[0, c.panel[0]], [0.38, c.panel[1]], [1, c.panel[2]]]);
  ctx.fillRect(px, py, pw, ph);
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  ctx.lineWidth = Math.max(0.6, m * 0.008);
  for (let k = 0; k < 9; k++) {
    ctx.strokeStyle = k % 2 ? "rgb(255 226 180 / 0.2)" : gold ? "rgb(190 104 0 / 0.22)" : "rgb(130 60 20 / 0.24)";
    const gx = px + pw * ((k + 0.5) / 9), wob = pw * 0.02 * (noise(k) - 0.5);
    ctx.beginPath();
    ctx.moveTo(gx, py);
    ctx.bezierCurveTo(gx + wob, py + ph * 0.3, gx - wob, py + ph * 0.7, gx + wob, py + ph);
    ctx.stroke();
  }
  for (const at of [1 / 3, 2 / 3]) {
    ctx.fillStyle = c.line;
    ctx.fillRect(px, py + ph * at, pw, Math.max(1, m * 0.018));
    ctx.fillStyle = "rgb(255 230 190 / 0.35)";
    ctx.fillRect(px, py + ph * at + Math.max(1, m * 0.018), pw, Math.max(0.7, m * 0.01));
  }
  ctx.restore();
  // The brace, corner to corner.
  const ax = px + pw * 0.06, ay = py + ph * 0.05, zx = px + pw * 0.94, zy = py + ph * 0.95, a = Math.atan2(zy - ay, zx - ax), len = Math.hypot(zx - ax, zy - ay), t = m * 0.11;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(a);
  ctx.fillStyle = c.edge;
  ctx.fillRect(0, -t / 2, len, t * 1.18);
  ctx.fillStyle = grad(ctx, 0, -t / 2, 0, t / 2, [[0, c.bar[0]], [1, c.bar[1]]]);
  ctx.fillRect(0, -t / 2, len, t * 0.94);
  ctx.fillStyle = gold ? "rgb(255 232 130 / 0.9)" : "rgb(255 214 160 / 0.42)";
  ctx.fillRect(0, -t / 2, len, Math.max(0.8, t * 0.12));
  ctx.restore();
  ctx.strokeStyle = c.line;
  ctx.lineWidth = Math.max(1, m * 0.016);
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = gold ? "rgb(255 240 150 / 0.85)" : "rgb(255 220 170 / 0.55)";
  ctx.fillRect(px, py + ph, pw, Math.max(1, m * 0.016));
  ctx.fillRect(bx, by, bw, Math.max(1, m * 0.014));
  drawCorners(ctx, x, y, w, h);
}
/** The steel corners; `lit` turns them to lamps (a win). */
export function drawCorners(ctx: Ctx, x: number, y: number, w: number, h: number, lit = 0): void {
  const m = Math.min(w, h), lx = w * 0.255, ly = Math.min(h * 0.25, w * 0.33), t = m * 0.074;
  const left = x + w * 0.05, right = x + w * 0.95, top = y + h * 0.015, foot = y + h * 0.94;
  for (const [cx, sx] of [[left, 1], [right, -1]] as const)
    for (const [cy, sy] of [[top, 1], [foot, -1]] as const) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * lx, cy);
      ctx.lineTo(cx + sx * t * 0.7, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + sy * t * 0.7);
      ctx.lineTo(cx, cy + sy * ly);
      ctx.lineTo(cx + sx * t, cy + sy * ly);
      ctx.lineTo(cx + sx * t, cy + sy * t * 1.1);
      ctx.quadraticCurveTo(cx + sx * t, cy + sy * t, cx + sx * t * 1.1, cy + sy * t);
      ctx.lineTo(cx + sx * lx, cy + sy * t);
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgb(58 66 78 / 0.85)";
      ctx.lineWidth = Math.max(1.5, m * 0.07);
      ctx.stroke();
      ctx.strokeStyle = sy > 0 ? "#cdd4dc" : "#c3cad3";
      ctx.lineWidth = Math.max(1, m * 0.04);
      ctx.stroke();
      ctx.fillStyle = sy > 0 ? "#cdd4dc" : "#c3cad3";
      ctx.fill();
      if (lit > 0) {
        ctx.save();
        ctx.globalAlpha *= lit;
        ctx.shadowColor = "#ffe14d";
        ctx.shadowBlur = m * 0.16;
        rounded(ctx, sx > 0 ? cx : cx - t * 1.9, sy > 0 ? cy : cy - t * 1.9, t * 1.9, t * 1.9, t * 0.5);
        ctx.fillStyle = "#fffbd0";
        ctx.fill();
        ctx.strokeStyle = "#ffd93e";
        ctx.stroke();
        ctx.restore();
      }
    }
}

/** The square a parked crate stands on: mint (or gold once the round is won). */
export function drawHome(ctx: Ctx, x: number, y: number, w: number, h: number, win = 0): void {
  const line = Math.max(1, Math.min(w, h) * 0.02);
  ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, "#6fe3bd"], [0.5, "#4fcaa1"], [1, "#2fa27d"]]);
  ctx.fillRect(x + line, y + line, w - 2 * line, h - 2 * line);
  ctx.strokeStyle = "#8df5d2";
  ctx.lineWidth = line * 1.4;
  ctx.strokeRect(x + line * 1.6, y + line * 1.6, w - line * 3.2, h - line * 3.2);
  if (win > 0) {
    ctx.save();
    ctx.globalAlpha *= win;
    ctx.fillStyle = "#6a5a18";
    ctx.fillRect(x + line, y + line, w - 2 * line, h - 2 * line);
    ctx.shadowColor = "#ffe64f";
    ctx.shadowBlur = w * 0.18;
    ctx.strokeStyle = "#fff29a";
    ctx.lineWidth = line * 2;
    ctx.strokeRect(x + line * 1.6, y + line * 1.6, w - line * 3.2, h - line * 3.2);
    ctx.restore();
  }
}
export function drawHomeDiamond(ctx: Ctx, x: number, y: number, w: number, h: number, win = 0): void {
  const cx = x + w * 0.5, cy = y + h * 0.475, rx = w * 0.215, ry = Math.min(h * 0.215, w * 0.33);
  diamond(ctx, cx, cy, rx * 1.12, ry * 1.12);
  ctx.fillStyle = "#fff";
  ctx.fill();
  diamond(ctx, cx, cy, rx * 0.86, ry * 0.86);
  ctx.fillStyle = "#0b6e5b";
  ctx.fill();
  diamond(ctx, cx, cy, rx * 0.44, ry * 0.44);
  ctx.fillStyle = "#46efb6";
  ctx.fill();
  if (win > 0) {
    ctx.save();
    ctx.globalAlpha *= win;
    ctx.shadowColor = "#ffe14d";
    ctx.shadowBlur = w * 0.2;
    diamond(ctx, cx, cy, rx * 0.86, ry * 0.86);
    ctx.fillStyle = "#ffd84a";
    ctx.fill();
    diamond(ctx, cx, cy, rx * 0.44, ry * 0.44);
    ctx.fillStyle = "#fffbe0";
    ctx.fill();
    ctx.restore();
  }
}

/** The worker from above, facing up, `w` across and `l` from hands to boots, centred on 0,0. `turn` keeps the light where it is. */
export function drawWorker(ctx: Ctx, w: number, l: number, turn: number): void {
  const X = (u: number) => u * w, Y = (v: number) => (v - 0.5) * l;
  const oval = (u: number, v: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(X(u), Y(v), rx * w, ry * l, 0, 0, 7);
  };
  const lx = -Math.sin(turn + 0.7), ly = -Math.cos(turn + 0.7);
  ctx.save();
  ctx.shadowColor = "rgb(40 24 10 / 0.6)";
  ctx.shadowBlur = w * 0.12;
  // The shadow falls down the screen whichever way the worker faces.
  ctx.shadowOffsetX = w * 0.03;
  ctx.shadowOffsetY = w * 0.09;
  for (const s of [-1, 1]) {
    oval(s * 0.17, 0.9, 0.1, 0.098);
    ctx.fillStyle = "#231c1b";
    ctx.fill();
  }
  oval(0, 0.63, 0.43, 0.215);
  ctx.fillStyle = "#c65a22";
  ctx.fill();
  ctx.restore();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(X(s * 0.27), Y(0.13));
    ctx.bezierCurveTo(X(s * 0.27), Y(0.075), X(s * 0.47), Y(0.075), X(s * 0.46), Y(0.14));
    ctx.bezierCurveTo(X(s * 0.51), Y(0.29), X(s * 0.5), Y(0.42), X(s * 0.43), Y(0.52));
    ctx.bezierCurveTo(X(s * 0.34), Y(0.5), X(s * 0.25), Y(0.32), X(s * 0.27), Y(0.13));
    ctx.fillStyle = grad(ctx, X(s * 0.26), 0, X(s * 0.47), 0, s < 0 ? [[0, "#3f4e69"], [0.5, "#5a6a86"], [1, "#303c54"]] : [[0, "#4d5c78"], [0.5, "#56667f"], [1, "#28334a"]]);
    ctx.fill();
    oval(s * 0.36, 0.068, 0.08, 0.072);
    ctx.fillStyle = "#b87a5c";
    ctx.fill();
    oval(s * 0.36 + lx * 0.012, 0.062 + ly * 0.008, 0.068, 0.06);
    ctx.fillStyle = "#eab899";
    ctx.fill();
  }
  // The vest and its two bands.
  oval(0, 0.62, 0.42, 0.21);
  const vest = ctx.createRadialGradient(X(lx * 0.16), Y(0.6) + ly * 0.1 * l, 0, 0, Y(0.62), w * 0.46);
  vest.addColorStop(0, "#ff9d62");
  vest.addColorStop(0.55, "#f0793a");
  vest.addColorStop(1, "#c9551c");
  ctx.fillStyle = vest;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.lineCap = "round";
  for (const [v, bend] of [[0.625, 0.09], [0.775, 0.06]] as const) {
    ctx.beginPath();
    ctx.moveTo(X(-0.42), Y(v - 0.02));
    ctx.quadraticCurveTo(0, Y(v + bend), X(0.42), Y(v - 0.02));
    ctx.strokeStyle = "rgb(130 60 20 / 0.45)";
    ctx.lineWidth = w * 0.085;
    ctx.stroke();
    ctx.strokeStyle = "#e4e3e0";
    ctx.lineWidth = w * 0.062;
    ctx.stroke();
  }
  ctx.restore();
  // The hard hat: a brim, a dome and its ridge.
  oval(0, 0.482, 0.29, 0.248);
  ctx.fillStyle = "#8f8f8e";
  ctx.fill();
  oval(0, 0.474, 0.278, 0.237);
  const hat = ctx.createRadialGradient(X(lx * 0.11), Y(0.44) + ly * l * 0.07, 0, 0, Y(0.47), Math.max(w * 0.3, l * 0.25));
  hat.addColorStop(0, "#ffffff");
  hat.addColorStop(0.45, "#dedddb");
  hat.addColorStop(1, "#a6a5a3");
  ctx.fillStyle = hat;
  ctx.fill();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, Y(0.29));
  ctx.lineTo(0, Y(0.6));
  ctx.strokeStyle = "rgb(150 149 147 / 0.7)";
  ctx.lineWidth = w * 0.07;
  ctx.stroke();
  ctx.strokeStyle = "#e3e2e0";
  ctx.lineWidth = w * 0.05;
  ctx.stroke();
}

/** One overhead lamp and its light falling into the room (a win). */
export function drawLamp(ctx: Ctx, cx: number, y: number, w: number, thick: number, reach: number, on: number, beam: number): void {
  if (on <= 0) return;
  ctx.save();
  if (beam > 0) {
    // One soft cream column, straight down: many thin veils, so neither its sides nor its foot has an edge.
    const g = ctx.createLinearGradient(0, y, 0, y + reach);
    g.addColorStop(0, `rgb(255 240 188 / ${0.09 * beam})`);
    g.addColorStop(0.3, `rgb(255 243 205 / ${0.064 * beam})`);
    g.addColorStop(0.7, `rgb(255 244 212 / ${0.04 * beam})`);
    g.addColorStop(1, "rgb(255 244 212 / 0)");
    ctx.fillStyle = g;
    for (let k = 1; k <= 14; k++) {
      const half = w * (0.06 + (k / 14) * 0.72);
      ctx.beginPath();
      ctx.moveTo(cx - half * 0.82, y);
      ctx.lineTo(cx + half * 0.82, y);
      ctx.lineTo(cx + half * 1.12, y + reach);
      ctx.lineTo(cx - half * 1.12, y + reach);
      ctx.fill();
    }
  }
  ctx.globalAlpha = on;
  ctx.shadowColor = "#ffc93d";
  ctx.shadowBlur = thick * 2.4;
  rounded(ctx, cx - w / 2, y - thick / 2, w, thick, thick / 2);
  ctx.fillStyle = "#ffc23a";
  ctx.fill();
  ctx.shadowBlur = 0;
  rounded(ctx, cx - w / 2 + thick * 0.2, y - thick * 0.28, w - thick * 0.4, thick * 0.56, thick * 0.28);
  ctx.fillStyle = "#fffbe2";
  ctx.fill();
  ctx.restore();
}
/** The gold spray a crate kicks up as it leaves the floor. */
export function drawKick(ctx: Ctx, cx: number, foot: number, w: number, t: number, seed: number): void {
  if (t <= 0 || t >= 1) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.globalAlpha = Math.min(1, (1 - t) * 1.8);
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (0.06 + (k / 8) * 0.88), v = 0.7 + noise(seed * 13 + k) * 0.6;
    const r0 = w * (0.36 + t * 0.4 * v), r1 = r0 + w * 0.46 * v * (1 - t * 0.5);
    ctx.strokeStyle = k % 2 ? "#ffd34a" : "#f2b41b";
    ctx.lineWidth = w * 0.045 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, foot + Math.sin(a) * r0 * 0.8 - w * 0.2);
    ctx.lineTo(cx + Math.cos(a) * r1, foot + Math.sin(a) * r1 * 0.8 - w * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}
